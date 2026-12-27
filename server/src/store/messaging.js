// 真实验证码下发通道：邮件 SMTP（零外部依赖）+ 短信通用 HTTP 网关
// 所有外部调用均带超时与明确错误，失败绝不静默吞错、绝不回显验证码
import net from 'node:net';
import tls from 'node:tls';
import { getRawConfig, logSelfHeal } from './db.js';

const TIMEOUT_MS = 8000;
const stripCrlf = s => String(s ?? '').replace(/[\r\n<>]/g, '');

/** 上游网关报错翻译为可执行提示（原始信息仅留服务端自愈日志排查，参照 MShop sms.js） */
function translateUpstreamError(raw, channel) {
  const s = String(raw || '');
  const kind = channel === 'phone' ? '短信' : '邮件';
  if (/超时|timeout|ETIMEDOUT|ECONNRESET|abort/i.test(s)) return `${kind}网关响应超时，请稍后再试`;
  if (/天级流控|BUSINESS_LIMIT_CONTROL|每日.*上限|daily limit/i.test(s)) return `今日${kind}发送次数已达上限，请明天再试`;
  if (/流控|频繁|Frequency|Limit|isv\.SMS_TEST|Too Many/i.test(s)) return '发送过于频繁，请稍后再试';
  return `${kind}发送失败，请稍后再试`;
}

/** 最小 SMTP 客户端：支持 465 SSL、587 STARTTLS、AUTH PLAIN / LOGIN */
function sendSmtp({ host, port, secure, user, pass, from, to, subject, text }) {
  return new Promise((resolve, reject) => {
    let sock = null;
    let done = false;
    let buf = '';
    let lines = [];
    let upgraded = false;
    let phase = 'greeting'; // greeting -> ehlo -> auth -> mailfrom -> rcptto -> data -> body -> quit
    let authStep = 0;       // 1=PLAIN 已发 2=LOGIN 发起/等用户名 3=等密码
    let authTriedLogin = false;

    const finish = (err) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { sock && sock.destroy(); } catch {}
      err ? reject(err) : resolve();
    };
    const timer = setTimeout(() => finish(new Error('邮件服务器连接超时')), TIMEOUT_MS);
    const send = (cmd) => { try { sock.write(cmd + '\r\n'); } catch (e) { finish(e); } };

    function onData(chunk) {
      buf += chunk.toString('utf8');
      let idx;
      while ((idx = buf.indexOf('\r\n')) !== -1) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        lines.push(line);
        // SMTP 多行响应：前 3 位相同且第 4 位为 '-'，继续等下一行
        if (line[3] === '-') continue;
        const code = Number(line.slice(0, 3));
        const full = lines.join('\n');
        lines = [];
        handle(code, full);
        if (done) return;
      }
    }

    // 显式阶段机：不依赖服务器回显命令文本（多数 SMTP 服务器只回 250 OK）
    function handle(code, full) {
      if (code >= 400) {
        // 部分服务器不支持 AUTH PLAIN（504）或拒绝（535），回落 AUTH LOGIN
        if (phase === 'auth' && authStep === 1 && !authTriedLogin && (code === 504 || code === 535)) {
          authTriedLogin = true;
          authStep = 2;
          send('AUTH LOGIN');
          return;
        }
        return finish(new Error(`邮件服务器返回 ${code}：${full.slice(0, 160)}`));
      }
      if (phase === 'greeting' && code === 220) {
        // STARTTLS 升级后再次收到 220，此时切换 TLS 套字
        if (upgraded && sock && !sock.encrypted) {
          const plain = sock;
          plain.removeListener('data', onData);
          plain.removeListener('error', finish);
          const tlsSock = tls.connect({ socket: plain, servername: host, rejectUnauthorized: true });
          sock = tlsSock;
          tlsSock.on('data', onData);
          tlsSock.on('error', finish);
        }
        phase = 'ehlo';
        send('EHLO localhost');
        return;
      }
      if (phase === 'ehlo' && code === 250) {
        if (!upgraded && !secure && /STARTTLS/i.test(full)) {
          upgraded = true;
          send('STARTTLS');
          return;
        }
        if (user && pass) {
          phase = 'auth';
          authStep = 1;
          send('AUTH PLAIN ' + Buffer.from(`\0${user}\0${pass}`, 'utf8').toString('base64'));
        } else {
          phase = 'mailfrom';
          send(`MAIL FROM:<${stripCrlf(from)}>`);
        }
        return;
      }
      if (phase === 'auth') {
        if (code === 235) { phase = 'mailfrom'; send(`MAIL FROM:<${stripCrlf(from)}>`); return; }
        if (code === 334 && authStep === 2) { authStep = 3; send(Buffer.from(String(user), 'utf8').toString('base64')); return; }
        if (code === 334 && authStep === 3) { authStep = 4; send(Buffer.from(String(pass), 'utf8').toString('base64')); return; }
        return finish(new Error(`邮件认证异常 ${code}：${full.slice(0, 160)}`));
      }
      if (phase === 'mailfrom' && code === 250) { phase = 'rcptto'; send(`RCPT TO:<${stripCrlf(to)}>`); return; }
      if (phase === 'rcptto' && code === 250) { phase = 'data'; send('DATA'); return; }
      if (phase === 'data' && code === 354) {
        phase = 'body';
        const subjectB64 = Buffer.from(String(subject || ''), 'utf8').toString('base64');
        const bodyB64 = Buffer.from(String(text || ''), 'utf8').toString('base64');
        const msg = [
          `From: ${stripCrlf(from)}`,
          `To: ${stripCrlf(to)}`,
          `Subject: =?UTF-8?B?${subjectB64}?=`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
          'Content-Transfer-Encoding: base64',
          '',
          bodyB64,
          '.',
        ].join('\r\n');
        sock.write(msg + '\r\n');
        return;
      }
      if (phase === 'body' && code === 250) { phase = 'quit'; send('QUIT'); return; }
      if (phase === 'quit') { finish(null); return; }
      finish(new Error(`邮件协议异常 ${code}：${full.slice(0, 160)}`));
    }

    try {
      const opts = { host, port: Number(port) || 465, servername: host, rejectUnauthorized: true };
      sock = secure ? tls.connect(opts) : net.connect(opts);
      sock.setTimeout(TIMEOUT_MS, () => finish(new Error('邮件服务器连接超时')));
      sock.on('data', onData);
      sock.on('error', finish);
      sock.on('close', () => { if (!done) finish(new Error('邮件连接提前关闭')); });
    } catch (e) { finish(e); }
  });
}

