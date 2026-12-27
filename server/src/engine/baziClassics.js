// 八字典籍解读层：以确定性四柱为底，分层呈现调候、旺衰、格局、宫位、病药与神煞
// 规则参考《穷通宝鉴》《滴天髓》《子平真诠》《渊海子平》《三命通会》的传统结构口径，
// 不复制外部项目源码；只作传统学说的结构参照，不作事件断言。
import { STEMS, STEM_WUXING, BRANCH_WUXING, BRANCH_CANGGAN, WUXING_SHENG, WUXING_KE } from '../data/ganzhi.js';
import { shishenOf } from './utils.js';
import { sanitizeText, isWebClient } from '../compliance/guard.js';

const PILLAR_LABEL = { year: '年', month: '月', day: '日', hour: '时' };
const SEASON_OF = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' };
const WUXING_OF_ME = wx => Object.keys(WUXING_SHENG).find(k => WUXING_SHENG[k] === wx) || ''; // 生我者
const WUXING_BE_ME = wx => Object.keys(WUXING_KE).find(k => WUXING_KE[k] === wx) || '';       // 克我者
const clean = s => sanitizeText(s).text;

const TIAOHOU = {
  春: { need: '火', classic: '《穷通宝鉴》论春月，重阳气舒达、寒暖相济', note: '春气渐暖而木意偏盛，调候多取火以暖局舒达，兼看金以修剪；具体随日主寒暖加减。' },
  夏: { need: '水', classic: '《穷通宝鉴》论夏月，以水为调候之先', note: '夏月火炎土燥，调候先取水润泽，次看金以生水；具体随日主强弱参酌。' },
  秋: { need: '火', classic: '《穷通宝鉴》论秋月，贵在火暖与金水相涵', note: '秋气渐凉、金气偏肃，调候多取火以温煦，兼以水润燥金。' },
  冬: { need: '火', classic: '《穷通宝鉴》论冬月，非火不暖', note: '冬月水寒土冻，调候首重丙丁之火暖局，次看土以制水。' },
};

// 调候喜忌_quoted 按四季土月分湿燥
const TIAOHOU_MONTH = {
  辰: { need: '火', classic: '《穷通宝鉴》论辰月湿土，宜火暖土', note: '辰为春末湿土，调候宜火以暖土疏木，兼看水润。' },
  未: { need: '水', classic: '《穷通宝鉴》论未月燥土，宜水润泽', note: '未为夏末燥土，调候宜水以润燥，兼看金生水。' },
  戌: { need: '水', classic: '《穷通宝鉴》论戌月燥土，宜水润泽', note: '戌为秋末燥土，火气未尽，调候宜水润燥、火不宜过旺。' },
  丑: { need: '火', classic: '《穷通宝鉴》论丑月寒土，宜火温煦', note: '丑为冬末寒湿之土，调候首重火以暖局化湿。' },
};

function whereWuxing(pillars, wx) {
  const hits = [];
  for (const p of pillars) {
    if (STEM_WUXING[p.stem] === wx) hits.push(`${PILLAR_LABEL[p.key]}干${p.stem}`);
    if (BRANCH_WUXING[p.branch] === wx) hits.push(`${PILLAR_LABEL[p.key]}支${p.branch}`);
    for (const c of p.canggan) if (c.stem !== p.stem && c.wuxing === wx) hits.push(`${PILLAR_LABEL[p.key]}支藏${c.stem}`);
  }
  return hits;
}

function tiaohouOf(fp, pillars) {
  const mb = fp.month.branch;
  const cfg = TIAOHOU_MONTH[mb] || TIAOHOU[SEASON_OF[mb] || '春'];
  const hits = whereWuxing(pillars, cfg.need);
  const visible = hits.some(h => h.includes('干'));
  const status = visible ? '调候之神透干' : hits.length ? '调候之神藏支' : '调候之神未显';
  return {
    season: SEASON_OF[mb] || '春',
    need: cfg.need,
    present: hits.length > 0,
    where: hits,
    status,
    text: clean(`${cfg.note}本盘月令在${mb}月，调候取向以「${cfg.need}」为先；四柱中${status}${hits.length ? `（${hits.join('、')}）` : ''}。${cfg.classic}，喜忌仍须与日主旺衰合看。`),
    classic: cfg.classic,
  };
}

