// 六维六十四型人格引擎：答案计分、类型判定、画像输出与双型合参
import {
  DIMENSIONS, OPTIONS, QUESTIONS, ARCHETYPES, MODIFIERS, PROFILES, PROFILE_BY_CODE,
  IE_AXES, IE_QUESTIONS, IE_LABELS,
} from '../data/personality64.js';
import { DISCLAIMER_LINE, isWebClient } from '../compliance/guard.js';

const QUESTIONS_BY_ID = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const DIM_BY_KEY = Object.fromEntries(DIMENSIONS.map(d => [d.key, d]));
const STACK_CN = {
  Ni: '内倾直觉', Ne: '外倾直觉', Si: '内倾实感', Se: '外倾实感',
  Ti: '内倾思考', Te: '外倾思考', Fi: '内倾情感', Fe: '外倾情感',
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const clean = (v, max = 120) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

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
      { value: 'quick', label: '速测 · 18 题', count: QUESTIONS.filter(q => q.mode === 'quick').length, minutes: 3 },
      { value: 'full', label: '精测 · 36 题', count: QUESTIONS.length, minutes: 8 },
    ],
    archetypes: Object.entries(ARCHETYPES).map(([code, a]) => ({ code, name: a.name, motto: a.motto })),
    modifiers: Object.entries(MODIFIERS).map(([code, m]) => ({ code, label: m.label, axis: m.axis, tagline: m.tagline })),
    totalTypes: PROFILES.length,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

function normalizeAnswers(answers) {
  const map = new Map();
  if (Array.isArray(answers)) {
    for (const item of answers) {
      if (!item || typeof item !== 'object') continue;
      const id = Number(item.id);
      const v = Number(item.v);
      if (QUESTIONS_BY_ID[id] && Number.isFinite(v)) map.set(id, clamp(Math.round(v), -2, 2));
    }
  } else if (answers && typeof answers === 'object') {
    for (const [k, v] of Object.entries(answers)) {
      const id = Number(k);
      const n = Number(v);
      if (QUESTIONS_BY_ID[id] && Number.isFinite(n)) map.set(id, clamp(Math.round(n), -2, 2));
    }
  }
  return map;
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
    const la = a.code[i];
    const lb = b.code[i];
    if (la === lb) {
      same += 1;
      if (dim.key === 'TF' || dim.key === 'JP') notes.push(`在「${dim.name}」上同频，容易想到一处去`);
    } else {
      diff += 1;
      if (dim.key === 'EI' || dim.key === 'SN') notes.push(`「${dim.name}」一外一内、一实一虚，恰好互为补镜`);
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
    notes: notes.slice(0, 3),
    same, diff,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

export function score64({ answers, mode = 'quick' } = {}) {
  const m = mode === 'full' ? 'full' : 'quick';
  const qs = m === 'full' ? QUESTIONS : QUESTIONS.filter(q => q.mode === 'quick');
  const map = normalizeAnswers(answers);
  const needed = m === 'full' ? 24 : 12;
  if (map.size < needed) {
    return { error: `请至少完成 ${needed} 题，再照见自己的类型`, answered: map.size, needed };
  }

  const dims = DIMENSIONS.map(d => {
    const list = qs.filter(q => q.dim === d.key);
    const answered = list.filter(q => map.has(q.id));
    const maxAbs = 2 * list.length;
    const sum = answered.reduce((acc, q) => {
      const v = map.get(q.id);
      return acc + (q.key === d.left.key ? v : -v);
    }, 0);
    const leftPercent = clamp(Math.round((sum / maxAbs + 1) * 50), 0, 100);
    const letter = leftPercent >= 50 ? d.left.key : d.right.key;
    const strength = Math.abs(leftPercent - 50) * 2;
    return {
      key: d.key, name: d.name, question: d.question,
      letter, left: d.left, right: d.right,
      leftPercent, rightPercent: 100 - leftPercent,
      strength,
      label: strength >= 60 ? '鲜明' : strength >= 30 ? '略偏' : '居中',
      answered: answered.length, total: list.length,
    };
  });

  const byKey = Object.fromEntries(dims.map(d => [d.key, d]));
  const base = ['EI', 'SN', 'TF', 'JP'].map(k => byKey[k].letter).join('');
  const ext = ['AO', 'CH'].map(k => byKey[k].letter).join('');
  const code = `${base}-${ext}`;
  const profile = PROFILE_BY_CODE[code];
  const ordered = [...dims].sort((x, y) => y.strength - x.strength);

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
    shareDigest: {
      code,
      name: profile.name,
      title: profile.title,
      tagline: profile.tagline,
      keywords: profile.keywords.slice(0, 3),
    },
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

// —— 流行的 I 人 / E 人快测 ——
const IE_BY_ID = Object.fromEntries(IE_QUESTIONS.map(q => [q.id, q]));

export function ieQuestions() {
  return IE_QUESTIONS.map(q => ({ id: q.id, axis: q.axis, text: q.text, options: OPTIONS }));
}

export function ieCatalog() {
  return {
    title: 'I 人 / E 人快测',
    tagline: '十题看清你的社交电量',
    axes: IE_AXES,
    options: OPTIONS,
    count: IE_QUESTIONS.length,
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}

export function scoreIE({ answers } = {}) {
  const map = new Map();
  if (Array.isArray(answers)) {
    for (const item of answers) {
      if (!item || typeof item !== 'object') continue;
      const id = Number(item.id), v = Number(item.v);
      if (IE_BY_ID[id] && Number.isFinite(v)) map.set(id, clamp(Math.round(v), -2, 2));
    }
  } else if (answers && typeof answers === 'object') {
    for (const [k, v] of Object.entries(answers)) {
      const id = Number(k), n = Number(v);
      if (IE_BY_ID[id] && Number.isFinite(n)) map.set(id, clamp(Math.round(n), -2, 2));
    }
  }
  if (map.size < 7) return { error: '请至少完成 7 题，再看看你的社交电量', answered: map.size, needed: 7 };

  const pctOf = (list) => {
    const maxAbs = 2 * list.length;
    const sum = list.reduce((acc, q) => {
      if (!map.has(q.id)) return acc;
      const v = map.get(q.id);
      return acc + (q.key === 'E' ? v : -v);
    }, 0);
    return clamp(Math.round((sum / maxAbs + 1) * 50), 0, 100);
  };
  const ePercent = pctOf(IE_QUESTIONS);
  const label = IE_LABELS.find(l => ePercent >= l.min) || IE_LABELS[IE_LABELS.length - 1];
  const axes = IE_AXES.map(a => {
    const e = pctOf(IE_QUESTIONS.filter(q => q.axis === a.key));
    return { key: a.key, name: a.name, hint: a.hint, ePercent: e, iPercent: 100 - e };
  });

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
    shareDigest: {
      code: label.code, name: label.name, tag: label.tag,
      catchphrase: label.catchphrase, ePercent, iPercent: 100 - ePercent,
    },
    ...(isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE }),
  };
}
