// 热门合参引擎：生肖配对（六合/三合/冲害刑）与生辰八字合婚（四柱合参）
// 纯函数、确定性；以传统历法关系作文化对照，不作关系成败断言
import { SHENGXIAO, LIUHE, SANHE, XIANGCHONG, XIANGHAI, XIANGXING } from '../data/zodiac.js';
import { BRANCH_WUXING, STEM_WUXING, WUXING_SHENG, WUXING_KE } from '../data/ganzhi.js';
import { MATCH_SCENES, SHENGXIAO_RELATION_ESSAY, BAZI_MATCH_ESSAY } from '../data/compat.js';
import { shishenOf } from './utils.js';
import { paipanBazi } from './bazi.js';
import { methodPlainOf } from './methodPlain.js';
import { attachCompliance, sanitizeText, toTier, scoreConclusion, essayOf } from '../compliance/guard.js';

const clean = s => sanitizeText(s).text;

function resolveShengxiao(input) {
  if (input === undefined || input === null || input === '') return null;
  const s = String(input).trim();
  const byName = SHENGXIAO.find(x => x.name === s || x.branch === s || `${x.name}年` === s);
  if (byName) return byName;
  const y = Number(s);
  if (Number.isInteger(y) && y >= 1900 && y <= 2100) {
    return SHENGXIAO.find(x => ((y - x.yearMod) % 12 + 12) % 12 === 0) || null;
  }
  return null;
}

function relationBetween(a, b) {
  if (a === b) return '同属';
  if (LIUHE[a] === b) return '六合';
  if (SANHE[a]?.includes(b)) return '三合';
  if (XIANGCHONG[a] === b) return '相冲';
  if (XIANGHAI[a] === b) return '相害';
  if (XIANGXING[a] === b) return '相刑';
  return '平';
}

function wuxingRelation(x, y) {
  if (x === y) return '比和';
  if (WUXING_SHENG[x] === y) return '相生';
  if (WUXING_SHENG[y] === x) return '得生';
  if (WUXING_KE[x] === y) return '相制';
  if (WUXING_KE[y] === x) return '受制';
  return '平';
}

const SX_REL_SCORE = { 六合: 14, 三合: 10, 同属: 5, 平: 2, 相冲: -8, 相害: -6, 相刑: -5 };
const SX_REL_LABEL = {
  六合: '六合 · 相合', 三合: '三合 · 相助', 同属: '同属 · 同频', 平: '平 · 各安其序',
  相冲: '相冲 · 宜磨合', 相害: '相害 · 宜留白', 相刑: '相刑 · 宜守度',
};
const WX_SCORE = { 相生: 6, 得生: 6, 比和: 4, 平: 1, 相制: -2, 受制: -3 };

/** 生肖配对：支持传属相名/地支或出生年份 */
export function matchShengxiao({ a, b, zodiacA, zodiacB, birthYearA, birthYearB, relation = 'love' } = {}) {
  const sa = resolveShengxiao(a ?? zodiacA ?? birthYearA);
  const sb = resolveShengxiao(b ?? zodiacB ?? birthYearB);
  if (!sa || !sb) return { error: '请选择双方属相，或输入 1900–2100 年间的出生年份', code: 'INVALID_ZODIAC' };
  const scene = MATCH_SCENES[relation] || MATCH_SCENES.love;
  const rel = relationBetween(sa.branch, sb.branch);
  const wxA = BRANCH_WUXING[sa.branch], wxB = BRANCH_WUXING[sb.branch];
  const wxRel = wuxingRelation(wxA, wxB);
  const score = Math.max(48, Math.min(94, 68 + (SX_REL_SCORE[rel] ?? 0) + (WX_SCORE[wxRel] ?? 0)
    + (scene.label === '合作' ? 2 : 0)));
  const tier = toTier(score);
  const matchLabel = SX_REL_LABEL[rel];
  const fit = `属${sa.name}（${sa.branch}·${wxA}）与属${sb.name}（${sb.branch}·${wxB}）为「${rel}」，地支五行呈「${wxRel}」；在「${scene.fit}」上，${rel === '六合' || rel === '三合' ? '传统上多读作容易接得上彼此的节奏' : rel === '相冲' || rel === '相害' || rel === '相刑' ? '传统上多提醒把差异先讲明白、给彼此留余地' : '传统上多作平顺参看，靠具体相处慢慢养出默契'}。`;
  const advice = `${scene.advice} 属${sa.name}可多留意${sb.name}在「${scene.friction}」上的习惯，属${sb.name}也可为${sa.name}留出相应的步调。`;
  const points = [
    { key: 'branch', title: '地支合参', tag: matchLabel, text: clean(`传统以地支六合、三合、冲、害、刑与平顺归类：${sa.branch}${sb.branch}记作「${rel}」，是旧时合参的第一层参照。`) },
    { key: 'wuxing', title: '五行相参', tag: `${wxA} · ${wxB} · ${wxRel}`, text: clean(`两支本气分别为${wxA}与${wxB}，呈「${wxRel}」之象；五行生克只作性情与节奏的对照，不作「缺什么补什么」结论。`) },
    { key: 'scene', title: `${scene.label}落点`, tag: scene.fit, text: clean(advice) },
  ];
  return attachCompliance({
    a: { name: sa.name, branch: sa.branch, wuxing: wxA },
    b: { name: sb.name, branch: sb.branch, wuxing: wxB },
    relation: rel, relationLabel: matchLabel, scene: relation, sceneLabel: scene.label,
    score, tier, scoreNote: scoreConclusion(score, '传统生肖合参参考分'),
    wuxingRelation: wxRel, fit: clean(fit), advice: clean(advice), points,
    essay: essayOf(SHENGXIAO_RELATION_ESSAY[rel]),
    redline: '生肖按农历年份与地支归类，只作年俗文化对照，不作关系成败断言。',
  });
}

