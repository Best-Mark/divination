// 号码测评 / 星座配对 / 生肖流年 / 痣相解读（纯函数，文化解读）
import { num81Of, PAIR_TO_FIELD, wuxingDistribution, toTier, withCommend } from '../data/numerology.js';
import { ZODIAC_SIGNS, ELEMENT_RELATION, RELATION_FOCUS, SHENGXIAO, LIUHE, SANHE, XIANGCHONG, XIANGHAI, XIANGXING, SHENGXIAO_TIPS, YEANSU, MOLE_FACE, MOLE_BODY, MOLE_HEALTH_TAIL, MOLE_CULTURE } from '../data/zodiac.js';
import { STEMS, BRANCHES } from '../data/ganzhi.js';
import { attachCompliance, sanitizeText, essayOf, scoreConclusion, DISCLAIMER_LINE } from '../compliance/guard.js';
import { maskQQ } from '../compliance/privacy.js';
import { MOLE_FACE_ESSAY, MOLE_FACE_EXTRA, MOLE_BODY_ESSAY, MOLE_BODY_EXTRA } from '../data/xiangEssay2.js';
import { MATCH_ESSAY, ZODIAC_ESSAY } from '../data/starEssay.js';

const PROVINCES = '京津冀晋蒙辽吉黑沪苏浙皖闽赣鲁豫鄂湘粤桂琼渝川贵云藏陕甘青宁新';
const clean = s => sanitizeText(s).text;

const TIER_WEIGHT = { 偏吉: 1, 偏中: 0, 偏弱: -1 };
const tierWeight = t => TIER_WEIGHT[t] ?? 0;

// 手机号 3+4+4 分段（运营商号段 / 中间号 / 尾号），尾号为主、其余为辅
function splitParts(digits, isPhone) {
  const part = (key, name, role, sub, displayDigits = sub) => {
    const val = Number(sub) || 0;
    const n = withCommend(num81Of(val));
    return { key, name, role, digits: sub, displayDigits, num81: {
      sum: val, ...n, name: clean(n.name), theme: clean(n.theme), meaning: clean(n.meaning),
      verse: clean(n.verse), fortune: clean(n.fortune), base: clean(n.base), family: clean(n.family),
      readingNote: clean(n.readingNote), note: clean(n.note),
      ...(n.commend ? { commend: clean(n.commend) } : {}),
    } };
  };
  if (isPhone) {
    return {
      label: '3+4+4',
      mainKey: 'tail',
      caption: '尾号为主 · 运营商号段与中间号为辅',
      parts: [
        part('operator', '运营商号段', '辅', digits.slice(0, 3)),
        part('middle', '中间号', '辅', digits.slice(3, 7)),
        part('tail', '尾号', '主', digits.slice(7, 11)),
      ],
    };
  }
  const tail = digits.length >= 4 ? digits.slice(-4) : digits;
  const head = digits.length > tail.length ? digits.slice(0, -tail.length) : '';
  const parts = [];
  if (head) parts.push(part('head', '前段', '辅', head));
  parts.push(part('tail', '尾号', '主', tail));
  return { label: head ? '前段+尾号' : '全号', mainKey: 'tail', caption: '尾号为主 · 前段为辅', parts };
}

// 原理科普（文化口径，不含选号/换号建议）
const NUMBER_PRINCIPLES = [
  { key: 'mod81', title: '八十一数理怎么取', text: '传统数理把数字按「除以 81 取余」循环对应到 1–81 数，余 0 记作第 81 数。本工具对整段数字求和、或对分段读数取余，归入对应的数理条目作文化对照；三档配色仅表示传统分类层级，不是客观测量值。' },
  { key: 'split344', title: '手机号为何按 3+4+4 拆', text: '中国大陆手机号习惯分为 3 位运营商号段、4 位中间号与 4 位尾号。按段拆开后，可分别对照各自的数理与两位磁场，比把 11 位混在一起更便于逐段阅读。' },
  { key: 'tailFirst', title: '为何以尾号为主', text: '民俗数字说法中，尾号最常被念及与记忆，故多把尾号作主数，运营商号段与中间号作辅参。这只是传统归类习惯，不代表号码会现实地影响生活，也不构成选号或换号建议。' },
  { key: 'pairField', title: '两位磁场的来历', text: '数字能量八星把相邻两位组合归为天医、生气、延年等八类，0 与 5 不参与八星组合，未入组合的按中性参考处理。此为民间数字游戏，供文化消遣。' },
];

