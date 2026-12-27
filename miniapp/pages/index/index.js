Page({
  data: {
    disclaimer: getApp().globalData.disclaimer,
    modules: [
      { path: '/pages/liuyao/liuyao', ico: '☯', name: '六爻排盘', desc: '铜钱·时间·数字·手动' },
      { path: '/pages/quick/quick?type=meihua', ico: '✿', name: '梅花易数', desc: '体用·互卦·变卦' },
      { path: '/pages/bazi/bazi', ico: '◴', name: '生辰八字', desc: '四柱·大运流年' },
      { path: '/pages/naming/naming?tab=generate', ico: '名', name: '起名', desc: '喜用取字·候选名' },
      { path: '/pages/naming/naming?tab=analyze', ico: '字', name: '姓名分析', desc: '五格·三才·音韵' },
      { path: '/pages/quick/quick?type=number', ico: '№', name: '号码测评', desc: '数理·磁场·五行' },
      { path: '/pages/quick/quick?type=zodiac', ico: '♈', name: '星座配对', desc: '契合点·建议' },
      { path: '/pages/quick/quick?type=shengxiao', ico: '生肖', name: '生肖流年', desc: '合冲·四维提示' },
      { path: '/pages/quick/quick?type=mole', ico: '◉', name: '痣相解读', desc: '九宫点选·民间说法' },
    ],
  },
  go(e) { wx.navigateTo({ url: e.currentTarget.dataset.path }); },
});
