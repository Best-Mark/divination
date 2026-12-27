// 干支历法纯函数工具：儒略日、太阳黄经、节气、四柱干支、真太阳时
import { STEMS, BRANCHES, STEM_WUXING, BRANCH_WUXING, WUXING_SHENG, WUXING_KE } from '../data/ganzhi.js';
import { JIEQI_MONTH_BRANCH } from '../data/solarTerms.js';

export function julianDay(year, month, day, hour = 12, minute = 0) {
  let y = year, m = month;
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const d = day + (hour + minute / 60) / 24;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

export function dateFromJulianDay(jd) {
  const Z = Math.floor(jd + 0.5);
  const F = jd + 0.5 - Z;
  const alpha = Math.floor((Z - 1867216.25) / 36524.25);
  const A = Z >= 2299161 ? Z + 1 + alpha - Math.floor(alpha / 4) : Z;
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E) + F;
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  const dd = Math.floor(day);
  const frac = day - dd;
  const hours = Math.floor(frac * 24);
  const minutes = Math.floor((frac * 24 - hours) * 60);
  return { year, month, day: dd, hour: hours, minute: minutes };
}

const RAD = Math.PI / 180;
function norm360(x) { return ((x % 360) + 360) % 360; }

/** 太阳视黄经（Meeus 简化算法，精度约 0.01°，足以定节气） */
export function sunLongitude(jd) {
  const n = jd - 2451545.0;
  const L = norm360(280.460 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n) * RAD;
  const lambda = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  return norm360(lambda);
}

/** 太阳视黄经（未取模，连续单调，用于节气二分求解） */
function sunLongitudeUnwrapped(jd) {
  const n = jd - 2451545.0;
  const L = 280.460 + 0.9856474 * n;
  const g = norm360(357.528 + 0.9856003 * n) * RAD;
  return L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
}

