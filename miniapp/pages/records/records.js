const { get, del } = require('../../utils/request.js');
const LABELS = { liuyao: '六爻', meihua: '梅花', bazi: '八字', name: '起名/姓名', number: '号码', zodiac: '星座', shengxiao: '生肖', mole: '痣相' };
Page({
  data: { disclaimer: getApp().globalData.disclaimer, records: [], loaded: false },
  onShow() { this.load(); },
  async load() {
    try {
      const records = await get('/api/records?limit=100');
      this.setData({ records, loaded: true });
    } catch (e) { wx.showToast({ title: e.message, icon: 'none' }); }
  },
  async remove(e) {
    const id = e.currentTarget.dataset.id;
    await del('/api/records?id=' + encodeURIComponent(id));
    this.load();
  },
  clearAll() {
    wx.showModal({
      title: '清空历史', content: '确定清空全部历史记录？',
      success: async res => { if (res.confirm) { await del('/api/records'); this.load(); } },
    });
  },
});
