// 六维六十四型人格与 I/E 快测引擎：常模参照计分、作答质量检验、信度自检与白话画像
import {
  DIMENSIONS, OPTIONS, QUESTIONS, ARCHETYPES, MODIFIERS, PROFILES, PROFILE_BY_CODE,
  IE_AXES, IE_QUESTIONS, IE_LABELS, METHOD_NOTE,
} from '../data/personality64.js';
import { DISCLAIMER_LINE, isWebClient } from '../compliance/guard.js';

const QUESTIONS_BY_ID = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const IE_BY_ID = Object.fromEntries(IE_QUESTIONS.map(q => [q.id, q]));
const STACK_CN = {
  Ni: '内倾直觉', Ne: '外倾直觉', Si: '内倾实感', Se: '外倾实感',
  Ti: '内倾思考', Te: '外倾思考', Fi: '内倾情感', Fe: '外倾情感',
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const clean = (v, max = 120) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** 常模参照压缩映射：极端作答收束到 13–87，避免「全选很像」被当成绝对类型 */
function normPercent(sum, maxAbs) {
  if (!maxAbs) return 50;
  return clamp(Math.round(50 + 45 * Math.tanh(1.15 * sum / maxAbs)), 13, 87);
}

function normalizeMap(answers, byId) {
  const map = new Map();
  if (Array.isArray(answers)) {
    for (const item of answers) {
      if (!item || typeof item !== 'object') continue;
      const id = Number(item.id), v = Number(item.v);
      if (byId[id] && Number.isFinite(v)) map.set(id, clamp(Math.round(v), -2, 2));
    }
  } else if (answers && typeof answers === 'object') {
    for (const [k, v] of Object.entries(answers)) {
      const id = Number(k), n = Number(v);
      if (byId[id] && Number.isFinite(n)) map.set(id, clamp(Math.round(n), -2, 2));
    }
  }
  return map;
}

/** 作答有效性：同组反向题矛盾率 + 直线作答 + 倾向稳定度 */
function qualityOf(questions, map, groupKey, mainPercent) {
  const groups = new Map();
  for (const q of questions) {
    if (!groups.has(q[groupKey])) groups.set(q[groupKey], []);
    groups.get(q[groupKey]).push(q);
  }
  let totalPairs = 0, badPairs = 0;
  for (const list of groups.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.key === b.key || !map.has(a.id) || !map.has(b.id)) continue;
        totalPairs += 1;
        // 反向题同时「很像」或同时「很不像」即为矛盾
        if (map.get(a.id) * map.get(b.id) > 0) badPairs += 1;
      }
    }
  }
  const contradictionRate = totalPairs ? badPairs / totalPairs : 0;
  const vals = [...map.values()];
  const straightLining = vals.length >= 4 && vals.every(v => v === vals[0]) && vals[0] !== 0;
  let validity = 'good', validLabel = '良好';
  if (contradictionRate > 0.35 || straightLining) { validity = 'low'; validLabel = '偏低'; }
  else if (contradictionRate > 0.15) { validity = 'fair'; validLabel = '一般'; }
  const strengthRatio = Math.abs(mainPercent - 50) / 37; // 37 = 87 - 50
  const stability = clamp(Math.round(strengthRatio * (1 - contradictionRate) * (straightLining ? 0.45 : 1) * 100), 0, 100);
  const stabilityLabel = stability >= 60 ? '较高' : stability >= 35 ? '中等' : '偏低';
  let warning = '';
  if (validity === 'low') warning = '作答一致性偏低，建议放慢节奏重新作答后再参考结果';
  else if (validity === 'fair') warning = '部分题目回答略有矛盾，本结果仅作粗略参照';
  else if (stability < 35) warning = '倾向较为居中，不宜仅凭一个字母给自己贴标签';
  return {
    validity, validLabel, contradictionRate: Math.round(contradictionRate * 100),
    badPairs, totalPairs, straightLining, stability, stabilityLabel, warning,
  };
}

