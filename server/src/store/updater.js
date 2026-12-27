// 版本管理与自动更新引擎：远程清单 / 本地 updates/ 发布目录 / Git 仓库部署（默认）
// 分阶段进度、SHA-256 校验、备份、失败回滚、原子替换；绝不写死域名
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { readData, writeData, logSelfHeal } from './db.js';

const execFileAsync = promisify(execFile);
// 由模块位置定位项目根：PM2 以 server/ 为 cwd，绝不能把 server/ 误当仓库根
const MODULE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ROOT = path.resolve(process.env.DIVINATION_PROJECT_ROOT || MODULE_ROOT);
const UPDATE_DIR = process.env.DIVINATION_UPDATE_DIR || path.join(ROOT, 'updates');
const VERSION_FILE = 'version.json';
const STATE_FILE = 'update-state.json';
const FETCH_TIMEOUT = 8000;
const GIT_TIMEOUT = 60000;
const BUILD_TIMEOUT = 300000;
const GITHUB_API = 'https://api.github.com';
const ALLOWED_PREFIXES = ['server/src/', 'h5/src/', 'h5/dist/', 'h5/index.html', 'miniapp/', 'docs/', 'README.md'];
let running = false;
let starting = false;

function defaultVersion() { return { version: '1.0.0', updatedAt: '', releaseNotes: '', history: [] }; }
function defaultState() { return { status: 'idle', percent: 0, message: '', from: '', to: '', at: '', error: '' }; }

export function currentVersion() { return readData(VERSION_FILE, defaultVersion()); }
export function updateState() { return readData(STATE_FILE, defaultState()); }

function setState(status, percent, message, extra = {}) {
  const s = {
    ...defaultState(),
    status,
    percent: Math.max(0, Math.min(100, Math.round(percent))),
    message,
    at: new Date().toISOString(),
    error: '',
    ...extra,
  };
  writeData(STATE_FILE, s);
  return s;
}
// 每阶段短暂停顿，让后台进度条能看到真实的分阶段推进
const yieldTick = () => new Promise(r => setTimeout(r, 120));

