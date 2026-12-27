import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { Readable } from 'node:stream';

// 隔离运行态，绝不触碰真实项目的 data/
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-gateway-'));
process.env.DIVINATION_DATA_DIR = path.join(tmp, 'data');
fs.mkdirSync(process.env.DIVINATION_DATA_DIR, { recursive: true });

const db = await import('../src/store/db.js');
const users = await import('../src/store/users.js');
const rateLimit = await import('../src/store/sendRateLimit.js');
const { handleApi } = await import('../src/routes/api.js');

function call(method, p, { body, token } = {}) {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = { 'x-client': 'web', ...(token ? { authorization: 'Bearer ' + token } : {}) };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://localhost' + p));
}

/** 最小 SMTP 服务器：捕获邮件正文，用于验证真实 SMTP 发送链路 */
function startSmtpMock() {
  const received = [];
  const server = net.createServer((sock) => {
    let buf = '';
    let inData = false;
    let dataBuf = '';
    sock.write('220 localhost ESMTP\r\n');
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end !== -1) {
          dataBuf += buf.slice(0, end);
          buf = buf.slice(end + 5);
          inData = false;
          received.push(dataBuf);
          dataBuf = '';
          sock.write('250 OK queued\r\n');
        }
        return;
      }
      let idx;
      while ((idx = buf.indexOf('\r\n')) !== -1) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        if (/^EHLO/i.test(line)) sock.write('250-localhost\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (/^AUTH PLAIN/i.test(line)) sock.write('235 Authentication successful\r\n');
        else if (/^MAIL FROM|^RCPT TO/i.test(line)) sock.write('250 OK\r\n');
        else if (/^DATA/i.test(line)) { inData = true; sock.write('354 End data with <CR><LF>.<CR><LF>\r\n'); }
        else if (/^QUIT/i.test(line)) { sock.write('221 Bye\r\n'); sock.end(); }
        else sock.write('250 OK\r\n');
      }
    });
    sock.on('error', () => {});
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, received, port: server.address().port })));
}

/** 最小 HTTP 短信网关：可切换成功 / 上游流控报错 */
function startSmsMock() {
  const received = [];
  let mode = 'ok';
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', d => { body += d; });
    req.on('end', () => {
      let payload = {};
      try { payload = JSON.parse(body || '{}'); } catch {}
      received.push(payload);
      res.setHeader('Content-Type', 'application/json');
      if (mode === 'dailyLimit') {
        res.statusCode = 400;
        res.end(JSON.stringify({ code: 'isv.BUSINESS_LIMIT_CONTROL', msg: '触发号码天级流控Permits:10' }));
      } else if (mode === 'throttle') {
        res.statusCode = 400;
        res.end(JSON.stringify({ code: 'isv.SMS_TEST', msg: '触发流控' }));
      } else {
        res.end(JSON.stringify({ code: 'OK', result: 'SUCCESS' }));
      }
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({
    server, received, port: server.address().port, setMode: m => { mode = m; },
  })));
}

test('邮件 SMTP 网关：真实发送捕获验证码，登录不回显验证码且验证码一次一用', async () => {
  const smtp = await startSmtpMock();
  try {
    db.updateConfig({
      localCodeMode: 'gateway',
      smtpHost: '127.0.0.1', smtpPort: smtp.port, smtpSecure: false,
      smtpUser: '', smtpPass: '', smtpFrom: 'dao@example.com',
    });
    rateLimit._reset();
    const sent = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'smtp@example.com' } });
    assert.equal(sent.status, 200, JSON.stringify(sent.body));
    assert.equal(sent.body.data.sent, true);
    assert.equal(sent.body.data.code, undefined, '网关模式绝不回显验证码');
    assert.equal(smtp.received.length, 1);
    const text = Buffer.from(smtp.received[0].split('\r\n\r\n')[1] || '', 'base64').toString('utf8');
    const code = (text.match(/验证码是：(\d{6})/) || [])[1];
    assert.match(code || '', /^\d{6}$/);

    const login = await call('POST', '/api/auth/code/login', {
      body: { channel: 'email', target: 'smtp@example.com', code },
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.data.token);
    // 冷却期内不可重复发送
    const again = await call('POST', '/api/auth/code/send', { body: { channel: 'email', target: 'smtp@example.com' } });
    assert.equal(again.status, 429);
    assert.equal(again.body.code, 'CODE_COOLDOWN');
  } finally { await new Promise(r => smtp.server.close(r)); }
});

