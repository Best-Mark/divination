// 趣味互动模块纯函数引擎：周公解梦 / 塔罗 / 小六壬 / 灵签 / 心有灵犀默念揭晓
// 确定性、合规收口（传统说法参考、三档、免责、禁用语过滤），不自由发挥、不作断言

import { DREAM_ENTRIES, DREAM_CATEGORIES, DREAM_TIPS, MIND_CARDS, MIND_REVEAL_LINES } from '../data/dream.js';
import { TAROT_MAJOR, TAROT_SPREADS, TAROT_COMBOS, TAROT_ORIENTATION, TAROT_TAIL } from '../data/tarot.js';
import { createHash } from 'node:crypto';
import { LIUREN_PALACES, LIUREN_TAIL, LOTS, LOT_TAIL } from '../data/folk.js';
import { LOT_CAREER, LOT_LOVE, LOT_WEALTH, LOT_CATEGORIES, LOT_CATEGORY_ESSAY } from '../data/compat.js';
import { STEMS, BRANCHES } from '../data/ganzhi.js';
import { attachCompliance, sanitizeText, essayOf, toTier, scoreConclusion, DISCLAIMER_LINE } from '../compliance/guard.js';
import { DREAM_ESSAY, LIUREN_ESSAY, LOT_ESSAY, MIND_ESSAY } from '../data/funEssay.js';
import { TAROT_ESSAY } from '../data/tarotEssay.js';
import { methodPlainOf } from './methodPlain.js';
import { lunarLabel } from './huangli.js';