function strengthOf(fp, pillars, wuxing) {
  const me = STEM_WUXING[fp.day.stem];
  const resource = WUXING_OF_ME(me);
  const monthBenQi = BRANCH_WUXING[fp.month.branch];
  const monthGan = BRANCH_CANGGAN[fp.month.branch] || [];
  const ling = monthBenQi === me ? '得令（月支本气与日主同气）'
    : monthBenQi === resource ? '得令生扶（月支本气生助日主）'
      : monthGan.some(g => STEM_WUXING[g] === me || STEM_WUXING[g] === resource) ? '月令藏根（本气不帮身，藏干有根或印）'
        : '失令（月令不帮身）';
  const lingScore = monthBenQi === me ? 3 : monthBenQi === resource ? 2 : monthGan.some(g => STEM_WUXING[g] === me || STEM_WUXING[g] === resource) ? 1 : 0;

  const roots = [];
  for (const p of pillars) {
    if (BRANCH_WUXING[p.branch] === me) roots.push(`${PILLAR_LABEL[p.key]}支${p.branch}本气`);
    for (const c of p.canggan) {
      if (c.wuxing === me && c.stem !== p.branch) roots.push(`${PILLAR_LABEL[p.key]}支藏${c.stem}`);
    }
  }
  const di = roots.length >= 3 ? `得地较厚（${roots.length} 处通根）` : roots.length ? `得地有根（${roots.length} 处）` : '得地偏浅（地支少见同气之根）';
  const diScore = Math.min(3, roots.length);

  const helpers = [];
  for (const p of pillars) {
    if (p.key === 'day') continue;
    const wx = STEM_WUXING[p.stem];
    if (wx === me || wx === resource) helpers.push(`${PILLAR_LABEL[p.key]}干${p.stem}${shishenOf(fp.day.stem, p.stem)}`);
  }
  const shi = helpers.length >= 2 ? `得势（${helpers.length} 处天干生扶）` : helpers.length === 1 ? '得势稍薄（1 处天干生扶）' : '少助（天干未见比劫印绶）';
  const shiScore = Math.min(3, helpers.length);

  const sum = lingScore + diScore + shiScore;
  const tendency = sum >= 6 ? '偏旺倾向' : sum <= 2 ? '偏弱倾向' : '中和倾向';
  const balance = sum >= 6
    ? '气势偏盛，传统以收敛、制化为宜，重在留出流通之余地'
    : sum <= 2
      ? '气势偏薄，传统以生扶、培根为宜，重在稳固承接之基'
      : '生扶与制约大体相衡，传统以顺其气势、调和寒暖为先';
  return {
    dayMaster: `${fp.day.stem}${me}`,
    deLing: ling, deDi: di, deShi: shi,
    roots, helpers,
    tendency,
    text: clean(`以日主${fp.day.stem}${me}为主：${ling}；${di}${roots.length ? `（${roots.join('、')}）` : ''}；${shi}${helpers.length ? `（${helpers.join('、')}）` : ''}。综合三象呈「${tendency}」，${balance}。五行分布以${wuxing.strongest}相对偏多、${wuxing.weakest}相对偏少，仅作结构参照，不按「缺什么补什么」立论。`),
    classic: '《滴天髓》论旺衰，重得令、得地、得势三象合参',
  };
}

