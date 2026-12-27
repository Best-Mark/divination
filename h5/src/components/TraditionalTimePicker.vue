<template>
  <div class="ttp">
    <button type="button" class="ttp-trigger" @click="openSheet">
      <span class="ttp-lines">
        <span class="ttp-solar">{{ triggerLine1 }}</span>
        <span class="ttp-lunar">{{ triggerLine2 }}</span>
      </span>
      <span class="ttp-caret" aria-hidden="true">▾</span>
    </button>

    <div v-if="open" class="sheet-mask" @click.self="open = false">
      <div class="sheet ttp-sheet">
        <div class="sheet-hd">
          <span>{{ label }}</span>
          <button class="btn sm ghost" @click="open = false">完成</button>
        </div>

        <div class="ttp-summary">
          <div class="ttp-sum-solar">{{ solarText }}</div>
          <div class="ttp-sum-lunar">{{ lunarText }}</div>
          <div class="ttp-sum-gz">{{ pillarText }}</div>
          <div v-if="err" class="ttp-err">{{ err }}</div>
        </div>

        <template v-if="mode !== 'hour'">
          <div class="ttp-cal-hd">
            <button class="ttp-nav" @click="shiftMonth(-1)" aria-label="上个月">‹</button>
            <b>{{ viewYear }}年{{ viewMonth }}月</b>
            <button class="ttp-nav" @click="shiftMonth(1)" aria-label="下个月">›</button>
            <button class="ttp-now" @click="pickNow">此刻</button>
          </div>
          <div class="ttp-week"><span v-for="w in WEEK_HEAD" :key="w">{{ w }}</span></div>
          <div class="ttp-grid">
            <template v-for="(c, i) in cells" :key="i">
              <span v-if="!c" class="ttp-cell empty"></span>
              <button v-else type="button" class="ttp-cell" :class="{ active: isSelectedDay(c) }" @click="pickDay(c)">
                <b>{{ c.solar.day }}</b>
                <small>{{ c.term || c.lunar?.short || '' }}</small>
              </button>
            </template>
          </div>
          <div v-if="calendar === 'lunar'" class="ttp-hint">格内为农历日与节气；点选即按该日农历年月日取值</div>
        </template>

        <template v-if="mode === 'date' && !withHourField">
          <div class="ttp-sub-title">当日十二时辰 · 子午卯酉为四正</div>
          <div class="ttp-shichen">
            <button
              v-for="(s, i) in SHICHEN" :key="s.branch" type="button"
              class="ttp-sc" :class="{ active: dateShichenIndex === i, zheng: i % 3 === 0 }"
              @click="pickDateShichen(i)"
            >
              <b>{{ s.branch }}</b>
              <small>{{ s.range }}</small>
              <span v-if="dayInfo?.shichen?.[i]?.gz" class="ttp-sc-gz">{{ dayInfo.shichen[i].gz }}</span>
            </button>
          </div>
        </template>

        <template v-else-if="mode !== 'date'">
          <div class="ttp-sub-title">时辰 · 子午卯酉为四正</div>
          <div class="ttp-shichen">
            <button
              v-for="(s, i) in SHICHEN" :key="s.branch" type="button"
              class="ttp-sc" :class="{ active: shichenIndex === i, zheng: i % 3 === 0 }"
              @click="pickShichen(i)"
            >
              <b>{{ s.branch }}</b>
              <small>{{ s.range }}</small>
              <span v-if="dayInfo?.shichen?.[i]?.gz" class="ttp-sc-gz">{{ dayInfo.shichen[i].gz }}</span>
            </button>
          </div>

          <div class="ttp-time-row">
            <span>精确时刻</span>
            <input v-model.number="hourEdit" type="number" min="0" max="23" class="ttp-num" aria-label="小时" /> 时
            <template v-if="mode !== 'hour'"><input v-model.number="minuteEdit" type="number" min="0" max="59" class="ttp-num" aria-label="分钟" /> 分</template>
            <span class="ttp-sc-name">{{ shichenText }}</span>
          </div>
          <button v-if="mode === 'hour' && allowUnknown" type="button" class="ttp-unknown"
            :class="{ active: cur.h === null }" @click="pickUnknown">时辰不详</button>
        </template>

        <button type="button" class="btn primary block" @click="open = false">{{ confirmText }}</button>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { lunarLabelOf } from '../utils/lunarText.js';

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  label: { type: String, default: '起卦时间' },
  // datetime: 日期+时辰，输出 YYYY-MM-DDTHH:mm；date: 仅日期，输出 YYYY-MM-DD；hour: 仅时辰，输出 0-23（或 ''）
  mode: { type: String, default: 'datetime' },
  // gregorian: 公历取值；lunar: 按农历年月日取值（格内仍显示对应公历与农历）
  calendar: { type: String, default: 'gregorian' },
  // mode=hour 时关联日期，可为公历或农历（随 calendar）
  date: { type: String, default: '' },
  // mode=date 时当日十二时辰对应小时（0–23），用于高亮与回显
  hour: { type: [String, Number], default: null },
  allowUnknown: { type: Boolean, default: false },
  // 页面已有独立的 mode="hour" 时辰选择器：日期只管日期，不重复回显/选择时辰
  withHourField: { type: Boolean, default: false },
  placeholder: { type: String, default: '请选择日期与时辰' },
});
const emit = defineEmits(['update:modelValue', 'pick-lunar', 'pick-shichen']);

