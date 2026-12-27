const { post } = require('../../utils/request.js');
const TITLES = { meihua: '梅花易数', number: '号码测评', zodiac: '星座配对', shengxiao: '生肖流年', mole: '痣相解读' };
const FACE = ['额头', '眉', '眼', '鼻', '口周', '下巴', '颧', '耳'];
const BODY = ['颈部', '肩背', '手臂', '手掌', '胸腹', '腰臀', '腿部', '足部'];
const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const NUM_TYPES = [{ v: 'phone', l: '手机号' }, { v: 'qq', l: 'QQ号' }, { v: 'plate', l: '车牌号' }, { v: 'other', l: '其他数字串' }];
const RELATIONS = [{ v: 'love', l: '恋爱' }, { v: 'friendship', l: '友情' }, { v: 'cooperation', l: '合作' }];

Page({
  data: {
    disclaimer: getApp().globalData.disclaimer,
    module: 'meihua', title: '梅花易数',
    face: FACE, body: BODY, animals: ANIMALS, numTypes: NUM_TYPES, relations: RELATIONS,
    mfMethod: 'time', mfNumbers: '3,5,2', mfText: '清明',
    mhMethods: [{ v: 'time', l: '时间' }, { v: 'number', l: '数字' }, { v: 'strokes', l: '汉字笔画' }],
    numType: 'phone', number: '',
    relation: 'love', aMonth: 3, aDay: 25, bMonth: 10, bDay: 5,
    birthYear: 1996, animalIndex: -1, year: new Date().getFullYear(),
    area: '额头', part: '',
    data: null, loading: false,
  },
  onLoad(opt) {
    const m = (opt && opt.type) || 'meihua';
    this.setData({ module: m, title: TITLES[m] || '传统文化参考' });
    wx.setNavigationBarTitle({ title: TITLES[m] || '传统文化参考' });
  },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  setChoice(e) { this.setData({ [e.currentTarget.dataset.field]: e.currentTarget.dataset.val }); },
  pickAnimal(e) {
    const i = Number(e.detail.value);
    this.setData({ animalIndex: i, animal: ANIMALS[i], birthYear: '' });
  },
  async run() {
    if (this.data.loading) return;
    this.setData({ loading: true, data: null });
    const m = this.data.module;
    let path, payload;
    if (m === 'meihua') {
      path = '/api/meihua/cast';
      payload = { method: this.data.mfMethod, time: new Date().toISOString(), numbers: this.data.mfNumbers, text: this.data.mfText };
    } else if (m === 'number') {
      path = '/api/number/score';
      payload = { type: this.data.numType, number: this.data.number };
    } else if (m === 'zodiac') {
      path = '/api/zodiac/match';
      payload = { relation: this.data.relation, dateA: { month: Number(this.data.aMonth), day: Number(this.data.aDay) }, dateB: { month: Number(this.data.bMonth), day: Number(this.data.bDay) } };
    } else if (m === 'shengxiao') {
      path = '/api/shengxiao/year';
      payload = { birthYear: Number(this.data.birthYear) || undefined, zodiac: this.data.animal || '', year: Number(this.data.year) };
    } else {
      path = '/api/mole/interpret';
      payload = { area: this.data.area, part: this.data.part };
    }
    try {
      const data = await post(path, payload);
      this.setData({ data, loading: false });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
