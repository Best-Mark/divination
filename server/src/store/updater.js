// 版本管理与自动更新引擎（MShop GitOps 口径）
// 版本真相源 = 本地 HEAD vs origin/<发布分支>；服务器 cron 自动拉取，后台仅做状态对比与手动升级
// 兼容保留：远程清单 / 本地 updates/ 发布目录（无 Git 仓库时回落）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { readData, writeData, logSelfHeal, isSelfHealing } from './db.js';

const execFileAsync = promisify(execFile);
// 由模块位置定位项目根：PM2 以 server/ 为 cwd，绝不能把 server/ 误当仓库根
const MODULE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ROOT = path.resolve(process.env.DIVINATION_PROJECT_ROOT || MODULE_ROOT);
const UPDATE_DIR = process.env.DIVINATION_UPDATE_DIR || path.join(ROOT, 'updates');
const VERSION_FILE = 'version.json';
const STATE_FILE = 'update-state.json';
const FETCH_TIMEOUT = 8000;
const GIT_TIMEOUT = 25000;
const CI_TIMEOUT = 300000;
const ALLOWED_PREFIXES = ['server/src/', 'h5/src/', 'h5/dist/', 'h5/index.html', 'miniapp/', 'docs/', 'README.md'];
let running = false;
let starting = false;
// 更新循环保护：远端拉取失败按 1/2/5/10 分钟退避；连续同样的更新失败暂停自动重试 60 秒
const FETCH_BACKOFF_MS = [60000, 120000, 300000, 600000];
const FAIL_WINDOW = 2 * 60 * 1000;
const FAIL_COOLDOWN = 60 * 1000;
let fetchFails = 0;
let nextFetchAt = 0;
let lastRemote = null;
let recentFailures = [];
let cooldownUntil = 0;

function checkUpdateCooldown() {
  if (!cooldownUntil || Date.now() >= cooldownUntil) return null;
  return {
    error: `更新连续失败，已暂停自动重试（${Math.ceil((cooldownUntil - Date.now()) / 1000)} 秒后恢复）`,
    code: 'UPDATE_COOLDOWN',
  };
}
function recordUpdateFailure(msg) {
  const now = Date.now();
  const sig = String(msg || '').slice(0, 120);
  recentFailures = recentFailures.filter(x => now - x.at < FAIL_WINDOW);
  const repeated = recentFailures.some(x => x.sig === sig);
  recentFailures.push({ sig, at: now });
  if (repeated) {
    cooldownUntil = now + FAIL_COOLDOWN;
    logSelfHeal({ kind: 'update', file: VERSION_FILE, action: '更新连续失败已暂停自动重试', message: `${sig}（${FAIL_COOLDOWN / 1000} 秒冷却）` });
  }
}
function recordUpdateSuccess() {
  recentFailures = [];
  cooldownUntil = 0;
}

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

function parseVersion(text) {
  const m = String(text || '').match(/(\d+(?:\.\d+){1,3})/);
  return m ? m[1] : '';
}

function runCmd(cmd, args, cwd, timeout) {
  return execFileAsync(cmd, args, { cwd, timeout, maxBuffer: 4 * 1024 * 1024 });
}

function gitExec(args, timeout = GIT_TIMEOUT) {
  // 直接以 cwd 定位仓库（不用 -C，Windows Git 下 -C + 显式 refspec 会漏更新跟踪引用）
  // 同时禁用 MSYS 参数改写，避免 refspec 里的冒号被当作盘符
  return execFileAsync('git', args, {
    cwd: ROOT, timeout, maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, MSYS_NO_PATHCONV: '1', MSYS2_ARG_CONV_EXCL: '*' },
  });
}

function hasGitRepo() { return fs.existsSync(path.join(ROOT, '.git')); }

/** 发布分支：默认 main，可由后台配置 deployBranch 覆盖（MShop 用 release） */
function deployBranch() {
  const cfg = readData('config.json', {});
  return String(cfg.deployBranch || '').trim() || 'main';
}

