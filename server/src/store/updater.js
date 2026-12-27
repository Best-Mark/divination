// 版本管理与自动更新引擎：本地 updates/ 发布目录 + 可配远程清单
// 分阶段进度、SHA-256 校验、备份、失败回滚、原子替换；绝不写死域名
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { readData, writeData, logSelfHeal } from './db.js';

const ROOT = path.resolve(process.env.DIVINATION_PROJECT_ROOT || process.cwd());
const UPDATE_DIR = process.env.DIVINATION_UPDATE_DIR || path.join(ROOT, 'updates');
const VERSION_FILE = 'version.json';
const STATE_FILE = 'update-state.json';
const FETCH_TIMEOUT = 8000;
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

async function fetchBuffer(url) {
  if (!/^https?:\/\//i.test(url)) throw new Error('远程更新地址无效');
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), FETCH_TIMEOUT) : null;
  try {
    const res = await fetch(url, { signal: ctrl?.signal });
    if (!res.ok) throw new Error(`拉取更新失败（HTTP ${res.status}）`);
    return Buffer.from(await res.arrayBuffer());
  } catch (e) {
    throw new Error(e?.name === 'AbortError' ? '拉取更新超时' : (e?.message || '拉取更新失败'));
  } finally { if (timer) clearTimeout(timer); }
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
  const { manifest, source, baseUrl } = await loadManifest();
  if (!manifest || !manifest.version) {
    return {
      current: cur.version, latest: cur.version, hasUpdate: false,
      releaseNotes: '', files: [], source, updateSourceUrl: cfg.updateSourceUrl || '',
      checkedAt: new Date().toISOString(), message: source === 'local' ? '未发现本地发布包（updates/manifest.json）' : '远程清单未包含版本号',
    };
  }
  const files = (Array.isArray(manifest.files) ? manifest.files : [])
    .map(f => ({ path: safeRelPath(f.path), sha256: String(f.sha256 || ''), url: f.url || '' }))
    .filter(f => f.path);
  const hasUpdate = compareVersion(manifest.version, cur.version) > 0;
  return {
    current: cur.version, latest: manifest.version, hasUpdate,
    releaseNotes: String(manifest.releaseNotes || ''),
    files, source, updateSourceUrl: cfg.updateSourceUrl || '',
    checkedAt: new Date().toISOString(),
    message: hasUpdate ? `发现新版本 ${manifest.version}` : `当前已是最新版本 ${cur.version}`,
  };
}

export function versionInfo() {
  const cur = currentVersion();
  const cfg = readData('config.json', {});
  return {
    version: cur.version, updatedAt: cur.updatedAt, releaseNotes: cur.releaseNotes,
    history: (Array.isArray(cur.history) ? cur.history : []).slice(-10).reverse(),
    updateSourceUrl: cfg.updateSourceUrl || '', autoCheckUpdate: cfg.autoCheckUpdate !== false,
    updateDir: UPDATE_DIR,
  };
}

/** 后台异步启动更新，立即返回；前端轮询 /api/admin/update/status 展示进度 */
export function startUpdate() {
  if (running || starting) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  starting = true;
  setState('checking', 0, '准备更新…');
  setImmediate(() => { starting = false; applyUpdate().catch(() => {}); });
  return { ok: true, started: true };
}

/** 执行自动更新：检测 → 下载校验 → 备份 → 原子替换 → 写版本；失败自动回滚 */
export async function applyUpdate() {
  if (running) return { error: '更新正在进行中', code: 'UPDATE_RUNNING' };
  running = true;
  const backups = [];
  const from = currentVersion().version;
  try {
    setState('checking', 5, '正在检测最新版本…', { from });
    await yieldTick();
    const { manifest, source, baseUrl } = await loadManifest();
    if (!manifest || !manifest.version) throw new Error('未找到可用更新包');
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
    const msg = String(e?.message || e);
    setState('error', 0, `更新失败：${msg}`, { from, error: msg });
    logSelfHeal({ kind: 'update', file: VERSION_FILE, action: '自动更新失败并回滚', message: `${msg}（回滚 ${rolled} 个文件）` });
    return { error: msg, code: 'UPDATE_FAILED', rolled };
  } finally {
    running = false;
  }
}
