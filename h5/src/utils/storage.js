// 本地缓存：六爻中断恢复 / 游客记录 / 偏好
// 自愈：损坏 JSON 自动清理、配额超限淘汰旧缓存、写入失败降级内存暂存
import { reportHeal } from './selfHeal.js';

const PREFIX = 'div_';
const PROTECTED = new Set(['div_user_id', 'div_auth_token', 'div_presentation', 'div_selfheal_log', 'div_liuyao_draft']);
const mem = new Map();

function shapeMismatch(val, fallback) {
  if (Array.isArray(fallback)) return !Array.isArray(val);
  if (fallback && typeof fallback === 'object') return !val || typeof val !== 'object' || Array.isArray(val);
  return false;
}

export function load(key, fallback = null) {
  const k = PREFIX + key;
  try {
    const s = localStorage.getItem(k);
    if (s === null) return mem.has(k) ? mem.get(k) : fallback;
    const val = JSON.parse(s);
    if (shapeMismatch(val, fallback)) throw new Error('缓存结构与预期不符');
    return val;
  } catch (e) {
    try { localStorage.removeItem(k); } catch {}
    reportHeal('storage', `缓存 ${key} 损坏`, '已清理并回落默认值');
    return fallback;
  }
}

function evictOne() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(PREFIX) || PROTECTED.has(k)) continue;
      localStorage.removeItem(k);
      return k;
    }
    // 无普通缓存可淘汰时，让出草稿空间以保住呈现与用户标识
    if (localStorage.getItem(PREFIX + 'liuyao_draft') !== null) {
      localStorage.removeItem(PREFIX + 'liuyao_draft');
      return 'liuyao_draft';
    }
  } catch {}
  return '';
}

export function save(key, val) {
  const k = PREFIX + key;
  let text;
  try { text = JSON.stringify(val); }
  catch { return false; }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      localStorage.setItem(k, text);
      mem.delete(k);
      return true;
    } catch (e) {
      const evicted = evictOne();
      reportHeal('storage', `缓存写入失败（${key}）`,
        evicted ? `已淘汰旧缓存 ${evicted} 后重试` : '已切换本次会话内存暂存', true, 'quota');
      if (!evicted) break;
    }
  }
  mem.set(k, val);
  return false;
}

export function remove(key) {
  const k = PREFIX + key;
  mem.delete(k);
  try { localStorage.removeItem(k); } catch {}
}

/** 巡检全部本地缓存：清理损坏项，返回修复清单 */
export function healStorage() {
  const fixed = [];
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(PREFIX) || k === 'div_selfheal_log') continue;
      const v = localStorage.getItem(k);
      if (v === null) continue;
      try { JSON.parse(v); }
      catch {
        localStorage.removeItem(k);
        reportHeal('storage', `损坏缓存 ${k.slice(PREFIX.length)}`, '巡检时自动清理');
        fixed.push(k.slice(PREFIX.length));
      }
    }
  } catch (e) {
    reportHeal('storage', `缓存巡检异常 ${e?.message || e}`, '已跳过剩余项，不影响主流程');
  }
  return fixed;
}

export const LIUYAO_DRAFT_KEY = 'liuyao_draft';
export const AUTH_TOKEN_KEY = 'auth_token';
export function getAuthToken() { return load(AUTH_TOKEN_KEY, ''); }
export function setAuthToken(token) { return save(AUTH_TOKEN_KEY, token); }
export function clearAuthToken() { remove(AUTH_TOKEN_KEY); }
