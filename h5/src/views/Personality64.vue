<template>
  <div class="page page-p64">
    <div class="p64-tabs">
      <button class="p64-tab" :class="{ active: tab === 'ie' }" @click="switchTab('ie')">I 人 / E 人 · 快测</button>
      <button class="p64-tab" :class="{ active: tab === '64' }" @click="switchTab('64')">六维六十四型</button>
    </div>
    <template v-if="tab === '64'">
    <!-- 青玉澄明入门幕：薄荷渐变 + 六轴星盘 -->
    <section class="p64-hero">
      <div class="p64-sweep" aria-hidden="true"></div>
      <div class="p64-eyebrow">荣格六维 · 六十四型人格</div>
      <h1 class="p64-title">这，才是真正的我</h1>
      <p class="p64-sub">不止十六型，再多看两层自己</p>
      <svg class="p64-compass" viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(23,157,141,.22)" stroke-width="1" />
        <circle cx="100" cy="100" r="62" fill="none" stroke="rgba(23,157,141,.30)" stroke-width="1" stroke-dasharray="3 5" />
        <circle cx="100" cy="100" r="34" fill="rgba(255,255,255,.55)" stroke="rgba(23,157,141,.35)" stroke-width="1" />
        <g stroke="rgba(23,157,141,.28)" stroke-width="1">
          <line x1="100" y1="14" x2="100" y2="186" /><line x1="14" y1="100" x2="186" y2="100" />
          <line x1="39" y1="39" x2="161" y2="161" /><line x1="161" y1="39" x2="39" y2="161" />
        </g>
        <text x="100" y="106" text-anchor="middle" font-size="18" font-family="Songti SC, STSong, SimSun, serif" fill="#0b7266">照心</text>
      </svg>
      <div class="p64-modes">
        <button v-for="m in modes" :key="m.value" class="p64-mode" :class="{ active: mode === m.value }" @click="mode = m.value">
          {{ m.label }}
        </button>
      </div>
      <button class="btn primary p64-cta" :disabled="busy" @click="start">开始照见本心 ›</button>
      <div class="p64-note">{{ mode === 'full' ? '约 8 分钟 · 48 道情境题' : '约 4 分钟 · 24 道情境题' }} · 全题作答，不必填写姓名</div>
      <PersonalityQuality compact />
    </section>

    <!-- 六维说明：与题目及结果同源 -->
    <section v-if="stage === 'hero'" class="card p64-dims">
      <div class="p64-hd">六个维度，拆开看自己</div>
      <div class="p64-dim-grid">
        <div v-for="d in dimensions" :key="d.key" class="p64-dim">
          <div class="p64-dim-name">{{ d.name }} <span>{{ d.question }}</span></div>
          <div class="p64-dim-sides"><b>{{ d.left.key }} · {{ d.left.label }}</b><i>/</i><b>{{ d.right.key }} · {{ d.right.label }}</b></div>
          <div class="p64-dim-hint">{{ d.left.hint }}；{{ d.right.hint }}</div>
        </div>
      </div>
    </section>

    <!-- 逐题作答 -->
    <section v-else-if="stage === 'quiz'" class="card p64-quiz">
      <div class="p64-qtop">
        <span class="p64-qno">第 {{ idx + 1 }} / {{ questions.length }} 题</span>
        <button class="btn sm ghost" @click="stage = 'hero'">返回</button>
      </div>
      <div class="p64-progress"><i :style="{ width: (progress * 100) + '%' }"></i></div>
      <div class="p64-qdim">{{ dimNameOf(current && current.dim) }}</div>
      <div class="p64-qtext">{{ current && current.text }}</div>
      <div class="p64-opts">
        <button v-for="o in options" :key="o.v" class="p64-opt" :class="{ active: answers[current.id] === o.v }" @click="pick(o.v)">
          <span class="p64-dot" :class="{ on: answers[current.id] === o.v }"></span>{{ o.label }}
        </button>
      </div>
      <div class="p64-qfoot">
        <button class="btn ghost" :disabled="idx === 0" @click="idx -= 1">上一题</button>
        <span class="muted">已答 {{ answeredCount }} / {{ questions.length }}</span>
        <button class="btn primary" :disabled="!current || answers[current.id] === undefined" @click="next">
          {{ idx === questions.length - 1 ? '照见本心' : '下一题 ›' }}
        </button>
      </div>
    </section>

    <!-- 揭晓仪式：十秒太慢，这里用两息的青玉照心幕 -->
    <section v-else-if="stage === 'reveal'" class="card p64-reveal">
      <div class="p64-ring fx-spin" aria-hidden="true"></div>
      <div class="p64-reveal-hd">照见本心</div>
      <div class="p64-reveal-sub">六维归位，正在落定你的类型…</div>
    </section>

    <!-- 结果 -->
    <template v-else-if="data">
      <article class="card p64-result fx-awaken">
        <div class="p64-code">{{ data.code }}</div>
        <div class="p64-title2">{{ data.title }}</div>
        <div class="p64-name">{{ data.name }}</div>
        <div class="p64-tagline">{{ data.tagline }}</div>
        <div class="p64-tags"><span v-for="(k, i) in data.keywords" :key="i" class="tag">{{ k }}</span></div>
        <p class="p64-summary">{{ data.summary }}</p>
      </article>

      <section class="card p64-bars">
        <div class="p64-hd">六维倾向</div>
        <div v-for="d in data.dimensions" :key="d.key" class="p64-bar-row">
          <div class="p64-bar-top">
            <b :class="{ strong: d.letter === d.left.key }">{{ d.left.key }} {{ d.left.label }}</b>
            <span class="muted">{{ d.name }} · {{ d.label }}</span>
            <b :class="{ strong: d.letter === d.right.key }">{{ d.right.key }} {{ d.right.label }}</b>
          </div>
          <div class="p64-bar"><i :style="{ width: d.leftPercent + '%' }"></i></div>
          <div class="p64-bar-num"><span>{{ d.leftPercent }}%</span><span>{{ d.rightPercent }}%</span></div>
        </div>
      </section>

      <section class="card p64-detail">
        <div class="p64-hd">白话画像</div>
        <div class="p64-block"><b>所长</b><div v-for="(t, i) in data.strengths" :key="i">{{ t }}</div></div>
        <div class="p64-block"><b>盲点</b><div v-for="(t, i) in data.blindspots" :key="i">{{ t }}</div></div>
        <div class="p64-block"><b>相处</b><div>{{ data.relation }}</div></div>
        <div class="p64-block"><b>适处</b><div>{{ data.career }}</div></div>
        <div class="p64-block"><b>修心</b><div>{{ data.growth }}</div></div>
        <div class="p64-block"><b>认知次序</b><div>{{ data.stack.map(s => s.name).join(' · ') }}</div></div>
      </section>

      <section class="card p64-compare">
        <div class="p64-hd">两型合参</div>
        <div class="p64-cmp-tip">点选一个类型，看看两人相处的参照</div>
        <div class="p64-cmp-row">
          <button class="btn primary sm" :disabled="cmpBusy" @click="openCatalog('compare')">{{ cmpBusy ? '合参中…' : (cmp ? '换一个类型合参 ›' : '选一个类型合参 ›') }}</button>
          <button class="btn ghost sm" @click="openCatalog('browse')">翻看六十四型档案</button>
        </div>
        <div v-if="cmpErr" class="error-box" style="margin-top:8px">{{ cmpErr }}</div>
        <div v-if="cmp" class="p64-cmp-res">
          <div class="p64-cmp-score"><b>{{ cmp.score }}</b><span>{{ cmp.label }} · 你 {{ cmp.a }} × TA {{ cmp.b }}</span></div>
          <div>{{ cmp.summary }}</div>
          <div v-for="(n, i) in cmp.notes" :key="i" class="p64-cmp-note">· {{ n }}</div>
        </div>
      </section>

      <PersonalityQuality :quality="data.quality" :reliability="data.reliability" />
      <ShareResultBar module="personality64" :result="data" />
      <div class="p64-foot">
        <button class="btn ghost" @click="start">再测一次</button>
        <button class="btn ghost" @click="openCatalog('browse')">翻阅六十四型档案</button>
      </div>
      <div v-if="err" class="error-box" style="margin-top:10px">{{ err }}</div>
    </template>

    <!-- 六十四型名录 / 档案弹层 -->
    <div v-if="showCatalog" class="sheet-mask" @click.self="showCatalog = false">
      <div class="sheet p64-sheet">
        <div class="sheet-hd">
          <span>{{ sheetTitle }}</span>
          <button class="btn sm ghost" @click="showCatalog = false; detail = null">关闭</button>
        </div>
        <template v-if="detail">
          <div class="p64-dt-title">{{ detail.title }}</div>
          <div class="p64-tagline">{{ detail.tagline }}</div>
          <p class="p64-summary">{{ detail.summary }}</p>
          <div class="p64-block"><b>所长</b><div v-for="(t, i) in detail.strengths" :key="i">{{ t }}</div></div>
          <div class="p64-block"><b>盲点</b><div v-for="(t, i) in detail.blindspots" :key="i">{{ t }}</div></div>
          <div class="p64-block"><b>相处</b><div>{{ detail.relation }}</div></div>
          <div class="p64-block"><b>修心</b><div>{{ detail.growth }}</div></div>
          <button class="btn primary sm" @click="pickCompare(detail.code)">选它合参</button>
        </template>
        <template v-else>
          <div v-if="catalogPurpose === 'compare'" class="p64-quickpick">
            <button class="btn ghost sm" @click="pickCompare(data.code)">和我同型</button>
            <button class="btn ghost sm" @click="pickCompare(oppositeOf(data.code))">与我互补</button>
          </div>
          <input class="input" v-model.trim="filter" :placeholder="catalogPurpose === 'compare' ? '搜索类型名称或代码，点一下即合参' : '搜索代码或名称，如 INTJ / 建筑师 / 笃静'" />
          <div class="p64-cmp-tip" style="margin-top:6px">{{ catalogPurpose === 'compare' ? '点选任意一行即可合参，无需输入代码' : '点选任意一行查看完整档案' }}</div>
          <div class="p64-catalog">
            <button v-for="p in filteredProfiles" :key="p.code" class="p64-cat" @click="catalogPurpose === 'compare' ? pickCompare(p.code) : openProfile(p.code)">
              <b>{{ p.code }}</b><span>{{ p.title }} · {{ p.name }}</span>
            </button>
          </div>
        </template>
      </div>
    </div>
    </template>
    <IeQuick v-else @advanced="switchTab('64')" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiGet, apiPost } from '../utils/api.js';