const GEJU_CHECKS = {
  建禄格: ss => ({
    status: ss.has('正财') || ss.has('偏财') || ss.has('正官') || ss.has('七杀') ? '成格之象' : '待成之象',
    note: ss.has('正官') || ss.has('七杀') ? '禄旺见官杀，传统谓以官制约禄而归于规矩' : (ss.has('正财') || ss.has('偏财')) ? '禄旺见财，传统谓禄足可任财、重在有序' : '月令建禄而财官未显，传统谓待财官以定其用',
  }),
  月刃格: ss => ({
    status: ss.has('正官') || ss.has('七杀') ? '成格之象' : '待成之象',
    note: ss.has('正官') || ss.has('七杀') ? '羊刃得官杀相制，传统谓刚劲有度' : '月令羊刃而官杀未显，传统谓宜以制化收敛其锋',
  }),
  正官格: ss => ({
    status: ss.has('正印') || ss.has('偏印') ? '成格之象' : (ss.has('伤官') && !ss.has('正印')) ? '待成之象' : '成格之象',
    note: ss.has('正印') || ss.has('偏印') ? '官印相生，传统谓有护持之象' : (ss.has('伤官') && !ss.has('正印')) ? '伤官与正官同透，传统视为「伤官见官」须看印绶化解' : '官星清透，重在得印护与中和',
  }),
  七杀格: ss => ({
    status: ss.has('食神') || ss.has('伤官') || ss.has('正印') || ss.has('偏印') ? '成格之象' : '待成之象',
    note: ss.has('食神') || ss.has('伤官') ? '食伤制杀，传统谓制化有度则气势归顺' : (ss.has('正印') || ss.has('偏印')) ? '印绶化杀，传统谓以生扶转其刚劲' : '杀星透出而制化未显，传统谓待食伤或印绶相济',
  }),
  正财格: ss => ({
    status: (ss.has('食神') || ss.has('伤官')) && (ss.has('比肩') || ss.has('劫财')) ? '待成之象' : '成格之象',
    note: ss.has('食神') || ss.has('伤官') ? '食伤生财，源流有生' : (ss.has('比肩') || ss.has('劫财')) ? '比劫与财同见，传统谓须看官杀制劫护财' : '财星清透，重在身财相称',
  }),
  偏财格: ss => ({
    status: (ss.has('比肩') || ss.has('劫财')) && !(ss.has('正官') || ss.has('七杀')) ? '待成之象' : '成格之象',
    note: ss.has('食神') || ss.has('伤官') ? '食伤生财，气象舒展' : (ss.has('比肩') || ss.has('劫财')) ? '比劫同透，传统谓须官杀制劫以护财' : '偏财透干，重在承接与节奏',
  }),
  正印格: ss => ({
    status: (ss.has('正官') || ss.has('七杀')) ? '成格之象' : (ss.has('正财') || ss.has('偏财')) && !(ss.has('比肩') || ss.has('劫财')) ? '待成之象' : '成格之象',
    note: ss.has('正官') || ss.has('七杀') ? '官杀生印，传统谓相生有情' : (ss.has('正财') || ss.has('偏财')) ? '财印同见，传统谓须比劫隔开以免相碍' : '印星透干，重在得官杀生扶',
  }),
  偏印格: ss => ({
    status: ss.has('食神') && !(ss.has('正财') || ss.has('偏财')) ? '待成之象' : '成格之象',
    note: ss.has('食神') ? '偏印与食神同见，传统有「枭神夺食」之议，须看财星制枭' : '偏印成象，传统谓须看身强弱与食伤配合',
  }),
  食神格: ss => ({
    status: ss.has('偏印') && !(ss.has('正财') || ss.has('偏财')) ? '待成之象' : '成格之象',
    note: ss.has('正财') || ss.has('偏财') ? '食伤生财，源流清顺' : ss.has('偏印') ? '偏印贴近，传统有「枭神夺食」之议' : '食神透出，重在气清而有载体',
  }),
  伤官格: ss => ({
    status: ss.has('正官') && !(ss.has('正印') || ss.has('偏印')) ? '待成之象' : ss.has('正财') || ss.has('偏财') || ss.has('正印') || ss.has('偏印') ? '成格之象' : '待成之象',
    note: ss.has('正财') || ss.has('偏财') ? '伤官生财，传统谓才气有落处' : ss.has('正印') || ss.has('偏印') ? '伤官佩印，传统谓以印敛其锋' : (ss.has('正官') ? '伤官见官而无印，传统视为须化解之象' : '伤官透出，宜见财或印以定其用'),
  }),
};

