<template>
  <div class="page ie-quick">
    <!-- 青玉入门幕 -->
    <section v-if="stage === 'hero'" class="ie-hero">
      <div class="ie-eyebrow">社交电量 · 十六题快测</div>
      <h1 class="ie-title">你是 I 人，还是 E 人？</h1>
      <p class="ie-sub">不止一个字母，看清你的回血方式与社交续航</p>
      <svg class="ie-battery" viewBox="0 0 220 84" aria-hidden="true">
        <rect x="6" y="14" width="186" height="56" rx="16" fill="rgba(255,255,255,.72)" stroke="#179d8d" stroke-width="2" />
        <rect x="196" y="30" width="10" height="24" rx="4" fill="#179d8d" />
        <rect x="16" y="24" width="72" height="36" rx="8" fill="#cbe9e5" />
        <rect x="96" y="24" width="88" height="36" rx="8" fill="#179d8d" opacity=".85" />
        <text x="52" y="48" text-anchor="middle" font-size="18" font-weight="700" fill="#0b7266">I</text>
        <text x="140" y="48" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">E</text>
      </svg>
      <button class="btn primary ie-cta" :disabled="busy" @click="start">开始测我的电量 ›</button>
      <div class="ie-note">约 2 分钟 · 16 道情境题 · 不必填写姓名</div>
      <PersonalityQuality compact />
    </section>

    <!-- 逐题作答 -->
    <section v-else-if="stage === 'quiz'" class="card ie-quiz">
      <div class="ie-qtop">
        <span class="ie-qno">第 {{ idx + 1 }} / {{ questions.length }} 题</span>
        <button class="btn sm ghost" @click="stage = 'hero'">返回</button>
      </div>
      <div class="ie-progress"><i :style="{ width: ((idx + 1) / questions.length * 100) + '%' }"></i></div>
      <div class="ie-qaxis">{{ axisNameOf(current && current.axis) }}</div>
      <div class="ie-qtext">{{ current && current.text }}</div>
      <div class="ie-opts">
        <button v-for="o in options" :key="o.v" class="ie-opt" :class="{ active: answers[current.id] === o.v }" @click="pick(o.v)">
          <span class="ie-dot" :class="{ on: answers[current.id] === o.v }"></span>{{ o.label }}
        </button>
      </div>
      <div class="ie-qfoot">
        <button class="btn ghost" :disabled="idx === 0" @click="idx -= 1">上一题</button>
        <span class="muted">已答 {{ answeredCount }} / {{ questions.length }}</span>
        <button class="btn primary" :disabled="!current || answers[current.id] === undefined" @click="next">
          {{ idx === questions.length - 1 ? '看我的电量' : '下一题 ›' }}
        </button>
      </div>
    </section>

    <section v-else-if="stage === 'reveal'" class="card ie-reveal">
      <div class="ie-ring fx-spin" aria-hidden="true"></div>
      <div class="ie-reveal-hd">正在读表…</div>
      <div class="ie-reveal-sub">把十六次选择合成一格电量</div>
    </section>

    <!-- 结果 -->
    <template v-else-if="data">
      <article class="card ie-result fx-awaken">
        <div class="ie-code">{{ data.code }}</div>
        <div class="ie-name">{{ data.name }}</div>
        <div class="ie-tag">{{ data.tag }} · {{ data.catchphrase }}</div>
        <div class="ie-tags"><span v-for="(k, i) in data.keywords" :key="i" class="tag">{{ k }}</span></div>
        <div class="ie-split">
          <div class="ie-split-hd"><b>I 人 {{ data.iPercent }}%</b><span>独处回血</span><b>E 人 {{ data.ePercent }}%</b></div>
          <div class="ie-split-bar"><i :style="{ width: data.ePercent + '%' }"></i></div>
          <div class="ie-split-num"><span>{{ data.iPercent }}</span><span>{{ data.ePercent }}</span></div>
        </div>
        <p class="ie-summary">{{ data.summary }}</p>
      </article>

      <section class="card ie-axes">
        <div class="ie-hd">四项社交指数</div>
        <div v-for="a in data.axes" :key="a.key" class="ie-axis">
          <div class="ie-axis-top"><b>{{ a.name }}</b><span class="muted">I {{ a.iPercent }}% · E {{ a.ePercent }}%</span></div>
          <div class="ie-bar"><i :style="{ width: a.ePercent + '%' }"></i></div>
          <div class="ie-axis-hint">{{ a.hint }}</div>
        </div>
      </section>

      <section class="card ie-detail">
        <div class="ie-block"><b>相处</b><div>{{ data.relation }}</div></div>
        <div class="ie-block"><b>小叮嘱</b><div>{{ data.tip }}</div></div>
      </section>

      <PersonalityQuality :quality="data.quality" :reliability="data.reliability" />
      <button class="btn ghost ie-more" @click="$emit('advanced')">再进一步 · 六维六十四型 ›</button>
      <ShareResultBar module="ie" :result="data" />
      <div class="ie-foot">
        <button class="btn ghost" @click="start">再测一次</button>
      </div>
      <div v-if="err" class="error-box" style="margin-top:10px">{{ err }}</div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import ShareResultBar from '../components/ShareResultBar.vue';