// —— 设计期信度自检：确定性校准样本，非真实人群常模 ——
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const variance = (arr) => {
  const m = arr.reduce((s, v) => s + v, 0) / arr.length;
  return arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1);
};
const covariance = (a, b) => {
  const ma = a.reduce((s, v) => s + v, 0) / a.length;
  const mb = b.reduce((s, v) => s + v, 0) / b.length;
  return a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0) / (a.length - 1);
};

let cachedReliability = null;
export function reliabilityReport(sample = 1200) {
  if (cachedReliability && sample === 1200) return cachedReliability;
  const rand = mulberry32(20261228);
  const run = (items, groupKey, groups) => {
    const out = {};
    for (const g of groups) {
      const qs = items.filter(q => q[groupKey] === g);
      const k = qs.length;
      const data = [];
      for (let n = 0; n < sample; n++) {
        const theta = (rand() + rand() + rand() + rand() - 2) * 1.35;
        // 作答统一按「很像=+2」编码：高 theta 者认同左极题、否认右极题，故题项无需再翻符号
        data.push(qs.map(() => clamp(Math.round(1.05 * theta + (rand() * 2 - 1) * 1.25), -2, 2)));
      }
      const cols = Array.from({ length: k }, (_, j) => data.map(row => row[j]));
      const sums = data.map(row => row.reduce((s, v) => s + v, 0));
      const varSum = cols.reduce((s, c) => s + variance(c), 0);
      const alpha = k > 1 ? (k / (k - 1)) * (1 - varSum / variance(sums)) : 0;
      const itemTotal = cols.map((c, j) => {
        const rest = sums.map((s, i) => s - data[i][j]);
        const denom = Math.sqrt(variance(c) * variance(rest));
        return denom ? covariance(c, rest) / denom : 0;
      });
      const even = data.map(r => r.filter((_, j) => j % 2 === 0).reduce((s, v) => s + v, 0));
      const odd = data.map(r => r.filter((_, j) => j % 2 === 1).reduce((s, v) => s + v, 0));
      const rHalf = covariance(even, odd) / (Math.sqrt(variance(even) * variance(odd)) || 1);
      out[g] = {
        items: k,
        alpha: Number(clamp(alpha, 0, 1).toFixed(3)),
        meanItemTotal: Number((itemTotal.reduce((s, v) => s + v, 0) / k).toFixed(3)),
        splitHalf: Number(clamp((2 * rHalf) / (1 + rHalf), 0, 1).toFixed(3)),
      };
    }
    return out;
  };
  const result = {
    note: '设计期确定性校准样本（N=1200）的内部一致性自检，非真实人群常模；真实信度需随实测数据持续复核',
    method: METHOD_NOTE,
    quick64: run(QUESTIONS.filter(q => q.mode === 'quick'), 'dim', DIMENSIONS.map(d => d.key)),
    full64: run(QUESTIONS, 'dim', DIMENSIONS.map(d => d.key)),
    ie16: run(IE_QUESTIONS, 'axis', IE_AXES.map(a => a.key)),
  };
  if (sample === 1200) cachedReliability = result;
  return result;
}

export function questionsOf(mode = 'quick') {
  const qs = mode === 'full' ? QUESTIONS : QUESTIONS.filter(q => q.mode === 'quick');
  return qs.map(q => ({ id: q.id, dim: q.dim, text: q.text, options: OPTIONS }));
}

