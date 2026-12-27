import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { Readable } from 'node:stream';

// 隔离运行态，并用本地 mock 代替微信官方接口
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-wx-'));
process.env.DIVINATION_DATA_DIR = path.join(tmp, 'data');
fs.mkdirSync(path.join(tmp, 'data'), { recursive: true });

let lastCode = '';
const mock = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/oauth2/access_token') {
    lastCode = u.searchParams.get('code') || '';
    if (lastCode === 'bad_code') return res.end(JSON.stringify({ errcode: 40029, errmsg: 'invalid code' }));
    return res.end(JSON.stringify({
      access_token: 'mock_token_' + lastCode,
      openid: lastCode.startsWith('bind_') ? 'wx_openid_bind'
        : lastCode.startsWith('silent_') ? 'wx_openid_silent' : 'wx_openid_001',
      unionid: 'wx_union_001',
    }));
  }
  if (u.pathname === '/userinfo') {
    return res.end(JSON.stringify({ openid: 'wx_openid_001', nickname: '问道微信用户', headimgurl: 'https://example.com/a.png' }));
  }
  res.statusCode = 404;
  res.end('{}');
});
await new Promise(r => mock.listen(0, '127.0.0.1', r));
process.env.WECHAT_API_BASE = 'http://127.0.0.1:' + mock.address().port;

const db = await import('../src/store/db.js');
const wechat = await import('../src/store/wechat.js');
const users = await import('../src/store/users.js');
const { handleApi } = await import('../src/routes/api.js');

function fakeReq(method, p, { body, token, host = 'card.example.net', proto = 'https' } = {}) {
  const headers = { host, 'x-forwarded-proto': proto, 'x-client': 'web' };
  if (token) headers.authorization = 'Bearer ' + token;
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = headers;
  req.socket = { remoteAddress: '127.0.0.1' };
  return req;
}
function call(method, p, opts = {}) {
  return handleApi(fakeReq(method, p, opts), {}, new URL('http://localhost' + p));
}

test.after(() => new Promise(r => mock.close(r)));

test('敏感配置只写不读：空值/掩码不覆盖、指纹留痕、可显式清除', () => {
  const cfg1 = db.updateConfig({ wxAppId: 'wx1234567890abcdef', wxAppSecret: 'top_secret_001' });
  assert.equal('wxAppSecret' in cfg1, false);
  assert.equal(cfg1.wxAppSecretSet, true);
  assert.equal(cfg1.wxAppSecretFingerprint.length, 10);
  assert.equal(db.getSecret('wxAppSecret'), 'top_secret_001');

  const cfg2 = db.updateConfig({ wxAppSecret: '', wxAppId: 'wx9999999999abcdef' });
  assert.equal(db.getSecret('wxAppSecret'), 'top_secret_001');
  assert.equal(cfg2.wxAppSecretFingerprint, cfg1.wxAppSecretFingerprint);
  db.updateConfig({ wxAppSecret: '********' });
  assert.equal(db.getSecret('wxAppSecret'), 'top_secret_001');

  const cfg3 = db.updateConfig({ wxAppSecret: 'new_secret_002' });
  assert.equal(db.getSecret('wxAppSecret'), 'new_secret_002');
  assert.notEqual(cfg3.wxAppSecretFingerprint, cfg1.wxAppSecretFingerprint);
  assert.equal('wxAppSecret' in db.getConfig(), false);

  db.updateConfig({ wxAppSecret: '__CLEAR__' });
  assert.equal(db.getSecret('wxAppSecret'), '');
  assert.equal(db.getConfig().wxAppSecretSet, false);
});

test('微信 state 持久化与一次性消费、过期拒绝', () => {
  db.updateConfig({ wxLoginEnabled: true, wxAppId: 'wx1234567890abcdef', wxAppSecret: 'wechat_secret' });
  const origin = wechat.requestOrigin(fakeReq('GET', '/'));
  assert.equal(origin, 'https://card.example.net');
  const r = wechat.authorizeUrl(fakeReq('GET', '/', { host: 'localhost:5173', proto: 'http' }), { redirect: '/admin', userId: 'guest' });
  assert.ok(r.url.includes('redirect_uri=http%3A%2F%2Flocalhost%3A5173%2Fapi%2Fauth%2Fwechat%2Fcallback'));
  const item = wechat.consumeState(r.state);
  assert.equal(item.target, '/admin');
  assert.equal(wechat.consumeState(r.state), null);
  assert.equal(wechat.consumeState('forged'), null);
});

