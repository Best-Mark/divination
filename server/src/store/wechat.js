// 微信公众号网页授权登录：动态回调域名、持久化 state、一次性 code 换取身份
// 依赖仅 Node 内置 fetch，超时受控；AppSecret 只从 db.getSecret 读取，绝不回传
import crypto from 'node:crypto';
import * as db from './db.js';

const AUTH_BASE = 'https://open.weixin.qq.com/connect';
const API_BASE = process.env.WECHAT_API_BASE || 'https://api.weixin.qq.com/sns';
const CGI_BASE = process.env.WECHAT_CGI_BASE || API_BASE.replace(/\/sns\/?$/, '');
const TIMEOUT = 8000;
const STATE_MS = 5 * 60 * 1000;
const QR_TICKET_MS = 5 * 60 * 1000;
const STATE_FILE = 'wx-states.json';

/** 回调域名按当前请求动态推导，绝不写死 */
export function requestOrigin(req) {
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'localhost').split(',')[0].trim();
  const protoRaw = String(req.headers?.['x-forwarded-proto'] || (/^(localhost|127\.0\.0\.1|\[::1\])/.test(host) ? 'http' : 'https')).split(',')[0].trim();
  const proto = /^https?$/.test(protoRaw) ? protoRaw : 'https';
  return `${proto}://${host}`;
}

function safeTarget(target) {
  const s = String(target || '/');
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
}

function issueState(target, guestUserId, extra = {}) {
  const s = readStates();
  const now = Date.now();
  s.states = s.states.filter(x => Number(x.expiresAt) > now);
  const state = 'rt_' + crypto.randomBytes(4).toString('hex') + '_' + Buffer.from(safeTarget(target)).toString('base64url');
  s.states.push({
    state, target: safeTarget(target), guestUserId: String(guestUserId || 'guest'),
    auto: !!extra.auto, qrTicket: extra.qrTicket || '', scope: extra.scope || '',
    expiresAt: now + STATE_MS,
  });
  s.states = s.states.slice(-200);
  db.writeData(STATE_FILE, s);
  return state;
}

function readStates() { return db.readData(STATE_FILE, { states: [], tickets: [] }); }

/** 一次性消费 state：重启不丢失、重复回调直接拒绝 */
export function consumeState(state) {
  if (!state || typeof state !== 'string') return null;
  const s = readStates();
  const now = Date.now();
  const idx = s.states.findIndex(x => x.state === state && Number(x.expiresAt) > now);
  if (idx < 0) return null;
  const item = s.states.splice(idx, 1)[0];
  s.states = s.states.filter(x => Number(x.expiresAt) > now);
  db.writeData(STATE_FILE, s);
  return item;
}

export function status(req) {
  const cfg = db.getRawConfig();
  const appId = cfg.wxAppId || '';
  const secretSet = !!db.getSecret('wxAppSecret');
  return {
    enabled: !!cfg.wxLoginEnabled,
    ready: !!cfg.wxLoginEnabled && !!appId && secretSet,
    appId,
    appIdSet: !!appId,
    appSecretSet: secretSet,
    appSecretFingerprint: cfg.wxAppSecretFingerprint || '',
    callbackPath: cfg.wxCallbackPath,
    callbackUrl: requestOrigin(req) + cfg.wxCallbackPath,
    scope: cfg.wxScope,
    autoLoginEnabled: !!cfg.wxAutoLogin && !!cfg.wxLoginEnabled && !!appId && secretSet,
    qrLoginEnabled: !!cfg.wxQrLogin && !!cfg.wxLoginEnabled && !!appId && secretSet,
  };
}

