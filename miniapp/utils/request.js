// 小程序请求封装：源码零写死域名，发布前配置 API_BASE 为 HTTPS 域名
// 开发机可用本机 IP（真机调试需与电脑同局域网）
const API_BASE = 'http://localhost:3000';

export function request(path, method = 'GET', data = {}) {
  const base = API_BASE.replace(/\/$/, '');
  let url = base + path;
  let payload = { ...data, userId: wx.getStorageSync('div_user_id') || 'guest' };
  if (method === 'GET') {
    const qs = Object.keys(payload).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(payload[k])).join('&');
    url += (url.includes('?') ? '&' : '?') + qs;
    payload = undefined;
  }
  return new Promise((resolve, reject) => {
    wx.request({
      url, method, data: payload,
      header: { 'Content-Type': 'application/json', 'X-Client': 'miniapp' },
      timeout: 15000,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.data && res.data.ok) resolve(res.data.data);
        else reject(new Error((res.data && res.data.error) || '服务响应异常，请确认排盘服务已启动'));
      },
      fail() { reject(new Error('网络连接失败，请检查服务地址与网络')); },
    });
  });
}

export const post = (path, data) => request(path, 'POST', data);
export const get = (path, data) => request(path, 'GET', data);
export const del = (path, data) => request(path, 'DELETE', data);
