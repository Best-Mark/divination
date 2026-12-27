// 生辰八字排盘（纯函数）：节气定月、立春定年、真太阳时、藏干、十神、五行、大运流年
import { STEMS, BRANCHES, STEM_WUXING, BRANCH_WUXING, BRANCH_CANGGAN, WUXING_SHENG, WUXING_KE, SHICHEN } from '../data/ganzhi.js';
import { fourPillarsOf, shishenOf, solarTermJD, dateFromJulianDay, julianDay, sixCombinations, sixClashes } from './utils.js';
import { xunkongOf } from '../data/nagjia.js';
import { NAYIN, SOLAR_TERMS, JIEQI_BY_LONGITUDE, JIEQI_MONTH_BRANCH } from '../data/solarTerms.js';
import { attachCompliance, sanitizeText, toTier, isWebClient } from '../compliance/guard.js';
import { classicsInterpret } from './baziClassics.js';
import { methodPlainOf } from './methodPlain.js';

const SANHE_GROUPS = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const HAI_PAIRS = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
const XING_PAIRS = [['寅', '巳'], ['巳', '申'], ['申', '寅'], ['丑', '戌'], ['戌', '未'], ['未', '丑'], ['子', '卯'], ['卯', '子']];

function ganzhiIndex(stem, branch) {
  for (let i = 0; i < 60; i++) {
    if (STEMS[i % 10] === stem && BRANCHES[i % 12] === branch) return i;
  }
  return 0;
}
function ganzhiFromIndex(idx) {
  const i = ((idx % 60) + 60) % 60;
  return { stem: STEMS[i % 10], branch: BRANCHES[i % 12] };
}
function nayinOf(stem, branch) {
  return NAYIN[Math.floor(ganzhiIndex(stem, branch) / 2)] || '';
}

// 阶段节奏：按_step_天干与日主五行的传统生克关系归类为三档参考分，纯文化示意，不是概率或现实结果
const RELATION_THEME = {
  生扶: { score: 68, theme: '生扶 · 得助顺势，厚积薄发' },
  比和: { score: 62, theme: '比和 · 同行有力，节奏平顺' },
  舒展: { score: 55, theme: '舒展 · 表达输出，分享自有回响' },
  收敛: { score: 52, theme: '收敛 · 把力气收回来养精蓄锐，为下一程攒足底气' },
  制约: { score: 44, theme: '制约 · 慢下来把根扎稳，留白也是给好运留位置' },
};
function relationOf(stepWx, masterWx) {
  if (WUXING_SHENG[stepWx] === masterWx) return '生扶';
  if (stepWx === masterWx) return '比和';
  if (WUXING_SHENG[masterWx] === stepWx) return '舒展';
  if (WUXING_KE[masterWx] === stepWx) return '收敛';
  if (WUXING_KE[stepWx] === masterWx) return '制约';
  return '比和';
}
const RELATION_DESC = {
  生扶: '天干五行生助日主',
  比和: '天干五行与日主同类',
  舒展: '日主五行生助此天干',
  收敛: '日主五行克制此天干',
  制约: '此天干五行克制日主',
};
function rhythmOf(masterWx, dayunSteps, liunian) {
  function point(gan, zhi, label, extra) {
    const rel = relationOf(STEM_WUXING[gan] || masterWx, masterWx);
    const cfg = RELATION_THEME[rel];
    const offset = (BRANCHES.indexOf(zhi) % 3) * 2 - 2; // 确定性小幅差异，仅作三档内微调
    const score = Math.max(35, Math.min(88, cfg.score + offset));
    const shishen = extra?.shishen || '';
    const detail = sanitizeText(
      `${gan}${zhi}：天干${gan}属${STEM_WUXING[gan] || masterWx}${shishen ? `，十神为${shishen}` : ''}，按传统五行生克属「${RELATION_DESC[rel]}」，${cfg.theme}；地支${zhi}作配套参照，三档仅表传统分类层级。`
    ).text;
    return { label, ganZhi: gan + zhi, relation: rel, score, tier: toTier(score), theme: sanitizeText(cfg.theme).text, detail, ...extra };
  }
  return {
    basis: '按大运、流年天干与日主五行的生扶、比和、舒展、收敛、制约关系归类，折算为传统学说参考分示意。',
    note: '参考分与三档仅表示传统五行关系的分类，不是发生概率、收益或事件预测；请结合各阶段文字阅读，重要选择以现实信息与专业意见为准。',
    dayun: dayunSteps.map(s => point(s.gan, s.zhi, `${s.startAge}–${s.endAge}岁`, { startYear: s.startYear, shishen: s.shishen })),
    liunian: liunian.map(l => point(l.gan, l.zhi, String(l.year), { shishen: l.shishen })),
  };
}

