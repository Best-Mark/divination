const { get } = require('../../utils/request.js');
Page({
  data: { disclaimer: getApp().globalData.disclaimer, q: '', list: [], detail: null },
  onLoad() { this.loadList(); },
  onInput(e) { this.setData({ q: e.detail.value }); },
  async loadList() {
    try {
      const r = await get('/api/meta/hexagrams?q=' + encodeURIComponent(this.data.q));
      this.setData({ list: r.items });
    } catch (e) { wx.showToast({ title: e.message, icon: 'none' }); }
  },
  async open(e) {
    try {
      const detail = await get('/api/meta/hexagrams/' + e.currentTarget.dataset.order);
      this.setData({ detail });
    } catch (e) { wx.showToast({ title: e.message, icon: 'none' }); }
  },
  close() { this.setData({ detail: null }); },
});
