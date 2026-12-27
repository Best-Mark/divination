// 二十四节气与干支历法基础表
// 节气按太阳视黄经定：立春为 315°，每 15° 一节气
export const SOLAR_TERMS = [
  { name: '立春', longitude: 315, monthBranch: '寅', approx: '2月4日' },
  { name: '雨水', longitude: 330, approx: '2月19日' },
  { name: '惊蛰', longitude: 345, monthBranch: '卯', approx: '3月5日' },
  { name: '春分', longitude: 0, approx: '3月20日' },
  { name: '清明', longitude: 15, approx: '4月4日' },
  { name: '谷雨', longitude: 30, approx: '4月20日' },
  { name: '立夏', longitude: 45, monthBranch: '巳', approx: '5月5日' },
  { name: '小满', longitude: 60, approx: '5月21日' },
  { name: '芒种', longitude: 75, approx: '6月5日' },
  { name: '夏至', longitude: 90, approx: '6月21日' },
  { name: '小暑', longitude: 105, approx: '7月7日' },
  { name: '大暑', longitude: 120, approx: '7月22日' },
  { name: '立秋', longitude: 135, monthBranch: '申', approx: '8月7日' },
  { name: '处暑', longitude: 150, approx: '8月23日' },
  { name: '白露', longitude: 165, approx: '9月7日' },
  { name: '秋分', longitude: 180, approx: '9月23日' },
  { name: '寒露', longitude: 195, approx: '10月8日' },
  { name: '霜降', longitude: 210, approx: '10月23日' },
  { name: '立冬', longitude: 225, monthBranch: '亥', approx: '11月7日' },
  { name: '小雪', longitude: 240, approx: '11月22日' },
  { name: '大雪', longitude: 255, approx: '12月7日' },
  { name: '冬至', longitude: 270, approx: '12月21日' },
  { name: '小寒', longitude: 285, monthBranch: '丑', approx: '1月5日' },
  { name: '大寒', longitude: 300, approx: '1月20日' },
];

//  twelve 节（月柱分界）：立春/惊蛰/立夏/小暑/立秋/白露/立冬/大雪/小寒/... 实为12个"节"
export const JIEQI_BY_LONGITUDE = [315, 345, 45, 105, 135, 165, 225, 255, 285, 15, 75, 195];
// 对应月支：寅(315) 卯(345) 巳(45) 未(105) 申(135) 酉(165) 亥(225) 子(255) 丑(285) 辰(15) 午(75) 戌(195)
export const JIEQI_MONTH_BRANCH = {
  315: '寅', 345: '卯', 15: '辰', 45: '巳', 75: '午', 105: '未',
  135: '申', 165: '酉', 195: '戌', 225: '亥', 255: '子', 285: '丑',
};

// 六十甲子纳音（供干支日历/对照表）
export const NAYIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];

// 黄历宜忌（民俗参考，非断言）
export const HUANGLI_SAMPLE = [
  '宜：祭祀、出行、会友；忌：动土、开仓（民俗参考）',
  '宜：读书、订盟、纳采；忌：远行、安床（民俗参考）',
  '宜：沐浴、剃头、整屋；忌：嫁娶、开市（民俗参考）',
];
