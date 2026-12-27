<template>
  <div class="page page-horoscope">
    <div class="page-title">星座馆</div>
    <div class="tip" style="margin-top:0">
      星座运势、星座资料与双人配对均按出生月日与元素推导，与性别无关，因此无需选择男女。内容为传统星座学说与娱乐文化参考。
    </div>

    <div class="row" style="margin-bottom:14px">
      <button v-for="t in tabs" :key="t.k" class="chip fx-tap" :class="{ active: tab === t.k }" @click="tab = t.k">
        {{ t.ico }} {{ t.name }}
      </button>
    </div>

    <!-- 十二星座选择 -->
    <div class="card">
      <div class="field" style="margin-bottom:0">
        <label>{{ tab === 'match' ? '甲方星座' : '选择星座' }}</label>
        <div class="sign-grid">
          <button v-for="s in signs" :key="s.name" class="sign-btn fx-tap" :class="{ active: (tab === 'match' ? aSign : curSign) === s.name }" @click="pickSign(s.name)">
            <span class="sign-ico">{{ s.ico }}</span>
            <span class="sign-nm">{{ s.name.replace('座','') }}</span>
          </button>
        </div>
      </div>
      <div v-if="tab === 'profile'" class="row" style="margin-top:10px;align-items:center">
        <span class="muted" style="font-size:12px">不知道星座？按生日查：</span>
        <input v-model.number="bMonth" type="number" min="1" max="12" class="input" style="width:62px" placeholder="月" />
        <input v-model.number="bDay" type="number" min="1" max="31" class="input" style="width:62px" placeholder="日" />
        <button class="btn sm fx-tap" @click="findByBirthday">查星座</button>
      </div>
    </div>

    <!-- ① 今日运势 -->
    <template v-if="tab === 'today'">
      <div v-if="loading" class="fx-stage fx-focus">
        <div class="fx-float" style="font-size:40px">🌟</div>
        <div style="margin-top:10px;font-weight:700">正在翻阅今日星象…</div>
      </div>
      <template v-else-if="today">
        <div class="card fx-pop" style="border-top:3px solid var(--accent);text-align:center">
          <div class="row" style="justify-content:center;gap:8px;align-items:center">
            <span style="font-size:30px">{{ today.ico }}</span>
            <div style="text-align:left">
              <div style="font-size:18px;font-weight:700">{{ today.sign }} · 今日运势</div>
              <div class="muted" style="font-size:12px">{{ today.date }} · {{ today.element }}象 · 守护星{{ today.ruler }}</div>
            </div>
          </div>
          <div class="score-ring" :class="'tier-' + tc(today.tier)" style="margin:16px auto 6px"><b>{{ today.score }}</b><span class="tier-text" :class="'tier-' + tc(today.tier)" style="font-size:11px">{{ today.tier }}</span></div>
          <div class="muted" style="font-size:12px">{{ today.scoreNote }}</div>
        </div>

        <div class="fx-stagger">
          <div v-for="(d, i) in today.dimensions" :key="d.key" class="card fx-lift" :style="'--d:' + (i * .06) + 's'">
            <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
              <b>{{ d.label }}</b>
              <span class="tag">{{ today.element }}象参考</span>
            </div>
            <div style="line-height:1.7;font-size:14px">{{ d.text }}</div>
          </div>
        </div>

        <div class="card fx-pop">
          <b>今日小提示</b>
          <p style="margin:8px 0">{{ today.tip }}</p>
          <div class="row" style="margin-top:8px">
            <span class="tag">幸运色 · {{ today.lucky.color }}</span>
            <span class="tag mid">幸运数 · {{ today.lucky.number }}</span>
            <span class="tag ok">幸运方位 · {{ today.lucky.direction }}</span>
          </div>
        </div>
        <div class="card fx-pop">
          <div class="section-title" style="margin-top:0">星座文化解读</div>
          <EssayBody :essay="today.essay" />
        </div>
      </template>
    </template>

    <!-- ② 星座查询 -->
    <template v-else-if="tab === 'profile'">
      <div v-if="profile" class="card fx-pop" style="border-top:3px solid var(--accent)">
        <div class="row" style="justify-content:space-between;align-items:center">
          <div class="row" style="align-items:center;gap:10px">
            <span style="font-size:40px">{{ profile.ico }}</span>
            <div>
              <div style="font-size:20px;font-weight:700">{{ profile.name }} <span class="muted" style="font-size:13px;font-weight:400">{{ profile.en }}</span></div>
              <div class="muted" style="font-size:12px">{{ profile.range }} · {{ profile.element }}象 · {{ profile.ruler }}</div>
            </div>
          </div>
          <span class="fx-badge">{{ profile.keyword }}</span>
        </div>
        <div class="section-title" style="margin:14px 0 8px">性格关键词</div>
        <div class="row"><span v-for="t in profile.traits" :key="t" class="tag">{{ t }}</span></div>
        <div class="tip" style="margin-top:10px"><b>在意的：</b>{{ profile.need }}</div>
        <div class="card" style="margin:8px 0 0;box-shadow:none;background:#fff">
          <b>传统说法中的长处</b><p style="margin:6px 0 0">{{ profile.strength }}</p>
          <b style="display:block;margin-top:10px">相处与成长提示</b><p style="margin:6px 0 0">{{ profile.growth }}</p>
        </div>
        <div class="row" style="margin-top:10px">
          <span class="tag">幸运色 · {{ profile.colors.join(' / ') }}</span>
          <span class="tag mid">幸运数 · {{ profile.luckyNumbers.join(' / ') }}</span>
        </div>
        <div class="section-title" style="margin:16px 0 4px">星座文化解读</div>
        <EssayBody :essay="profile.essay" />
      </div>
    </template>

    <!-- ③ 星座配对（直接选星座，无需输月日，不分男女） -->
    <template v-else>
      <div class="card">
        <div class="field">
          <label>乙方星座</label>
          <div class="sign-grid">
            <button v-for="s in signs" :key="s.name" class="sign-btn fx-tap" :class="{ active: bSign === s.name }" @click="bSign = s.name">
              <span class="sign-ico">{{ s.ico }}</span>
              <span class="sign-nm">{{ s.name.replace('座','') }}</span>
            </button>
          </div>
        </div>
        <div class="field" style="margin-bottom:0">
          <label>关系类型</label>
          <div class="row">
            <button v-for="r in relations" :key="r.v" class="chip fx-tap" :class="{ active: relation === r.v }" @click="relation = r.v">{{ r.l }}</button>
          </div>
        </div>
        <button class="btn primary block fx-tap fx-glow" style="margin-top:14px" :disabled="loading" @click="runMatch">
          {{ loading ? '配对参考生成中…' : '查看配对参考 →' }}
        </button>
      </div>

      <template v-if="match">
        <div class="card fx-pop" style="text-align:center;border-top:3px solid var(--accent)">
          <div style="font-size:32px">{{ match.signA.ico }} <span style="font-size:16px;color:var(--ink-2)">×</span> {{ match.signB.ico }}</div>
          <div style="font-size:17px;font-weight:700;margin-top:4px">{{ match.signA.name }} × {{ match.signB.name }}</div>
          <div class="muted" style="font-size:12px">{{ match.relationLabel }}</div>
          <div class="score-ring" :class="'tier-' + tc(match.tier)" style="margin:14px auto 6px"><b>{{ match.score }}</b><span class="tier-text" :class="'tier-' + tc(match.tier)" style="font-size:11px">{{ match.tier }}</span></div>
          <div class="muted" style="font-size:12px">{{ match.scoreNote }}</div>
        </div>
        <div class="card fx-pop">
          <div class="section-title" style="margin:0 0 8px">契合点</div><p>{{ match.fit }}</p>
          <div class="section-title" style="margin:12px 0 8px">易摩擦点</div><p>{{ match.friction }}</p>
          <div class="section-title" style="margin:12px 0 8px">相处建议</div><p>{{ match.advice }}</p>
        </div>
        <div class="card fx-pop">
          <div class="section-title" style="margin-top:0">配对文化解读</div>
          <EssayBody :essay="match.essay" />
        </div>
      </template>
      <ShareResultBar v-if="today || profile || match" module="zodiac" :result="today || profile || match" />
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, watch, onMounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import EssayBody from '../components/EssayBody.vue';

