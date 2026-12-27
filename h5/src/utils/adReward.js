// 多类型广告自适应适配层：统一封装 H5 广告联盟 / 微信小程序流量主 / 本地文化短片演示
//
// 广告类型：
//   rewarded    激励视频 —— 唯一可用于发放「进阶注解包」权益的类型，且必须完整观看
//   banner      横幅广告 —— 仅展示，不发放任何权益
//   interstitial 插屏广告 —— 仅展示，不发放任何权益
//   feed        信息流 / 原生模板广告 —— 仅展示，不发放任何权益
//
// 合规红线：仅激励视频完整观看可解锁「进阶注解包」（古籍原文与白话对照）；
//          吉凶结论、三档分数、签等、排盘结果始终免费，任何广告类型都不得作为解锁条件。
// 凭据与广告位 ID 由运营方注入，源码零写死。

export const AD_TYPES = Object.freeze({
  REWARDED: 'rewarded',
  BANNER: 'banner',
  INTERSTITIAL: 'interstitial',
  FEED: 'feed',
});

export const UNLOCK_KEYS = Object.freeze({
  ANNOTATION_PACK: 'annotation-pack',
});

const PREFIX = 'divination_unlock_v1_';

export function isUnlocked(key) {
  try { return localStorage.getItem(PREFIX + key) === '1'; }
  catch { return false; }
}

export function markUnlocked(key) {
  try { localStorage.setItem(PREFIX + key, '1'); }
  catch {}
}

/** 发放权益白名单：仅激励视频完整观看可发放 */
export function canGrantByAdType(type) {
  return type === AD_TYPES.REWARDED;
}

/** 运行环境探测：区分小程序流量主、微信内 H5、普通 H5 与广告联盟 SDK */
export function detectAdEnv() {
  const w = typeof window !== 'undefined' ? window : {};
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const wx = w.wx || (typeof globalThis !== 'undefined' ? globalThis.wx : null);
  const isMiniProgram = (typeof w.__wxjs_environment === 'string' && w.__wxjs_environment === 'miniprogram')
    || (!!wx && typeof wx.createRewardedVideoAd === 'function' && !w.document);
  const isWechatH5 = /MicroMessenger/i.test(ua);
  return {
    platform: isMiniProgram ? 'miniprogram' : 'h5',
    isMiniProgram,
    isWechatH5,
    hasAllianceSdk: !!(w.divinationAdAdapter || w.divinationAdProvider || w.adProvider || w.rewardAdProvider
      || w.TencentGDT || w.ttad || w.BaiduAd),
  };
}

/** 运营方注入的广告位 ID，源码不写死 */
export function getAdUnits() {
  const w = typeof window !== 'undefined' ? window : {};
  const cfg = w.divinationAdConfig || {};
  return cfg.units || w.divinationAdUnits || {};
}

let registeredProvider = null;

/** 注册自定义广告适配器（优先级高于全局注入与内置流量主） */
export function registerAdProvider(provider) {
  registeredProvider = provider || null;
}

function normalizeProvider(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const supported = raw.supportedTypes
    || [
      ...(typeof raw.showRewarded === 'function' ? [AD_TYPES.REWARDED] : []),
      ...(typeof raw.mountBanner === 'function' || typeof raw.showBanner === 'function' ? [AD_TYPES.BANNER] : []),
      ...(typeof raw.showInterstitial === 'function' ? [AD_TYPES.INTERSTITIAL] : []),
      ...(typeof raw.mountFeed === 'function' || typeof raw.showFeed === 'function' ? [AD_TYPES.FEED] : []),
    ];
  return {
    name: raw.name || 'custom',
    supportedTypes: Array.from(new Set(supported)),
    supports(type) { return this.supportedTypes.includes(type); },
    showRewarded: typeof raw.showRewarded === 'function' ? raw.showRewarded : null,
    mountBanner: typeof raw.mountBanner === 'function' ? raw.mountBanner : null,
    showBanner: typeof raw.showBanner === 'function' ? raw.showBanner : null,
    showInterstitial: typeof raw.showInterstitial === 'function' ? raw.showInterstitial : null,
    mountFeed: typeof raw.mountFeed === 'function' ? raw.mountFeed : null,
    showFeed: typeof raw.showFeed === 'function' ? raw.showFeed : null,
  };
}

