// 合规统一收口：禁用语过滤、档位表述、免责声明、敏感话题提示
// 按来源分流（2026-12-23 强制约定）：小程序保留审核边界，网页端放开。
// 通过 AsyncLocalStorage 传递请求来源，同一套引擎逻辑输出两套口径；
// 未进入请求的直调（如单元测试）默认按小程序口径，保证既有约束不变。
import { AsyncLocalStorage } from 'node:async_hooks';
import { BANWORDS, SENSITIVE_TOPICS } from '../data/banwords.js';

export const DISCLAIMER_LINE = '本工具为传统文化与民俗知识学习用途，无预测效力，请勿迷信';
export const INTERPRET_TAIL = '本解读为传统易学文化内容，说的是节奏而非结局，主动权始终在你手里，不构成人生决策依据。';
export const SCORE_NOTE = '传统学说参考分';
export const TIERS = ['偏弱', '偏中', '偏吉'];

/** 请求来源上下文：'web' | 'miniapp'；缺省视为 'miniapp'（审核口径） */
export const clientCtx = new AsyncLocalStorage();
export const isWebClient = () => clientCtx.getStore()?.client === 'web';

/** 分数归一为档位：小程序=偏吉/偏中/偏弱，网页端=上吉/大吉/中吉/凶（可直述吉凶） */
export function toTier(score) {
  const n = Number(score);
  if (isWebClient()) {
    if (!Number.isFinite(n)) return '中吉';
    if (n >= 85) return '上吉';
    if (n >= 70) return '大吉';
    if (n >= 45) return '中吉';
    return '凶';
  }
  if (!Number.isFinite(n)) return '偏中';
  if (n >= 70) return '偏吉';
  if (n >= 45) return '偏中';
  return '偏弱';
}

/** 带档位与参考分标注的分数结论 */
export function scoreConclusion(score, label = '综合') {
  return `${label}：${toTier(score)}（${SCORE_NOTE} ${Math.round(score)}）`;
}

/**
 * 文本过禁用语表。命中即替换，返回替换后的文本与命中记录。
 * 采用重复扫描直到无命中，避免替换串产生新命中。
 */
export function sanitizeText(text, extraBanwords = []) {
  // 网页端放开禁用语过滤，原样返回文本
  if (isWebClient()) return { text: String(text ?? ''), hits: [] };
  let out = String(text ?? '');
  const hits = [];
  const words = [...BANWORDS, ...extraBanwords].sort((a, b) => b.word.length - a.word.length);
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const { word, replacement } of words) {
      if (!word) continue;
      const idx = out.indexOf(word);
      if (idx !== -1) {
        hits.push({ word, replacement, at: idx });
        out = out.split(word).join(replacement);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return { text: out, hits };
}

/** 是否命中禁用语（抽检用） */
export function checkBanwords(text) {
  return sanitizeText(text).hits;
}

/** 敏感话题提示（医疗、投资、诉讼） */
export function sensitiveHints(question) {
  const q = String(question ?? '');
  return SENSITIVE_TOPICS.filter(t => t.words.some(w => q.includes(w))).map(t => t.hint);
}

/** 统一合规封装：所有对外文本均经此函数 */
export function compliantText(text, extraBanwords = []) {
  const { text: clean, hits } = sanitizeText(text, extraBanwords);
  return { text: clean, hits };
}

/** 把长文条目过禁用语表，返回 EssayBody 所需结构；网页端剔除审核专用的「理性阅读与边界」节并顺延编号 */
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
export function essayOf(ea) {
  if (!ea || !ea.lead || !Array.isArray(ea.sections)) return null;
  const web = isWebClient();
  const kept = ea.sections.filter(s => !(web && /理性阅读与边界/.test(String(s.h || ''))));
  const dropped = kept.length !== ea.sections.length;
  let n = 0;
  return {
    lead: sanitizeText(ea.lead).text,
    sections: kept.map(s => {
      const h = sanitizeText(s.h).text;
      const p = sanitizeText(s.p).text;
      if (!dropped || !/^[一二三四五六七八九十]+、/.test(h)) return { h, p };
      n += 1;
      return { h: h.replace(/^[一二三四五六七八九十]+、/, `${CN_NUM[n - 1] || n}、`), p };
    }),
  };
}

/** 结果对象统一附加免责声明与合规元数据；网页端不放免责与尾注 */
export function attachCompliance(result, extra = {}) {
  if (isWebClient()) {
    return { ...result, ...extra, scoreNote: result.scoreNote || SCORE_NOTE };
  }
  return {
    ...result,
    disclaimer: DISCLAIMER_LINE,
    interpretTail: INTERPRET_TAIL,
    ...extra,
    scoreNote: result.scoreNote || SCORE_NOTE,
  };
}
