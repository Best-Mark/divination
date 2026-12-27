<template>
  <div class="page page-lot">
    <div class="page-title">灵签求签</div>
    <div class="tip" style="margin-top:0">
      静心默念，轻摇签筒，抽出一支签诗慢慢读。可按所问选择综合、事业、姻缘或财运签；签等仅为传统民俗分类，签文为传统文本整理，供文化阅读与自我反思。
    </div>

    <div class="card" v-if="stage !== 'result'">
      <div class="field">
        <label>签类</label>
        <div class="row lot-cats">
          <button v-for="c in categories" :key="c.key" class="chip" :class="{ active: category === c.key }" @click="chooseCategory(c.key)">{{ c.label }}</button>
        </div>
        <div class="muted" style="font-size:12px;margin-top:6px">{{ activeCat.hint }}</div>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>此刻想留的一句话（可选）</label>
        <input v-model="question" class="input" placeholder="如：愿这段时间从容安稳" />
      </div>
      <div class="lot-grades-legend">
        <span class="muted" style="font-size:12px">{{ activePoolTotal }} 支签分{{ activeGrades.length }}等（传统分类）：</span>
        <span v-for="g in activeGrades" :key="g" class="lot-grade-pill" :class="'g' + LOT_GRADES.indexOf(g)">{{ g }}</span>
      </div>
    </div>

    <!-- 摇签仪式舞台：手绘竹签筒 + 筒内竹签参差晃动 + 一支签弹出落定 -->
    <div v-if="stage === 'idle'" class="fx-stage lot-ritual">
      <div class="lot-tube-wrap fx-float">
        <svg class="lot-tube" viewBox="0 0 120 170" width="132" height="187" role="img" aria-label="竹签筒">
          <defs>
            <linearGradient id="tubeWood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#5e3a18" />
              <stop offset="38%" stop-color="#9a6530" />
              <stop offset="72%" stop-color="#7d4d22" />
              <stop offset="100%" stop-color="#4b2c12" />
            </linearGradient>
          </defs>
          <g v-for="(s, i) in tubeSticks" :key="i">
            <rect :x="s.x" :y="s.y" width="7" height="58" rx="2" :fill="s.fill" stroke="#b48a4e" stroke-width="1" />
            <rect :x="s.x" :y="s.y" width="7" height="8" rx="1" fill="#a63a2a" />
          </g>
          <ellipse cx="60" cy="62" rx="42" ry="11" fill="#3e2410" />
          <path d="M18 62 L24 152 Q60 164 96 152 L102 62 Z" fill="url(#tubeWood)" stroke="#45280f" stroke-width="2" />
          <path d="M20 82 Q60 92 100 82" fill="none" stroke="#d4b27a" stroke-width="2" opacity=".75" />
          <path d="M22 132 Q60 142 98 132" fill="none" stroke="#d4b27a" stroke-width="2" opacity=".75" />
          <rect x="44" y="98" width="32" height="32" rx="4" fill="#a63a2a" stroke="#f2e3c8" stroke-width="1.5" />
          <text x="60" y="122" text-anchor="middle" font-size="21" font-weight="700" fill="#fff6e9" font-family="Songti SC, STSong, SimSun, serif">签</text>
        </svg>
      </div>
      <div class="muted" style="margin-top:8px">签筒里有 {{ activePoolTotal }} 支{{ activeCat.label }}，轻轻摇出一支</div>
      <button class="btn primary fx-tap fx-glow" style="margin-top:16px;min-width:180px" :disabled="busy" @click="draw">摇签 →</button>
    </div>

    <div v-else-if="stage === 'shaking'" class="fx-stage fx-focus lot-ritual">
      <div class="lot-tube-wrap lot-shaking">
        <svg class="lot-tube" viewBox="0 0 120 170" width="132" height="187" role="img" aria-label="摇动中的签筒">
          <defs>
            <linearGradient id="tubeWood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#5e3a18" />
              <stop offset="38%" stop-color="#9a6530" />
              <stop offset="72%" stop-color="#7d4d22" />
              <stop offset="100%" stop-color="#4b2c12" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="62" rx="42" ry="11" fill="#3e2410" />
          <path d="M18 62 L24 152 Q60 164 96 152 L102 62 Z" fill="url(#tubeWood)" stroke="#45280f" stroke-width="2" />
          <path d="M20 82 Q60 92 100 82" fill="none" stroke="#d4b27a" stroke-width="2" opacity=".75" />
          <path d="M22 132 Q60 142 98 132" fill="none" stroke="#d4b27a" stroke-width="2" opacity=".75" />
          <g v-for="(s, i) in tubeSticks" :key="i" class="lot-stick-jitter" :style="'animation-delay:' + (i * .06) + 's'">
            <rect :x="s.x" :y="s.y" width="7" height="58" rx="2" :fill="s.fill" stroke="#b48a4e" stroke-width="1" />
            <rect :x="s.x" :y="s.y" width="7" height="8" rx="1" fill="#a63a2a" />
          </g>
          <rect x="44" y="98" width="32" height="32" rx="4" fill="#a63a2a" stroke="#f2e3c8" stroke-width="1.5" />
          <text x="60" y="122" text-anchor="middle" font-size="21" font-weight="700" fill="#fff6e9" font-family="Songti SC, STSong, SimSun, serif">签</text>
        </svg>
      </div>
      <div style="margin-top:12px;font-weight:700">签筒轻摇…</div>
      <div class="muted">心静一点，等那一支落下来</div>
    </div>

    <template v-else>
      <div class="lot-emerge fx-stage">
        <div class="lot-emerge-tube" aria-hidden="true">🎋</div>
        <div class="lot-stick-out" :key="data.no">
          <div class="lot-stick-head">第 {{ data.no }} 签</div>
          <div class="lot-stick-body">{{ lotSeal.key.split('').join(' ') }}</div>
        </div>
      </div>

      <div class="card fx-stick-out" style="border-top:3px solid var(--accent);text-align:center">
        <div class="row" style="justify-content:center;gap:8px">
          <span class="fx-badge">{{ data.categoryLabel }} · 第 {{ data.no }} 签</span>
          <span v-if="!revealed" class="fx-badge lot-grade-pending">签等 · 待揭晓</span>
          <span v-else class="lot-grade-badge fx-awaken" :class="'g' + gradeIndex">{{ data.grade }}</span>
        </div>
        <div class="fx-stage" style="margin:14px 0;padding:20px">
          <div v-for="(line, i) in data.poem" :key="i" class="lot-line fx-pop" :style="'animation-delay:' + (i * .18) + 's'">{{ line }}</div>
        </div>
        <div v-if="!revealed">
          <button class="btn primary fx-tap fx-glow" style="min-width:200px" :disabled="busy" @click="revealLot">揭晓签等与签解 →</button>
          <div class="muted" style="font-size:12px;margin-top:8px">先读签诗，再慢慢揭开这一签的传统分类与说法</div>
        </div>
        <div v-else><span class="tag" :class="tc(data.tier)">{{ data.tier }}</span> <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span></div>
      </div>

      <template v-if="revealed">
        <div class="card fx-pop">
          <b>签解</b>
          <p style="margin:8px 0">{{ data.meaning }}</p>
          <p class="muted" style="margin:0">{{ data.story }}</p>
        </div>
        <div class="card fx-pop" style="--d:.1s">
          <b>生活提示</b>
          <p style="margin:8px 0 0">{{ data.advice }}</p>
        </div>
        <div class="card fx-pop" style="--d:.16s">
          <div class="section-title" style="margin-top:0">签等文化解读</div>
          <EssayBody :essay="data.essay" />
        </div>
        <ModuleSeal module="lot" />
        <ShareResultBar module="lot" :result="data" />
        <button class="btn primary block fx-tap" style="margin-top:12px" :disabled="busy" @click="reset">再摇一次</button>
      </template>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" label="签等揭晓" :hold="780" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { apiGet, apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import { sealOf } from '../config/creed.js';