/* ---------------- 号码测评 ---------------- */
export function scoreNumber({ type = 'phone', number = '' }) {
  const raw = String(number || '').replace(/[\s-]/g, '');
  let error = null;
  if (type === 'phone' && !/^1\d{10}$/.test(raw)) error = '请输入 11 位中国大陆手机号';
  if (type === 'qq' && !/^\d{5,12}$/.test(raw)) error = 'QQ 号应为 5–12 位数字';
  if (type === 'plate' && !(raw.length >= 6 && raw.length <= 8 && PROVINCES.includes(raw[0]) && /[A-Z]/.test(raw[1]))) error = '车牌需为「省份简称+字母」开头';
  if (type === 'other' && !/^\d{2,20}$/.test(raw)) error = '请输入 2–20 位数字串';
  if (error) return { error, code: 'INVALID_NUMBER' };

  const digits = raw.replace(/\D/g, '');
  const pairs = [];
  for (let i = 0; i + 1 < digits.length; i += 2) {
    const p = digits.slice(i, i + 2);
    const f = PAIR_TO_FIELD[p];
    pairs.push({
      pair: p, field: f?.name || '未入八星', strength: f?.strength || '偏中',
      note: clean(f?.note || '该组合不在传统八星数字组合内，作中性参考。'),
      origin: clean(f?.origin || ''), reading: clean(f?.reading || ''),
    });
  }
  const power = pairs.filter(p => p.strength === '偏旺').length;
  const weak = pairs.filter(p => p.strength === '偏弱').length;
  const digitSum = [...digits].reduce((a, c) => a + Number(c), 0);
  const raw81 = withCommend(num81Of(digitSum));
  const num81 = { ...raw81, name: clean(raw81.name), theme: clean(raw81.theme), meaning: clean(raw81.meaning),
    verse: clean(raw81.verse), fortune: clean(raw81.fortune), base: clean(raw81.base), family: clean(raw81.family),
    readingNote: clean(raw81.readingNote), note: clean(raw81.note) };
  const wx = wuxingDistribution(digits);
  const split = splitParts(digits, type === 'phone');
  // 尾号为主（±10），运营商号段/中间号/总和数理为辅（各 ±3），两位磁场偏旺/偏弱微调
  const main = split.parts.find(p => p.key === 'main' || p.role === '主') || split.parts[split.parts.length - 1];
  const aux = split.parts.filter(p => p !== main).reduce((a, p) => a + tierWeight(p.num81.tier) * 3, 0);
  const score = Math.max(
    35,
    Math.min(95, 52 + power * 6 - weak * 4 + tierWeight(main.num81.tier) * 10 + aux + tierWeight(num81.tier) * 3)
  );
  // 号码测评结果按用户口径完整展示，中间号不脱敏；QQ 号仍保留首尾展示
  const display = type === 'qq' ? maskQQ(raw) : raw;

  return attachCompliance({
    type, display, masked: type === 'qq',
    segments: pairs,
    num81: { sum: digitSum, ...num81 },
    split,
    principles: NUMBER_PRINCIPLES,
    wuxing: wx,
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统数字学说参考分'),
    traditionalNote: sanitizeText(`数字能量与八十一数理为传统民俗数字说法：两位磁场中${power}组偏旺、${weak}组偏弱；按「${split.label}」拆分，尾号归第 ${main.num81.number} 数（${main.num81.name}·${main.num81.tier}）作主参，${split.parts.length > 1 ? '其余分段作辅参' : ''}，全号求和归第 ${num81.number} 数（${num81.tier}）；五行分布以${Object.entries(wx.percent).sort((a, b) => b[1] - a[1])[0][0]}占比略高。以上供文化参考，不构成选号或换号建议，也不提供收费推荐。`).text,
    redline: '不出现断言式断语，不提供选号/换号推荐与收费。',
  });
}

