// 结果分享卡片唯一真相源：只提取公开摘要，绝不携带姓名、号码、出生信息、提问与 userId
import { ALL_NAV_ITEMS } from '../config/nav.js';

export const SHARE_MODULE_PATH = {
  liuyao: '/liuyao', meihua: '/meihua', bazi: '/bazi', 'bazi-match': '/bazi-match',
  'shengxiao-match': '/shengxiao?tab=match', naming: '/naming', 'name-analyze': '/name-analyze',
  number: '/number', zodiac: '/zodiac', shengxiao: '/shengxiao', mole: '/mole',
  face: '/face', palm: '/palm', blood: '/blood', hexagrams: '/hexagrams',
  ganzhi: '/ganzhi', huangli: '/huangli', mind: '/mind', dream: '/dream',
  tarot: '/tarot', liuren: '/liuren', lot: '/lot', annual: '/annual-lot',
  personality64: '/personality64?tab=64',
  ie: '/personality64?tab=ie',
};

export function shareModuleName(module) {
  if (module === 'ie') return 'I人 / E人快测';
  const path = String(SHARE_MODULE_PATH[module] || '').split('?')[0];
  return ALL_NAV_ITEMS.find(i => i.path === path)?.name || '传统文化学习查阅';
}

const clean = (v, max = 120) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const pickLines = (arr, max = 3, len = 110) => (Array.isArray(arr) ? arr : [arr])
  .map(x => clean(typeof x === 'string' ? x : x?.text || x?.baihua || x?.meaning || x?.note, len))
  .filter(Boolean).slice(0, max);