import PersonalityQuality from '../components/PersonalityQuality.vue';

defineEmits(['advanced']);

const stage = ref('hero');
const busy = ref(false);
const err = ref('');
const axes = ref([]);
const options = ref([]);
const questions = ref([]);
const answers = ref({});
const idx = ref(0);
const data = ref(null);

const current = computed(() => questions.value[idx.value] || null);
const answeredCount = computed(() => questions.value.filter(q => answers.value[q.id] !== undefined).length);

function axisNameOf(key) {
  return axes.value.find(a => a.key === key)?.name || '社交电量';
}

async function loadCatalog() {
  try {
    const c = await apiGet('/api/ie/catalog');
    axes.value = c.axes || [];
    options.value = c.options || [];
  } catch (e) { err.value = e?.message || '题库加载失败，请重试'; }
}

async function start() {
  if (busy.value) return;
  busy.value = true;
  err.value = '';
  try {
    const r = await apiGet('/api/ie/questions');
    questions.value = r.questions || [];
    answers.value = {};
    idx.value = 0;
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
    const r = await apiPost('/api/ie/submit', { answers: answers.value, save: false });
    if (r.error) throw new Error(r.error);
    data.value = r;
    stage.value = 'result';
  } catch (e) {
    err.value = e?.message || '读表未成，请重试';
    stage.value = 'quiz';
  } finally { busy.value = false; }
}

onMounted(loadCatalog);
</script>

