<template>
  <div class="page page-liuren">
    <div class="page-title">小六壬 · 掐指一算</div>
    <div class="tip" style="margin-top:0">
      小六壬是民间流传的掐指起课小术，以农历月、日、时辰依次落宫。以下为传统口诀与民俗说法整理，供文化体验参考。
    </div>

    <div class="card">
      <div class="row">
        <div class="field" style="flex:1">
          <label>农历月</label>
          <BottomSelect v-model="month" :options="monthOptions" label="选择农历月" placeholder="请选择农历月" />
        </div>
        <div class="field" style="flex:1">
          <label>农历日</label>
          <BottomSelect v-model="day" :options="dayOptions" label="选择农历日" placeholder="请选择农历日" />
        </div>
      </div>
      <div class="field">
        <label>时辰（可按时段选）</label>
        <div class="row">
          <button v-for="s in shichenList" :key="s.name" class="chip fx-tap" :class="{ active: hour === s.hour }" @click="hour = s.hour">{{ s.name }}</button>
        </div>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>心里想的事（可选）</label>
        <input v-model="question" class="input" placeholder="如：近期安排" />
      </div>
      <button class="btn primary block fx-tap fx-glow" style="margin-top:14px" :disabled="loading" @click="cast">
        {{ loading ? '掐指起课中…' : '掐指起课 →' }}
      </button>
    </div>

    <!-- 六宫掐指动画 -->
    <div class="card" v-if="loading || data">
      <div class="muted" style="font-size:12px;margin-bottom:10px">六宫顺序：大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡</div>
      <div class="row" style="justify-content:space-between;gap:6px">
        <div
          v-for="(p, i) in palaces" :key="p.key"
          class="palace fx-tap"
          :class="{ lit: litIndex === i, landed: data && data.palaceKey === p.key }"
          :style="'--d:' + (i * .16) + 's'"
        >
          <div style="font-size:20px">{{ p.ico }}</div>
          <div style="font-size:13px;font-weight:700">{{ p.name }}</div>
          <div class="muted" style="font-size:10px">{{ p.dir }}</div>
        </div>
      </div>
    </div>

    <template v-if="data">
      <div class="card fx-pop" style="border-top:3px solid var(--accent)">
        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="fx-badge">落宫 · {{ data.palace }}</span>
          <span><span class="tag" :class="tc(data.tier)">{{ data.tier }}</span> <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span></span>
        </div>
        <div class="muted" style="font-size:12px;margin:8px 0">{{ data.ganzhiDayHint }}</div>
        <div class="song">{{ data.song }}</div>
        <div class="tip" style="margin:10px 0"><b>口诀浅解：</b>{{ data.brief }}</div>
        <div class="section-title" style="margin:14px 0 8px">传统分项参考</div>
        <div v-for="(v, k) in data.fields" :key="k" class="yao-row">
          <b style="width:44px">{{ k }}</b><span>{{ v }}</span>
        </div>
        <div class="section-title" style="margin:14px 0 8px">落宫文化解读</div>
        <EssayBody :essay="data.essay" />
      </div>
      <ModuleSeal module="liuren" />
      <ShareResultBar module="liuren" :result="data" />
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" :label="veilLabel" :hold="760" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, onUnmounted } from 'vue';
import { apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import EssayBody from '../components/EssayBody.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import DramaRitual from '../components/DramaRitual.vue';
import BottomSelect from '../components/BottomSelect.vue';
import { LUNAR_MONTHS, LUNAR_DAYS } from '../utils/lunarText.js';

const palaces = [
  { key: 'daan', name: '大安', ico: '🟢', dir: '东' }, { key: 'liulian', name: '留连', ico: '🟡', dir: '中' },
  { key: 'suxi', name: '速喜', ico: '🟠', dir: '南' }, { key: 'chikou', name: '赤口', ico: '🔴', dir: '西' },
  { key: 'xiaoj', name: '小吉', ico: '🔵', dir: '北' }, { key: 'kongwang', name: '空亡', ico: '⚪', dir: '内' },
];
const shichenList = [
  { name: '子', hour: 0 }, { name: '丑', hour: 2 }, { name: '寅', hour: 4 }, { name: '卯', hour: 6 },
  { name: '辰', hour: 8 }, { name: '巳', hour: 10 }, { name: '午', hour: 12 }, { name: '未', hour: 14 },
  { name: '申', hour: 16 }, { name: '酉', hour: 18 }, { name: '戌', hour: 20 }, { name: '亥', hour: 22 },
];
const monthOptions = LUNAR_MONTHS.map((c, i) => ({ value: i + 1, label: `${c}月` }));
const dayOptions = LUNAR_DAYS.map((c, i) => ({ value: i + 1, label: c }));
const month = ref(new Date().getMonth() + 1);
const day = ref(Math.min(30, new Date().getDate()));
const hour = ref(10);
const question = ref('');
const data = ref(null);
const loading = ref(false);
const veilPlaying = ref(false);
const veilLabel = ref('落宫揭晓');
const litIndex = ref(-1);
const err = ref('');
let timers = [];
onUnmounted(() => timers.forEach(clearTimeout));

async function cast() {
  loading.value = true; err.value = ''; data.value = null; litIndex.value = -1;
  try {
    const res = await apiPost('/api/liuren/cast', { month: month.value, day: day.value, hour: hour.value, question: question.value, save: false });
    // 逐宫点亮，最后落在结果宫
    palaces.forEach((_, i) => {
      timers.push(setTimeout(() => { litIndex.value = i; }, i * 150));
    });
    timers.push(setTimeout(() => {
      data.value = res;
      veilLabel.value = `落宫 · ${res.palace}`;
      veilPlaying.value = true;
      litIndex.value = palaces.findIndex(p => p.key === res.palaceKey);
      loading.value = false;
    }, palaces.length * 150 + 160));
  } catch (e) { loading.value = false; err.value = e.message; }
}
</script>
<style scoped>
.palace { flex:1; min-width:48px; text-align:center; padding:10px 2px; border-radius:10px; border:1px solid var(--line); background:var(--paper-2); opacity:.55; transition:all .22s ease; }
.palace.lit { opacity:1; border-color:var(--gold); transform:translateY(-3px); }
.palace.landed { opacity:1; border-color:var(--accent); background:var(--accent-soft); box-shadow:0 0 0 2px rgba(166,58,42,.18); transform:translateY(-5px); }
.song { font-size:15px; font-weight:700; line-height:1.9; letter-spacing:1px; color:var(--accent); background:#fff; border:1px dashed var(--line); border-radius:10px; padding:10px 12px; text-align:center; }
</style>