import ShareResultBar from '../components/ShareResultBar.vue';
import IeQuick from '../components/IeQuick.vue';
import PersonalityQuality from '../components/PersonalityQuality.vue';

const route = useRoute();
const router = useRouter();
const tab = ref(route.query.tab === '64' ? '64' : 'ie');
function switchTab(next) {
  tab.value = next;
  router.replace({ path: '/personality64', query: next === '64' ? { tab: '64' } : {} });
}

const stage = ref('hero');
const busy = ref(false);
const err = ref('');
const mode = ref('quick');
const modes = ref([
  { value: 'quick', label: '速测 · 24 题' },
  { value: 'full', label: '精测 · 48 题' },
]);
const dimensions = ref([]);
const options = ref([]);
const questions = ref([]);
const answers = ref({});
const idx = ref(0);
const data = ref(null);
const cmp = ref(null);
const cmpErr = ref('');
const cmpBusy = ref(false);
const showCatalog = ref(false);
const catalogPurpose = ref('browse');
const profiles = ref([]);
const filter = ref('');
const detail = ref(null);
const sheetTitle = computed(() => detail.value
  ? detail.value.code + ' · ' + detail.value.name
  : (catalogPurpose.value === 'compare' ? '选一个类型合参' : '六十四型档案'));

const current = computed(() => questions.value[idx.value] || null);
const progress = computed(() => questions.value.length ? (answeredCount.value / questions.value.length) : 0);
const answeredCount = computed(() => questions.value.filter(q => answers.value[q.id] !== undefined).length);
const filteredProfiles = computed(() => {
  const f = filter.value.toLowerCase();
  return (f ? profiles.value.filter(p => (p.code + p.name + p.title).toLowerCase().includes(f)) : profiles.value).slice(0, 64);
});

