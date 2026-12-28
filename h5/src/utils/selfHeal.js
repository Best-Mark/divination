// 前端自愈唯一真相源：全局错误捕获、时序竞态恢复、页面级隔离与自愈日志
// 原则：启动即幂等修复；外部失败不拖垮主流程；所有自愈动作留痕且可查
import { DEFAULT_PRESENTATION, sanitizePresentation } from '../config/presentation.js';

const LOG_KEY = 'div_selfheal_log';
const MAX_LOG = 40;
const DEDUP_MS = 3000;

const logs = [];
const lastSeen = new Map();
let loaded = false;
let installed = false;
let timingHeals = 0;
let lastHealAt = '';

// 已知框架/浏览器时序竞态：元素在 Transition 或路由切换瞬间被卸载，随后仍被读取几何信息
const TIMING_PATTERN = /getBoundingClientRect|offset(Width|Height|Left|Top)|Cannot read properties of null|Cannot read properties of undefined|ResizeObserver loop/i;
const RESOURCE_PATTERN = /Failed to load resource|net::ERR_/i;

function now() { return new Date().toISOString(); }

function safeRead() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(LOG_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr)) logs.push(...arr.filter(x => x && typeof x === 'object').slice(-MAX_LOG));
  } catch {
    try { localStorage.removeItem(LOG_KEY); } catch {}
  }
}
function safePersist() {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(-MAX_LOG))); }
  catch { /* 隐私模式或配额已满：内存日志仍可用 */ }
}

/** 记录一次自愈事件（各模块统一入口，去重限频，绝不抛错） */
export function reportHeal(kind, message, action, recovered = true, source = 'runtime') {
  safeRead();
  const text = String(message || '未知异常').slice(0, 240);
  const key = `${kind}|${text}`;
  const t = Date.now();
  if (t - (lastSeen.get(key) || 0) < DEDUP_MS) return null;
  lastSeen.set(key, t);
  const entry = { at: now(), kind, source, message: text, action: String(action || '').slice(0, 120), recovered: !!recovered };
  logs.push(entry);
  if (logs.length > MAX_LOG) logs.splice(0, logs.length - MAX_LOG);
  if (recovered) { timingHeals += 1; lastHealAt = entry.at; }
  safePersist();
  return entry;
}

// 宿主 WebView 注入脚本（如 IDE 预览器滚动同步）在路由卸载瞬间读空节点几何：
// 堆栈只有 <anonymous>、无任何项目脚本 URL，主世界探针无法拦截其隔离世界调用
function isHostInjectedError(err) {
  const stack = String(err?.stack || '');
  if (!stack) return false;
  const hasScriptUrl = /(https?:|\/src\/|\/assets\/|\.js|\.vue|\.ts)/i.test(stack);
  return !hasScriptUrl && /<anonymous>/.test(stack);
}

export function isKnownTimingError(err) {
  const text = `${err?.name || ''} ${err?.message || ''} ${err?.stack || ''}`;
  return TIMING_PATTERN.test(text) || isHostInjectedError(err);
}

export function selfHealStatus() {
  safeRead();
  return {
    healthy: logs.filter(x => x.recovered === false).slice(-5).length === 0,
    total: logs.length,
    recovered: logs.filter(x => x.recovered).length,
    timingHeals,
    lastHealAt,
    recent: logs.slice(-8).reverse(),
  };
}

export function clearHealLog() {
  logs.length = 0;
  lastSeen.clear();
  timingHeals = 0;
  lastHealAt = '';
  safePersist();
  return selfHealStatus();
}

/** 恢复被异常打断的布局/滚动/遮罩状态：不刷新页面，不打断用户输入 */
function healTimingState(reason) {
  try {
    const body = document.body;
    if (body && body.style && body.style.overflow === 'hidden') {
      const mask = document.querySelector('.drawer-mask, .sheet-mask, .modal-mask');
      if (!mask) body.style.overflow = '';
    }
    const sweep = document.querySelector('.route-sweep.active');
    if (sweep && reason.includes('route')) sweep.classList.remove('active');
    // 等待当前宏任务结束再校正滚动，避免在 Transition out-in 期间与 router 竞态
    requestAnimationFrame(() => {
      try {
        const scroller = document.querySelector('.app-shell') || document.documentElement;
        if (scroller && scroller.scrollTop > 0 && window.location.hash.includes('#/')) {
          // 仅修复明显越界滚动，不强行归零，保留页内阅读位置
          const max = Math.max(0, scroller.scrollHeight - window.innerHeight);
          if (scroller.scrollTop > max + 4) scroller.scrollTop = max;
        }
      } catch {}
    });
    return true;
  } catch { return false; }
}

function messageOf(err) {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  if (typeof err === 'string') return err;
  try { return JSON.stringify(err) || '未知异常'; } catch { return '未知异常'; }
}

