import test from 'node:test';
import assert from 'node:assert/strict';

import { HEXAGRAMS, HEXAGRAM_BY_ORDER, getHexagramByLines } from '../src/data/hexagrams.js';
import { YAO_COUNT, getYao, getHexagramYaos } from '../src/data/yao.js';
import { EIGHT_PALACES, SHI_YING_BY_ORDER, liushenOf, xunkongOf } from '../src/data/nagjia.js';
import { DISCLAIMER_LINE, sanitizeText, toTier, clientCtx, essayOf } from '../src/compliance/guard.js';
import { coinsToYao, castLiuyao, zhuangGua } from '../src/engine/liuyao.js';
import { generateInterpretation } from '../src/engine/interpret.js';
import { fourPillarsOf, solarTermJD, dateFromJulianDay } from '../src/engine/utils.js';
import { paipanBazi } from '../src/engine/bazi.js';
import { castMeihua } from '../src/engine/meihua.js';
import { generateNames, analyzeName, wugeOf } from '../src/engine/naming.js';
import { ORG_ZIHAO_BY_INDUSTRY } from '../src/data/chars.js';
import { NUM81, num81Commend } from '../src/data/numerology.js';
import { scoreNumber, matchZodiac, shengxiaoYear, interpretMole } from '../src/engine/misc.js';
import { interpretFace, interpretPalm, interpretFingerprint, interpretBlood } from '../src/engine/xiang.js';
import { FACE_FEATURES, PALM_LINES, DOU_COUNTS, DOU_TYPES, FINGER_LABELS } from '../src/data/xiang.js';
import { BLOOD_TYPES } from '../src/data/blood.js';
import { dreamCatalog, interpretDream, readTarot, castLiuren, drawLot, mindCatalog, mindRevealNumber, mindRevealCast } from '../src/engine/fun.js';
import { DREAM_ENTRIES } from '../src/data/dream.js';
import { TAROT_MAJOR, TAROT_SPREADS, TAROT_COMBOS } from '../src/data/tarot.js';
import { LIUREN_PALACES, LOTS } from '../src/data/folk.js';
import { signCatalog, signProfile, todayHoroscope } from '../src/engine/horoscope.js';
import { plainExplain } from '../src/engine/plain.js';
import { methodCatalog, findMethod } from '../src/engine/methodPlain.js';
import { SIGN_PROFILES } from '../src/data/horoscope.js';
import { SIGN_ESSAY } from '../src/data/starEssay.js';
import { huangliOfSolar, huangliOfLunar, huangliToday, huangliMonth, huangliBase, solarTermsOfYear } from '../src/engine/huangli.js';
import { JIANCHU, HUANGDAO_GODS, CHONG_SHA, HUANGLI_TAIL, XINGXIU } from '../src/data/huangli.js';
import { XINGXIU_LORE } from '../src/data/huangliLore.js';
import { BAGUA, WUXING, TIANGAN, DIZHI, QI_YAO, SI_XIANG, XINGXIU_28, JIU_GONG, LIU_SHEN, SYMBOL_GROUPS } from '../../h5/src/config/symbols.js';
import { solarToLunar, lunarToSolar } from '../src/data/lunar.js';

test('内容库规模：64 卦、384 爻、八宫世应齐全', () => {
  assert.equal(HEXAGRAMS.length, 64);
  assert.equal(YAO_COUNT, 384);
  assert.equal(Object.keys(SHI_YING_BY_ORDER).length, 64);
  for (const orders of Object.values(EIGHT_PALACES)) assert.equal(orders.length, 8);
  for (let o = 1; o <= 64; o++) {
    assert.equal(getHexagramYaos(o).length, 6);
    assert.ok(HEXAGRAM_BY_ORDER[o].ci.length > 0);
  }
});

test('铜钱六种组合判定（字阳背阴、少阳少阴老阳老阴）', () => {
  assert.deepEqual(
    { yao: coinsToYao(['字', '背', '背']).yao, name: coinsToYao(['字', '背', '背']).name, moving: coinsToYao(['字', '背', '背']).moving },
    { yao: 0, name: '少阴', moving: false }
  );
  assert.equal(coinsToYao(['字', '字', '背']).name, '少阳');
  assert.equal(coinsToYao(['字', '字', '背']).moving, false);
  assert.equal(coinsToYao(['背', '背', '背']).name, '老阳');
  assert.equal(coinsToYao(['背', '背', '背']).yao, 1);
  assert.equal(coinsToYao(['背', '背', '背']).moving, true);
  assert.equal(coinsToYao(['字', '字', '字']).name, '老阴');
  assert.equal(coinsToYao(['字', '字', '字']).yao, 0);
  assert.equal(coinsToYao(['字', '字', '字']).moving, true);
});

test('六十四卦卦画与卦名一一对应', () => {
  assert.equal(getHexagramByLines([1, 1, 1, 1, 1, 1]).name, '乾');
  assert.equal(getHexagramByLines([1, 0, 0, 0, 1, 0]).name, '屯');
  assert.equal(getHexagramByLines([0, 0, 0, 0, 0, 0]).name, '坤');
});

test('八宫世应规则（本宫六世、一世初、二世二…）', () => {
  const g1 = zhuangGua({ lines: [1, 1, 1, 1, 1, 1], moving: Array(6).fill(false), dayStem: '甲', dayBranch: '子', monthBranch: '寅' });
  assert.equal(g1.shi, 6); assert.equal(g1.ying, 3);
  const g44 = zhuangGua({ lines: [0, 1, 1, 1, 1, 1], moving: Array(6).fill(false), dayStem: '甲', dayBranch: '子', monthBranch: '寅' });
  assert.equal(g44.shi, 1); assert.equal(g44.ying, 4); // 乾宫一世 姤
});