export function compareVersion(a, b) {
  const pa = String(a || '0').split('.').map(x => parseInt(x, 10) || 0);
  const pb = String(b || '0').split('.').map(x => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/** 路径白名单：禁止越界、绝对路径与覆盖用户数据文件 */
export function safeRelPath(rel) {
  const p = String(rel || '').replace(/\\/g, '/');
  if (!p || p.startsWith('/') || /^[a-zA-Z]:/.test(p) || p.includes('..') || p.includes('\0')) return '';
  return ALLOWED_PREFIXES.some(prefix => p === prefix || p.startsWith(prefix)) ? p : '';
}

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

async function fetchBuffer(url, headers = {}) {
  if (!/^https?:\/\//i.test(url)) throw new Error('远程更新地址无效');
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), FETCH_TIMEOUT) : null;
  try {
    const res = await fetch(url, { signal: ctrl?.signal, headers });
    if (!res.ok) throw Object.assign(new Error(`拉取更新失败（HTTP ${res.status}）`), { status: res.status });
    return Buffer.from(await res.arrayBuffer());
  } catch (e) {
    if (e?.status) throw e;
    throw new Error(e?.name === 'AbortError' ? '拉取更新超时' : (e?.message || '拉取更新失败'));
  } finally { if (timer) clearTimeout(timer); }
}

async function fetchJson(url) {
  const buf = await fetchBuffer(url, { Accept: 'application/vnd.github+json', 'User-Agent': 'divination-updater' });
  try { return JSON.parse(buf.toString('utf8')); }
  catch { throw new Error('版本源返回的内容不是合法 JSON'); }
}

/** 动态识别 Git 仓库（从 config.updateRepo 或 .git/config 的 origin 推导，绝不写死仓库地址） */
export function detectRepo() {
  const cfg = readData('config.json', {});
  let slug = String(cfg.updateRepo || '').trim();
  if (!slug) {
    const gitCfg = path.join(ROOT, '.git', 'config');
    if (fs.existsSync(gitCfg)) {
      const m = fs.readFileSync(gitCfg, 'utf8').match(/\[remote\s+"?origin"?\][\s\S]*?url\s*=\s*([^\r\n]+)/i);
      if (m) slug = m[1].trim();
    }
  }
  slug = slug.replace(/^.*github\.com[:/]/i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  if (!/^[\w.-]+\/[\w.-]+$/.test(slug)) return null;
  return { slug, apiBase: String(cfg.updateApiBase || GITHUB_API).replace(/\/+$/, '') };
}

function parseVersion(text) {
  const m = String(text || '').match(/(\d+(?:\.\d+){1,3})/);
  return m ? m[1] : '';
}

function runCmd(cmd, args, cwd, timeout) {
  return execFileAsync(cmd, args, { cwd, timeout, maxBuffer: 4 * 1024 * 1024 });
}

/** 从远端 Release / Tag / VERSION 文件与默认分支提交推导版本与代码差异 */
async function remoteGitInfo(repo) {
  const base = `${repo.apiBase}/repos/${repo.slug}`;
  const meta = await fetchJson(base);
  const branch = meta.default_branch || 'main';
  const [releaseR, tagsR, versionR, commitR] = await Promise.allSettled([
    fetchJson(`${base}/releases/latest`),
    fetchJson(`${base}/tags?per_page=1`),
    fetchJson(`${base}/contents/VERSION?ref=${encodeURIComponent(branch)}`),
    fetchJson(`${base}/commits/${encodeURIComponent(branch)}`),
  ]);
  const ok = r => r.status === 'fulfilled' ? r.value : null;
  const release = ok(releaseR);
  const tags = ok(tagsR);
  const versionFile = ok(versionR);
  const commit = ok(commitR);
  let version = parseVersion(release?.tag_name || release?.name);
  let releaseNotes = String(release?.body || '').trim();
  let releaseUrl = String(release?.html_url || '');
  if (!version && Array.isArray(tags) && tags[0]?.name) version = parseVersion(tags[0].name);
  if (!version && versionFile?.content) {
    version = parseVersion(Buffer.from(String(versionFile.content), 'base64').toString('utf8'));
  }
  const remoteSha = String(commit?.sha || '');
  let localSha = '';
  try { localSha = (await runCmd('git', ['rev-parse', 'HEAD'], ROOT, 8000)).stdout.trim(); } catch {}
  return {
    version, releaseNotes, releaseUrl,
    commitAhead: !!(remoteSha && localSha && remoteSha !== localSha),
    remoteSha, localSha, branch,
  };
}

function repoVersion() {
  const file = path.join(ROOT, 'VERSION');
  if (!fs.existsSync(file)) return '';
  try { return parseVersion(fs.readFileSync(file, 'utf8')); } catch { return ''; }
}

async function loadManifest() {
  const cfg = readData('config.json', {});
  const url = String(cfg.updateSourceUrl || '').trim();
  if (url) {
    const buf = await fetchBuffer(url);
    let m;
    try { m = JSON.parse(buf.toString('utf8')); }
    catch { throw new Error('远程版本清单不是合法 JSON'); }
    return { manifest: m, source: 'remote', baseUrl: m.baseUrl || url.replace(/\/[^/]+$/, '/') };
  }
  const file = path.join(UPDATE_DIR, 'manifest.json');
  if (!fs.existsSync(file)) return { manifest: null, source: 'local', baseUrl: '' };
  try {
    return { manifest: JSON.parse(fs.readFileSync(file, 'utf8')), source: 'local', baseUrl: path.join(UPDATE_DIR, 'files') };
  } catch { throw new Error('本地版本清单损坏，请检查 updates/manifest.json'); }
}

async function fetchFile(rel, source, baseUrl, entry) {
  if (source === 'local') {
    const p = path.join(baseUrl, rel);
    if (!fs.existsSync(p)) throw new Error(`更新包缺少文件 ${rel}`);
    return fs.readFileSync(p);
  }
  const fileUrl = entry.url || (baseUrl.endsWith('/') ? baseUrl : baseUrl + '/') + rel.replace(/^\//, '');
  return fetchBuffer(fileUrl);
}

export async function checkUpdate() {
  const cfg = readData('config.json', {});
  const cur = currentVersion();
  const base = {
    current: cur.version, updateSourceUrl: cfg.updateSourceUrl || '',
    checkedAt: new Date().toISOString(), releaseNotes: '', files: [],
    hasUpdate: false, noSource: false, reachable: true,
  };
  try {
    const { manifest, source } = await loadManifest();
    if (manifest && manifest.version) {
      const files = (Array.isArray(manifest.files) ? manifest.files : [])
        .map(f => ({ path: safeRelPath(f.path), sha256: String(f.sha256 || ''), url: f.url || '' }))
        .filter(f => f.path);
      const hasUpdate = compareVersion(manifest.version, cur.version) > 0;
      return {
        ...base, source, latest: manifest.version, hasUpdate,
        releaseNotes: String(manifest.releaseNotes || ''), files,
        message: hasUpdate ? `发现新版本 ${manifest.version}` : `当前已是最新版本 ${cur.version}`,
      };
    }
    if (source === 'remote') {
      return { ...base, source: 'remote', latest: '', noSource: true, message: '远程清单未包含版本号，请在清单中补充 version 字段' };
    }
    // 仓库部署模式：无本地更新包时，直接向远端仓库检测版本与提交
    const repo = detectRepo();
    if (repo) {
      const info = await remoteGitInfo(repo);
      const versionHigher = info.version ? compareVersion(info.version, cur.version) > 0 : false;
      const hasUpdate = versionHigher || info.commitAhead;
      let message;
      if (versionHigher) message = `发现新版本 V${info.version}，可一键同步仓库更新`;
      else if (info.commitAhead && info.version) message = `仓库有新的提交（版本 V${info.version}），可一键同步`;
      else if (info.commitAhead) message = '仓库有新的提交，版本尚未打标，可一键同步';
      else if (info.version) message = `当前已是最新版本 V${cur.version}`;
      else message = '仓库暂无版本标签，当前代码与远端一致';
      return {
        ...base, source: 'git', repo: repo.slug, latest: info.version || cur.version,
        hasUpdate, releaseNotes: info.releaseNotes, releaseUrl: info.releaseUrl,
        commitAhead: info.commitAhead, message,
      };
    }
    return {
      ...base, source: 'none', latest: '', noSource: true,
      message: '未检测到发布源：请填写远程版本清单 URL，或将发布包放入 updates/ 目录',
    };
  } catch (e) {
    const err = String(e?.message || e);
    return {
      ...base, source: detectRepo() ? 'git' : 'none', latest: '', noSource: true,
      reachable: false, error: err,
      message: `版本检测失败：${err}（可稍后重试，或在服务器执行 bash deploy/install.sh）`,
    };
  }
}

export function versionInfo() {
  const cur = currentVersion();
  const cfg = readData('config.json', {});
  const repo = detectRepo();
  const mode = cfg.updateSourceUrl ? 'remote'
    : fs.existsSync(path.join(UPDATE_DIR, 'manifest.json')) ? 'local'
      : repo ? 'git' : 'none';
  return {
    version: cur.version, updatedAt: cur.updatedAt, releaseNotes: cur.releaseNotes,
    history: (Array.isArray(cur.history) ? cur.history : []).slice(-10).reverse(),
    updateSourceUrl: cfg.updateSourceUrl || '', autoCheckUpdate: cfg.autoCheckUpdate !== false,
    updateDir: UPDATE_DIR, mode, repo: repo?.slug || '',
  };
}

/** 后台异步启动更新，立即返回；前端轮询 /api/admin/update/status 展示进度 */
export function startUpdate() {
  if (running || starting) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  const st = updateState();
  if (!['idle', 'done', 'error'].includes(st.status) && Date.now() - Date.parse(st.at || 0) > 5 * 60 * 1000) {
    setState('error', 0, '上次更新进程中断，可重新发起更新', { error: 'interrupted' });
  }
  starting = true;
  setState('checking', 0, '准备更新…');
  setImmediate(() => { starting = false; applyUpdate().catch(() => {}); });
  return { ok: true, started: true };
}

/** 构建前端并同步静态产物到站点根目录（构建失败时回落仓库自带 dist） */
async function buildFrontend() {
  const h5 = path.join(ROOT, 'h5');
  if (!fs.existsSync(path.join(h5, 'package.json'))) return;
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  try {
    if (fs.existsSync(path.join(h5, 'package-lock.json'))) {
      try { await runCmd(npmCmd, ['ci', '--no-audit', '--no-fund'], h5, BUILD_TIMEOUT); }
      catch { await runCmd(npmCmd, ['install', '--no-audit', '--no-fund'], h5, BUILD_TIMEOUT); }
    } else {
      await runCmd(npmCmd, ['install', '--no-audit', '--no-fund'], h5, BUILD_TIMEOUT);
    }
    await runCmd(npmCmd, ['run', 'build'], h5, BUILD_TIMEOUT);
  } catch (e) {
    if (fs.existsSync(path.join(h5, 'dist', 'index.html'))) return;
    throw new Error(`前端构建失败：${e?.message || e}`);
  }
  if (fs.existsSync(path.join(h5, 'dist', 'index.html'))) {
    fs.cpSync(path.join(h5, 'dist'), ROOT, { recursive: true, force: true });
  }
}

/** Git 仓库部署模式：拉取 → 构建 → 写版本 → PM2 重载；失败回滚到更新前提交 */
async function applyGitUpdate(repo, from, ctx = {}) {
  let beforeHead = '';
  try { beforeHead = (await runCmd('git', ['rev-parse', 'HEAD'], ROOT, 10000)).stdout.trim(); } catch {}
  ctx.beforeHead = beforeHead;
  setState('checking', 8, `正在检测仓库 ${repo.slug}…`, { from });
  await yieldTick();
  setState('downloading', 22, '正在获取远端提交…', { from });
  await runCmd('git', ['fetch', '--all', '--prune'], ROOT, GIT_TIMEOUT);
  await yieldTick();
  setState('downloading', 45, '正在拉取最新代码…', { from });
  try {
    await runCmd('git', ['pull', '--ff-only'], ROOT, GIT_TIMEOUT);
    ctx.pulled = true;
  } catch {
    throw new Error('git pull 失败（本地可能有改动），请先在服务器执行 git status 排查');
  }
  const afterHead = (await runCmd('git', ['rev-parse', 'HEAD'], ROOT, 10000)).stdout.trim();
  if (beforeHead && beforeHead === afterHead) {
    setState('done', 100, `当前已是最新版本 ${afterHead.slice(0, 8)}`, { from, to: from });
    return { ok: true, upToDate: true, from, to: from, appliedFiles: [], restartRequired: false, needReload: false };
  }
  setState('applying', 70, '正在构建前端资源…', { from });
  await yieldTick();
  await buildFrontend();
  setState('finalizing', 94, '正在写入版本记录…', { from });
  await yieldTick();
  const repoVer = repoVersion();
  const to = repoVer && compareVersion(repoVer, from) > 0 ? repoVer : from;
  const commit = afterHead ? afterHead.slice(0, 8) : 'unknown';
  const prev = currentVersion();
  writeData(VERSION_FILE, {
    version: to, updatedAt: new Date().toISOString(), releaseNotes: `仓库更新（${commit}）`,
    history: [...(Array.isArray(prev.history) ? prev.history : []), {
      from, to, at: new Date().toISOString(), files: [commit], source: 'git',
    }].slice(-30),
  });
  setState('done', 100, `已同步至 ${commit}，刷新页面加载新版本`, { from, to });
  logSelfHeal({ kind: 'update', file: VERSION_FILE, action: `仓库自动更新 ${from} → ${to}`, message: commit });
  try {
    await runCmd('pm2', ['startOrReload', path.join(ROOT, 'deploy', 'ecosystem.config.cjs'), '--update-env'], ROOT, 60000);
  } catch {}
  return {
    ok: true, upToDate: false, from, to, appliedFiles: [commit],
    releaseNotes: `仓库更新（${commit}）`, restartRequired: true, needReload: true,
  };
}

/** 执行自动更新：检测 → 下载校验 → 备份 → 原子替换 → 写版本；失败自动回滚 */
export async function applyUpdate() {
  if (running) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  running = true;
  const backups = [];
  const from = currentVersion().version;
  const gitCtx = { beforeHead: '', pulled: false };
  try {
    setState('checking', 5, '正在检测最新版本…', { from });
    await yieldTick();
    const { manifest, source, baseUrl } = await loadManifest();
    if (!manifest || !manifest.version) {
      const repo = detectRepo();
      if (!repo) throw new Error('未找到可用更新包（请配置远程清单 URL 或放入 updates/manifest.json）');
      return await applyGitUpdate(repo, from, gitCtx);
    }
    const to = String(manifest.version);
    if (compareVersion(to, from) <= 0) {
      setState('done', 100, `当前已是最新版本 ${from}`, { from, to: from });
      return { ok: true, upToDate: true, from, to: from, appliedFiles: [] };
    }
    const entries = (Array.isArray(manifest.files) ? manifest.files : [])
      .map(f => ({ rel: safeRelPath(f.path), sha256: String(f.sha256 || ''), url: f.url || '' }))
      .filter(f => f.rel);
    if (!entries.length) throw new Error('更新清单没有合法文件');

    const buffers = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const pct = 15 + Math.round((i / entries.length) * 40);
      setState('downloading', pct, `正在获取更新文件（${i + 1}/${entries.length}）：${e.rel}`, { from, to });
      await yieldTick();
      const buf = await fetchFile(e.rel, source, baseUrl, e);
      if (e.sha256 && sha256(buf) !== e.sha256.toLowerCase()) {
        throw new Error(`校验失败：${e.rel} 指纹不匹配`);
      }
      buffers.push({ rel: e.rel, buf });
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(ROOT, 'data', 'backups', stamp);
    setState('backing_up', 62, '正在备份现有文件…', { from, to });
    await yieldTick();
    for (const item of buffers) {
      const target = path.join(ROOT, item.rel);
      if (!fs.existsSync(target)) continue;
      const dest = path.join(backupDir, item.rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(target, dest);
      backups.push({ target, backup: dest });
    }

    for (let i = 0; i < buffers.length; i++) {
      const item = buffers[i];
      const pct = 75 + Math.round((i / buffers.length) * 18);
      setState('applying', pct, `正在应用更新（${i + 1}/${buffers.length}）：${item.rel}`, { from, to });
      await yieldTick();
      const target = path.join(ROOT, item.rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const tmp = target + '.update-tmp';
      fs.writeFileSync(tmp, item.buf);
      fs.renameSync(tmp, target);
    }

    setState('finalizing', 96, '正在写入版本记录…', { from, to });
    await yieldTick();
    const prev = currentVersion();
    const next = {
      version: to,
      updatedAt: new Date().toISOString(),
      releaseNotes: String(manifest.releaseNotes || ''),
      history: [...(Array.isArray(prev.history) ? prev.history : []), {
        from, to, at: new Date().toISOString(), files: buffers.map(b => b.rel), source,
      }].slice(-30),
    };
    writeData(VERSION_FILE, next);
    setState('done', 100, `已更新至 ${to}，刷新页面即可加载新版本`, { from, to });
    logSelfHeal({ kind: 'update', file: VERSION_FILE, action: `自动更新 ${from} → ${to}`, message: `${buffers.length} 个文件` });
    return {
      ok: true, upToDate: false, from, to,
      appliedFiles: buffers.map(b => b.rel),
      releaseNotes: next.releaseNotes,
      backupDir,
      restartRequired: manifest.restartRequired !== false,
      needReload: true,
    };
  } catch (e) {
    // 回滚已替换的文件，保留原版本，确保项目不因失败更新而损坏
    let rolled = 0;
    for (const b of backups) {
      try {
        if (fs.existsSync(b.backup)) {
          fs.mkdirSync(path.dirname(b.target), { recursive: true });
          fs.copyFileSync(b.backup, b.target);
          rolled++;
        }
      } catch {}
    }
    if (gitCtx.pulled && gitCtx.beforeHead) {
      try {
        const now = (await runCmd('git', ['rev-parse', 'HEAD'], ROOT, 10000)).stdout.trim();
        if (now !== gitCtx.beforeHead) {
          await runCmd('git', ['reset', '--hard', gitCtx.beforeHead], ROOT, GIT_TIMEOUT);
          rolled++;
        }
      } catch {}
    }
    const msg = String(e?.message || e);
    setState('error', 0, `更新失败：${msg}`, { from, error: msg });
    logSelfHeal({ kind: 'update', file: VERSION_FILE, action: '自动更新失败并回滚', message: `${msg}（回滚 ${rolled} 个文件）` });
    return { error: msg, code: 'UPDATE_FAILED', rolled };
  } finally {
    running = false;
  }
}
