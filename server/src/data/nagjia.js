// 八宫纳甲、六亲、六神、世应、旬空、用神取法
import { BRANCH_WUXING, WUXING_SHENG, WUXING_KE, TRIGRAMS, STEMS, BRANCHES } from './ganzhi.js';

// 八卦纳支（自下而上三爻）：京房纳甲地支，六爻装卦核心
export const TRIGRAM_NAZHI = {
  乾: ['子', '寅', '辰'], 兑: ['巳', '卯', '丑'], 离: ['卯', '丑', '亥'], 震: ['子', '寅', '辰'],
  巽: ['丑', '亥', '酉'], 坎: ['寅', '辰', '午'], 艮: ['辰', '午', '申'], 坤: ['未', '巳', '卯'],
};
// 八卦纳干（内卦/外卦依宫而定，此处给通行本八纯卦干）
export const TRIGRAM_NAGAN = {
  乾: ['甲', '壬'], 兑: ['丁', '丁'], 离: ['己', '己'], 震: ['庚', '庚'],
  巽: ['辛', '辛'], 坎: ['戊', '戊'], 艮: ['丙', '丙'], 坤: ['乙', '癸'],
};

// 京房八宫卦序（每宫 8 卦）：本宫→一世→二世→三世→四世→五世→游魂→归魂
export const EIGHT_PALACES = {
  乾: [1, 44, 33, 12, 20, 23, 35, 14],
  坎: [29, 60, 3, 63, 49, 55, 36, 7],
  艮: [52, 22, 26, 41, 38, 10, 61, 53],
  震: [51, 16, 40, 32, 46, 48, 28, 17],
  巽: [57, 9, 37, 42, 25, 21, 27, 18],
  离: [30, 56, 50, 64, 4, 59, 6, 13],
  坤: [2, 24, 19, 11, 34, 43, 5, 8],
  兑: [58, 47, 45, 31, 39, 15, 62, 54],
};
// 每宫卦位世爻（1-6，自初爻起），应爻=世爻隔三位
const PALACE_SHI = [6, 1, 2, 3, 4, 5, 4, 3];

export const SHI_YING_BY_ORDER = {};
for (const [palace, orders] of Object.entries(EIGHT_PALACES)) {
  orders.forEach((order, idx) => {
    const shi = PALACE_SHI[idx];
    SHI_YING_BY_ORDER[order] = { palace, shi, ying: ((shi + 2) % 6) + 1, palaceIndex: idx };
  });
}

// 六亲：以卦宫五行为「我」，按生克定
export function liuqinOf(palaceWuxing, yaoWuxing) {
  if (yaoWuxing === palaceWuxing) return '兄弟';
  if (WUXING_SHENG[yaoWuxing] === palaceWuxing) return '父母'; // 生我
  if (WUXING_SHENG[palaceWuxing] === yaoWuxing) return '子孙'; // 我生
  if (WUXING_KE[yaoWuxing] === palaceWuxing) return '官鬼'; // 克我
  if (WUXING_KE[palaceWuxing] === yaoWuxing) return '妻财'; // 我克
  return '兄弟';
}

// 六神起法：按起卦日天干自初爻向上排
const LiushenOrder = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
const LIUSHEN_START = {
  甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5,
};
export function liushenOf(dayStem) {
  const start = LIUSHEN_START[dayStem] ?? 0;
  return Array.from({ length: 6 }, (_, i) => LiushenOrder[(start + i) % 6]);
}

// 旬空：按日干支所属旬（60甲子六旬）
const XUNKONG = {
  甲子: ['戌', '亥'], 甲戌: ['申', '酉'], 甲申: ['午', '未'],
  甲午: ['辰', '巳'], 甲辰: ['寅', '卯'], 甲寅: ['子', '丑'],
};
export function xunkongOf(dayStem, dayBranch) {
  const sIdx = STEMS.indexOf(dayStem);
  const bIdx = BRANCHES.indexOf(dayBranch);
  if (sIdx < 0 || bIdx < 0) return [];
  // 计算该干支在六十甲子中的序号（0=甲子）
  let offset = 0;
  while (offset < 60 && !(offset % 10 === sIdx && offset % 12 === bIdx)) offset++;
  const xunStart = Math.floor(offset / 10) * 10;
  const xunStem = STEMS[xunStart % 10];
  const xunBranch = BRANCHES[xunStart % 12];
  return XUNKONG[`${xunStem}${xunBranch}`] || [];
}

// 用神取法库（6 类常见问事，可扩）
export const YONGSHEN = {
  wealth: { label: '求财', yongshen: '妻财', note: '传统六爻以妻财为求财之象，看其旺衰、得地与生克。' },
  career: { label: '事业/工作', yongshen: '官鬼', note: '传统以官鬼为职位、事业之象，兼看父母（文书印绶）。' },
  document: { label: '文书/房产/合同', yongshen: '父母', note: '传统以父母为文书、契约、房产之象。' },
  children: { label: '子女/晚辈', yongshen: '子孙', note: '传统以子孙为子女、成果之象，亦为福神。' },
  competition: { label: '竞争/合作/同辈', yongshen: '兄弟', note: '传统以兄弟为同辈、竞争者之象，兼看合伙。' },
  general: { label: '综合/未指定', yongshen: '世爻', note: '未指定问事时，以世爻为自身立足点，参看用神与动爻。' },
};

// 五行旺衰参考（月建得令、日辰生扶）
export function wangshuaiOf(yaoWuxing, monthBranch, dayBranch) {
  const monthWx = BRANCH_WUXING[monthBranch];
  const dayWx = BRANCH_WUXING[dayBranch];
  const notes = [];
  if (monthWx === yaoWuxing) notes.push('得月建之气（得令）');
  else if (WUXING_SHENG[monthWx] === yaoWuxing) notes.push('得月建相生');
  else if (WUXING_KE[monthWx] === yaoWuxing) notes.push('受月建所克');
  else notes.push('月建不直接生扶');
  if (dayWx === yaoWuxing) notes.push('得日辰比扶');
  else if (WUXING_SHENG[dayWx] === yaoWuxing) notes.push('得日辰相生');
  else if (WUXING_KE[dayWx] === yaoWuxing) notes.push('受日辰所克');
  return notes.join('，');
}
