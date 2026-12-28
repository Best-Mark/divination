// 运行态持久化：JSON 文件 + 自愈（缺文件自动建、损坏文件自动回写、脏字段回落默认、写入原子替换）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { encrypt, decrypt, maskInputSummary } from '../compliance/privacy.js';
import { DISCLAIMER_LINE } from '../compliance/guard.js';

const DATA_DIR = process.env.DIVINATION_DATA_DIR || path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_CONFIG = {
  freeQuota: 10,
  advancedEnabled: true,
  channel: 'default',
  disclaimerVersion: 'v1',
  disclaimer: DISCLAIMER_LINE,
  banwordsEnabled: true,
  extraBanwords: [],
  // 呈现管理（后台配置，网页端生效；小程序沿用自身原生样式）
  uiLanguage: 'simplified', // simplified | traditional
  uiFont: 'default',        // default | song | kai | hei | li
  colorTheme: 'purple-vision', // purple-vision（全站默认）| default | zhiming-dark | zhiming-light | gold-festive | qingyu-mint
  uiLayout: 'vision',       // vision（顶部导航居中，默认）| classic（左侧导航分栏）
  retroEnabled: false,      // 复古呈现开关
  // 自动更新：空=使用项目内 updates/ 发布目录；无发布目录时走 GitOps（本地 HEAD vs origin/<分支>）
  updateSourceUrl: '',
  autoCheckUpdate: true,
  deployBranch: '',             // 发布分支，留空默认 main（MShop 用 release）
  deploySyncEnabled: true,      // 服务器 cron 自动上线开关（fail-open）
  deploySyncIntervalMinutes: 1, // 自动上线检查间隔（1–1440 分钟）
  // 微信公众号网页授权登录（AppSecret 只写不读，绝不回传明文）
  wxLoginEnabled: false,
  wxAppId: '',
  wxAppSecret: '',
  wxAppSecretFingerprint: '',
  wxCallbackPath: '/api/auth/wechat/callback',
  wxScope: 'snsapi_userinfo',
  // 微信内静默自动登录（snsapi_base）+ 普通浏览器公众号扫码登录（OAuth 票据桥）
  wxAutoLogin: false,
  wxQrLogin: true,
  // 本地手机号 / 邮箱验证码快捷登录：local=本地生成验证码并回显（单机自足），gateway=真实短信/邮件网关
  localLoginEnabled: true,
  localPhoneEnabled: true,
  localEmailEnabled: true,
  localCodeMode: 'local',
  // 邮件 SMTP 网关（smtpPass 只写不读，绝不回显明文）
  smtpHost: '',
  smtpPort: 465,
  smtpSecure: true,
  smtpUser: '',
  smtpPass: '',
  smtpPassFingerprint: '',
  smtpFrom: '',
  // 短信 HTTP 网关（通用 REST 模板；smsAppSecret 只写不读）
  smsEndpoint: '',
  smsMethod: 'POST',
  smsAppKey: '',
  smsAppSecret: '',
  smsAppSecretFingerprint: '',
  smsSignName: '',
  smsTemplateCode: '',
  // 按目标号码限频（防短信轰炸）：同号码冷却秒数、每日发送上限，0 = 不限
  smsRateWindowSec: 60,
  smsRateDailyMax: 10,
  // 站点管理（品牌与 SEO / 结构化数据，后台可改；域名绝不写死，canonical 默认按当前访问域名推导）
  siteName: '周易易学工具',
  siteSubtitle: '问道先问心 · 心诚方为正',
  siteSeal: '易',
  seoTitle: '周易易学线上工具 · 传统文化学习查阅',
  seoDescription: '周易易学工具，汇集六爻排盘、梅花易数、生辰八字、八字合婚、生肖配对、事业签、姻缘签、财运签、六十四型人格、姓名测算、老黄历与六十四卦文库，以传统文化学习查阅为旨，问道先问心，心诚方为正。',
  seoKeywords: '周易,易学,六爻,梅花易数,生辰八字,八字合婚,生肖配对,事业签,姻缘签,财运签,财富运,年度幸运签,专属幸运签,六十四型人格,人格测试,姓名测算,号码测评,老黄历,干支日历,六十四卦,传统文化',
  seoRobots: 'index,follow',
  seoCanonical: '', // 留空自动取当前访问域名，不写死域名
  seoOgImage: '',   // 留空不输出 og:image
  seoJsonLd: true,  // 输出 WebSite / Organization / WebPage / BreadcrumbList 结构化数据
};
const UI_LANGUAGES = new Set(['simplified', 'traditional']);
const UI_FONTS = new Set(['default', 'song', 'kai', 'hei', 'li']);
const UI_COLOR_THEMES = new Set(['default', 'zhiming-dark', 'zhiming-light', 'gold-festive', 'qingyu-mint', 'purple-vision']);
const UI_LAYOUTS = new Set(['vision', 'classic']);
const SEO_ROBOTS = new Set(['index,follow', 'index,nofollow', 'noindex,follow', 'noindex,nofollow']);
// 敏感配置只写不读：空值/掩码绝不覆盖库中旧值，__CLEAR__ 显式清除，仅留指纹
const SECRET_FIELDS = ['wxAppSecret', 'smtpPass', 'smsAppSecret'];
function cleanText(value, fallback, max) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback;
}
function cleanUrl(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.trim().slice(0, max);
  return /^(https?:\/\/|\/)/i.test(s) ? s : '';
}
const FILE_DEFAULTS = {
  'config.json': () => ({ ...DEFAULT_CONFIG }),
  'records.json': () => [],
  'stats.json': () => ({ visits: 0, moduleCounts: {}, banwordHits: [] }),
  'content.json': () => ({ hexagrams: {}, yaos: {}, templates: {}, versions: [] }),
  'users.json': () => ({ users: [], sessions: [], codes: [] }),
  'version.json': () => ({ version: '1.0.0', updatedAt: '', releaseNotes: '', history: [] }),
  'update-state.json': () => ({ status: 'idle', percent: 0, message: '', from: '', to: '', at: '', error: '' }),
  'wx-states.json': () => ({ states: [], tickets: [] }),
  'shares.json': () => ({ items: [] }),
};
const healLogs = [];
const MAX_HEAL_LOG = 50;
const MAX_SAME_LOG_PER_MIN = 3;
let healingDepth = 0;

