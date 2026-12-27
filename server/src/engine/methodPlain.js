// 方法与数据规律源 → 我们的白话释义引擎（纯函数、确定性、来源分流）
// 事实印章由调用方基于确定性排盘给出，本模块只负责匹配方法规则与白话释义，不臆造事实。
import { METHOD_GROUPS, METHOD_PLAIN, METHOD_CLOSING } from '../data/methodPlain.js';
import { sanitizeText, isWebClient } from '../compliance/guard.js';

const clean = s => sanitizeText(s).text;
const BY_KEY = Object.fromEntries(METHOD_PLAIN.map(m => [m.key, m]));

// 结果页内嵌展示的核心条目；完整目录由 /api/meta/method-plain 提供
const FEATURED_KEYS = {
  bazi: ['fact-first', 'year-divide', 'true-solar', 'zi-day', 'sanfang-sizheng', 'pattern-layers', 'tiaohou', 'sanxiang', 'bing-yao', 'same-way'],
  liuyao: ['fact-first', 'moving-change', 'static-gua', 'pattern-layers', 'ask-heart'],
  tarot: ['fact-first', 'tarot-pairs', 'tarot-replay', 'gain-loss', 'ask-heart'],
};

function toPublic(m) {
  const web = isWebClient();
  return {
    key: m.key,
    group: m.group,
    groupName: METHOD_GROUPS.find(g => g.key === m.group)?.name || '',
    term: clean(m.term),
    source: clean(m.source),
    rule: clean(m.rule),
    plain: clean(m.plain),
    ...(web && m.schoolNote ? { schoolNote: clean(m.schoolNote) } : {}),
  };
}

/** 全量方法目录，供「方法源流 · 白话释义」浏览与检索 */
export function methodCatalog() {
  return {
    groups: METHOD_GROUPS.map(g => ({ ...g, name: clean(g.name), subtitle: clean(g.subtitle) })),
    total: METHOD_PLAIN.length,
    items: METHOD_PLAIN.map(toPublic),
    closing: clean(METHOD_CLOSING),
  };
}

/** 按 key / 术语 / 关键词检索方法释义 */
export function findMethod({ key = '', term = '', q = '', group = '' } = {}) {
  const needle = String(q || term || '').trim().toLowerCase();
  let list = METHOD_PLAIN;
  if (key) list = list.filter(m => m.key === key);
  if (group) list = list.filter(m => m.group === group);
  if (needle) {
    list = list.filter(m => [m.key, m.term, m.rule, m.plain, m.source, m.group]
      .some(v => String(v || '').toLowerCase().includes(needle)));
  }
  return { total: list.length, items: list.map(toPublic) };
}

/**
 * 为某模块结果挂「事实印章 + 方法白话 + 收束印」
 * @param {string} module 'bazi' | 'liuyao' | 'tarot'
 * @param {Array<{label:string,value:*}>} facts 确定性事实（由排盘结果现算）
 * @param {{featured?:boolean, extraKeys?:string[]}} opts
 */
export function methodPlainOf(module, facts = [], opts = {}) {
  const featured = opts.featured !== false;
  const extra = opts.extraKeys || [];
  const keys = featured ? (FEATURED_KEYS[module] || []) : null;
  const chosen = keys
    ? keys.map(k => BY_KEY[k]).filter(Boolean)
    : METHOD_PLAIN.filter(m => m.modules.includes(module) || extra.includes(m.key));
  const merged = extra.length
    ? [...chosen, ...extra.map(k => BY_KEY[k]).filter(Boolean).filter(m => !chosen.includes(m))]
    : chosen;
  const stamps = (Array.isArray(facts) ? facts : [])
    .filter(f => f && f.label !== undefined && f.value !== undefined && f.value !== null && f.value !== '')
    .map(f => ({ label: clean(f.label), value: clean(String(f.value)) }));
  return {
    basis: clean('先把可复算的事实落成印章，再把背后的测算方法与数据规律翻成白话；方法摆在明处，节奏读在心里，主动权始终在你手里。'),
    stamps,
    readings: merged.map(toPublic),
    closing: clean(METHOD_CLOSING),
  };
}
