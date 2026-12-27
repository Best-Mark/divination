// 干支、五行、八卦基础常量（传统历法口径，纯数据）

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const STEM_WUXING = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
};
export const STEM_YINYANG = {
  甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳',
  己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴',
};
export const BRANCH_WUXING = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};
export const BRANCH_YINYANG = {
  子: '阳', 丑: '阴', 寅: '阳', 卯: '阴', 辰: '阳', 巳: '阴',
  午: '阳', 未: '阴', 申: '阳', 酉: '阴', 戌: '阳', 亥: '阴',
};

// 地支藏干（主气、中气、余气）
export const BRANCH_CANGGAN = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};

// 十二时辰对应地支（24小时刻度）
export const SHICHEN = [
  { branch: '子', range: '23:00-01:00', startHour: 23 },
  { branch: '丑', range: '01:00-03:00', startHour: 1 },
  { branch: '寅', range: '03:00-05:00', startHour: 3 },
  { branch: '卯', range: '05:00-07:00', startHour: 5 },
  { branch: '辰', range: '07:00-09:00', startHour: 7 },
  { branch: '巳', range: '09:00-11:00', startHour: 9 },
  { branch: '午', range: '11:00-13:00', startHour: 11 },
  { branch: '未', range: '13:00-15:00', startHour: 13 },
  { branch: '申', range: '15:00-17:00', startHour: 15 },
  { branch: '酉', range: '17:00-19:00', startHour: 17 },
  { branch: '戌', range: '19:00-21:00', startHour: 19 },
  { branch: '亥', range: '21:00-23:00', startHour: 21 },
];

// 五行生克：生我者、我生者、克我者、我克者、同我者
export const WUXING_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
export const WUXING_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

export const WUXING = ['木', '火', '土', '金', '水'];

// 八卦：三爻自上而下（1=阳 0=阴），用二进制表示，阳爻为1
// 卦画 string 用 '1'/'0' 表示自下而上（初爻在前）
export const TRIGRAMS = {
  乾: { id: 'qian', symbol: '☰', lines: [1, 1, 1], wuxing: '金', nature: '天', yinyang: '阳' },
  兑: { id: 'dui', symbol: '☱', lines: [1, 1, 0], wuxing: '金', nature: '泽', yinyang: '阴' },
  离: { id: 'li', symbol: '☲', lines: [1, 0, 1], wuxing: '火', nature: '火', yinyang: '阴' },
  震: { id: 'zhen', symbol: '☳', lines: [1, 0, 0], wuxing: '木', nature: '雷', yinyang: '阳' },
  巽: { id: 'xun', symbol: '☴', lines: [0, 1, 1], wuxing: '木', nature: '风', yinyang: '阴' },
  坎: { id: 'kan', symbol: '☵', lines: [0, 1, 0], wuxing: '水', nature: '水', yinyang: '阳' },
  艮: { id: 'gen', symbol: '☶', lines: [0, 0, 1], wuxing: '土', nature: '山', yinyang: '阳' },
  坤: { id: 'kun', symbol: '☷', lines: [0, 0, 0], wuxing: '土', nature: '地', yinyang: '阴' },
};
// 注：lines 自下而上：乾 111，兑 110（下阳中阳上阴），离 101，震 100，巽 011，坎 010，艮 001，坤 000
// 先天八卦二进制索引：乾111 兑110 离101 震100 巽011 坎010 艮001 坤000，与通行六爻自下而上记法一致

export const TRIGRAM_BY_LINES = Object.fromEntries(
  Object.entries(TRIGRAMS).map(([name, t]) => [t.lines.join(''), name])
);