/** 自愈进行中标记：供更新/部署模块判断，避免自愈触发更新再反过来触发自愈形成循环 */
export function isSelfHealing() { return healingDepth > 0; }

/** 记录一次服务端自愈或异常事件（限频保护，绝不抛错） */
export function logSelfHeal({ kind = 'storage', file = '', action = '', message = '' } = {}) {
  try {
    const now = Date.now();
    const last = healLogs[healLogs.length - 1];
    const sig = `${kind}|${file}|${action}|${message}`;
    if (last && last.sig === sig && now - last.ts < 3000) return;
    // 同一事件 1 分钟内最多留痕 3 次，防止失败重试刷爆日志与自愈循环
    const same = healLogs.filter(x => x.sig === sig && now - x.ts < 60000);
    if (same.length >= MAX_SAME_LOG_PER_MIN) return;
    healLogs.push({ at: new Date(now).toISOString(), kind, file, action, message, sig, ts: now });
    if (healLogs.length > MAX_HEAL_LOG) healLogs.splice(0, healLogs.length - MAX_HEAL_LOG);
  } catch {}
}

function sanitizePresentation(cfg) {
  return {
    ...cfg,
    uiLanguage: UI_LANGUAGES.has(cfg.uiLanguage) ? cfg.uiLanguage : DEFAULT_CONFIG.uiLanguage,
    uiFont: UI_FONTS.has(cfg.uiFont) ? cfg.uiFont : DEFAULT_CONFIG.uiFont,
    colorTheme: UI_COLOR_THEMES.has(cfg.colorTheme) ? cfg.colorTheme : DEFAULT_CONFIG.colorTheme,
    uiLayout: UI_LAYOUTS.has(cfg.uiLayout) ? cfg.uiLayout : DEFAULT_CONFIG.uiLayout,
    retroEnabled: typeof cfg.retroEnabled === 'boolean'
      ? cfg.retroEnabled
      : (cfg.retroEnabled === 1 || cfg.retroEnabled === '1' || cfg.retroEnabled === 'true'),
  };
}