/** 服务器自动上线开关与间隔（cron 经仅本机 /api/system/deploy-sync 读取，fail-open） */
export function deploySyncConfig() {
  const cfg = readData('config.json', {});
  return {
    enabled: cfg.deploySyncEnabled !== false,
    intervalMinutes: Math.min(1440, Math.max(1, Math.floor(Number(cfg.deploySyncIntervalMinutes) || 1))),
  };
}

/** install.sh 按域名隔离写入的运行态身份：手动升级重启与健康检查必须与 cron 用同一个 PM2 进程名/端口 */
export function deployRuntime() {
  const readTrim = (p) => {
    try { return fs.readFileSync(path.join(ROOT, p), 'utf8').trim(); } catch { return ''; }
  };
  let projectPm2 = '';
  try {
    projectPm2 = String(JSON.parse(readTrim('project.json') || '{}').pm2 || '').trim();
  } catch {}
  const pm2Name = process.env.DIVINATION_PM2_NAME
    || readTrim('.deploy/pm2.name') || projectPm2 || 'divination-api';
  const apiPort = Number(readTrim('.deploy/api.port')) || Number(process.env.API_PORT) || 3000;
  return { pm2Name, apiPort };
}

const CRON_MARK = '# divination-auto-deploy';
function cronLine() {
  return `* * * * * cd ${ROOT} && bash deploy-server.sh >/dev/null 2>&1 ${CRON_MARK}`;
}
function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name), d = path.join(dest, name);
    if (fs.statSync(s).isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}
async function readCrontab() {
  try { return (await runCmd('crontab', ['-l'], ROOT, 8000)).stdout || ''; }
  catch { return ''; } // 无计划任务时 crontab -l 返回 1，属正常
}

/** 站点根目录静态产物是否与 h5/dist 一致（install.sh 把 h5/dist 拷到 ROOT 供 nginx 直接服务） */
export function staticDistStatus() {
  const built = path.join(ROOT, 'h5', 'dist', 'index.html');
  const served = path.join(ROOT, 'index.html');
  if (!fs.existsSync(built)) return { ready: false, synced: false, reason: '缺少 h5/dist/index.html' };
  let b = '', s = '';
  try { b = fs.readFileSync(built, 'utf8'); } catch {}
  try { s = fs.readFileSync(served, 'utf8'); } catch {}
  return { ready: true, synced: !!s && b === s };
}