/** 大运：阳年男顺、阴年男逆；阳年女逆、阴年女顺；3天折1岁 */
function computeDaYun(fp, gender, birth) {
  const isForward = gender === 'male' ? fp.isYangYear : !fp.isYangYear;
  const jdBirth = julianDay(birth.year, birth.month, birth.day, birth.hour, birth.minute);
  const allJie = [];
  for (const y of [birth.year - 1, birth.year, birth.year + 1]) {
    for (const lon of [315, 345, 45, 75, 105, 135, 165, 195, 225, 255, 285, 15]) {
      allJie.push(solarTermJD(y, lon));
    }
  }
  const next = allJie.filter(j => j > jdBirth).sort((a, b) => a - b)[0];
  const prev = allJie.filter(j => j < jdBirth).sort((a, b) => b - a)[0];
  const days = isForward ? (next - jdBirth) : (jdBirth - prev);
  const startAge = Math.max(1, Math.round(days / 3));
  const startIdx = ganzhiIndex(fp.month.stem, fp.month.branch);
  const steps = Array.from({ length: 8 }, (_, i) => {
    const gz = ganzhiFromIndex(startIdx + (isForward ? i + 1 : -(i + 1)));
    const age = startAge + i * 10;
    return {
      order: i + 1,
      gan: gz.stem, zhi: gz.branch,
      stem: gz.stem, branch: gz.branch,
      shishen: shishenOf(fp.day.stem, gz.stem),
      startAge: age, endAge: age + 9,
      startYear: birth.year + age, endYear: birth.year + age + 9,
    };
  });
  return { direction: isForward ? '顺行' : '逆行', startAge, steps };
}

const JIE_NAME_BY_LON = Object.fromEntries(SOLAR_TERMS.map(t => [t.longitude, t.name]));

