<template>
  <div class="page pv ie-quick">
    <!-- 紫金幻境入门幕：淡薰衣草渐变 + 柔光球 + 扫光 CTA -->
    <section v-if="stage === 'hero'" class="pv-hero">
      <div class="pv-sweep" aria-hidden="true"></div>
      <div class="pv-eyebrow"><i></i>社交电量 · 十六题快测</div>
      <h1 class="pv-title">你是 <em>I 人</em>，还是 <em>E 人</em>？</h1>
      <p class="pv-sub">不止一个字母，看清你的回血方式与社交续航</p>
      <div class="pv-art" aria-hidden="true">
        <span class="pv-art-dot d1"></span><span class="pv-art-dot d2"></span>
        <span class="pv-art-dot d3"></span><span class="pv-art-dot d4"></span>
        <svg viewBox="0 0 220 120">
          <circle cx="110" cy="60" r="52" fill="none" stroke="rgba(111,87,171,.18)" stroke-width="1.5" />
          <circle cx="110" cy="60" r="36" fill="rgba(255,255,255,.72)" stroke="rgba(237,166,73,.42)" stroke-width="1.5" />
          <rect x="42" y="48" width="136" height="24" rx="12" fill="#ffffff" stroke="#6f57ab" stroke-width="2" />
          <rect x="110" y="53" width="64" height="14" rx="7" fill="#6f57ab" />
          <rect x="46" y="53" width="60" height="14" rx="7" fill="#fbda88" />
          <text x="76" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#6f57ab">I</text>
          <text x="142" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">E</text>
        </svg>
      </div>
      <div class="pv-chips">
        <span class="pv-chip active">约 2 分钟 · 16 题</span>
        <span class="pv-chip">四轴对照 · 五档结果</span>
      </div>
      <button class="pv-cta" :disabled="busy" @click="start">开始测我的电量 ›</button>
      <div class="pv-note">不必填写姓名 · 结果可分享给朋友</div>
      <div class="pv-badges">
        <span class="pv-badge">16 道情境题</span>
        <span class="pv-badge">4 项社交指数</span>
        <span class="pv-badge">作答质量自检</span>
      </div>
      <PersonalityQuality compact />
    </section>

    <!-- 逐题作答 -->
    <section v-else-if="stage === 'quiz'" class="pv-card pv-sec">
      <div class="pv-qtop">
        <span class="pv-qno">第 {{ idx + 1 }} / {{ questions.length }} 题</span>
        <button class="btn sm ghost" @click="stage = 'hero'">返回</button>
      </div>
      <div class="pv-progress"><i :style="{ width: ((idx + 1) / questions.length * 100) + '%' }"></i></div>
      <div class="pv-qaxis">{{ axisNameOf(current && current.axis) }}</div>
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
          {{ idx === questions.length - 1 ? '看我的电量' : '下一题 ›' }}
        </button>
      </div>
    </section>

    <section v-else-if="stage === 'reveal'" class="pv-card pv-reveal pv-sec">
      <div class="pv-ring" aria-hidden="true"></div>
      <div class="pv-reveal-hd">正在读表…</div>
      <div class="pv-reveal-sub">把十六次选择合成一格电量</div>
    </section>

    <!-- 结果高光卡 -->
    <template v-else-if="data">
      <article class="pv-result pv-sec">
        <div class="pv-code">{{ data.code }}</div>
        <div class="pv-title2">{{ data.catchphrase }}</div>
        <div class="pv-name">{{ data.name }}</div>
        <div class="pv-tagline">{{ data.tag }} · 十六题社交电量对照</div>
        <div class="pv-tags"><span v-for="(k, i) in data.keywords" :key="i" class="tag">{{ k }}</span></div>
        <div class="pv-split">
          <div class="pv-split-hd"><b>I 人 {{ data.iPercent }}%</b><span>独处回血</span><b>E 人 {{ data.ePercent }}%</b></div>
          <div class="pv-split-bar"><i :style="{ width: data.ePercent + '%' }"></i></div>
          <div class="pv-bar-num"><span>{{ data.iPercent }}</span><span>{{ data.ePercent }}</span></div>
        </div>
        <p class="pv-summary">{{ data.summary }}</p>
      </article>

      <section class="pv-card pv-sec">
        <div class="pv-sec-hd"><b>四项社交指数</b><span>常模参照 · 13–87%</span></div>
        <div v-for="a in data.axes" :key="a.key" class="pv-bar-row">
          <div class="pv-bar-top"><b>{{ a.name }}</b><span class="muted">I {{ a.iPercent }}% · E {{ a.ePercent }}%</span></div>
          <div class="pv-bar"><i :style="{ width: a.ePercent + '%' }"></i></div>
          <div class="pv-bar-num"><span>{{ a.hint }}</span></div>
        </div>
      </section>

      <section class="pv-card pv-sec">
        <div class="pv-sec-hd"><b>白话画像</b><span>相处与叮嘱</span></div>
        <div class="pv-block"><b>相处</b><div>{{ data.relation }}</div></div>
        <div class="pv-block"><b>小叮嘱</b><div>{{ data.tip }}</div></div>
        <div class="pv-more">
          <button class="pv-more-btn" @click="expanded = !expanded">{{ expanded ? '收起补充说明 ▲' : '展开补充说明 ▼' }}</button>
          <div v-if="expanded" class="pv-block" style="margin-top:8px"><b>读懂这份电量</b><div>同一人在不同情境里会切换档位：熟络的圈子、疲惫的工作日、假期开始时，答案都可能不同。把结果当作一次自我观察的起点，而不是固定标签；想看得更细，可继续六维六十四型。</div></div>
        </div>
      </section>

      <PersonalityQuality :quality="data.quality" :reliability="data.reliability" />
      <button class="pv-result-cta pv-sec" @click="$emit('advanced')">再进一步 · 六维六十四型 ›</button>
      <ShareResultBar module="ie" :result="data" />
      <div class="pv-foot">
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
const expanded = ref(false);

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
  expanded.value = false;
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