export function authorizeUrl(req, { redirect = '/', userId = 'guest', scope, auto = false, qrTicket = '' } = {}) {
  const cfg = db.getRawConfig();
  if (!cfg.wxLoginEnabled) throw Object.assign(new Error('微信公众号登录未开启'), { code: 'WX_DISABLED' });
  const appId = cfg.wxAppId || '';
  const secret = db.getSecret('wxAppSecret');
  if (!appId || !secret) throw Object.assign(new Error('请先在后台配置微信公众号 AppID 与 AppSecret'), { code: 'WX_NOT_CONFIGURED' });
  const useScope = scope === 'snsapi_base' || scope === 'snsapi_userinfo' ? scope : cfg.wxScope;
  const state = issueState(redirect, userId, { auto, qrTicket, scope: useScope });
  const redirectUri = requestOrigin(req) + cfg.wxCallbackPath;
  const url = `${AUTH_BASE}/authorize?appid=${encodeURIComponent(appId)}`
    + `&redirect_uri=${encodeURIComponent(redirectUri)}`
    + `&response_type=code&scope=${encodeURIComponent(useScope)}`
    + `&state=${encodeURIComponent(state)}#wechat_redirect`;
  return { url, state, redirectUri, scope: useScope };
}

/** 普通浏览器扫码登录：一次性票据 + 公众号 OAuth 回调回填，无需开放平台或消息事件推送 */
export function createQrTicket(req) {
  const cfg = db.getRawConfig();
  if (!cfg.wxLoginEnabled || !cfg.wxQrLogin) throw Object.assign(new Error('微信扫码登录未开启'), { code: 'WX_QR_DISABLED' });
  if (!cfg.wxAppId || !db.getSecret('wxAppSecret')) {
    throw Object.assign(new Error('请先在后台配置微信公众号 AppID 与 AppSecret'), { code: 'WX_NOT_CONFIGURED' });
  }
  const s = readStates();
  const now = Date.now();
  s.tickets = (Array.isArray(s.tickets) ? s.tickets : []).filter(t => Number(t.expiresAt) > now && t.status === 'pending');
  const ticket = crypto.randomBytes(16).toString('hex');
  s.tickets.push({ ticket, status: 'pending', createdAt: now, expiresAt: now + QR_TICKET_MS });
  s.tickets = s.tickets.slice(-100);
  db.writeData(STATE_FILE, s);
  return { ticket, url: `${requestOrigin(req)}/api/auth/wechat/qr/entry?ticket=${ticket}`, expiresIn: QR_TICKET_MS / 1000 };
}

export function qrTicketStatus(ticket) {
  const s = readStates();
  const item = (s.tickets || []).find(t => t.ticket === ticket);
  if (!item) return { status: 'expired' };
  if (Number(item.expiresAt) <= Date.now()) return { status: 'expired' };
  return item.status === 'confirmed' ? { status: 'confirmed', token: item.token || '' } : { status: 'pending' };
}

/** 回调确认后一次性消费票据，浏览器轮询取走 token 后即删除 */
export function confirmQrTicket(ticket, token) {
  if (!ticket || !token) return false;
  const s = readStates();
  const item = (s.tickets || []).find(t => t.ticket === ticket && Number(t.expiresAt) > Date.now());
  if (!item || item.status !== 'pending') return false;
  item.status = 'confirmed';
  item.token = token;
  db.writeData(STATE_FILE, s);
  return true;
}

export function consumeQrTicket(ticket) {
  const s = readStates();
  const idx = (s.tickets || []).findIndex(t => t.ticket === ticket);
  if (idx < 0) return null;
  const item = s.tickets.splice(idx, 1)[0];
  db.writeData(STATE_FILE, s);
  return item;
}

async function fetchJson(url, label = '微信授权') {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT) : null;
  try {
    const res = await fetch(url, { signal: ctrl?.signal });
    const json = await res.json();
    if (!res.ok) throw new Error(`微信接口返回 HTTP ${res.status}`);
    if (json && json.errcode) throw new Error(`${label}失败（${json.errcode} ${json.errmsg || ''}）`);
    return json;
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error(`${label}请求超时，请重新发起授权`);
    if (e?.message?.startsWith('微信')) throw e;
    throw new Error(`${label}服务暂不可用：${e?.message || e}`);
  } finally { if (timer) clearTimeout(timer); }
}