const WEEK_HEAD = ['一', '二', '三', '四', '五', '六', '日'];
const SHICHEN = [
  { branch: '子', range: '23–01' }, { branch: '丑', range: '01–03' },
  { branch: '寅', range: '03–05' }, { branch: '卯', range: '05–07' },
  { branch: '辰', range: '07–09' }, { branch: '巳', range: '09–11' },
  { branch: '午', range: '11–13' }, { branch: '未', range: '13–15' },
  { branch: '申', range: '15–17' }, { branch: '酉', range: '17–19' },
  { branch: '戌', range: '19–21' }, { branch: '亥', range: '21–23' },
];

const pad = n => String(n).padStart(2, '0');
function parseVal(v, asHour = false) {
  if (asHour) {
    if (v === '' || v === null || v === undefined) return { h: null };
    const h = Number(v);
    return { h: Number.isFinite(h) ? Math.max(0, Math.min(23, Math.round(h))) : null };
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v || '');
  if (m) return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4] || 0, mi: +m[5] || 0 };
  return null;
}
function shichenIndexOf(h) { return Math.floor(((h + 1) % 24) / 2); }
function startHourOf(i) { return i === 0 ? 23 : i * 2 - 1; }

const open = ref(false);
const dateHour = ref(null);
const now = new Date();
const viewYear = ref(now.getFullYear()), viewMonth = ref(now.getMonth() + 1);
const monthData = ref(null), dayInfo = ref(null), selectedLeap = ref(false);
const err = ref('');
const dayCache = new Map(), monthCache = new Map(), lunarCache = new Map();

