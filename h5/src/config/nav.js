// 导航唯一真相源：PC 二级导航 / 移动底部 tabbar / 移动抽屉 共用同一份配置
// 分类按「同一门类的测算放在一起」归组：
// 易学排盘（起卦与命盘） · 姓名数字 · 相术民俗（点选不传照片） · 星象生肖 · 趣味互动 · 典籍工具
// 首页 / 历史 / 隐私 / 后台等系统功能不占测算门类，统一走顶栏与页脚功能行
export const NAV_GROUPS = [
  {
    title: '易学排盘',
    items: [
      { name: '六爻排盘', path: '/liuyao', icon: '☯', match: ['liuyao'] },
      { name: '梅花易数', path: '/meihua', icon: '✿', match: ['meihua'] },
      { name: '生辰八字', path: '/bazi', icon: '◴', match: ['bazi'] },
      { name: '八字合婚', path: '/bazi-match', icon: '◈', match: ['bazi-match'] },
    ],
  },
  {
    title: '姓名与数字',
    items: [
      { name: '名字测算', path: '/naming', icon: '名', match: ['naming', 'name-analyze'] },
      { name: '号码测评', path: '/number', icon: '№', match: ['number'] },
    ],
  },
  {
    title: '相术民俗',
    items: [
      { name: '五官面相', path: '/face', icon: '◎', match: ['face'] },
      { name: '手纹手相', path: '/palm', icon: '✋', match: ['palm'] },
      { name: '痣相解读', path: '/mole', icon: '◉', match: ['mole'] },
    ],
  },
  {
    title: '星象生肖',
    items: [
      { name: '星座馆', path: '/zodiac', icon: '♈', match: ['zodiac'] },
      { name: '血型性格', path: '/blood', icon: '🩸', match: ['blood'] },
      { name: '六十四型人格', path: '/personality64', icon: '✦', match: ['personality64'] },
      { name: '生肖流年 · 配对', path: '/shengxiao', icon: '肖', match: ['shengxiao', 'shengxiao-match'] },
    ],
  },
  {
    title: '趣味互动',
    items: [
      { name: '心有灵犀', path: '/mind', icon: '🔮', match: ['mind'] },
      { name: '周公解梦', path: '/dream', icon: '🌙', match: ['dream'] },
      { name: '塔罗牌', path: '/tarot', icon: '🃏', match: ['tarot'] },
      { name: '小六壬', path: '/liuren', icon: '☝', match: ['liuren'] },
      { name: '灵签求签', path: '/lot', icon: '🎋', match: ['lot'] },
      { name: '年度幸运签', path: '/annual-lot', icon: '✨', match: ['annual-lot'] },
    ],
  },
  {
    title: '典籍与工具',
    items: [
      { name: '老黄历 · 宜忌', path: '/huangli', icon: '📜', match: ['huangli'] },
      { name: '六十四卦文库', path: '/hexagrams', icon: '☰', match: ['hexagrams'] },
      { name: '干支日历', path: '/ganzhi', icon: '◷', match: ['ganzhi'] },
    ],
  },
];

/** 页脚功能行：历史 / 隐私 / 后台管理（仅管理员），不混入测算导航门类 */
export const UTILITY_LINKS = [
  { name: '历史记录', path: '/records', icon: '▤', match: ['records'] },
  { name: '隐私政策', path: '/privacy', icon: '◈', match: ['privacy'] },
  { name: '后台管理', path: '/admin', icon: '⚙', match: ['admin'], adminOnly: true },
];

export function visibleUtilityLinks({ isAdmin = false } = {}) {
  return UTILITY_LINKS.filter(i => !i.adminOnly || isAdmin);
}

export const MOBILE_TABS = [
  { name: '首页', path: '/', icon: '⌂', match: ['home'] },
  { name: '文库', path: '/hexagrams', icon: '☷', match: ['hexagrams', 'ganzhi'] },
  { name: '历史', path: '/records', icon: '▤', match: ['records'] },
  { name: '更多', icon: '☰', action: 'drawer' },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap(g => g.items).concat(UTILITY_LINKS);

/** 按当前账号角色过滤导航：后台入口只在 C 端管理员视图出现，普通访客看不到 B 端入口 */
export function visibleNavGroups({ isAdmin = false } = {}) {
  return NAV_GROUPS
    .map(g => ({ ...g, items: g.items.filter(i => !i.adminOnly || isAdmin) }))
    .filter(g => g.items.length);
}

// 测算页面切换动效分组：与 NAV_GROUPS 同源，避免新增页面时漏配
// rite=玄门启卷（排盘/仪式） · seal=朱印落页（姓名/相术/星象） · scroll=卷轴展页（典籍/首页） · plain=素页淡入
const TRANSITION_BY_GROUP = {
  '易学排盘': 'rite',
  '趣味互动': 'rite',
  '姓名与数字': 'seal',
  '相术民俗': 'seal',
  '星象生肖': 'seal',
  '典籍与工具': 'scroll',
};

export function transitionOf(path) {
  if (path === '/') return 'scroll';
  const item = ALL_NAV_ITEMS.find(i => i.path === path);
  if (!item) return 'plain';
  const group = NAV_GROUPS.find(g => g.items.includes(item));
  return TRANSITION_BY_GROUP[group?.title] || 'plain';
}

export function isActive(routeName, item) {
  return item.match ? item.match.includes(routeName) : false;
}

export function pageTitleOf(routeName) {
  return ALL_NAV_ITEMS.find(i => isActive(routeName, i))?.name || '传统文化学习查阅';
}
