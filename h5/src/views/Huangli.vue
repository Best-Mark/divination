<template>
  <div class="page page-huangli">
    <div class="page-title">老黄历 · 黄黑道宜忌</div>
    <div class="tip hl-intro" style="margin-top:0">
      日历逐日列出公历、农历、干支、二十四节气、建除与黄黑道；宜忌与冲煞均按传统民俗说法整理，供文化阅读参考。
    </div>

    <div class="card hl-form">
      <div class="row" style="margin-bottom:12px">
        <button v-for="t in modes" :key="t.k" class="chip fx-tap" :class="{ active: mode === t.k }" @click="mode = t.k">{{ t.name }}</button>
        <button class="chip fx-tap" style="margin-left:auto" @click="useToday">查今天</button>
      </div>

      <!-- 月历视图 -->
      <template v-if="mode === 'month'">
        <div class="hl-month-nav">
          <button class="btn sm fx-tap" @click="shiftMonth(-1)">‹ 上月</button>
          <b>{{ monthData.year }}年{{ monthData.month }}月</b>
          <button class="btn sm fx-tap" @click="shiftMonth(1)">下月 ›</button>
        </div>
        <div v-if="monthLoading" class="loading">正在排布月历…</div>
        <template v-else-if="monthData.days">
          <div class="hl-cal-head"><span v-for="w in ['日','一','二','三','四','五','六']" :key="w">{{ w }}</span></div>
          <div class="hl-cal-grid">
            <span v-for="i in monthData.firstWeekday" :key="'b' + i" class="hl-cal-blank"></span>
            <button v-for="d in monthData.days" :key="d.solar.day" class="hl-cal-cell fx-tap"
              :class="{ today: isToday(d.solar), chosen: chosenDay === d.solar.day, term: !!d.term, huangdao: d.huangdao.type === '黄道' }"
              @click="pickDay(d)">
              <span class="hl-cal-num">{{ d.solar.day }}</span>
              <span class="hl-cal-lunar">{{ d.term || d.lunar?.short }}</span>
              <span class="hl-cal-gz">{{ d.ganzhi.day }}</span>
              <span class="hl-cal-jc">{{ d.jianchu.ico }}{{ d.jianchu.name }}</span>
            </button>
          </div>
          <div class="hl-cal-legend">
            <span><i class="dot term"></i>节气</span>
            <span><i class="dot hd"></i>黄道日</span>
            <span><i class="dot today"></i>今天</span>
            <span class="muted">点任意日期看当日详情</span>
          </div>
          <div v-if="monthData.solarTerms.length" class="hl-month-terms">
            <b style="font-size:13px">本月节气</b>
            <div class="row" style="margin-top:6px">
              <span v-for="s in monthData.solarTerms" :key="s.name" class="tag ok">{{ s.name }} · {{ monthData.month }}月{{ s.day }}日</span>
            </div>
          </div>
        </template>
      </template>

      <!-- 农历选日 -->
      <template v-else-if="mode === 'lunar'">
        <div class="field"><label>农历日期（点选公历月历，格内标注农历与节气）</label>
          <TraditionalTimePicker mode="date" calendar="lunar" v-model="lunarDate" label="农历日期" placeholder="请选择农历日期" @pick-lunar="onPickLunar" />
        </div>
      </template>
      <!-- 公历选日 -->
      <template v-else>
        <div class="field" style="margin-bottom:8px"><label>公历日期</label>
          <TraditionalTimePicker mode="date" v-model="sdate" label="公历日期" placeholder="请选择公历日期" />
        </div>
      </template>

      <button v-if="mode !== 'month'" class="btn primary block fx-tap fx-glow" style="margin-top:8px" :disabled="loading" @click="query">
        {{ loading ? '查阅中…' : '查阅当日黄历 →' }}
      </button>
    </div>

    <!-- 单日详情（月历点选或农历/公历查询共用） -->
    <template v-if="data && !data.error">
      <div class="card fx-pop" style="border-top:3px solid var(--accent)">
        <div class="hl-head">
          <div>
            <div class="hl-lunar">{{ data.lunar ? data.lunar.label : '—' }}</div>
            <div class="muted" style="font-size:12px">{{ fmtSolar(data.solar) }} · 星期{{ data.weekday }} · {{ data.summary ? '今日黄历' : (data.calendar === 'lunar' ? '按农历查询' : '按公历查询') }}</div>
          </div>
          <div v-if="data.jieqi?.isTermDay" class="hl-term-badge">今日节气 · {{ data.jieqi.current.name }}</div>
        </div>
        <div v-if="data.summary" class="hl-summary">{{ data.summary }}</div>

        <div class="section-title" style="margin:14px 0 8px">干支四柱与节气</div>
        <div class="hl-pillars">
          <div class="hl-pillar"><span class="muted">年柱</span><b>{{ data.ganzhi.year }}</b><small>{{ data.ganzhi.shengxiao }}年</small></div>
          <div class="hl-pillar"><span class="muted">月柱</span><b>{{ data.ganzhi.month }}</b><small>节气定月</small></div>
          <div class="hl-pillar"><span class="muted">日柱</span><b>{{ data.ganzhi.day }}</b><small>纳音{{ data.ganzhi.nayin }}</small></div>
          <div class="hl-pillar"><span class="muted">时柱</span><b>{{ data.ganzhi.hour }}</b><small>午时·马 参考</small></div>
        </div>
        <div class="hl-jieqi">
          <div><span class="tag ok">当前节气 · {{ data.jieqi.current?.name || '—' }}</span> <span class="muted" style="font-size:12px">{{ fmtCnDate(data.jieqi.current?.date) }}</span></div>
          <div><span class="tag mid">下一节气 · {{ data.jieqi.next?.name || '—' }}</span> <span class="muted" style="font-size:12px">{{ fmtCnDate(data.jieqi.next?.date) }}{{ data.jieqi.next?.days != null ? `（${data.jieqi.next.days} 天后）` : '' }}</span></div>
        </div>
        <div class="muted" style="font-size:12px;margin-top:8px">{{ data.ganzhi.note }}</div>

        <div class="hl-main">
          <div class="hl-jc">
            <span class="hl-ico">{{ data.jianchu.ico }}</span>
            <b class="hl-jc-name">{{ data.jianchu.full }}</b>
            <span class="tag" :class="data.huangdao.type === '黄道' ? 'ok' : 'mid'">{{ data.huangdao.type }} · {{ data.huangdao.name }}</span>
          </div>
          <p class="hl-note">{{ data.jianchu.note }}</p>
          <p class="hl-note muted">{{ data.huangdao.note }}</p>
        </div>
      </div>

      <div class="card fx-pop hl-yiji">
        <div class="hl-col">
          <div class="hl-col-title ok">宜 · 传统说法</div>
          <div class="row"><span v-for="y in data.jianchu.yi" :key="y" class="hl-item-tag ok">{{ y }}</span></div>
        </div>
        <div class="hl-col">
          <div class="hl-col-title warn">忌 · 传统说法</div>
          <div class="row"><span v-for="j in data.jianchu.ji" :key="j" class="hl-item-tag warn">{{ j }}</span></div>
        </div>
      </div>

      <div class="card fx-pop">
        <div class="row" style="align-items:center">
          <span class="tag mid">冲 {{ data.chongsha.chong }}</span>
          <span class="tag">煞 {{ data.chongsha.direction }}方</span>
          <span class="tag ok">值神 · {{ data.zhiri }}</span>
        </div>
        <p style="margin:10px 0 12px;font-size:14px">{{ data.chongsha.text }}</p>
        <div class="hl-score">
          <div class="score-ring hl-ring" :class="'tier-' + tc(data.tier)"><b>{{ data.score }}</b><span class="tier-text" :class="'tier-' + tc(data.tier)" style="font-size:10px">{{ data.tier }}</span></div>
          <div>
            <div style="font-weight:700;font-size:13px">{{ data.scoreNote }}</div>
            <div class="muted" style="font-size:12px;margin-top:4px">黄道日与黑道日仅作传统分类，不代表事情结果。</div>
          </div>
        </div>
      </div>

      <!-- 民俗名录：纳音 / 胎神 / 二十八星宿 / 彭祖百忌 / 吉神方位 -->
      <div class="card fx-pop hl-folk">
        <div class="section-title" style="margin-top:0">传统历书名录 <TermHelp term="tier" /></div>
        <div class="hl-folk-grid">
          <div class="hl-folk-cell"><span class="muted">纳音</span><b>{{ data.ganzhi.nayin }}</b></div>
          <div class="hl-folk-cell"><span class="muted">胎神</span><b>{{ data.taishen }}</b></div>
          <div class="hl-folk-cell">
            <span class="muted">二十八星宿</span>
            <b><span class="hl-xiu-g" :title="data.xingxiu.yao + '曜'">{{ yaoGlyphOf(data.xingxiu.yao) }}</span><span class="tag" :class="tc(data.xingxiu.tier)">{{ data.xingxiu.full }}</span></b>
          </div>
          <div class="hl-folk-cell"><span class="muted">彭祖百忌</span><b>{{ data.pengzu.stem }} · {{ data.pengzu.branch }}</b></div>
        </div>
        <div class="hl-folk-dir" v-if="data.daily">
          <span class="muted">吉神方位</span>
          <span class="tag">喜神 {{ data.daily.direction.xishen }}</span>
          <span class="tag">财神 {{ data.daily.direction.caishen }}</span>
          <span class="tag">福神 {{ data.daily.direction.fushen }}</span>
        </div>
        <details class="hl-lore">
          <summary>名录释义 · 这些说法从哪来</summary>
          <div class="hl-lore-row"><b>纳音</b><span>{{ data.nayinLore }}</span></div>
          <div class="hl-lore-row"><b>胎神</b><span>{{ data.taishenLore }}</span></div>
          <div class="hl-lore-row" v-if="data.xingxiu?.lore"><b>二十八星宿 · {{ data.xingxiu.palace }}</b><span>{{ data.xingxiu.lore }}</span></div>
          <div class="hl-lore-row" v-if="data.pengzu?.stem"><b>彭祖百忌 · {{ data.pengzu.stem }}</b><span>{{ data.pengzu.stemLore }}</span></div>
          <div class="hl-lore-row" v-if="data.pengzu?.branch"><b>彭祖百忌 · {{ data.pengzu.branch }}</b><span>{{ data.pengzu.branchLore }}</span></div>
        </details>
        <div class="muted" style="font-size:11px;margin-top:8px">以上为传统历书神煞与口诀名录，不同流派口径略有差异，仅供文化阅读。</div>
      </div>

      <!-- 吉神宜趋 / 凶神宜忌 -->
      <div class="card fx-pop" v-if="data.jishen?.length || data.xiongshen?.length">
        <div class="hl-yiji">
          <div class="hl-col">
            <div class="hl-col-title ok">吉神宜趋 · 传统名录</div>
            <div class="row"><span v-for="s in data.jishen" :key="s" class="hl-item-tag ok">{{ s }}</span></div>
          </div>
          <div class="hl-col">
            <div class="hl-col-title weak">凶神宜忌 · 传统名录</div>
            <div class="row"><span v-for="s in data.xiongshen" :key="s" class="hl-item-tag weak">{{ s }}</span></div>
          </div>
        </div>
        <details class="hl-lore" v-if="data.jishenLore?.length || data.xiongshenLore?.length">
          <summary>神煞释义 · 逐条看来历与民俗读法</summary>
          <div class="hl-lore-row" v-for="s in data.jishenLore" :key="'j' + s.name"><b class="ok">{{ s.name }}</b><span>{{ s.text }}</span></div>
          <div class="hl-lore-row" v-for="s in data.xiongshenLore" :key="'x' + s.name"><b class="weak">{{ s.name }}</b><span>{{ s.text }}</span></div>
        </details>
      </div>

      <!-- 十二时辰罗盘（子午卯酉四正） -->
      <div class="card fx-pop" v-if="data.shichen?.length">
        <div class="section-title" style="margin-top:0">十二时辰罗盘 <TermHelp term="tier" /></div>
        <ShichenDial :shichen="data.shichen" :active="scOpen" @select="i => scOpen = scOpen === i ? -1 : i" />
      </div>

      <!-- 十二时辰速览（三档配色） -->
      <div class="card fx-pop" v-if="data.shichen?.length">
        <div class="section-title" style="margin-top:0">十二时辰速览 <TermHelp term="tier" /></div>
        <div class="hl-sc-strip">
          <button v-for="(s, i) in data.shichen" :key="i" class="hl-sc-pill" :class="'tier-' + tc(s.tier)"
            @click="scOpen = scOpen === i ? -1 : i">
            <b :class="{ zheng: s.zheng }">{{ s.branch }}</b>
            <small>{{ s.shengxiao }} · {{ s.alias }}</small>
            <span class="tag" :class="tc(s.tier)">{{ s.gz }} · {{ s.god }}</span>
          </button>
        </div>
        <div class="muted" style="font-size:11px;margin-top:8px">子午卯酉为四正位（朱砂标出）；时辰值神按黄道／黑道分列，以绿／红棕两色呈现传统分类，点选可看该时辰细目。</div>
      </div>

      <!-- 时辰宜忌及方位细目 -->
      <div class="card fx-pop" v-if="data.shichen?.length">
        <div class="section-title" style="margin-top:0">时辰宜忌及方位细目</div>
        <div v-for="(s, i) in data.shichen" :key="i" class="hl-sc-row" :class="{ open: scOpen === i }">
          <button class="hl-sc-head" @click="scOpen = scOpen === i ? -1 : i">
            <b :class="{ zheng: s.zheng }">{{ s.branch }}时</b>
            <span class="muted" style="font-size:12px">{{ s.gz }} · {{ s.shengxiao }} · {{ s.wuxing }} · {{ s.alias }}（{{ s.time }}）</span>
            <span class="tag" :class="tc(s.tier)">{{ s.godType }} · {{ s.god }}</span>
            <span class="hl-sc-arrow">{{ scOpen === i ? '▴' : '▾' }}</span>
          </button>
          <div v-if="scOpen === i" class="hl-sc-body">
            <div class="muted" style="font-size:12px">冲煞：冲{{ s.chongsha.chong }} 煞{{ s.chongsha.direction }}方</div>
            <div class="row" style="margin-top:6px"><span class="tag ok">宜 {{ s.yi.join(' · ') }}</span></div>
            <div class="row" style="margin-top:6px"><span class="tag weak">忌 {{ s.ji.join(' · ') }}</span></div>
            <div class="row" style="margin-top:8px">
              <span class="tag">喜神 {{ s.direction.xishen }}</span>
              <span class="tag">财神 {{ s.direction.caishen }}</span>
              <span class="tag">福神 {{ s.direction.fushen }}</span>
            </div>
            <div class="hl-lore-row" v-if="s.godLore"><b>值神 · {{ s.god }}</b><span>{{ s.godLore }}</span></div>
            <div class="hl-lore-row" v-if="s.aliasLore"><b>时辰古称 · {{ s.alias }}</b><span>{{ s.aliasLore }}</span></div>
          </div>
        </div>
        <div class="muted" style="font-size:11px;margin-top:8px">时辰宜忌与方位按传统民俗整理，作文化阅读与生活参考。</div>
      </div>

      <div v-if="data.daily" class="card fx-pop hl-daily">
        <div class="section-title" style="margin-top:0">今日生活小记 <TermHelp term="tier" /></div>
        <div class="hl-daily-status">
          <span class="tag" :class="tc(data.daily.status.tier)">{{ data.daily.status.tier }}</span>
          <span style="font-size:13px">{{ data.daily.status.theme }}</span>
        </div>
        <div class="hl-daily-grid">
          <div class="hl-daily-cell">
            <div class="muted" style="font-size:11px">今日色系 · 穿搭灵感</div>
            <div class="hl-color-row">
              <i class="hl-color-dot" :style="{ background: data.daily.color.hex }"></i>
              <b>{{ data.daily.color.name }}</b>
            </div>
            <div class="muted" style="font-size:11px">{{ data.daily.color.outfit }}</div>
          </div>
          <div class="hl-daily-cell">
            <div class="muted" style="font-size:11px">民俗方位 · 传统说法</div>
            <div class="row" style="gap:6px;margin-top:4px">
              <span class="tag">喜神 {{ data.daily.direction.xishen }}</span>
              <span class="tag">福神 {{ data.daily.direction.fushen }}</span>
              <span class="tag">财神 {{ data.daily.direction.caishen }}</span>
            </div>
          </div>
        </div>
        <div class="muted" style="font-size:11px;margin-top:8px">{{ data.daily.note }}</div>
      </div>

        <ShareResultBar module="huangli" :result="data" />
        <div class="muted" style="font-size:12px">涉及健康、投资、法律事务请咨询专业人士。</div>
    </template>
    <div v-else-if="err" class="error-box">{{ err }}</div>

    <!-- 老黄历文化小知识（折叠） -->
    <div v-if="data?.knowledge?.length" class="card">
      <div class="section-title" style="margin-top:0">老黄历小知识</div>
      <div class="layer" v-for="(k, i) in data.knowledge" :key="i">
        <div class="layer-hd" @click="knowOpen = knowOpen === i ? -1 : i"><span>{{ k.title }}</span><span>{{ knowOpen === i ? '▴' : '▾' }}</span></div>
        <div v-if="knowOpen === i" class="layer-bd">{{ k.text }}</div>
      </div>
    </div>

    <!-- 干支与节气基础对照表 -->
    <template v-if="base">
      <div class="card">
        <div class="section-title" style="margin:0 0 8px">十天干 · 十二地支与生肖</div>
        <div class="muted" style="font-size:12px;margin-bottom:6px">十天干</div>
        <div class="row"><span v-for="s in base.stems" :key="s.name" class="tag">{{ s.name }}（{{ s.wuxing }}）</span></div>
        <div class="muted" style="font-size:12px;margin:10px 0 6px">十二地支与生肖</div>
        <div class="row"><span v-for="b in base.branches" :key="b.name" class="tag mid">{{ b.name }} · {{ b.shengxiao }}</span></div>
      </div>
      <div class="card">
        <div class="section-title" style="margin:0 0 8px">二十四节气（按太阳视黄经）</div>
        <div class="hl-terms-grid">
          <span v-for="t in base.solarTerms" :key="t.name" class="hl-term-item" :class="{ jie: t.isJie }">
            <b>{{ t.name }}</b><small>{{ t.approx }}</small><em v-if="t.isJie">节</em>
          </span>
        </div>
        <div class="muted" style="font-size:12px;margin-top:8px">标「节」者为十二节，传统历法以「节」交接划分月支；其余十二为「气」。具体交节时刻以权威历书为准。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin:0 0 8px">六十甲子纳音</div>
        <div class="row"><span v-for="(n, i) in base.nayin" :key="i" class="tag" style="font-size:11px">{{ i + 1 }} {{ n }}</span></div>
      </div>
    </template>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, computed, onMounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import TermHelp from '../components/TermHelp.vue';
