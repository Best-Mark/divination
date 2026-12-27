<template>
  <div class="page page-hex">
    <div class="page-title">{{ tab === 'library' ? '六十四卦文库' : '干支日历与辅助工具' }}</div>
    <div class="row" style="margin-bottom:12px">
      <button class="chip" :class="{ active: tab === 'library' }" @click="tab = 'library'">六十四卦文库</button>
      <button class="chip" :class="{ active: tab === 'ganzhi' }" @click="tab = 'ganzhi'">干支日历</button>
    </div>

    <template v-if="tab === 'library'">
      <div class="card">
        <input v-model="q" class="input" placeholder="按卦名、卦辞或关键词检索" @input="loadList" />
        <div class="row" style="margin-top:8px">
          <button class="chip" :class="{ active: view === 'list' }" @click="view = 'list'">列表视图</button>
          <button class="chip" :class="{ active: view === 'grid' }" @click="view = 'grid'">网格视图</button>
          <span class="muted" style="align-self:center">共 {{ list.length }} 卦</span>
        </div>
      </div>
      <div v-if="view === 'grid'" class="grid-menu">
        <button v-for="h in list" :key="h.order" class="menu-item" :class="'tier-border-' + tc(h.tendency)" @click="openHex(h.order)">
          <span class="ico" style="font-size:20px">{{ h.symbol }}</span>
          <span class="nm">{{ h.order }}. {{ h.fullName }}</span>
          <span class="ds">{{ h.keywords.join('·') }}</span>
          <span class="tag" :class="tc(h.tendency)" style="margin-top:6px">{{ h.tendency }}</span>
        </button>
      </div>
      <div v-else class="card">
        <div v-for="h in list" :key="h.order" class="yao-row" style="cursor:pointer" @click="openHex(h.order)">
          <b style="width:28px">{{ h.order }}</b>
          <span style="font-size:18px">{{ h.symbol }}</span>
          <b>{{ h.fullName }}</b>
          <span class="tag" :class="tc(h.tendency)">{{ h.tendency }}</span>
          <span class="muted">{{ h.baihua }}</span>
        </div>
      </div>

      <div v-if="detail" class="sheet-mask" @click.self="detail = null">
        <div class="sheet">
          <div class="sheet-hd"><span>{{ detail.order }}. {{ detail.fullName }}（{{ detail.palace }}宫） <span class="tag" :class="tc(detail.tendency)">{{ detail.tendency }}</span></span><button class="btn sm ghost" @click="detail = null">关闭</button></div>
          <div style="font-size:22px;text-align:center;margin:6px 0">{{ detail.symbol }}</div>
          <div class="section-title">卦辞</div><p>{{ detail.ci }}</p>
          <div class="section-title">彖传</div><p>{{ detail.tuan }}</p>
          <div class="section-title">象传</div><p>{{ detail.xiang }}</p>
          <div class="section-title">白话参考</div><p>{{ detail.baihua }}</p>
          <div class="section-title">六爻原文</div>
          <div v-for="y in detail.yaos" :key="y.yaoIndex" class="yao-row"><b>{{ ['初','二','三','四','五','上'][y.yaoIndex-1] }}爻</b><span>{{ y.text }}</span></div>
          <div class="tip">主旨：{{ detail.keywords.join('、') }} · 传统注解：{{ detail.questions.general }}</div>
          <router-link to="/liuyao" class="btn primary block">查看该卦解读示例（前往六爻排盘）</router-link>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="card">
        <div class="section-title" style="margin-top:0">干支纪年 / 月 / 日 / 时查询</div>
        <div class="field"><label>选择日期</label><TraditionalTimePicker mode="date" v-model="calDate" :hour="calHour" @pick-shichen="p => calHour = p.startHour" label="选择日期" placeholder="请选择日期" /></div>
        <div class="field"><label>选择时辰 · 子午丑酉十二时辰</label><TraditionalTimePicker mode="hour" v-model="calHour" :date="calDate" label="选择时辰" placeholder="请选择时辰" /></div>
        <div v-if="cal" class="row" style="justify-content:space-between">
          <div v-for="p in cal.pillars" :key="p.key" class="card" style="flex:1;min-width:68px;margin:0;padding:8px;text-align:center">
            <div class="muted" style="font-size:11px">{{ { year:'年',month:'月',day:'日',hour:'时' }[p.key] }}</div>
            <b style="font-size:20px">{{ p.gan }}{{ p.zhi }}</b>
          </div>
        </div>
        <div v-if="dayHl && !dayHl.error" class="muted" style="font-size:12px;margin-top:8px">
          {{ dayHl.lunar?.label }} · {{ dayHl.ganzhi.shengxiao }}年 · 日柱纳音{{ dayHl.ganzhi.nayin }}
          <span v-if="dayHl.jieqi?.isTermDay"> · 今日节气「{{ dayHl.jieqi.current.name }}」</span>
          <span v-else-if="dayHl.jieqi?.current"> · 当前节气「{{ dayHl.jieqi.current.name }}」，下一节气「{{ dayHl.jieqi.next?.name }}」</span>
        </div>
        <router-link to="/huangli" class="btn sm" style="margin-top:10px">打开完整老黄历月历 ›</router-link>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">当日黄历宜忌（民俗参考）</div>
        <template v-if="dayHl && !dayHl.error">
          <div class="row" style="gap:8px;margin-bottom:8px">
            <span class="tag">{{ dayHl.jianchu.ico }} {{ dayHl.jianchu.full }}</span>
            <span class="tag" :class="dayHl.huangdao.type === '黄道' ? 'ok' : 'mid'">{{ dayHl.huangdao.type }} · {{ dayHl.huangdao.name }}</span>
            <span class="tag mid">冲{{ dayHl.chongsha.chong }}煞{{ dayHl.chongsha.direction }}</span>
          </div>
          <div><b style="color:var(--ok)">宜</b>：{{ dayHl.jianchu.yi.join('、') }}</div>
          <div style="margin-top:4px"><b style="color:var(--warn)">忌</b>：{{ dayHl.jianchu.ji.join('、') }}</div>
        </template>
        <div class="muted" style="font-size:12px;margin-top:6px">黄历宜忌为传统民俗条目，按建除与值神脉络阅读，读的是节奏不是结局。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">二十四节气（按太阳视黄经）</div>
        <div class="row"><span v-for="s in termDates || ganzhiData?.solarTerms || []" :key="s.name" class="chip" style="font-size:12px">{{ s.name }} {{ s.date ? `${s.date.month}月${s.date.day}日` : s.approx }}<b v-if="s.isJie" style="color:var(--gold);margin-left:3px">节</b></span></div>
        <div class="muted" style="font-size:12px;margin-top:6px">标「节」者划分月支；节气交节时刻以权威历书为准。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">六十甲子与纳音</div>
        <div class="row"><span v-for="(n, i) in ganzhiData?.nayin || []" :key="i" class="chip" style="font-size:11px">{{ i+1 }} {{ n }}</span></div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">十二地支时辰表</div>
        <div class="yao-row" v-for="s in ganzhiData?.shichen || []" :key="s.branch"><b style="width:44px">{{ s.branch }}时</b><span>{{ s.range }}</span></div>
      </div>
    </template>
    <ModuleSeal module="hexagrams" />
  </div>
