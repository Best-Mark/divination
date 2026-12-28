// 微信分享卡片（标题/描述/封面图）：JS-SDK 签名由服务端按当前域名动态生成
// 时序铁律：单次配置只消费一次签名，失败不重试旧签名；wx.ready 按配置序号判定，路由切换后只重设分享数据
import { apiGet } from './api.js';
import { reportHeal } from './selfHeal.js';

const SDK_URL = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
const SDK_TIMEOUT = 6000;
const isWechat = typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent || '');
let sdkPromise = null;
let configSeq = 0;
let readySeq = 0;
let configuring = false;
let failedOnce = false;
let latestInfo = null;

function loadSdk() {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    if (window.wx && window.wx.config) { resolve(window.wx); return; }
    const s = document.createElement('script');
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      sdkPromise = null;
      reject(new Error('微信 JS-SDK 加载超时'));
    }, SDK_TIMEOUT);
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.wx && window.wx.config ? resolve(window.wx) : reject(new Error('微信 JS-SDK 未就绪'));
    };
    s.onerror = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sdkPromise = null;
      reject(new Error('微信 JS-SDK 加载失败'));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
}

function applyShareData(info) {
  const wx = window.wx;
  if (!wx || !info) return;
  const msg = { title: info.title, desc: info.description, link: info.link, imgUrl: info.image };
  const line = { title: info.title, link: info.link, imgUrl: info.image };
  try {
    if (wx.updateAppMessageShareData && wx.updateTimelineShareData) {
      wx.updateAppMessageShareData(msg);
      wx.updateTimelineShareData(line);
    } else {
      // 老版本微信兜底：避免新旧接口同时调用导致卡片配置被旧接口覆盖
      if (wx.onMenuShareAppMessage) wx.onMenuShareAppMessage(msg);
      if (wx.onMenuShareTimeline) wx.onMenuShareTimeline(line);
    }
  } catch (e) {
    if (!failedOnce) {
      failedOnce = true;
      reportHeal('share', `微信分享卡片设置异常：${e?.message || e}`, '已回落页面 OG 元信息');
    }
  }
}

/** 同步分享卡片（路由切换或后台配置变更时调用，绝不阻塞主流程） */
export function syncWechatShare(info) {
  latestInfo = info || null;
  if (!isWechat || typeof document === 'undefined' || !latestInfo || !latestInfo.link) return;
  if (readySeq === configSeq && readySeq > 0) { applyShareData(latestInfo); return; }
  if (configuring) return;
  configuring = true;
  const seq = ++configSeq;
  const path = location.pathname + (location.search || '');
  Promise.all([
    loadSdk(),
    apiGet('/api/meta/wx-share-sign?path=' + encodeURIComponent(path)).catch(() => null),
  ])
    .then(([wx, sign]) => {
      if (seq !== configSeq) return;
      if (!sign || !sign.enabled || !sign.signature) { configuring = false; return; }
      // wx.ready 不等于本次 config 权限就绪：按序号确认，避免旧回调污染
      wx.config({
        debug: false,
        appId: sign.appId,
        timestamp: sign.timestamp,
        nonceStr: sign.nonceStr,
        signature: sign.signature,
        jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData', 'onMenuShareAppMessage', 'onMenuShareTimeline'],
      });
      wx.ready(() => {
        if (seq !== configSeq) return;
        readySeq = seq;
        configuring = false;
        applyShareData(latestInfo);
      });
      wx.error(() => {
        if (seq !== configSeq) return;
        configuring = false;
        if (!failedOnce) {
          failedOnce = true;
          reportHeal('share', '微信分享签名校验未通过', '已回落页面 OG 元信息，不影响页面使用');
        }
      });
    })
    .catch(() => {
      if (seq !== configSeq) return;
      configuring = false;
      if (!failedOnce) {
        failedOnce = true;
        reportHeal('share', '微信分享卡片初始化失败', '已回落页面 OG 元信息，不影响页面使用');
      }
    });
}