import EssayBody from '../components/EssayBody.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import DramaRitual from '../components/DramaRitual.vue';
const LOT_GRADES = ['上上', '上吉', '中吉', '中平', '中下', '下下'];
const FALLBACK_CATEGORIES = [
  { key: 'general', label: '综合签', hint: '不问具体事，静心求一支签诗慢慢读' },
  { key: 'career', label: '事业签', hint: '落笔于案头、协作与进阶，读一份事业视角的签解' },
  { key: 'love', label: '姻缘签', hint: '落笔于相处、心意与陪伴，读一份姻缘视角的签解' },
  { key: 'wealth', label: '财运签', hint: '落笔于收支、蓄力与机会，读一份财富运视角的签解' },
];
const tubeSticks = [
  { x: 26, y: 20, fill: '#e9d6a8' }, { x: 36, y: 12, fill: '#f0dfb8' },
  { x: 47, y: 26, fill: '#e3cd9c' }, { x: 57, y: 8, fill: '#f0dfb8' },
  { x: 68, y: 22, fill: '#e9d6a8' }, { x: 79, y: 15, fill: '#e3cd9c' },
  { x: 88, y: 30, fill: '#f0dfb8' },
];
const lotSeal = sealOf('lot');

const route = useRoute();
const categories = ref(FALLBACK_CATEGORIES);
const category = ref(FALLBACK_CATEGORIES.some(c => c.key === route.query.category) ? route.query.category : 'general');
const question = ref('');
const stage = ref('idle');
const data = ref(null);
const revealed = ref(false);
const veilPlaying = ref(false);
const busy = ref(false);
const err = ref('');
const activeCat = computed(() => categories.value.find(c => c.key === category.value) || categories.value[0]);
const activeGrades = computed(() => category.value === 'general' ? LOT_GRADES : LOT_GRADES.slice(0, 5));
const activePoolTotal = computed(() => category.value === 'general' ? 32 : 16);
const gradeIndex = computed(() => LOT_GRADES.indexOf(data.value?.grade));
let timer = null;
onMounted(async () => {
  try {
    const r = await apiGet('/api/meta/lot');
    if (Array.isArray(r?.categories) && r.categories.length) categories.value = r.categories;
  } catch {}
});
onUnmounted(() => clearTimeout(timer));

