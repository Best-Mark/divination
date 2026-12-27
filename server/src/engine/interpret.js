// 七层解读生成器：结构计算 + 内容库取文 + 模板组合，不自由发挥，缺数据降级
import { zhuangGua } from './liuyao.js';
import { getYao } from '../data/yao.js';
import { TEMPLATES, DEFAULT_TEMPLATE_VERSION } from '../data/templates.js';
import { YONGSHEN } from '../data/nagjia.js';
import { sanitizeText, INTERPRET_TAIL, DISCLAIMER_LINE, toTier, attachCompliance } from '../compliance/guard.js';

const LAYER_TITLES = [
  { key: 'L1', title: '卦象总览' },
  { key: 'L2', title: '卦辞主旨' },
  { key: 'L3', title: '动爻关键' },
  { key: 'L4', title: '结构与力量' },
  { key: 'L5', title: '分事项参考' },
  { key: 'L6', title: '古籍引文' },
  { key: 'L7', title: '行动建议' },
];

const ADVICE_POOL = [
  '把待办按轻重缓急列清楚，一件件做成，会越来越有底气',
  '关键节点以书面方式确认细节，真诚又清楚，彼此更安心',
  '给自己留一段静观的时间，答案常会在从容里慢慢浮现',
  '主动与相关方聊聊，多一份沟通就多一份默契与助力',
  '为重要安排留足缓冲，松弛有度，反而走得更稳更远',
  '结合自身条件盘算清楚，量力而行，每一步都踏实',
  '把长远心愿拆成这周就能动手的一小步，慢慢就走近了',
  '听听有经验者的善意提醒，善借力也是一份聪明',
  '保持规律作息、好好照顾自己，状态稳了一切更顺',
  '推进前把分工与边界说清，同心协力时自会省力',
];

function stablePick(arr, seed) {
  if (!arr || !arr.length) return '';
  return arr[Math.abs(seed) % arr.length];
}

function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

