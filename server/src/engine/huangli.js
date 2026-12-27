// 老黄历纯函数引擎：按农历（或公历）日期查建除、黄黑道、宜忌、冲煞、值神
// 确定性、合规收口；建除依「月建之日为建」顺数到日支，月支取节气月
import {
  JIANCHU, HUANGDAO_GODS, HUANGDAO_NOTE, CHONG_SHA, ZHI_RI, HUANGLI_TAIL,
  SHICHEN, ZI_SHICHEN_STEM, QINGLONG_START, SHICHEN_YIJI, SHICHEN_DIRECTION,
  JISHEN_BY_JC, XIONGSHEN_BY_JC, TAISHEN_BY_STEM, XINGXIU, PENGZU_STEM, PENGZU_BRANCH,
  HUANGLI_KNOWLEDGE,
} from '../data/huangli.js';
import {
  SHENSHA_LORE, XINGXIU_LORE, PENGZU_LORE, TAISHEN_LORE, NAYIN_LORE,
  SHICHEN_ALIAS_LORE, HUANGLI_KNOWLEDGE_MORE,
} from '../data/huangliLore.js';
import { lunarToSolar, solarToLunar, lunarRange } from '../data/lunar.js';
import { BRANCHES, STEMS, STEM_WUXING, BRANCH_WUXING } from '../data/ganzhi.js';
import { SOLAR_TERMS, JIEQI_MONTH_BRANCH, NAYIN } from '../data/solarTerms.js';
import { fourPillarsOf, julianDay, solarTermJD, dateFromJulianDay } from './utils.js';
import { attachCompliance, sanitizeText, toTier, scoreConclusion, DISCLAIMER_LINE, isWebClient } from '../compliance/guard.js';

const clean = s => sanitizeText(s).text;
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
// 十二时辰古称与四正位（子午卯酉为四正，罗盘配套用）
const SHICHEN_ALIAS = ['夜半', '鸡鸣', '平旦', '日出', '食时', '隅中', '日中', '日昳', '晡时', '日入', '黄昏', '人定'];
const SI_ZHENG = new Set(['子', '午', '卯', '酉']);

// 每日生活小记：按日干五行与民俗方位表确定性映射，纯文化阅读参考，不作预测或行动建议
const DAY_COLOR = {
  木: { name: '青绿', hex: '#4f7a5a', outfit: '青绿配米白，清爽温和' },
  火: { name: '赤红', hex: '#b34a3a', outfit: '暖红配浅杏，明快提神' },
  土: { name: '赭黄', hex: '#b0874a', outfit: '赭黄配卡其，沉稳耐看' },
  金: { name: '素白', hex: '#8a8f99', outfit: '素白配浅灰，简洁利落' },
  水: { name: '玄蓝', hex: '#4a6b8a', outfit: '靛蓝配灰白，安静从容' },
};
// 民俗方位说法（按日干），各历书略有出入，仅供文化阅读
const FOLK_DIRECTION = {
  甲: { xishen: '东北', fushen: '正北', caishen: '东北' },
  乙: { xishen: '西北', fushen: '西南', caishen: '东南' },
  丙: { xishen: '西南', fushen: '西北', caishen: '正西' },
  丁: { xishen: '正南', fushen: '正西', caishen: '正北' },
  戊: { xishen: '东南', fushen: '东南', caishen: '正北' },
  己: { xishen: '东北', fushen: '正东', caishen: '正东' },
  庚: { xishen: '西北', fushen: '正北', caishen: '西南' },
  辛: { xishen: '西南', fushen: '西南', caishen: '正东' },
  壬: { xishen: '正南', fushen: '西北', caishen: '正南' },
  癸: { xishen: '东南', fushen: '正西', caishen: '正南' },
};
const THEME_UP = '顺势而行，把想做的事往前推一小步，好状态正适合开始';
const THEME_MID = '稳步向前，按自己的节奏把今天过充实';
const THEME_LOW = '给自己留一段蓄力的时光，休息够了底气更足，好事值得慢慢酝酿';
// 小程序审核口径三档 + 网页端直述吉凶四档共用主题映射（来源分流后主题不丢失）
const STATUS_THEME = {
  偏吉: THEME_UP, 上吉: THEME_UP, 大吉: THEME_UP,
  偏中: THEME_MID, 中吉: THEME_MID,
  偏弱: THEME_LOW, 凶: THEME_LOW,
};