/** 按文件类型归一化结构：返回清洗后对象及是否发生变更 */
function normalizeJson(name, data) {
  const def = FILE_DEFAULTS[name];
  if (!def) return { value: data, changed: false };
  if (name === 'config.json') {
    const merged = sanitizePresentation({ ...DEFAULT_CONFIG, ...data });
    const clean = {
      ...merged,
      freeQuota: Number.isFinite(Number(merged.freeQuota)) && Number(merged.freeQuota) >= 0 ? Number(merged.freeQuota) : DEFAULT_CONFIG.freeQuota,
      advancedEnabled: typeof merged.advancedEnabled === 'boolean' ? merged.advancedEnabled : DEFAULT_CONFIG.advancedEnabled,
      banwordsEnabled: typeof merged.banwordsEnabled === 'boolean' ? merged.banwordsEnabled : DEFAULT_CONFIG.banwordsEnabled,
      extraBanwords: Array.isArray(merged.extraBanwords) ? merged.extraBanwords.map(String) : [],
      channel: typeof merged.channel === 'string' ? merged.channel : DEFAULT_CONFIG.channel,
      disclaimer: typeof merged.disclaimer === 'string' ? merged.disclaimer : DEFAULT_CONFIG.disclaimer,
      disclaimerVersion: typeof merged.disclaimerVersion === 'string' ? merged.disclaimerVersion : DEFAULT_CONFIG.disclaimerVersion,
      updateSourceUrl: typeof merged.updateSourceUrl === 'string' ? merged.updateSourceUrl : '',
      autoCheckUpdate: typeof merged.autoCheckUpdate === 'boolean' ? merged.autoCheckUpdate : DEFAULT_CONFIG.autoCheckUpdate,
      deployBranch: typeof merged.deployBranch === 'string' ? merged.deployBranch.trim() : '',
      deploySyncEnabled: typeof merged.deploySyncEnabled === 'boolean' ? merged.deploySyncEnabled : DEFAULT_CONFIG.deploySyncEnabled,
      deploySyncIntervalMinutes: Math.min(1440, Math.max(1,
        Math.floor(Number(merged.deploySyncIntervalMinutes) || DEFAULT_CONFIG.deploySyncIntervalMinutes))),
      wxLoginEnabled: typeof merged.wxLoginEnabled === 'boolean' ? merged.wxLoginEnabled : DEFAULT_CONFIG.wxLoginEnabled,
      wxAppId: typeof merged.wxAppId === 'string' ? merged.wxAppId.trim() : '',
      wxAppSecret: typeof merged.wxAppSecret === 'string' ? merged.wxAppSecret : '',
      wxAppSecretFingerprint: typeof merged.wxAppSecretFingerprint === 'string' ? merged.wxAppSecretFingerprint : '',
      wxCallbackPath: typeof merged.wxCallbackPath === 'string' && merged.wxCallbackPath.startsWith('/')
        ? merged.wxCallbackPath : DEFAULT_CONFIG.wxCallbackPath,
      wxScope: merged.wxScope === 'snsapi_base' ? 'snsapi_base' : 'snsapi_userinfo',
      wxAutoLogin: typeof merged.wxAutoLogin === 'boolean' ? merged.wxAutoLogin : DEFAULT_CONFIG.wxAutoLogin,
      wxQrLogin: typeof merged.wxQrLogin === 'boolean' ? merged.wxQrLogin : DEFAULT_CONFIG.wxQrLogin,
      localLoginEnabled: typeof merged.localLoginEnabled === 'boolean' ? merged.localLoginEnabled : DEFAULT_CONFIG.localLoginEnabled,
      localPhoneEnabled: typeof merged.localPhoneEnabled === 'boolean' ? merged.localPhoneEnabled : DEFAULT_CONFIG.localPhoneEnabled,
      localEmailEnabled: typeof merged.localEmailEnabled === 'boolean' ? merged.localEmailEnabled : DEFAULT_CONFIG.localEmailEnabled,
      localCodeMode: merged.localCodeMode === 'gateway' ? 'gateway' : 'local',
      smtpHost: typeof merged.smtpHost === 'string' ? merged.smtpHost.trim().slice(0, 200) : '',
      smtpPort: Math.min(65535, Math.max(1, Math.floor(Number(merged.smtpPort) || DEFAULT_CONFIG.smtpPort))),
      smtpSecure: typeof merged.smtpSecure === 'boolean' ? merged.smtpSecure : (merged.smtpSecure === 1 || merged.smtpSecure === '1' || merged.smtpSecure === 'true'),
      smtpUser: typeof merged.smtpUser === 'string' ? merged.smtpUser.trim().slice(0, 200) : '',
      smtpPass: typeof merged.smtpPass === 'string' ? merged.smtpPass : '',
      smtpPassFingerprint: typeof merged.smtpPassFingerprint === 'string' ? merged.smtpPassFingerprint : '',
      smtpFrom: typeof merged.smtpFrom === 'string' ? merged.smtpFrom.trim().slice(0, 200) : '',
      smsEndpoint: typeof merged.smsEndpoint === 'string' && /^https?:\/\//i.test(merged.smsEndpoint.trim())
        ? merged.smsEndpoint.trim().slice(0, 500) : '',
      smsMethod: merged.smsMethod === 'GET' ? 'GET' : 'POST',
      smsAppKey: typeof merged.smsAppKey === 'string' ? merged.smsAppKey.trim().slice(0, 200) : '',
      smsAppSecret: typeof merged.smsAppSecret === 'string' ? merged.smsAppSecret : '',
      smsAppSecretFingerprint: typeof merged.smsAppSecretFingerprint === 'string' ? merged.smsAppSecretFingerprint : '',
      smsSignName: typeof merged.smsSignName === 'string' ? merged.smsSignName.trim().slice(0, 100) : '',
      smsTemplateCode: typeof merged.smsTemplateCode === 'string' ? merged.smsTemplateCode.trim().slice(0, 100) : '',
      smsRateWindowSec: Number.isFinite(Number(merged.smsRateWindowSec))
        ? Math.min(86400, Math.max(0, Math.floor(Number(merged.smsRateWindowSec)))) : DEFAULT_CONFIG.smsRateWindowSec,
      smsRateDailyMax: Number.isFinite(Number(merged.smsRateDailyMax))
        ? Math.min(1000, Math.max(0, Math.floor(Number(merged.smsRateDailyMax)))) : DEFAULT_CONFIG.smsRateDailyMax,
      siteName: cleanText(merged.siteName, DEFAULT_CONFIG.siteName, 40),
      siteSubtitle: cleanText(merged.siteSubtitle, DEFAULT_CONFIG.siteSubtitle, 80),
      siteSeal: cleanText(merged.siteSeal, DEFAULT_CONFIG.siteSeal, 2),
      seoTitle: cleanText(merged.seoTitle, DEFAULT_CONFIG.seoTitle, 120),
      seoDescription: cleanText(merged.seoDescription, DEFAULT_CONFIG.seoDescription, 300),
      seoKeywords: cleanText(merged.seoKeywords, DEFAULT_CONFIG.seoKeywords, 300),
      seoRobots: SEO_ROBOTS.has(merged.seoRobots) ? merged.seoRobots : DEFAULT_CONFIG.seoRobots,
      seoCanonical: cleanUrl(merged.seoCanonical, 200),
      seoOgImage: cleanUrl(merged.seoOgImage, 500),
      seoJsonLd: typeof merged.seoJsonLd === 'boolean' ? merged.seoJsonLd : DEFAULT_CONFIG.seoJsonLd,
    };
    return { value: clean, changed: JSON.stringify(clean) !== JSON.stringify(data) };
  }
  if (name === 'records.json') {
    const clean = Array.isArray(data) ? data.filter(r => r && typeof r === 'object' && r.id) : [];
    return { value: clean, changed: !Array.isArray(data) || clean.length !== data.length };
  }
  if (name === 'stats.json') {
    const clean = {
      visits: Number.isFinite(Number(data.visits)) && Number(data.visits) >= 0 ? Math.floor(Number(data.visits)) : 0,
      moduleCounts: data.moduleCounts && typeof data.moduleCounts === 'object' && !Array.isArray(data.moduleCounts) ? data.moduleCounts : {},
      banwordHits: Array.isArray(data.banwordHits) ? data.banwordHits : [],
    };
    return { value: clean, changed: JSON.stringify(clean) !== JSON.stringify(data) };
  }
  if (name === 'content.json') {
    const clean = {
      hexagrams: data.hexagrams && typeof data.hexagrams === 'object' && !Array.isArray(data.hexagrams) ? data.hexagrams : {},
      yaos: data.yaos && typeof data.yaos === 'object' && !Array.isArray(data.yaos) ? data.yaos : {},
      templates: data.templates && typeof data.templates === 'object' && !Array.isArray(data.templates) ? data.templates : {},
      versions: Array.isArray(data.versions) ? data.versions : [],
    };
    return { value: clean, changed: JSON.stringify(clean) !== JSON.stringify(data) };
  }
  if (name === 'users.json') {
    const clean = {
      users: Array.isArray(data.users) ? data.users.filter(u => u && typeof u === 'object' && u.id) : [],
      sessions: Array.isArray(data.sessions) ? data.sessions.filter(s => s && typeof s === 'object' && s.tokenHash) : [],
      codes: Array.isArray(data.codes) ? data.codes.filter(c => c && typeof c === 'object' && c.target && c.codeHash) : [],
    };
    return { value: clean, changed: !Array.isArray(data.users) || !Array.isArray(data.sessions) || !Array.isArray(data.codes)
      || clean.users.length !== data.users.length || clean.sessions.length !== data.sessions.length || clean.codes.length !== data.codes.length };
  }
  if (name === 'version.json') {
    const clean = {
      version: typeof data.version === 'string' && data.version ? data.version : '1.0.0',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
      releaseNotes: typeof data.releaseNotes === 'string' ? data.releaseNotes : '',
      history: Array.isArray(data.history) ? data.history : [],
    };
    return { value: clean, changed: JSON.stringify(clean) !== JSON.stringify(data) };
  }
  if (name === 'update-state.json') {
    const clean = {
      status: typeof data.status === 'string' ? data.status : 'idle',
      percent: Number.isFinite(Number(data.percent)) ? Math.max(0, Math.min(100, Number(data.percent))) : 0,
      message: typeof data.message === 'string' ? data.message : '',
      from: typeof data.from === 'string' ? data.from : '',
      to: typeof data.to === 'string' ? data.to : '',
      at: typeof data.at === 'string' ? data.at : '',
      error: typeof data.error === 'string' ? data.error : '',
    };
    return { value: clean, changed: JSON.stringify(clean) !== JSON.stringify(data) };
  }
  if (name === 'wx-states.json') {
    const clean = {
      states: Array.isArray(data.states) ? data.states.filter(s => s && typeof s === 'object' && s.state) : [],
      tickets: Array.isArray(data.tickets) ? data.tickets.filter(t => t && typeof t === 'object' && typeof t.ticket === 'string') : [],
    };
    return { value: clean, changed: !Array.isArray(data.states) || !Array.isArray(data.tickets)
      || clean.states.length !== data.states.length || clean.tickets.length !== data.tickets.length };
  }
  if (name === 'shares.json') {
    const cutoff = Date.now() - 90 * 24 * 3600 * 1000;
    const items = (Array.isArray(data.items) ? data.items : [])
      .filter(s => s && typeof s === 'object' && typeof s.id === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(s.id)
        && typeof s.module === 'string' && typeof s.path === 'string' && typeof s.title === 'string'
        && (!s.createdAt || Date.parse(s.createdAt) >= cutoff))
      .slice(0, 400)
      .map(s => ({
        id: s.id, module: s.module, path: s.path,
        title: String(s.title).slice(0, 80),
        subtitle: typeof s.subtitle === 'string' ? s.subtitle.slice(0, 100) : '',
        badge: typeof s.badge === 'string' ? s.badge.slice(0, 24) : '',
        lines: Array.isArray(s.lines) ? s.lines.filter(x => typeof x === 'string').slice(0, 6).map(x => x.slice(0, 140)) : [],
        tags: Array.isArray(s.tags) ? s.tags.filter(x => typeof x === 'string').slice(0, 6).map(x => x.slice(0, 24)) : [],
        createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
        views: Number.isFinite(Number(s.views)) ? Math.max(0, Number(s.views)) : 0,
      }));
    const clean = { items };
    return { value: clean, changed: !Array.isArray(data.items) || JSON.stringify(clean) !== JSON.stringify(data) };
  }
  return { value: data, changed: false };
}

