// 用户态唯一真相源：会话令牌存本地缓存，登录身份以服务端 /api/auth/me 为准
import { reactive } from 'vue';
import { apiGet, apiPost, getUserId } from './api.js';
import { getAuthToken, setAuthToken, clearAuthToken, load, save, remove } from './storage.js';

const USER_CACHE_KEY = 'auth_user';
const AUTO_TRIED_KEY = 'div_wx_auto_tried';
const AUTO_SUPPRESS_KEY = 'div_wx_auto_suppress';
const isWechat = typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent || '');
function sessionGet(key) {
  try { return sessionStorage.getItem(key); } catch { return ''; }
}
function sessionSet(key, val) {
  try { sessionStorage.setItem(key, val); } catch {}
}
function sessionDel(key) {
  try { sessionStorage.removeItem(key); } catch {}
}
export const auth = reactive({ user: null, ready: false });

function syncUser(user, token) {
  if (token) setAuthToken(token);
  auth.user = user || null;
  if (user) save(USER_CACHE_KEY, user);
  else remove(USER_CACHE_KEY);
}

export function isAdmin() { return !!(auth.user && auth.user.role === 'admin'); }

export async function loadMe() {
  const cached = load(USER_CACHE_KEY, null);
  if (cached && getAuthToken()) auth.user = cached;
  try {
    const r = await apiGet('/api/auth/me');
    syncUser(r && r.user ? r.user : null);
  } catch {
    syncUser(null);
  } finally {
    auth.ready = true;
  }
  return auth.user;
}

/** 统一账号登录：用户名 / 手机号 / 邮箱任一 + 密码 */
export async function login(identifier, password) {
  const r = await apiPost('/api/auth/login', { identifier, password });
  syncUser(r.user, r.token);
  return r;
}

/** 统一注册：用户名、手机号、邮箱至少填一项 + 密码 */
export async function register(payload) {
  const r = await apiPost('/api/auth/register', payload);
  syncUser(r.user, r.token);
  return r;
}

/** 同一表单登录/注册：已有账号验密登录，未注册自动建号 */
export async function signIn(identifier, password) {
  const r = await apiPost('/api/auth/login-or-register', { identifier, password });
  syncUser(r.user, r.token);
  return r;
}

export async function logout() {
  try { await apiPost('/api/auth/logout'); } catch {}
  syncUser(null);
  clearAuthToken();
  // 微信内静默自动登录不得在用户主动退出后立刻把他重新登录回去
  sessionSet(AUTO_SUPPRESS_KEY, '1');
}

export async function updateNickname(nickname) {
  const r = await apiPost('/api/auth/profile', { nickname });
  syncUser(r.user);
  return r.user;
}

/** 本地手机号 / 邮箱验证码快捷登录 */
export function sendLoginCode(channel, target) {
  return apiPost('/api/auth/code/send', { channel, target });
}
export async function loginByCode(channel, target, code) {
  const r = await apiPost('/api/auth/code/login', { channel, target, code });
  syncUser(r.user, r.token);
  return r;
}
export async function bindContact(channel, target, code) {
  const r = await apiPost('/api/auth/code/bind', { channel, target, code });
  syncUser(r.user);
  return r.user;
}

/** 微信授权回调落地：一次性 token 写入会话并拉取用户态 */
export async function acceptWxToken(token) {
  if (!token) return null;
  sessionDel(AUTO_SUPPRESS_KEY);
  syncUser(null, token);
  return loadMe();
}

/** 微信内置浏览器静默自动登录：snsapi_base 无弹窗，仅后台开关开启且未主动退出时触发一次 */
export async function maybeWechatAutoLogin() {
  if (!isWechat || auth.user || getAuthToken()) return false;
  if (sessionGet(AUTO_SUPPRESS_KEY) || sessionGet(AUTO_TRIED_KEY)) return false;
  const hash = typeof location !== 'undefined' ? location.hash : '';
  if (hash.includes('wx_token=') || hash.includes('err=')) return false;
  try {
    const m = await apiGet('/api/meta/login');
    if (!m?.wx?.ready || !m?.wx?.autoLoginEnabled) return false;
    sessionSet(AUTO_TRIED_KEY, '1');
    const rawTarget = (hash.startsWith('#') ? hash.slice(1) : hash).split('?')[0] || '/';
    const redirect = rawTarget.startsWith('/') && !rawTarget.startsWith('//') && rawTarget !== '/login' ? rawTarget : '/';
    const r = await apiGet('/api/auth/wechat/url?auto=1&redirect=' + encodeURIComponent(redirect)
      + '&userId=' + encodeURIComponent(getUserId()));
    if (r?.url) { location.href = r.url; return true; }
  } catch { /* 自动登录失败不阻断游客使用，已置 tried 防止循环跳转 */ }
  return false;
}

export function initAuth() {
  if (typeof window !== 'undefined') {
    window.addEventListener('divination:auth-expired', () => syncUser(null));
  }
  return loadMe();
}
