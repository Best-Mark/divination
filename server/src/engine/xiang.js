// 五官面相 / 手纹手相 / 血型性格（纯函数，民俗文化解读，非断言、不打分不判吉凶）
import { FACE_FEATURES, PALM_LINES, XIANG_CULTURE, XIANG_HEALTH_TAIL, FINGER_LABELS, DOU_TYPES, DOU_COUNTS, FINGER_LORE, FINGERPRINT_CULTURE } from '../data/xiang.js';
import { DOU_ESSAY, DOU_ESSAY_EXTRA, FACE_ESSAY, FACE_ESSAY_EXTRA, PALM_ESSAY, PALM_ESSAY_EXTRA } from '../data/xiangEssay.js';
import { BLOOD_ESSAY, BLOOD_EXTRA } from '../data/xiangEssay2.js';
import { BLOOD_TYPES, BLOOD_CULTURE, BLOOD_HEALTH_TAIL } from '../data/blood.js';
import { ZODIAC_SIGNS } from '../data/zodiac.js';
import { attachCompliance, sanitizeText } from '../compliance/guard.js';

const clean = s => sanitizeText(s).text;
const cultureOf = (list) => list.map(k => ({ title: clean(k.title), text: clean(k.text) }));

/* ---------------- 五官面相 ---------------- */
export function interpretFace({ feature = '', index = 0 } = {}) {
  const info = FACE_FEATURES[feature];
  if (!info) return { error: '请选择五官部位', code: 'INVALID_FEATURE' };
  const text = info.notes[Math.abs(Number(index) || 0) % info.notes.length];
  const ea = FACE_ESSAY[feature];
  const essay = ea ? {
    lead: clean(ea.lead),
    sections: [...ea.sections, FACE_ESSAY_EXTRA[feature]].map(s => ({ h: clean(s.h), p: clean(s.p) })),
  } : null;
  return attachCompliance({
    category: '五官面相', feature,
    source: info.source, text: clean(text), essay,
    attribute: '民间说法',
    culture: cultureOf(XIANG_CULTURE),
    healthTail: XIANG_HEALTH_TAIL,
    redline: '禁止以五官面相作吉凶判定，不作照片上传或付费导流。',
  });
}

/* ---------------- 手纹手相 ---------------- */
export function interpretPalm({ line = '', index = 0 } = {}) {
  const info = PALM_LINES[line];
  if (!info) return { error: '请选择掌纹主线', code: 'INVALID_LINE' };
  const text = info.notes[Math.abs(Number(index) || 0) % info.notes.length];
  const ea = PALM_ESSAY[line];
  const essay = ea ? {
    lead: clean(ea.lead),
    sections: [...ea.sections, PALM_ESSAY_EXTRA[line]].map(s => ({ h: clean(s.h), p: clean(s.p) })),
  } : null;
  return attachCompliance({
    category: '手纹手相', line,
    source: info.source, text: clean(text), essay,
    attribute: '民间说法',
    culture: cultureOf(XIANG_CULTURE),
    healthTail: XIANG_HEALTH_TAIL,
    redline: '禁止以手纹作吉凶或寿命判定，不作照片上传或付费导流。',
  });
}

/* ---------------- 手纹手相 · 十指簸箕斗 ---------------- */
export function interpretFingerprint({ fingers } = {}) {
  const arr = Array.isArray(fingers) ? fingers : [];
  if (arr.length !== 10) return { error: '请为十指各选「斗」或「簸箕」', code: 'INVALID_FINGERPRINT' };
  const norm = arr.map(v => {
    const s = String(v ?? '').trim();
    if (s === '斗' || s === 'whorl') return '斗';
    if (s === '簸箕' || s === '箕' || s === 'loop') return '簸箕';
    return '';
  });
  if (norm.some(v => !v)) return { error: '请为十指各选「斗」或「簸箕」', code: 'INVALID_FINGERPRINT' };
  const douCount = norm.filter(v => v === '斗').length;
  const jiCount = 10 - douCount;
  const leftDou = norm.slice(0, 5).filter(v => v === '斗').length;
  const rightDou = norm.slice(5, 10).filter(v => v === '斗').length;
  const info = DOU_COUNTS[douCount];
  const douFingers = [...new Set(norm.map((v, i) => v === '斗' ? FINGER_LABELS[i % 5] : '').filter(Boolean))];
  const distribution = `左手 ${leftDou} 斗 · 右手 ${rightDou} 斗，十指共 ${douCount} 斗、${jiCount} 簸箕` + (douFingers.length ? `；呈「斗」的有${douFingers.join('、')}` : '；十指皆为簸箕');
  const fingerLore = douFingers.map(name => ({ name, note: clean(FINGER_LORE[name]) }));
  const ea = DOU_ESSAY[douCount];
  const essay = ea ? {
    lead: clean(ea.lead),
    sections: [...ea.sections, DOU_ESSAY_EXTRA[douCount]].map(s => ({ h: clean(s.h), p: clean(s.p) })),
  } : null;
  return attachCompliance({
    category: '手纹手相', subject: '簸箕斗',
    fingers: norm, douCount, jiCount, leftDou, rightDou,
    douSummary: `${douCount} 斗 · ${jiCount} 簸箕`,
    title: info.title,
    source: '民间指纹·簸箕斗说法',
    attribute: '民间说法',
    text: clean(info.text),
    essay,
    distribution: clean(distribution),
    fingerLore,
    culture: cultureOf([...XIANG_CULTURE, ...FINGERPRINT_CULTURE]),
    healthTail: XIANG_HEALTH_TAIL,
    redline: '禁止以指纹斗数作吉凶、贫富或命运判定，不作照片上传或付费导流。',
  });
}

/* ---------------- 血型性格（星座 × 血型 民俗对照） ---------------- */
export function interpretBlood({ blood = 'A', sign = '' } = {}) {
  const key = String(blood || '').toUpperCase().replace('型', '');
  const info = BLOOD_TYPES[key];
  if (!info) return { error: '请选择血型（A / B / O / AB）', code: 'INVALID_BLOOD' };
  const s = sign ? ZODIAC_SIGNS.find(z => z.name === sign || z.name.replace('座', '') === String(sign).replace('座', '')) : null;
  if (sign && !s) return { error: '请选择有效的星座', code: 'INVALID_SIGN' };
  const text = info.notes[0];
  const signNote = s
    ? `民俗对照：${s.name}（${s.element}象）常以「${s.traits.join('、')}」作性格速写，与${info.name}的「${info.traits.join('、')}」并置阅读，只作茶余饭后的文化消遣，不作个体判断。`
    : '';
  const ea = BLOOD_ESSAY[key];
  const essay = ea ? {
    lead: clean(ea.lead),
    sections: [...ea.sections, BLOOD_EXTRA[key]].map(section => ({ h: clean(section.h), p: clean(section.p) })),
  } : null;
  return attachCompliance({
    category: '血型性格', blood: info.name, traits: info.traits.map(clean),
    sign: s ? s.name : '',
    source: info.source,
    text: clean(text), essay, relationTip: clean(info.relationTip),
    signNote: signNote ? clean(signNote) : '',
    attribute: '民间说法',
    culture: cultureOf(BLOOD_CULTURE),
    healthTail: BLOOD_HEALTH_TAIL,
    redline: '不作性格断言或关系成败判断，不作医疗与招聘等现实决策依据。',
  });
}