function chooseCategory(k) {
  if (category.value === k) return;
  category.value = k;
  reset();
}
function reset() { stage.value = 'idle'; data.value = null; revealed.value = false; veilPlaying.value = false; busy.value = false; err.value = ''; }
function revealLot() { veilPlaying.value = true; revealed.value = true; }
function draw() {
  if (busy.value) return;
  busy.value = true;
  stage.value = 'shaking';
  err.value = '';
  revealed.value = false;
  timer = setTimeout(async () => {
    try {
      data.value = await apiPost('/api/lot/draw', { category: category.value, question: question.value, save: false });
      stage.value = 'result';
    } catch (e) { stage.value = 'idle'; err.value = e.message; }
    finally { busy.value = false; }
  }, 1500);
}
</script>
<style scoped>
.lot-ritual { padding: 26px 18px; }
.lot-tube-wrap { transform-origin: 50% 88%; }
.lot-tube-wrap.lot-shaking { animation: lotTubeShake .42s ease-in-out infinite; }
.lot-stick-jitter { animation: lotStickJitter .28s ease-in-out infinite alternate; }
.lot-emerge { position: relative; padding: 10px 0 0; margin-bottom: 14px; min-height: 190px; }
.lot-emerge-tube { position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); font-size: 62px; opacity: .85; }
.lot-stick-out {
  position: relative;
  width: 42px;
  margin: 0 auto;
  padding: 14px 6px 10px;
  border-radius: 6px 6px 3px 3px;
  background: linear-gradient(90deg, #e0c895, #f4e4bd 45%, #d7bd86);
  border: 1px solid #b48a4e;
  box-shadow: 0 10px 24px rgba(43, 38, 32, .28);
  animation: lotStickRise .85s cubic-bezier(.22,1.2,.36,1) both;
  text-align: center;
}
.lot-stick-head { margin: 0 auto; font-family: var(--font-gu); font-size: 11px; letter-spacing: 0; color: var(--accent); font-weight: 700; white-space: nowrap; }
.lot-stick-body { writing-mode: vertical-rl; margin: 10px auto 0; font-family: var(--font-gu); font-size: 16px; letter-spacing: 4px; color: var(--ink); font-weight: 700; }

.lot-line { font-size: 20px; font-weight: 700; letter-spacing: 2px; margin: 6px 0; color: var(--ink); font-family: var(--font-gu); }
.lot-grades-legend { display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-top:10px; }
.lot-grade-pill { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:700; background:var(--paper); border:1px solid var(--line); color:var(--ink-2); }
/* 六等签对应三档配色：上上/上吉=大吉绿，中吉/中平=中吉琥珀，中下/下下=凶红棕 */
.lot-grade-pill.g0, .lot-grade-pill.g1 { color:var(--ok); background:var(--ok-bg); border-color:rgba(62,122,82,.35); }
.lot-grade-pill.g2, .lot-grade-pill.g3 { color:var(--warn); background:var(--mid-bg); border-color:rgba(183,121,31,.35); }
.lot-grade-pill.g4, .lot-grade-pill.g5 { color:var(--weak); background:var(--weak-bg); border-color:rgba(166,58,42,.35); }
.lot-grade-pending { opacity:.7; }
.lot-grade-badge { display:inline-flex; align-items:center; padding:5px 16px; border-radius:999px; font-size:15px; font-weight:700; letter-spacing:2px; }
.lot-grade-badge.g0, .lot-grade-badge.g1 { background:var(--ok); color:#fff; }
.lot-grade-badge.g2, .lot-grade-badge.g3 { background:var(--warn); color:#fff; }
.lot-grade-badge.g4, .lot-grade-badge.g5 { background:var(--weak); color:#fff; }

@keyframes lotTubeShake {
  0%, 100% { transform: rotate(0) translateY(0); }
  20% { transform: rotate(-13deg) translateY(-4px); }
  45% { transform: rotate(12deg) translateY(-6px); }
  70% { transform: rotate(-9deg) translateY(-2px); }
  88% { transform: rotate(7deg) translateY(-3px); }
}
@keyframes lotStickJitter {
  from { transform: translateY(0) rotate(-2deg); }
  to { transform: translateY(-7px) rotate(2deg); }
}
@keyframes lotStickRise {
  0% { transform: translateY(60px) scale(.7) rotate(-8deg); opacity: 0; }
  58% { transform: translateY(-14px) scale(1.06) rotate(2deg); opacity: 1; }
  100% { transform: translateY(0) scale(1) rotate(0); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .lot-tube-wrap, .lot-stick-jitter, .lot-stick-out { animation: none !important; }
}
</style>
