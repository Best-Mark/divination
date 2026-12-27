// 站点身份与 SEO 头部唯一真相源：缓存先行即时绘制，服务端 /api/meta/config 为准自愈
import { reactive } from 'vue';
import {
  DEFAULT_SITE, SEO_FIELDS, sanitizeSite, titleOf, descriptionOf,
  canonicalOf, robotsOf, structuredDataOf, faviconOf, shareInfoOf, shareImageOf,
} from '../config/site.js';
import { setBaseTitle } from './presentation.js';
import { syncWechatShare } from './share.js';
import { apiGet } from './api.js';
import { reportHeal } from './selfHeal.js';

const CACHE_KEY = 'div_site_config';
const JSONLD_ID = 'div-jsonld';
export const site = reactive({ ...DEFAULT_SITE });
let lastRoute = { path: '/' };

function pick(cfg) {
  const c = sanitizeSite(cfg);
  const out = {};
  SEO_FIELDS.forEach(k => { out[k] = c[k]; });
  return out;
}
function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_SITE;
    const parsed = JSON.parse(raw);
    const clean = pick(parsed);
    if (!parsed || typeof parsed !== 'object' || JSON.stringify(clean) !== JSON.stringify(parsed)) {
      writeCache(clean);
      reportHeal('site', '站点配置缓存含脏值', '已回落默认并重写缓存');
    }
    return clean;
  } catch {
    try { localStorage.removeItem(CACHE_KEY); } catch {}
    reportHeal('site', '站点配置缓存损坏', '已清理并回落默认站点信息');
    return DEFAULT_SITE;
  }
}
function writeCache(cfg) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cfg)); } catch { /* 隐私模式忽略 */ }
}
function setMeta(attr, key, content) {
  if (typeof document === 'undefined' || !content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}
function setCanonical(href) {
  if (typeof document === 'undefined' || !href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}
function setFavicon(seal) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="icon"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'icon');
    el.setAttribute('type', 'image/svg+xml');
    document.head.appendChild(el);
  }
  el.setAttribute('href', faviconOf(seal));
}
function setJsonLd(data) {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(JSONLD_ID);
  if (!data) {
    if (el) el.parentNode.removeChild(el);
    return;
  }
  if (!el) {
    el = document.createElement('script');
    el.id = JSONLD_ID;
    el.setAttribute('type', 'application/ld+json');
    document.head.appendChild(el);
  }
  // 转义 <，防止配置内容闭合 script 标签
  el.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
}

/** 同步当前路由对应的 title / meta / canonical / OG / JSON-LD */
export function syncSiteRoute(route) {
  if (typeof document === 'undefined') return;
  lastRoute = route && typeof route === 'object' ? route : { path: '/' };
  const path = lastRoute.path || '/';
  const c = sanitizeSite(site);
  const origin = location.origin || '';
  const title = titleOf(c, path);
  const desc = descriptionOf(c, path);
  const canonical = canonicalOf(c, origin, location.pathname);
  const robots = robotsOf(c, path);
  const noindex = robots.indexOf('noindex') === 0;

  setBaseTitle(title);
  setMeta('name', 'description', desc);
  setMeta('name', 'keywords', c.seoKeywords);
  setMeta('name', 'robots', robots);
  setCanonical(canonical);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:site_name', c.siteName);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', canonical);
  const share = shareInfoOf(c, path, origin, location.pathname);
  setMeta('property', 'og:image', share.image);
  setMeta('property', 'og:image:width', '1200');
  setMeta('property', 'og:image:height', '630');
  setMeta('property', 'og:image:alt', c.siteName);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', share.image);
  setFavicon(c.siteSeal);
  setJsonLd(c.seoJsonLd && !noindex ? structuredDataOf(c, path, origin) : null);
  syncWechatShare(noindex ? null : share);
}

/** 结果分享态：临时覆盖当前页的社交卡片标题/描述/链接，路由切换后由 syncSiteRoute 自动复位 */
export function syncShareCard(info) {
  if (typeof document === 'undefined' || !info || !info.link) return;
  const c = sanitizeSite(site);
  const title = String(info.title || '').trim().slice(0, 120);
  const desc = String(info.description || '').trim().slice(0, 200);
  if (title) {
    setMeta('property', 'og:title', title);
    setMeta('name', 'twitter:title', title);
  }
  if (desc) {
    setMeta('property', 'og:description', desc);
    setMeta('name', 'twitter:description', desc);
  }
  setMeta('property', 'og:url', info.link);
  syncWechatShare({
    title: title || titleOf(c, lastRoute.path || '/'),
    description: desc || descriptionOf(c, lastRoute.path || '/'),
    link: info.link,
    image: shareImageOf(c, location.origin, location.pathname),
  });
}

/** 应用服务端配置（后台保存后也直接调用本函数即时生效） */
export function applySite(cfg) {
  const c = pick(cfg);
  Object.assign(site, c);
  writeCache(c);
  syncSiteRoute(lastRoute);
  return c;
}

export function initSite() {
  applySite(readCache());
  return apiGet('/api/meta/config')
    .then(cfg => applySite(cfg))
    .catch(() => {
      reportHeal('site', '服务端站点与 SEO 配置拉取失败', '已回落本地缓存并继续运行');
      return pick(site);
    });
}
