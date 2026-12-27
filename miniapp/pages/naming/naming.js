const { post } = require('../../utils/request.js');
const STYLES = ['不限', '诗经楚辞', '唐诗宋词', '现代简约', '大气稳重', '清雅灵动', '独特少见'];
Page({
  data: {
    disclaimer: getApp().globalData.disclaimer,
    tab: 'generate',
    styles: STYLES, styleIndex: 0,
    surname: '林', gender: '女', charCount: 2, avoidChars: '', keywords: '', date: '',
    name: '林清瑶', birthDate: '',
    genData: null, anData: null, loading: false,
  },
  onLoad(opt) { if (opt && opt.tab === 'analyze') this.setData({ tab: 'analyze' }); },
  setTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }); },
  onStyle(e) { this.setData({ styleIndex: Number(e.detail.value) }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  setGender(e) { this.setData({ gender: e.currentTarget.dataset.val }); },
  setCharCount(e) { this.setData({ charCount: Number(e.currentTarget.dataset.val) }); },
  birthOf(d) { if (!d) return null; const [year, month, day] = d.split('-').map(Number); return { year, month, day, hour: 12 }; },
  async gen() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const genData = await post('/api/name/generate', {
        surname: this.data.surname, gender: this.data.gender, charCount: this.data.charCount,
        style: this.data.styleIndex === 0 ? '' : STYLES[this.data.styleIndex],
        avoidChars: this.data.avoidChars, keywords: this.data.keywords,
        birth: this.birthOf(this.data.date), limit: 24,
      });
      this.setData({ genData, loading: false });
    } catch (e) { this.setData({ loading: false }); wx.showToast({ title: e.message, icon: 'none' }); }
  },
  async analyze() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const anData = await post('/api/name/analyze', { name: this.data.name, birthDate: this.birthOf(this.data.birthDate) });
      this.setData({ anData, loading: false });
    } catch (e) { this.setData({ loading: false }); wx.showToast({ title: e.message, icon: 'none' }); }
  },
  applyReplace(e) {
    const ch = e.currentTarget.dataset.ch;
    const arr = this.data.name.split(''); arr[arr.length - 1] = ch;
    this.setData({ name: arr.join('') }, () => this.analyze());
  },
});
