// 站点管理与 SEO 唯一真相源：与服务端 DEFAULT_CONFIG 同口径，域名绝不写死
import { ALL_NAV_ITEMS, NAV_GROUPS } from './nav.js';

export const DEFAULT_SITE = {
  siteName: '周易易学工具',
  siteSubtitle: '问道先问心 · 心诚方为正',
  siteSeal: '易',
  seoTitle: '周易易学线上工具 · 传统文化学习查阅',
  seoDescription: '周易易学工具，汇集六爻排盘、梅花易数、生辰八字、八字合婚、生肖配对、事业签、姻缘签、财运签、六十四型人格、姓名测算、老黄历与六十四卦文库，以传统文化学习查阅为旨，问道先问心，心诚方为正。',
  seoKeywords: '周易,易学,六爻,梅花易数,生辰八字,八字合婚,生肖配对,事业签,姻缘签,财运签,财富运,年度幸运签,专属幸运签,六十四型人格,人格测试,姓名测算,号码测评,老黄历,干支日历,六十四卦,传统文化',
  seoRobots: 'index,follow',
  seoCanonical: '',
  seoOgImage: '',
  seoJsonLd: true,
};

export const ROBOTS_OPTIONS = [
  { value: 'index,follow', label: '允许收录并跟踪链接（推荐）' },
  { value: 'index,nofollow', label: '允许收录，不跟踪链接' },
  { value: 'noindex,follow', label: '不收录，但跟踪链接' },
  { value: 'noindex,nofollow', label: '不收录，不跟踪链接' },
];

export const SEO_FIELDS = [
  'siteName', 'siteSubtitle', 'siteSeal', 'seoTitle', 'seoDescription',
  'seoKeywords', 'seoRobots', 'seoCanonical', 'seoOgImage', 'seoJsonLd',
];

const ROBOTS_SET = new Set(ROBOTS_OPTIONS.map(o => o.value));
const NOINDEX_PATHS = new Set(['/admin', '/login']);

function cleanText(value, fallback, max) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback;
}
function cleanUrl(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.trim().slice(0, max);
  return /^(https?:\/\/|\/)/i.test(s) ? s : '';
}

export function sanitizeSite(cfg) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  return {
    siteName: cleanText(c.siteName, DEFAULT_SITE.siteName, 40),
    siteSubtitle: cleanText(c.siteSubtitle, DEFAULT_SITE.siteSubtitle, 80),
    siteSeal: cleanText(c.siteSeal, DEFAULT_SITE.siteSeal, 2),
    seoTitle: cleanText(c.seoTitle, DEFAULT_SITE.seoTitle, 120),
    seoDescription: cleanText(c.seoDescription, DEFAULT_SITE.seoDescription, 300),
    seoKeywords: cleanText(c.seoKeywords, DEFAULT_SITE.seoKeywords, 300),
    seoRobots: ROBOTS_SET.has(c.seoRobots) ? c.seoRobots : DEFAULT_SITE.seoRobots,
    seoCanonical: cleanUrl(c.seoCanonical, 200),
    seoOgImage: cleanUrl(c.seoOgImage, 500),
    seoJsonLd: typeof c.seoJsonLd === 'boolean' ? c.seoJsonLd : DEFAULT_SITE.seoJsonLd,
  };
}

export function moduleOf(path) {
  return ALL_NAV_ITEMS.find(i => i.path === path) || null;
}

export function titleOf(c, path) {
  const base = c.seoTitle || `${c.siteName} · 传统文化学习查阅`;
  if (!path || path === '/') return base;
  const item = moduleOf(path);
  return item ? `${item.name} · ${base}` : base;
}

export function descriptionOf(c, path) {
  const item = moduleOf(path);
  if (!item) return c.seoDescription;
  return `${item.name}：${c.seoDescription}`.slice(0, 300);
}

export function canonicalOf(c, origin, pathname) {
  if (c.seoCanonical) return c.seoCanonical;
  return origin ? `${origin}${pathname || '/'}` : '';
}

export function robotsOf(c, path) {
  // 用户分享卡片属于动态内容，不进搜索引擎收录索引，避免垃圾页与隐私外泄
  return NOINDEX_PATHS.has(path) || String(path || '').startsWith('/share/') ? 'noindex,nofollow' : c.seoRobots;
}

/** 结构化数据（JSON-LD）：组织 + 网站 + 当前页 + 面包屑，按当前访问域名动态推导 */
export function structuredDataOf(c, path, origin) {
  const base = canonicalOf(c, origin, '/').replace(/\/+$/, '');
  const pageUrl = base ? `${base}/#${path || '/'}` : '';
  const org = { '@type': 'Organization', name: c.siteName };
  if (base) { org['@id'] = `${base}/#organization`; org.url = base; }

  const webSite = {
    '@type': 'WebSite',
    name: c.siteName,
    description: c.seoDescription,
    inLanguage: 'zh-CN',
    publisher: base ? { '@id': `${base}/#organization` } : { '@type': 'Organization', name: c.siteName },
  };
  if (base) { webSite['@id'] = `${base}/#website`; webSite.url = base; }

  const page = {
    '@type': 'WebPage',
    name: titleOf(c, path),
    description: descriptionOf(c, path),
    isPartOf: base ? { '@id': `${base}/#website` } : { '@type': 'WebSite', name: c.siteName },
  };
  if (pageUrl) page.url = pageUrl;

  const crumbs = [{ name: '首页', url: base ? `${base}/#/` : '' }];
  const item = moduleOf(path);
  if (item) {
    const group = NAV_GROUPS.find(g => g.items.includes(item));
    if (group) crumbs.push({ name: group.title, url: '' });
    crumbs.push({ name: item.name, url: pageUrl });
  }
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((cr, i) => {
      const node = { '@type': 'ListItem', position: i + 1, name: cr.name };
      if (cr.url) node.item = cr.url;
      return node;
    }),
  };
  return { '@context': 'https://schema.org', '@graph': [org, webSite, page, breadcrumb] };
}

export function faviconOf(seal) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#a63a2a"/><text x="32" y="46" text-anchor="middle" font-size="38" fill="#fff" font-family="serif">${String(seal || '易').replace(/[<>&"']/g, '')}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 分享封面图：后台自定义优先，留空自动用内置玄门封面（按当前域名推导，绝不写死） */
export function shareImageOf(c, origin, pathname = '/') {
  if (c.seoOgImage) {
    return /^https?:\/\//i.test(c.seoOgImage)
      ? c.seoOgImage
      : (origin ? origin + c.seoOgImage : c.seoOgImage);
  }
  const base = origin ? new URL('.', origin + (pathname || '/')).href.replace(/\/+$/, '') : '';
  return base ? `${base}/og-cover.png` : 'og-cover.png';
}

/** 分享卡片唯一真相源：OG / Twitter / 微信 JS-SDK 共用同一套标题、描述、封面、链接 */
export function shareInfoOf(c, path, origin, pathname = '/') {
  const base = canonicalOf(c, origin, '/').replace(/\/+$/, '');
  return {
    title: titleOf(c, path),
    description: descriptionOf(c, path),
    image: shareImageOf(c, origin, pathname),
    link: base ? `${base}/#${path || '/'}` : '',
    siteName: c.siteName,
  };
}
