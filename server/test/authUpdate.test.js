import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';
import { Readable } from 'node:stream';
import { execFileSync } from 'node:child_process';

// 完全隔离运行态与更新目标，绝不触碰真实项目文件
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-authupd-'));
process.env.DIVINATION_PROJECT_ROOT = tmp;
process.env.DIVINATION_DATA_DIR = path.join(tmp, 'data');
process.env.DIVINATION_UPDATE_DIR = path.join(tmp, 'updates');
process.env.DIVINATION_ADMIN_USERS = 'admin01,boss01';
fs.mkdirSync(path.join(tmp, 'server/src'), { recursive: true });
fs.mkdirSync(path.join(tmp, 'data'), { recursive: true });
fs.mkdirSync(path.join(tmp, 'updates/files'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'README.md'), 'v1 content');

const db = await import('../src/store/db.js');
const users = await import('../src/store/users.js');
const updater = await import('../src/store/updater.js');
const { handleApi } = await import('../src/routes/api.js');

function fakeReq(method, p, { body, token, client = 'web', ip = '127.0.0.1' } = {}) {
  const headers = { 'x-client': client };
  if (token) headers.authorization = 'Bearer ' + token;
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = headers;
  req.socket = { remoteAddress: ip };
  return req;
}
function call(method, p, opts = {}) {
  return handleApi(fakeReq(method, p, opts), {}, new URL('http://localhost' + p));
}
const sha = (s) => crypto.createHash('sha256').update(Buffer.from(s)).digest('hex');

test('用户系统：注册、首位管理员、次位普通用户、登录与会话', () => {
  const a = users.registerUser({ username: '掌门人', password: 'secret123', nickname: '问道' });
  assert.equal(a.user.role, 'admin');
  assert.equal(a.user.nickname, '问道');
  assert.ok(a.token && a.token.length >= 32);
  assert.equal(users.userByToken(a.token).id, a.user.id);
  assert.equal(users.loginUser({ username: '掌门人', password: 'wrong' }).code, 'BAD_CREDENTIALS');
  assert.equal(users.loginUser({ username: '掌门人', password: 'secret123' }).user.id, a.user.id);

  const b = users.registerUser({ username: 'visitor01', password: 'secret123' });
  assert.equal(b.user.role, 'user');
  assert.equal(users.registerUser({ username: '掌门人', password: 'secret123' }).code, 'USER_EXISTS');
  assert.equal(users.registerUser({ username: 'ab', password: 'secret123' }).code, 'BAD_USERNAME');
  assert.equal(users.registerUser({ username: 'okuser', password: '123' }).code, 'BAD_PASSWORD');

  assert.equal(users.logoutUser(b.token), true);
  assert.equal(users.userByToken(b.token), null);
  assert.equal(users.updateProfile(a.user.id, { nickname: '易门' }).user.nickname, '易门');
  assert.equal(users.listUsers().total, 2);
});

test('后台接口鉴权与游客记录归并', async () => {
  const a = users.registerUser({ username: 'admin01', password: 'secret123' });
  const b = users.registerUser({ username: 'normal01', password: 'secret123' });
  const guest = 'guest_local_1';
  db.addRecord({ userId: guest, module: 'liuyao', input: '测试', result: { ok: 1 } });
  assert.equal(users.reassignRecords(guest, b.user.id), 1);
  assert.equal(db.listRecords({ userId: b.user.id }).length, 1);

  const me = await call('GET', '/api/auth/me', { token: a.token });
  assert.equal(me.body.data.user.role, 'admin');
  assert.equal((await call('GET', '/api/auth/me')).body.data.user, null);
  assert.equal((await call('GET', '/api/admin/overview')).status, 401);
  assert.equal((await call('GET', '/api/admin/overview', { token: b.token })).status, 403);
  assert.equal((await call('GET', '/api/admin/overview', { token: a.token })).status, 200);

  const login = await call('POST', '/api/auth/login', { body: { username: 'normal01', password: 'secret123', userId: guest } });
  assert.equal(login.status, 200);
  assert.ok(login.body.data.token);
  const logout = await call('POST', '/api/auth/logout', { token: login.body.data.token });
  assert.equal(logout.body.ok, true);
  assert.equal((await call('GET', '/api/auth/me', { token: login.body.data.token })).body.data.user, null);
});

test('版本比较与路径白名单', () => {
  assert.ok(updater.compareVersion('1.2.0', '1.1.9') > 0);
  assert.ok(updater.compareVersion('1.0.0', '1.0.1') < 0);
  assert.equal(updater.compareVersion('1.1.0', '1.1.0'), 0);
  assert.equal(updater.safeRelPath('../data/users.json'), '');
  assert.equal(updater.safeRelPath('/etc/passwd'), '');
  assert.equal(updater.safeRelPath('data/config.json'), '');
  assert.equal(updater.safeRelPath('server/src/app.js'), 'server/src/app.js');
});