</template>
<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import ModuleSeal from '../components/ModuleSeal.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
const props = defineProps({ initialTab: String });
const tab = ref(props.initialTab || 'library');
const q = ref(''), view = ref('list'), list = ref([]), detail = ref(null);
const calDate = ref('2026-12-22'), calHour = ref(10), cal = ref(null), dayHl = ref(null);
const ganzhiData = ref(null), termDates = ref(null);
onMounted(async () => {
  ganzhiData.value = await apiGet('/api/meta/ganzhi');
  try { termDates.value = (await apiGet('/api/meta/huangli')).yearTerms; } catch {}
  await loadList();
  await loadCal();
});
watch([calDate, calHour], () => { if (tab.value === 'ganzhi') loadCal(); });
async function loadList() {
  const r = await apiGet('/api/meta/hexagrams?q=' + encodeURIComponent(q.value));
  list.value = r.items;
}
async function openHex(order) {
  detail.value = await apiGet('/api/meta/hexagrams/' + order);
}
async function loadCal() {
  const [y, m, d] = calDate.value.split('-').map(Number);
  try { cal.value = await apiPost('/api/bazi/paipan', { year: y, month: m, day: d, hour: Number(calHour) }); }
  catch {}
  try { dayHl.value = await apiPost('/api/huangli/solar', { year: y, month: m, day: d, save: false }); }
  catch {}
}
</script>