function readJson(name, fallback, silent = false) {
  const file = path.join(DATA_DIR, name);
  const def = FILE_DEFAULTS[name] ? FILE_DEFAULTS[name]() : fallback;
  try {
    if (!fs.existsSync(file)) {
      writeJson(name, def);
      if (!silent) logSelfHeal({ kind: 'init', file: name, action: '自动建立缺省数据文件' });
      return structuredClone(def);
    }
    const raw = fs.readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') throw new Error('根节点非对象');
    const { value, changed } = normalizeJson(name, data);
    if (changed) {
      healingDepth++;
      try {
        writeJson(name, value);
        // 回写后校验一次：若归一化规则非幂等导致仍不一致，立即停止重试，防止「写→读→修」死循环
        let stable = true;
        try {
          const after = JSON.parse(fs.readFileSync(file, 'utf8'));
          stable = !normalizeJson(name, after).changed;
        } catch {}
        if (!stable) {
          logSelfHeal({ kind: 'storage', file: name, action: '自愈回写后仍不一致，已停止重试防止循环', message: '请检查归一化规则' });
        } else if (!silent) {
          logSelfHeal({ kind: 'storage', file: name, action: '结构自愈并回写修复' });
        }
      } finally { healingDepth--; }
    }
    return value;
  } catch (e) {
    // 文件损坏：以默认结构重建，绝不让坏文件拖垮服务
    try {
      writeJson(name, def);
      if (!silent) logSelfHeal({ kind: 'storage', file: name, action: '损坏文件已自动重建', message: String(e?.message || e) });
    } catch (writeErr) {
      if (!silent) logSelfHeal({ kind: 'storage', file: name, action: '重建失败，运行态回落内存默认', message: String(writeErr?.message || writeErr) });
    }
    return structuredClone(def);
  }
}