function dimNameOf(key) {
  return dimensions.value.find(d => d.key === key)?.name || '自我觉察';
}

async function loadCatalog() {
  try {
    const c = await apiGet('/api/personality64/catalog');
    dimensions.value = c.dimensions || [];
    options.value = c.options || [];
    modes.value = c.modes || modes.value;
    if (modes.value.length) mode.value = modes.value[0].value;
  } catch (e) { err.value = e?.message || '题库加载失败，请重试'; }
}

async function loadQuestions() {
  const r = await apiGet('/api/personality64/questions?mode=' + mode.value);
  questions.value = r.questions || [];
  answers.value = {};
  idx.value = 0;
}

async function start() {
  if (busy.value) return;
  busy.value = true;
  err.value = '';
  try {
    await loadQuestions();
    stage.value = 'quiz';
  } catch (e) { err.value = e?.message || '题库加载失败，请重试'; }
  finally { busy.value = false; }
}

function pick(v) {
  if (!current.value) return;
  answers.value[current.value.id] = v;
}

function next() {
  if (idx.value < questions.value.length - 1) { idx.value += 1; return; }
  submit();
}

async function submit() {
  busy.value = true;
  err.value = '';
  stage.value = 'reveal';
  try {
    const r = await apiPost('/api/personality64/submit', { answers: answers.value, mode: mode.value });
    if (r.error) throw new Error(r.error);
    data.value = r;
    cmp.value = null;
    stage.value = 'result';
  } catch (e) {
    err.value = e?.message || '照见未成，请重试';
    stage.value = 'quiz';
  } finally { busy.value = false; }
}

