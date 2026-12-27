const { post } = require('../../utils/request.js');
Page({
  data: {
    disclaimer: getApp().globalData.disclaimer,
    calendarIndex: 0, calendars: ['公历', '农历'],
    genderIndex: 0, genders: ['男', '女'],
    date: '1995-06-15', hour: 9, longitude: '', hourUnknown: false,
    data: null, loading: false, pillarsText: '',
  },
  onCalendar(e) { this.setData({ calendarIndex: Number(e.detail.value) }); },
  onGender(e) { this.setData({ genderIndex: Number(e.detail.value) }); },
  onDate(e) { this.setData({ date: e.detail.value }); },
  onHour(e) { this.setData({ hour: e.detail.value }); },
  onLong(e) { this.setData({ longitude: e.detail.value }); },
  toggleUnknown() { this.setData({ hourUnknown: !this.data.hourUnknown }); },
  async run() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const [year, month, day] = this.data.date.split('-').map(Number);
      const data = await post('/api/bazi/paipan', {
        calendar: this.data.calendars[this.data.calendarIndex],
        year, month, day,
        hour: this.data.hourUnknown ? 12 : Number(this.data.hour),
        hourUnknown: this.data.hourUnknown,
        gender: this.data.genders[this.data.genderIndex] === '男' ? 'male' : 'female',
        longitude: this.data.longitude === '' ? null : Number(this.data.longitude),
      });
      const pillarsText = data.pillars.map(p => p.gan + p.zhi).join(' ');
      const wuxingRows = Object.keys(data.wuxing.percent).map(wx => ({ wx, count: data.wuxing.counts[wx], pct: data.wuxing.percent[wx] }));
      this.setData({ data, pillarsText, wuxingRows, loading: false });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