const clean = s => sanitizeText(s).text;
const hashStr = s => {
  let h = 2166136261;
  for (const ch of String(s ?? '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/* ---------------- 周公解梦 ---------------- */
export function dreamCatalog() {
  return {
    categories: DREAM_CATEGORIES,
    total: DREAM_ENTRIES.length,
    entries: DREAM_ENTRIES.map(e => ({ n: e.n, c: e.c, ico: DREAM_CATEGORIES.find(c => c.key === e.c)?.ico || '◈' })),
    tips: DREAM_TIPS.map(clean),
    disclaimer: DISCLAIMER_LINE,
  };
}

/** 按关键词或分类取梦象条目；keyword 支持词名与别名模糊匹配；无匹配返回空列表与提示 */
export function interpretDream({ keyword = '', category = '', index } = {}) {
  const kw = String(keyword || '').trim().replace(/\s+/g, '');
  let picks = [];
  if (kw) {
    picks = DREAM_ENTRIES.filter(e => e.n.includes(kw) || kw.includes(e.n) || e.a?.some(a => a.includes(kw) || kw.includes(a)));
    // 单字关键词无精确命中时，放宽为包含任一字
    if (!picks.length && kw.length === 1) picks = DREAM_ENTRIES.filter(e => e.n.includes(kw) || e.t.includes(kw));
  } else if (category) {
    picks = DREAM_ENTRIES.filter(e => e.c === category);
  } else {
    picks = DREAM_ENTRIES;
  }
  if (!picks.length) {
    return { error: '暂未收录该梦象，可换一个关键词，或按分类浏览', code: 'DREAM_NOT_FOUND' };
  }
  const start = Number.isInteger(Number(index)) ? Math.abs(Number(index)) % picks.length : 0;
  const ordered = picks.slice(start).concat(picks.slice(0, start));
  const shown = (kw ? ordered.slice(0, 3) : ordered.slice(0, 6)).slice(0, 6);
  const entries = shown.map(e => ({
    name: e.n,
    category: e.c,
    categoryName: DREAM_CATEGORIES.find(c => c.key === e.c)?.name || '梦象',
    traditional: clean(e.t),
    source: clean(e.s),
    psychology: clean(e.p),
    tip: clean(e.tip),
  }));
  const primary = entries[0];
  const score = 50 + (hashStr(primary.name) % 36);
  return attachCompliance({
    keyword: kw, category, matched: picks.length,
    entries, primary, essay: essayOf(DREAM_ESSAY[primary.category]),
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统梦书参考分'),
    tips: DREAM_TIPS.map(clean),
    tail: '梦象说法因流派与地域而异，以上为传统民俗与现代心理视角的资料整理，不构成预兆或决策依据。',
    redline: '只作传统说法与心理视角参考，不作吉凶断定与预测。',
  });
}

/* ---------------- 塔罗 ---------------- */
function shuffledMajor(seed) {
  const arr = TAROT_MAJOR.slice();
  // Fisher-Yates，使用确定性伪随机（mulberry32）
  let a = seed >>> 0;
  const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 牌间关系：位间呼应、经典组合、数理回响，全部由已抽牌面确定性推导 */
function tarotRelationsOf(cards, sp) {
  const out = [];
  const seen = new Set();
  const add = (type, a, b, text) => {
    const key = `${type}:${a.id}-${b.id}:${a.position}-${b.position}`;
    if (seen.has(key) || a.id === b.id) return;
    seen.add(key);
    const orient = (a.reversed ? '逆' : '正') + (b.reversed ? '逆' : '正');
    out.push({
      type,
      pair: `${a.name} × ${b.name}`,
      ids: [a.id, b.id],
      positions: [a.position, b.position],
      reversed: [a.reversed, b.reversed],
      text: clean(`${text} ${TAROT_ORIENTATION[orient]}`),
    });
  };
  const pairOf = (i, j) => {
    const a = cards[i], b = cards[j];
    if (!a || !b) return;
    const key = [a.id, b.id].sort((x, y) => x - y).join('-');
    if (TAROT_COMBOS[key]) add('经典组合', a, b, TAROT_COMBOS[key]);
    else add('位间呼应', a, b, `「${a.position}」得${a.name}、「${b.position}」得${b.name}，传统读法把两处意象并列参看，不单独定论。`);
    if (a.id + b.id === 21) add('数理回响', a, b, `两牌序数为 ${a.num} 与 ${b.num}（合为 21），传统数字象征里常看作首尾相照、阶段呼应。`);
    else if (Math.abs(a.id - b.id) === 1) add('数理回响', a, b, `两牌序数相邻（${a.num} 与 ${b.num}），意象相近而各有侧重，宜细看正逆之别。`);
  };
  // 相邻位逐一成关系；多牌阵再补关键轴线
  for (let i = 0; i < cards.length - 1; i++) pairOf(i, i + 1);
  const axes = {
    cross: [[0, 1], [0, 2], [0, 3], [0, 4]],
    horseshoe: [[0, 6], [3, 6]],
    diamond: [[0, 1], [0, 4], [1, 4]],
    choice: [[1, 2], [0, 4]],
  }[sp.key] || [];
  for (const [i, j] of axes) pairOf(i, j);
  return out;
}

export function readTarot({ spread = 'single', question = '', seed } = {}) {
  const sp = TAROT_SPREADS.find(s => s.key === spread) || TAROT_SPREADS[0];
  const s = (seed !== undefined && seed !== null && seed !== '') ? Number(seed) : hashStr(`${question}|${Date.now()}`);
  const baseSeed = Number.isFinite(s) ? s : 1;
  const deck = shuffledMajor(baseSeed);
  const cards = deck.slice(0, sp.count).map((c, i) => {
    const reversed = (baseSeed + i * 7 + c.id) % 3 === 0;
    return {
      id: c.id, name: c.name, en: c.en, num: c.num, symbol: c.symbol,
      position: sp.positions[i], reversed,
      keywords: (reversed ? c.down : c.up).map(clean),
      text: clean(reversed ? c.downText : c.upText),
      essay: essayOf(TAROT_ESSAY[String(c.id)]),
    };
  });
  const relations = tarotRelationsOf(cards, sp);
  const reversedCount = cards.filter(c => c.reversed).length;
  const early = cards.filter(c => c.id <= 10).length;
  const polarity = early > cards.length / 2 ? '多落在起势与外显的前半牌序' : early < cards.length / 2 ? '多落在内省与收束的后半牌序' : '起势与收束的牌序各占其半';
  const relationSummary = clean(
    `「${sp.name}」共 ${cards.length} 张，${reversedCount ? `其中 ${reversedCount} 张逆位` : '皆为正位'}，${polarity}。${relations.length ? `牌间可参：${relations.slice(0, 2).map(r => `${r.pair}（${r.type}）`).join('、')}；${relations[0].text}` : '单张成读，按此刻提示细看即可。'}`
  );
  const digest = createHash('sha256')
    .update(`${sp.key}|${baseSeed}|${cards.map(c => `${c.id}${c.reversed ? 'R' : 'U'}`).join('-')}`)
    .digest('hex').slice(0, 12);
  const score = 48 + (cards.reduce((n, c) => n + c.id, 0) * 3 + cards.length * 5) % 44;
  return attachCompliance({
    spread: sp.key, spreadName: sp.name, shape: sp.shape, spreadFocus: sp.focus,
    cards, relations, relationSummary, replaySeed: baseSeed, digest,
    methodPlain: methodPlainOf('tarot', [
      { label: '牌阵', value: `${sp.name} · ${cards.length} 张` },
      { label: '牌间关系', value: `${relations.length} 条` },
      { label: '正逆分布', value: `${cards.length - reversedCount} 正 / ${reversedCount} 逆` },
      { label: '牌阵指纹', value: digest },
    ]),
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统牌意参考分'),
    tail: TAROT_TAIL,
    redline: '不作预测与断言，强调自我觉察与文化参考。',
  });
}

/* ---------------- 小六壬 ---------------- */
const SHICHEN_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export function shichenOfHour(hour) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  return SHICHEN_ORDER[Math.floor((h + 1) / 2) % 12];
}

export function castLiuren({ month, day, hour, question = '' } = {}) {
  const m = Number(month), d = Number(day);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 31) {
    return { error: '请输入有效的农历月、日（1–12 月，1–31 日）', code: 'INVALID_DATE' };
  }
  const shichen = shichenOfHour(hour);
  const shiIdx = SHICHEN_ORDER.indexOf(shichen) + 1; // 子=1 … 亥=12
  // 传统掐指起课：正月大安起数月，续数日，再数时辰，六宫循环
  const idx = ((m - 1) + (d - 1) + (shiIdx - 1)) % 6;
  const p = LIUREN_PALACES[idx];
  const fields = Object.fromEntries(Object.entries(p.fields).map(([k, v]) => [k, clean(v)]));
  const yearStem = STEMS[((new Date().getFullYear() - 4) % 10 + 10) % 10];
  const score = 40 + (idx * 9 + (hashStr(question) % 7)) % 50;
  return attachCompliance({
    month: m, day: d, hour: Number.isInteger(Number(hour)) ? Number(hour) : null, shichen,
    ganzhiDayHint: `${yearStem}年 · ${lunarLabel({ month: m, day: d, leap: false })} · ${shichen}时`,
    palace: p.name, palaceKey: p.key, ico: p.ico, dir: p.dir, wuxing: p.wuxing,
    song: clean(p.song), brief: clean(p.brief), fields, essay: essayOf(LIUREN_ESSAY[p.key]),
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统口诀参考分'),
    tail: LIUREN_TAIL,
    redline: '仅作民俗口诀体验，不作具体事项判断。',
  });
}

/* ---------------- 灵签：综合签 / 事业签 / 姻缘签 / 财运签 ---------------- */
const LOT_POOLS = {
  general: { list: LOTS, essay: LOT_ESSAY },
  career: { list: LOT_CAREER, essay: LOT_CATEGORY_ESSAY.career },
  love: { list: LOT_LOVE, essay: LOT_CATEGORY_ESSAY.love },
  wealth: { list: LOT_WEALTH, essay: LOT_CATEGORY_ESSAY.wealth },
};

export function lotCatalog() {
  return { categories: LOT_CATEGORIES };
}

export function drawLot({ seed, question = '', category = 'general' } = {}) {
  const cat = LOT_CATEGORIES.find(c => c.key === category) || LOT_CATEGORIES[0];
  const pool = LOT_POOLS[cat.key];
  const s = (seed !== undefined && seed !== null && seed !== '') ? Number(seed) : hashStr(`lot|${cat.key}|${question}|${Date.now()}`);
  const n = Number.isFinite(s) ? Math.abs(Math.floor(s)) : 1;
  const lot = pool.list[n % pool.list.length];
  const gradeScore = { 上上: 92, 上吉: 82, 中吉: 66, 中平: 58, 中下: 44, 下下: 36 }[lot.grade] ?? 58;
  const essayKey = cat.key === 'general'
    ? pool.essay[lot.grade]
    : (gradeScore >= 80 ? pool.essay.high : gradeScore >= 58 ? pool.essay.mid : pool.essay.cautious);
  return attachCompliance({
    category: cat.key, categoryLabel: cat.label, categories: LOT_CATEGORIES, poolTotal: pool.list.length,
    no: lot.no, grade: lot.grade,
    poem: lot.poem.map(clean),
    meaning: clean(lot.meaning), story: clean(lot.story), advice: clean(lot.advice),
    essay: essayOf(essayKey),
    score: gradeScore, tier: toTier(gradeScore), scoreNote: scoreConclusion(gradeScore, '传统签等参考分'),
    tail: LOT_TAIL,
    redline: '签等仅为传统分类，不作预测与决策依据。',
  });
}

/* ---------------- 心有灵犀·默念揭晓 ---------------- */
export function mindCatalog() {
  return { cards: MIND_CARDS, lines: MIND_REVEAL_LINES.map(clean), disclaimer: DISCLAIMER_LINE };
}

/** 默念数字读心：四张二进制卡 [1,2,4,8]，按用户勾选「有」的卡求和，100% 还原 1–9 默念数 */
export function mindRevealNumber({ flags = [] } = {}) {
  const picked = MIND_CARDS.filter((_, i) => Boolean(flags[i]));
  const num = picked.reduce((n, c) => n + c.bit, 0);
  const valid = num >= 1 && num <= 9;
  return attachCompliance({
    mode: 'number', number: valid ? num : null, picked: picked.map(c => c.bit),
    valid,
    lines: MIND_REVEAL_LINES.map(clean), essay: essayOf(MIND_ESSAY.number),
    note: '本互动依据二进制原理设计：四张卡分别对应 1、2、4、8，把「有」的卡首数相加，即可还原你默念的数字。这是数学小游戏，并非读心或预测。',
    tail: '趣味心理互动，仅供会心一笑，无预测效力，请勿迷信。',
  });
}

/** 默念抽签 / 默念翻牌：用户默念一件事后由系统揭晓，仪式感互动 */
export function mindRevealCast({ mode = 'lot', question = '', seed } = {}) {
  if (mode === 'tarot') {
    const r = readTarot({ spread: 'single', question, seed });
    return attachCompliance({ ...r, mode: 'tarot', essay: essayOf(MIND_ESSAY.tarot),
      note: clean('静心默念所问之事，随手翻开这一张。牌面为传统象征的整理，供你借一个角度回看当下。'),
      tail: '趣味默念互动，非读心与预测，仅供文化娱乐参考。' });
  }
  const r = drawLot({ seed, question });
  return attachCompliance({ ...r, mode: 'lot', essay: essayOf(MIND_ESSAY.lot),
    note: clean('静心默念所问之事，轻轻摇出一支签。签诗为传统文本整理，供你借一句慢慢回味。'),
    tail: '趣味默念互动，非读心与预测，仅供文化娱乐参考。' });
}

export { DISCLAIMER_LINE };