/** 排盘口径与临界不确定项：显式声明换日、节气定月、真太阳时、时辰交界的取法 */
function calibrationOf({ calendar, year, hourUnknown, longitude, fp, adjJd }) {
  const solar = fp.solar;
  const web = isWebClient();
  const items = [];
  const flags = [];
  const pad2 = n => String(n).padStart(2, '0');
  const fmtMoment = jd => {
    const t = dateFromJulianDay(jd);
    return `${t.year}-${pad2(t.month)}-${pad2(t.day)} ${pad2(t.hour)}:${pad2(t.minute)}`;
  };

  items.push({ key: 'yearBoundary', label: '年柱分界', value: '立春定年（以立春交接时刻为岁首，非正月初一）' });
  items.push({ key: 'monthBoundary', label: '月柱分界', value: '节气定月（以十二「节」交接时刻换月支，非初一）' });
  items.push({ key: 'dayBoundary', label: '日柱分界', value: '子正换日（00:00 换日；23:00–24:00 晚子时仍取当日日柱，00:00–01:00 早子时取次日日柱）' });
  items.push({ key: 'trueSolarTime', label: '真太阳时', value: solar.adjusted
    ? `按出生地经度 ${longitude}° 校正，平太阳时差约 ${solar.shiftMinutes >= 0 ? '+' : ''}${solar.shiftMinutes} 分钟（含均时差近似），校正后 ${pad2(solar.hour)}:${pad2(solar.minute)}`
    : '未填出生地经度，按北京时间平太阳时排盘' });
  items.push({ key: 'leapMonthRule', label: '闰月归属', value: calendar === 'lunar'
    ? '农历先按近似折算至公历；闰月以节气中气归属判定，临界日期请核对公历再排'
    : '公历输入，不涉及农历闰月折算' });
  items.push({ key: 'hourBasis', label: '时柱取法', value: hourUnknown
    ? '时辰不详，时柱暂按午时占位，仅作结构参照'
    : `按所选 ${SHICHEN.find(s => s.branch === fp.hour.branch)?.branch || fp.hour.branch} 时（五鼠遁）取时柱` });

  const jieCandidates = [];
  for (const y of [year - 1, year, year + 1]) {
    for (const lon of JIEQI_BY_LONGITUDE) {
      const jd = solarTermJD(y, lon);
      jieCandidates.push({ name: JIE_NAME_BY_LON[lon], jd, diff: Math.abs(jd - adjJd) });
    }
  }
  const nearestJie = jieCandidates.sort((a, b) => a.diff - b.diff)[0];
  const jieHours = nearestJie ? Math.round(nearestJie.diff * 24) : 999;
  if (nearestJie && jieHours <= 36) {
    flags.push({ key: 'jie-boundary', level: 'attention', title: '临近节气交接',
      detail: `距「${nearestJie.name}」约 ${jieHours} 小时（${fmtMoment(nearestJie.jd)}），月柱以此刻换支；出生时刻或经度稍有出入，月柱可能不同，请以精确公历时刻与出生地复核。` });
  }
  const lichun = [solarTermJD(year - 1, 315), solarTermJD(year, 315), solarTermJD(year + 1, 315)]
    .map(jd => ({ jd, diff: Math.abs(jd - adjJd) })).sort((a, b) => a.diff - b.diff)[0];
  const lichunHours = Math.round(lichun.diff * 24);
  if (lichunHours <= 72) {
    flags.push({ key: 'lichun-boundary', level: 'attention', title: '临近立春交接',
      detail: `距立春约 ${lichunHours} 小时（${fmtMoment(lichun.jd)}），年柱以此刻为界；跨立春前后出生者请核对交接时刻。` });
  }
  const sh = solar.hour, sm = solar.minute;
  if (sh >= 23 || sh < 1) {
    flags.push({ key: 'zi-boundary', level: 'attention', title: sh >= 23 ? '晚子时（23:00–24:00）' : '早子时（00:00–01:00）',
      detail: web
        ? '子时换日有「子初换日」与「子正换日」两派：本盘采用子正换日（00:00 换日）。若按子初换日，晚子时与早子时的日柱取法会不同，可分别对照参考。'
        : '本盘采用子正换日（00:00 换日）；子时前后出生者对换日口径请留意。' });
  }
  const nearOddBoundary = (sh % 2 === 1 && sm >= 45) || (sh % 2 === 0 && sm <= 15);
  if (!hourUnknown && nearOddBoundary) {
    flags.push({ key: 'shichen-boundary', level: 'attention', title: '临近时辰交界',
      detail: `校正后时刻 ${pad2(sh)}:${pad2(sm)} 距相邻时辰交界不足 15 分钟；时刻或经度细微偏差会改变时柱，建议核对出生分钟。` });
  }
  if (!solar.adjusted) {
    flags.push({ key: 'true-solar', level: 'info', title: '未做真太阳时校正',
      detail: '未提供出生地经度，按北京时间平太阳时排盘。东西经度差较大地区，可填经度后再排以检视时柱与日柱临界。' });
  } else if (Math.abs(solar.shiftMinutes) >= 30) {
    flags.push({ key: 'true-solar-shift', level: 'info', title: '真太阳时校正幅度较大',
      detail: `本次校正约 ${solar.shiftMinutes >= 0 ? '+' : ''}${solar.shiftMinutes} 分钟，已按校正后时刻定日柱与时柱；不同流派对均时差取法略有差异。` });
  }
  if (calendar === 'lunar') {
    flags.push({ key: 'lunar-approx', level: 'attention', title: '农历折算口径',
      detail: '农历输入需先折算为公历再以节气定柱，折算存在近似；逢闰月或月末，请用公历日期复核。' });
  }
  if (hourUnknown) {
    flags.push({ key: 'hour-unknown', level: 'attention', title: '时辰不详',
      detail: '未定出生时辰，时柱按午时占位，仅作四柱结构参照；补齐时辰后时柱、大运起运与神煞参照会随之更新。' });
  }
  return {
    calibration: Object.fromEntries(items.map(i => [i.key, i.value])),
    calibrationItems: items.map(i => ({ ...i, value: sanitizeText(i.value).text })),
    uncertainties: flags.map(f => ({ ...f, detail: sanitizeText(f.detail).text })),
    hasBoundaryRisk: flags.some(f => f.level === 'attention'),
  };
}