test('微信登录全链路：动态回调 URL、state 校验、code 换取身份、一次性消费与会话', async () => {
  db.updateConfig({ wxLoginEnabled: false, wxAppId: 'wx1234567890abcdef', wxAppSecret: 'wechat_secret' });
  const disabled = await call('GET', '/api/auth/wechat/url');
  assert.equal(disabled.status, 400);
  assert.equal(disabled.body.code, 'WX_DISABLED');

  db.updateConfig({ wxLoginEnabled: true });
  const st = await call('GET', '/api/meta/wechat');
  assert.equal(st.body.data.ready, true);
  assert.equal('wxAppSecret' in st.body.data, false);
  assert.equal(st.body.data.callbackUrl, 'https://card.example.net/api/auth/wechat/callback');

  const urlRes = await call('GET', '/api/auth/wechat/url?redirect=/admin&userId=guest_wx');
  assert.equal(urlRes.status, 200);
  const state = urlRes.body.data.state;
  assert.ok(urlRes.body.data.url.includes('state=' + encodeURIComponent(state)));

  // 无效 state 拒绝
  const badState = await call('GET', '/api/auth/wechat/callback?code=ok&state=invalid');
  assert.equal(badState.status, 302);
  assert.ok(badState.redirect.includes('err=wx_state'));

  // 用户拒绝授权：state 仍被消费，防重放
  const deny = await call('GET', '/api/auth/wechat/callback?state=' + encodeURIComponent(state));
  assert.ok(deny.redirect.includes('err=wx_denied'));
  assert.equal(wechat.consumeState(state), null);

  // 正式授权成功
  const url2 = await call('GET', '/api/auth/wechat/url?redirect=/admin&userId=guest_wx');
  const state2 = url2.body.data.state;
  db.addRecord({ userId: 'guest_wx', module: 'liuyao', input: '测试', result: { ok: 1 } });
  const ok = await call('GET', '/api/auth/wechat/callback?code=ok_code&state=' + encodeURIComponent(state2));
  assert.equal(ok.status, 302);
  assert.ok(ok.redirect.includes('wx_token='));
  assert.ok(ok.redirect.includes('redirect=%2Fadmin'));
  const token = decodeURIComponent(ok.redirect.match(/wx_token=([^&]+)/)[1]);
  const me = await call('GET', '/api/auth/me', { token });
  assert.equal(me.body.data.user.nickname, '问道微信用户');
  assert.equal(db.listRecords({ userId: me.body.data.user.id }).length, 1);
  assert.equal(lastCode, 'ok_code');

  // 同一 state 不可重复使用
  const replay = await call('GET', '/api/auth/wechat/callback?code=ok_code&state=' + encodeURIComponent(state2));
  assert.ok(replay.redirect.includes('err=wx_state'));

  // 同一 openid 再次登录复用同一用户
  const url3 = await call('GET', '/api/auth/wechat/url');
  const ok2 = await call('GET', '/api/auth/wechat/callback?code=ok_code_2&state=' + encodeURIComponent(url3.body.data.state));
  const token2 = decodeURIComponent(ok2.redirect.match(/wx_token=([^&]+)/)[1]);
  assert.equal((await call('GET', '/api/auth/me', { token: token2 })).body.data.user.id, me.body.data.user.id);

  // code 无效时不重试旧 code，明确提示重新授权
  const url4 = await call('GET', '/api/auth/wechat/url');
  const bad = await call('GET', '/api/auth/wechat/callback?code=bad_code&state=' + encodeURIComponent(url4.body.data.state));
  assert.ok(bad.redirect.includes('err=wx_failed'));
  assert.ok(decodeURIComponent(bad.redirect).includes('invalid code'));
});