export function catalog64() {
  return {
    title: '六维六十四型人格',
    tagline: '这，才是真正的我',
    dimensions: DIMENSIONS,
    options: OPTIONS,
    modes: [
      { value: 'quick', label: '速测 · 24 题', count: QUESTIONS.filter(q => q.mode === 'quick').length, minutes: 4 },
      { value: 'full', label: '精测 · 48 题', count: QUESTIONS.length, minutes: 8 },
    ],
    archetypes: Object.entries(ARCHETYPES).map(([code, a]) => ({ code, name: a.name, motto: a.motto })),
    modifiers: Object.entries(MODIFIERS).map(([code, m]) => ({ code, label: m.label, axis: m.axis, tagline: m.tagline })),
    totalTypes: PROFILES.length,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

/** 两型合参：同轴同向为默契，异向为互补，给出白话相处提示 */
const CODE_INDEX = { EI: 0, SN: 1, TF: 2, JP: 3, AO: 5, CH: 6 };

export function compare64(codeA, codeB) {
  const a = PROFILE_BY_CODE[clean(codeA, 12)];
  const b = PROFILE_BY_CODE[clean(codeB, 12)];
  if (!a || !b) return { error: '未知的人格类型码' };
  let same = 0, diff = 0;
  const notes = [];
  for (const dim of DIMENSIONS) {
    const i = CODE_INDEX[dim.key];
    if (a.code[i] === b.code[i]) {
      same += 1;
      if (dim.key === 'TF' || dim.key === 'JP') notes.push(`在「${dim.name}」上同频，容易想到一处去`);
    } else {
      diff += 1;
      if (dim.key === 'EI') notes.push(`「${dim.name}」一外一内，恰好互为补镜`);
      else if (dim.key === 'SN') notes.push(`「${dim.name}」一实一虚，看事的角度正好互补`);
    }
  }
  const score = same === 6 ? 100 : clamp(Math.round(56 + same * 7 - diff * 2), 40, 98);
  const label = same >= 5 ? '同气相求' : diff >= 4 ? '异势相成' : '和而不同';
  const summary = same >= 5
    ? '步调与取舍多有共鸣，相处省力，也记得给彼此留一点新鲜气。'
    : diff >= 4
      ? '看世界的方式各有侧重，恰能把对方看不见的那一半补上；慢一点解释，便能少些误会。'
      : '有几处天然合拍，也有几处需要互相体谅；把差异当参照，比强求一致更从容。';
  return {
    a: a.code, b: b.code, score, label, summary,
    notes: notes.slice(0, 3), same, diff,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

export function score64({ answers, mode = 'quick' } = {}) {
  const m = mode === 'full' ? 'full' : 'quick';
  const qs = m === 'full' ? QUESTIONS : QUESTIONS.filter(q => q.mode === 'quick');
  const map = normalizeMap(answers, QUESTIONS_BY_ID);
  const needed = m === 'full' ? 32 : 16;
  if (map.size < needed) {
    return { error: `请至少完成 ${needed} 题，再照见自己的类型`, answered: map.size, needed };
  }

  const dims = DIMENSIONS.map(d => {
    const list = qs.filter(q => q.dim === d.key);
    const answered = list.filter(q => map.has(q.id));
    const maxAbs = 2 * list.length;
    const sum = answered.reduce((acc, q) => acc + (q.key === d.left.key ? map.get(q.id) : -map.get(q.id)), 0);
    const leftPercent = normPercent(sum, maxAbs);
    const strength = Math.abs(leftPercent - 50) * 2;
    return {
      key: d.key, name: d.name, question: d.question,
      letter: leftPercent >= 50 ? d.left.key : d.right.key,
      left: d.left, right: d.right,
      leftPercent, rightPercent: 100 - leftPercent,
      strength,
      label: strength >= 40 ? '鲜明' : strength >= 18 ? '略偏' : '居中',
      answered: answered.length, total: list.length,
    };
  });

  const byKey = Object.fromEntries(dims.map(d => [d.key, d]));
  const base = ['EI', 'SN', 'TF', 'JP'].map(k => byKey[k].letter).join('');
  const ext = ['AO', 'CH'].map(k => byKey[k].letter).join('');
  const code = `${base}-${ext}`;
  const profile = PROFILE_BY_CODE[code];
  const ordered = [...dims].sort((x, y) => y.strength - x.strength);
  const mainPercent = ordered[0].strength / 2 + 50;
  const quality = qualityOf(qs, map, 'dim', mainPercent);
  const rel = reliabilityReport()[m === 'full' ? 'full64' : 'quick64'];
  const alphas = Object.values(rel).map(x => x.alpha);
  const meanAlpha = Number((alphas.reduce((s, v) => s + v, 0) / alphas.length).toFixed(3));

  return {
    mode: m,
    answered: map.size,
    total: qs.length,
    code,
    name: profile.name,
    title: profile.title,
    tagline: profile.tagline,
    summary: profile.summary,
    strengths: profile.strengths,
    blindspots: profile.blindspots,
    relation: profile.relation,
    career: profile.career,
    growth: profile.growth,
    keywords: profile.keywords,
    stack: profile.stack.map(k => ({ key: k, name: STACK_CN[k] || k })),
    dimensions: dims,
    dominant: { key: ordered[0].key, name: ordered[0].name, letter: ordered[0].letter, strength: ordered[0].strength },
    balanced: { key: ordered[ordered.length - 1].key, name: ordered[ordered.length - 1].name, strength: ordered[ordered.length - 1].strength },
    archetype: { code: base, ...ARCHETYPES[base] },
    modifier: { code: ext, ...MODIFIERS[ext] },
    quality,
    reliability: { meanAlpha, minAlpha: Math.min(...alphas), note: reliabilityReport().note },
    shareDigest: {
      code, name: profile.name, title: profile.title, tagline: profile.tagline,
      keywords: profile.keywords.slice(0, 3),
    },
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

// —— 流行的 I 人 / E 人快测 ——
export function ieQuestions() {
  return IE_QUESTIONS.map(q => ({ id: q.id, axis: q.axis, text: q.text, options: OPTIONS }));
}

export function ieCatalog() {
  return {
    title: 'I 人 / E 人快测',
    tagline: '十六题看清你的社交电量',
    axes: IE_AXES,
    options: OPTIONS,
    count: IE_QUESTIONS.length,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

export function scoreIE({ answers } = {}) {
  const map = normalizeMap(answers, IE_BY_ID);
  if (map.size < 11) return { error: '请至少完成 11 题，再看看你的社交电量', answered: map.size, needed: 11 };

  const pctOf = (list) => {
    const maxAbs = 2 * list.length;
    const sum = list.reduce((acc, q) => acc + (q.key === 'E' ? map.get(q.id) : -map.get(q.id)), 0);
    return normPercent(sum, maxAbs);
  };
  const ePercent = pctOf(IE_QUESTIONS);
  const label = IE_LABELS.find(l => ePercent >= l.min) || IE_LABELS[IE_LABELS.length - 1];
  const axes = IE_AXES.map(a => {
    const e = pctOf(IE_QUESTIONS.filter(q => q.axis === a.key));
    return { key: a.key, name: a.name, hint: a.hint, ePercent: e, iPercent: 100 - e };
  });
  const quality = qualityOf(IE_QUESTIONS, map, 'axis', ePercent);
  const rel = reliabilityReport().ie16;
  const alphas = Object.values(rel).map(x => x.alpha);

  return {
    code: label.code,
    letter: label.letter,
    name: label.name,
    tag: label.tag,
    catchphrase: label.catchphrase,
    summary: label.summary,
    tip: label.tip,
    relation: label.relation,
    keywords: label.keywords,
    ePercent,
    iPercent: 100 - ePercent,
    axes,
    answered: map.size,
    total: IE_QUESTIONS.length,
    quality,
    reliability: { meanAlpha: Number((alphas.reduce((s, v) => s + v, 0) / alphas.length).toFixed(3)), minAlpha: Math.min(...alphas), note: reliabilityReport().note },
    shareDigest: {
      code: label.code, name: label.name, tag: label.tag,
      catchphrase: label.catchphrase, ePercent, iPercent: 100 - ePercent,
    },
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}
