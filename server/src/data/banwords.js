// 后台维护的禁用语表：需求文档第 2 节
// 命中即替换；发布前抽检命中数须为 0

export const BANWORDS = [
  { word: '必凶', replacement: '传统说法中偏于谨慎' },
  { word: '必破财', replacement: '传统说法中宜留意用度' },
  { word: '克夫', replacement: '传统说法中记为相处需多体谅' },
  { word: '短命', replacement: '传统说法中宜注重作息调养' },
  { word: '改运', replacement: '文化参考' },
  { word: '化解', replacement: '调整安排' },
  { word: '开光', replacement: '传统民俗' },
  { word: '消灾', replacement: '趋谨行事' },
  { word: '转运', replacement: '阶段变化' },
  { word: '招财符', replacement: '民俗饰物' },
  { word: '大凶', replacement: '偏弱' },
  { word: '必凶必败', replacement: '宜审慎推进' },
  { word: '破财', replacement: '宜留意用度' },
  { word: '损财', replacement: '宜留意收支' },
  { word: '必分手', replacement: '关系需双方经营' },
  { word: '克对方', replacement: '相处方式可多磨合' },
  { word: '富贵痣', replacement: '民间相术中记为吉意之说' },
  { word: '克夫痣', replacement: '民间相术中记为需多体谅之说' },
  { word: '短命痣', replacement: '民间相术中记为宜注重健康之说' },
  { word: '必须换号', replacement: '可按个人喜好选择' },
  { word: '影响一生', replacement: '供参考' },
  { word: '此名大凶', replacement: '传统起名学说中该组合较为协调' },
];

export const SENSITIVE_TOPICS = [
  { key: 'medical', words: ['病', '治疗', '手术', '健康', '药', '诊断', '医院', '体检', '癌症'], hint: '涉及健康与医疗，请咨询专业人士，本工具不作病症推断。' },
  { key: 'investment', words: ['投资', '股票', '基金', '理财', '买房', '炒', '收益', '赌博', '彩票'], hint: '涉及投资与财务决策，请咨询专业人士，本工具不构成投资建议。' },
  { key: 'legal', words: ['诉讼', '官司', '离婚', '打官司', '律师', '纠纷', '合同'], hint: '涉及法律事务，请咨询专业人士，本工具不构成法律意见。' },
];