const tabs = [
  { k: 'today', name: '今日运势', ico: '🌟' },
  { k: 'profile', name: '星座查询', ico: '🔍' },
  { k: 'match', name: '星座配对', ico: '💞' },
];
const relations = [{ v: 'love', l: '恋爱' }, { v: 'friendship', l: '友情' }, { v: 'cooperation', l: '合作' }];
const signs = ref([]);
const tab = ref('today');
const curSign = ref('白羊座');
const aSign = ref('白羊座');
const bSign = ref('天秤座');
const relation = ref('love');
const bMonth = ref(''), bDay = ref('');
const today = ref(null), profile = ref(null), match = ref(null);
const loading = ref(false), err = ref('');

onMounted(async () => {
  try { const c = await apiGet('/api/meta/horoscope'); if (c.signs?.length) signs.value = c.signs; } catch {}
  loadToday(); loadProfile();
});
function pickSign(name) {
  if (tab.value === 'match') aSign.value = name;
  else { curSign.value = name; if (tab.value === 'today') loadToday(); else loadProfile(); }
}
async function loadToday() {
  loading.value = true; err.value = ''; today.value = null;
  try { today.value = await apiPost('/api/horoscope/today', { sign: curSign.value, save: false }); }
  catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
async function loadProfile() {
  err.value = ''; profile.value = null;
  try { profile.value = await apiPost('/api/horoscope/profile', { sign: curSign.value, save: false }); }
  catch (e) { err.value = e.message; }
}
async function findByBirthday() {
  err.value = '';
  if (!bMonth.value || !bDay.value) { err.value = '请输入出生月与日'; return; }
  try {
    const r = await apiPost('/api/horoscope/profile', { month: bMonth.value, day: bDay.value, save: false });
    curSign.value = r.name; profile.value = r;
  } catch (e) { err.value = e.message; }
}
async function runMatch() {
  loading.value = true; err.value = ''; match.value = null;
  try { match.value = await apiPost('/api/zodiac/match', { signA: aSign.value, signB: bSign.value, relation: relation.value, save: false }); }
  catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
watch(tab, t => { err.value = ''; if (t === 'today' && !today.value) loadToday(); if (t === 'profile' && !profile.value) loadProfile(); });
</script>
<style scoped>
.sign-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; }
.sign-btn { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; min-height:58px; padding:6px 2px; border-radius:10px; border:1px solid var(--line); background:var(--paper-2); color:var(--ink-2); }
.sign-btn.active { border-color:var(--accent); background:var(--accent-soft); color:var(--accent); font-weight:700; box-shadow:0 0 0 1px rgba(166,58,42,.25); }
.sign-ico { font-size:20px; line-height:1; }
.sign-nm { font-size:12px; }
</style>
