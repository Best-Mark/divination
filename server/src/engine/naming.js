// 起名与姓名分析（纯函数）：五格剖象、三才配置、音韵、谐音黑词、字库组合
import { CHAR_LIB, CHAR_BY_CHAR, ORG_CHAR_BY_CHAR, ORG_ZIHAO_BY_INDUSTRY, PERSONAL_STYLE_CHARS, HOMOPHONE_BLACKLIST, STYLE_OPTIONS } from '../data/chars.js';
import { WUXING_SHENG } from '../data/ganzhi.js';
import { num81Of, toTier, withCommend } from '../data/numerology.js';
import { paipanBazi } from './bazi.js';
import { attachCompliance, sanitizeText, scoreConclusion, isWebClient } from '../compliance/guard.js';

const NUMBER_WUXING = { 1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水' };
function numWuxing(n) { return NUMBER_WUXING[Math.abs(Math.trunc(n)) % 10]; }
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function coprimeStride(len) {
  let stride = 7;
  while (gcd(stride, len) > 1) stride++;
  return stride;
}

/** 五格剖象与三才配置 */
export function wugeOf(surname, given, byChar = CHAR_BY_CHAR) {
  const sArr = [...String(surname || '')].map(c => byChar[c] || { char: c, strokes: 4, wuxing: '木' });
  const gArr = [...String(given || '')].map(c => byChar[c] || { char: c, strokes: 4, wuxing: '木' });
  const sSum = sArr.reduce((a, c) => a + c.strokes, 0);
  const gSum = gArr.reduce((a, c) => a + c.strokes, 0);
  const lastSurname = sArr[sArr.length - 1]?.strokes || 0;
  const tian = sArr.length >= 2 ? sSum : sSum + 1;
  const ren = lastSurname + (gArr[0]?.strokes || 0);
  const di = gArr.length >= 2 ? gSum : (gArr[0]?.strokes || 0) + 1;
  const zong = sSum + gSum;
  const wai = zong - ren + 1;
  const grid = (name, val) => ({
    name, value: val, number: withCommend(num81Of(val)),
    wuxing: numWuxing(val),
    note: num81Of(val).note,
  });
  const grids = {
    天格: grid('天格', tian), 人格: grid('人格', ren), 地格: grid('地格', di),
    外格: grid('外格', wai), 总格: grid('总格', zong),
  };
  const sancai = [grids.天格.wuxing, grids.人格.wuxing, grids.地格.wuxing];
  // 三才相生程度评分
  let sancaiScore = 60;
  if (WUXING_SHENG[sancai[0]] === sancai[1]) sancaiScore += 12;
  if (WUXING_SHENG[sancai[1]] === sancai[2]) sancaiScore += 12;
  if (sancai[0] === sancai[1] || sancai[1] === sancai[2]) sancaiScore += 6;
  const wugeScore = Math.round(
    Object.values(grids).reduce((a, g) => a + (g.number.tier === '偏吉' ? 80 : g.number.tier === '偏中' ? 62 : 44), 0) / 5
  );
  return { grids, sancai, sancaiScore, wugeScore, wugeTier: toTier(wugeScore), sancaiTier: toTier(sancaiScore) };
}

/** 音韵校验：平仄、谐音黑词、拗口 */
export function phoneticsOf(name, surnamePinyin = '', byChar = CHAR_BY_CHAR) {
  const chars = [...String(name || '')];
  const tones = chars.map(c => byChar[c]?.tone ?? 1);
  const pingze = tones.map(t => (t <= 2 ? '平' : '仄'));
  const fullPinyin = chars.map(c => byChar[c]?.pinyin || '').join('');
  const homophones = HOMOPHONE_BLACKLIST.filter(w => fullPinyin.includes(w) || chars.includes(w));
  const adjacentSame = tones.some((t, i) => i > 0 && t === tones[i - 1]);
  const issues = [];
  if (homophones.length) issues.push(`留意谐音词：${homophones.join('、')}`);
  if (adjacentSame) issues.push('相邻字声调相同，平仄可再调整');
  if (surnamePinyin && chars.length && byChar[chars[0]]?.pinyin === surnamePinyin) issues.push('姓与名首字同音');
  return {
    fullPinyin, tones, pingze: pingze.join(''),
    homophones, issues,
    score: Math.max(40, 90 - issues.length * 15),
    note: issues.length ? issues.join('；') : '声调搭配尚协调，未检出常见不雅谐音。',
  };
}

function favorWuxingOf(birth) {
  if (!birth || !birth.year) return null;
  const res = paipanBazi({ ...birth, calendar: birth.calendar || 'gregorian' });
  if (res.error) return null;
  const dm = res.dayMaster.wuxing;
  const monthWx = res.pillars[1].branchWuxing;
  // 传统简化参考：以生扶日主之五行（印/比）为方向，标注为简化口径，不替代完整喜用分析
  const favored = [...new Set([WUXING_SHENG[monthWx] === dm ? monthWx : WUXING_SHENG[dm], dm])].filter(Boolean);
  return { dayMaster: dm, favored, note: `传统起名以喜用神方向取字，此为依据日主与月令的简化参考方向：${favored.join('、')}，不按"缺什么补什么"。` };
}

// 公司/店铺/品牌按「字号 + 行业用词」组合，不使用姓氏与性别
export const INDUSTRY_TYPES = [
  { key: '不限', label: '不限', words: ['科技', '文化', '商贸', '实业', '设计', '服务', '创意', '优选', '生活', '发展'] },
  { key: '科技', label: '科技公司', words: ['科技', '信息', '数字', '智能', '网络', '云创', '软件', '数据'] },
  { key: '文化传媒', label: '文化传媒', words: ['文化', '传媒', '文创', '影业', '书局', '艺术', '传播'] },
  { key: '餐饮食品', label: '餐饮食品', words: ['餐饮', '食坊', '茶舍', '味居', '小馆', '烘焙', '食集'] },
  { key: '商贸零售', label: '商贸零售', words: ['商贸', '贸易', '实业', '优选', '供应链', '百货', '集市'] },
  { key: '健康养生', label: '健康养生', words: ['健康', '养生', '康养', '药房', '医馆', '疗愈'] },
  { key: '教育培训', label: '教育培训', words: ['教育', '学堂', '书院', '培训', '研学'] },
  { key: '建筑地产', label: '建筑地产', words: ['建筑', '置业', '营造', '地产', '装饰'] },
  { key: '金融投资', label: '金融投资', words: ['金融', '资本', '投资', '信达', '汇通'] },
  { key: '智能制造', label: '智能制造', words: ['智造', '精工', '制造', '工业', '机电', '新材'] },
  { key: '美业时尚', label: '美业时尚', words: ['美业', '美容', '造型', '护肤', '服饰', '时尚'] },
  { key: '农业生态', label: '农业生态', words: ['农业', '生态', '田园', '农牧', '绿色'] },
];
export const ORG_TYPES = new Set(['公司店铺', '产品品牌']);

/** 公司 / 店铺 / 品牌起名：字号（可指定或生成）+ 行业用词，不依赖姓氏与性别 */
export function generateOrgNames({ type = '公司店铺', industry = '不限', zihao = '', surname = '', charCount = 2, style = '', avoidChars = [], avoidHomophone = true, avoidRare = true, keywords = [], birth = null, limit = 24 }) {
  const trade = INDUSTRY_TYPES.find(t => t.key === industry || t.label === industry) || INDUSTRY_TYPES[0];
  const fixed = String(zihao || surname || '').replace(/[\s·]/g, '');
  if (fixed && !/^[\u4e00-\u9fa5]{1,4}$/.test(fixed)) {
    return { error: '字号请填写 1–4 个汉字，或留空由字库生成', code: 'INVALID_ZIHAO' };
  }
  const avoid = new Set([...String(avoidChars || '').replace(/[,，\s]/g, '')]);
  const fav = favorWuxingOf(birth);
  const styleSet = new Set(Array.isArray(style) ? style : String(style || '').split(/[,，]/).filter(Boolean));
  const kwList = Array.isArray(keywords) ? keywords : String(keywords || '').split(/[,，\s]/).filter(Boolean);

  // 字号按行业专属字库取字；筛选过窄时逐级放宽，不改行业语义
  const industryPool = ORG_ZIHAO_BY_INDUSTRY[trade.key] || ORG_ZIHAO_BY_INDUSTRY['不限'];
  const pickPool = (list, applyStyle, applyFav, applyRare) => {
    let p = list.filter(c => !avoid.has(c.char));
    if (applyRare) p = p.filter(c => c.common >= 3);
    if (applyStyle && styleSet.size) p = p.filter(c => styleSet.has(c.style));
    if (applyFav && fav) p = p.filter(c => fav.favored.includes(c.wuxing));
    return p;
  };
  const minPool = charCount === 1 ? 4 : 8;
  let pool = pickPool(industryPool, true, true, avoidRare);
  if (pool.length < minPool) pool = pickPool(industryPool, false, false, avoidRare);
  if (pool.length < minPool) pool = pickPool(industryPool, false, false, false);
  if (pool.length < minPool) pool = pickPool(ORG_ZIHAO_BY_INDUSTRY['不限'], false, false, false);

  const givenLen = charCount === 1 ? 1 : 2;
  const stride = coprimeStride(pool.length); // 步长与字库长度互质，避免字号组合塌缩成少数几种
  const candidates = [];
  const seen = new Set();
  const seenZihao = new Set();
  const maxAttempts = 900;
  for (let i = 0; i < maxAttempts && candidates.length < limit; i++) {
    let picked;
    if (fixed) {
      picked = [...fixed].map(ch => ORG_CHAR_BY_CHAR[ch] || {
        char: ch, pinyin: '', tone: 1, wuxing: '未收录', strokes: 4,
        common: 3, source: '自选字号', meaning: '自选字号用字', style: '', homophoneRisk: 0,
      });
    } else {
      picked = [];
      for (let k = 0; k < givenLen; k++) {
        const idx = (i * stride + k * 11 + picked.reduce((a, c) => a + c.strokes, 0) * (k + 1)) % pool.length;
        picked.push(pool[idx]);
      }
    }
    const z = picked.map(c => c.char).join('');
    const industryWord = trade.words[i % trade.words.length];
    if (!fixed && ([...z].some(ch => industryWord.includes(ch)) || seenZihao.has(z))) continue;
    const fullName = `${z}${industryWord}`;
    if (seen.has(fullName)) continue;
    seen.add(fullName);

    const phonetic = phoneticsOf(fullName, '', ORG_CHAR_BY_CHAR);
    if (avoidHomophone && phonetic.homophones.length) continue;
    if (picked.some(c => c.homophoneRisk && avoidHomophone)) continue;

    const wuge = wugeOf(z, industryWord, ORG_CHAR_BY_CHAR);
    const meaningHit = kwList.filter(kw => picked.some(c => c.meaning.includes(kw) || c.source.includes(kw)) || industryWord.includes(kw)).length;
    const score = Math.round(
      wuge.wugeScore * 0.35 + wuge.sancaiScore * 0.25 + phonetic.score * 0.2 +
      (fav && picked.some(c => fav.favored.includes(c.wuxing)) ? 15 : 8) +
      meaningHit * 6 + picked.reduce((a, c) => a + c.common, 0) * 0.8
    );
    const duplicateRate = Math.min(95, Math.round(100 / (picked.reduce((a, c) => a + c.common, 0) + 2) * 3));
    candidates.push({
      name: fullName, zihao: z, industryWord,
      industry: trade.label, type,
      pinyin: phonetic.fullPinyin, tone: phonetic.pingze,
      score: Math.min(99, score), tier: toTier(score),
      scoreNote: scoreConclusion(score, '传统字号参考分'),
      chars: picked.map(c => ({ ...c })),
      wuge, phonetic,
      duplicateRateEstimate: `${duplicateRate}%（估算值）`,
      basis: `字号取义：${picked.map(c => `${c.char}「${c.meaning}」（${c.source}）`).join('；')}；五行：${picked.map(c => `${c.char}${c.wuxing}`).join('、')}；行业用词「${industryWord}」（${trade.label}）；五格${wuge.wugeTier}、三才${wuge.sancaiTier}。`,
      advice: sanitizeText(`字号与「${industryWord}」搭配供传统民俗参考，${wuge.grids.人格.note}可供对照，不承诺经营效果。`).text,
    });
    if (!fixed) seenZihao.add(z);
    if (fixed && i >= trade.words.length - 1) break; // 指定字号时逐一组合该行业全部行业词
  }
  candidates.sort((a, b) => b.score - a.score);
  return attachCompliance({
    count: candidates.length, favorable: fav, type, industry: trade.label,
    candidates,
    disclaimerExtra: '候选字号仅作传统文化内容参考，不承诺经营效果，不提供任何付费导流服务。',
  });
}

/** 起名候选生成 */
export function generateNames({ type = '宝宝', industry = '不限', zihao = '', surname = '', gender = '中性', charCount = 2, style = '', avoidChars = [], avoidHomophone = true, avoidRare = true, keywords = [], birth = null, limit = 24 }) {
  if (ORG_TYPES.has(type)) {
    return generateOrgNames({ type, industry, zihao, surname, charCount, style, avoidChars, avoidHomophone, avoidRare, keywords, birth, limit });
  }
  if (!surname) return { error: '请填写姓氏', code: 'EMPTY_SURNAME' };
  const avoid = new Set([...String(avoidChars || '').replace(/[,，\s]/g, '')]);
  const fav = favorWuxingOf(birth);
  const styleSet = new Set(Array.isArray(style) ? style : String(style || '').split(/[,，]/).filter(Boolean));
  const kwList = Array.isArray(keywords) ? keywords : String(keywords || '').split(/[,，\s]/).filter(Boolean);

  const styleChars = styleSet.size
    ? [...new Set([...styleSet].flatMap(s => [...(PERSONAL_STYLE_CHARS[s] || '')]))]
    : CHAR_LIB.map(c => c.char);
  const stylePool = styleChars.map(ch => CHAR_BY_CHAR[ch]).filter(Boolean);
  let pool = stylePool.filter(c => !avoid.has(c.char));
  if (avoidRare) pool = pool.filter(c => c.common >= 3);
  if (fav) pool = pool.filter(c => fav.favored.includes(c.wuxing));
  if (pool.length < 8) pool = stylePool.filter(c => !avoid.has(c.char));
  if (!pool.length) pool = CHAR_LIB.filter(c => !avoid.has(c.char));

  const givenLen = charCount === 1 ? 1 : 2;
  const stride = coprimeStride(pool.length);
  const candidates = [];
  const seen = new Set();
  const maxAttempts = 900;
  for (let i = 0; i < maxAttempts && candidates.length < limit; i++) {
    const picked = [];
    for (let k = 0; k < givenLen; k++) {
      const idx = (i * stride + k * 11 + picked.reduce((a, c) => a + c.strokes, 0) * (k + 1)) % pool.length;
      picked.push(pool[idx]);
    }
    const given = picked.map(c => c.char).join('');
    const fullName = surname + given;
    if (seen.has(fullName)) continue;
    seen.add(fullName);

    const phonetic = phoneticsOf(fullName, CHAR_BY_CHAR[surname[0]]?.pinyin);
    if (avoidHomophone && phonetic.homophones.length) continue;
    if (picked.some(c => c.homophoneRisk && avoidHomophone)) continue;

    const wuge = wugeOf(surname, given);
    const meaningHit = kwList.filter(kw => picked.some(c => c.meaning.includes(kw) || c.source.includes(kw))).length;
    const genderHint = gender === '男' ? ['大气稳重', '现代简约'] : gender === '女' ? ['清雅灵动', '诗经楚辞'] : [];
    const styleHit = picked.filter(c => genderHint.includes(c.style)).length;
    const score = Math.round(
      wuge.wugeScore * 0.35 + wuge.sancaiScore * 0.25 + phonetic.score * 0.2 +
      (fav && picked.some(c => fav.favored.includes(c.wuxing)) ? 15 : 8) +
      meaningHit * 6 + styleHit * 3 + picked.reduce((a, c) => a + c.common, 0) * 0.8
    );
    const duplicateRate = Math.min(95, Math.round(100 / (picked.reduce((a, c) => a + c.common, 0) + 2) * 3));
    candidates.push({
      name: fullName, surname, given,
      pinyin: `${surname}${phonetic.fullPinyin}`,
      tone: phonetic.pingze,
      score: Math.min(99, score), tier: toTier(score),
      scoreNote: scoreConclusion(score, '传统起名参考分'),
      chars: picked.map(c => ({ ...c })),
      wuge,
      phonetic,
      duplicateRateEstimate: `${duplicateRate}%（估算值）`,
      basis: `字义出处：${picked.map(c => `${c.char}「${c.meaning}」，出自${c.source}`).join('；')}；五行：${picked.map(c => `${c.char}${c.wuxing}`).join('、')}；五格${wuge.wugeTier}、三才${wuge.sancaiTier}。`,
      advice: sanitizeText(`传统起名学说中该组合较为协调，${wuge.grids.人格.note}可供对照，不承诺运势效果。`).text,
    });
  }
  candidates.sort((a, b) => b.score - a.score);
  return attachCompliance({
    count: candidates.length,
    favorable: fav,
    candidates,
    disclaimerExtra: '候选名仅作传统文化内容参考，不承诺运势效果，不提供任何付费导流服务。',
  });
}

// 传统避讳与不雅谐音用字：姓名分析据此扣分，避免明显不合适的名字仍评为中吉
const TABOO_CHARS = new Set([...'死亡病灾祸凶恶哀丧败衰尸鬼妖邪']);

/** 姓名分析（固定五项） */
export function analyzeName({ name = '', birthDate = null }) {
  const chars = [...String(name || '').replace(/\s/g, '')];
  if (chars.length < 2) return { error: '请输入至少两个字的姓名', code: 'INVALID_NAME' };
  const surnameLen = chars.length >= 4 && CHAR_LIB.some(c => c.char === chars[0] + chars[1]) ? 2 : 1;
  const surname = chars.slice(0, surnameLen).join('');
  const given = chars.slice(surnameLen).join('');
  const wuge = wugeOf(surname, given);
  const phonetic = phoneticsOf(name, CHAR_BY_CHAR[surname[0]]?.pinyin);
  const charInfo = chars.map(c => CHAR_BY_CHAR[c] || {
    char: c, pinyin: '', tone: 1, wuxing: '未收录', strokes: 0, meaning: '字库暂未收录该字',
    source: '字库暂未收录', common: 2, style: '', homophoneRisk: 0,
  });

  let baziMatch = null;
  if (birthDate && birthDate.year) {
    const res = paipanBazi({ ...birthDate, calendar: birthDate.calendar || 'gregorian' });
    if (!res.error) {
      const fav = favorWuxingOf(birthDate);
      const matched = charInfo.filter(c => fav.favored.includes(c.wuxing)).length;
      const pct = Math.round(matched / charInfo.length * 100);
      baziMatch = { percent: pct, favored: fav.favored, tier: toTier(pct), note: `${fav.note} 本名与简化参考方向契合度约 ${pct}%（传统姓名学参考分）。` };
    }
  }

  // 避讳与不雅谐音：名字里带「死、病、衰」等字或谐音时，音韵与总分同步扣分并落入凶档
  const tabooHits = [...new Set([...phonetic.homophones, ...chars.filter(c => TABOO_CHARS.has(c))])];
  const tabooPenalty = Math.min(50, tabooHits.length * 25);
  const phoneticScore = Math.max(10, phonetic.score - tabooPenalty);
  // 网页端可直述具体避讳字；小程序仍保留审核口径，不直接复述不雅字眼
  const tabooLabel = isWebClient() ? `「${tabooHits.join('、')}」` : '避讳或不雅谐音';
  const basePhoneticNote = isWebClient() ? phonetic.note : phonetic.note.replace(/留意谐音词：[^；]+/, '留意不雅谐音');
  const phoneticNote = tabooHits.length
    ? `含${tabooLabel}用字，宜另择平和雅正之字；${basePhoneticNote}`
    : basePhoneticNote;
  const meaningScore = Math.round(charInfo.reduce((a, c) => a + (c.wuxing === '未收录' ? 50 : 70 + c.common * 3), 0) / charInfo.length);

  const dimensions = [
    { key: 'wuge', title: '五格剖象', score: wuge.wugeScore, tier: wuge.wugeTier, detail: wuge.grids, note: '天格、人格、地格、外格、总格逐格给数理序号与传统释义。' },
    { key: 'sancai', title: '三才配置', score: wuge.sancaiScore, tier: wuge.sancaiTier, detail: wuge.sancai, note: `天·人·地五行为${wuge.sancai.join('·')}，按传统生克关系表格化呈现。` },
    { key: 'meaning', title: '字义与五行', score: meaningScore, tier: toTier(meaningScore), detail: charInfo, note: charInfo.map(c => `${c.char}：${c.meaning}（${c.wuxing}，${c.strokes}画）`).join('；') },
    { key: 'phonetic', title: '音韵', score: phoneticScore, tier: toTier(phoneticScore), detail: phonetic, note: sanitizeText(phoneticNote).text },
    { key: 'bazi', title: '八字匹配度', score: baziMatch?.percent ?? null, tier: baziMatch?.tier ?? null, detail: baziMatch, note: baziMatch?.note || '未提供出生日期，本项不评分；填写生辰后可联动八字做五行匹配度参考。' },
  ];
  const scored = dimensions.filter(d => d.score !== null);
  const total = Math.max(10, Math.round(scored.reduce((a, d) => a + d.score, 0) / scored.length) - tabooPenalty);

  // 优化建议：优先指出避讳字，其次指出常用度偏低或谐音风险字，给 3–5 个候选（同笔画或同五行）
  const tabooIdx = charInfo.findIndex(c => tabooHits.includes(c.char));
  const targetIdx = tabooIdx >= 0 ? tabooIdx : charInfo.findIndex(c => c.common < 3 || c.homophoneRisk);
  const baseChar = charInfo[targetIdx >= 0 ? targetIdx : charInfo.length - 1];
  const replacements = CHAR_LIB.filter(c => c.char !== baseChar.char && (c.wuxing === baseChar.wuxing || c.strokes === baseChar.strokes))
    .sort((a, b) => b.common - a.common).slice(0, 5)
    .map(c => ({ char: c.char, meaning: c.meaning, strokes: c.strokes, wuxing: c.wuxing }));

  // 低于采纳线或含避讳用字：明示「不宜采用，建议更名」，不靠委婉档位词含糊带过
  const ADOPT_MIN_SCORE = 45;
  const recommendRename = total < ADOPT_MIN_SCORE || tabooHits.length > 0;
  const advisory = recommendRename ? {
    level: 'avoid',
    title: '不宜采用 · 建议更名',
    text: tabooHits.length
      ? `含${tabooLabel}用字，传统参考分 ${total} 低于 ${ADOPT_MIN_SCORE}，不宜采用，建议更名。`
      : `传统参考分 ${total} 低于 ${ADOPT_MIN_SCORE}，用字与格局组合欠妥，不宜采用，建议更名。`,
  } : null;

  return attachCompliance({
    name, surname, given,
    totalScore: total, totalTier: toTier(total), scoreNote: scoreConclusion(total, '传统姓名学参考分'),
    recommendRename, advisory,
    dimensions,
    sancaiTable: wuge.grids,
    optimization: {
      problemChar: baseChar.char,
      reason: sanitizeText(tabooHits.length
        ? `${tabooLabel}属传统避讳用字，宜另择平和雅正之字`
        : baseChar.common < 3 ? '该字常用度偏低，书写识别可再斟酌' : '可结合音韵与五行进一步协调').text,
      replacements,
      note: '优化建议定位为结构与审美协调建议，不构成运势判断。',
    },
  });
}