function writeJson(name, data) {
  const file = path.join(DATA_DIR, name);
  const tmp = file + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    try {
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
      fs.renameSync(tmp, file);
      logSelfHeal({ kind: 'storage', file: name, action: '原子写入重试成功', message: String(e?.message || e) });
    } catch (retryErr) {
      logSelfHeal({ kind: 'storage', file: name, action: '持久化失败', message: String(retryErr?.message || retryErr) });
      throw retryErr;
    }
  }
}

/** 启动即幂等自检修复：逐个校验运行态文件（重入保护，杜绝自愈触发自愈） */
export function selfHeal() {
  if (healingDepth > 0) return { ok: true, repaired: [], status: selfHealStatus(), skipped: true };
  healingDepth++;
  try {
    const before = healLogs.length;
    for (const name of Object.keys(FILE_DEFAULTS)) readJson(name, FILE_DEFAULTS[name]());
    const repaired = healLogs.slice(before)
      .filter(x => x.kind !== 'init')
      .map(({ at, file, action, message }) => ({ at, file, action, message }));
    return { ok: true, repaired, status: selfHealStatus() };
  } finally { healingDepth--; }
}

export function selfHealStatus() {
  return {
    ok: true,
    files: Object.keys(FILE_DEFAULTS).map(name => ({ name, exists: fs.existsSync(path.join(DATA_DIR, name)) })),
    repairs: healLogs.filter(x => x.kind !== 'init').length,
    recent: healLogs.slice(-8).reverse().map(({ at, kind, file, action, message }) => ({ at, kind, file, action, message })),
  };
}