/** 同步 h5/dist 到站点根目录；只替换 assets/ 与静态入口，绝不碰 data/、.deploy/、project.json */
export function syncStaticDist() {
  const dist = path.join(ROOT, 'h5', 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('缺少 h5/dist/index.html，无法同步静态页面');
  fs.rmSync(path.join(ROOT, 'assets'), { recursive: true, force: true });
  copyDirRecursive(dist, ROOT);
  return staticDistStatus();
}

/** 部署就绪状态：静态产物、部署脚本、计划任务与运行态身份（供后台展示和自检） */
export async function deployStatus() {
  const cron = await readCrontab();
  return {
    static: staticDistStatus(),
    deployScriptReady: fs.existsSync(path.join(ROOT, 'deploy-server.sh')),
    cronInstalled: cron.split('\n').some(l => l.includes(CRON_MARK)),
    runtime: deployRuntime(),
  };
}

/** 后台一键接入 / 自愈：同步静态页、准备部署脚本与运行态身份、注册每分钟计划任务 */
export async function provisionDeploy({ silent = false } = {}) {
  const report = { static: null, deployScript: false, cron: false, errors: [] };
  try { report.static = syncStaticDist(); }
  catch (e) { report.errors.push(`静态同步失败：${e.message}`); }
  try {
    const deployDir = path.join(ROOT, '.deploy');
    fs.mkdirSync(deployDir, { recursive: true });
    const rt = deployRuntime();
    fs.writeFileSync(path.join(deployDir, 'pm2.name'), rt.pm2Name + '\n');
    fs.writeFileSync(path.join(deployDir, 'api.port'), String(rt.apiPort) + '\n');
    const proj = path.join(ROOT, 'deploy', 'project.json');
    if (fs.existsSync(proj) && !fs.existsSync(path.join(ROOT, 'project.json'))) {
      fs.copyFileSync(proj, path.join(ROOT, 'project.json'));
    }
    const srcScript = path.join(ROOT, 'deploy', 'deploy-server.sh');
    if (fs.existsSync(srcScript)) {
      fs.writeFileSync(path.join(ROOT, 'deploy-server.sh'),
        fs.readFileSync(srcScript, 'utf8').replace(/\r\n/g, '\n'), { mode: 0o755 });
      try { fs.chmodSync(path.join(ROOT, 'deploy-server.sh'), 0o755); } catch {}
      report.deployScript = true;
    }
  } catch (e) { report.errors.push(`部署脚本准备失败：${e.message}`); }
  if (process.platform !== 'win32') {
    try {
      const lines = (await readCrontab()).split('\n').filter(l => l && !l.includes(CRON_MARK));
      lines.push(cronLine());
      const tmp = path.join(os.tmpdir(), `divination-cron-${process.pid}`);
      fs.writeFileSync(tmp, lines.join('\n') + '\n');
      try { await runCmd('crontab', [tmp], ROOT, 8000); report.cron = true; }
      finally { try { fs.unlinkSync(tmp); } catch {} }
    } catch (e) { report.errors.push(`计划任务注册失败：${e.message}（需运行账号有 crontab 权限）`); }
  }
  report.status = await deployStatus();
  // 已就绪时静默（自动更新路径反复调用不再刷自愈日志）；有修复或人工接入时留痕
  const cronRequired = process.platform !== 'win32';
  const clean = report.status.static.synced
    && report.status.deployScriptReady
    && (!cronRequired || report.status.cronInstalled);
  if (!silent || !clean || report.errors.length) {
    logSelfHeal({
      kind: 'update',
      action: clean ? '后台一键接入 / 部署自愈' : '部署自愈已修复',
      message: report.errors.join('；') || '静态、脚本与计划任务就绪',
    });
  }
  return report;
}

/** 仓库标识：从 .git/config origin 推导，用于界面展示（绝不写死域名/仓库） */
export function detectRepo() {
  const gitCfg = path.join(ROOT, '.git', 'config');
  if (!fs.existsSync(gitCfg)) return null;
  const m = fs.readFileSync(gitCfg, 'utf8').match(/\[remote\s+"?origin"?\][\s\S]*?url\s*=\s*([^\r\n]+)/i);
  if (!m) return null;
  const url = m[1].trim();
  const slug = url.replace(/^.*github\.com[:/]/i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  return { slug, origin: url, branch: deployBranch() };
}

function repoVersion() {
  const file = path.join(ROOT, 'VERSION');
  if (!fs.existsSync(file)) return '';
  try { return parseVersion(fs.readFileSync(file, 'utf8')); } catch { return ''; }
}

async function gitHead(ref) {
  const out = (await gitExec(['log', '-1', '--format=%h|%s|%ct', ref])).stdout.trim();
  const parts = out.split('|');
  if (parts.length < 3) throw new Error('git 输出异常');
  const hash = parts[0];
  const time = (Number(parts[parts.length - 1]) || 0) * 1000;
  const subject = parts.slice(1, -1).join('|');
  if (!hash) throw new Error('git 输出异常');
  return { hash, subject, time };
}

/**
 * 与 MShop /deploy/version 同口径：git fetch 显式 refspec → 对比 HEAD 与 origin/<branch>
 * fetch 失败不影响当前提交展示，只回填 fetchErr（fail-open，绝不把网络抖动说成「已是最新」）
 */
export async function deployVersion({ force = false } = {}) {
  const repo = detectRepo();
  if (!hasGitRepo() || !repo) return { available: false, current: null, remote: null, fetchErr: '', upToDate: null };
  const branch = repo.branch;
  const current = await gitHead('HEAD');
  let remote = null;
  let fetchErr = '';
  if (isSelfHealing() && !force) {
    remote = lastRemote;
    fetchErr = '自愈进行中，已跳过远程拉取以防循环';
  } else if (!force && Date.now() < nextFetchAt) {
    remote = lastRemote;
    fetchErr = `远程拉取失败，自动退避中（${Math.ceil((nextFetchAt - Date.now()) / 1000)} 秒后重试）`;
  } else {
    try {
      await gitExec(['fetch', 'origin', `${branch}:refs/remotes/origin/${branch}`, '--quiet']);
      remote = await gitHead(`origin/${branch}`);
      lastRemote = remote;
      fetchFails = 0;
      nextFetchAt = 0;
    } catch (e) {
      fetchErr = String(e?.stderr || e?.message || '远程获取失败').trim().split('\n').pop() || '远程获取失败';
      fetchFails++;
      const backoff = FETCH_BACKOFF_MS[Math.min(fetchFails - 1, FETCH_BACKOFF_MS.length - 1)];
      nextFetchAt = Date.now() + backoff;
      if (fetchFails === 1 || backoff === FETCH_BACKOFF_MS[fetchFails - 1]) {
        logSelfHeal({ kind: 'update', file: VERSION_FILE, action: '远程拉取失败已进入自动退避', message: `${fetchErr}（${Math.round(backoff / 1000)} 秒后重试）` });
      }
    }
  }
  return {
    available: true, repoRoot: ROOT, repo: repo.slug, branch, current, remote, fetchErr,
    upToDate: remote ? current.hash === remote.hash : null,
    autoUpdate: deploySyncConfig(),
  };
}

/** 健康检查：重启后轮询本机 /api/health（MShop 口径，避免误报上线成功） */
async function waitHealth() {
  const port = deployRuntime().apiPort;
  const url = `http://127.0.0.1:${port}/api/health`;
  for (let i = 0; i < 12; i++) {
    try {
      const buf = await fetchBuffer(url);
      if (buf.length) return true;
    } catch {}
    if (i < 11) await new Promise(r => setTimeout(r, 2000));
  }
  return false;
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
    // GitOps 部署模式：以本地 HEAD vs origin/<分支> 为版本真相源（与 MShop 同口径）
    const repo = detectRepo();
    if (repo) {
      const v = await deployVersion();
      const hasUpdate = v.upToDate === false;
      const message = v.fetchErr
        ? `⚠️ 远程检查失败：${v.fetchErr}`
        : !v.remote ? `未找到远端分支 origin/${v.branch}`
          : hasUpdate ? `发现新版本 ${v.current.hash} → ${v.remote.hash}（${v.remote.subject}）`
            : `当前已是最新版本 ${v.current.hash}（${v.current.subject}）`;
      return {
        ...base, source: 'git', repo: repo.slug, branch: v.branch,
        version: repoVersion() || cur.version,
        current: v.current, remote: v.remote, fetchErr: v.fetchErr,
        upToDate: v.upToDate, latest: v.remote?.hash || '', hasUpdate,
        reachable: !v.fetchErr, autoUpdate: v.autoUpdate,
        deploy: await deployStatus(),
        releaseNotes: v.remote?.subject || '', message,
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
      message: `版本检测失败：${err}（可稍后重试，或在后台点「一键接入部署」）`,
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
    updateDir: UPDATE_DIR, mode, repo: repo?.slug || '', deploySync: deploySyncConfig(),
    runtime: deployRuntime(), staticDist: staticDistStatus(),
  };
}

/** 后台异步启动更新，立即返回；前端轮询 /api/admin/update/status 展示进度 */
export function startUpdate() {
  if (running || starting) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  if (isSelfHealing()) return { error: '自愈进行中，已跳过更新以防循环', code: 'HEAL_BUSY' };
  const cool = checkUpdateCooldown();
  if (cool) return cool;
  const st = updateState();
  if (!['idle', 'done', 'error'].includes(st.status) && Date.now() - Date.parse(st.at || 0) > 5 * 60 * 1000) {
    setState('error', 0, '上次更新进程中断，可重新发起更新', { error: 'interrupted' });
  }
  starting = true;
  setState('checking', 0, '准备更新…');
  setImmediate(() => { starting = false; applyUpdate().catch(() => {}); });
  return { ok: true, started: true };
}

/** MShop 同款手动升级：fetch → reset 到 origin/<分支> → 按需 npm ci → 按需 pm2 restart → 健康检查 */
async function applyGitUpdate(from, ctx = {}) {
  const repo = detectRepo();
  if (!repo) throw new Error('当前不是 Git 仓库部署，无法执行仓库更新');
  const branch = repo.branch;
  const ref = `origin/${branch}`;
  let beforeHead = '';
  try { beforeHead = (await gitExec(['rev-parse', 'HEAD'])).stdout.trim(); } catch {}
  ctx.beforeHead = beforeHead;
  setState('checking', 10, `正在检测仓库 ${repo.slug}…`, { from });
  await yieldTick();
  await gitExec(['fetch', 'origin', `${branch}:refs/remotes/${ref}`, '--quiet']);
  const remoteHead = await gitHead(ref);
  const changed = (await gitExec(['diff', '--name-only', 'HEAD', ref])).stdout.trim().split('\n').filter(Boolean);
  // beforeHead 来自 rev-parse（完整 hash），remoteHead.hash 来自 git log %h（短 hash），必须按短 hash 比较
  if (beforeHead.slice(0, remoteHead.hash.length) === remoteHead.hash) {
    const staleBefore = !staticDistStatus().synced;
    const prov = await provisionDeploy({ silent: true });
    setState('done', 100, prov.errors.length
      ? `当前已是最新版本 ${remoteHead.hash}，部分部署自愈未完成：${prov.errors.join('；')}`
      : `当前已是最新版本 ${remoteHead.hash}，静态页面与计划任务已就绪`, { from, to: from });
    return { ok: true, upToDate: true, from, to: from, appliedFiles: [], restartRequired: false, needReload: staleBefore };
  }
  setState('downloading', 35, `正在同步 ${beforeHead.slice(0, 8)} → ${remoteHead.hash}…`, { from });
  await yieldTick();
  // 与 MShop deploy-server.sh 同口径：reset 对齐跟踪文件，再清 dist 残留（data/ 未跟踪，绝不受影响）
  await gitExec(['reset', '--hard', ref]);
  await gitExec(['clean', '-fd', '--', 'h5/dist']);
  ctx.pulled = true;
  const needCi = changed.includes('h5/package-lock.json') || changed.includes('server/package-lock.json');
  const needRestart = changed.some(f => f.startsWith('server/src/') || f.endsWith('package-lock.json'));
  if (needCi) {
    setState('applying', 65, '依赖指纹变化，正在安装生产依赖…', { from });
    await yieldTick();
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const h5 = path.join(ROOT, 'h5');
    if (fs.existsSync(path.join(h5, 'package-lock.json'))) {
      await runCmd(npmCmd, ['ci', '--no-audit', '--no-fund'], h5, CI_TIMEOUT);
    }
  }
  setState('finalizing', 90, '正在同步静态页面与部署任务…', { from });
  const prov = await provisionDeploy();
  if (prov.errors.length) {
    logSelfHeal({ kind: 'update', action: '后台升级部署自愈部分未成功', message: prov.errors.join('；') });
  }
  await yieldTick();
  const repoVer = repoVersion();
  const to = repoVer && compareVersion(repoVer, from) > 0 ? repoVer : from;
  const prev = currentVersion();
  const now = new Date().toISOString();
  if (to !== from) {
    writeData(VERSION_FILE, {
      version: to, updatedAt: now, releaseNotes: `仓库更新（${remoteHead.hash}）`,
      history: [...(Array.isArray(prev.history) ? prev.history : []), {
        from, to, at: now, files: changed.slice(0, 20), source: 'git',
      }].slice(-30),
    });
  } else {
    // 版本号未变时只记提交，不写 V1.0.0 → V1.0.0 的伪版本跃迁记录
    writeData(VERSION_FILE, { ...prev, updatedAt: now, releaseNotes: `仓库更新（${remoteHead.hash}）` });
  }
  setState('done', 100, prov.errors.length
    ? `已同步至 ${remoteHead.hash}，部署自愈部分未成功：${prov.errors.join('；')}`
    : `已同步至 ${remoteHead.hash}，静态页面与计划任务已就绪，正在加载新版本`, {
    from: beforeHead.slice(0, 8), to: remoteHead.hash, restartRequired: needRestart,
  });
  logSelfHeal({
    kind: 'update', file: VERSION_FILE,
    action: to !== from ? `仓库自动更新 ${from} → ${to}` : `仓库已同步至 ${remoteHead.hash}`,
    message: remoteHead.hash,
  });
  recordUpdateSuccess();
  // 重启会中断当前 HTTP 响应：先回 200 再延迟重启（MShop 口径），随后轮询健康检查
  if (needRestart) {
    setTimeout(async () => {
      const pm2Name = deployRuntime().pm2Name;
      try {
        await runCmd('pm2', ['restart', pm2Name], ROOT, 30000);
        logSelfHeal({ kind: 'update', action: `pm2 restart ${pm2Name}`, message: remoteHead.hash });
      } catch (e) {
        logSelfHeal({ kind: 'update', action: `pm2 restart ${pm2Name} 失败`, message: String(e?.message || e) });
      }
      if (!await waitHealth()) {
        logSelfHeal({ kind: 'update', action: '健康检查未通过', message: `请查看 pm2 logs ${pm2Name}` });
      }
    }, 1500);
  }
  return {
    ok: true, upToDate: false, from, to, appliedFiles: changed.slice(0, 20),
    releaseNotes: remoteHead.subject, restartRequired: needRestart, needReload: true,
  };
}

/** 执行自动更新：检测 → 下载校验 → 备份 → 原子替换 → 写版本；失败自动回滚 */
export async function applyUpdate() {
  if (running) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  if (isSelfHealing()) return { error: '自愈进行中，已跳过更新以防循环', code: 'HEAL_BUSY' };
  const cool = checkUpdateCooldown();
  if (cool) return cool;
  running = true;
  const backups = [];
  const from = currentVersion().version;
  const gitCtx = { beforeHead: '', pulled: false };
  try {
    setState('checking', 5, '正在检测最新版本…', { from });
    await yieldTick();
    const { manifest, source, baseUrl } = await loadManifest();
    if (!manifest || !manifest.version) {
      if (!hasGitRepo() || !detectRepo()) throw new Error('未找到可用更新包（请配置远程清单 URL 或放入 updates/manifest.json）');
      return await applyGitUpdate(from, gitCtx);
    }
    const to = String(manifest.version);
    if (compareVersion(to, from) <= 0) {
      setState('done', 100, `当前已是最新版本 ${from}`, { from, to: from });
      recordUpdateSuccess();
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
    recordUpdateSuccess();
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
    recordUpdateFailure(msg);
    logSelfHeal({ kind: 'update', file: VERSION_FILE, action: '自动更新失败并回滚', message: `${msg}（回滚 ${rolled} 个文件）` });
    return { error: msg, code: 'UPDATE_FAILED', rolled };
  } finally {
    running = false;
  }
}