const OPPOSITE = { E: 'I', I: 'E', S: 'N', N: 'S', T: 'F', F: 'T', J: 'P', P: 'J', A: 'O', O: 'A', C: 'H', H: 'C' };
function oppositeOf(code) {
  return String(code || '').split('').map(c => OPPOSITE[c] || c).join('');
}

async function compare(code) {
  cmpBusy.value = true;
  cmpErr.value = '';
  cmp.value = null;
  try {
    const r = await apiGet('/api/personality64/compare?a=' + encodeURIComponent(data.value.code) + '&b=' + encodeURIComponent(code));
    if (r.error) throw new Error(r.error);
    cmp.value = r;
  } catch (e) { cmpErr.value = e?.message || '合参暂不可用'; }
  finally { cmpBusy.value = false; }
}

async function pickCompare(code) {
  showCatalog.value = false;
  detail.value = null;
  await compare(code);
}

async function loadProfiles() {
  if (profiles.value.length) return;
  try {
    const r = await apiGet('/api/personality64/profiles');
    profiles.value = r.items || [];
  } catch (e) { err.value = e?.message || '名录加载失败'; }
}

async function openProfile(code) {
  try {
    detail.value = await apiGet('/api/personality64/profile?code=' + encodeURIComponent(code));
  } catch (e) { err.value = e?.message || '档案加载失败'; }
}

async function openCatalog(purpose = 'browse') {
  catalogPurpose.value = purpose;
  filter.value = '';
  showCatalog.value = true;
  detail.value = null;
  await loadProfiles();
}

onMounted(loadCatalog);
</script>