/** 求某年太阳到达指定黄经的儒略日（连续单调二分法，稳定不依赖天文库） */
export function solarTermJD(year, targetLon) {
  let lo = julianDay(year, 1, 1, 0);
  let hi = julianDay(year + 1, 1, 1, 0);
  const rawLo = sunLongitudeUnwrapped(lo);
  const rawHi = sunLongitudeUnwrapped(hi);
  // 选出落在 [rawLo, rawHi] 内的 targetLon + 360k
  let k = Math.ceil((rawLo - targetLon) / 360);
  let target = targetLon + 360 * k;
  if (target > rawHi) target -= 360;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (sunLongitudeUnwrapped(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 干支纪日：以 (JDN + 49) % 60，0=甲子 */
export function ganzhiDayOfJD(jd) {
  const idx = ((Math.floor(jd + 0.5) + 49) % 60 + 60) % 60;
  return { stem: STEMS[idx % 10], branch: BRANCHES[idx % 12], index: idx };
}

/** 由年干推寅月天干（五虎遁） */
export function monthStemFromYearStem(yearStem, monthBranch) {
  const ys = STEMS.indexOf(yearStem);
  const mb = BRANCHES.indexOf(monthBranch);
  if (ys < 0 || mb < 0) return null;
  const yinMonthStemIdx = (ys % 5) * 2 + 2; // 甲己→丙(2)
  const offset = (mb - 2 + 12) % 12; // 寅=2 起
  return STEMS[(yinMonthStemIdx + offset) % 10];
}

/** 由日干推子时天干（五鼠遁） */
export function hourStemFromDayStem(dayStem, hourBranch) {
  const ds = STEMS.indexOf(dayStem);
  const hb = BRANCHES.indexOf(hourBranch);
  if (ds < 0 || hb < 0) return null;
  const ziStemIdx = (ds % 5) * 2; // 甲己→甲(0)
  return STEMS[(ziStemIdx + hb) % 10];
}

/** 时辰地支（24小时制，23:00 起子时） */
export function hourBranchOf(hour) {
  const h = ((Math.trunc(hour) % 24) + 24) % 24;
  return BRANCHES[Math.floor((h + 1) / 2) % 12];
}

/** 真太阳时修正：经度差每度 4 分钟 + 均时差近似 */
export function trueSolarTime(year, month, day, hour, minute, longitude) {
  if (longitude === undefined || longitude === null || longitude === '') {
    return { adjusted: false, hour, minute, shiftMinutes: 0 };
  }
  const lon = Number(longitude);
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { adjusted: false, hour, minute, shiftMinutes: 0 };
  }
  const jd = julianDay(year, month, day, hour, minute);
  const n = jd - 2451545.0;
  const g = norm360(357.528 + 0.9856003 * n) * RAD;
  const eqTime = 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g);
  const shiftMinutes = (lon - 120) * 4 + eqTime;
  const total = hour * 60 + minute + shiftMinutes;
  const wrapped = ((Math.round(total) % 1440) + 1440) % 1440;
  return { adjusted: true, hour: Math.floor(wrapped / 60), minute: wrapped % 60, shiftMinutes: Math.round(shiftMinutes) };
}

/** 计算四柱（节气定月、立春定年） */
export function fourPillarsOf({ year, month, day, hour = 12, minute = 0, longitude = null }) {
  const jd = julianDay(year, month, day, hour, minute);
  const solar = trueSolarTime(year, month, day, hour, minute, longitude);
  const adjJd = julianDay(year, month, day, solar.hour, solar.minute);

  // 年柱：立春交接
  const lichun = solarTermJD(year, 315);
  const yearForStem = adjJd >= lichun ? year : year - 1;
  const yearStem = STEMS[((yearForStem - 4) % 10 + 10) % 10];
  const yearBranch = BRANCHES[((yearForStem - 4) % 12 + 12) % 12];

  // 月柱：以"节"（12个）交接定月支
  let monthBranch = null;
  let jieLon = null;
  const jies = Object.entries(JIEQI_MONTH_BRANCH).map(([lon, br]) => ({ lon: Number(lon), br }));
  // 检查上一年十二月及本年十二月，确保年初/年末边界正确
  const candidates = [
    ...jies.map(j => ({ ...j, jd: solarTermJD(year - 1, j.lon) })),
    ...jies.map(j => ({ ...j, jd: solarTermJD(year, j.lon) })),
    ...jies.map(j => ({ ...j, jd: solarTermJD(year + 1, j.lon) })),
  ].filter(j => j.jd <= adjJd).sort((a, b) => b.jd - a.jd);
  if (candidates.length) { monthBranch = candidates[0].br; jieLon = candidates[0].lon; }
  else { monthBranch = '丑'; jieLon = 285; }
  const monthStem = monthStemFromYearStem(yearStem, monthBranch);

  // 日柱：以真太阳时所在日为准
  const dayGz = ganzhiDayOfJD(adjJd);
  const dayStem = dayGz.stem, dayBranch = dayGz.branch;

  // 时柱：五鼠遁
  const hourBranch = hourBranchOf(solar.hour);
  const hourStem = hourStemFromDayStem(dayStem, hourBranch);

  return {
    year: { stem: yearStem, branch: yearBranch, wuxing: STEM_WUXING[yearStem], gan: yearStem, zhi: yearBranch },
    month: { stem: monthStem, branch: monthBranch, wuxing: STEM_WUXING[monthStem], gan: monthStem, zhi: monthBranch },
    day: { stem: dayStem, branch: dayBranch, wuxing: STEM_WUXING[dayStem], gan: dayStem, zhi: dayBranch },
    hour: { stem: hourStem, branch: hourBranch, wuxing: STEM_WUXING[hourStem], gan: hourStem, zhi: hourBranch },
    solar,
    dayGzIndex: dayGz.index,
    jieLongitude: jieLon,
    isYangYear: STEMS.indexOf(yearStem) % 2 === 0,
  };
}

/** 十神：以日干为「我」 */
export function shishenOf(dayStem, targetStem) {
  const me = STEM_WUXING[dayStem];
  const other = STEM_WUXING[targetStem];
  const sameYinYang = (STEMS.indexOf(dayStem) % 2) === (STEMS.indexOf(targetStem) % 2);
  if (other === me) return sameYinYang ? '比肩' : '劫财';
  if (WUXING_SHENG[other] === me) return sameYinYang ? '正印' : '偏印';
  if (WUXING_SHENG[me] === other) return sameYinYang ? '食神' : '伤官';
  if (WUXING_KE[other] === me) return sameYinYang ? '正官' : '七杀';
  if (WUXING_KE[me] === other) return sameYinYang ? '正财' : '偏财';
  return '比肩';
}

export function sixCombinations(branchA, branchB) {
  const pairs = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
  return pairs.some(([a, b]) => (branchA === a && branchB === b) || (branchA === b && branchB === a));
}
export function sixClashes(branchA, branchB) {
  const pairs = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
  return pairs.some(([a, b]) => (branchA === a && branchB === b) || (branchA === b && branchB === a));
}
export function branchWuxingOf(branch) { return BRANCH_WUXING[branch]; }
