<template>
  <div class="page pv page-p64">
    <div class="p64-tabs">
      <button class="p64-tab" :class="{ active: tab === 'ie' }" @click="switchTab('ie')">I 人 / E 人 · 快测</button>
      <button class="p64-tab" :class="{ active: tab === '64' }" @click="switchTab('64')">六维六十四型</button>
    </div>
    <template v-if="tab === '64'">
    <!-- 紫金幻境入门幕 -->
    <section class="pv-hero">
      <div class="pv-sweep" aria-hidden="true"></div>
      <div class="pv-eyebrow"><i></i>荣格六维 · 六十四型人格</div>
      <h1 class="pv-title">这，才是<em>真正的我</em></h1>
      <p class="pv-sub">不止十六型，再多看两层自己</p>
      <div class="pv-art" aria-hidden="true">
        <span class="pv-art-dot d1"></span><span class="pv-art-dot d2"></span>
        <span class="pv-art-dot d3"></span><span class="pv-art-dot d4"></span>
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(111,87,171,.20)" stroke-width="1.2" />
          <circle cx="100" cy="100" r="62" fill="none" stroke="rgba(237,166,73,.38)" stroke-width="1.2" stroke-dasharray="3 5" />
          <circle cx="100" cy="100" r="34" fill="rgba(255,255,255,.78)" stroke="rgba(111,87,171,.30)" stroke-width="1.2" />
          <g stroke="rgba(111,87,171,.20)" stroke-width="1"><line x1="100" y1="14" x2="100" y2="186" /><line x1="14" y1="100" x2="186" y2="100" /><line x1="39" y1="39" x2="161" y2="161" /><line x1="161" y1="39" x2="39" y2="161" /></g>
          <text x="100" y="106" text-anchor="middle" font-size="17" font-weight="800" font-family="Songti SC, STSong, SimSun, serif" fill="#6f57ab">照心</text>
        </svg>
      </div>
      <div class="pv-chips">
        <button v-for="m in modes" :key="m.value" class="pv-chip" :class="{ active: mode === m.value }" @click="mode = m.value">{{ m.label }}</button>
      </div>
      <button class="pv-cta" :disabled="busy" @click="start">开始照见本心 ›</button>
      <div class="pv-note">{{ mode === 'full' ? '约 8 分钟 · 48 道情境题' : '约 4 分钟 · 24 道情境题' }} · 全题作答，不必填写姓名</div>
      <div class="pv-badges">
        <span class="pv-badge">6 个维度</span>
        <span class="pv-badge">64 型画像</span>
        <span class="pv-badge">作答质量自检</span>
      </div>
      <PersonalityQuality compact />
    </section>

    <!-- 六维说明网格 -->
    <section v-if="stage === 'hero'" class="pv-sec">
      <div class="pv-sec-hd"><b>六个维度，拆开看自己</b><span>左右等量 · 单句单维</span></div>
      <div class="pv-grid">
        <div v-for="(d, i) in dimensions" :key="d.key" class="pv-tile" :style="{ '--i': i }">
          <div class="pv-tile-hd"><span class="pv-tile-no">{{ i + 1 }}</span><span class="pv-tile-name">{{ d.name }}</span><span class="pv-tile-q">{{ d.question }}</span></div>
          <div class="pv-tile-sides"><b>{{ d.left.key }} · {{ d.left.label }}</b><i>/</i><b>{{ d.right.key }} · {{ d.right.label }}</b></div>
          <div class="pv-tile-hint">{{ d.left.hint }}；{{ d.right.hint }}</div>
        </div>
      </div>
    </section>

    <!-- 逐题作答 -->
    <section v-else-if="stage === 'quiz'" class="pv-card pv-sec">
      <div class="pv-qtop">
        <span class="pv-qno">第 {{ idx + 1 }} / {{ questions.length }} 题</span>
        <button class="btn sm ghost" @click="stage = 'hero'">返回</button>
      </div>
      <div class="pv-progress"><i :style="{ width: (progress * 100) + '%' }"></i></div>
      <div class="pv-qaxis">{{ dimNameOf(current && current.dim) }}</div>
      <div class="pv-qtext">{{ current && current.text }}</div>
      <div class="pv-opts">
        <button v-for="o in options" :key="o.v" class="pv-opt" :class="{ active: answers[current.id] === o.v }" @click="pick(o.v)">
          <span class="pv-dot" :class="{ on: answers[current.id] === o.v }"></span>{{ o.label }}
        </button>
      </div>
      <div class="pv-qfoot">
        <button class="btn ghost" :disabled="idx === 0" @click="idx -= 1">上一题</button>
        <span class="muted">已答 {{ answeredCount }} / {{ questions.length }}</span>
        <button class="btn primary" :disabled="!current || answers[current.id] === undefined" @click="next">
          {{ idx === questions.length - 1 ? '照见本心' : '下一题 ›' }}
        </button>
      </div>
    </section>

    <section v-else-if="stage === 'reveal'" class="pv-card pv-reveal pv-sec">
      <div class="pv-ring" aria-hidden="true"></div>
      <div class="pv-reveal-hd">照见本心</div>
      <div class="pv-reveal-sub">六维归位，正在落定你的类型…</div>
    </section>

    <!-- 结果高光卡与分层报告 -->
    <template v-else-if="data">
      <article class="pv-result pv-sec">
        <div class="pv-code">{{ data.code }}</div>
        <div class="pv-title2">{{ data.title }}</div>
        <div class="pv-name">{{ data.name }}</div>
        <div class="pv-tagline">{{ data.tagline }}</div>
        <div class="pv-tags"><span v-for="(k, i) in data.keywords" :key="i" class="tag">{{ k }}</span></div>
        <p class="pv-summary">{{ data.summary }}</p>
        <button class="pv-result-cta" @click="openCatalog('browse')">翻阅全部 64 型档案 ›</button>
      </article>

      <section class="pv-card pv-sec">
        <div class="pv-sec-hd"><b>六维倾向</b><span>常模参照 · 13–87%</span></div>
        <div v-for="d in data.dimensions" :key="d.key" class="pv-bar-row">
          <div class="pv-bar-top">
            <b :class="{ strong: d.letter === d.left.key }">{{ d.left.key }} {{ d.left.label }}</b>
            <span class="muted">{{ d.name }} · {{ d.label }}</span>
            <b :class="{ strong: d.letter === d.right.key }">{{ d.right.key }} {{ d.right.label }}</b>
          </div>
          <div class="pv-bar"><i :style="{ width: d.leftPercent + '%' }"></i></div>
          <div class="pv-bar-num"><span>{{ d.leftPercent }}%</span><span>{{ d.rightPercent }}%</span></div>
        </div>
      </section>

      <section class="pv-card pv-sec">
        <div class="pv-sec-hd"><b>白话画像</b><span>先读核心，再展开细目</span></div>
        <div class="pv-block"><b>所长</b><div v-for="(t, i) in data.strengths" :key="i">{{ t }}</div></div>
        <div class="pv-block"><b>盲点</b><div v-for="(t, i) in data.blindspots" :key="i">{{ t }}</div></div>
        <div v-if="!expanded" class="pv-more"><button class="pv-more-btn" @click="expanded = true">展开相处 · 适处 · 修心 · 认知次序 ▼</button></div>
        <template v-else>
          <div class="pv-block"><b>相处</b><div>{{ data.relation }}</div></div>
          <div class="pv-block"><b>适处</b><div>{{ data.career }}</div></div>
          <div class="pv-block"><b>修心</b><div>{{ data.growth }}</div></div>
          <div class="pv-block"><b>认知次序</b><div>{{ data.stack.map(s => s.name).join(' · ') }}</div></div>
          <div class="pv-more"><button class="pv-more-btn" @click="expanded = false">收起细目 ▲</button></div>
        </template>
      </section>

      <section class="pv-card pv-sec">
        <div class="pv-hd">两型合参</div>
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
      <div class="pv-foot">
        <button class="btn ghost" @click="start">再测一次</button>
        <button class="btn ghost" @click="openCatalog('browse')">翻阅六十四型档案</button>
      </div>
      <div v-if="err" class="error-box" style="margin-top:10px">{{ err }}</div>
    </template>

    <!-- 六十四型名录 / 档案 / 合参点选弹层 -->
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
          <div class="pv-block"><b>所长</b><div v-for="(t, i) in detail.strengths" :key="i">{{ t }}</div></div>
          <div class="pv-block"><b>盲点</b><div v-for="(t, i) in detail.blindspots" :key="i">{{ t }}</div></div>
          <div class="pv-block"><b>相处</b><div>{{ detail.relation }}</div></div>
          <div class="pv-block"><b>修心</b><div>{{ detail.growth }}</div></div>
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
import { ref, computed, onMounted, watch } from 'vue';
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
const expanded = ref(false);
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
  expanded.value = false;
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

