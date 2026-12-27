// 六爻起卦与装卦（纯函数，确定性；无随机源，随机由调用方传入铜钱结果）
import { getHexagramByLines, HEXAGRAM_BY_ORDER } from '../data/hexagrams.js';
import { TRIGRAM_NAZHI, TRIGRAM_NAGAN, liuqinOf, liushenOf, xunkongOf, wangshuaiOf, SHI_YING_BY_ORDER, YONGSHEN } from '../data/nagjia.js';
import { BRANCH_WUXING, BRANCHES, TRIGRAMS } from '../data/ganzhi.js';
import { fourPillarsOf, dateFromJulianDay } from './utils.js';

// 4 种铜钱组合：字=阳面、背=阴面
export function coinsToYao(coins) {
  const arr = Array.isArray(coins) ? coins : String(coins || '').split(',');
  if (arr.length !== 3) return null;
  const backs = arr.filter(c => ['背', '阴', '0', 0, false].includes(c)).length;
  if (arr.some(c => !['字', '背', '阴', '阳', '1', '0', 1, 0, false, true].includes(c))) return null;
  if (backs === 1) return { yao: 1, moving: false, symbol: '—', name: '少阳', changed: 1, backs, words: 2 };
  if (backs === 2) return { yao: 0, moving: false, symbol: '--', name: '少阴', changed: 0, backs, words: 1 };
  if (backs === 3) return { yao: 1, moving: true, symbol: '○', name: '老阳', changed: 0, backs, words: 0 };
  return { yao: 0, moving: true, symbol: '×', name: '老阴', changed: 1, backs, words: 3 };
}

function trigramIndexByNum(n) {
  // 先天八卦序：乾1 兑2 离3 震4 巽5 坎6 艮7 坤8
  const order = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
  return order[((n - 1) % 8 + 8) % 8];
}

/** 时间起卦（邵雍年月日时法）：返回 6 爻（自下而上）与动爻位 */
export function timeToLines(dateInput) {
  const { year, month, day, hour } = normalizeDate(dateInput);
  const yearBranch = BRANCHES[((year - 4) % 12 + 12) % 12];
  const y = BRANCHES.indexOf(yearBranch); // 子=0
  const shichen = Math.floor(((hour + 1) % 24) / 2);
  const upper = trigramIndexByNum(y + month + day);
  const lower = trigramIndexByNum(y + month + day + shichen);
  const movingPos = ((y + month + day + shichen) % 6) || 6;
  const lines = [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines];
  return { lines, moving: Array.from({ length: 6 }, (_, i) => i + 1 === movingPos) };
}

/** 数字起卦：1-3 个数字取上/下卦与动爻，缺省数由已给数字派生 */
export function numbersToLines(numbers) {
  const ns = (Array.isArray(numbers) ? numbers : String(numbers || '').split(/[\s,，]+/))
    .map(Number).filter(n => Number.isFinite(n) && n > 0);
  if (!ns.length) return null;
  const a = ns[0];
  const b = ns[1] ?? a * 3 + 1;
  const c = ns[2] ?? a + b;
  const upper = trigramIndexByNum(a);
  const lower = trigramIndexByNum(b);
  const movingPos = (c % 6) || 6;
  const lines = [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines];
  return { lines, moving: Array.from({ length: 6 }, (_, i) => i + 1 === movingPos) };
}