export function getRawConfig() {
  return sanitizePresentation({ ...DEFAULT_CONFIG, ...readJson('config.json', DEFAULT_CONFIG) });
}
export function getConfig() {
  const cfg = getRawConfig();
  const out = { ...cfg };
  for (const field of SECRET_FIELDS) {
    const secret = cfg[field] || '';
    delete out[field];
    out[field + 'Set'] = !!secret;
    out[field + 'Fingerprint'] = secret
      ? (cfg[field + 'Fingerprint'] || crypto.createHash('sha256').update(secret).digest('hex').slice(0, 10))
      : '';
  }
  return out;
}
/** 敏感配置只写不读：空值/掩码绝不覆盖库中旧值，__CLEAR__ 显式清除 */
export function updateConfig(patch) {
  const cfg = getRawConfig();
  const p = patch && typeof patch === 'object' ? patch : {};
  const next = sanitizePresentation({ ...cfg, ...p, updatedAt: new Date().toISOString() });
  for (const field of SECRET_FIELDS) {
    delete next[field + 'Set'];
    const incoming = p[field];
    if (incoming === '__CLEAR__') {
      next[field] = '';
      next[field + 'Fingerprint'] = '';
    } else if (typeof incoming === 'string' && incoming.trim() && !/^\*+$/.test(incoming.trim())) {
      next[field] = incoming.trim();
      next[field + 'Fingerprint'] = crypto.createHash('sha256').update(next[field]).digest('hex').slice(0, 10);
    } else {
      next[field] = cfg[field] || '';
      next[field + 'Fingerprint'] = cfg[field + 'Fingerprint'] || '';
    }
  }
  writeJson('config.json', next);
  return getConfig();
}
export function getSecret(key) {
  return getRawConfig()[key] || '';
}

