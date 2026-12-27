<template>
  <div class="page page-bazi-match">
    <div class="page-title">八字合婚 · 四柱合参</div>
    <div class="tip" style="margin-top:0">
      以双方四柱的日支、日主五行、纳音与五行分布作传统合参对照；节气定月、立春定年，口径与生辰八字排盘一致，不作婚姻成败断言。
    </div>

    <div class="card">
      <div class="field">
        <label>合参场景</label>
        <div class="row">
          <button v-for="s in SCENES" :key="s.key" class="chip" :class="{ active: scene === s.key }" @click="scene = s.key">{{ s.label }}</button>
        </div>
      </div>
    </div>

    <div v-for="side in ['A', 'B']" :key="side" class="card">
      <div class="bm-side-hd"><span class="zm-seal">{{ side === 'A' ? '甲方' : '乙方' }}</span><b>{{ side === 'A' ? '甲方生辰' : '乙方生辰' }}</b></div>
      <div class="field">
        <label>历法</label>
        <div class="row">
          <button class="chip" :class="{ active: form[side].calendar === 'gregorian' }" @click="form[side].calendar = 'gregorian'">公历</button>
          <button class="chip" :class="{ active: form[side].calendar === 'lunar' }" @click="form[side].calendar = 'lunar'">农历</button>
        </div>
      </div>
      <div class="field">
        <label>出生日期</label>
        <TraditionalTimePicker mode="date" v-model="form[side].date" :calendar="form[side].calendar" :with-hour-field="true" :label="side + '方出生日期'" placeholder="请选择出生日期" />
      </div>
      <div class="field">
        <label>出生时辰 · 十二时辰（含「时辰不详」）</label>
        <TraditionalTimePicker mode="hour" v-model="form[side].hour" :date="form[side].date" :calendar="form[side].calendar" :allow-unknown="true" :label="side + '方出生时辰'" placeholder="请选择出生时辰" />
      </div>
      <div class="field">
        <label>性别</label>
        <div class="row">
          <button class="chip" :class="{ active: form[side].gender === 'male' }" @click="form[side].gender = 'male'">男</button>
          <button class="chip" :class="{ active: form[side].gender === 'female' }" @click="form[side].gender = 'female'">女</button>
        </div>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>出生地经度（选填，真太阳时校正）</label>
        <input v-model="form[side].longitude" class="input" type="number" step="0.1" placeholder="如 116.4，可留空" />
      </div>
    </div>

    <button class="btn primary block" :disabled="loading" @click="run">{{ loading ? '合参中…' : '开始四柱合参' }}</button>

    <template v-if="data">
      <div class="bm-plaques">
        <div v-for="p in ['a', 'b']" :key="p" class="card bm-pillar-card fx-awaken">
          <div class="bm-pillar-hd"><span class="zm-seal">{{ p === 'a' ? '甲方' : '乙方' }}</span><span>{{ data[p].shichen }} · 日主{{ data[p].dayMaster.wuxing }}</span></div>
          <div class="bm-pillars">
            <div v-for="col in data[p].pillars" :key="col.key" class="bm-pillar">
              <span>{{ { year:'年', month:'月', day:'日', hour:'时' }[col.key] }}</span>
              <b>{{ col.gan }}<br>{{ col.zhi }}</b>
              <small>{{ col.nayin }}</small>
            </div>
          </div>
        </div>
      </div>

      <div class="card fx-awaken" style="border-top:3px solid var(--accent)">
        <div class="bm-rel">{{ data.relationLabel }}</div>
        <div class="sx-hd">
          <span class="tag" :class="tc(data.tier)">{{ data.tier }}</span>
          <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span>
        </div>
        <p style="margin:10px 0 0">{{ data.summary }}</p>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">五维合参</div>
        <div v-for="(x, i) in data.aspects" :key="x.key" class="bm-aspect" :style="'--d:' + (i * .06) + 's'">
          <div class="bm-aspect-hd"><b>{{ x.title }}</b><span class="tag mid">{{ x.tag }}</span></div>
          <div class="muted bm-aspect-basis">{{ x.basis }}</div>
          <p class="bm-aspect-find">{{ x.finding }}</p>
          <p style="margin:4px 0 0">{{ x.reading }}</p>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">相处落点 · {{ data.sceneLabel }}</div>
        <p style="margin:0">{{ data.advice }}</p>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">四柱合参文化解读</div>
        <EssayBody :essay="data.essay" />
      </div>

      <div v-if="data.methodPlain" class="card">
        <div class="section-title" style="margin-top:0">方法与规律源 · 白话释义</div>
        <MethodPlainPanel :data="data.methodPlain" />
      </div>
      <ModuleSeal module="bazi-match" />
      <ShareResultBar module="bazi-match" :result="data" />
      <button class="btn primary block" style="margin-top:12px" @click="reset">重新合参</button>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" label="四柱合参揭晓" :hold="780" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { reactive, ref } from 'vue';
import { apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import EssayBody from '../components/EssayBody.vue';
import MethodPlainPanel from '../components/MethodPlainPanel.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import DramaRitual from '../components/DramaRitual.vue';

const SCENES = [
  { key: 'love', label: '姻缘' },
  { key: 'friendship', label: '友情' },
  { key: 'cooperation', label: '合作' },
];
const blank = () => ({ calendar: 'gregorian', date: '', hour: '', gender: 'male', longitude: '' });
const form = reactive({ A: blank(), B: blank() });
const scene = ref('love');
const data = ref(null);
const loading = ref(false);
const veilPlaying = ref(false);
const err = ref('');

function reset() { data.value = null; veilPlaying.value = false; err.value = ''; }
function payloadOf(s) {
  const f = form[s];
  const [y, m, d] = f.date.split('-').map(Number);
  return {
    calendar: f.calendar, year: y, month: m, day: d,
    hour: f.hour === '' ? 12 : Number(f.hour),
    hourUnknown: f.hour === '',
    gender: f.gender,
    longitude: f.longitude === '' ? null : Number(f.longitude),
  };
}
async function run() {
  if (loading.value) return;
  if (!form.A.date || !form.B.date) { err.value = '请先选择双方出生日期'; return; }
  loading.value = true; err.value = ''; data.value = null;
  try {
    data.value = await apiPost('/api/bazi/match', {
      personA: payloadOf('A'), personB: payloadOf('B'), relation: scene.value, save: false,
    });
    veilPlaying.value = true;
  } catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
</script>
<style scoped>
.bm-side-hd { display:flex; align-items:center; gap:8px; margin-bottom:10px; }
.bm-plaques { display:grid; grid-template-columns:1fr; gap:10px; }
.bm-pillar-hd { display:flex; align-items:center; justify-content:space-between; font-size:12px; color:var(--ink-2); }
.bm-pillars { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:10px; }
.bm-pillar { text-align:center; padding:8px 2px; border:1px solid var(--line); border-radius:8px; background:var(--paper-2); }
.bm-pillar span { display:block; font-size:11px; color:var(--ink-2); }
.bm-pillar b { display:block; font-size:20px; line-height:1.25; font-family:var(--font-gu); color:var(--accent); margin:4px 0; }
.bm-pillar small { display:block; font-size:10px; color:var(--ink-2); }
.bm-rel { text-align:center; font-size:18px; font-weight:700; letter-spacing:2px; font-family:var(--font-gu); color:var(--accent); }
.sx-hd { display:flex; align-items:center; justify-content:center; gap:8px; margin-top:8px; }
.bm-aspect { padding:10px 0; border-bottom:1px dashed var(--line); }
.bm-aspect:last-child { border-bottom:0; padding-bottom:0; }
.bm-aspect-hd { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.bm-aspect-basis { font-size:12px; margin-top:4px; }
.bm-aspect-find { margin:6px 0 0; font-weight:600; }
</style>