import ShichenDial from '../components/ShichenDial.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import { tierClass as tc } from '../utils/tier.js';
import { yaoGlyphOf } from '../config/symbols.js';

const pad = n => String(n).padStart(2, '0');
const modes = [{ k: 'month', name: '月历' }, { k: 'lunar', name: '按农历查' }, { k: 'solar', name: '按公历查' }];
const mode = ref('month');
const today = new Date();
const ly = ref(today.getFullYear()), lm = ref(1), ld = ref(1), lleap = ref(false);
const sdate = ref(fmtDate(today));
const curYear = ref(today.getFullYear()), curMonth = ref(today.getMonth() + 1);
const monthData = ref({}), monthLoading = ref(false), chosenDay = ref(today.getDate());
const data = ref(null), base = ref(null), loading = ref(false), err = ref('');
const scOpen = ref(-1), knowOpen = ref(-1);
const lunarDate = computed({
  get: () => `${ly.value}-${pad(lm.value)}-${pad(ld.value)}`,
  set: v => {
    const [y, m, d] = (v || '').split('-').map(Number);
    if (y && m && d) { ly.value = y; lm.value = m; ld.value = d; }
  },
});
function onPickLunar(p) {
  ly.value = p.year; lm.value = p.month; ld.value = p.day; lleap.value = !!p.leap;
}