/** 每日生活小记（色调 / 民俗方位 / 状态主题），确定性映射 */
function dailyFlavor(dayStem, tier) {
  const wx = STEM_WUXING[dayStem] || '土';
  const color = DAY_COLOR[wx] || DAY_COLOR.土;
  const dir = FOLK_DIRECTION[dayStem] || FOLK_DIRECTION.甲;
  return {
    color: { name: color.name, hex: color.hex, outfit: color.outfit },
    direction: { xishen: dir.xishen, fushen: dir.fushen, caishen: dir.caishen },
    status: { tier, theme: STATUS_THEME[tier] || THEME_MID },
    note: isWebClient()
      ? '色系与方位按传统五行与民俗说法整理，作生活灵感与文化阅读参考。'
      : '色系与方位按传统五行与民俗说法整理，仅作生活灵感与文化阅读参考，不预测、不构成行动建议。',
  };
}

/** 十二时辰干支、值神、冲煞、宜忌与方位（五鼠遁 + 起青龙，确定性按日干支推） */
function shichenOfDay(dayStem, dayBranch) {
  const ziStem = ZI_SHICHEN_STEM[dayStem] || '甲';
  const ziStemIdx = STEMS.indexOf(ziStem);
  const qinglongStart = QINGLONG_START[dayBranch] ?? 0;
  return SHICHEN.map((s, h) => {
    const stem = STEMS[(ziStemIdx + h) % 10];
    const branch = s.branch;
    const god = HUANGDAO_GODS[(h - qinglongStart + 12) % 12];
    const cs = CHONG_SHA[branch] || { chong: '—', direction: '—' };
    const yj = SHICHEN_YIJI[branch] || { yi: [], ji: [] };
    const dir = SHICHEN_DIRECTION[stem] || SHICHEN_DIRECTION.甲;
    const alias = SHICHEN_ALIAS[h];
    return {
      gz: `${stem}${branch}`, branch, time: s.time,
      shengxiao: SHENGXIAO[h], wuxing: BRANCH_WUXING[branch],
      alias, zheng: SI_ZHENG.has(branch),
      god: god.name, godType: god.type,
      tier: god.type === '黄道' ? '偏吉' : '偏弱',
      chongsha: { chong: cs.chong, direction: cs.direction },
      yi: yj.yi.map(clean), ji: yj.ji.map(clean),
      direction: { xishen: dir.xishen, caishen: dir.caishen, fushen: dir.fushen },
      godLore: clean(SHENSHA_LORE[god.name]?.text || HUANGDAO_NOTE[god.type]),
      aliasLore: clean(SHICHEN_ALIAS_LORE[alias] || ''),
    };
  });
}

/** 二十八星宿：按儒略日连续循环，以 2026-12-22 室火猪为锚点 */
function xingxiuOfSolar(y, m, d) {
  const jd = Math.floor(julianDay(y, m, d, 12));
  const x = XINGXIU[((jd + 11) % 28 + 28) % 28];
  const lore = XINGXIU_LORE[x.name];
  return {
    name: x.name, yao: x.yao, beast: x.beast, full: `${x.name}${x.yao}${x.beast}`, tier: x.tier,
    palace: clean(lore?.palace || ''), lore: clean(lore?.text || ''),
  };
}

