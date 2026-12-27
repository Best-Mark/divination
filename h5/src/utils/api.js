// 统一请求封装：开发期走 Vite 代理 /api，生产可用 VITE_API_BASE 指向后端
// 自愈：超时控制 + 瞬时失败自动重试 + 响应结构校验 + 明确错误文案
import { reportHeal } from './selfHeal.js';
import { load, getAuthToken, clearAuthToken } from './storage.js';

const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
// 网页端来源标识：服务端据此输出放开口径（小程序保留审核口径）
const CLIENT_HEADER = { 'X-Client': 'web' };
const MAX_RETRY = 2;
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function retryable(method, path) {
  if (method === 'GET') return true;
  if (method === 'POST') return !/^\/api\/(admin|records)/.test(path);
  return false;
}

async function request(method, path, body) {
  const url = BASE + path + (method === 'GET' || method === 'DELETE'
    ? (path.includes('?') ? '&' : '?') + 'userId=' + encodeURIComponent(getUserId())
    : '');
  const timeout = method === 'POST' ? 12000 : 6000;
  const canRetry = retryable(method, path);
  let lastErr = null;

  for (let attempt = 0; attempt <= (canRetry ? MAX_RETRY : 0); attempt++) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null;
    let res;
    const token = getAuthToken();
    try {
      res = await fetch(url, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...CLIENT_HEADER,
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify({ ...body, userId: getUserId() }) } : {}),
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
    } catch (e) {
      if (timer) clearTimeout(timer);
      const aborted = e && e.name === 'AbortError';
      lastErr = new Error(aborted ? '服务响应超时' : '网络连接异常');
      if (canRetry && attempt < MAX_RETRY) {
        reportHeal('api', `${method} ${path} ${lastErr.message}`, `自动重试 ${attempt + 1}/${MAX_RETRY}`, true, 'api');
        await new Promise(r => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      break;
    }
    if (timer) clearTimeout(timer);

    let json;
    try { json = await res.json(); }
    catch { lastErr = new Error('服务响应异常，请确认排盘服务已启动'); }
    if (json && typeof json === 'object') {
      if (json.ok === true && json.data !== undefined && json.data !== null) return json.data;
      if (json.ok === true) lastErr = new Error('服务返回空数据，请重试');
      else {
        if (res.status === 401 && path !== '/api/auth/login') {
          clearAuthToken();
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('divination:auth-expired'));
        }
        lastErr = new Error(json.error || `请求失败（${res.status}）`);
      }
    }
    if (canRetry && attempt < MAX_RETRY && (RETRYABLE_STATUS.has(res.status) || res.status === 0)) {
      reportHeal('api', `${method} ${path} HTTP ${res.status}`, `自动重试 ${attempt + 1}/${MAX_RETRY}`, true, 'api');
      await new Promise(r => setTimeout(r, 250 * (attempt + 1)));
      continue;
    }
    break;
  }
  const retries = canRetry ? MAX_RETRY : 0;
  const suffix = /超时|网络|响应异常|空数据/.test(lastErr?.message || '') && retries ? `（已自动重试 ${retries} 次）` : '';
  throw new Error(`${lastErr?.message || '请求失败'}${suffix}`);
}

export function apiPost(path, body = {}) { return request('POST', path, body); }
export function apiGet(path) { return request('GET', path); }
export function apiDelete(path) { return request('DELETE', path); }

export function getUserId() {
  try {
    const id = load('user_id', 'guest');
    return typeof id === 'string' && id && id.length <= 64 && id !== 'null' && id !== 'undefined' ? id : 'guest';
  } catch { return 'guest'; }
}
