// 梅花易数（纯函数）：时间/数字/汉字笔画/自选上下卦 → 本卦、互卦、变卦、体用
import { HEXAGRAMS, getHexagramByLines } from '../data/hexagrams.js';
import { TRIGRAMS, WUXING_SHENG, WUXING_KE } from '../data/ganzhi.js';
import { timeToLines, numbersToLines } from './liuyao.js';
import { attachCompliance, sanitizeText } from '../compliance/guard.js';

const TRIGRAM_ORDER = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
function trigramByNum(n) { return TRIGRAM_ORDER[((n - 1) % 8 + 8) % 8]; }

/** 汉字笔画起卦：按康熙笔画近似表（无字则按 Unicode 码点折算，仅供文化演示） */
const STROKES_COMMON = {
  一: 1, 二: 2, 三: 3, 四: 5, 五: 4, 六: 4, 七: 2, 八: 2, 九: 2, 十: 2,
  天: 4, 地: 6, 人: 2, 和: 8, 安: 6, 明: 8, 清: 11, 水: 4, 火: 4, 木: 4, 金: 8, 土: 3,
  山: 3, 风: 4, 雷: 13, 雨: 8, 日: 4, 月: 4, 星: 9, 云: 12, 春: 9, 夏: 10, 秋: 9, 冬: 5,
  易: 8, 道: 12, 德: 15, 心: 4, 书名: 10, 福: 13, 寿: 14, 康: 11, 宁: 5, 静: 14,
};
function strokeOf(ch) {
  return STROKES_COMMON[ch] || (ch.codePointAt(0) % 15) + 2;
}