<style scoped>
.page-p64 { --m-ink: #173b38; --m-sub: #527b76; --m-teal: #179d8d; --m-deep: #0b7266; --m-mint: #cbe9e5; --m-ice: #eaf6f5; --m-bg: #f4fbfb; color: var(--m-ink); }
.page-p64 .btn.primary { background: linear-gradient(135deg, #179d8d, #0b7266); color: #fff; border-color: #0b7266; }
.page-p64 .btn.ghost { background: #e0f2ee; color: #0b7266; border-color: #cbe9e5; }
.p64-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
.p64-tab { flex: 1; padding: 10px 8px; border-radius: 999px; border: 1px solid #cbe9e5; background: rgba(255,255,255,.82); color: #527b76; font-size: 13px; }
.p64-tab.active { background: linear-gradient(135deg, #179d8d, #0b7266); color: #fff; border-color: #0b7266; font-weight: 700; }
.p64-hero { position: relative; overflow: hidden; text-align: center; padding: 26px 18px 22px; border-radius: 18px; background: linear-gradient(181deg, #cbe9e5 1%, #eaf6f5 45%, #ffffff 92%); border: 1px solid rgba(23,157,141,.28); box-shadow: 0 8px 28px rgba(23,157,141,.10); }
.p64-sweep { position: absolute; top: 0; bottom: 0; width: 38%; left: -42%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.65), transparent); transform: skewX(-18deg); animation: p64-sweep 6s ease-in-out infinite; pointer-events: none; }
@keyframes p64-sweep { 0%,55% { left: -42%; } 85%,100% { left: 118%; } }
.p64-eyebrow { font-size: 12px; letter-spacing: 3px; color: var(--m-deep); font-weight: 700; }
.p64-title { margin: 10px 0 6px; font-size: 30px; line-height: 1.25; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 2px; }
.p64-sub { margin: 0; font-size: 14px; color: var(--m-sub); }
.p64-compass { width: 132px; height: 132px; margin: 12px auto 6px; display: block; animation: p64-turn 28s linear infinite; }
@keyframes p64-turn { to { transform: rotate(360deg); } }
.p64-modes { display: flex; gap: 8px; justify-content: center; margin: 8px 0 14px; }
.p64-mode { border: 1px solid #a9d9d2; background: rgba(255,255,255,.78); color: var(--m-deep); border-radius: 999px; padding: 7px 16px; font-size: 13px; }
.p64-mode.active { background: linear-gradient(135deg, #179d8d, #0b7266); color: #fff; border-color: #0b7266; font-weight: 700; }
.p64-cta { min-width: 220px; border-radius: 999px; }
.p64-note { margin-top: 10px; font-size: 12px; color: var(--m-sub); }
.p64-dims, .p64-quiz, .p64-result, .p64-bars, .p64-detail, .p64-compare, .p64-reveal { margin-top: 14px; }
.p64-hd { font-size: 16px; font-weight: 700; color: var(--m-deep); margin-bottom: 12px; letter-spacing: 1px; }
.p64-dim-grid { display: grid; grid-template-columns: 1fr; gap: 10px; }
.p64-dim { padding: 10px 12px; border-radius: 10px; background: var(--m-bg); border: 1px solid var(--m-mint); }
.p64-dim-name { font-weight: 700; font-size: 14px; }
.p64-dim-name span { font-weight: 400; font-size: 12px; color: var(--m-sub); margin-left: 6px; }
.p64-dim-sides { margin: 6px 0; display: flex; gap: 8px; align-items: center; font-size: 13px; color: var(--m-teal); }
.p64-dim-sides i { color: #a9d9d2; font-style: normal; }
.p64-dim-hint { font-size: 12px; color: var(--m-sub); line-height: 1.5; }
.p64-qtop { display: flex; justify-content: space-between; align-items: center; }
.p64-qno { font-size: 13px; font-weight: 700; color: var(--m-deep); }
.p64-progress { height: 6px; border-radius: 6px; background: var(--m-ice); overflow: hidden; margin: 10px 0 16px; }
.p64-progress i { display: block; height: 100%; background: linear-gradient(90deg, #179d8d, #0b7266); transition: width .25s ease; }
.p64-qdim { font-size: 12px; color: var(--m-teal); letter-spacing: 2px; }
.p64-qtext { font-size: 18px; line-height: 1.65; margin: 8px 0 18px; font-weight: 600; }
.p64-opts { display: flex; flex-direction: column; gap: 9px; }
.p64-opt { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--m-mint); background: var(--m-bg); color: var(--m-ink); font-size: 15px; text-align: left; }
.p64-opt.active { background: #e0f2ee; border-color: var(--m-teal); font-weight: 700; }
.p64-dot { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #a9d9d2; flex: none; }
.p64-dot.on { background: var(--m-teal); border-color: var(--m-deep); box-shadow: inset 0 0 0 3px #fff; }
.p64-qfoot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 18px; }
.p64-reveal { text-align: center; padding: 40px 20px; }
.p64-ring { width: 96px; height: 96px; margin: 0 auto 18px; border-radius: 50%; border: 3px solid var(--m-mint); border-top-color: var(--m-teal); border-right-color: var(--m-deep); animation: p64-turn 2.4s linear infinite; }
.p64-reveal-hd { font-size: 22px; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 4px; }
.p64-reveal-sub { font-size: 13px; color: var(--m-sub); margin-top: 8px; }
.p64-result { text-align: center; background: linear-gradient(181deg, #cbe9e5 1%, #eaf6f5 25%, #ffffff 92%); border-color: rgba(23,157,141,.32); padding: 22px 18px; }
.p64-code { display: inline-block; padding: 5px 16px; border-radius: 999px; background: var(--m-deep); color: #fff; font-size: 15px; font-weight: 700; letter-spacing: 2px; }
.p64-title2 { font-size: 28px; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 4px; margin: 12px 0 4px; }
.p64-name { font-size: 15px; font-weight: 700; }
.p64-tagline { font-size: 13px; color: var(--m-sub); margin-top: 6px; }
.p64-tags { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 12px 0; }
.p64-summary { font-size: 14px; line-height: 1.8; text-align: left; margin: 10px 0 0; }
.p64-bar-row { margin-bottom: 14px; }
.p64-bar-top { display: flex; justify-content: space-between; gap: 6px; font-size: 12px; align-items: center; }
.p64-bar-top b { color: var(--m-sub); }
.p64-bar-top b.strong { color: var(--m-deep); font-weight: 700; }
.p64-bar { height: 8px; border-radius: 8px; background: #d8ece9; overflow: hidden; margin-top: 6px; }
.p64-bar i { display: block; height: 100%; background: linear-gradient(90deg, #179d8d, #0b7266); }
.p64-bar-num { display: flex; justify-content: space-between; font-size: 11px; color: var(--m-sub); margin-top: 3px; }
.p64-block { padding: 9px 0; border-bottom: 1px dashed var(--m-mint); font-size: 14px; line-height: 1.7; }
.p64-block:last-child { border-bottom: none; }
.p64-block b { display: block; color: var(--m-deep); font-size: 13px; margin-bottom: 3px; }
.p64-cmp-tip { font-size: 12px; color: var(--m-sub); margin-bottom: 10px; }
.p64-quickpick { display: flex; gap: 8px; margin-bottom: 10px; }
.p64-cmp-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.p64-cmp-res { margin-top: 12px; padding: 12px; border-radius: 10px; background: var(--m-bg); border: 1px solid var(--m-mint); font-size: 13px; line-height: 1.7; }
.p64-cmp-score { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; color: var(--m-deep); }
.p64-cmp-score b { font-size: 26px; }
.p64-cmp-note { color: var(--m-sub); }
.p64-foot { display: flex; gap: 10px; margin-top: 14px; }
.p64-foot .btn { flex: 1; }
.p64-sheet { max-height: 78vh; overflow-y: auto; }
.p64-dt-title { font-size: 20px; font-family: var(--font-gu); color: var(--m-deep); margin: 10px 0 4px; }
.p64-catalog { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.p64-cat { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--m-mint); background: var(--m-bg); text-align: left; }
.p64-cat b { color: var(--m-deep); font-size: 13px; min-width: 68px; }
.p64-cat span { font-size: 12px; color: var(--m-sub); }
@media (min-width: 720px) { .p64-dim-grid { grid-template-columns: 1fr 1fr; } }
@media (prefers-reduced-motion: reduce) { .p64-sweep, .p64-compass, .p64-ring { animation-duration: 12s; } }
</style>