/** 一次性 code 换取 openid 与用户资料；失败必须重新发起授权，绝不重试旧 code */
export async function exchangeCode(code, { scope } = {}) {
  if (!code || typeof code !== 'string') throw new Error('缺少微信授权 code，请重新发起授权');
  const cfg = db.getRawConfig();
  const appId = cfg.wxAppId || '';
  const secret = db.getSecret('wxAppSecret');
  if (!appId || !secret) throw new Error('微信公众号参数未配置完整');
  const tokenUrl = `${API_BASE}/oauth2/access_token?appid=${encodeURIComponent(appId)}`
    + `&secret=${encodeURIComponent(secret)}&code=${encodeURIComponent(code)}&grant_type=authorization_code`;
  const token = await fetchJson(tokenUrl);
  if (!token.openid) throw new Error('微信未返回用户标识，请重新发起授权');
  const useScope = scope === 'snsapi_base' || scope === 'snsapi_userinfo' ? scope : cfg.wxScope;
  let nickname = '', avatar = '';
  if (useScope === 'snsapi_userinfo' && token.access_token) {
    try {
      const info = await fetchJson(`${API_BASE}/userinfo?access_token=${encodeURIComponent(token.access_token)}&openid=${encodeURIComponent(token.openid)}&lang=zh_CN`);
      nickname = String(info.nickname || '').slice(0, 24);
      avatar = String(info.headimgurl || '').slice(0, 500);
    } catch {
      // 资料拉取失败不阻断登录，回落微信用户占位名
    }
  }
  return { openid: token.openid, unionid: token.unionid || '', nickname, avatar };
}

// 微信分享卡片 JS-SDK 签名：access_token / jsapi_ticket 进程内缓存，失败不缓存、不阻断页面
let jsapiCache = { token: '', tokenExp: 0, ticket: '', ticketToken: '', ticketExp: 0 };
async function accessToken() {
  const cfg = db.getRawConfig();
  const appId = cfg.wxAppId || '';
  const secret = db.getSecret('wxAppSecret');
  if (!appId || !secret) throw Object.assign(new Error('微信公众号参数未配置完整'), { code: 'WX_NOT_CONFIGURED' });
  if (jsapiCache.token && jsapiCache.tokenExp > Date.now() + 60 * 1000) return { appId, token: jsapiCache.token };
  const j = await fetchJson(`${CGI_BASE}/cgi-bin/token?grant_type=client_credential`
    + `&appid=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}`, '微信接口');
  if (!j.access_token) throw new Error('微信未返回 access_token');
  jsapiCache.token = j.access_token;
  jsapiCache.tokenExp = Date.now() + Math.max(60, (Number(j.expires_in) || 7200) - 120) * 1000;
  return { appId, token: j.access_token };
}
async function jsapiTicket(token) {
  if (jsapiCache.ticket && jsapiCache.ticketToken === token && jsapiCache.ticketExp > Date.now() + 60 * 1000) return jsapiCache.ticket;
  const j = await fetchJson(`${CGI_BASE}/cgi-bin/ticket/getticket?access_token=${encodeURIComponent(token)}&type=jsapi`, '微信接口');
  if (!j.ticket) throw new Error('微信未返回 jsapi_ticket');
  jsapiCache.ticket = j.ticket;
  jsapiCache.ticketToken = token;
  jsapiCache.ticketExp = Date.now() + Math.max(60, (Number(j.expires_in) || 7200) - 120) * 1000;
  return j.ticket;
}

/** 生成微信 JS-SDK 分享签名：签名 URL 按当前请求域名动态推导，绝不写死 */
export async function jsapiSignature(req, path) {
  const cfg = db.getRawConfig();
  // 分享卡片 JS-SDK 与登录开关解耦：只要公众号参数齐全即可定制分享卡片
  if (!cfg.wxAppId || !db.getSecret('wxAppSecret')) {
    return { enabled: false, reason: '微信公众号 AppID 或 AppSecret 未配置' };
  }
  const raw = String(path || '/');
  const safePath = raw.startsWith('/') && !raw.startsWith('//') ? raw.slice(0, 300) : '/';
  const url = requestOrigin(req) + safePath;
  const { appId, token } = await accessToken();
  const ticket = await jsapiTicket(token);
  const nonceStr = crypto.randomBytes(8).toString('hex');
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto.createHash('sha1')
    .update(`jsapi_ticket=${ticket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`)
    .digest('hex');
  return { enabled: true, appId, timestamp, nonceStr, signature, url };
}
