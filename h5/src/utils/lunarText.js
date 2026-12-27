// 农历月日汉字口径：与服务端 engine/huangli.js 的 lunarLabel / lunarShort 同源
export const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
export const LUNAR_DAYS = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

export function lunarMonthCn(m) {
  const i = Number(m);
  return LUNAR_MONTHS[i - 1] || String(i || '');
}

export function lunarDayCn(d) {
  const i = Number(d);
  return LUNAR_DAYS[i - 1] || String(i || '');
}

/** 农历月日汉字标签：如「农历十一月初七」「农历闰六月初一」，不含公历年数字 */
export function lunarLabelOf(month, day, leap = false) {
  const m = Number(month), d = Number(day);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 30) return '';
  return `农历${leap ? '闰' : ''}${lunarMonthCn(m)}月${lunarDayCn(d)}`;
}