/** 发送邮件验证码；缺少 SMTP 配置时明确提示，不静默跳过 */
export async function sendEmailCode(email, code) {
  const cfg = getRawConfig();
  if (!cfg.smtpHost || !cfg.smtpFrom) {
    return { error: '邮件网关未配置：请在后台「快捷登录 → 邮件 SMTP 网关」填写服务器与发件人', code: 'SMTP_UNCONFIGURED' };
  }
  const subject = `${cfg.siteName || '周易易学工具'} · 登录验证码`;
  const text = `你的登录验证码是：${code}\n5 分钟内有效，一次一用。若非本人操作请忽略。`;
  try {
    await sendSmtp({
      host: cfg.smtpHost, port: cfg.smtpPort, secure: !!cfg.smtpSecure,
      user: cfg.smtpUser, pass: cfg.smtpPass, from: cfg.smtpFrom, to: email, subject, text,
    });
    logSelfHeal({ kind: 'auth', action: '邮件验证码已通过 SMTP 发送', message: `SMTP ${cfg.smtpHost}` });
    return { ok: true, sent: true };
  } catch (e) {
    const raw = e?.message || String(e);
    logSelfHeal({ kind: 'auth', action: '邮件验证码发送失败', message: `SMTP ${cfg.smtpHost}: ${raw}` });
    return { error: translateUpstreamError(raw, 'email'), code: 'SMTP_SEND_FAILED' };
  }
}

/** 通过通用 HTTP 短信网关发送验证码；占位符 {code} {phone} {sign} {template} 适用阿里云/腾讯云/聚合等 REST 接口 */
export async function sendSmsCode(phone, code) {
  const cfg = getRawConfig();
  if (!cfg.smsEndpoint || !cfg.smsAppKey) {
    return { error: '短信网关未配置：请在后台「快捷登录 → 短信 HTTP 网关」填写接口地址与 AppKey', code: 'SMS_UNCONFIGURED' };
  }
  const fill = s => String(s ?? '')
    .replace(/\{code\}/g, encodeURIComponent(code))
    .replace(/\{phone\}/g, encodeURIComponent(phone))
    .replace(/\{sign\}/g, encodeURIComponent(cfg.smsSignName || ''))
    .replace(/\{template\}/g, encodeURIComponent(cfg.smsTemplateCode || ''));
  const url = fill(cfg.smsEndpoint);
  const params = {
    appkey: cfg.smsAppKey,
    ...(cfg.smsAppSecret ? { appsecret: cfg.smsAppSecret } : {}),
    phone, code,
    ...(cfg.smsSignName ? { sign: cfg.smsSignName } : {}),
    ...(cfg.smsTemplateCode ? { template: cfg.smsTemplateCode } : {}),
  };
  const isGet = cfg.smsMethod === 'GET';
  const target = isGet ? url + (url.includes('?') ? '&' : '?') + new URLSearchParams(params).toString() : url;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null;
  try {
    const res = await fetch(target, {
      method: isGet ? 'GET' : 'POST',
      headers: isGet ? {} : { 'Content-Type': 'application/json' },
      ...(isGet ? {} : { body: JSON.stringify(params) }),
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    const txt = (await res.text()).slice(0, 500);
    let json = null;
    try { json = JSON.parse(txt); } catch {}
    const failed = !res.ok || json?.success === false
      || (json && (json.code !== undefined) && !/^(0|200|ok|success)$/i.test(String(json.code)));
    if (failed) throw new Error(`HTTP ${res.status} ${txt.slice(0, 160)}`);
    logSelfHeal({ kind: 'auth', action: '短信验证码已通过 HTTP 网关发送', message: `网关 ${new URL(url).host}` });
    return { ok: true, sent: true };
  } catch (e) {
    const raw = e?.name === 'AbortError' ? '网关响应超时' : (e?.message || String(e));
    logSelfHeal({ kind: 'auth', action: '短信验证码发送失败', message: `${url.slice(0, 120)}: ${raw}` });
    return { error: translateUpstreamError(raw, 'phone'), code: 'SMS_SEND_FAILED' };
  } finally { if (timer) clearTimeout(timer); }
}

/** 网关模式统一入口：按通道分发，绝不回显验证码 */
export async function sendGatewayCode({ channel, target, code }) {
  return channel === 'phone' ? sendSmsCode(target, code) : sendEmailCode(target, code);
}