export function castMeihua({ method = 'time', time, numbers, text, upper, lower, movingPos }) {
  let lines, moving, detail = '';
  if (method === 'time') {
    const t = timeToLines(time);
    lines = t.lines; moving = t.moving;
    detail = '按年月日时起卦（年支序+月+日取上卦，再加时辰取下卦与动爻）。';
  } else if (method === 'number') {
    const r = numbersToLines(numbers);
    if (!r) return { error: '请输入 1–3 个数字', code: 'INVALID_NUMBERS' };
    lines = r.lines; moving = r.moving;
    detail = '按数字起卦（第一数取上卦，第二数取下卦，第三数取动爻）。';
  } else if (method === 'strokes') {
    const s = String(text || '').trim();
    if (!s) return { error: '请输入用于笔画起卦的汉字', code: 'EMPTY_TEXT' };
    const chars = [...s];
    const half = Math.ceil(chars.length / 2);
    const upperSum = chars.slice(0, half).reduce((a, c) => a + strokeOf(c), 0);
    const lowerSum = chars.slice(half).reduce((a, c) => a + strokeOf(c), 0);
    const upperTrig = trigramByNum(upperSum);
    const lowerTrig = trigramByNum(lowerSum);
    const movingIndex = ((upperSum + lowerSum) % 6) || 6;
    lines = [...TRIGRAMS[lowerTrig].lines, ...TRIGRAMS[upperTrig].lines];
    moving = Array.from({ length: 6 }, (_, i) => i + 1 === movingIndex);
    detail = `按汉字笔画起卦：前 ${half} 字笔画和 ${upperSum}、后 ${chars.length - half} 字笔画和 ${lowerSum}。`;
  } else if (method === 'manual') {
    const U = TRIGRAMS[upper], L = TRIGRAMS[lower];
    if (!U || !L) return { error: '请选择有效的上下卦', code: 'INVALID_TRIGRAM' };
    lines = [...L.lines, ...U.lines];
    moving = Array.from({ length: 6 }, (_, i) => i + 1 === (Number(movingPos) || 1));
    detail = `自选上下卦：上${upper}下${lower}，动爻在第 ${Number(movingPos) || 1} 爻。`;
  } else {
    return { error: '未知梅花起卦方式', code: 'UNKNOWN_METHOD' };
  }

  const ben = getHexagramByLines(lines);
  const movingIdx = moving.findIndex(Boolean);
  const changedLines = lines.map((l, i) => (moving[i] ? (l ? 0 : 1) : l));
  const bian = getHexagramByLines(changedLines);
  // 互卦：本卦 2、3、4 爻为下互，3、4、5 爻为上互（索引 1..4）
  const huLines = [lines[1], lines[2], lines[3], lines[2], lines[3], lines[4]];
  const hu = getHexagramByLines(huLines);

  // 体用：动爻所在之卦为用，另一卦为体
  const movingInUpper = movingIdx >= 3;
  const tiTrig = movingInUpper ? ben.lower : ben.upper;
  const yongTrig = movingInUpper ? ben.upper : ben.lower;
  const tiWx = TRIGRAMS[tiTrig].wuxing, yongWx = TRIGRAMS[yongTrig].wuxing;
  let tiYongRelation;
  if (tiWx === yongWx) tiYongRelation = '体用比和，同频相伴，传统说法记为顺遂平和';
  else if (WUXING_SHENG[yongWx] === tiWx) tiYongRelation = '用生体，外界自有助力，传统说法记为得助';
  else if (WUXING_SHENG[tiWx] === yongWx) tiYongRelation = '体生用，你的付出在铺路，传统说法记为宜温柔滋养、也善待自己';
  else if (WUXING_KE[tiWx] === yongWx) tiYongRelation = '体克用，节奏把握在自己手里，传统说法记为可主导';
  else tiYongRelation = '用克体，先养厚自身的底气，传统说法记为宜稳稳蓄力';

  // 行动建议按体用关系分流，避免七层解读末层千篇一律；均为文化口径，不作结果断言
  const TIYONG_ADVICE = {
    体用比和: '1. 顺势同行，把分工与节奏说清，同心时自有一份省力；2. 互卦可作过程参照，遇到模糊处核对一下会更踏实；3. 卦象说的是节奏不是结局，主动权在你手里，具体事务以现实信息与专业意见为准。',
    用生体: '1. 大方接住外来的善意与助力，把来龙去脉记清楚；2. 互卦提示配合中的暖心细节，变卦可作后续参照；3. 卦象说的是节奏不是结局，主动权在你手里，具体事务以现实信息与专业意见为准。',
    体生用: '1. 你的付出正在铺路，量力而行、也记得温柔照顾自己；2. 互卦提示中途可多留一份从容，慢慢来更稳；3. 卦象说的是节奏不是结局，主动权在你手里，具体事务以现实信息与专业意见为准。',
    体克用: '1. 节奏握在你手里，主动推进时也给别人留份舒服的余地；2. 互卦可作沟通的参照，变卦提示后续顺势微调；3. 卦象说的是节奏不是结局，主动权在你手里，具体事务以现实信息与专业意见为准。',
    用克体: '1. 先把自身的底气养厚、根基打牢，好事值得慢慢酝酿；2. 互卦提示过程里可预留的从容，留白也是给好运留位置；3. 卦象说的是节奏不是结局，主动权在你手里，具体事务以现实信息与专业意见为准。',
  };
  const advice = Object.entries(TIYONG_ADVICE).find(([k]) => tiYongRelation.startsWith(k))?.[1]
    || TIYONG_ADVICE.体用比和;

  const interpretation = [
    `梅花易数以「${ben.name}」（${ben.fullName}）为本卦，${detail}`,
    `互卦为「${hu.name}」，变卦为「${bian.name}」，动爻在第 ${movingIdx + 1} 爻。`,
    `体用关系：${tiTrig}（${tiWx}）为体、${yongTrig}（${yongWx}）为用，${tiYongRelation}。`,
    `卦象显示，本卦卦辞「${ben.ci}」，白话可作「${ben.baihua}」；变卦「${bian.name}」卦辞「${bian.ci}」。以上均为传统文化内容整理，供学习参考。`,
  ].join('');

  return attachCompliance({
    method, detail,
    ben: { ...ben, lines }, hu, bian,
    movingPos: movingIdx + 1,
    ti: { trigram: tiTrig, wuxing: tiWx },
    yong: { trigram: yongTrig, wuxing: yongWx },
    tiYongRelation,
    interpretation: sanitizeText(interpretation).text,
    layers: [
      { key: 'L1', title: '卦象总览', content: sanitizeText(`梅花易数本卦「${ben.name}」，互卦「${hu.name}」，变卦「${bian.name}」，动爻第 ${movingIdx + 1} 爻。${detail}`).text },
      { key: 'L2', title: '卦辞主旨', content: sanitizeText(`卦辞「${ben.ci}」，白话：${ben.baihua}；主旨关键词：${ben.keywords.join('、')}。${ben.tuan}`).text },
      { key: 'L3', title: '动爻关键', content: sanitizeText(`第 ${movingIdx + 1} 爻动，变卦为「${bian.name}」（${bian.fullName}），卦辞「${bian.ci}」。体用取${tiTrig}为体、${yongTrig}为用。`).text },
      { key: 'L4', title: '体用与五行生克', content: sanitizeText(`体（${tiTrig}·${tiWx}）与用（${yongTrig}·${yongWx}）：${tiYongRelation}。互卦「${hu.name}」可作过程参照，属传统取象。`).text },
      { key: 'L5', title: '分事项参考', content: sanitizeText(`按传统说法，梅花以体用定主客、以互卦看过程，${ben.questions.general}`).text },
      { key: 'L6', title: '古籍引文', content: sanitizeText(`《周易·${ben.name}》：「${ben.ci}」；《周易·${ben.name}·象传》：「${ben.xiang}」；梅花体用之说见《梅花易数》体用总诀。`).text },
      { key: 'L7', title: '行动建议', content: sanitizeText(advice).text },
    ],
  });
}
