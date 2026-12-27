import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

// 隔离运行态，绝不触碰真实项目的 data/
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-local-login-'));
process.env.DIVINATION_DATA_DIR = path.join(tmp, 'data');
fs.mkdirSync(path.join(tmp, 'data'), { recursive: true });

const db = await import('../src/store/db.js');
const users = await import('../src/store/users.js');
const rateLimit = await import('../src/store/sendRateLimit.js');
const { handleApi } = await import('../src/routes/api.js');

function fakeReq(method, p, { body, token } = {}) {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = { 'x-client': 'web', ...(token ? { authorization: 'Bearer ' + token } : {}) };
  req.socket = { remoteAddress: '127.0.0.1' };
  return req;
}
function call(method, p, opts = {}) {
  return handleApi(fakeReq(method, p, opts), {}, new URL('http://localhost' + p));
}

test('手机号 / 邮箱验证码登录：发送、校验、建号与会话', async () => {
  const meta = await call('GET', '/api/meta/login');
  assert.equal(meta.status, 200);
  assert.equal(meta.body.data.localLoginEnabled, true);
  assert.equal(meta.body.data.localCodeMode, 'local');

  const bad = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '12345' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, 'BAD_PHONE');

  const sent = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13800138000' } });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.data.target, '138****8000');
  assert.match(sent.body.data.code, /^\d{6}$/);
  assert.equal(sent.body.data.expiresIn, 300);

  // 冷却期内不重复发送
  const again = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13800138000' } });
  assert.equal(again.status, 429);
  assert.equal(again.body.code, 'CODE_COOLDOWN');

  // 错误验证码不消耗次数上限、拒绝登录
  const wrong = await call('POST', '/api/auth/code/login', { body: { channel: 'phone', target: '13800138000', code: '000000' } });
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.code, 'BAD_CODE');

  const ok = await call('POST', '/api/auth/code/login', {
    body: { channel: 'phone', target: '13800138000', code: sent.body.data.code, userId: 'guest_phone_1' },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.created, true);
  assert.equal(ok.body.data.user.role, 'admin'); // 首位用户自动成为管理员
  assert.equal(ok.body.data.user.phone, '138****8000');
  assert.equal(users.userByToken(ok.body.data.token).id, ok.body.data.user.id);

  // 验证码一次性消费：重放失效
  const replay = await call('POST', '/api/auth/code/login', {
    body: { channel: 'phone', target: '13800138000', code: sent.body.data.code },
  });
  assert.equal(replay.status, 400);
  assert.equal(replay.body.code, 'CODE_EXPIRED');

  // 同一手机号再次获取验证码登录，复用同一账号（跳过冷却期以模拟时效经过）
  const raw = db.readData('users.json', {});
  raw.codes = (raw.codes || []).map(c => ({ ...c, createdAt: c.createdAt - 61000 }));
  db.writeData('users.json', raw);
  rateLimit._reset();
  const sent2 = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13800138000' } });
  assert.equal(sent2.status, 200);
  const login2 = await call('POST', '/api/auth/code/login', {
    body: { channel: 'phone', target: '138 0013 8000', code: sent2.body.data.code },
  });
  assert.equal(login2.status, 200);
  assert.equal(login2.body.data.created, false);
  assert.equal(login2.body.data.user.id, ok.body.data.user.id);

  // 邮箱通道独立建号
  const em = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'Dao@Example.com' } });
  assert.equal(em.status, 200);
  assert.equal(em.body.data.target, 'd***@example.com');
  const emLogin = await call('POST', '/api/auth/code/login', {
    body: { channel: 'email', target: 'dao@example.com', code: em.body.data.code },
  });
  assert.equal(emLogin.status, 200);
  assert.equal(emLogin.body.data.created, true);
  assert.equal(emLogin.body.data.user.role, 'user');
  assert.equal(emLogin.body.data.user.email, 'd***@example.com');
});

test('验证码绑定与后台本地登录方式配置、网关模式拒绝', async () => {
  const a = users.registerUser({ username: 'admin02', password: 'secret123' });
  const sent = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'bind@example.com' } });
  const bound = await call('POST', '/api/auth/code/bind', {
    token: a.token,
    body: { channel: 'email', target: 'bind@example.com', code: sent.body.data.code },
  });
  assert.equal(bound.status, 200);
  assert.equal(bound.body.data.user.email, 'b***@example.com');

  // 后台可关闭邮箱登录
  const cfg = db.updateConfig({ localEmailEnabled: false });
  assert.equal(cfg.localEmailEnabled, false);
  const off = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'other@example.com' } });
  assert.equal(off.status, 400);
  assert.equal(off.body.code, 'EMAIL_LOGIN_DISABLED');

  // 网关模式：未配置通道时明确报错，绝不静默吞错
  db.updateConfig({ localEmailEnabled: true, localCodeMode: 'gateway' });
  const gw = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'other@example.com' } });
  assert.equal(gw.status, 400);
  assert.equal(gw.body.code, 'SMTP_UNCONFIGURED');
  assert.equal((await users.requestLoginCode({ channel: 'phone', target: '13900139000' })).code, 'SMS_UNCONFIGURED');

  // 脏值回落 local
  db.writeData('config.json', { ...db.getConfig(), localCodeMode: 'bogus' });
  assert.equal(db.getConfig().localCodeMode, 'local');
});