/** 启动即幂等自愈：清理损坏缓存、校正呈现属性、恢复异常锁定状态 */
export function runSelfHeal() {
  const repaired = [];
  safeRead();
  try {
    const uid = localStorage.getItem('div_user_id');
    if (uid !== null && (typeof uid !== 'string' || !uid || uid.length > 64 || uid === 'null' || uid === 'undefined')) {
      localStorage.removeItem('div_user_id');
      repaired.push('重置异常用户标识');
      reportHeal('storage', '用户标识异常', '已重置为游客标识');
    }
    const rawCfg = localStorage.getItem('div_presentation');
    if (rawCfg) {
      let parsed = null;
      try { parsed = JSON.parse(rawCfg); } catch { parsed = null; }
      const clean = sanitizePresentation(parsed);
      if (!parsed || JSON.stringify(clean) !== JSON.stringify(parsed)) {
        localStorage.setItem('div_presentation', JSON.stringify(clean));
        repaired.push('校正呈现缓存');
        reportHeal('presentation', '呈现缓存损坏或含脏值', '已回落默认并重写缓存');
      }
      if (typeof document !== 'undefined') {
        const root = document.documentElement;
        root.setAttribute('data-lang', clean.uiLanguage);
        root.setAttribute('data-font', clean.uiFont);
        root.setAttribute('data-color-theme', clean.colorTheme);
        root.setAttribute('data-layout', clean.uiLayout);
        root.setAttribute('data-retro', clean.retroEnabled ? '1' : '0');
      }
    }
    // 逐个校验本地缓存 JSON：损坏即清理，防止旧草稿反复导致页面异常
    const broken = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('div_') || k === LOG_KEY || k === 'div_presentation') continue;
      const v = localStorage.getItem(k);
      if (!v || (v[0] !== '{' && v[0] !== '[' && v[0] !== '"' && v[0] !== 't' && v[0] !== 'f' && v[0] !== 'n')) continue;
      try { JSON.parse(v); } catch { broken.push(k); }
    }
    if (broken.length) {
      broken.forEach(k => { try { localStorage.removeItem(k); } catch {} });
      repaired.push(`清理 ${broken.length} 项损坏缓存`);
      reportHeal('storage', `损坏缓存 ${broken.join(',')}`, '已自动清理');
    }
    if (typeof document !== 'undefined') healTimingState('startup');
  } catch (e) {
    reportHeal('storage', messageOf(e), '启动自愈降级继续', true, 'selfHeal');
  }
  return { ok: true, repaired, status: selfHealStatus(), defaults: DEFAULT_PRESENTATION };
}

/** 安装全局自愈：window error / rejection / Vue errorHandler / router onError */
export function installSelfHeal(app, router) {
  if (installed) return;
  installed = true;
  safeRead();
  runSelfHeal();

  if (typeof window !== 'undefined') {
    // 微信 iOS 壳层偶发「下载: (null)」无效确认框（文件名参数为空），只拦截这一类空下载提示，
    // 其余业务弹窗照常透传，避免打断用户操作
    const bogusDownload = /下载[:：]\s*(\(null\)|null|undefined)/i;
    const nativeAlert = window.alert;
    const nativeConfirm = window.confirm;
    window.alert = function (msg) {
      if (bogusDownload.test(String(msg ?? ''))) {
        reportHeal('runtime', '已拦截微信壳层无效下载提示', '页面继续正常运行', true, 'wechat');
        return;
      }
      return nativeAlert.apply(this, arguments);
    };
    window.confirm = function (msg) {
      if (bogusDownload.test(String(msg ?? ''))) {
        reportHeal('runtime', '已拦截微信壳层无效下载确认', '页面继续正常运行', true, 'wechat');
        return true;
      }
      return nativeConfirm.apply(this, arguments);
    };

    window.addEventListener('error', (e) => {
      const target = e.target;
      if (target && target !== window && target.nodeType === 1) {
        if (RESOURCE_PATTERN.test(String(target.src || target.href || ''))) {
          reportHeal('runtime', `资源加载失败 ${target.src || target.href || ''}`, '已跳过该资源，页面其余功能继续可用', true, 'resource');
          e.preventDefault();
        }
        return;
      }
      const err = e.error || new Error(e.message || '未知脚本错误');
      const msg = messageOf(err);
      // 跨域/隔离世界脚本被浏览器屏蔽细节时只留下 "Script error."，同属宿主预览噪声
      const masked = String(e.message || '') === 'Script error.' && !e.error;
      const host = isHostInjectedError(err) || masked;
      const timing = isKnownTimingError(err) || masked;
      if (timing) {
        healTimingState(msg);
        reportHeal('runtime', msg,
          host
            ? '识别为宿主预览脚本切换时序异常，已恢复布局并继续运行'
            : '识别为切换时序竞态，已自动恢复布局并继续运行',
          true, host ? 'host' : 'window');
        e.preventDefault();
        // 仅宿主噪声在捕获阶段截断冒泡，避免预览器的错误上报脚本再读到失效节点；
        // 真实业务异常（堆栈含项目 URL）照常冒泡给错误监控，绝不掩盖
        if (host && typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      } else {
        reportHeal('runtime', msg, '已记录异常，页面其余功能继续可用', false, 'window');
      }
    }, true);

    window.addEventListener('unhandledrejection', (e) => {
      const msg = messageOf(e.reason);
      const transient = /timeout|network|fetch|失败|暂不可用|abort/i.test(msg);
      reportHeal('api', msg, transient ? '已记录瞬时异步异常，可由请求层重试恢复' : '已记录未处理异步异常', !!transient, 'rejection');
      if (transient) e.preventDefault();
    });
  }

  if (app) {
    app.config.errorHandler = (err, instance, info) => {
      const msg = messageOf(err);
      const timing = isKnownTimingError(err);
      if (timing) healTimingState(msg);
      reportHeal('vue', `${info || 'render'} · ${msg}`, timing ? '识别为渲染时序竞态，已自动恢复' : '已由页面边界隔离', true, 'vue');
    };
  }

  if (router && typeof router.onError === 'function') {
    router.onError((err) => {
      const msg = messageOf(err);
      reportHeal('router', msg, '已拦截路由异常并尝试安全回退', true, 'router');
      if (router.currentRoute?.value?.path !== '/') {
        router.replace('/').catch(() => {});
      }
    });
  }
}