/* ---------------- 星座配对 ---------------- */
export function signOfDate(month, day) {
  const m = Number(month), d = Number(day);
  if (!Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return ZODIAC_SIGNS.find(s => {
    const [sm, sd] = s.start, [em, ed] = s.end;
    if (sm <= em) return (m === sm && d >= sd) || (m === em && d <= ed) || (m > sm && m < em);
    return (m === sm && d >= sd) || (m === em && d <= ed) || (m > sm) || (m < em);
  }) || null;
}

export function matchZodiac({ dateA, dateB, signA, signB, relation = 'love' }) {
  const byName = name => name ? ZODIAC_SIGNS.find(s => s.name === name || s.name.replace('座', '') === String(name).replace('座', '')) : null;
  const a = byName(signA) || signOfDate(dateA?.month, dateA?.day);
  const b = byName(signB) || signOfDate(dateB?.month, dateB?.day);
  if (!a || !b) return { error: '请选择双方星座，或输入有效的出生月日', code: 'INVALID_DATE' };
  const focus = RELATION_FOCUS[relation] || RELATION_FOCUS.love;
  const key = [a.element, b.element].sort().join('-');
  let base = ELEMENT_RELATION[key] ?? ELEMENT_RELATION[`${a.element}-${b.element}`] ?? 66;
  if (a.name === b.name) base += 4;
  const score = Math.max(40, Math.min(96, base));
  const fit = `${a.name}（${a.element}象·${a.ruler}）偏重${a.traits.join('、')}，${b.name}（${b.element}象·${b.ruler}）偏重${b.traits.join('、')}；在「${focus.fit}」上，二者可形成${a.element === b.element ? '同频共鸣' : '差异互补'}参看。`;
  const friction = `在「${focus.friction}」上，${a.name}重视${a.need}，${b.name}重视${b.need}，节奏不同易生摩擦（传统星座学说参考）。`;
  const advice = `${focus.advice} 例如：${a.name}可多照顾${b.name}对${b.need}的需要，${b.name}也可为${a.name}留出${a.need}的空间。`;
  const baseEssay = essayOf(MATCH_ESSAY[relation]);
  const pairLead = `${a.name}（${a.element}象·${a.ruler}）与${b.name}（${b.element}象·${b.ruler}）这一组，在「${focus.fit}」上以${a.element === b.element ? '同频共鸣' : '差异互补'}为线索；${baseEssay?.lead || ''}`;
  const essay = baseEssay ? { ...baseEssay, lead: clean(pairLead) } : null;
  return attachCompliance({
    signA: a, signB: b, relation, relationLabel: focus.label,
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统星座学说参考值'),
    elements: { a: a.element, b: b.element, rulers: [a.ruler, b.ruler] },
    fit: sanitizeText(fit).text, friction: sanitizeText(friction).text, advice: sanitizeText(advice).text,
    essay,
    tail: '娱乐文化参考，关系取决于双方经营。',
    redline: '不出现关系成败或相克的断言。',
  });
}

/* ---------------- 生肖流年 ---------------- */
export function shengxiaoOfYear(year) {
  const y = Number(year);
  return SHENGXIAO.find(s => ((y - s.yearMod) % 12 + 12) % 12 === 0) || SHENGXIAO[0];
}

export function shengxiaoYear({ birthYear, zodiac, year }) {
  let sx = zodiac ? SHENGXIAO.find(s => s.name === zodiac || s.branch === zodiac) : null;
  if (!sx && birthYear) sx = shengxiaoOfYear(birthYear);
  if (!sx) return { error: '请输入出生年份或选择属相', code: 'INVALID_ZODIAC' };
  const targetYear = Number(year) || new Date().getFullYear();
  const yearStem = STEMS[((targetYear - 4) % 10 + 10) % 10];
  const yearBranch = BRANCHES[((targetYear - 4) % 12 + 12) % 12];
  const b = sx.branch;
  const relations = [];
  if (LIUHE[b] === yearBranch) relations.push({ type: '六合', detail: `属${sx.name}（${b}）与流年${yearBranch}为六合，传统年俗中记为和合之象。` });
  if (SANHE[b]?.includes(yearBranch)) relations.push({ type: '三合', detail: `属${sx.name}（${b}）与流年${yearBranch}为三合，传统年俗中记为相助之象。` });
  if (XIANGCHONG[b] === yearBranch) relations.push({ type: '相冲', detail: `属${sx.name}（${b}）与流年${yearBranch}为相冲，传统年俗中记为宜稳慎行事。` });
  if (XIANGHAI[b] === yearBranch) relations.push({ type: '相害', detail: `属${sx.name}（${b}）与流年${yearBranch}为相害，传统年俗中记宜留意沟通。` });
  if (XIANGXING[b] === yearBranch) relations.push({ type: '相刑', detail: `属${sx.name}（${b}）与流年${yearBranch}为相刑，传统年俗中记宜守规慎行。` });
  if (!relations.length) relations.push({ type: '平', detail: `属${sx.name}（${b}）与流年${yearBranch}无上述合冲刑害，传统年俗中多作平顺参看。` });

  // 十二属相各取不同一组生活提示，避免四个模板在十二属相间反复轮转
  const seed = (targetYear + SHENGXIAO.findIndex(s => s.branch === b)) % 12;
  const tips = {
    career: SHENGXIAO_TIPS.career[seed],
    wealth: SHENGXIAO_TIPS.wealth[seed],
    love: SHENGXIAO_TIPS.love[seed],
    health: SHENGXIAO_TIPS.health[seed],
  };
  const table = SHENGXIAO.map(s => ({
    name: s.name, branch: s.branch,
    relation: LIUHE[s.branch] === yearBranch ? '六合' : XIANGCHONG[s.branch] === yearBranch ? '相冲' : SANHE[s.branch]?.includes(yearBranch) ? '三合' : XIANGHAI[s.branch] === yearBranch ? '相害' : '平',
  }));
  const isBenming = yearBranch === b;
  return attachCompliance({
    zodiac: sx.name, branch: b, year: targetYear, yearGanzhi: `${yearStem}${yearBranch}`,
    isBenmingNian: isBenming,
    relations: relations.map(r => ({ ...r, detail: sanitizeText(r.detail).text })),
    tips, essay: essayOf(ZODIAC_ESSAY[sx.name]),
    habits: YEANSU,
    allZodiacTable: table,
    redline: '健康项仅作作息与体检提醒；不做开运、请符、买吉祥物引导。',
  });
}

/* ---------------- 痣相解读 ---------------- */
export function interpretMole({ area = '', part = '', index = 0 }) {
  const faceKey = MOLE_FACE[area] ? area : null;
  if (!faceKey && !MOLE_BODY[part]) {
    return { error: '请选择脸部九宫分区或身体部位', code: 'INVALID_PART' };
  }
  let text, source, category, essay = null;
  if (faceKey) {
    const info = MOLE_FACE[faceKey];
    source = info.source;
    text = info.notes[Math.abs(Number(index) || 0) % info.notes.length];
    category = '脸部九宫';
    const ea = MOLE_FACE_ESSAY[faceKey];
    if (ea) essay = { lead: clean(ea.lead), sections: [...ea.sections, MOLE_FACE_EXTRA[faceKey]].map(s => ({ h: clean(s.h), p: clean(s.p) })) };
  } else {
    source = '《麻衣相法》四肢躯干篇';
    text = MOLE_BODY[part];
    category = '身体部位';
    const ea = MOLE_BODY_ESSAY[part];
    if (ea) essay = { lead: clean(ea.lead), sections: [...ea.sections, MOLE_BODY_EXTRA[part]].map(s => ({ h: clean(s.h), p: clean(s.p) })) };
  }
  return attachCompliance({
    category, area: faceKey || '', part: part || '',
    source, text: sanitizeText(text).text, essay,
    attribute: '民间说法',
    culture: MOLE_CULTURE.map(k => ({ title: clean(k.title), text: clean(k.text) })),
    healthTail: MOLE_HEALTH_TAIL,
    redline: '禁止以痣相作吉凶判定，不做点痣或付费导流。',
  });
}

export { DISCLAIMER_LINE };
