// 微信小程序流量主广告适配层
// 合规红线：仅激励视频完整观看（isEnded）可解锁「进阶注解包」（古籍原文与白话对照）；
//          横幅 / 插屏 / 信息流仅展示，不发放任何权益；排盘结果、三档分数、签等始终免费。
// 广告位 ID 由运营方在小程序管理后台配置后写入本地缓存 divination_ad_units，源码零写死。

const AD_TYPES = {
  REWARDED: 'rewarded',
  BANNER: 'banner',
  INTERSTITIAL: 'interstitial',
  FEED: 'feed',
};
const UNLOCK_KEYS = { ANNOTATION_PACK: 'annotation-pack' };
const PREFIX = 'divination_unlock_v1_';
const UNITS_KEY = 'divination_ad_units';

function isUnlocked(key) {
  try { return wx.getStorageSync(PREFIX + key) === '1'; }
  catch { return false; }
}
function markUnlocked(key) {
  try { wx.setStorageSync(PREFIX + key, '1'); }
  catch {}
}
function canGrantByAdType(type) {
  return type === AD_TYPES.REWARDED;
}
function getAdUnits() {
  try { return wx.getStorageSync(UNITS_KEY) || {}; }
  catch { return {}; }
}
/** 声明式 <ad> / <ad-custom> 使用的广告位；未配置则不渲染 */
function getDeclarativeUnits() {
  const u = getAdUnits();
  return { banner: u.banner || '', feed: u.feed || '' };
}
/** 激励视频：仅完整观看 resolve(true) */
function showRewarded() {
  const unitId = getAdUnits().rewarded;
  if (!unitId || typeof wx.createRewardedVideoAd !== 'function') return Promise.resolve(false);
  return new Promise(resolve => {
    let ad;
    try { ad = wx.createRewardedVideoAd({ adUnitId: unitId }); }
    catch (e) { console.warn('[ad] 激励视频创建失败', e); resolve(false); return; }
    let settled = false;
    const done = ok => {
      if (settled) return;
      settled = true;
      ad.offClose(onClose);
      ad.offError(onError);
      resolve(canGrantByAdType(AD_TYPES.REWARDED) && ok === true);
    };
    const onClose = res => done(!!(res && res.isEnded));
    const onError = err => { console.warn('[ad] 激励视频加载失败', err); done(false); };
    ad.onClose(onClose);
    ad.onError(onError);
    const tryShow = () => ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => done(false)));
    ad.load().then(tryShow).catch(() => done(false));
  });
}
/** 插屏广告：仅展示，不发放权益 */
function showInterstitial() {
  const unitId = getAdUnits().interstitial;
  if (!unitId || typeof wx.createInterstitialAd !== 'function') return Promise.resolve(false);
  return new Promise(resolve => {
    let ad;
    try { ad = wx.createInterstitialAd({ adUnitId: unitId }); }
    catch { resolve(false); return; }
    ad.load().then(() => ad.show()).then(() => resolve(true))
      .catch(() => resolve(false))
      .finally(() => { if (typeof ad.destroy === 'function') ad.destroy(); });
  });
}

module.exports = {
  AD_TYPES, UNLOCK_KEYS, UNITS_KEY,
  isUnlocked, markUnlocked, canGrantByAdType,
  getAdUnits, getDeclarativeUnits, showRewarded, showInterstitial,
};