const cur = computed(() => parseVal(props.modelValue, props.mode === 'hour'));
const shichenIndex = computed(() => shichenIndexOf(cur.value?.h ?? 12));
const dateShichenIndex = computed(() => dateHour.value == null ? null : shichenIndexOf(Number(dateHour.value)));
const hasDate = computed(() => {
  if (props.mode === 'hour') return !!props.date;
  return !!cur.value;
});
const datePart = computed(() => {
  if (props.mode === 'hour') return parseVal(props.date, false);
  return cur.value;
});
const calendar = computed(() => props.calendar === 'lunar' ? 'lunar' : 'gregorian');
const lunarLabel = computed(() => {
  const c = datePart.value;
  if (!c || calendar.value !== 'lunar') return '';
  return dayInfo.value?.lunar?.label || lunarLabelOf(c.mo, c.d);
});
const dateLabel = computed(() => {
  const c = datePart.value;
  if (!c) return '';
  return calendar.value === 'lunar' ? lunarLabel.value : `公历${c.y}年${c.mo}月${c.d}日`;
});
const solarText = computed(() => {
  const c = datePart.value;
  if (!c) return '请选择日期';
  const src = calendar.value === 'lunar' && dayInfo.value?.solar ? dayInfo.value.solar : null;
  const base = src ? { year: src.year, month: src.month, day: src.day } : { year: c.y, month: c.mo, day: c.d };
  const h = props.mode === 'date' ? null : cur.value?.h;
  const mi = props.mode === 'date' ? null : cur.value?.mi;
  return `${calendar.value === 'lunar' ? '对应公历' : '公历'} ${base.year}年${base.month}月${base.day}日${h == null ? '' : ` ${pad(h)}:${pad(mi || 0)}`}`;
});
const shichenText = computed(() => {
  const s = SHICHEN[shichenIndex.value];
  const gz = dayInfo.value?.shichen?.[shichenIndex.value]?.gz || '';
  return `${s.branch}时（${s.range}）${gz ? ' · ' + gz + '时' : ''}`;
});
const lunarText = computed(() => {
  const label = dayInfo.value?.lunar?.label || '';
  if (props.mode === 'hour') return `${label ? label + ' · ' : ''}${shichenText.value}`;
  return `${calendar.value === 'lunar' ? lunarLabel.value + ' · ' : (label ? label + ' · ' : '')}${dayInfo.value?.ganzhi?.day ? dayInfo.value.ganzhi.day + '日' : ''}`;
});
const pillarText = computed(() => {
  const g = dayInfo.value?.ganzhi;
  if (!g) return '干支四柱推算中…';
  if (props.mode === 'date') {
    if (dateShichenIndex.value == null) return `${g.year}年 · ${g.month}月 · ${g.day}日`;
    const hg = dayInfo.value?.shichen?.[dateShichenIndex.value]?.gz || '—';
    return `${g.year}年 · ${g.month}月 · ${g.day}日 · ${hg}时`;
  }
  const hg = dayInfo.value?.shichen?.[shichenIndex.value]?.gz || '—';
  return `${g.year}年 · ${g.month}月 · ${g.day}日 · ${hg}时`;
});
const triggerLine1 = computed(() => {
  if (props.mode === 'hour') {
    if (cur.value?.h == null) return props.allowUnknown ? '时辰不详' : (props.placeholder || '请选择时辰');
    return shichenText.value;
  }
  if (!cur.value) return props.placeholder;
  const h = props.mode === 'datetime' ? ` ${pad(cur.value.h)}:${pad(cur.value.mi)}` : '';
  return `${dateLabel.value}${h}`;
});
const triggerLine2 = computed(() => {
  if (props.mode === 'hour') {
    if (cur.value?.h == null) return '';
    return `精确 ${pad(cur.value.h)}:${pad(cur.value.mi || 0)}`;
  }
  if (!hasDate.value) return '农历 · 干支 · 十二时辰';
  const dayGz = dayInfo.value?.ganzhi?.day ? ' · ' + dayInfo.value.ganzhi.day + '日' : '';
  if (calendar.value === 'lunar') return `${solarText.value}${dayGz}`;
  const label = dayInfo.value?.lunar?.label || '';
  if (props.mode === 'date') {
    const sc = props.withHourField || dateShichenIndex.value == null ? '' : ' · ' + SHICHEN[dateShichenIndex.value].branch + '时';
    return `${label}${dayGz}${sc}`;
  }
  return `${label ? label + ' · ' : ''}${shichenText.value}`;
});
const confirmText = computed(() => props.mode === 'date'
  ? (props.withHourField || dateShichenIndex.value == null ? '确定日期' : '确定日期与时辰')
  : (props.mode === 'hour' ? '确定时辰' : '确定起卦时间'));
const cells = computed(() => {
  const md = monthData.value;
  if (!md) return [];
  const list = [];
  for (let i = 0; i < ((md.firstWeekday || 0) + 6) % 7; i++) list.push(null);
  for (const d of md.days || []) list.push(d);
  while (list.length % 7) list.push(null);
  return list;
});

function emitVal(next) {
  if (props.mode === 'hour') {
    emit('update:modelValue', next.unknown ? '' : Math.max(0, Math.min(23, Number(next.h) || 0)));
    return;
  }
  const y = Math.max(1900, Math.min(2100, Number(next.y) || 2026));
  const mo = Math.max(1, Math.min(12, Number(next.mo) || 1));
  const maxD = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const d = Math.max(1, Math.min(maxD, Number(next.d) || 1));
  const h = Math.max(0, Math.min(23, Number(next.h) || 0));
  const mi = Math.max(0, Math.min(59, Number(next.mi) || 0));
  if (props.mode === 'date') emit('update:modelValue', `${y}-${pad(mo)}-${pad(d)}`);
  else emit('update:modelValue', `${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}`);
}
const hourEdit = computed({
  get: () => cur.value?.h ?? 12,
  set: v => emitVal({ ...(cur.value || {}), h: v, unknown: false }),
});
const minuteEdit = computed({
  get: () => cur.value?.mi ?? 0,
  set: v => { if (props.mode === 'datetime') emitVal({ ...cur.value, mi: v }); },
});