watch(() => route.query.tab, (v) => {
  const next = v === '64' ? '64' : 'ie';
  if (tab.value !== next) tab.value = next;
});

onMounted(loadCatalog);
</script>

<style scoped>
.p64-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
.p64-tab { flex: 1; padding: 10px 8px; border-radius: 999px; border: 1px solid var(--pv-line); background: var(--paper-2, #fff); color: var(--pv-brand); font-size: 13px; }
.p64-tab.active { background: linear-gradient(270deg, var(--pv-violet), var(--pv-deep)); color: #fff; border-color: var(--pv-deep); font-weight: 800; box-shadow: 0 8px 18px rgba(111,87,171,.2); }
.p64-cmp-tip { font-size: 12px; color: var(--pv-muted); margin-bottom: 10px; }
.p64-quickpick { display: flex; gap: 8px; margin-bottom: 10px; }
.p64-cmp-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.p64-cmp-res { margin-top: 12px; padding: 12px; border-radius: 14px; background: var(--pv-soft); border: 1px solid var(--pv-line); font-size: 13px; line-height: 1.7; }
.p64-cmp-score { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; color: var(--pv-brand); }
.p64-cmp-score b { font-size: 26px; }
.p64-cmp-note { color: var(--pv-muted); }
.p64-sheet { max-height: 78vh; overflow-y: auto; }
.p64-dt-title { font-size: 22px; font-weight: 800; color: var(--pv-deep); margin: 10px 0 4px; }
.p64-tagline { font-size: 12px; color: #b8771f; }
.p64-summary { font-size: 13px; line-height: 1.8; margin: 10px 0; }
.p64-catalog { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.p64-cat { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 12px; border: 1px solid var(--pv-line); background: var(--pv-soft); text-align: left; }
.p64-cat b { color: var(--pv-brand); font-size: 13px; min-width: 68px; }
.p64-cat span { font-size: 12px; color: var(--pv-muted); }
</style>