function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fmtSolar(s) {
  return s ? `${s.year}年${s.month}月${s.day}日` : '';
}
function fmtCnDate(d) {
  return d ? `${d.year}年${d.month}月${d.day}日` : '';
}
function isToday(s) {
  return s.year === today.getFullYear() && s.month === today.getMonth() + 1 && s.day === today.getDate();
}
async function syncTodayLunar() {
  try {
    const r = await apiPost('/api/huangli/solar', {
      year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate(), save: false,
    });
    if (r.lunar) onPickLunar({ ...r.lunar, leap: !!r.lunar.leap });
  } catch {}
}
onMounted(async () => {
  try { base.value = await apiGet('/api/meta/huangli'); } catch {}
  await syncTodayLunar();
  await loadMonth();
});

async function loadMonth() {
  monthLoading.value = true;
  try { monthData.value = await apiGet(`/api/huangli/month?year=${curYear.value}&month=${curMonth.value}`); }
  catch (e) { err.value = e.message; }
  finally { monthLoading.value = false; }
  // 默认展示今天（当月内）或本月首日
  const d = (monthData.value.days || []).find(x => isToday(x.solar)) || monthData.value.days?.[0];
  if (d) await showDay(d);
}
function shiftMonth(step) {
  let y = curYear.value, m = curMonth.value + step;
  if (m < 1) { m = 12; y -= 1; }
  if (m > 12) { m = 1; y += 1; }
  if (y < 1900 || y > 2100) return;
  curYear.value = y; curMonth.value = m; chosenDay.value = null;
  err.value = '';
  loadMonth();
}
async function pickDay(d) {
  chosenDay.value = d.solar.day;
  await showDay(d);
}
async function showDay(d) {
  err.value = '';
  try { data.value = await apiPost('/api/huangli/solar', { year: d.solar.year, month: d.solar.month, day: d.solar.day, save: false }); }
  catch (e) { err.value = e.message; }
}
async function query() {
  loading.value = true; err.value = ''; data.value = null;
  try {
    if (mode.value === 'lunar') {
      data.value = await apiPost('/api/huangli/lunar', { year: ly.value, month: lm.value, day: ld.value, leap: lleap.value, save: false });
    } else {
      const [y, m, d] = sdate.value.split('-').map(Number);
      data.value = await apiPost('/api/huangli/solar', { year: y, month: m, day: d, save: false });
    }
  } catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
async function useToday() {
  mode.value = 'month';
  curYear.value = today.getFullYear(); curMonth.value = today.getMonth() + 1;
  sdate.value = fmtDate(today);
  await syncTodayLunar();
  await loadMonth();
}
</script>
<style scoped>
.hl-month-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 16px; }
.hl-cal-head, .hl-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
.hl-cal-head span { text-align: center; font-size: 11px; color: var(--ink-2); padding: 4px 0; }
.hl-cal-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 66px; padding: 3px 1px; gap: 1px; border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--ink); font-family: inherit; }
.hl-cal-blank { min-height: 66px; }
.hl-cal-cell.huangdao { background: #f3f8f4; }
.hl-cal-cell.term { border-color: var(--gold); box-shadow: inset 0 0 0 1px var(--gold); }
.hl-cal-cell.today { border-color: var(--accent); }
.hl-cal-cell.chosen { background: var(--accent-soft); border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.hl-cal-num { font-size: 15px; font-weight: 700; line-height: 1.1; }
.hl-cal-lunar { font-size: 10px; color: var(--ink-2); line-height: 1.2; white-space: nowrap; }
.hl-cal-cell.term .hl-cal-lunar { color: var(--gold); font-weight: 700; }
.hl-cal-gz { font-size: 10px; color: var(--accent); line-height: 1.1; }
.hl-cal-jc { font-size: 10px; color: var(--ink-2); line-height: 1.1; }
.hl-cal-legend { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-top: 10px; font-size: 11px; color: var(--ink-2); }
.hl-cal-legend .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 3px; vertical-align: middle; }
.hl-cal-legend .dot.term { background: var(--gold); }
.hl-cal-legend .dot.hd { background: var(--ok); }
.hl-cal-legend .dot.today { background: var(--accent); }
.hl-month-terms { margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--line); }
.hl-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }
.hl-lunar { font-size: 21px; font-weight: 700; letter-spacing: 1px; }
.hl-term-badge { background: var(--accent-soft); color: var(--accent); border-radius: 6px; padding: 4px 8px; font-size: 12px; font-weight: 700; }
.hl-summary { margin-top: 10px; background: var(--accent-soft); color: var(--accent); border-radius: 8px; padding: 8px 10px; font-size: 13px; }
.hl-pillars { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.hl-pillar { display: flex; flex-direction: column; align-items: center; gap: 1px; background: var(--paper); border: 1px solid var(--line); border-radius: 8px; padding: 8px 2px; }
.hl-pillar span { font-size: 11px; }
.hl-pillar b { font-size: 17px; }
.hl-pillar small { font-size: 10px; color: var(--ink-2); }
.hl-jieqi { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.hl-main { margin-top: 12px; border-top: 1px dashed var(--line); padding-top: 12px; }
.hl-jc { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hl-ico { font-size: 24px; }
.hl-jc-name { font-size: 18px; }
.hl-note { margin: 8px 0 0; font-size: 13px; line-height: 1.75; }
.hl-yiji { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.hl-col-title { font-size: 14px; font-weight: 700; margin-bottom: 8px; }
.hl-col-title.ok { color: var(--ok); }
.hl-col-title.warn { color: var(--warn); }
.hl-col-title.weak { color: var(--weak); }
.hl-item-tag { display: inline-block; padding: 3px 9px; border-radius: 6px; font-size: 13px; margin: 0 6px 6px 0; }
.hl-item-tag.ok { background: var(--ok-bg); color: var(--ok); }
.hl-item-tag.warn { background: var(--mid-bg); color: var(--warn); }
.hl-item-tag.weak { background: var(--weak-bg); color: var(--weak); }
.hl-score { display: flex; align-items: center; gap: 14px; }
.hl-ring { width: 76px; height: 76px; border-width: 4px; margin: 0; flex: none; }
.hl-ring b { font-size: 20px; }
.hl-daily-status { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hl-daily-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.hl-daily-cell { background: var(--paper); border: 1px solid var(--line); border-radius: 8px; padding: 10px; }
.hl-color-row { display: flex; align-items: center; gap: 6px; margin: 4px 0 2px; }
.hl-color-dot { display: inline-block; width: 14px; height: 14px; border-radius: 50%; flex: none; }
@media (max-width: 380px) { .hl-daily-grid { grid-template-columns: 1fr; } }
.hl-terms-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.hl-term-item { position: relative; display: flex; flex-direction: column; align-items: center; background: var(--paper); border: 1px solid var(--line); border-radius: 8px; padding: 7px 2px; }
.hl-term-item.jie { border-color: var(--gold); background: #fdf8ee; }
.hl-term-item b { font-size: 13px; }
.hl-term-item small { font-size: 10px; color: var(--ink-2); }
.hl-term-item em { position: absolute; top: 2px; right: 4px; font-size: 9px; font-style: normal; color: var(--gold); }
/* 民俗名录、十二时辰速览与细目 */
.hl-folk-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.hl-folk-cell { display: flex; flex-direction: column; gap: 2px; background: var(--paper); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; }
.hl-folk-cell .muted { font-size: 11px; }
.hl-folk-cell b { font-size: 13px; font-weight: 700; }
.hl-xiu-g { color: var(--gold); font-size: 14px; margin-right: 4px; font-weight: 400; }
.hl-folk-dir { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.hl-sc-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
@media (min-width: 560px) { .hl-sc-strip { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.hl-sc-pill { display: flex; flex-direction: column; align-items: center; gap: 2px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); padding: 6px 2px; color: var(--ink); font-family: inherit; }
.hl-sc-pill b { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 17px; line-height: 1.1; }
.hl-sc-pill b.zheng, .hl-sc-head b.zheng { color: var(--accent); }
.hl-sc-pill small { font-size: 9px; color: var(--ink-2); line-height: 1.2; white-space: nowrap; }
.hl-sc-pill .tag { font-size: 9px; padding: 1px 4px; white-space: nowrap; }
.hl-sc-pill.tier-ok { border-color: rgba(62,122,82,.45); background: var(--ok-bg); }
.hl-sc-pill.tier-mid { border-color: rgba(183,121,31,.45); background: var(--mid-bg); }
.hl-sc-pill.tier-weak { border-color: rgba(166,58,42,.45); background: var(--weak-bg); }
.hl-sc-row { border-bottom: 1px dashed var(--line); }
.hl-sc-row:last-of-type { border-bottom: 0; }
.hl-sc-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%; text-align: left; border: 0; background: transparent; padding: 9px 2px; color: var(--ink); font-family: inherit; }
.hl-sc-head b { font-size: 14px; }
.hl-sc-arrow { margin-left: auto; font-size: 12px; color: var(--ink-2); }
.hl-sc-body { padding: 0 2px 10px; }
/* 文化释义折叠块与逐条来历 */
.hl-lore { margin-top: 10px; border-top: 1px dashed var(--line); padding-top: 8px; }
.hl-lore summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--accent); padding: 3px 0; }
.hl-lore-row { display: flex; gap: 8px; align-items: baseline; font-size: 12px; line-height: 1.7; padding: 5px 0; border-bottom: 1px dashed var(--line); }
.hl-lore-row:last-child { border-bottom: 0; }
.hl-lore-row b { flex: none; font-weight: 700; color: var(--ink); }
.hl-lore-row b.ok { color: var(--ok); }
.hl-lore-row b.weak { color: var(--weak); }
.hl-lore-row span { color: var(--ink-2); }
@media (max-width: 380px) {
  .hl-yiji { grid-template-columns: 1fr; }
  .hl-terms-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hl-cal-cell { min-height: 58px; }
  .hl-sc-strip { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>