/** 装卦：本卦、变卦、纳甲、六亲、六神、世应、旬空、旺衰 */
export function zhuangGua({ lines, moving, dayStem, dayBranch, monthBranch, question = '' }) {
  const ben = getHexagramByLines(lines);
  if (!ben) return null;
  const mov = Array.isArray(moving) ? moving.map(Boolean) : Array(6).fill(false);
  const changedLines = lines.map((l, i) => (mov[i] ? (l ? 0 : 1) : l));
  const bian = getHexagramByLines(changedLines);
  const sy = SHI_YING_BY_ORDER[ben.order] || { palace: ben.palace, shi: 6, ying: 3 };
  const palaceWx = ben.palace; // 卦宫五行：乾兑金、坤艮土、震巽木、坎水、离火
  const palaceElement = { 乾: '金', 兑: '金', 坤: '土', 艮: '土', 震: '木', 巽: '木', 坎: '水', 离: '火' }[sy.palace] || palaceWx;
  const liushen = liushenOf(dayStem);
  const kong = xunkongOf(dayStem, dayBranch);
  const lowerNazhi = TRIGRAM_NAZHI[ben.lower];
  const upperNazhi = TRIGRAM_NAZHI[ben.upper];
  const lowerNagan = TRIGRAM_NAGAN[ben.lower][0];
  const upperNagan = TRIGRAM_NAGAN[ben.upper][1];

  const yaoList = lines.map((yang, i) => {
    const pos = i + 1;
    const branch = i < 3 ? lowerNazhi[i] : upperNazhi[i - 3];
    const stem = i < 3 ? lowerNagan : upperNagan;
    const wx = BRANCH_WUXING[branch];
    return {
      pos, // 1=初爻 .. 6=上爻
      yang: yang ? 1 : 0,
      symbol: mov[i] ? (yang ? '○' : '×') : (yang ? '—' : '--'),
      moving: mov[i],
      stem, branch, wuxing: wx,
      liuqin: liuqinOf(palaceElement, wx),
      liushen: liushen[i],
      shiying: pos === sy.shi ? '世' : pos === sy.ying ? '应' : '',
      kongwang: kong.includes(branch),
      wangshuai: wangshuaiOf(wx, monthBranch, dayBranch),
    };
  });

  // 变卦装卦（六亲、世应依变卦宫）
  const bianSy = SHI_YING_BY_ORDER[bian.order] || { palace: bian.palace, shi: 6, ying: 3 };
  const bianPalaceElement = { 乾: '金', 兑: '金', 坤: '土', 艮: '土', 震: '木', 巽: '木', 坎: '水', 离: '火' }[bianSy.palace] || bian.palace;
  const bianLowerNazhi = TRIGRAM_NAZHI[bian.lower];
  const bianUpperNazhi = TRIGRAM_NAZHI[bian.upper];
  const bianYaos = changedLines.map((yang, i) => {
    const pos = i + 1;
    const branch = i < 3 ? bianLowerNazhi[i] : bianUpperNazhi[i - 3];
    const wx = BRANCH_WUXING[branch];
    return {
      pos, yang: yang ? 1 : 0,
      symbol: yang ? '—' : '--',
      liuqin: liuqinOf(bianPalaceElement, wx),
      shiying: pos === bianSy.shi ? '世' : pos === bianSy.ying ? '应' : '',
      branch, wuxing: wx,
    };
  });

  // 六冲/六合属性
  const inner = ben.lower, outer = ben.upper;
  const chongPair = { 乾: '坤', 坤: '乾', 震: '巽', 巽: '震', 坎: '离', 离: '坎', 艮: '兑', 兑: '艮' };
  const relation = chongPair[inner] === outer ? '六冲' : (['乾', '坤', '震', '巽', '坎', '离', '艮', '兑'].includes(inner) && (inner === outer || (inner === '坎' && outer === '离') || (inner === '离' && outer === '坎')) ? '八纯/对冲' : '非六冲');

  // 依所问之事取用神
  const questionType = detectQuestionType(question);
  const yongshen = YONGSHEN[questionType];

  return {
    ben: { ...ben, yaos: yaoList },
    bian: { ...bian, yaos: bianYaos },
    movingPositions: yaoList.filter(y => y.moving).map(y => y.pos),
    isStatic: mov.every(m => !m),
    palace: sy.palace,
    palaceElement,
    relation,
    shi: sy.shi,
    ying: sy.ying,
    xunkong: kong,
    monthBranch,
    dayStem,
    dayBranch,
    wangshuaiRef: `月建${monthBranch}，日辰${dayStem}${dayBranch}，旬空${kong.join('') || '无'}`,
    questionType,
    yongshen,
  };
}