/** 神煞名录释义：为当日出现的吉神/凶神附上一句来历与民俗读法 */
function shenshaLore(names = []) {
  return names.map(name => {
    const l = SHENSHA_LORE[name];
    return { name: clean(name), kind: l?.kind || '吉', text: clean(l?.text || '传统历书神煞名录，供文化阅读。') };
  });
}

/** 某年二十四节气精确日期（北京时间，按太阳视黄经二分求解） */
export function solarTermsOfYear(year) {
  const y = Number(year);
  if (!Number.isInteger(y) || y < 1899 || y > 2101) return [];
  return SOLAR_TERMS.map(t => {
    const bj = dateFromJulianDay(solarTermJD(y, t.longitude) + 8 / 24);
    const mb = JIEQI_MONTH_BRANCH[t.longitude] || null;
    return { name: t.name, longitude: t.longitude, isJie: Boolean(mb), monthBranch: mb,
      date: { year: bj.year, month: bj.month, day: bj.day } };
  }).sort((a, b) => (a.date.year - b.date.year) || (a.date.month - b.date.month) || (a.date.day - b.date.day));
}

/** 干支与节气基础对照表（十天干 / 十二地支 / 生肖 / 纳音 / 二十四节气） */
export function huangliBase() {
  return {
    stems: STEMS.map(s => ({ name: s, wuxing: STEM_WUXING[s] })),
    branches: BRANCHES.map((b, i) => ({ name: b, shengxiao: SHENGXIAO[i] })),
    solarTerms: SOLAR_TERMS.map(t => ({ name: t.name, approx: t.approx, isJie: Boolean(JIEQI_MONTH_BRANCH[t.longitude]), monthBranch: JIEQI_MONTH_BRANCH[t.longitude] || null })),
    nayin: NAYIN,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

const dayKey = d => d.year * 10000 + d.month * 100 + d.day;

/** 该公历日所属节气与下一节气 */
function jieqiOfSolar({ year: y, month: m, day: d }) {
  const key = y * 10000 + m * 100 + d;
  const terms = [...solarTermsOfYear(y - 1), ...solarTermsOfYear(y), ...solarTermsOfYear(y + 1)];
  let cur = null, next = null;
  for (const t of terms) {
    if (dayKey(t.date) <= key) cur = t;
    else if (!next) next = t;
  }
  const isTermDay = cur ? dayKey(cur.date) === key : false;
  const daysToNext = next ? Math.round(julianDay(next.date.year, next.date.month, next.date.day, 12) - julianDay(y, m, d, 12)) : null;
  return {
    current: cur ? { name: cur.name, date: cur.date, isJie: cur.isJie, monthBranch: cur.monthBranch } : null,
    next: next ? { name: next.name, date: next.date, days: daysToNext } : null,
    isTermDay,
    note: clean('二十四节气按太阳视黄经每 15° 划分，是传统历法确定月份地支的依据；节气日期为近似推算，具体时刻以权威历书为准。'),
  };
}

/**
 * 由公历日期计算黄历条目
 * @param {number} year 公历年
 * @param {number} month 公历月
 * @param {number} day 公历日
 */
export function huangliOfSolar({ year, month, day }) {
  const y = Number(year), m = Number(month), d = Number(day);
  if (!Number.isInteger(y) || y < 1900 || y > 2100 || !Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 31) {
    return { error: '请输入 1900–2100 年间的有效公历日期', code: 'INVALID_DATE' };
  }
  // 校验真实日期（如 2 月 30 日）
  const jd = julianDay(y, m, d, 12);
  const back = new Date(Date.UTC(y, m - 1, d));
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) {
    return { error: '该公历日期不存在，请核对', code: 'INVALID_DATE' };
  }
  if (jd === null || !Number.isFinite(jd)) return { error: '日期超出范围', code: 'INVALID_DATE' };

  const pillars = fourPillarsOf({ year: y, month: m, day: d, hour: 12 });
  const dayStem = pillars.day.stem, dayBranch = pillars.day.branch;
  const monthBranch = pillars.month.branch;
  const ganzhi = {
    year: `${pillars.year.stem}${pillars.year.branch}`,
    month: `${pillars.month.stem}${pillars.month.branch}`,
    day: `${dayStem}${dayBranch}`,
    hour: `${pillars.hour.stem}${pillars.hour.branch}`,
    shengxiao: SHENGXIAO[BRANCHES.indexOf(pillars.year.branch)],
    nayin: NAYIN[Math.floor(pillars.dayGzIndex / 2)],
    note: clean('干支历以立春定年、节气「节」定月、六十甲子纪日，为传统历法基础；每日时柱以午时（12 时）列示作参考。'),
  };
  const jieqi = jieqiOfSolar({ year: y, month: m, day: d });

  // 建除：月支所在之日为「建」，顺数到日支
  const jcIndex = ((BRANCHES.indexOf(dayBranch) - BRANCHES.indexOf(monthBranch)) % 12 + 12) % 12;
  const jc = JIANCHU[jcIndex];
  const god = HUANGDAO_GODS[jcIndex];
  const cs = CHONG_SHA[dayBranch] || { chong: '—', direction: '—' };
  const lunar = solarToLunar({ year: y, month: m, day: d });
  const ganzhiDay = `${dayStem}${dayBranch}`;

  // 传统学说参考分：黄道日略高、黑道日略低，仅作三档归一，不作吉凶判断
  const base = god.type === '黄道' ? 66 : 52;
  const score = Math.max(35, Math.min(88, base + (jcIndex % 3) * 2));
  const tier = toTier(score);

  return attachCompliance({
    calendar: 'solar',
    solar: { year: y, month: m, day: d },
    lunar: lunar ? { year: lunar.year, month: lunar.month, day: lunar.day, leap: lunar.leap, label: lunarLabel(lunar) } : null,
    ganzhi,
    jieqi,
    weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
    monthBranch, dayBranch,
    jianchu: { index: jcIndex, name: jc.name, full: jc.full, ico: jc.ico, note: clean(jc.note),
      yi: jc.yi.map(clean), ji: jc.ji.map(clean) },
    huangdao: { name: god.name, type: god.type, note: clean(HUANGDAO_NOTE[god.type]) },
    zhiri: ZHI_RI[jcIndex],
    chongsha: { chong: cs.chong, direction: cs.direction, text: clean(`日支${dayBranch}冲${cs.chong}，煞${cs.direction}方（传统说法参考）`) },
    // 民俗名录：吉神凶神、胎神、二十八星宿、彭祖百忌、十二时辰
    jishen: (JISHEN_BY_JC[jcIndex] || []).map(clean),
    xiongshen: (XIONGSHEN_BY_JC[jcIndex] || []).map(clean),
    jishenLore: shenshaLore(JISHEN_BY_JC[jcIndex]),
    xiongshenLore: shenshaLore(XIONGSHEN_BY_JC[jcIndex]),
    taishen: clean(TAISHEN_BY_STEM[dayStem] || '—'),
    taishenLore: clean(TAISHEN_LORE),
    nayinLore: clean(NAYIN_LORE),
    xingxiu: xingxiuOfSolar(y, m, d),
    pengzu: {
      stem: clean(PENGZU_STEM[dayStem] || ''), branch: clean(PENGZU_BRANCH[dayBranch] || ''),
      stemLore: clean(PENGZU_LORE[PENGZU_STEM[dayStem]] || ''),
      branchLore: clean(PENGZU_LORE[PENGZU_BRANCH[dayBranch]] || ''),
    },
    shichen: shichenOfDay(dayStem, dayBranch),
    knowledge: [...HUANGLI_KNOWLEDGE, ...HUANGLI_KNOWLEDGE_MORE]
      .filter(k => !(isWebClient() && /理性阅读/.test(k.title)))
      .map(k => ({ title: clean(k.title), text: clean(k.text) })),
    score, tier, scoreNote: scoreConclusion(score, '传统民俗参考分'),
    daily: dailyFlavor(dayStem, tier),
    ...(isWebClient() ? {} : {
      tail: HUANGLI_TAIL,
      redline: '宜忌仅为传统民俗说法，不作吉凶断言，不提供择日收费服务。',
    }),
  });
}

/** 按农历日期查询 */
export function huangliOfLunar({ year, month, day, leap = false }) {
  const s = lunarToSolar({ year, month, day, leap });
  if (!s) return { error: '农历日期无效或超出 1900–2100 年范围，请核对', code: 'INVALID_LUNAR' };
  const res = huangliOfSolar(s);
  if (res.error) return res;
  return { ...res, calendar: 'lunar', lunarInput: { year: Number(year), month: Number(month), day: Number(day), leap: Boolean(leap) } };
}

/** 整月日历网格：逐日带上农历、干支、节气、建除、黄黑道、宜忌、冲煞 */
export function huangliMonth({ year, month }) {
  const y = Number(year), m = Number(month);
  if (!Number.isInteger(y) || y < 1900 || y > 2100 || !Number.isInteger(m) || m < 1 || m > 12) {
    return { error: '请输入 1900–2100 年间的有效年月', code: 'INVALID_DATE' };
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const termMap = new Map();
  for (const t of solarTermsOfYear(y)) {
    if (t.date.year === y && t.date.month === m) termMap.set(t.date.day, t.name);
  }
  const days = [];
  for (let d = 1; d <= lastDay; d++) {
    const r = huangliOfSolar({ year: y, month: m, day: d });
    if (r.error) continue;
    days.push({
      solar: { year: y, month: m, day: d },
      lunar: r.lunar ? { label: r.lunar.label, day: r.lunar.day, month: r.lunar.month, leap: r.lunar.leap, short: lunarShort(r.lunar) } : null,
      ganzhi: r.ganzhi,
      weekday: r.weekday,
      term: termMap.get(d) || null,
      jianchu: { name: r.jianchu.name, full: r.jianchu.full, ico: r.jianchu.ico },
      huangdao: { type: r.huangdao.type, name: r.huangdao.name },
      yi: r.jianchu.yi.slice(0, 3),
      ji: r.jianchu.ji.slice(0, 2),
      chongsha: r.chongsha,
    });
  }
  return attachCompliance({
    calendar: 'month',
    year: y, month: m,
    firstWeekday: new Date(Date.UTC(y, m - 1, 1)).getUTCDay(),
    days,
    solarTerms: [...termMap.entries()].sort((a, b) => a[0] - b[0]).map(([day, name]) => ({ day, name })),
    base: huangliBase(),
  });
}

/** 今日黄历（公共信息卡，不绑定个人） */
export function huangliToday(date = '') {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
  const [y, m, day] = d.split('-').map(Number);
  const res = huangliOfSolar({ year: y, month: m, day });
  if (res.error) return res;
  return { ...res, summary: clean(`今日${lunarLabel(res.lunar)}，${res.jianchu.full} · ${res.huangdao.type}（${res.huangdao.name}），冲${res.chongsha.chong}煞${res.chongsha.direction}。`) };
}

const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
function lunarShort(l) {
  if (!l) return '';
  return l.day === 1 ? `${l.leap ? '闰' : ''}${LUNAR_MONTHS[l.month - 1] || l.month}月` : (LUNAR_DAYS[l.day - 1] || String(l.day));
}
function lunarLabel(l) {
  if (!l) return '';
  return `农历${l.leap ? '闰' : ''}${LUNAR_MONTHS[l.month - 1] || l.month}月${LUNAR_DAYS[l.day - 1] || l.day}`;
}

export { DISCLAIMER_LINE, lunarRange, lunarLabel };
