const { post } = require('../../utils/request.js');
const ad = require('../../utils/ad.js');
const DRAFT_KEY = 'div_liuyao_draft';

Page({
  data: {
    disclaimer: getApp().globalData.disclaimer,
    methods: [
      { value: 'coins', label: '铜钱摇卦' }, { value: 'time', label: '时间起卦' },
      { value: 'number', label: '数字起卦' }, { value: 'manual', label: '手动排卦' },
    ],
    method: 'coins',
    question: '',
    coins: [],
    rolling: false,
    rollingCoins: ['字', '字', '背'],
    numbersStr: '3,5,2',
    manual: ['初', '二', '三', '四', '五', '上'].map(l => ({ label: l, yao: 1, moving: false })),
    yaoLabel: '初爻',
    casting: false,
    result: null,
    cast: null,
    interpret: null,
    opened: [true, true, true, false, false, false, false],
    resumeShow: false,
    draftCount: 0,
    sensitiveHints: [],
    adUnits: ad.getDeclarativeUnits(),
    annotationUnlocked: ad.isUnlocked(ad.UNLOCK_KEYS.ANNOTATION_PACK),
    annotation: null,
    annotationBusy: false,
  },
  onLoad() {
    this.setData({ adUnits: ad.getDeclarativeUnits(), annotationUnlocked: ad.isUnlocked(ad.UNLOCK_KEYS.ANNOTATION_PACK) });
    const d = wx.getStorageSync(DRAFT_KEY);
    if (d && Array.isArray(d.coins) && d.coins.length > 0 && d.coins.length < 6) {
      this.setData({ resumeShow: true, draftCount: d.coins.length });
      this._draft = d;
    }
  },
  setMethod(e) { this.setData({ method: e.currentTarget.dataset.value }); },
  onQuestion(e) {
    const q = e.detail.value;
    const hints = [];
    if (/病|治疗|手术|药|诊断|医院|癌症/.test(q)) hints.push('涉及健康与医疗，请咨询专业人士，本工具不作病症推断。');
    if (/投资|股票|基金|理财|买房|赌博|彩票/.test(q)) hints.push('涉及投资与财务决策，请咨询专业人士，本工具不构成投资建议。');
    if (/诉讼|官司|离婚|律师|纠纷/.test(q)) hints.push('涉及法律事务，请咨询专业人士，本工具不构成法律意见。');
    this.setData({ question: q, sensitiveHints: hints });
  },
  onNumbers(e) { this.setData({ numbersStr: e.detail.value }); },
  toggleManualYao(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const key = `manual[${idx}].yao`;
    this.setData({ [key]: Number(e.currentTarget.dataset.val) });
  },
  toggleManualMoving(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    this.setData({ [`manual[${idx}].moving`]: e.detail.value });
  },
  shakeCoin() {
    if (this.data.rolling || this.data.coins.length >= 6) return;
    this.setData({ rolling: true });
    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      if (ticks >= 8) {
        clearInterval(timer);
        const final = Array.from({ length: 3 }, () => ['字', '背'][Math.floor(Math.random() * 2)]);
        const coins = this.data.coins.concat([final]);
        wx.setStorageSync(DRAFT_KEY, { coins, question: this.data.question });
        const yaoNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
        this.setData({ coins, rollingCoins: final, rolling: false, yaoLabel: yaoNames[coins.length] || '已完成' });
      } else {
        const rollingCoins = Array.from({ length: 3 }, () => ['字', '背'][Math.floor(Math.random() * 2)]);
        this.setData({ rollingCoins });
      }
    }, 110);
  },
  undoCoin() {
    const coins = this.data.coins.slice(0, -1);
    wx.setStorageSync(DRAFT_KEY, { coins, question: this.data.question });
    this.setData({ coins });
  },
  resumeDraft() {
    this.setData({ coins: this._draft.coins, question: this._draft.question || '', resumeShow: false });
  },
  resetDraft() {
    wx.removeStorageSync(DRAFT_KEY);
    this.setData({ coins: [], result: null, cast: null, interpret: null, annotation: null, resumeShow: false });
  },
  randomNumbers() {
    this.setData({ numbersStr: Array.from({ length: 3 }, () => Math.floor(Math.random() * 99) + 1).join(',') });
  },
  async submitCast() {
    if (this.data.casting) return;
    const { method: m, coins, question, numbersStr, manual } = this.data;
    if (m === 'coins' && coins.length < 6) { wx.showToast({ title: `还差 ${6 - coins.length} 爻`, icon: 'none' }); return; }
    this.setData({ casting: true });
    try {
      const payload = { method: m, question, time: new Date().toISOString() };
      if (m === 'coins') payload.coins = coins;
      if (m === 'number') payload.numbers = numbersStr;
      if (m === 'manual') payload.manualLines = manual;
      const cast = await post('/api/liuyao/cast', payload);
      const interpret = await post('/api/liuyao/interpret', { cast, question: cast.question });
      wx.removeStorageSync(DRAFT_KEY);
      const movingText = cast.isStatic ? '静卦（无动爻）' : '动爻：第 ' + cast.movingPositions.join('、') + ' 爻';
      this.setData({ cast, interpret, movingText, result: true, casting: false, opened: [true, true, true, false, false, false, false] });
    } catch (e) {
      this.setData({ casting: false });
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
  toggleLayer(e) {
    const i = Number(e.currentTarget.dataset.idx);
    const key = `opened[${i}]`;
    this.setData({ [key]: !this.data.opened[i] });
  },
  async copyText() {
    const it = this.data.interpret;
    const text = it.layers.map(l => `【${l.title}】\n${l.content}`).join('\n\n') + `\n${it.tail}`;
    wx.setClipboardData({ data: text });
  },
  loadAnnotation() {
    const order = this.data.cast && this.data.cast.ben && this.data.cast.ben.order;
    if (!order) return;
    post('/api/meta/annotation', { order, save: false })
      .then(data => this.setData({ annotation: data }))
      .catch(e => wx.showToast({ title: e.message, icon: 'none' }));
  },
  openAnnotation() {
    if (this.data.annotationBusy) return;
    if (this.data.annotationUnlocked) { this.loadAnnotation(); return; }
    this.setData({ annotationBusy: true });
    ad.showRewarded().then(ok => {
      if (ok) {
        ad.markUnlocked(ad.UNLOCK_KEYS.ANNOTATION_PACK);
        this.setData({ annotationUnlocked: true, annotationBusy: false });
        this.loadAnnotation();
      } else {
        this.setData({ annotationBusy: false });
        wx.showToast({ title: '广告暂时不可用，请稍后再试', icon: 'none' });
      }
    });
  },
});