export function detectQuestionType(question) {
  const q = String(question || '');
  if (/财|钱|投资|生意|买卖|开销|收入|借/.test(q)) return 'wealth';
  if (/工作|事业|升职|求职|面试|职位|创业|单位/.test(q)) return 'career';
  if (/合同|文书|房|屋|产权|证照|学业|考试|签约/.test(q)) return 'document';
  if (/孩子|子女|生育|晚辈|小孩|孕育/.test(q)) return 'children';
  if (/竞争|合作|合伙|同事|对手|团队|朋友/.test(q)) return 'competition';
  return 'general';
}

/** 六爻主入口：四种起卦方式统一产出装卦结果 */
export function castLiuyao({ method = 'coins', question = '', coins, time, numbers, manualLines, now, dayStem, dayBranch, monthBranch }) {
  const dateObj = time ? normalizeDate(time) : normalizeDate(now || new Date().toISOString());
  let lines, moving;
  if (method === 'coins') {
    if (!Array.isArray(coins) || coins.length !== 6) {
      return { error: '铜钱摇卦需要 6 组结果（自初爻至上爻）', code: 'INVALID_COINS' };
    }
    const parsed = coins.map(c => coinsToYao(c));
    if (parsed.some(p => !p)) return { error: '铜钱结果格式有误，每组需 3 枚「字/背」', code: 'INVALID_COINS' };
    lines = parsed.map(p => p.yao);
    moving = parsed.map(p => p.moving);
  } else if (method === 'time') {
    ({ lines, moving } = timeToLines(dateObj));
  } else if (method === 'number') {
    const r = numbersToLines(numbers);
    if (!r) return { error: '请输入 1–3 个数字', code: 'INVALID_NUMBERS' };
    ({ lines, moving } = r);
  } else if (method === 'manual') {
    if (!Array.isArray(manualLines) || manualLines.length !== 6) {
      return { error: '手动排卦需 6 爻（自初爻至上爻）', code: 'INVALID_MANUAL' };
    }
    lines = manualLines.map(y => (typeof y === 'object' ? Number(y.yao) : Number(y)));
    moving = manualLines.map(y => (typeof y === 'object' ? Boolean(y.moving) : false));
    if (lines.some(l => l !== 0 && l !== 1)) return { error: '手动排卦每爻需为阳(1)或阴(0)', code: 'INVALID_MANUAL' };
  } else {
    return { error: '未知起卦方式', code: 'UNKNOWN_METHOD' };
  }

  // 装卦所用干支：优先取起卦时刻四柱，允许显式传入 dayStem/dayBranch/monthBranch 覆盖
  const fp = fourPillarsOf({ year: dateObj.year, month: dateObj.month, day: dateObj.day, hour: dateObj.hour, minute: dateObj.minute || 0 });
  const effectiveDayStem = dayStem || fp.day.stem;
  const effectiveDayBranch = dayBranch || fp.day.branch;
  const effectiveMonthBranch = monthBranch || fp.month.branch;

  const gua = zhuangGua({ lines, moving, dayStem: effectiveDayStem, dayBranch: effectiveDayBranch, monthBranch: effectiveMonthBranch, question });
  if (!gua) return { error: '卦象未能匹配六十四卦', code: 'HEXAGRAM_NOT_FOUND' };

  return {
    method,
    question: String(question || '').trim().slice(0, 60) || '默问',
    castTime: dateObj,
    lines,
    moving,
    ...gua,
  };
}

export function normalizeDate(input) {
  if (input instanceof Date) {
    return { year: input.getFullYear(), month: input.getMonth() + 1, day: input.getDate(), hour: input.getHours(), minute: input.getMinutes() };
  }
  if (typeof input === 'string') {
    const d = new Date(input);
    if (!Number.isNaN(d.getTime())) return normalizeDate(d);
  }
  if (input && typeof input === 'object') {
    return {
      year: Number(input.year) || 2026, month: Number(input.month) || 1, day: Number(input.day) || 1,
      hour: input.hour === undefined ? 12 : Number(input.hour), minute: Number(input.minute) || 0,
    };
  }
  return { year: 2026, month: 1, day: 1, hour: 12, minute: 0 };
}
