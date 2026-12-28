// 呈现控制：语言（简繁）、字体、配色、布局、复古呈现
// 配置唯一真相源 = 服务端 /api/meta/config；启动时先用本地缓存即时绘制，再以服务端为准自愈
import { reactive } from 'vue';
import { DEFAULT_PRESENTATION, sanitizePresentation } from '../config/presentation.js';
import { toTraditional } from './trad.js';
import { apiGet } from './api.js';
import { reportHeal } from './selfHeal.js';

const CACHE_KEY = 'div_presentation';
/** PC 布局模式响应式真相源：vision=顶部导航居中 / classic=左侧导航分栏 */
export const presentation = reactive({ uiLayout: DEFAULT_PRESENTATION.uiLayout });
const SKIP_SELECTOR = '[data-notrad],script,style,input,textarea,select,option,[contenteditable="true"]';
const OBS_OPTS = { childList: true, characterData: true, subtree: true };

const origText = new WeakMap();
const origPlaceholder = new WeakMap();
const tracked = new Set();
const trackedPlaceholders = new Set();
let traditional = false;
let observer = null;
let scheduled = false;
let origTitle = null;

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_PRESENTATION;
    const parsed = JSON.parse(raw);
    const clean = sanitizePresentation(parsed);
    if (!parsed || typeof parsed !== 'object' || JSON.stringify(clean) !== JSON.stringify(parsed)) {
      writeCache(clean);
      reportHeal('presentation', '呈现缓存含脏值', '已回落默认并重写缓存');
    }
    return clean;
  } catch {
    try { localStorage.removeItem(CACHE_KEY); } catch {}
    reportHeal('presentation', '呈现缓存损坏', '已清理并回落默认呈现');
    return DEFAULT_PRESENTATION;
  }
}
function writeCache(cfg) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cfg)); } catch { /* 隐私模式忽略 */ }
}

function withPausedObserver(fn) {
  if (observer) observer.disconnect();
  try { fn(); } finally { if (observer) observer.observe(document.documentElement, OBS_OPTS); }
}

function walkText(root, visit) {
  if (!root) return;
  if (root.nodeType === 3) { visit(root); return; }
  if (root.nodeType !== 1) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (p && p.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
      return /[\u4e00-\u9fff]/.test(node.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  let n;
  while ((n = walker.nextNode())) visit(n);
}

function convertText(node) {
  if (!traditional || node.nodeType !== 3) return;
  const src = origText.has(node) ? origText.get(node) : node.data;
  const dst = toTraditional(src);
  origText.set(node, src);
  tracked.add(node);
  if (dst !== node.data) node.data = dst;
}

function convertPlaceholders(root) {
  if (!traditional || !root || !root.querySelectorAll) return;
  const els = root.querySelectorAll('[placeholder]');
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    if (el.closest(SKIP_SELECTOR)) continue;
    const src = origPlaceholder.has(el) ? origPlaceholder.get(el) : el.getAttribute('placeholder');
    origPlaceholder.set(el, src);
    trackedPlaceholders.add(el);
    const dst = toTraditional(src);
    if (dst !== src) el.setAttribute('placeholder', dst);
  }
}

function convertAll() {
  if (!document.body) return;
  withPausedObserver(() => {
    walkText(document.body, convertText);
    convertPlaceholders(document.body);
    if (origTitle === null) origTitle = document.title;
    document.title = toTraditional(origTitle);
  });
}

function restoreAll() {
  withPausedObserver(() => {
    tracked.forEach(node => {
      if (origText.has(node)) node.data = origText.get(node);
    });
    tracked.clear();
    trackedPlaceholders.forEach(el => {
      if (origPlaceholder.has(el)) el.setAttribute('placeholder', origPlaceholder.get(el));
      origPlaceholder.delete(el);
    });
    trackedPlaceholders.clear();
    if (origTitle !== null) document.title = origTitle;
    origTitle = null;
  });
}

function ensureObserver() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver(records => {
    if (!traditional || scheduled) return;
    scheduled = true;
    Promise.resolve().then(() => {
      scheduled = false;
      if (!traditional) return;
      withPausedObserver(() => {
        for (let i = 0; i < records.length; i++) {
          const r = records[i];
          if (r.type === 'characterData' && r.target.nodeType === 3) {
            origText.set(r.target, r.target.data);
            convertText(r.target);
          } else if (r.type === 'childList') {
            for (let j = 0; j < r.addedNodes.length; j++) {
              const node = r.addedNodes[j];
              walkText(node, convertText);
              convertPlaceholders(node);
            }
          }
        }
      });
    });
  });
  observer.observe(document.documentElement, OBS_OPTS);
}

function setTraditional(on) {
  if (typeof document === 'undefined') return;
  if (on === traditional) return;
  traditional = on;
  if (on) { ensureObserver(); convertAll(); }
  else { restoreAll(); }
}

/** 供 SEO 同步标题：保留繁体转换的原始基准，避免切换语言后标题回退 */
export function setBaseTitle(title) {
  if (typeof document === 'undefined') return;
  origTitle = title;
  document.title = traditional ? toTraditional(title) : title;
}

/** 结果分享落地页临时标题：随简繁呈现同步转换，路由切换后由 setBaseTitle 复位 */
export function setShareTitle(title) {
  if (typeof document === 'undefined') return;
  document.title = traditional ? toTraditional(title) : title;
}

export function applyPresentation(cfg) {
  const c = sanitizePresentation(cfg);
  writeCache(c);
  if (typeof document !== 'undefined') {
    try {
      const root = document.documentElement;
      root.setAttribute('data-lang', c.uiLanguage);
      root.setAttribute('data-font', c.uiFont);
      root.setAttribute('data-color-theme', c.colorTheme);
      root.setAttribute('data-layout', c.uiLayout);
      presentation.uiLayout = c.uiLayout;
      root.setAttribute('data-retro', c.retroEnabled ? '1' : '0');
      setTraditional(c.uiLanguage === 'traditional');
    } catch (e) {
      reportHeal('presentation', `呈现应用异常 ${e?.message || e}`, '已保留默认呈现，其余功能继续可用');
    }
  }
  return c;
}

export function initPresentation() {
  const local = applyPresentation(readCache());
  return apiGet('/api/meta/config')
    .then(cfg => applyPresentation(cfg))
    .catch(() => {
      reportHeal('presentation', '服务端呈现配置拉取失败', '已回落本地缓存呈现并继续运行');
      return applyPresentation(local);
    });
}