<style scoped>
.ie-quick, .ie-hero, .ie-result { --m-ink: #173b38; --m-sub: #527b76; --m-teal: #179d8d; --m-deep: #0b7266; --m-mint: #cbe9e5; --m-bg: #f4fbfb; color: var(--m-ink); }
.ie-quick .btn.primary { background: linear-gradient(135deg, #179d8d, #0b7266); color: #fff; border-color: #0b7266; }
.ie-quick .btn.ghost { background: #e0f2ee; color: #0b7266; border-color: #cbe9e5; }
.ie-hero { text-align: center; padding: 26px 18px 22px; border-radius: 18px; background: linear-gradient(181deg, #cbe9e5 1%, #eaf6f5 45%, #ffffff 92%); border: 1px solid rgba(23,157,141,.28); box-shadow: 0 8px 28px rgba(23,157,141,.10); }
.ie-eyebrow { font-size: 12px; letter-spacing: 3px; color: var(--m-deep); font-weight: 700; }
.ie-title { margin: 10px 0 6px; font-size: 28px; line-height: 1.3; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 2px; }
.ie-sub { margin: 0; font-size: 14px; color: var(--m-sub); }
.ie-battery { width: 190px; height: 74px; margin: 14px auto 8px; display: block; }
.ie-cta { min-width: 220px; border-radius: 999px; }
.ie-note { margin-top: 10px; font-size: 12px; color: var(--m-sub); }
.ie-quiz, .ie-result, .ie-axes, .ie-detail, .ie-reveal, .ie-more { margin-top: 14px; }
.ie-hd { font-size: 16px; font-weight: 700; color: var(--m-deep); margin-bottom: 12px; }
.ie-qtop { display: flex; justify-content: space-between; align-items: center; }
.ie-qno { font-size: 13px; font-weight: 700; color: var(--m-deep); }
.ie-progress { height: 6px; border-radius: 6px; background: var(--m-mint); overflow: hidden; margin: 10px 0 16px; }
.ie-progress i { display: block; height: 100%; background: linear-gradient(90deg, #179d8d, #0b7266); transition: width .25s ease; }
.ie-qaxis { font-size: 12px; color: var(--m-teal); letter-spacing: 2px; }
.ie-qtext { font-size: 18px; line-height: 1.65; margin: 8px 0 18px; font-weight: 600; }
.ie-opts { display: flex; flex-direction: column; gap: 9px; }
.ie-opt { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--m-mint); background: var(--m-bg); color: var(--m-ink); font-size: 15px; text-align: left; }
.ie-opt.active { background: #e0f2ee; border-color: var(--m-teal); font-weight: 700; }
.ie-dot { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #a9d9d2; flex: none; }
.ie-dot.on { background: var(--m-teal); border-color: var(--m-deep); box-shadow: inset 0 0 0 3px #fff; }
.ie-qfoot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 18px; }
.ie-reveal { text-align: center; padding: 40px 20px; }
.ie-ring { width: 92px; height: 92px; margin: 0 auto 18px; border-radius: 50%; border: 3px solid var(--m-mint); border-top-color: var(--m-teal); border-right-color: var(--m-deep); animation: ie-turn 2.2s linear infinite; }
@keyframes ie-turn { to { transform: rotate(360deg); } }
.ie-reveal-hd { font-size: 22px; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 3px; }
.ie-reveal-sub { font-size: 13px; color: var(--m-sub); margin-top: 8px; }
.ie-result { text-align: center; background: linear-gradient(181deg, #cbe9e5 1%, #eaf6f5 25%, #ffffff 92%); border-color: rgba(23,157,141,.32); padding: 22px 18px; }
.ie-code { display: inline-block; padding: 5px 18px; border-radius: 999px; background: var(--m-deep); color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 2px; }
.ie-name { font-size: 26px; font-family: var(--font-gu); color: var(--m-deep); letter-spacing: 2px; margin: 12px 0 4px; }
.ie-tag { font-size: 13px; color: var(--m-sub); }
.ie-tags { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 12px 0; }
.ie-split { margin: 14px 0; }
.ie-split-hd { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--m-deep); }
.ie-split-hd span { font-size: 11px; color: var(--m-sub); }
.ie-split-bar { height: 10px; border-radius: 10px; background: #cbe9e5; overflow: hidden; margin-top: 6px; }
.ie-split-bar i { display: block; height: 100%; background: linear-gradient(90deg, #179d8d, #0b7266); }
.ie-split-num { display: flex; justify-content: space-between; font-size: 11px; color: var(--m-sub); margin-top: 3px; }
.ie-summary { font-size: 14px; line-height: 1.8; text-align: left; margin: 10px 0 0; }
.ie-axis { margin-bottom: 12px; }
.ie-axis-top { display: flex; justify-content: space-between; font-size: 13px; }
.ie-axis-top b { color: var(--m-deep); }
.ie-bar { height: 7px; border-radius: 7px; background: #d8ece9; overflow: hidden; margin-top: 5px; }
.ie-bar i { display: block; height: 100%; background: linear-gradient(90deg, #179d8d, #0b7266); }
.ie-axis-hint { font-size: 11px; color: var(--m-sub); margin-top: 3px; }
.ie-block { padding: 9px 0; border-bottom: 1px dashed var(--m-mint); font-size: 14px; line-height: 1.7; }
.ie-block:last-child { border-bottom: none; }
.ie-block b { display: block; color: var(--m-deep); font-size: 13px; margin-bottom: 3px; }
.ie-more, .ie-foot .btn { width: 100%; }
@media (prefers-reduced-motion: reduce) { .ie-ring { animation-duration: 8s; } }
</style>
