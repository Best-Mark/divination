// 年度专属幸运签引擎：确定性取签、换一支不重复、年度关键词与开运小事清单
// 纯函数、合规收口（网页端放开、小程序保留审核边界），不作预测与决策断言
import { ANNUAL_LOTS, ANNUAL_LOT_GRADES } from '../data/annualLot.js';
import { LOT_ESSAY } from '../data/funEssay.js';
import { attachCompliance, sanitizeText, toTier, scoreConclusion, essayOf } from '../compliance/guard.js';

const clean = s => sanitizeText(s).text;
const hashStr = s => {
  let h = 2166136261;
  for (const ch of String(s ?? '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const GRADE_SCORE = { 上上: 92, 上吉: 82, 中吉: 68, 中平: 58, 中下: 46 };

export function annualLotYear(year) {
  const y = Number(year);
  return Number.isInteger(y) && y >= 2020 && y <= 2100 ? y : new Date().getFullYear() + 1;
}

export function annualCatalog({ year } = {}) {
  const y = annualLotYear(year);
  return { year: y, total: ANNUAL_LOTS.length, grades: ANNUAL_LOT_GRADES };
}

/** 抽一支年度签；excludeNo 为上一支签号，用于「换一支签」避免连抽重复 */
export function annualDraw({ year, question = '', seed, excludeNo } = {}) {
  const y = annualLotYear(year);
  const s = (seed !== undefined && seed !== null && seed !== '')
    ? Number(seed)
    : hashStr(`annual|${y}|${question}|${Date.now()}`);
  const base = Number.isFinite(s) ? Math.abs(Math.floor(s)) : 1;
  let idx = base % ANNUAL_LOTS.length;
  const prev = Number(excludeNo);
  if (Number.isInteger(prev) && ANNUAL_LOTS[idx].no === prev) {
    idx = (idx + 1 + (Math.floor(base / ANNUAL_LOTS.length) % (ANNUAL_LOTS.length - 1))) % ANNUAL_LOTS.length;
  }
  const lot = ANNUAL_LOTS[idx];
  const fill = t => clean(String(t).replace(/\{year\}/g, String(y)));
  const score = GRADE_SCORE[lot.grade] ?? 68;
  return attachCompliance({
    year: y,
    no: lot.no, name: lot.name, grade: lot.grade, gradeLabel: `${lot.grade}签`,
    line: fill(lot.line), keyword: lot.keyword,
    poem: lot.poem.map(fill), tags: lot.tags.map(fill),
    luckyColor: { name: lot.luckyColor.name, hex: lot.luckyColor.hex },
    luckyNumber: lot.luckyNumber, luckyTime: lot.luckyTime,
    note: fill(lot.note), tasks: lot.tasks.map(fill),
    score, tier: toTier(score), scoreNote: scoreConclusion(score, '传统签等参考分'),
    essay: essayOf(LOT_ESSAY[lot.grade]),
    redline: '年度签为传统民俗签诗与新岁祝福说法整理，仅供文化阅读与自我激励，不作预测或决策依据。',
  });
}