test('微信内自动登录：独立开关 + snsapi_base 静默授权', async () => {
  db.updateConfig({ wxLoginEnabled: true, wxAutoLogin: false });
  const off = await call('GET', '/api/auth/wechat/url?auto=1');
  assert.equal(off.status, 400);
  assert.equal(off.body.code, 'WX_AUTO_DISABLED');

  db.updateConfig({ wxAutoLogin: true });
  const meta = await call('GET', '/api/meta/wechat');
  assert.equal(meta.body.data.autoLoginEnabled, true);
  assert.equal(meta.body.data.qrLoginEnabled, true);

  const r = await call('GET', '/api/auth/wechat/url?auto=1&redirect=/liuyao');
  assert.equal(r.status, 200);
  assert.ok(r.body.data.url.includes('scope=snsapi_base'));
  const stateItem = wechat.consumeState(r.body.data.state);
  assert.equal(stateItem.auto, true);
  assert.equal(stateItem.scope, 'snsapi_base');
  assert.equal(stateItem.target, '/liuyao');

  // 静默授权回调不拉用户资料，回落占位名且不覆盖已有资料
  const r2 = await call('GET', '/api/auth/wechat/url?auto=1');
  const cb = await call('GET', '/api/auth/wechat/callback?code=silent_code&state=' + encodeURIComponent(r2.body.data.state));
  assert.equal(cb.status, 302);
  const token = decodeURIComponent(cb.redirect.match(/wx_token=([^&]+)/)[1]);
  const me = await call('GET', '/api/auth/me', { token });
  assert.equal(me.body.data.user.nickname, '微信用户');
});

test('普通浏览器扫码登录：公众号 OAuth 一次性票据桥', async () => {
  db.updateConfig({ wxQrLogin: true });
  const created = await call('POST', '/api/auth/wechat/qr/create');
  assert.equal(created.status, 200);
  const { ticket, url } = created.body.data;
  assert.match(ticket, /^[0-9a-f]{32}$/);
  assert.ok(url.includes('/api/auth/wechat/qr/entry?ticket=' + ticket));

  const pending = await call('GET', '/api/auth/wechat/qr/status?ticket=' + ticket);
  assert.equal(pending.body.data.status, 'pending');

  const entry = await call('GET', '/api/auth/wechat/qr/entry?ticket=' + ticket);
  assert.equal(entry.status, 302);
  assert.ok(entry.redirect.includes('open.weixin.qq.com/connect/authorize'));
  assert.ok(entry.redirect.includes('scope=snsapi_userinfo'));
  const state = new URL(entry.redirect.replace('#wechat_redirect', '')).searchParams.get('state');
  assert.equal(wechat.consumeState(state).qrTicket, ticket);

  // 重新进入后再走完整回调，确认票据并给手机端展示成功页
  const entry2 = await call('GET', '/api/auth/wechat/qr/entry?ticket=' + ticket);
  const state2 = new URL(entry2.redirect.replace('#wechat_redirect', '')).searchParams.get('state');
  const cb = await call('GET', '/api/auth/wechat/callback?code=qr_ok_code&state=' + encodeURIComponent(state2));
  assert.equal(cb.status, 200);
  assert.match(cb.contentType, /text\/html/);
  assert.ok(cb.body.includes('扫码登录成功'));
  assert.equal(wechat.consumeState(state2), null);

  const confirmed = await call('GET', '/api/auth/wechat/qr/status?ticket=' + ticket);
  assert.equal(confirmed.body.data.status, 'confirmed');
  const token = confirmed.body.data.token;
  assert.equal((await call('GET', '/api/auth/me', { token })).body.data.user.id.startsWith('u_'), true);

  // 票据一次性消费，重复轮询返回 expired
  const again = await call('GET', '/api/auth/wechat/qr/status?ticket=' + ticket);
  assert.equal(again.body.data.status, 'expired');

  db.updateConfig({ wxQrLogin: false });
  const disabled = await call('POST', '/api/auth/wechat/qr/create');
  assert.equal(disabled.status, 400);
  assert.equal(disabled.body.code, 'WX_QR_DISABLED');
  db.updateConfig({ wxQrLogin: true });
});

test('已登录账号可绑定微信 openid', async () => {
  const admin = users.registerUser({ username: 'binduser', password: 'secret123' });
  const bind = await call('POST', '/api/auth/wechat/bind', { token: admin.token, body: { code: 'bind_code' } });
  assert.equal(bind.status, 200);
  assert.equal(users.findUserByWxOpenId('wx_openid_bind').id, admin.user.id);
  assert.equal((await call('POST', '/api/auth/wechat/bind')).status, 401);
});