function gejuOf(fp, pillars) {
  const canggan = BRANCH_CANGGAN[fp.month.branch] || [];
  const stemSet = new Set(pillars.map(p => p.stem));
  let found = null;
  for (let i = 0; i < canggan.length; i++) {
    const g = canggan[i];
    if (stemSet.has(g)) { found = { stem: g, role: i === 0 ? '本气' : i === 1 ? '中气' : '余气' }; break; }
  }
  const ssSet = new Set(pillars.map(p => p.shishen));
  if (!found) {
    return {
      name: '月令未透 · 待定',
      basis: `月支${fp.month.branch}藏${canggan.join('、')}，均未透出天干`,
      status: '待定',
      statusNote: clean('月令藏干未透天干，传统以「待定」论，须兼看全局气势，不单凭月支立格。'),
      text: clean(`月令${fp.month.branch}所藏${canggan.join('、')}皆未透干，格局暂作待定。《子平真诠》以月令为纲、透干为用，此处仅列结构与条件，不作定性断言。`),
      classic: '《子平真诠》「以月令为纲，透干为用」',
    };
  }
  const ss = shishenOf(fp.day.stem, found.stem);
  const name = found.role === '本气' && found.stem === canggan[0] && (ss === '比肩' || ss === '劫财')
    ? (ss === '比肩' ? '建禄格' : '月刃格')
    : ss + '格';
  const rule = GEJU_CHECKS[name]?.(ssSet) || { status: '待定', note: '以月令透干立格，兼看全局制化' };
  const prefix = found.role === '本气' ? `月令${fp.month.branch}本气${found.stem}透出天干` : `月令${fp.month.branch}${found.role}${found.stem}透出天干`;
  return {
    name,
    basis: `${prefix}，以日干${fp.day.stem}定十神为${name}`,
    status: rule.status,
    statusNote: clean(rule.note),
    text: clean(`${prefix}，按传统透干取格立「${name}」。${rule.note}。此为格局结构判读，「${rule.status}」仅表传统成败条件是否具备，不作人生结果断言。`),
    classic: '《子平真诠》「以月令为纲，透干为用」',
  };
}

const PALACES = [
  { key: 'year', label: '年柱', ages: '1–16 岁', palace: '祖上 · 早年环境' },
  { key: 'month', label: '月柱', ages: '17–32 岁', palace: '父母 · 青年与事业起点' },
  { key: 'day', label: '日柱', ages: '33–48 岁', palace: '自身 · 中年与配偶宫' },
  { key: 'hour', label: '时柱', ages: '49 岁以后', palace: '子女 · 晚景与归处' },
];
const SHISHEN_PALACE = {
  正印: '多论长辈庇护、学识涵养', 偏印: '多论独立思索、偏门兴趣',
  正官: '多论规矩责任、名分约束', 七杀: '多论压力淬炼、开拓魄力',
  正财: '多论务实经营、稳定积累', 偏财: '多论机缘流转、灵活调度',
  食神: '多论才艺表达、从容输出', 伤官: '多论锋芒创意、求变求新',
  比肩: '多论自立协作、同侪并行', 劫财: '多论竞争分合、果敢争取',
};