export function paipanBazi({ calendar = 'gregorian', year, month, day, hour = 12, minute = 0, hourUnknown = false, gender = 'male', longitude = null }) {
  const y = Number(year), m = Number(month), d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > 31) {
    return { error: '出生日期格式有误', code: 'INVALID_DATE' };
  }
  let note = calendar === 'lunar' ? '农历输入按近似折算，请以公历日期核对以保证节气边界准确。' : '';
  let birth = { year: y, month: m, day: d, hour: hourUnknown ? 12 : Number(hour), minute: Number(minute) || 0 };

  const fp = fourPillarsOf({ ...birth, longitude });
  const adjJd = julianDay(birth.year, birth.month, birth.day, fp.solar.hour, fp.solar.minute);
  const cal = calibrationOf({ calendar, year: y, hourUnknown, longitude, fp, adjJd });
  const pillars = ['year', 'month', 'day', 'hour'].map(key => {
    const p = fp[key];
    const canggan = BRANCH_CANGGAN[p.branch];
    return {
      key,
      gan: p.stem, zhi: p.branch,
      stem: p.stem, branch: p.branch,
      stemWuxing: STEM_WUXING[p.stem], branchWuxing: BRANCH_WUXING[p.branch],
      shishen: shishenOf(fp.day.stem, p.stem),
      canggan: canggan.map((cg, i) => ({
        stem: cg, wuxing: STEM_WUXING[cg],
        role: i === 0 ? '主气' : i === 1 ? '中气' : '余气',
        shishen: shishenOf(fp.day.stem, cg),
      })),
      nayin: nayinOf(p.stem, p.branch),
    };
  });

  // 五行分布：天干 4 + 地支本气 4 + 藏干（中余气按 0.5 计）
  const counts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of pillars) {
    counts[STEM_WUXING[p.stem]] += 1;
    counts[BRANCH_WUXING[p.branch]] += 1;
    p.canggan.slice(1).forEach(c => { counts[c.wuxing] += 0.5; });
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const percent = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Math.round(v / total * 100)]));
  const strongest = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const weakest = Object.entries(counts).sort((a, b) => a[1] - b[1])[0][0];

  // 地支合冲刑害与空亡
  const branches = pillars.map(p => p.branch);
  const relations = [];
  for (let i = 0; i < branches.length; i++) {
    for (let j = i + 1; j < branches.length; j++) {
      const a = branches[i], b = branches[j];
      if (sixCombinations(a, b)) relations.push({ type: '六合', pair: `${a}${b}`, labels: ['年', '月', '日', '时'] });
      if (sixClashes(a, b)) relations.push({ type: '六冲', pair: `${a}${b}` });
      if (SANHE_GROUPS.some(g => g.includes(a) && g.includes(b))) relations.push({ type: '三合', pair: `${a}${b}` });
      if (HAI_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) relations.push({ type: '相害', pair: `${a}${b}` });
      if (XING_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) relations.push({ type: '相刑', pair: `${a}${b}` });
    }
  }
  const kongwang = xunkongOf(fp.day.stem, fp.day.branch);

  // 大运与近 10 年流年
  const dayun = computeDaYun(fp, gender, birth);
  const liunian = Array.from({ length: 10 }, (_, i) => {
    const ly = y + i;
    return {
      year: ly,
      gan: STEMS[((ly - 4) % 10 + 10) % 10],
      zhi: BRANCHES[((ly - 4) % 12 + 12) % 12],
      shishen: shishenOf(fp.day.stem, STEMS[((ly - 4) % 10 + 10) % 10]),
    };
  });

  // 传统注解栏（中性措辞）
  const traditionalNote = sanitizeText(
    `传统命理认为，本造日主${fp.day.stem}${STEM_WUXING[fp.day.stem]}，生于${fp.month.branch}月，${fp.solar.adjusted ? '已按经度校正（真太阳时）' : '未做经度校正'}；五行分布以${strongest}相对偏多、${weakest}相对偏少，仅作传统学说的结构参考，不按"缺什么补什么"作简单结论。月建以节气交接为准，年柱以立春为界。`
  ).text;

  const wuxing = { counts, percent, strongest, weakest };
  const classics = classicsInterpret({ fp, pillars, wuxing });
  const shichen = SHICHEN.find(s => s.branch === fp.hour.branch);
  return attachCompliance({
    calendar, input: { year: y, month: m, day: d, hour: hourUnknown ? null : Number(hour), minute: hourUnknown ? null : Number(minute), gender, longitude, hourUnknown },
    solar: fp.solar,
    note,
    ...cal,
    shichen: shichen ? `${shichen.branch}时（${shichen.range}）` : (hourUnknown ? '时辰不详' : ''),
    pillars,
    dayMaster: { stem: fp.day.stem, wuxing: STEM_WUXING[fp.day.stem] },
    wuxing,
    relations,
    kongwang,
    dayun,
    liunian,
    rhythm: rhythmOf(STEM_WUXING[fp.day.stem], dayun.steps, liunian),
    classics,
    methodPlain: methodPlainOf('bazi', [
      { label: '四柱', value: pillars.map(p => p.gan + p.zhi).join(' ') },
      { label: '日主', value: `${fp.day.stem}${STEM_WUXING[fp.day.stem]}` },
      { label: '月令', value: `${fp.month.branch}月` },
      { label: '五行偏多 / 偏少', value: `${wuxing.strongest} / ${wuxing.weakest}` },
      { label: '起运', value: `${dayun.direction} · ${dayun.startAge} 岁` },
      { label: '格局', value: classics.geju.name },
    ]),
    traditionalNote,
    tier: toTier(60),
    forNaming: {
      dayMasterWuxing: STEM_WUXING[fp.day.stem],
      favorableHint: `传统起名以喜用神方向取字，本造日主${fp.day.stem}${STEM_WUXING[fp.day.stem]}，需结合月令通根与全局生克综合判断，不按"缺什么补什么"。`,
    },
  });
}