/** 将测算结果转成可公开的分享卡片；返回 null 表示结果尚不可分享 */
export function shareCardOf(module, r) {
  if (!r || typeof r !== 'object' || !SHARE_MODULE_PATH[module]) return null;
  const name = shareModuleName(module);
  let title = '', subtitle = '', badge = '', lines = [], tags = [];

  switch (module) {
    case 'liuyao': {
      const ben = r.ben || {}, bian = r.bian || {};
      title = `六爻 · ${clean(ben.fullName || ben.name, 24) || '一卦'}`;
      subtitle = `本卦 ${clean(ben.name, 12)} → 变卦 ${clean(bian.name, 12)}${r.movingPositions?.length ? ` · ${r.movingPositions.length} 爻动` : ''}`;
      badge = clean(ben.palace, 12) ? `${ben.palace}宫` : '卦象';
      lines = pickLines([ben.baihua || ben.ci, ben.xiang], 2);
      tags = (ben.keywords || []).slice(0, 3).map(x => clean(x, 16));
      break;
    }
    case 'meihua': {
      const ben = r.ben || {}, hu = r.hu || {}, bian = r.bian || {};
      title = `梅花易数 · ${clean(ben.fullName || ben.name, 24) || '一卦'}`;
      subtitle = `本卦 ${clean(ben.name, 12)} · 互卦 ${clean(hu.name, 12)} · 变卦 ${clean(bian.name, 12)}`;
      badge = clean(r.tiYongRelation, 16) || '体用合参';
      lines = pickLines([ben.baihua || ben.ci], 2);
      tags = (ben.keywords || []).slice(0, 3).map(x => clean(x, 16));
      break;
    }
    case 'bazi': {
      const dm = r.dayMaster || {}, day = (r.pillars || []).find(p => p.key === 'day');
      title = `生辰八字 · ${clean(dm.stem, 4)}${clean(dm.wuxing, 4)}日主`;
      subtitle = day ? `日柱 ${clean(day.ganZhi || day.gan + day.zhi, 12)} · 五行偏旺 ${clean(r.wuxing?.strongest, 6) || '—'}` : '四柱五行参考';
      badge = clean(r.tier, 16) || '五行参照';
      lines = pickLines([r.traditionalNote, r.methodPlain?.lead], 2);
      tags = Object.keys(r.wuxing?.percent || {}).slice(0, 3);
      break;
    }
    case 'bazi-match': {
      title = `八字合婚 · ${clean(r.relationLabel || r.relation, 24) || '四柱合参'}`;
      subtitle = `${clean(r.sceneLabel, 12) || '相处'} · 合参参考分 ${r.score ?? '—'}`;
      badge = clean(r.tier, 16) || '合参';
      lines = pickLines([r.summary, r.advice], 2);
      tags = (r.aspects || []).slice(0, 3).map(a => clean(a?.label || a?.title, 16));
      break;
    }
    case 'shengxiao-match': {
      title = `生肖配对 · ${clean(r.relationLabel || r.relation, 24) || '属相合参'}`;
      subtitle = `${clean(r.sceneLabel, 12) || '相处'} · ${clean(r.wuxingRelation, 12) || '五行参照'}`;
      badge = clean(r.tier, 16) || '合参';
      lines = pickLines([r.fit, r.advice], 2);
      tags = [clean(r.a?.name, 8), clean(r.b?.name, 8)].filter(Boolean);
      break;
    }
    case 'name-analyze': {
      // 只分享评分与结构品第，绝不泄露被分析姓名与出生信息
      title = `姓名分析 · ${r.totalScore ?? '—'} 分`;
      subtitle = clean(r.advisory?.title || r.scoreNote, 60) || '五格三才结构参照';
      badge = clean(r.totalTier, 16) || '结构参照';
      lines = pickLines([r.scoreNote, r.advisory?.text], 2);
      tags = (r.dimensions || []).slice(0, 3).map(d => clean(d?.title, 16));
      break;
    }
    case 'naming': {
      const list = (r.candidates || []).slice(0, 3);
      title = `名称创意 · ${clean(r.favorable?.note, 28) || '字号参考'}`;
      subtitle = `共 ${r.count ?? list.length} 组候选，取前三组共赏`;
      badge = clean(r.favorable?.industry || '创意', 16);
      lines = list.map(c => clean(`${c.name || ''} · ${c.meaning || c.note || ''}`, 100));
      tags = pickLines([r.industryName || r.industry], 1, 20);
      break;
    }
    case 'number': {
      // 只分享数理档位，绝不泄露原始号码
      title = `号码测评 · ${clean(r.num81?.tier, 16) || '数理参照'}`;
      subtitle = `八十一数理 · 第 ${r.num81?.number ?? '—'} 数「${clean(r.num81?.name, 20) || '—'}」`;
      badge = clean(r.tier, 16) || '数理';
      lines = pickLines([r.num81?.meaning, r.num81?.commend], 2);
      tags = (r.wuxing?.percent && Object.keys(r.wuxing.percent).slice(0, 3)) || [];
      break;
    }
    case 'lot': {
      title = `${clean(r.categoryLabel, 12) || '灵签'} · 第 ${r.no ?? '—'} 签`;
      subtitle = clean(r.poem?.join('，'), 80) || clean(r.meaning, 80);
      badge = clean(r.grade, 16) || '签等';
      lines = pickLines([r.poem?.join('，'), r.meaning], 2);
      tags = [clean(r.tier, 12), clean(r.categoryLabel, 12)].filter(Boolean);
      break;
    }
    case 'annual': {
      title = `${r.year ?? '新岁'} 专属幸运签 · 第 ${String(r.no ?? '').padStart(2, '0')} 签`;
      subtitle = `${clean(r.name, 20)} · ${clean(r.line, 80)}`;
      badge = clean(r.gradeLabel || r.grade, 16) || '年度签';
      lines = pickLines([r.poem?.join('，'), r.note?.replace(`${r.year} 小叮嘱：`, '')], 2);
      tags = [`关键词 ${clean(r.keyword, 12)}`, `幸运色 ${clean(r.luckyColor?.name, 12)}`, `幸运数字 ${r.luckyNumber ?? '—'}`].filter(Boolean);
      break;
    }
    case 'ie': {
      title = `I人 / E人快测 · ${clean(r.name, 24) || '社交电量'}`;
      subtitle = `${clean(r.tag, 16)} · ${clean(r.catchphrase, 60)}`;
      badge = clean(r.code, 10) || '社交电量';
      lines = pickLines([r.summary, r.tip], 2);
      tags = [`I ${r.iPercent ?? '—'}%`, `E ${r.ePercent ?? '—'}%`, ...(r.keywords || []).slice(0, 2)].map(x => clean(x, 18));
      break;
    }
    case 'personality64': {
      title = `六十四型人格 · ${clean(r.code, 12) || '一型'} ${clean(r.title, 16)}`;
      subtitle = `${clean(r.name, 24)} · ${clean(r.tagline, 70)}`;
      badge = clean(r.code, 12) || '人格类型';
      lines = pickLines([r.summary, r.growth], 2);
      tags = (r.keywords || []).slice(0, 3).map(x => clean(x, 16));
      break;
    }
    case 'tarot': {
      const cards = r.cards || [];
      title = `塔罗 · ${clean(r.spreadName, 20) || '牌阵'}`;
      subtitle = cards.map(c => clean(c.name, 12)).filter(Boolean).join(' · ').slice(0, 80);
      badge = clean(r.tier, 16) || '牌意';
      lines = pickLines([r.spreadFocus, r.relationSummary || r.digest], 2);
      tags = cards.slice(0, 3).flatMap(c => (c.keywords || []).slice(0, 1)).map(x => clean(x, 12));
      break;
    }
    case 'liuren': {
      title = `小六壬 · ${clean(r.palace, 16) || '落宫'}`;
      subtitle = clean(r.song, 80);
      badge = clean(r.tier, 16) || '宫位';
      lines = pickLines([r.brief, Object.values(r.fields || {})[0]], 2);
      tags = [clean(r.dir, 10), clean(r.wuxing, 10)].filter(Boolean);
      break;
    }
    case 'dream': {
      const primary = r.primary || r.entries?.[0] || {};
      title = `周公解梦 · ${clean(primary.name, 20) || '梦境意象'}`;
      subtitle = clean(primary.categoryName, 20) || '传统梦书参照';
      badge = clean(r.category, 16) || '意象';
      lines = pickLines([primary.traditional, primary.psychology], 2);
      tags = (r.entries || []).slice(0, 3).map(e => clean(e.name, 12));
      break;
    }
    case 'shengxiao': {
      title = `${clean(r.zodiac || r.name, 12) || '生肖'} · ${r.year ?? ''} 流年`;
      subtitle = clean(r.tier, 20) || '民俗流年参照';
      badge = clean(r.relation || r.tier, 16) || '流年';
      lines = pickLines([r.text || r.summary || r.meaning], 2);
      tags = pickLines([r.keyword], 1, 20);
      break;
    }
    case 'zodiac': {
      title = `星座馆 · ${clean(r.sign || r.name, 16) || '星象'}`;
      subtitle = clean(r.tip || r.date || r.range || r.scoreNote, 80);
      badge = clean(r.tier || r.element, 16) || '星象';
      lines = pickLines([r.tip || r.text || r.summary || r.growth], 2);
      tags = (r.traits || r.keywords || []).slice(0, 3).map(x => clean(x, 16));
      break;
    }
    case 'face': case 'mole': case 'palm': case 'blood': {
      const head = clean(r.feature || r.line || r.blood || r.area || r.part, 20) || name;
      title = `${name} · ${head}`;
      subtitle = clean(r.attribute, 40) || clean(r.source, 40);
      badge = clean(r.tier, 16) || '民俗参照';
      lines = pickLines([r.text || r.traditional || r.summary], 2);
      tags = (r.traits || []).slice(0, 3).map(x => clean(x, 16));
      break;
    }
    case 'huangli': {
      title = `老黄历 · ${clean(r.lunar?.label, 20) || '今日宜忌'}`;
      subtitle = clean(r.summary, 80);
      badge = clean(r.jieqi?.current?.name, 16) || '宜忌';
      lines = pickLines([r.summary, r.daily?.yi?.join('、')], 2);
      tags = (r.daily?.yi || []).slice(0, 3).map(x => clean(x, 12));
      break;
    }
    default: {
      title = `${name} · 测算结果`;
      subtitle = clean(r.scoreNote || r.tier, 80);
      badge = clean(r.tier, 16) || '文化参照';
      lines = pickLines([r.summary || r.text || r.detail], 2);
      tags = [];
    }
  }

  title = clean(title, 80) || `${name} · 测算结果`;
  subtitle = clean(subtitle, 100);
  badge = clean(badge, 20);
  lines = pickLines(lines, 4, 130);
  if (!lines.length && subtitle) lines = [subtitle];
  if (!lines.length && !title) return null;
  return { module, path: SHARE_MODULE_PATH[module], title, subtitle, badge, lines, tags: (tags || []).slice(0, 6).map(x => clean(x, 20)).filter(Boolean) };
}

/** 生成分享落地页的卡片文案（社交平台展示用，不含个人输入） */
export function shareLandingInfo(card) {
  const name = shareModuleName(card?.module);
  return {
    title: `朋友邀你同测「${name}」· ${clean(card?.title, 40)}`,
    description: `${clean(card?.badge || name, 20)} · ${clean(card?.subtitle || card?.lines?.[0] || '打开看看这份结果，也来测一测', 90)}`,
  };
}