function gongweiOf(fp, pillars) {
  return {
    basis: '年、月、日、时四柱依次对应早年、青年、中年与晚景，结合各柱天干十神作传统宫位参照。',
    classic: '《渊海子平》宫位分限与六亲取象',
    items: PALACES.map(pal => {
      const p = pillars.find(x => x.key === pal.key);
      return {
        ...pal,
        ganZhi: p.gan + p.zhi,
        shishen: p.shishen,
        note: clean(`${pal.label}${p.gan}${p.zhi}，天干十神为${p.shishen}，${SHISHEN_PALACE[p.shishen] || '以十神生克参照'}；宫位主「${pal.palace}」，分限约 ${pal.ages}。宫位只表传统分宫视角，不对应具体年份事件。`),
      };
    }),
  };
}

function bingyaoOf(fp, pillars, wuxing, strength, tiaohou) {
  const me = STEM_WUXING[fp.day.stem];
  const sick = [];
  if (wuxing.percent[wuxing.strongest] >= 30) sick.push(`${wuxing.strongest}气相对偏盛`);
  if (wuxing.percent[wuxing.weakest] <= 10) sick.push(`${wuxing.weakest}气相对偏少`);
  if (strength.tendency === '偏旺倾向') sick.push('日主气势偏旺');
  if (strength.tendency === '偏弱倾向') sick.push('日主气势偏薄');
  if (tiaohou.season === '冬') sick.push('冬令偏寒');
  if (tiaohou.season === '夏') sick.push('夏令偏燥');
  if (!sick.length) sick.push('五行分布相对匀停，未见明显偏颇');

  const medicines = [...new Set([
    tiaohou.need,
    WUXING_KE[wuxing.strongest],
    WUXING_OF_ME(wuxing.weakest),
    strength.tendency === '偏旺倾向' ? (WUXING_KE[me] || WUXING_BE_ME(me)) : (WUXING_OF_ME(me) || me),
  ].filter(Boolean))];
  const medWhere = medicines.map(wx => ({ wuxing: wx, where: whereWuxing(pillars, wx) }));
  const visible = medWhere.find(m => m.where.length);
  return {
    illness: sick,
    medicines,
    medicineInChart: !!visible,
    medicineWhere: visible ? visible.where : [],
    text: clean(`「病」处：${sick.join('、')}。「药」向：${medicines.join('、')}等可参调候与制化；${visible ? `本盘${visible.wuxing}见于${visible.where.join('、')}，药气有迹可循` : '四柱中上述药气未显，传统多论待岁运或环境补其偏颇'}。《滴天髓》以病药立论，重在识其偏、求其平，不作吉凶定断。`),
    classic: '《滴天髓》病药说：识其偏，求其平',
  };
}

const TIANYI = { 甲: '丑未', 乙: '子申', 丙: '亥酉', 丁: '亥酉', 戊: '丑未', 己: '子申', 庚: '丑未', 辛: '寅午', 壬: '巳卯', 癸: '巳卯' };
const WENCHANG = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const YANG_REN = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };
const SANHE_BRANCH = [
  { group: ['申', '子', '辰'], 驿马: '寅', 桃花: '酉', 华盖: '辰' },
  { group: ['寅', '午', '戌'], 驿马: '申', 桃花: '卯', 华盖: '戌' },
  { group: ['巳', '酉', '丑'], 驿马: '亥', 桃花: '午', 华盖: '丑' },
  { group: ['亥', '卯', '未'], 驿马: '巳', 桃花: '子', 华盖: '未' },
];
const SHENSHA_NOTE = {
  天乙贵人: '民俗谓遇助有援、转圜得力',
  文昌贵人: '民俗谓利于研读、文书与才思',
  驿马: '民俗谓多走动、迁徙与奔波',
  桃花: '民俗谓人缘与情感机缘较显',
  华盖: '民俗谓喜静思、亲近艺文与玄学',
  禄神: '民俗谓得禄养身、自食其力',
  羊刃: '民俗谓气性刚劲，宜以收敛制衡',
};