export function addRecord({ userId = 'guest', module, input, result, interpretVersion = '' }) {
  const records = readJson('records.json', []);
  const rec = {
    id: crypto.randomUUID(),
    userId: String(userId),
    module: String(module),
    inputSummaryEncrypted: encrypt(maskInputSummary(module, input)),
    resultSnapshot: result,
    interpretVersion,
    createdAt: new Date().toISOString(),
    synced: userId !== 'guest',
  };
  records.unshift(rec);
  writeJson('records.json', records.slice(0, 5000));
  return { id: rec.id, module: rec.module, inputSummary: decrypt(rec.inputSummaryEncrypted), createdAt: rec.createdAt, synced: rec.synced };
}

export function listRecords({ userId = 'guest', module, from, to, limit = 50 } = {}) {
  let records = readJson('records.json', []);
  records = records.filter(r => r.userId === String(userId));
  if (module) records = records.filter(r => r.module === module);
  if (from) records = records.filter(r => r.createdAt >= from);
  if (to) records = records.filter(r => r.createdAt <= to);
  return records.slice(0, Math.min(Number(limit) || 50, 500)).map(r => ({
    id: r.id, module: r.module,
    inputSummary: decrypt(r.inputSummaryEncrypted),
    resultSnapshot: r.resultSnapshot,
    interpretVersion: r.interpretVersion,
    createdAt: r.createdAt, synced: r.synced,
  }));
}

export function deleteRecord({ userId = 'guest', id }) {
  const records = readJson('records.json', []);
  const next = records.filter(r => !(r.id === id && r.userId === String(userId)));
  const removed = next.length !== records.length;
  writeJson('records.json', next);
  return removed;
}

export function clearRecords({ userId = 'guest' }) {
  const records = readJson('records.json', []);
  const next = records.filter(r => r.userId !== String(userId));
  writeJson('records.json', next);
  return records.length - next.length;
}

export function logVisit(module) {
  const stats = readJson('stats.json', { visits: 0, moduleCounts: {}, banwordHits: [] });
  stats.visits += 1;
  stats.moduleCounts[module] = (stats.moduleCounts[module] || 0) + 1;
  writeJson('stats.json', stats);
}

export function logBanwordHits(hits) {
  if (!hits || !hits.length) return;
  const stats = readJson('stats.json', { visits: 0, moduleCounts: {}, banwordHits: [] });
  stats.banwordHits.push(...hits.map(h => ({ ...h, at: new Date().toISOString() })));
  stats.banwordHits = stats.banwordHits.slice(-1000);
  writeJson('stats.json', stats);
}

export function getStats() {
  return readJson('stats.json', { visits: 0, moduleCounts: {}, banwordHits: [] });
}

// 后台内容覆盖：按卦/按爻/按模板保存文稿与版本留痕
export function getContentOverrides() {
  return readJson('content.json', { hexagrams: {}, yaos: {}, templates: {}, versions: [] });
}
export function saveContentOverride({ kind, key, text }) {
  const data = getContentOverrides();
  if (!['hexagrams', 'yaos', 'templates'].includes(kind)) throw new Error('无效内容类型');
  data[kind][key] = String(text || '');
  data.versions.push({ kind, key, at: new Date().toISOString(), length: String(text || '').length });
  data.versions = data.versions.slice(-500);
  writeJson('content.json', data);
  return data;
}

// 供用户系统与自动更新模块共享的持久化入口（同样享受自愈与原子写入）
export const readData = readJson;
export const writeData = writeJson;

// 模块加载时即执行一次幂等自检
selfHeal();