test('统一注册与登录：用户名 / 手机号 / 邮箱任一均可配密码登录', async () => {
  const r = users.registerUser({
    username: '道门中人', phone: '13911112222', email: 'unified@example.com',
    password: 'secret123', nickname: '问道',
  });
  assert.equal(r.user.phone, '139****2222');
  assert.equal(r.user.email, 'u***@example.com');
  assert.equal(users.loginUser({ identifier: '道门中人', password: 'secret123' }).user.id, r.user.id);
  assert.equal(users.loginUser({ identifier: '13911112222', password: 'secret123' }).user.id, r.user.id);
  assert.equal(users.loginUser({ identifier: 'UNIFIED@example.com', password: 'secret123' }).user.id, r.user.id);
  // 兼容旧 username 字段传手机号 / 邮箱
  assert.equal(users.loginUser({ username: '13911112222', password: 'secret123' }).user.id, r.user.id);
  assert.equal(users.loginUser({ identifier: '13911112222', password: 'wrong' }).code, 'BAD_CREDENTIALS');

  // 唯一性：已被占用的手机 / 邮箱不可重复注册
  assert.equal(users.registerUser({ phone: '13911112222', password: 'secret123' }).code, 'PHONE_EXISTS');
  assert.equal(users.registerUser({ email: 'unified@example.com', password: 'secret123' }).code, 'EMAIL_EXISTS');
  assert.equal(users.registerUser({ password: 'secret123' }).code, 'NO_ACCOUNT');

  // 仅填手机号或邮箱也可注册，自动生成稳定用户名
  const onlyPhone = users.registerUser({ phone: '13733334444', password: 'secret123' });
  assert.equal(onlyPhone.user.username, 'ph_33334444');
  assert.equal(users.loginUser({ identifier: '13733334444', password: 'secret123' }).user.id, onlyPhone.user.id);
  const onlyEmail = users.registerUser({ email: 'solo@dao.cn', password: 'secret123' });
  assert.equal(onlyEmail.user.username, 'em_solo');
  assert.equal(users.loginUser({ identifier: 'solo@dao.cn', password: 'secret123' }).user.id, onlyEmail.user.id);

  // HTTP 登录接口支持 identifier 三种凭据
  const http = await call('POST', '/api/auth/login', { body: { identifier: '13911112222', password: 'secret123' } });
  assert.equal(http.status, 200);
  assert.equal(http.body.data.user.id, r.user.id);

  // 验证码登录与密码登录共用同一账号
  const raw = db.readData('users.json', {});
  raw.codes = (raw.codes || []).map(c => ({ ...c, createdAt: c.createdAt - 61000 }));
  db.writeData('users.json', raw);
  const sent = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13911112222' } });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  const byCode = await call('POST', '/api/auth/code/login', { body: { channel: 'phone', target: '13911112222', code: sent.body.data.code } });
  assert.equal(byCode.status, 200);
  assert.equal(byCode.body.data.created, false);
  assert.equal(byCode.body.data.user.id, r.user.id);
});

test('同一窗体登录 / 注册：未注册自动建号，已有账号验密登录，微信占位账号不可被冒领', async () => {
  const fresh = await call('POST', '/api/auth/login-or-register', { body: { identifier: '13955556666', password: 'secret123' } });
  assert.equal(fresh.status, 200);
  assert.equal(fresh.body.data.created, true);
  assert.ok(fresh.body.data.token);
  const userId = fresh.body.data.user.id;

  // 同一账号再次提交为登录，不新建用户
  const again = await call('POST', '/api/auth/login-or-register', { body: { identifier: '13955556666', password: 'secret123' } });
  assert.equal(again.status, 200);
  assert.equal(again.body.data.created, false);
  assert.equal(again.body.data.user.id, userId);

  // 密码错误明确拒绝，不得覆盖或绕过
  const wrong = await call('POST', '/api/auth/login-or-register', { body: { identifier: '13955556666', password: 'wrongpwd' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.code, 'BAD_CREDENTIALS');

  // 邮箱 / 用户名同样支持同窗体
  const byName = await call('POST', '/api/auth/login-or-register', { body: { identifier: '同窗道友', password: 'secret123' } });
  assert.equal(byName.body.data.created, true);
  const byMail = await call('POST', '/api/auth/login-or-register', { body: { identifier: 'TONGCHUANG@dao.cn', password: 'secret123' } });
  assert.equal(byMail.body.data.created, true);

  // 格式不合法与短密码拒绝
  assert.equal((await call('POST', '/api/auth/login-or-register', { body: { identifier: 'a', password: 'secret123' } })).body.code, 'BAD_ACCOUNT');
  assert.equal((await call('POST', '/api/auth/login-or-register', { body: { identifier: '13955550000', password: '123' } })).body.code, 'BAD_PASSWORD');

  // 微信静默建号无固定密码，不能被同窗体密码冒领
  const wxUser = users.createOrLoginWxUser({ openid: 'wx_unified_test', unionid: '' });
  const hijack = await call('POST', '/api/auth/login-or-register', { body: { identifier: wxUser.user.username, password: 'secret123' } });
  assert.equal(hijack.status, 401);
  assert.equal(hijack.body.code, 'BAD_CREDENTIALS');
});