test('本地发布包：检测版本号、进度与自动更新、失败回滚', async () => {
  const target = path.join(tmp, 'README.md');
  const newText = 'v1.1.0 content';
  fs.writeFileSync(path.join(tmp, 'updates/files/README.md'), newText);
  fs.writeFileSync(path.join(tmp, 'updates/manifest.json'), JSON.stringify({
    version: '1.1.0',
    releaseNotes: '新增自动更新与用户系统',
    files: [{ path: 'README.md', sha256: sha(newText) }],
  }));

  const chk = await updater.checkUpdate();
  assert.equal(chk.current, '1.0.0');
  assert.equal(chk.latest, '1.1.0');
  assert.equal(chk.hasUpdate, true);
  assert.equal(chk.source, 'local');

  const r = await updater.applyUpdate();
  assert.equal(r.ok, true);
  assert.equal(r.from, '1.0.0');
  assert.equal(r.to, '1.1.0');
  assert.equal(fs.readFileSync(target, 'utf8'), newText);
  assert.equal(updater.currentVersion().version, '1.1.0');
  assert.equal(updater.updateState().status, 'done');
  assert.equal(updater.updateState().percent, 100);
  assert.equal(db.getConfig().autoCheckUpdate, true);

  // 指纹不匹配：拒绝应用并回滚原文件
  fs.writeFileSync(path.join(tmp, 'updates/files/README.md'), 'tampered');
  fs.writeFileSync(path.join(tmp, 'updates/manifest.json'), JSON.stringify({
    version: '1.2.0',
    files: [{ path: 'README.md', sha256: sha(newText) }],
  }));
  const bad = await updater.applyUpdate();
  assert.equal(bad.error, '校验失败：README.md 指纹不匹配');
  assert.equal(fs.readFileSync(target, 'utf8'), newText);
  assert.equal(updater.currentVersion().version, '1.1.0');
  assert.equal(updater.updateState().status, 'error');
});

test('远程清单：可配置 URL 检测与应用更新', async () => {
  const text = 'v1.3.0 remote content';
  const srv = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.url === '/manifest.json') {
      res.end(JSON.stringify({ version: '1.3.0', releaseNotes: '远程包', baseUrl: 'http://127.0.0.1:' + srv.address().port + '/files/', files: [{ path: 'README.md', sha256: sha(text) }] }));
    } else if (req.url === '/files/README.md') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(text);
    } else { res.statusCode = 404; res.end('{}'); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  try {
    db.updateConfig({ updateSourceUrl: 'http://127.0.0.1:' + srv.address().port + '/manifest.json' });
    const chk = await updater.checkUpdate();
    assert.equal(chk.source, 'remote');
    assert.equal(chk.latest, '1.3.0');
    assert.equal(chk.hasUpdate, true);
    const r = await updater.applyUpdate();
    assert.equal(r.ok, true);
    assert.equal(r.to, '1.3.0');
    assert.equal(fs.readFileSync(path.join(tmp, 'README.md'), 'utf8'), text);
    assert.equal(updater.versionInfo().updateSourceUrl, 'http://127.0.0.1:' + srv.address().port + '/manifest.json');
  } finally {
    await new Promise(r => srv.close(r));
  }
});

test('版本与更新 HTTP 接口：公开版本号、管理员检测与启动更新', async () => {
  db.updateConfig({ updateSourceUrl: '' });
  const text = 'v1.4.0 http content';
  fs.writeFileSync(path.join(tmp, 'updates/files/README.md'), text);
  fs.writeFileSync(path.join(tmp, 'updates/manifest.json'), JSON.stringify({
    version: '1.4.0', files: [{ path: 'README.md', sha256: sha(text) }],
  }));
  const admin = users.registerUser({ username: 'boss01', password: 'secret123' });
  const ver = await call('GET', '/api/meta/version');
  assert.equal(ver.status, 200);
  assert.equal(ver.body.data.version, '1.3.0');
  assert.equal((await call('POST', '/api/admin/update/check')).status, 401);
  assert.equal((await call('POST', '/api/admin/update/check', { token: admin.token })).status, 200);
  const start = await call('POST', '/api/admin/update/apply', { token: admin.token });
  assert.equal(start.status, 200);
  assert.equal(start.body.data.started, true);
  // 等待异步更新完成
  for (let i = 0; i < 30; i++) {
    const s = await call('GET', '/api/admin/update/status', { token: admin.token });
    if (s.body.data.status === 'done' || s.body.data.status === 'error') break;
    await new Promise(r => setTimeout(r, 100));
  }
  assert.equal(updater.updateState().status, 'done');
});