test('六神起法（按日干自初爻向上）', () => {
  assert.deepEqual(liushenOf('甲'), ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武']);
  assert.deepEqual(liushenOf('丙'), ['朱雀', '勾陈', '螣蛇', '白虎', '玄武', '青龙']);
  assert.deepEqual(liushenOf('庚'), ['白虎', '玄武', '青龙', '朱雀', '勾陈', '螣蛇']);
  assert.deepEqual(liushenOf('壬'), ['玄武', '青龙', '朱雀', '勾陈', '螣蛇', '白虎']);
});

test('旬空边界（甲子旬戌亥、甲寅旬子丑）', () => {
  assert.deepEqual(xunkongOf('甲', '子'), ['戌', '亥']);
  assert.deepEqual(xunkongOf('壬', '申'), ['戌', '亥']); // 甲子旬
  assert.deepEqual(xunkongOf('甲', '寅'), ['子', '丑']);
  assert.deepEqual(xunkongOf('甲', '戌'), ['申', '酉']);
});

test('节气交接边界（立春定年、节定月）', () => {
  // 1995 立春约 2/4 07:25，之前仍属甲戌年，之后为乙亥年
  const before = fourPillarsOf({ year: 1995, month: 2, day: 4, hour: 6 });
  const after = fourPillarsOf({ year: 1995, month: 2, day: 4, hour: 9 });
  assert.equal(before.year.stem + before.year.branch, '甲戌');
  assert.equal(after.year.stem + after.year.branch, '乙亥');
  assert.equal(after.month.branch, '寅');
  // 芒种 6/6 03:53，之前午月还是巳月
  const preMangzhong = fourPillarsOf({ year: 1995, month: 6, day: 6, hour: 2 });
  const postMangzhong = fourPillarsOf({ year: 1995, month: 6, day: 6, hour: 5 });
  assert.equal(preMangzhong.month.branch, '巳');
  assert.equal(postMangzhong.month.branch, '午');
});

test('真太阳时经度校正', () => {
  const adjusted = fourPillarsOf({ year: 1995, month: 6, day: 15, hour: 9, longitude: 116.4 });
  assert.equal(adjusted.solar.adjusted, true);
  assert.ok(adjusted.solar.shiftMinutes < 0);
  const plain = fourPillarsOf({ year: 1995, month: 6, day: 15, hour: 9 });
  assert.equal(plain.solar.adjusted, false);
});

test('六爻四种起卦方式均出装卦结果', () => {
  const coins = [['字', '字', '背'], ['字', '背', '背'], ['字', '字', '字'], ['背', '背', '背'], ['字', '字', '字'], ['字', '字', '背']];
  const a = castLiuyao({ method: 'coins', coins, question: '求财', time: '2026-12-22T10:30:00' });
  assert.equal(a.ben.name, '噬嗑');
  assert.deepEqual(a.movingPositions, [3, 4, 5]);
  assert.equal(a.bian.name, '家人');
  const b = castLiuyao({ method: 'time', time: '2026-12-22T10:30:00' });
  assert.ok(b.ben.name);
  const c = castLiuyao({ method: 'number', numbers: [3, 5, 2] });
  assert.ok(c.ben.name);
  const d = castLiuyao({ method: 'manual', manualLines: Array.from({ length: 6 }, () => ({ yao: 1, moving: false })) });
  assert.equal(d.ben.name, '乾');
});

test('七层解读齐全、字数 800–1200、禁用语零命中、确定性', () => {
  const coins = Array.from({ length: 6 }, () => ['字', '字', '背']);
  const cast = castLiuyao({ method: 'coins', coins, question: '求财', time: '2026-12-22T10:30:00' });
  const r1 = generateInterpretation(cast, { question: '求财' });
  const r2 = generateInterpretation(cast, { question: '求财' });
  assert.equal(r1.layers.length, 7);
  assert.deepEqual(r1.layers.map(l => l.title), ['卦象总览', '卦辞主旨', '动爻关键', '结构与力量', '分事项参考', '古籍引文', '行动建议']);
  assert.ok(r1.wordCount >= 800 && r1.wordCount <= 1200, `字数 ${r1.wordCount} 越界`);
  assert.equal(r1.banwordHits, 0);
  assert.equal(r1.disclaimer, DISCLAIMER_LINE);
  assert.ok(r1.layers[6].content.includes(cast.ben.name), '行动建议结合本卦，而非通用话术');
  assert.deepEqual(r1, r2, '同输入同结果');
});

test('合规禁用语过滤与三档归一', () => {
  const { text, hits } = sanitizeText('此卦必凶，必破财，宜改运化解');
  assert.equal(hits.length, 4);
  assert.ok(!text.includes('必凶') && !text.includes('改运') && !text.includes('化解'));
  assert.equal(toTier(85), '偏吉');
  assert.equal(toTier(55), '偏中');
  assert.equal(toTier(30), '偏弱');
});

test('八字排盘：四柱、藏干、十神、大运流年', () => {
  const r = paipanBazi({ year: 1995, month: 6, day: 15, hour: 9, gender: 'female', longitude: 116.4 });
  assert.equal(r.pillars.length, 4);
  assert.equal(r.dayun.steps.length, 8);
  assert.equal(r.liunian.length, 10);
  assert.ok(r.pillars[0].canggan.length >= 1);
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
});

test('梅花 / 起名 / 姓名分析 / 号码 / 星座 / 生肖 / 痣相', () => {
  assert.ok(castMeihua({ method: 'time', time: '2026-12-22T10:30:00' }).ben.name);
  assert.equal(castMeihua({ method: 'strokes', text: '清明' }).ben.name.length > 0, true);
  const names = generateNames({ surname: '林', gender: '女', charCount: 2, limit: 24 });
  assert.ok(names.count >= 20);
  assert.ok(names.candidates.every(c => c.basis && c.wuge));
  // 六种风格选项均对应不同取字范围，不得空转回落通用字库
  const styleSets = ['诗经楚辞', '唐诗宋词', '现代简约', '大气稳重', '清雅灵动', '独特少见']
    .map(style => generateNames({ surname: '林', gender: '女', charCount: 2, style, limit: 12 }).candidates.map(c => c.name).join('/'));
  assert.equal(new Set(styleSets).size, 6);
  assert.ok(styleSets.every(s => s !== names.candidates.slice(0, 12).map(c => c.name).join('/')));
  const an = analyzeName({ name: '林清瑶', birthDate: { year: 1995, month: 6, day: 15, hour: 9 } });
  assert.equal(an.dimensions.length, 5);
  assert.ok(an.optimization.replacements.length >= 3);
  // 网页端沿用「上吉/大吉/中吉/凶」，避讳与不雅谐音姓名落凶档并给出「不宜采用 · 建议更名」
  const webTiers = clientCtx.run({ client: 'web' }, () => [
    toTier(50), toTier(40), analyzeName({ name: '林要死' }), analyzeName({ name: '林清瑶' }),
  ]);
  assert.equal(webTiers[0], '中吉');
  assert.equal(webTiers[1], '凶');
  assert.equal(webTiers[2].totalTier, '凶');
  assert.equal(webTiers[2].dimensions.find(d => d.key === 'phonetic').tier, '凶');
  assert.equal(webTiers[2].recommendRename, true);
  assert.ok(webTiers[2].advisory.title.includes('不宜采用') && webTiers[2].advisory.text.includes('建议更名'));
  assert.equal(webTiers[3].totalTier, '大吉');
  assert.equal(webTiers[3].recommendRename, false);
  assert.equal(wugeOf('林', '清瑶').grids.人格.name, '人格');
  // 公司/品牌按字号 + 行业用词生成，不强制姓氏
  const org = generateNames({ type: '公司店铺', industry: '科技', charCount: 2, limit: 12 });
  assert.ok(org.count >= 8);
  assert.ok(org.candidates.every(c => /科技|信息|数字|智能|网络|云创|软件|数据$/.test(c.name)));
  assert.ok(org.candidates.every(c => c.basis.includes('行业用词')));
  // 各行业字号出自各自专属字库，且字号组合不塌缩、不与行业用词重字
  const food = generateNames({ type: '公司店铺', industry: '餐饮食品', charCount: 2, limit: 24 });
  const techPool = new Set(ORG_ZIHAO_BY_INDUSTRY['科技'].map(c => c.char));
  const foodPool = new Set(ORG_ZIHAO_BY_INDUSTRY['餐饮食品'].map(c => c.char));
  assert.equal(org.count, 12);
  assert.equal(food.count, 24);
  assert.ok(org.candidates.every(c => [...c.zihao].every(ch => techPool.has(ch)) && ![...c.zihao].some(ch => c.industryWord.includes(ch))));
  assert.ok(food.candidates.every(c => [...c.zihao].every(ch => foodPool.has(ch)) && ![...c.zihao].some(ch => c.industryWord.includes(ch))));
  assert.ok(new Set(org.candidates.map(c => c.zihao)).size >= 10);
  assert.ok(new Set(food.candidates.map(c => c.zihao)).size >= 20);
  const brand = generateNames({ type: '产品品牌', industry: '餐饮食品', zihao: '清和' });
  assert.ok(brand.candidates.length >= 5);
  assert.ok(brand.candidates.every(c => c.name.startsWith('清和')));
  const numRes = scoreNumber({ type: 'phone', number: '13812345678' });
  assert.equal(numRes.display, '13812345678');
  assert.equal(numRes.masked, false);
  assert.equal(numRes.split.parts.find(p => p.key === 'middle').displayDigits, '1234');
  assert.ok(matchZodiac({ dateA: { month: 3, day: 25 }, dateB: { month: 10, day: 5 } }).score >= 40);
  assert.ok(shengxiaoYear({ birthYear: 1996, year: 2026 }).tips.health);
  assert.equal(interpretMole({ area: '额头' }).attribute, '民间说法');
  assert.ok(interpretMole({ area: '额头' }).essay.sections.length >= 6, '痣相脸部含千字长文');
  assert.ok(interpretMole({ part: '手掌' }).essay.sections.length >= 6, '痣相身体含千字长文');
  assert.equal(getYao(1, 1).text, '潜龙勿用。');
});

test('五官面相 / 手纹手相 / 血型性格：归类齐全、民俗口径与合规', () => {
  assert.equal(Object.keys(FACE_FEATURES).length, 8);
  assert.equal(Object.keys(PALM_LINES).length, 6);
  assert.equal(Object.keys(BLOOD_TYPES).length, 4);
  const f = interpretFace({ feature: '眉' });
  assert.equal(f.category, '五官面相');
  assert.equal(f.attribute, '民间说法');
  assert.equal(f.disclaimer, DISCLAIMER_LINE);
  assert.ok(f.culture.length >= 3 && f.healthTail);
  assert.ok(f.essay && f.essay.sections.length >= 6 && f.essay.sections.map(s => s.p).join('').length >= 900, '五官面相含千字长文');
  assert.equal(interpretFace({ feature: '不存在' }).error !== undefined, true);
  const p = interpretPalm({ line: '生命线' });
  assert.equal(p.category, '手纹手相');
  assert.equal(p.disclaimer, DISCLAIMER_LINE);
  assert.ok(p.essay && p.essay.sections.length >= 6 && p.essay.sections.map(s => s.p).join('').length >= 900, '手纹主线含千字长文');
  assert.equal(interpretPalm({ line: '不存在' }).error !== undefined, true);
  const b = interpretBlood({ blood: 'A', sign: '白羊座' });
  assert.equal(b.category, '血型性格');
  assert.equal(b.blood, 'A 型');
  assert.equal(b.sign, '白羊座');
  assert.ok(b.signNote && b.relationTip && b.culture.length >= 3);
  assert.ok(b.essay && b.essay.sections.length >= 6 && b.essay.sections.map(s => s.p).join('').length >= 900, '血型性格含千字长文');
  assert.equal(b.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(b, interpretBlood({ blood: 'a', sign: '白羊座' }), '血型大小写不敏感且确定性');
  assert.equal(interpretBlood({ blood: 'AB' }).sign, '');
  assert.equal(interpretBlood({ blood: 'C' }).error !== undefined, true);
  assert.equal(interpretBlood({ blood: 'A', sign: '不存在星座' }).error !== undefined, true);
  // 三模块对外文本禁用语命中为 0
  for (const r of [f, p, b]) {
    const texts = [];
    const collect = o => { if (typeof o === 'string') texts.push(o); else if (Array.isArray(o)) o.forEach(collect); else if (o && typeof o === 'object') Object.values(o).forEach(collect); };
    collect(r);
    assert.equal(texts.reduce((n, t) => n + sanitizeText(t).hits.length, 0), 0, '对外文本禁用语命中为 0');
  }
});

test('手纹手相 · 十指簸箕斗：0–10 斗全档、左右手分布、民俗口径与合规', () => {
  assert.equal(DOU_COUNTS.length, 11);
  assert.deepEqual(DOU_TYPES, ['斗', '簸箕']);
  assert.equal(FINGER_LABELS.length, 5);
  for (let n = 0; n <= 10; n++) {
    const fingers = Array.from({ length: 10 }, (_, i) => i < n ? '斗' : '簸箕');
    const r = interpretFingerprint({ fingers });
    assert.equal(r.category, '手纹手相');
    assert.equal(r.subject, '簸箕斗');
    assert.equal(r.douCount, n);
    assert.equal(r.jiCount, 10 - n);
    assert.equal(r.leftDou, Math.min(n, 5));
    assert.equal(r.rightDou, Math.max(0, n - 5));
    assert.equal(r.attribute, '民间说法');
    assert.equal(r.disclaimer, DISCLAIMER_LINE);
    assert.ok(r.title && r.text && r.distribution && r.healthTail);
    assert.ok(r.culture.length >= 5, '含指纹文化小知识');
    assert.ok(r.essay && r.essay.lead && r.essay.sections.length >= 6, '含分节千字长文');
    const body = r.essay.sections.map(s => s.p).join('');
    assert.ok((body.match(/[\u4e00-\u9fa5]/g) || []).length >= 900, `斗数 ${n} 正文约千字`);
    const texts = [];
    const collect = o => { if (typeof o === 'string') texts.push(o); else if (Array.isArray(o)) o.forEach(collect); else if (o && typeof o === 'object') Object.values(o).forEach(collect); };
    collect(r);
    assert.equal(texts.reduce((s, t) => s + sanitizeText(t).hits.length, 0), 0, `斗数 ${n} 对外文本禁用语命中为 0`);
  }
  assert.equal(interpretFingerprint({ fingers: ['斗'] }).error !== undefined, true);
  assert.equal(interpretFingerprint({ fingers: Array(10).fill('弓') }).error !== undefined, true);
  assert.equal(interpretFingerprint({}).error !== undefined, true);
  // 别名（箕）与确定性
  const a = interpretFingerprint({ fingers: ['斗','箕','箕','箕','箕','斗','箕','箕','箕','箕'] });
  const b = interpretFingerprint({ fingers: ['斗','簸箕','簸箕','簸箕','簸箕','斗','簸箕','簸箕','簸箕','簸箕'] });
  assert.equal(a.douCount, 2);
  assert.equal(a.text, b.text);
  assert.deepEqual(a.fingers, b.fingers);
});

test('周公解梦：词条库、关键词与分类检索、确定性、合规', () => {
  const cat = dreamCatalog();
  assert.equal(cat.total, DREAM_ENTRIES.length);
  assert.ok(cat.total >= 40);
  assert.equal(cat.categories.length, 8);
  const r = interpretDream({ keyword: '鱼' });
  assert.ok(r.entries.length >= 1);
  assert.equal(r.entries[0].name, '鱼');
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(r, interpretDream({ keyword: '鱼' }), '同输入同结果');
  const byCat = interpretDream({ category: 'animal' });
  assert.ok(byCat.entries.every(e => e.category === 'animal'));
  assert.equal(interpretDream({ keyword: '不存在的梦象XYZ' }).error !== undefined, true);
});

test('塔罗：22 大阿卡纳、六牌阵与牌间关系、确定性、合规', () => {
  assert.equal(TAROT_MAJOR.length, 22);
  const one = readTarot({ spread: 'single', question: '近期节奏', seed: 42 });
  assert.equal(one.cards.length, 1);
  assert.ok(one.cards[0].name && one.cards[0].text);
  const three = readTarot({ spread: 'three', question: '近期节奏', seed: 42 });
  assert.equal(three.cards.length, 3);
  assert.deepEqual(three.cards.map(c => c.position), ['过往脉络', '当下处境', '前行参照']);
  assert.equal(three.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(one, readTarot({ spread: 'single', question: '近期节奏', seed: 42 }));
});

test('小六壬：六宫口诀、农历起课、确定性、合规', () => {
  assert.equal(LIUREN_PALACES.length, 6);
  const r = castLiuren({ month: 3, day: 5, hour: 9, question: '出行' });
  assert.ok(LIUREN_PALACES.some(p => p.name === r.palace));
  assert.ok(r.song.length > 0 && Object.keys(r.fields).length === 4);
  assert.ok(r.ganzhiDayHint.includes('农历三月初五'));
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
  assert.equal(castLiuren({ month: 13, day: 1 }).error !== undefined, true);
});

test('灵签：签库、签诗签解、确定性与合规', () => {
  assert.equal(LOTS.length, 32);
  const r = drawLot({ seed: 7, question: '学习' });
  assert.equal(r.poem.length, 2);
  assert.ok(r.meaning && r.advice && r.grade);
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(r, drawLot({ seed: 7, question: '学习' }));
});

test('心有灵犀：默念数字四卡法 1–9 全覆盖还原、默念抽签/翻牌合规', () => {
  assert.equal(mindCatalog().cards.length, 4);
  for (let n = 1; n <= 9; n++) {
    const flags = [1, 2, 4, 8].map(bit => (n & bit) !== 0);
    const r = mindRevealNumber({ flags });
    assert.equal(r.valid, true);
    assert.equal(r.number, n, `默念 ${n} 未被还原`);
    assert.equal(r.disclaimer, DISCLAIMER_LINE);
  }
  assert.equal(mindRevealNumber({ flags: [false, false, false, false] }).valid, false);
  assert.equal(mindRevealCast({ mode: 'lot', seed: 3 }).no > 0, true);
  assert.equal(mindRevealCast({ mode: 'tarot', seed: 3 }).cards.length, 1);
});

test('全量对外文本禁用语抽检：命中数为 0', () => {
  const texts = [];
  const collect = (obj) => {
    if (typeof obj === 'string') texts.push(obj);
    else if (Array.isArray(obj)) obj.forEach(collect);
    else if (obj && typeof obj === 'object') Object.values(obj).forEach(collect);
  };
  for (const e of DREAM_ENTRIES) collect([e.n, e.t, e.p, e.tip, e.s]);
  for (const c of TAROT_MAJOR) collect([c.name, ...c.up, ...c.down, c.upText, c.downText]);
  for (const p of LIUREN_PALACES) collect([p.name, p.song, p.brief, ...Object.values(p.fields)]);
  for (const l of LOTS) collect([...l.poem, l.meaning, l.story, l.advice]);
  collect([
    interpretDream({ keyword: '鱼' }), interpretDream({ category: 'nature' }),
    readTarot({ spread: 'three', seed: 9 }), castLiuren({ month: 6, day: 15, hour: 9 }),
    drawLot({ seed: 11 }), mindRevealNumber({ flags: [true, false, true, false] }),
    mindRevealCast({ mode: 'lot', seed: 5 }), mindRevealCast({ mode: 'tarot', seed: 5 }),
  ]);
  // 排除合规元数据中的红线说明字段（仅内部展示，不对外），抽检对外文本正文
  const hits = texts.reduce((n, t) => n + sanitizeText(t).hits.length, 0);
  assert.equal(hits, 0, `对外文本禁用语命中 ${hits}`);
});

test('星座查询：12 星座资料、按名与按生日检索、确定性、合规', () => {
  const cat = signCatalog();
  assert.equal(cat.signs.length, 12);
  assert.equal(Object.keys(SIGN_PROFILES).length, 12);
  const byName = signProfile({ sign: '天秤座' });
  assert.equal(byName.name, '天秤座');
  assert.equal(byName.element, '风');
  assert.ok(byName.strength && byName.growth && byName.colors.length);
  const byDate = signProfile({ month: 3, day: 25 });
  assert.equal(byDate.name, '白羊座');
  assert.equal(byName.disclaimer, DISCLAIMER_LINE);
  assert.equal(signProfile({ sign: '不存在的星座' }).error !== undefined, true);
});

test('星座运势：确定性、按日期与星座、不按性别、合规', () => {
  const r = todayHoroscope({ sign: '双子座', date: '2026-12-22' });
  assert.equal(r.sign, '双子座');
  assert.equal(r.date, '2026-12-22');
  assert.equal(r.dimensions.length, 4);
  assert.ok(r.lucky.color && r.lucky.number >= 1 && r.lucky.number <= 9);
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(r, todayHoroscope({ sign: '双子座', date: '2026-12-22' }), '同日同星座同结果');
  assert.equal(r.gender, undefined, '运势不按性别区分');
  assert.notDeepEqual(r, todayHoroscope({ sign: '狮子座', date: '2026-12-22' }), '不同星座结果不同');
});

test('星座配对：按星座名直选与按出生月日兼容', () => {
  const bySign = matchZodiac({ signA: '白羊座', signB: '天秤座', relation: 'love' });
  const byDate = matchZodiac({ dateA: { month: 3, day: 25 }, dateB: { month: 10, day: 5 }, relation: 'love' });
  assert.equal(bySign.signA.name, '白羊座');
  assert.equal(bySign.signB.name, '天秤座');
  assert.deepEqual(bySign, byDate, '直选星座与按生日结果一致');
  assert.equal(bySign.disclaimer, DISCLAIMER_LINE);
});

test('白话解卦：六段通俗解读、术语小抄、确定性、合规零命中', () => {
  const cast = castLiuyao({ method: 'time', time: '2026-12-22T10:30:00', question: '工作安排' });
  const p = plainExplain(cast, { question: '工作安排' });
  assert.deepEqual(p.sections.map(s => s.title), ['一句话看懂', '打个比方', '放到你问的事上', '动爻在提示什么', '前后有什么变化', '可以怎么安排']);
  assert.ok(p.glossary.length >= 6);
  assert.equal(p.banwordHits, 0);
  assert.equal(p.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(p, plainExplain(cast, { question: '工作安排' }), '同输入同结果');
  // 静卦分支
  const staticCast = castLiuyao({ method: 'manual', manualLines: Array.from({ length: 6 }, () => ({ yao: 1, moving: false })) });
  const ps = plainExplain(staticCast, {});
  assert.equal(ps.isStatic, true);
  assert.ok(ps.sections[3].text.includes('静卦'));
  assert.equal(ps.banwordHits, 0);
  // 全 64 卦抽检禁用语与通俗度
  for (let o = 1; o <= 64; o++) {
    const g = zhuangGua({ lines: HEXAGRAM_BY_ORDER[o].lines, moving: [false, false, true, false, false, false], dayStem: '甲', dayBranch: '子', monthBranch: '寅' });
    const r = plainExplain(g, {});
    assert.equal(r.banwordHits, 0, `第 ${o} 卦白话命中禁用语`);
  }
});

test('农历换算：春节锚点与公农历互转一致', () => {
  const springs = [
    [2024, 2, 10], [2025, 1, 29], [2026, 2, 17],
    [2000, 2, 5], [1990, 1, 27], [2023, 1, 22], [2022, 2, 1], [2021, 2, 12],
  ];
  for (const [y, m, d] of springs) {
    const l = solarToLunar({ year: y, month: m, day: d });
    assert.equal(l.year, y, `${y} 春节农历年`);
    assert.equal(l.month, 1, `${y} 春节农历月`);
    assert.equal(l.day, 1, `${y} 春节农历日`);
    assert.deepEqual(lunarToSolar({ year: y, month: 1, day: 1 }), { year: y, month: m, day: d });
  }
  // 双向互转抽检
  const back = solarToLunar({ year: 2026, month: 12, day: 22 });
  assert.deepEqual(lunarToSolar({ year: back.year, month: back.month, day: back.day, leap: back.leap }), { year: 2026, month: 12, day: 22 });
  assert.equal(lunarToSolar({ year: 2026, month: 2, day: 30 }), null, '无效农历日期应返回 null');
});

test('老黄历：建除/黄黑道依月支日支顺数、宜忌冲煞齐全、确定性', () => {
  assert.equal(JIANCHU.length, 12);
  assert.equal(HUANGDAO_GODS.length, 12);
  const r = huangliOfSolar({ year: 2026, month: 12, day: 22 });
  assert.equal(r.error, undefined);
  assert.equal(r.calendar, 'solar');
  assert.equal(r.jianchu.name, JIANCHU[r.jianchu.index].name);
  assert.equal(r.huangdao.name, HUANGDAO_GODS[r.jianchu.index].name);
  assert.equal(r.huangdao.type, HUANGDAO_GODS[r.jianchu.index].type);
  assert.equal(r.chongsha.chong, CHONG_SHA[r.dayBranch].chong);
  assert.ok(r.jianchu.yi.length >= 3 && r.jianchu.ji.length >= 2);
  assert.ok(r.jianchu.note.includes('传统说法'));
  assert.ok(r.chongsha.text.includes('传统说法参考'));
  assert.equal(r.tail, HUANGLI_TAIL);
  assert.equal(r.tier, toTier(r.score));
  assert.ok(['偏弱', '偏中', '偏吉'].includes(r.tier));
  assert.equal(r.disclaimer, DISCLAIMER_LINE);
  assert.deepEqual(r, huangliOfSolar({ year: 2026, month: 12, day: 22 }), '同输入同结果');
  // 建除确定性：由月支与日支推算的序号与结果一致
  assert.equal(r.jianchu.index, ((['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(r.dayBranch) - ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(r.monthBranch)) % 12 + 12) % 12);
});

test('老黄历：农历入口、今日摘要、非法日期拒绝、合规零命中', () => {
  const byLunar = huangliOfLunar({ year: 2026, month: 1, day: 1 });
  assert.equal(byLunar.error, undefined);
  assert.equal(byLunar.calendar, 'lunar');
  assert.equal(byLunar.lunar.month, 1);
  assert.equal(byLunar.lunar.day, 1);
  assert.deepEqual(byLunar, huangliOfLunar({ year: 2026, month: 1, day: 1 }));
  assert.equal(huangliOfLunar({ year: 2026, month: 2, day: 30 }).error !== undefined, true);
  assert.equal(huangliOfSolar({ year: 2026, month: 2, day: 30 }).error !== undefined, true);
  assert.equal(huangliOfSolar({ year: 1800, month: 1, day: 1 }).error !== undefined, true);
  const today = huangliToday('2026-12-22');
  assert.equal(today.error, undefined);
  assert.ok(today.summary.includes('农历'));
  assert.ok(today.summary.includes('冲'));
  assert.equal(today.disclaimer, DISCLAIMER_LINE);
  // 全年每日对外文本禁用语零命中抽检
  const texts = [];
  const collect = (obj) => {
    if (typeof obj === 'string') texts.push(obj);
    else if (Array.isArray(obj)) obj.forEach(collect);
    else if (obj && typeof obj === 'object') Object.values(obj).forEach(collect);
  };
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= 28; d++) collect(huangliOfSolar({ year: 2026, month: m, day: d }));
  }
  const hits = texts.reduce((n, t) => n + sanitizeText(t).hits.length, 0);
  assert.equal(hits, 0, `老黄历对外文本禁用语命中 ${hits}`);
});

test('老黄历：十二时辰、吉神凶神、胎神、二十八星宿、彭祖百忌与文化小知识', () => {
  const r = huangliToday('2026-12-22');
  assert.equal(r.shichen.length, 12);
  assert.equal(r.shichen[0].gz, '丙子');
  assert.equal(r.shichen[0].god, '金匮');
  assert.equal(r.shichen[0].tier, '偏吉');
  assert.equal(r.shichen[11].gz, '丁亥');
  assert.ok(r.shichen.every(s => s.time && s.godType && ['偏吉', '偏中', '偏弱'].includes(s.tier)
    && s.chongsha.chong && s.yi.length && s.ji.length && s.direction.xishen));
  assert.equal(r.taishen, '占碓磨 外正南');
  assert.equal(r.xingxiu.full, '室火猪');
  assert.equal(r.pengzu.stem, '庚不经络');
  assert.equal(r.pengzu.branch, '午不苫盖');
  assert.ok(r.jishen.length >= 3 && r.xiongshen.length >= 3);
  assert.ok(r.knowledge.length >= 3);
  // 确定性
  assert.deepEqual(r.shichen, huangliToday('2026-12-22').shichen);
  assert.deepEqual(r.xingxiu, huangliToday('2026-12-22').xingxiu);
});

test('进阶注解包：卦辞/彖传/象传与逐爻原文白话对照完整、合规', () => {
  const h = HEXAGRAM_BY_ORDER[1];
  assert.ok(h.ci && h.tuan && h.xiang);
  const yaos = getHexagramYaos(1);
  assert.equal(yaos.length, 6);
  assert.ok(yaos.every(y => y.text && y.baihua && y.point && y.reader));
  // 对外文本禁用语零命中
  const texts = [h.ci, h.tuan, h.xiang, ...yaos.flatMap(y => [y.text, y.baihua, y.point, y.reader])];
  assert.equal(texts.reduce((n, s) => n + sanitizeText(s).hits.length, 0), 0);
});

test('起卦者视角白话解读：384 爻齐备、面向起卦者、合规', () => {
  const all = Array.from({ length: 64 }, (_, i) => getHexagramYaos(i + 1)).flat();
  assert.equal(all.length, 384);
  assert.ok(all.every(y => y.reader && y.reader.length >= 20 && y.reader.length <= 120));
  assert.equal(all.reduce((n, y) => n + sanitizeText(y.reader).hits.length, 0), 0);
  // 井卦初爻：起卦者视角而非逐字直译
  const jing1 = getYao(48, 1);
  assert.ok(jing1.reader.includes('你') && jing1.reader.includes('重新打理'));
});

test('老黄历基础信息：十天干、十二地支、六十甲子纳音、二十四节气精确日期', () => {
  const base = huangliBase();
  assert.equal(base.stems.length, 10);
  assert.equal(base.branches.length, 12);
  assert.equal(base.solarTerms.length, 24);
  assert.equal(base.nayin.length, 30);
  assert.equal(base.stems[0].name, '甲');
  assert.equal(base.branches[0].shengxiao, '鼠');
  const terms = solarTermsOfYear(2026);
  assert.equal(terms.length, 24);
  const map = Object.fromEntries(terms.map(t => [t.name, `${t.date.month}-${t.date.day}`]));
  assert.equal(map['立春'], '2-4');
  assert.equal(map['清明'], '4-5');
  assert.equal(map['冬至'], '12-22');
  assert.equal(map['大寒'], '1-20');
  assert.equal(terms.filter(t => t.isJie).length, 12, '十二「节」定月支');
});

test('老黄历干支四柱与节气：今日冬至、年末跨年下一节气、月历网格', () => {
  const t = huangliToday('2026-12-22');
  assert.equal(t.ganzhi.year, '丙午');
  assert.equal(t.ganzhi.month, '庚子');
  assert.equal(t.ganzhi.day, '庚午');
  assert.equal(t.ganzhi.hour, '壬午');
  assert.equal(t.ganzhi.shengxiao, '马');
  assert.ok(t.ganzhi.nayin && t.ganzhi.note.includes('传统历法'));
  assert.equal(t.jieqi.isTermDay, true);
  assert.equal(t.jieqi.current.name, '冬至');
  assert.equal(t.jieqi.next.name, '小寒');
  assert.equal(t.jieqi.next.days, 14);
  assert.equal(t.jieqi.note.includes('太阳视黄经'), true);
  assert.equal(t.weekday, '二');
  const m = huangliMonth({ year: 2026, month: 12 });
  assert.equal(m.days.length, 31);
  assert.equal(m.firstWeekday, 2);
  assert.deepEqual(m.solarTerms, [{ day: 7, name: '大雪' }, { day: 22, name: '冬至' }]);
  assert.equal(m.days[21].term, '冬至');
  assert.ok(m.days.every(d => d.lunar && d.ganzhi.day && d.jianchu.name && d.huangdao.type && d.yi.length));
  assert.equal(m.base.solarTerms.length, 24);
  assert.equal(huangliMonth({ year: 2026, month: 13 }).error !== undefined, true);
  // 月历对外文本禁用语零命中
  const texts = [];
  const collect = obj => { if (typeof obj === 'string') texts.push(obj); else if (Array.isArray(obj)) obj.forEach(collect); else if (obj && typeof obj === 'object') Object.values(obj).forEach(collect); };
  collect(m);
  assert.equal(texts.reduce((n, s) => n + sanitizeText(s).hits.length, 0), 0, '月历对外文本禁用语命中');
});

test('每日生活小记：色系、民俗方位、状态三档确定性且合规', () => {
  const t = huangliToday('2026-12-22');
  assert.ok(t.daily, '应返回每日生活小记');
  assert.equal(t.daily.status.tier, t.tier, '状态档位与当日三档一致');
  assert.ok(['偏吉', '偏中', '偏弱'].includes(t.daily.status.tier));
  assert.ok(t.daily.color.name && /^#[0-9a-f]{6}$/i.test(t.daily.color.hex) && t.daily.color.outfit);
  assert.ok(t.daily.direction.xishen && t.daily.direction.fushen && t.daily.direction.caishen);
  assert.ok(t.daily.note.includes('不预测'));
  // 同一天确定性一致
  assert.deepEqual(huangliToday('2026-12-22').daily, t.daily);
  // 不同日干映射不同色系
  const a = huangliToday('2026-12-22').daily.color.name;
  const b = huangliToday('2026-12-23').daily.color.name;
  assert.ok(a && b);
  const texts = [t.daily.status.theme, t.daily.color.outfit, t.daily.note];
  assert.equal(texts.reduce((n, s) => n + sanitizeText(s).hits.length, 0), 0);
});

test('八字阶段节奏：大运/流年三档参考分，确定性、无涨跌收益措辞', () => {
  const r = paipanBazi({ calendar: 'gregorian', year: 1995, month: 6, day: 15, hour: 9, gender: 'male' });
  assert.ok(r.rhythm, '应返回阶段节奏');
  assert.equal(r.rhythm.dayun.length, 8);
  assert.equal(r.rhythm.liunian.length, 10);
  const all = [...r.rhythm.dayun, ...r.rhythm.liunian];
  assert.ok(all.every(p => ['偏吉', '偏中', '偏弱'].includes(p.tier) && p.score >= 35 && p.score <= 88));
  assert.ok(all.every(p => p.relation && p.theme && p.ganZhi && p.label));
  assert.ok(r.rhythm.note.includes('不是发生概率'));
  const again = paipanBazi({ calendar: 'gregorian', year: 1995, month: 6, day: 15, hour: 9, gender: 'male' });
  assert.deepEqual(again.rhythm, r.rhythm);
  const blob = JSON.stringify(r.rhythm);
  for (const w of ['涨跌', '收益率', '指数', '成功率', '爆富', '必发']) assert.equal(blob.includes(w), false, `阶段节奏不应出现「${w}」`);
  assert.equal(sanitizeText(blob).hits.length, 0, '阶段节奏对外文本禁用语命中');
});

test('趣味互动 / 星座 / 生肖：核心解读正文约千字、分节齐全、禁用语零命中', () => {
  const cn = s => (String(s || '').match(/[\u4e00-\u9fa5]/g) || []).length;
  const collect = (o, acc = []) => {
    if (typeof o === 'string') acc.push(o);
    else if (Array.isArray(o)) o.forEach(x => collect(x, acc));
    else if (o && typeof o === 'object') Object.values(o).forEach(x => collect(x, acc));
    return acc;
  };
  const checkEssay = (e, label) => {
    assert.ok(e && e.lead && e.sections && e.sections.length >= 6, `${label} 含分节长文`);
    const body = e.sections.map(s => s.p).join('');
    assert.ok(cn(body) >= 900 && cn(body) <= 1120, `${label} 正文约千字（${cn(body)}）`);
    assert.equal(collect(e).reduce((n, t) => n + sanitizeText(t).hits.length, 0), 0, `${label} 禁用语零命中`);
  };
  // 周公解梦 8 分类
  for (const c of ['nature', 'animal', 'person', 'body', 'object', 'place', 'action', 'food']) {
    checkEssay(interpretDream({ category: c }).essay, `梦-${c}`);
  }
  // 塔罗 22 大阿卡纳
  for (let i = 0; i < 22; i++) {
    checkEssay(readTarot({ spread: 'single', seed: i }).cards[0].essay, `塔罗-${i}`);
  }
  // 小六壬 6 宫
  for (let day = 1; day <= 31; day++) {
    const r = castLiuren({ month: 1, day, hour: 10 });
    checkEssay(r.essay, `六壬-${r.palaceKey}`);
  }
  // 灵签 6 签等
  const grades = new Set();
  for (let seed = 0; seed < 32; seed++) {
    const r = drawLot({ seed });
    if (!grades.has(r.grade)) { grades.add(r.grade); checkEssay(r.essay, `灵签-${r.grade}`); }
  }
  // 心有灵犀 3 玩法
  checkEssay(mindRevealNumber({ flags: [true, false, false, false] }).essay, '心有灵犀-number');
  checkEssay(mindRevealCast({ mode: 'lot', seed: 1 }).essay, '心有灵犀-lot');
  checkEssay(mindRevealCast({ mode: 'tarot', seed: 1 }).essay, '心有灵犀-tarot');
  // 星座 12 座资料与今日运势
  for (const s of ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座']) {
    checkEssay(signProfile({ sign: s }).essay, `星座资料-${s}`);
    checkEssay(todayHoroscope({ sign: s }).essay, `星座运势-${s}`);
  }
  // 星座配对 3 关系，长文开头须带该组合线索
  for (const rel of ['love', 'friendship', 'cooperation']) {
    const e = matchZodiac({ signA: '白羊座', signB: '天秤座', relation: rel }).essay;
    checkEssay(e, `星座配对-${rel}`);
    assert.ok(e.lead.includes('白羊座') && e.lead.includes('天秤座'));
  }
  // 生肖 12 属相，十二组生活提示各自不同
  const sxTips = [];
  for (const z of ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']) {
    const r = shengxiaoYear({ zodiac: z, year: 2026 });
    checkEssay(r.essay, `生肖-${z}`);
    sxTips.push(JSON.stringify(r.tips));
  }
  assert.equal(new Set(sxTips).size, 12);
});

test('八十一数理语示：网页端分品第、每数各异，小程序沿用审核口径', () => {
  const all = NUM81.map(num81Commend);
  assert.equal(new Set(all).size, 81, '81 数各有相应语示');
  const byPrefix = s => s.split(' · ')[0];
  const top = NUM81.filter((n, i) => byPrefix(all[i]) === '首选此数');
  assert.equal(top.length, 8, '仅最上乘的少数吉数标「首选此数」');
  for (const n of top) {
    assert.equal(n.tier, '偏吉');
    assert.ok(all[n.number - 1].includes(n.name) && all[n.number - 1].includes(n.verse));
  }
  for (const n of NUM81) {
    const expect = n.tier === '偏吉' ? (byPrefix(num81Commend(n)) === '首选此数' ? '首选此数' : '上选此数')
      : n.tier === '偏中' ? '平选此数' : '慎选此数';
    assert.equal(byPrefix(num81Commend(n)), expect, `第 ${n.number} 数语示与品第相应`);
  }
  const web = clientCtx.run({ client: 'web' }, () => ({
    wuge: wugeOf('林', '清瑶'),
    number: scoreNumber({ type: 'other', number: '123456' }),
  }));
  assert.ok(['首选此数', '上选此数', '平选此数', '慎选此数'].includes(web.wuge.grids.人格.number.commend.split(' · ')[0]));
  assert.ok(web.wuge.grids.总格.number.commend.startsWith('首选此数'), '林清瑶总格第 33 数属上乘之选');
  assert.ok(web.number.num81.commend);
  assert.ok(web.number.split.parts.every(p => p.num81.commend));
  const mini = clientCtx.run({ client: 'miniapp' }, () => ({
    wuge: wugeOf('林', '清瑶'),
    number: scoreNumber({ type: 'other', number: '123456' }),
  }));
  assert.equal(mini.wuge.grids.人格.number.commend, undefined);
  assert.equal(mini.number.num81.commend, undefined);
  assert.equal(mini.number.split.parts.every(p => !p.num81.commend), true);
});

test('八字排盘口径与临界不确定项：换日/节气/真太阳时/时辰交界显式声明', () => {
  const plain = paipanBazi({ year: 1995, month: 6, day: 15, hour: 9, gender: 'male' });
  assert.equal(plain.calibrationItems.length, 6);
  assert.equal(plain.calibration.yearBoundary.includes('立春'), true);
  assert.equal(plain.calibration.monthBoundary.includes('节'), true);
  assert.equal(plain.calibration.dayBoundary.includes('子正换日'), true);
  assert.equal(plain.hasBoundaryRisk, false);
  assert.ok(plain.uncertainties.some(u => u.key === 'true-solar'));

  const lichun = paipanBazi({ year: 2026, month: 2, day: 4, hour: 0, minute: 30, gender: 'male' });
  const keys = lichun.uncertainties.map(u => u.key);
  assert.ok(keys.includes('jie-boundary') && keys.includes('lichun-boundary') && keys.includes('zi-boundary'));
  assert.equal(lichun.hasBoundaryRisk, true);

  const lateZi = paipanBazi({ year: 1995, month: 6, day: 15, hour: 23, minute: 50, gender: 'male' });
  assert.ok(lateZi.uncertainties.some(u => u.key === 'zi-boundary' && u.title.includes('晚子时')));
  assert.ok(lateZi.uncertainties.some(u => u.key === 'shichen-boundary'));
  const webDetail = clientCtx.run({ client: 'web' }, () => paipanBazi({ year: 1995, month: 6, day: 15, hour: 23, minute: 50 }))
    .uncertainties.find(u => u.key === 'zi-boundary').detail;
  assert.ok(webDetail.includes('子初换日') && webDetail.includes('子正换日'));

  const unknown = paipanBazi({ year: 1995, month: 6, day: 15, hourUnknown: true, gender: 'female' });
  assert.ok(unknown.uncertainties.some(u => u.key === 'hour-unknown'));
  assert.equal(unknown.disclaimer, DISCLAIMER_LINE);
  const web = clientCtx.run({ client: 'web' }, () => paipanBazi({ year: 1995, month: 6, day: 15, hour: 9 }));
  assert.equal(web.disclaimer, undefined);
});

test('八字典籍解读层：六层结构齐备、确定性、无禁用语命中', () => {
  const a = paipanBazi({ year: 1995, month: 6, day: 15, hour: 9, gender: 'female', longitude: 116.4 });
  const c = a.classics;
  assert.equal(c.sources.length, 5);
  assert.ok(c.tiaohou.need && c.tiaohou.text && c.tiaohou.classic.includes('穷通宝鉴'));
  assert.ok(c.strength.deLing && c.strength.deDi && c.strength.deShi && c.strength.tendency);
  assert.ok(c.geju.name && c.geju.status && c.geju.text && c.geju.classic.includes('子平真诠'));
  assert.equal(c.gongwei.items.length, 4);
  assert.ok(c.bingyao.illness.length && c.bingyao.medicines.length && c.bingyao.classic.includes('滴天髓'));
  assert.ok(c.shensha.basis && c.shensha.classic.includes('三命通会'));
  assert.ok(c.summary.includes('调候看'));
  assert.equal(sanitizeText(JSON.stringify(c)).hits.length, 0);
  const b = paipanBazi({ year: 1995, month: 6, day: 15, hour: 9, gender: 'female', longitude: 116.4 });
  assert.equal(JSON.stringify(a.classics), JSON.stringify(b.classics));
});

test('塔罗：六牌阵与牌间关系、经典组合、指纹回放', () => {
  assert.equal(TAROT_SPREADS.length, 6);
  assert.ok(Object.keys(TAROT_COMBOS).length >= 12);
  for (const sp of TAROT_SPREADS) {
    const r = readTarot({ spread: sp.key, question: '静心一问', seed: 20261226 });
    assert.equal(r.spread, sp.key);
    assert.equal(r.cards.length, sp.count);
    assert.equal(r.cards.map(c => c.position).join('|'), sp.positions.join('|'));
    assert.equal(r.digest.length, 12);
    assert.ok(r.relationSummary);
    assert.equal(readTarot({ spread: sp.key, question: '静心一问', seed: 20261226 }).digest, r.digest, '同一静心数字可复现');
    if (sp.count > 1) assert.ok(r.relations.length > 0, `${sp.name} 含牌间关系`);
  }
  const r = readTarot({ spread: 'cross', seed: 20261226 });
  assert.ok(r.relations.every(x => ['经典组合', '位间呼应', '数理回响'].includes(x.type) && x.pair && x.text && x.positions.length === 2));
  assert.equal(sanitizeText(JSON.stringify(r.relations)).hits.length, 0);
});

test('方法与数据规律源白话释义库：五组齐备、检索、事实印章、来源分流与三模块接入', () => {
  const cat = methodCatalog();
  assert.equal(cat.groups.length, 5);
  assert.ok(cat.total >= 30);
  assert.equal(cat.items.length, cat.total);
  assert.equal(new Set(cat.items.map(i => i.key)).size, cat.total, '方法条目 key 唯一');
  assert.ok(cat.items.every(i => i.term && i.source && i.rule && i.plain && i.groupName));
  assert.ok(findMethod({ q: '三方四正' }).items.some(i => i.key === 'sanfang-sizheng'));
  assert.ok(findMethod({ q: '必须 / 加分 / 破格' }).items.some(i => i.key === 'pattern-layers'));
  assert.equal(findMethod({ group: 'creed' }).total, 4);
  assert.equal(sanitizeText(JSON.stringify(cat.items)).hits.length, 0);

  const b = paipanBazi({ year: 1995, month: 6, day: 15, hour: 9 });
  assert.ok(b.methodPlain.stamps.length >= 4, '八字事实印章齐备');
  assert.ok(b.methodPlain.readings.some(r => r.key === 'sanfang-sizheng'));
  assert.ok(b.methodPlain.readings.some(r => r.key === 'tiaohou'));
  assert.ok(b.methodPlain.closing.includes('主动权'));
  assert.equal(b.methodPlain.readings.some(r => r.schoolNote), false, '小程序口径不含流派差异附注');

  const p = plainExplain(castLiuyao({ method: 'time', time: '2026-12-22T10:30:00', question: '工作安排' }), {});
  assert.ok(p.methodPlain.stamps.some(s => s.label === '本卦'));
  assert.ok(p.methodPlain.readings.some(r => r.key === 'moving-change'));
  const t = readTarot({ spread: 'three', seed: 20261226 });
  assert.ok(t.methodPlain.stamps.some(s => s.label === '牌阵指纹'));
  assert.ok(t.methodPlain.readings.some(r => r.key === 'tarot-pairs'));

  const web = clientCtx.run({ client: 'web' }, () => ({
    cat: methodCatalog(),
    b: paipanBazi({ year: 1995, month: 6, day: 15, hour: 9 }),
  }));
  assert.ok(web.cat.items.some(i => i.schoolNote), '网页端附流派差异说明');
  assert.ok(web.b.methodPlain.readings.some(r => r.key === 'zi-day' && r.schoolNote && r.schoolNote.includes('子初换日')));
});

test('来源分流一致性：黄历/长文/基础信息网页端放开审核边界，小程序保留', () => {
  const mini = clientCtx.run({ client: 'miniapp' }, () => ({
    today: huangliToday('2026-12-27'),
    base: huangliBase(),
    essay: essayOf(SIGN_ESSAY['白羊座']),
  }));
  const web = clientCtx.run({ client: 'web' }, () => ({
    today: huangliToday('2026-12-27'),
    base: huangliBase(),
    essay: essayOf(SIGN_ESSAY['白羊座']),
  }));

  assert.equal(mini.today.disclaimer, DISCLAIMER_LINE);
  assert.ok(mini.today.tail && mini.today.redline);
  assert.ok(['偏吉', '偏中', '偏弱'].includes(mini.today.daily.status.tier));
  assert.ok(mini.today.knowledge.some(k => /理性阅读/.test(k.title)));
  assert.ok(mini.essay.sections.some(s => /理性阅读与边界/.test(s.h)));
  assert.equal(mini.base.disclaimer, DISCLAIMER_LINE);

  assert.equal('disclaimer' in web.today, false);
  assert.equal('tail' in web.today, false);
  assert.equal('redline' in web.today, false);
  assert.ok(['上吉', '大吉', '中吉', '凶'].includes(web.today.daily.status.tier));
  assert.ok(web.today.daily.status.theme, '网页端四档状态主题不丢失');
  assert.ok(web.today.knowledge.every(k => !/理性阅读/.test(k.title)));
  assert.ok(web.essay.sections.every(s => !/理性阅读与边界/.test(s.h)));
  assert.equal(web.essay.sections.map(s => s.h[0]).join(''), '一二三四五', '网页端剔除审核节后节号顺延');
  assert.equal('disclaimer' in web.base, false);
});

test('玄门符号真相源：二十八星宿、四象、七曜与服务端历法数据同口径', () => {
  assert.equal(XINGXIU_28.length, 28);
  assert.equal(XINGXIU_28.length, XINGXIU.length);
  XINGXIU_28.forEach((x, i) => {
    assert.equal(x.name, XINGXIU[i].name);
    assert.equal(x.yao, XINGXIU[i].yao);
    assert.equal(x.beast, XINGXIU[i].beast);
    assert.equal(x.palace, XINGXIU_LORE[x.name].palace, `${x.name} 四象归属不一致`);
    assert.ok(QI_YAO[x.yao], `七曜符号缺 ${x.yao}`);
  });
  assert.equal(BAGUA.length, 8);
  assert.equal(WUXING.length, 5);
  assert.equal(TIANGAN.length, 10);
  assert.equal(DIZHI.length, 12);
  assert.equal(SI_XIANG.length, 4);
  assert.equal(LIU_SHEN.length, 6);
  assert.equal(JIU_GONG.flat().sort().join(''), '123456789');
  assert.equal(SYMBOL_GROUPS.length, 8);
});