async function loadSolarDay(y, mo, d) {
  const key = `${y}-${mo}-${d}`;
  if (dayCache.has(key)) { dayInfo.value = dayCache.get(key); return dayCache.get(key); }
  try {
    const r = await apiPost('/api/huangli/solar', { year: y, month: mo, day: d, save: false });
    if (r.error) throw new Error(r.error);
    dayCache.set(key, r);
    dayInfo.value = r;
    err.value = '';
    return r;
  } catch { err.value = '历法信息暂不可用，仍可按公历与时辰选择'; return null; }
}
async function loadLunarDay(y, mo, d, leap = false) {
  const key = `${y}-${mo}-${d}-${leap ? '闰' : ''}`;
  if (lunarCache.has(key)) { dayInfo.value = lunarCache.get(key); return lunarCache.get(key); }
  try {
    const r = await apiPost('/api/huangli/lunar', { year: y, month: mo, day: d, leap, save: false });
    if (r.error) throw new Error(r.error);
    lunarCache.set(key, r);
    dayInfo.value = r;
    err.value = '';
    return r;
  } catch { err.value = '农历历法信息暂不可用，可改按公历查询'; return null; }
}
async function loadMonth(y, mo) {
  const key = `${y}-${mo}`;
  if (monthCache.has(key)) { monthData.value = monthCache.get(key); return; }
  try {
    const r = await apiGet(`/api/huangli/month?year=${y}&month=${mo}`);
    monthCache.set(key, r);
    monthData.value = r;
  } catch { err.value = '月历暂不可用，可直接点选时辰'; }
}
function syncDayInfo() {
  const c = datePart.value;
  if (!c) { dayInfo.value = null; return; }
  if (calendar.value === 'lunar') loadLunarDay(c.y, c.mo, c.d, selectedLeap.value);
  else loadSolarDay(c.y, c.mo, c.d);
}
function openSheet() {
  const c = datePart.value || { y: now.getFullYear(), mo: now.getMonth() + 1, d: now.getDate() };
  viewYear.value = c.y;
  viewMonth.value = c.mo;
  dateHour.value = props.mode === 'date' && props.hour !== null && props.hour !== '' ? Number(props.hour) : null;
  open.value = true;
  syncDayInfo();
  loadMonth(c.y, c.mo);
}
function shiftMonth(delta) {
  let y = viewYear.value, mo = viewMonth.value + delta;
  if (mo < 1) { mo = 12; y -= 1; }
  if (mo > 12) { mo = 1; y += 1; }
  viewYear.value = y; viewMonth.value = mo;
  loadMonth(y, mo);
}
function isSelectedDay(c) {
  if (calendar.value !== 'lunar') {
    const curD = datePart.value;
    return !!curD && c.solar.year === curD.y && c.solar.month === curD.mo && c.solar.day === curD.d;
  }
  const dayInfoL = dayInfo.value?.lunar;
  return !!dayInfoL && c.lunar?.month === dayInfoL.month && c.lunar?.day === dayInfoL.day
    && !!c.lunar?.leap === selectedLeap.value;
}
async function pickDay(c) {
  const { year: y, month: mo, day: d } = c.solar;
  const r = await loadSolarDay(y, mo, d);
  if (calendar.value === 'lunar' && r?.lunar) {
    const l = r.lunar;
    selectedLeap.value = !!l.leap;
    emitVal({ ...(cur.value || { h: 12, mi: 0 }), y: l.year, mo: l.month, d: l.day });
    emit('pick-lunar', { year: l.year, month: l.month, day: l.day, leap: !!l.leap, solar: c.solar });
  } else {
    emitVal({ ...(cur.value || { h: 12, mi: 0 }), y, mo, d });
  }
}
function pickDateShichen(i) {
  const h = startHourOf(i);
  dateHour.value = h;
  emit('pick-shichen', { branch: SHICHEN[i].branch, index: i, startHour: h, gz: dayInfo.value?.shichen?.[i]?.gz || '' });
}
function pickShichen(i) {
  emitVal({ ...(cur.value || {}), h: startHourOf(i), mi: 0, unknown: false });
}
function pickUnknown() {
  emitVal({ unknown: true });
}
function pickNow() {
  const n = new Date();
  const next = { y: n.getFullYear(), mo: n.getMonth() + 1, d: n.getDate(), h: n.getHours(), mi: n.getMinutes() };
  viewYear.value = next.y; viewMonth.value = next.mo;
  if (props.mode === 'date' && !props.withHourField) pickDateShichen(shichenIndexOf(next.h));
  emitVal(next);
  loadMonth(next.y, next.mo);
  loadSolarDay(next.y, next.mo, next.d);
}
watch(() => [props.modelValue, props.date, props.calendar, props.mode], () => {
  if (calendar.value !== 'lunar') selectedLeap.value = false;
  syncDayInfo();
}, { immediate: true });
watch(() => props.hour, h => {
  if (props.mode === 'date') dateHour.value = h === null || h === '' ? null : Number(h);
});
</script>
<style scoped>
.ttp-trigger { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; border: 1px solid var(--line); background: #fff; border-radius: 8px; padding: 9px 11px; color: var(--ink); font: inherit; min-height: 46px; }
.ttp-lines { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ttp-solar { font-size: 16px; font-weight: 700; }
.ttp-lunar { font-size: 12px; color: var(--accent); font-family: var(--font-gu); line-height: 1.4; }
.ttp-caret { color: var(--ink-2); flex: none; }
.ttp-sheet { max-width: 560px; }
.ttp-summary { padding: 10px 12px; border: 1px solid rgba(154,123,79,.45); border-radius: 8px; background: var(--paper); margin-bottom: 12px; }
.ttp-sum-solar { font-size: 15px; font-weight: 700; }
.ttp-sum-lunar { font-size: 13px; color: var(--accent); font-family: var(--font-gu); margin-top: 2px; }
.ttp-sum-gz { font-size: 12px; color: var(--ink-2); margin-top: 4px; letter-spacing: .5px; }
.ttp-err { font-size: 11px; color: var(--warn); margin-top: 4px; }
.ttp-cal-hd { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.ttp-cal-hd b { flex: 1; font-family: var(--font-gu); font-size: 15px; }
.ttp-nav { width: 36px; height: 36px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper-2); color: var(--ink); font-size: 20px; line-height: 1; }
.ttp-now { border: 1px solid var(--line); border-radius: 8px; background: var(--paper-2); color: var(--accent); font-size: 12px; padding: 6px 10px; min-height: 36px; }
.ttp-week, .ttp-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.ttp-week span { text-align: center; font-size: 11px; color: var(--ink-2); padding: 4px 0; }
.ttp-cell { min-height: 46px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--ink); padding: 2px 0; }
.ttp-cell b { font-size: 14px; line-height: 1.2; }
.ttp-cell small { font-size: 10px; color: var(--ink-2); line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.ttp-cell.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.ttp-cell.active small { color: #fff6e9; }
.ttp-hint { font-size: 11px; color: var(--ink-2); margin-top: 6px; }
.ttp-sub-title { font-size: 13px; font-weight: 700; color: var(--ink); margin: 14px 0 8px; padding-left: 8px; border-left: 3px solid var(--gold); }
.ttp-shichen { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.ttp-sc { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-height: 54px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper-2); color: var(--ink); padding: 4px 2px; }
.ttp-sc b { font-family: var(--font-gu); font-size: 16px; line-height: 1.2; }
.ttp-sc small { font-size: 10px; color: var(--ink-2); line-height: 1.1; }
.ttp-sc-gz { font-size: 10px; color: var(--gold); line-height: 1.1; }
.ttp-sc.zheng b { color: var(--accent); }
.ttp-sc.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.ttp-sc.active b, .ttp-sc.active small, .ttp-sc.active .ttp-sc-gz { color: #fff6e9; }
.ttp-time-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 12px 0; font-size: 13px; color: var(--ink-2); }
.ttp-num { width: 56px; border: 1px solid var(--line); border-radius: 6px; background: #fff; color: var(--ink); padding: 5px 6px; text-align: center; font-size: 15px; }
.ttp-sc-name { margin-left: auto; font-family: var(--font-gu); color: var(--accent); font-size: 12px; }
.ttp-unknown { width: 100%; min-height: 40px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper-2); color: var(--ink-2); font: inherit; font-size: 13px; margin-bottom: 10px; }
.ttp-unknown.active { background: var(--accent); border-color: var(--accent); color: #fff; }
@media (max-width: 420px) {
  .ttp-shichen { grid-template-columns: repeat(4, 1fr); }
  .ttp-sc-name { margin-left: 0; width: 100%; }
}
</style>