/** 依据装卦结果生成七层解读（纯函数） */
export function generateInterpretation(gua, { question = '', templateSet = DEFAULT_TEMPLATE_VERSION, forceTier } = {}) {
  const ben = gua.ben;
  const bian = gua.bian;
  const seed = ben.order * 7 + gua.movingPositions.reduce((a, b) => a + b, 0) + String(question || '').length;
  const pick = n => stablePick(TEMPLATES[n], seed + n.length);
  const questionType = gua.questionType || 'general';
  const yongshenInfo = YONGSHEN[questionType];

  // L1 卦象总览
  const movingText = gua.isStatic
    ? '六爻皆静，为静卦'
    : `动爻 ${gua.movingPositions.length} 处（第 ${gua.movingPositions.join('、')} 爻）`;
  const L1 = fill(pick('L1'), {
    name: ben.name, fullName: ben.fullName, palace: gua.palace,
    relation: gua.relation, shi: gua.shi, ying: gua.ying, movingText,
    lower: ben.lower, upper: ben.upper,
  }) + ` 卦画自下而上为 ${ben.lines.join('')}（1 为阳、0 为阴），变卦为「${bian.name}」。`;

  // L2 卦辞主旨
  const L2 = fill(pick('L2'), {
    ci: ben.ci, baihua: ben.baihua, keywords: ben.keywords.join('、'), tuan: ben.tuan,
  });

  // L3 动爻关键
  let L3;
  if (gua.isStatic) {
    L3 = `本卦为静卦，无动爻。传统易学认为，静卦以本卦卦辞与世应关系为主要参照，爻辞可备查：初爻「${getYao(ben.order, 1)?.text || '该爻辞暂未收录'}」、上爻「${getYao(ben.order, 6)?.text || '该爻辞暂未收录'}」。变卦不作推演，主旨仍以「${ben.name}」为准。`;
  } else {
    const details = gua.movingPositions.map(pos => {
      const y = getYao(ben.order, pos);
      const yaoName = `${['初', '二', '三', '四', '五', '上'][pos - 1]}爻`;
      if (!y) return `${yaoName}：该爻辞暂未收录`;
      return `${yaoName}（${gua.ben.yaos[pos - 1].symbol}）爻辞「${y.text}」，起卦者视角读作：${String(y.reader || y.baihua).replace(/[。.；;]+$/, '')}`;
    }).join('；');
    L3 = fill(pick('L3'), {
      movingSummary: `动爻共 ${gua.movingPositions.length} 处，位于第 ${gua.movingPositions.join('、')} 爻`,
      movingText, yaoDetails: details,
      changedName: bian.name,
      changeNote: `由「${ben.name}」变为「${bian.name}」，传统说法记为「${bian.baihua}」`,
    });
  }

  // L4 结构与力量
  const yongYao = gua.ben.yaos.find(y => y.liuqin === yongshenInfo.yongshen);
  const yongDesc = yongYao
    ? `用神「${yongshenInfo.yongshen}」见于第 ${yongYao.pos} 爻，地支${yongYao.branch}${yongYao.wuxing}，${yongYao.wangshuai}${yongYao.kongwang ? '，临旬空' : ''}`
    : `卦中未见明显「${yongshenInfo.yongshen}」爻，传统多以世爻与动爻参看`;
  const shiYao = gua.ben.yaos[gua.shi - 1];
  const yingYao = gua.ben.yaos[gua.ying - 1];
  const wangshuaiSummary = `${gua.wangshuaiRef}；各爻以月建、日辰生克与旬空为参照，${shiYao.liuqin}持世、${yingYao.liuqin}应之`;
  const L4 = fill(pick('L4'), {
    wangshuaiSummary, yongshen: yongshenInfo.yongshen, yongshenNote: yongDesc + '。' + yongshenInfo.note,
    shiYingNote: `世爻在第 ${gua.shi} 爻（${shiYao.liuqin}${shiYao.branch}${shiYao.wuxing}），应爻在第 ${gua.ying} 爻（${yingYao.liuqin}${yingYao.branch}${yingYao.wuxing}），二者以生克冲合参看`,
  });

  // L5 分事项参考（按所问之事取用神，只写传统断法怎么说）
  const questionLabel = yongshenInfo.label;
  const questionRef = ben.questions[questionType] || ben.questions.general;
  const L5 = fill(pick('L5'), { questionLabel, yongshen: yongshenInfo.yongshen, questionRef });

  // L6 古籍引文（2–3 条原文出处）
  const quotes = [
    `《周易·${ben.name}》卦辞：「${ben.ci}」`,
    `《周易·${ben.name}·彖传》：「${ben.tuan}」`,
    `《周易·${ben.name}·象传》：「${ben.xiang}」`,
  ];
  if (gua.movingPositions.length) {
    const first = gua.movingPositions[0];
    const y = getYao(ben.order, first);
    if (y) quotes.push(`《周易·${ben.name}·${['初', '二', '三', '四', '五', '上'][first - 1]}爻》：「${y.text}」`);
  }
  const L6 = fill(pick('L6'), { quotes: quotes.slice(0, 3).join('；') });

  // L7 行动建议（最多 3 条可执行行为）：卦象专属建议与通用行为参考搭配，避免不同卦只换同一套话术
  const firstKw = ben.keywords?.[0] || ben.name;
  const moveFocus = gua.movingPositions.length
    ? `第${gua.movingPositions[0]}爻发动，可就「${getYao(ben.order, gua.movingPositions[0])?.baihua || ben.baihua}」所指的节奏再确认一次细节`
    : '六爻皆静，宜先按本卦卦辞与世应关系定下当下主线';
  const specificAdvice = [
    `对照「${ben.name}」所重「${ben.keywords.join('、')}」，先把「${firstKw}」落到一件本周可完成的小事上`,
    `由「${ben.name}」向「${bian.name}」过渡时，留意「${bian.keywords?.[0] || bian.name}」的提醒，为下一步留出调整余地`,
    moveFocus,
  ];
  const advice = [
    specificAdvice[seed % specificAdvice.length],
    ADVICE_POOL[(seed + 3) % ADVICE_POOL.length],
    specificAdvice[(seed + 1) % specificAdvice.length],
  ];
  const L7 = fill(pick('L7'), { advice: advice.map((a, i) => `${i + 1}. ${a}`).join('；') });

  const layers = [L1, L2, L3, L4, L5, L6, L7].map((content, i) => ({
    key: LAYER_TITLES[i].key,
    title: LAYER_TITLES[i].title,
    content: sanitizeText(content).text,
  }));

  // 字数控制：统计汉字数，按补充段逐段增减，稳定落在 800–1200 字区间
  const hanCount = s => (String(s).match(/[\u4e00-\u9fa5]/g) || []).length;
  const countTotal = () => layers.reduce((n, l) => n + hanCount(l.content), 0) + hanCount(INTERPRET_TAIL);
  const supplement = `传统说法参考补充：本卦「${ben.name}」属${gua.palace}宫（五行${gua.palaceElement}），卦性${gua.relation}，上${ben.upper}下${ben.lower}，主旨以${ben.keywords.join('、')}为要；世爻居第${gua.shi}爻、应爻居第${gua.ying}爻，${shiYao.liuqin}持世，${yingYao.liuqin}应之，${gua.isStatic ? '六爻安静，以本卦卦辞与世应为主要参照' : `第${gua.movingPositions.join('、')}爻发动，由「${ben.name}」变为「${bian.name}」`}。月建${gua.monthBranch}、日辰${gua.dayStem}${gua.dayBranch}、旬空${gua.xunkong.join('') || '无'}为旺衰参照，所问「${yongshenInfo.label}」取「${yongshenInfo.yongshen}」为用神。与变卦「${bian.name}」对照，可理解为由「${ben.baihua}」转向「${bian.baihua}」的结构性变化；以上均为传统文化内容的整理与对照，供学习查阅，不作具体结果判断。`;
  const FILLERS = [
    `从六亲结构看，本卦以${shiYao.liuqin}持世、${yingYao.liuqin}为应，${yongshenInfo.yongshen}为「${yongshenInfo.label}」之取象；传统说法重视用神与世应的生克冲合，并参看月建日辰的旺衰，作为条理化的阅读线索。`,
    `就卦象层次而言，「${ben.name}」的重心在${ben.keywords.join('、')}，而「${bian.name}」则侧重${bian.keywords.join('、')}；前后两卦并读，可帮助理解传统注疏中由本及变的叙述方式，供文化学习参考。`,
    `另需说明，传统易学对同一卦在不同流派中存在取象与断法差异；本工具采用通行本卦序与京房八宫纳甲口径，标注流派与版本，便于与人工排盘核对，也欢迎结合公开典籍进一步研读。`,
  ];
  const baseL4 = layers[3].content;
  const extra = [supplement, ...FILLERS];
  const appended = [];
  layers[3].content = baseL4;
  for (const seg of extra) {
    if (countTotal() >= 860) break;
    layers[3].content += ` ${seg}`;
    appended.push(seg);
  }
  // 若叠加后超过上限，从末尾回退
  while (countTotal() > 1180 && appended.length > 0) {
    const seg = appended.pop();
    layers[3].content = layers[3].content.slice(0, layers[3].content.length - seg.length - 1);
  }
  let total = countTotal();

  const allText = layers.map(l => l.content).join('\n') + INTERPRET_TAIL;
  const hits = sanitizeText(allText).hits;

  return attachCompliance({
    layers,
    wordCount: total,
    version: `${DEFAULT_TEMPLATE_VERSION}-${ben.order}-${gua.movingPositions.join('') || 'static'}`,
    tier: forceTier || toTier(ben.tendency === '偏吉' ? 78 : ben.tendency === '偏弱' ? 42 : 60),
    disclaimer: DISCLAIMER_LINE,
    tail: INTERPRET_TAIL,
    banwordHits: hits.length,
  });
}

/** 面向接口的七层解读入口：可由卦象参数或 cast 结果生成 */
export function interpretLiuyao({ cast, lines, moving, question, dayStem, dayBranch, monthBranch }) {
  // 允许直接传 lines/moving 构造
  if (!cast && Array.isArray(lines)) {
    cast = zhuangGua({ lines, moving: moving || Array(6).fill(false), dayStem, dayBranch, monthBranch, question });
  }
  if (!cast) return null;
  return generateInterpretation(cast, { question });
}