/** 微信小程序流量主内置适配器：wx.createRewardedVideoAd / createInterstitialAd */
function createTrafficOwnerProvider() {
  const w = typeof window !== 'undefined' ? window : {};
  const wx = w.wx || (typeof globalThis !== 'undefined' ? globalThis.wx : null);
  if (!wx || typeof wx.createRewardedVideoAd !== 'function') return null;
  const units = getAdUnits();
  let rewardedAd = null;

  function getRewardedAd() {
    if (!units.rewarded) return null;
    if (!rewardedAd) rewardedAd = wx.createRewardedVideoAd({ adUnitId: units.rewarded });
    return rewardedAd;
  }

  return normalizeProvider({
    name: 'wechat-traffic-owner',
    // 横幅与信息流广告在小程序内由 <ad> / <ad-custom> 声明式渲染，见 miniapp 页面
    supportedTypes: [AD_TYPES.REWARDED, AD_TYPES.INTERSTITIAL],
    showRewarded() {
      return new Promise(resolve => {
        const ad = getRewardedAd();
        if (!ad) { resolve(false); return; }
        let settled = false;
        const done = ok => {
          if (settled) return;
          settled = true;
          ad.offClose(onClose);
          ad.offError(onError);
          resolve(ok);
        };
        const onClose = res => done(!!(res && res.isEnded));
        const onError = err => {
          console.warn('[ad] 流量主激励视频加载失败', err);
          done(false);
        };
        ad.onClose(onClose);
        ad.onError(onError);
        const show = () => ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => done(false)));
        ad.load().then(show).catch(() => done(false));
      });
    },
    showInterstitial() {
      if (!units.interstitial || typeof wx.createInterstitialAd !== 'function') return Promise.resolve(false);
      return new Promise(resolve => {
        let ad;
        try { ad = wx.createInterstitialAd({ adUnitId: units.interstitial }); }
        catch { resolve(false); return; }
        ad.load().then(() => ad.show()).then(() => resolve(true))
          .catch(() => resolve(false))
          .finally(() => { if (typeof ad.destroy === 'function') ad.destroy(); });
      });
    },
  });
}

/** 获取当前生效的广告适配器；无真实 SDK 时返回 null（由 UI 走文化短片演示） */
export function getAdProvider() {
  if (registeredProvider) return normalizeProvider(registeredProvider);
  const w = typeof window !== 'undefined' ? window : {};
  const injected = w.divinationAdAdapter || w.divinationAdProvider || w.adProvider
    || (typeof w.rewardAdProvider === 'function'
      ? { name: 'h5-alliance', supportedTypes: [AD_TYPES.REWARDED], showRewarded: w.rewardAdProvider }
      : null);
  if (injected) return normalizeProvider(injected);
  return createTrafficOwnerProvider();
}

/**
 * 请求激励视频并判定是否可发放权益。
 * 只有适配器明确 resolve(true) 且类型为 rewarded 时才返回 true；
 * 中途关闭、加载失败、异常一律返回 false，绝不发放权益。
 */
export async function requestRewardAd(provider = getAdProvider()) {
  if (!provider || !provider.supports(AD_TYPES.REWARDED) || !provider.showRewarded) return false;
  try {
    const ok = await provider.showRewarded();
    return canGrantByAdType(AD_TYPES.REWARDED) && ok === true;
  } catch (err) {
    console.warn('[ad] 激励视频播放异常', err);
    return false;
  }
}

/** 挂载展示类广告位（banner / feed），返回卸载函数；不支持或未配置广告位时返回 null */
export function mountAdSlot(provider, type, el, opts = {}) {
  if (!provider || !el || (type !== AD_TYPES.BANNER && type !== AD_TYPES.FEED)) return Promise.resolve(null);
  const units = getAdUnits();
  const unitId = units[type] || units[opts.unitKey || type];
  const payload = { ...opts, type, unitId };
  try {
    if (type === AD_TYPES.BANNER) {
      if (provider.mountBanner) return Promise.resolve(provider.mountBanner(el, payload) || null);
      if (provider.showBanner) return Promise.resolve(provider.showBanner(payload) || null);
    } else {
      if (provider.mountFeed) return Promise.resolve(provider.mountFeed(el, payload) || null);
      if (provider.showFeed) return Promise.resolve(provider.showFeed(payload) || null);
    }
  } catch (err) {
    console.warn('[ad] 广告位挂载失败', err);
  }
  return Promise.resolve(null);
}

/** 插屏广告：仅展示，不发放任何权益 */
export function showInterstitialAd(provider = getAdProvider()) {
  if (!provider || !provider.supports(AD_TYPES.INTERSTITIAL) || !provider.showInterstitial) return Promise.resolve(false);
  return Promise.resolve(provider.showInterstitial()).then(ok => ok === true).catch(() => false);
}

/** 按环境给出贴切的激励入口文案 */
export function rewardCtaText(provider = getAdProvider()) {
  if (!provider) return '看一段文化短片，免费解锁';
  if (provider.name === 'wechat-traffic-owner') return '观看激励视频，免费解锁';
  return '观看一段广告，免费解锁';
}