function shenshaOf(fp, pillars) {
  const hitMap = new Map();
  const add = (name, branch, basis) => {
    for (const p of pillars) {
      if (p.zhi === branch) {
        const key = name + ':' + p.key;
        if (!hitMap.has(key)) hitMap.set(key, { name, branch, pillar: `${PILLAR_LABEL[p.key]}柱`, basis, note: SHENSHA_NOTE[name] || '' });
      }
    }
  };
  for (const ch of (TIANYI[fp.day.stem] || '')) add('天乙贵人', ch, `以日干${fp.day.stem}查`);
  add('文昌贵人', WENCHANG[fp.day.stem], `以日干${fp.day.stem}查`);
  add('禄神', LU[fp.day.stem], `以日干${fp.day.stem}查`);
  add('羊刃', YANG_REN[fp.day.stem], `以日干${fp.day.stem}查`);
  const tri = SANHE_BRANCH.find(g => g.group.includes(fp.day.branch));
  if (tri) {
    add('驿马', tri.驿马, `以日支${fp.day.branch}三合局查`);
    add('桃花', tri.桃花, `以日支${fp.day.branch}三合局查`);
    add('华盖', tri.华盖, `以日支${fp.day.branch}三合局查`);
  }
  const items = [...hitMap.values()].map(i => ({ ...i, note: clean(`${i.basis}得「${i.name}」落${i.pillar}${i.branch}，${i.note}；属民俗辅助参照，不单独作结论。`) }));
  return {
    basis: '天乙贵人、文昌、禄神、羊刃以日干查四柱地支；驿马、桃花、华盖以日支三合局查。',
    classic: '《三命通会》神煞辅助取象',
    items,
    text: items.length
      ? clean(`四柱见 ${items.map(i => `${i.name}（${i.pillar}${i.branch}）`).join('、')}。神煞为民俗辅助参照，须以格局与旺衰为主，不单独论断。`)
      : '按日干与日支三合局查，本盘未见上述常见神煞；神煞只作民俗辅助参照。',
  };
}

/** 典籍解读主入口：全部由确定性排盘结果推导 */
export function classicsInterpret({ fp, pillars, wuxing }) {
  const tiaohou = tiaohouOf(fp, pillars);
  const strength = strengthOf(fp, pillars, wuxing);
  const geju = gejuOf(fp, pillars);
  const gongwei = gongweiOf(fp, pillars);
  const bingyao = bingyaoOf(fp, pillars, wuxing, strength, tiaohou);
  const shensha = shenshaOf(fp, pillars);
  const web = isWebClient();
  const sources = [
    '《穷通宝鉴》· 寒暖燥湿调候',
    '《滴天髓》· 得令得地得势与病药',
    '《子平真诠》· 月令透干论格局',
    '《渊海子平》· 四柱宫位分限',
    '《三命通会》· 神煞辅助取象',
  ];
  const summary = clean(
    `以${fp.year.stem}${fp.year.branch}、${fp.month.stem}${fp.month.branch}、${fp.day.stem}${fp.day.branch}、${fp.hour.stem}${fp.hour.branch}四柱为据：月令${fp.month.branch}属${tiaohou.season}，调候看「${tiaohou.need}」；日主${strength.dayMaster}呈${strength.tendency}；透干取「${geju.name}」，${geju.status}；${bingyao.illness[0]}，药向${bingyao.medicines.join('、')}。诸法同源而各有侧重，合参结构，不作单点定论。`
  );
  return {
    basis: web
      ? '依《穷通宝鉴》《滴天髓》《子平真诠》《渊海子平》《三命通会》的传统结构规则，由四柱干支确定性推导；分列调候、旺衰、格局、宫位、病药、神煞六层，互为参详。'
      : '依传统命理结构规则，由四柱干支确定性推导，分列调候、旺衰、格局、宫位、病药、神煞六层，供文化学习参考。',
    summary,
    sources,
    tiaohou,
    strength,
    geju,
    gongwei,
    bingyao,
    shensha,
  };
}