test('无发布源时如实报告未检测到，绝不伪装成已是最新版', async () => {
  db.updateConfig({ updateSourceUrl: '' });
  fs.rmSync(path.join(tmp, 'updates', 'manifest.json'), { force: true });
  const chk = await updater.checkUpdate();
  assert.equal(chk.source, 'none');
  assert.equal(chk.noSource, true);
  assert.equal(chk.hasUpdate, false);
  assert.equal(chk.latest, '');
  assert.match(chk.message, /未检测到发布源/);
});

test('GitOps（MShop 口径）：本地 HEAD vs origin/main 提交对比、手动升级与同步开关', async () => {
  const gitRun = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const bare = path.join(tmp, '..', 'divination-remote-' + Date.now() + '.git');
  const clone = path.join(tmp, '..', 'divination-push-' + Date.now());
  fs.rmSync(path.join(tmp, '.git'), { recursive: true, force: true });
  fs.mkdirSync(bare, { recursive: true });
  try {
    gitRun(['init', '--bare', '-q', bare], tmp);
    gitRun(['init', '-b', 'main', '-q'], tmp);
    gitRun(['config', 'user.name', 'smoke'], tmp);
    gitRun(['config', 'user.email', 'smoke@example.com'], tmp);
    gitRun(['add', 'README.md'], tmp);
    gitRun(['commit', '-q', '-m', '初版上线'], tmp);
    gitRun(['remote', 'add', 'origin', bare], tmp);
    gitRun(['push', '-q', 'origin', 'main'], tmp);
    db.updateConfig({ deploySyncEnabled: true, deploySyncIntervalMinutes: 3 });

    const v1 = await updater.deployVersion();
    assert.equal(v1.available, true);
    assert.equal(v1.upToDate, true);
    assert.equal(v1.current.hash, v1.remote.hash);
    assert.equal(v1.autoUpdate.enabled, true);
    assert.equal(v1.autoUpdate.intervalMinutes, 3);
    const c1 = await updater.checkUpdate();
    assert.equal(c1.source, 'git');
    assert.equal(c1.hasUpdate, false);
    assert.equal(c1.upToDate, true);
    assert.match(c1.message, /当前已是最新版本/);

    // 远端推送新提交（不改变 VERSION 版本号，验证 MShop 提交对比口径）
    gitRun(['clone', '-q', '-b', 'main', bare, clone], tmp);
    gitRun(['config', 'user.name', 'smoke'], clone);
    gitRun(['config', 'user.email', 'smoke@example.com'], clone);
    fs.writeFileSync(path.join(clone, 'README.md'), 'v1.5.0 content');
    gitRun(['add', 'README.md'], clone);
    gitRun(['commit', '-q', '-m', '新版本发布'], clone);
    gitRun(['push', '-q', 'origin', 'main'], clone);

    const v2 = await updater.deployVersion();
    assert.equal(v2.upToDate, false);
    assert.notEqual(v2.current.hash, v2.remote.hash);
    assert.equal(v2.remote.subject, '新版本发布');
    const c2 = await updater.checkUpdate();
    assert.equal(c2.source, 'git');
    assert.equal(c2.hasUpdate, true);
    assert.equal(c2.latest, v2.remote.hash);
    assert.match(c2.message, /发现新版本/);

    // 手动升级：reset 到 origin/main，纯静态变更无需 pm2 restart
    const r = await updater.applyUpdate();
    assert.equal(r.ok, true);
    assert.equal(r.restartRequired, false);
    assert.equal(fs.readFileSync(path.join(tmp, 'README.md'), 'utf8'), 'v1.5.0 content');
    assert.equal(updater.updateState().status, 'done');
    assert.equal((await updater.deployVersion()).upToDate, true);

    // 仅本机回环接口：cron 读取同步开关，公网来源拒绝
    assert.equal((await call('GET', '/api/system/deploy-sync')).body.data.enabled, true);
    assert.equal((await call('GET', '/api/system/deploy-sync')).body.data.intervalMinutes, 3);
    assert.equal((await call('GET', '/api/system/deploy-sync', { ip: '8.8.8.8' })).status, 403);
  } finally {
    fs.rmSync(clone, { recursive: true, force: true });
    fs.rmSync(bare, { recursive: true, force: true });
  }
});

test('更新循环保护：同一失败连续出现时进入冷却，避免反复重试', async () => {
  db.updateConfig({ updateSourceUrl: 'http://127.0.0.1:1/broken-manifest.json' });
  const first = await updater.applyUpdate();
  assert.equal(first.code, 'UPDATE_FAILED');
  const second = await updater.applyUpdate();
  assert.equal(second.code, 'UPDATE_FAILED');
  const blocked = await updater.startUpdate();
  assert.equal(blocked.code, 'UPDATE_COOLDOWN');
  db.updateConfig({ updateSourceUrl: '' });
});
