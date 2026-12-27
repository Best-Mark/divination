// 星座查询与今日运势纯函数引擎：确定性、合规收口，按星座与日期推导，与性别无关
import { ZODIAC_SIGNS } from '../data/zodiac.js';
import { SIGN_ICONS, SIGN_PROFILES, HOROSCOPE_TAIL, horoscopePool } from '../data/horoscope.js';
import { attachCompliance, sanitizeText, essayOf, toTier, SCORE_NOTE, DISCLAIMER_LINE } from '../compliance/guard.js';
import { SIGN_ESSAY } from '../data/starEssay.js';

const clean = s => sanitizeText(s).text;
const hashStr = s => {
  let h = 2166136261;
  for (const ch of String(s ?? '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

export function signByName(name) {
  return ZODIAC_SIGNS.find(s => s.name === name || s.name.replace('座', '') === String(name || '').replace('座', '')) || null;
}

export function signCatalog() {
  return {
    signs: ZODIAC_SIGNS.map(s => ({
      name: s.name, ico: SIGN_ICONS[s.name], en: SIGN_PROFILES[s.name]?.en || '',
      range: SIGN_PROFILES[s.name]?.range || '', element: s.element, ruler: s.ruler,
    })),
    disclaimer: DISCLAIMER_LINE,
  };
}

/** 星座查询：资料卡（按星座名或出生月日） */
export function signProfile({ sign = '', month, day } = {}) {
  let s = sign ? signByName(sign) : null;
  if (!s && month && day) {
    s = ZODIAC_SIGNS.find(z => {
      const [sm, sd] = z.start, [em, ed] = z.end;
      const m = Number(month), d = Number(day);
      if (sm <= em) return (m === sm && d >= sd) || (m === em && d <= ed) || (m > sm && m < em);
      return (m === sm && d >= sd) || (m === em && d <= ed) || (m > sm) || (m < em);
    }) || null;
  }
  if (!s) return { error: '请选择星座或输入有效的出生月日', code: 'INVALID_SIGN' };
  const p = SIGN_PROFILES[s.name];
  return attachCompliance({
    name: s.name, ico: SIGN_ICONS[s.name], en: p.en, range: p.range,
    element: s.element, ruler: s.ruler, keyword: p.keyword,
    traits: s.traits.map(clean), need: clean(s.need),
    colors: p.colors.slice(), luckyNumbers: p.numbers.slice(),
    strength: clean(p.strength), growth: clean(p.growth), essay: essayOf(SIGN_ESSAY[s.name]),
    tail: '星座资料为传统星座学说与娱乐文化整理，用于文化阅读与自我觉察，不描述个体必然特征，也不构成判断依据。',
  });
}

/** 今日运势：按星座 + 日期确定性生成，不按性别区分 */
export function todayHoroscope({ sign = '', date = '' } = {}) {
  const s = signByName(sign);
  if (!s) return { error: '请选择星座', code: 'INVALID_SIGN' };
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
  const p = SIGN_PROFILES[s.name];
  const pool = horoscopePool();
  const seed = hashStr(`${s.name}|${d}`);
  const pick = (arr, off) => arr[(seed + off) % arr.length];
  const overall = pick(pool.overall[s.element] || pool.overall['风'], 0);
  const score = 52 + (seed % 41);
  const luckyColor = pick(p.colors.length ? p.colors.concat(pool.lucky.colors) : pool.lucky.colors, 3);
  const luckyNumber = (seed % 9) + 1;
  const luckyDir = pick(pool.lucky.directions, 5);

  return attachCompliance({
    sign: s.name, ico: SIGN_ICONS[s.name], element: s.element, ruler: s.ruler, date: d,
    dimensions: [
      { key: 'overall', label: '综合', text: clean(overall) },
      { key: 'love', label: '感情', text: clean(pick(pool.love, 1)) },
      { key: 'career', label: '事务', text: clean(pick(pool.career, 2)) },
      { key: 'mood', label: '状态', text: clean(pick(pool.mood, 3)) },
    ],
    tip: clean(pick(pool.tips, 4)), essay: essayOf(SIGN_ESSAY[s.name]),
    lucky: { color: luckyColor, number: luckyNumber, direction: luckyDir },
    score, tier: toTier(score), scoreNote: `${SCORE_NOTE} ${score}`,
    tail: HOROSCOPE_TAIL,
    redline: '不作断言式断语，不按性别区分，不作预测与决策依据。',
  });
}

export { DISCLAIMER_LINE };