test('短信 HTTP 网关：成功发送、上游流控转译且失败不消耗配额、每日上限', async () => {
  const sms = await startSmsMock();
  try {
    db.updateConfig({
      localCodeMode: 'gateway', smsRateWindowSec: 60, smsRateDailyMax: 2,
      smsEndpoint: `http://127.0.0.1:${sms.port}/send?sign={sign}`, smsMethod: 'POST',
      smsAppKey: 'testkey', smsAppSecret: 'testsecret', smsSignName: '周易易学', smsTemplateCode: 'SMS_001',
    });
    rateLimit._reset();

    // 上游天级流控 → 翻译成可执行提示，且不占用配额
    sms.setMode('dailyLimit');
    const fail = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13900001111' } });
    assert.equal(fail.status, 400);
    assert.equal(fail.body.code, 'SMS_SEND_FAILED');
    assert.match(fail.body.error, /明天再试/);
    assert.equal(sms.received.length, 1);
    assert.equal(rateLimit._store.size, 0, '失败发送不得消耗用户配额');

    // 同一号码立即重试成功（证明失败未扣配额）
    sms.setMode('ok');
    const ok1 = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13900001111' } });
    assert.equal(ok1.status, 200, JSON.stringify(ok1.body));
    assert.equal(ok1.body.data.sent, true);
    assert.equal(ok1.body.data.code, undefined);
    assert.equal(sms.received[1].sign, '周易易学');
    assert.equal(sms.received[1].template, 'SMS_001');
    assert.match(sms.received[1].code, /^\d{6}$/);
    const code1 = sms.received[1].code;
    const login = await call('POST', '/api/auth/code/login', { body: { channel: 'phone', target: '13900001111', code: code1 } });
    assert.equal(login.status, 200);

    // 冷却与每日上限分通道独立计数；把窗口设为 0 只验每日上限
    db.updateConfig({ smsRateWindowSec: 0, smsRateDailyMax: 2 });
    rateLimit._reset();
    const first = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13900003333' } });
    assert.equal(first.status, 200);
    const second = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13900003333' } });
    assert.equal(second.status, 200);
    const limit = await call('POST', '/api/auth/code/send', { body: { channel: 'phone', target: '13900003333' } });
    assert.equal(limit.status, 429);
    assert.equal(limit.body.code, 'CODE_DAILY_LIMIT');
    // 邮箱通道不受手机号限制影响（SMTP 服务已关闭，应报发送失败而非限流）
    const mail = await users.requestLoginCode({ channel: 'email', target: 'quota@example.com' });
    assert.equal(mail.code, 'SMTP_SEND_FAILED');
  } finally { await new Promise(r => sms.server.close(r)); }
});

test('网关密钥只写不读：空值与掩码绝不覆盖已存密钥，指纹可见、__CLEAR__ 可清除', async () => {
  const c1 = db.updateConfig({ smtpPass: 'my-secret-pass', smsAppSecret: 'my-sms-secret' });
  assert.equal(c1.smtpPass, undefined);
  assert.equal(c1.smsAppSecret, undefined);
  assert.equal(c1.smtpPassSet, true);
  assert.equal(c1.smsAppSecretSet, true);
  assert.match(c1.smtpPassFingerprint, /^[a-f0-9]{10}$/);

  const c2 = db.updateConfig({ smtpPass: '', smsAppSecret: '******', smtpHost: 'smtp.example.com' });
  assert.equal(c2.smtpHost, 'smtp.example.com');
  assert.equal(c2.smtpPassSet, true);
  assert.equal(c2.smsAppSecretSet, true);
  assert.equal(db.getSecret('smtpPass'), 'my-secret-pass');

  const c3 = db.updateConfig({ smtpPass: '__CLEAR__' });
  assert.equal(c3.smtpPassSet, false);
  assert.equal(db.getSecret('smtpPass'), '');

  const meta = await call('GET', '/api/meta/login');
  assert.equal(meta.status, 200);
  assert.equal(meta.body.data.smtpConfigured, true); // smtpHost 与 smtpFrom 已配置
  assert.equal(meta.body.data.smsConfigured, true);
  assert.equal(meta.body.data.smtpPass, undefined);
  assert.equal(meta.body.data.smsRateDailyMax, 2);
});
