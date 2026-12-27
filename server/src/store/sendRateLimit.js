// 发送类接口的「按目标号码 / 邮箱」频率限制 —— 短信轰炸的最后一道防线（参照 MShop sendRateLimit）
// 为什么按目标而非 IP：共享出口 IP 会误伤正常用户，换 IP 成本又极低，挡不住真想刷的人。
// 计数口径（重要）：只在**真正发送成功之后**才占用配额（hitQuota）。
// 上游短信商 / SMTP 报错不该消耗用户今日额度，否则网关抖一下用户今天的次数就被白白扣光。
import { getConfig } from './db.js';

const store = new Map();   // `${kind}:${target}` -> { lastAt, day, dayCount }
const MAX_ENTRIES = 20000; // 超过就开始清扫，防内存无上限增长

/** 业务日（本地时区 YYYY-MM-DD），跨日自动重置每日计数 */
function bizToday(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(Number(d) || Date.now());
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function keyOf(kind, target) {
  return `${kind}:${String(target || '').trim().toLowerCase()}`;
}
/** 后台可配阈值；0 = 不限（缺省 60 秒 1 次、每日 10 次） */
function readLimits() {
  const cfg = getConfig();
  return {
    windowSec: Math.max(0, Math.floor(Number(cfg.smsRateWindowSec) || 0)),
    dailyMax: Math.max(0, Math.floor(Number(cfg.smsRateDailyMax) || 0)),
  };
}
function sweep() {
  if (store.size < MAX_ENTRIES) return;
  const today = bizToday();
  const now = Date.now();
  for (const [k, v] of store) {
    if (v.day !== today && now - v.lastAt > 24 * 60 * 60 * 1000) store.delete(k);
  }
  if (store.size >= MAX_ENTRIES) {
    let n = Math.floor(store.size / 2);
    for (const k of store.keys()) {
      if (n-- <= 0) break;
      store.delete(k);
    }
  }
}

/** 检查是否还能发（不占用配额） */
export function checkQuota(kind, target) {
  const { windowSec, dailyMax } = readLimits();
  if (windowSec <= 0 && dailyMax <= 0) return { ok: true };
  const r = store.get(keyOf(kind, target));
  if (!r) return { ok: true };
  const now = Date.now();
  if (windowSec > 0) {
    const waitMs = windowSec * 1000 - (now - r.lastAt);
    if (waitMs > 0) {
      const waitSec = Math.ceil(waitMs / 1000);
      return { ok: false, code: 'CODE_COOLDOWN', error: `发送过于频繁，请 ${waitSec} 秒后再试`, waitSec };
    }
  }
  if (dailyMax > 0 && r.day === bizToday(now) && r.dayCount >= dailyMax) {
    return { ok: false, code: 'CODE_DAILY_LIMIT', error: '今日发送次数已达上限，请明天再试', waitSec: 0 };
  }
  return { ok: true };
}

/** 占用一次配额 —— 只在发送成功后调用 */
export function hitQuota(kind, target) {
  const key = keyOf(kind, target);
  const now = Date.now();
  const today = bizToday(now);
  const r = store.get(key) || { lastAt: 0, day: today, dayCount: 0 };
  // 先判同日再改 day：顺序反了 r.day 已被写成今天，每日计数永不重置
  const sameDay = r.day === today;
  r.lastAt = now;
  r.day = today;
  r.dayCount = sameDay ? r.dayCount + 1 : 1;
  store.set(key, r);
  sweep();
}

/** 仅供测试 / 线上排查：清空全部计数 */
export function _reset() { store.clear(); }
export const _store = store;