function nayinElement(nayin) {
  const tail = String(nayin || '').slice(-1);
  return ['木', '火', '土', '金', '水'].includes(tail) ? tail : '';
}

const DAY_ZHI_SCORE = { 六合: 12, 三合: 8, 平: 1, 相刑: -4, 相害: -5, 相冲: -8 };
const DAY_ZHI_LABEL = { 六合: '六合', 三合: '三合', 平: '平', 相冲: '相冲', 相害: '相害', 相刑: '相刑' };

/** 八字合婚：双方四柱合参，复用 paipanBazi 的节气定柱与真太阳时口径 */
export function matchBazi({ a = {}, b = {}, personA, personB, relation = 'love' } = {}) {
  const pa = paipanBazi(personA || a);
  if (pa.error) return pa;
  const pb = paipanBazi(personB || b);
  if (pb.error) return pb;
  const scene = MATCH_SCENES[relation] || MATCH_SCENES.love;
  const dayA = pa.pillars.find(p => p.key === 'day');
  const dayB = pb.pillars.find(p => p.key === 'day');
  const yearA = pa.pillars.find(p => p.key === 'year');
  const yearB = pb.pillars.find(p => p.key === 'year');

  const rel = relationBetween(dayA.branch, dayB.branch);
  const masterRel = wuxingRelation(pa.dayMaster.wuxing, pb.dayMaster.wuxing);
  const shishen = shishenOf(dayA.gan, dayB.gan);
  const nayinA = nayinElement(yearA.nayin), nayinB = nayinElement(yearB.nayin);
  const nayinRel = nayinA && nayinB ? wuxingRelation(nayinA, nayinB) : '平';

  // 双方四柱地支交叉合冲统计
  let crossHe = 0, crossChong = 0;
  for (const x of pa.pillars) for (const y of pb.pillars) {
    if (LIUHE[x.branch] === y.branch) crossHe += 1;
    if (XIANGCHONG[x.branch] === y.branch) crossChong += 1;
  }
  const strongA = pa.wuxing.strongest, strongB = pb.wuxing.strongest;
  const complement = strongA !== strongB ? '双方五行偏重不同，生活分工与视角易形成互补' : '双方五行偏重相近，节奏与兴趣容易同频';

  const score = Math.max(48, Math.min(94, 60 + (DAY_ZHI_SCORE[rel] ?? 0)
    + ({ 相生: 8, 得生: 7, 比和: 5, 平: 2, 相制: -2, 受制: -3 }[masterRel] ?? 0)
    + ({ 相生: 4, 得生: 4, 比和: 2, 平: 1, 相制: -2, 受制: -2 }[nayinRel] ?? 0)
    + (strongA !== strongB ? 3 : 1)
    + Math.min(6, crossHe * 2) - Math.min(6, crossChong * 2)
    + (scene.label === '合作' ? 2 : 0)));
  const tier = toTier(score);
  const matchLabel = score >= 85 ? '和合有度 · 相合相扶' : score >= 70 ? '和合可期 · 共营有度' : '各有节奏 · 贵在磨合';
  const essayKey = score >= 85 ? 'high' : score >= 70 ? 'mid' : 'cautious';

  const aspects = [
    {
      key: 'dayBranch', title: '日支合参', tag: DAY_ZHI_LABEL[rel],
      basis: '以双方日支查六合、三合、冲、害、刑与平',
      finding: `${dayA.gan}${dayA.zhi} 与 ${dayB.gan}${dayB.zhi}：日支${dayA.branch}${dayB.branch}为「${rel}」`,
      reading: rel === '六合' || rel === '三合'
        ? '传统合参里记作相处气氛容易相投，商量事情时比较接得上。'
        : rel === '平'
          ? '旧时多作平顺参看，不靠天生热烈，靠具体相处慢慢养出默契。'
          : '传统上多提醒节奏与立场或有错开，提前把话说清、留足缓冲更从容。',
    },
    {
      key: 'dayMaster', title: '日主五行', tag: `${pa.dayMaster.wuxing} · ${pb.dayMaster.wuxing} · ${masterRel}`,
      basis: '以双方日主天干五行的生扶、比和与制约关系对照',
      finding: `甲方日主${dayA.gan}（${pa.dayMaster.wuxing}），乙方日主${dayB.gan}（${pb.dayMaster.wuxing}），呈「${masterRel}」；乙方天干对甲方日主为「${shishen}」`,
      reading: masterRel === '相生' || masterRel === '得生'
        ? '五行相生，传统上读作容易给到对方支持，也便于在忙碌时互相托一把。'
        : masterRel === '比和'
          ? '五行同类，步调与性情底色接近，容易懂得彼此，也记得留点独立空间。'
          : '五行着力处不同，恰恰可以各展所长；把分工说清，差异便成互补。',
    },
    {
      key: 'nayin', title: '年柱纳音', tag: `${yearA.nayin} · ${yearB.nayin} · ${nayinRel}`,
      basis: '以双方年柱六十甲子纳音五行为民俗旁证',
      finding: `${yearA.gan}${yearA.zhi}（${yearA.nayin}）与 ${yearB.gan}${yearB.zhi}（${yearB.nayin}），纳音五行为「${nayinRel}」`,
      reading: '纳音为旧时合参的辅助一层，只作传统说法对照，不单独用来论断关系。',
    },
    {
      key: 'wuxing', title: '五行分布', tag: `${strongA} · ${strongB}`,
      basis: '比对双方四柱五行的相对偏重，不作「缺什么补什么」结论',
      finding: `甲方偏重${strongA}、偏轻${pa.wuxing.weakest}；乙方偏重${strongB}、偏轻${pb.wuxing.weakest}`,
      reading: `${complement}；把各自擅长的部分用在日常相处里，比对照条目更实在。`,
    },
    {
      key: 'cross', title: '四柱合冲', tag: `合 ${crossHe} · 冲 ${crossChong}`,
      basis: '统计双方四柱地支之间的六合与六冲次数',
      finding: `两盘四柱交叉见六合 ${crossHe} 处、六冲 ${crossChong} 处`,
      reading: '合处多见默契，冲处多见需要提前商量的变动；合参并重，不取单条定论。',
    },
  ];
  const summary = `甲方${pa.pillars.map(p => p.gan + p.zhi).join(' ')}，乙方${pb.pillars.map(p => p.gan + p.zhi).join(' ')}；日支${rel}、日主${masterRel}、纳音${nayinRel}，四柱合 ${crossHe} 冲 ${crossChong}。${scene.advice}`;

  return attachCompliance({
    a: { pillars: pa.pillars, dayMaster: pa.dayMaster, wuxing: pa.wuxing, shichen: pa.shichen, solar: pa.solar, uncertainties: pa.uncertainties },
    b: { pillars: pb.pillars, dayMaster: pb.dayMaster, wuxing: pb.wuxing, shichen: pb.shichen, solar: pb.solar, uncertainties: pb.uncertainties },
    scene: relation, sceneLabel: scene.label,
    relation: rel, relationLabel: matchLabel,
    score, tier, scoreNote: scoreConclusion(score, '传统四柱合参参考分'),
    dayBranchRelation: rel, dayMasterRelation: masterRel, shishen, nayinRelation: nayinRel,
    crossHe, crossChong, aspects: aspects.map(x => ({ ...x, finding: clean(x.finding), reading: clean(x.reading) })),
    summary: clean(summary), advice: clean(scene.advice),
    essay: essayOf(BAZI_MATCH_ESSAY[essayKey]),
    methodPlain: methodPlainOf('bazi', [
      { label: '甲方四柱', value: pa.pillars.map(p => p.gan + p.zhi).join(' ') },
      { label: '乙方四柱', value: pb.pillars.map(p => p.gan + p.zhi).join(' ') },
      { label: '日支关系', value: rel },
      { label: '日主五行', value: `${pa.dayMaster.wuxing} · ${pb.dayMaster.wuxing}（${masterRel}）` },
      { label: '年柱纳音', value: `${yearA.nayin} · ${yearB.nayin}` },
      { label: '四柱合冲', value: `合 ${crossHe} · 冲 ${crossChong}` },
    ]),
    redline: '四柱合参为传统历法文化对照，不作婚姻成败或现实决策断言。',
  });
}
