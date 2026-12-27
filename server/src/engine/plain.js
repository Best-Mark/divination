// 白话解卦引擎：把装卦结果翻成通俗易懂的分段解读（纯函数、确定性、合规收口）
// 与七层解读同源数据，但不用「用神/世应/旺衰/旬空」等术语堆砌，大白话讲清「这卦说什么、怎么参考」
import { TRIGRAM_PLAIN, QUESTION_PLAIN, PLAIN_ADVICE, TERM_GLOSSARY, PLAIN_TAIL } from '../data/plain.js';
import { YONGSHEN } from '../data/nagjia.js';
import { getYao } from '../data/yao.js';
import { attachCompliance, sanitizeText, toTier, SCORE_NOTE, DISCLAIMER_LINE } from '../compliance/guard.js';
import { methodPlainOf } from './methodPlain.js';

const clean = s => sanitizeText(s).text;
const stripDot = s => String(s || '').replace(/[。；;]+$/, '').trim();
const YAO_NAMES = ['初', '二', '三', '四', '五', '上'];

/**
 * 白话解卦：输入装卦结果（castLiuyao / zhuangGua 的返回值），输出通俗分段
 * 无随机源，同输入同输出
 */
export function plainExplain(gua, { question = '' } = {}) {
  const ben = gua.ben, bian = gua.bian;
  const up = TRIGRAM_PLAIN[ben.upper] || { pic: ben.upper, plain: '', hint: '' };
  const low = TRIGRAM_PLAIN[ben.lower] || { pic: ben.lower, plain: '', hint: '' };
  const kind = QUESTION_PLAIN[gua.questionType] || QUESTION_PLAIN.general;
  const yongshenInfo = YONGSHEN[gua.questionType] || YONGSHEN.general;
  const seed = ben.order * 13 + gua.movingPositions.reduce((a, b) => a + b, 0) + String(question || '').length;

  // 1. 一句话看懂
  const headline = `这一卦是「${ben.fullName}」，用大白话说，重点是：${ben.baihua} 传统上把它概括为「${ben.keywords.join('、')}」。`;

  // 2. 打个比方（上下卦自然意象）
  const metaphor = `把它想成一幅画面：上面是「${up.pic}」（${up.plain}），下面是「${low.pic}」（${low.plain}），也就是「${up.pic}在${low.pic}之上」。传统上借这个画面提醒：${up.hint}；${low.hint}。`;

  // 3. 放到你问的事上（不用「用神取象」术语）
  const qText = ben.questions?.[gua.questionType] || ben.questions?.general || '';
  const tendency = ben.tendency === '偏吉' ? '顺势而为、宜大方接住眼前的助力' : ben.tendency === '偏弱' ? '先蓄力养底、把根基攒厚再往前' : '稳步铺陈、按自己的节奏从容推进';
  const aboutQuestion = `关于「${kind}」，传统说法里这一卦的参考倾向是${tendency}；古人看这类事，主要提醒的是「${stripDot(ben.baihua)}」。${qText ? `对照原文，大致是：${stripDot(qText)}。` : ''}卦象说的是当下节奏，不是结局；主动权一直握在你手里，这份参考只是陪你更从容地看清自己已经拥有的力量。`;

  // 4. 动爻在说什么 / 变卦的变化
  let movingText, changeText;
  if (gua.isStatic) {
    movingText = '这一卦六爻都没动（叫「静卦」），传统上不额外看变化，主要读本卦本身的意思就行。';
    changeText = '因为没有动爻，也就没有「变卦」，重点仍落在「' + ben.name + '」这一卦上。';
  } else {
    const details = gua.movingPositions.map(pos => {
      const y = getYao(ben.order, pos);
      const label = `第${YAO_NAMES[pos - 1]}爻`;
      if (!y) return `${label}：该爻辞暂未收录`;
      return `${label}可以这样读：${stripDot(y.reader || y.baihua || y.text)}`;
    }).join('；');
    movingText = `这一卦里有 ${gua.movingPositions.length} 处「动爻」（第 ${gua.movingPositions.join('、')} 爻），传统上把动爻当成最需要留意的变量：${details}。`;
    changeText = `因为有动爻，卦会从「${ben.name}」变成「${bian.name}」。通俗地看，是从「${stripDot(ben.baihua)}」转到「${stripDot(bian.baihua)}」，可以理解为关注点有了新的走向，供参考。`;
  }

  // 5. 可以怎么安排（大白话建议：结合本卦关键词、动爻与变卦，而非只从通用话术里取）
  const firstKw = ben.keywords?.[0] || ben.name;
  const bianKw = bian.keywords?.[0] || bian.name;
  const specific = [
    `先围绕「${firstKw}」清点手头最该推进的一件事，别一次铺得太开`,
    `从「${ben.name}」往「${bian.name}」走，可顺带看看「${bianKw}」这一层提醒`,
    gua.isStatic ? '静卦不急着大动，先把眼前节奏稳住' : `第${gua.movingPositions[0]}爻一动，相关细节宜再确认一次`,
  ];
  const advice = [
    stripDot(specific[seed % specific.length]),
    stripDot(PLAIN_ADVICE[(seed + 4) % PLAIN_ADVICE.length]),
    stripDot(specific[(seed + 1) % specific.length]),
  ];

  const sections = [
    { key: 'headline', title: '一句话看懂', text: headline },
    { key: 'metaphor', title: '打个比方', text: metaphor },
    { key: 'question', title: '放到你问的事上', text: aboutQuestion },
    { key: 'moving', title: '动爻在提示什么', text: movingText },
    { key: 'change', title: '前后有什么变化', text: changeText },
    { key: 'advice', title: '可以怎么安排', text: advice.map((a, i) => `${i + 1}. ${a}`).join('\n') },
  ].map(s => ({ ...s, text: clean(s.text) }));

  // 术语小抄：把所有常见排盘词翻成大白话，帮用户读懂专业版
  const glossary = Object.entries(TERM_GLOSSARY)
    .filter(([k]) => ['本卦', '变卦', '动爻', '静卦', '世爻', '应爻', '用神', '旬空', '旺衰', '六亲', '卦宫'].includes(k))
    .map(([k, v]) => ({ term: k, text: clean(v) }));

  const score = ben.tendency === '偏吉' ? 78 : ben.tendency === '偏弱' ? 43 : 60;
  const methodPlain = methodPlainOf('liuyao', [
    { label: '本卦', value: ben.fullName },
    { label: '变卦', value: bian.fullName },
    { label: '动爻', value: gua.isStatic ? '无（静卦）' : `第 ${gua.movingPositions.join('、')} 爻` },
    { label: '所问之类', value: kind },
  ]);
  const allText = sections.map(s => s.text).join('\n') + glossary.map(g => g.text).join('\n')
    + methodPlain.readings.map(r => r.plain + r.rule).join('\n') + methodPlain.closing + PLAIN_TAIL;
  const hits = sanitizeText(allText).hits;

  return attachCompliance({
    benName: ben.name, fullName: ben.fullName, bianName: bian.name,
    isStatic: gua.isStatic, questionType: gua.questionType, questionLabel: kind,
    sections, glossary, methodPlain,
    yongshenPlain: clean(`按所问的「${kind}」，传统上会重点看「${yongshenInfo.yongshen}」这一类（术语叫「用神」），${yongshenInfo.note || ''}`.trim()),
    score, tier: toTier(score), scoreNote: `${SCORE_NOTE} ${score}`,
    tail: PLAIN_TAIL,
    banwordHits: hits.length,
  });
}
