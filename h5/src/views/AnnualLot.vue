<template>
  <div class="page page-annual" :class="{ 'has-result': !!data }">
    <!-- 新岁黑金开运幕：金粉流光 + 悬垂金签牌 -->
    <section class="al-hero">
      <div class="al-fireworks" aria-hidden="true">
        <span class="al-fw fw1"></span><span class="al-fw fw2"></span><span class="al-fw fw3"></span>
        <i class="al-spark s1"></i><i class="al-spark s2"></i><i class="al-spark s3"></i><i class="al-spark s4"></i>
      </div>
      <div class="al-eyebrow">新岁 · 金粉开运签</div>
      <div class="al-title">{{ year }} 专属幸运签</div>
      <div class="al-sub">鎏金落肩，好运正朝你走来</div>
      <div class="al-pendant-wrap fx-float" aria-hidden="true">
        <svg class="al-pendant" viewBox="0 0 110 236" width="110" height="236">
          <defs>
            <linearGradient id="alGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f9e8bd" /><stop offset="45%" stop-color="#e3bc78" /><stop offset="100%" stop-color="#b88743" />
            </linearGradient>
            <linearGradient id="alTassel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#a83226" /><stop offset="100%" stop-color="#6e1c16" />
            </linearGradient>
          </defs>
          <circle cx="55" cy="14" r="9" fill="none" stroke="url(#alGold)" stroke-width="3" />
          <rect x="28" y="24" width="54" height="140" rx="9" fill="url(#alGold)" stroke="#f9e8bd" stroke-width="1.5" />
          <rect x="28" y="24" width="54" height="140" rx="9" fill="none" stroke="#a97b3f" stroke-width="1.5" />
          <rect x="34" y="30" width="42" height="128" rx="6" fill="none" stroke="#a97b3f" stroke-width="1" opacity=".7" />
          <path d="M48 62 L62 78 L48 94 L62 110" fill="none" stroke="#a97b3f" stroke-width="2" stroke-linecap="round" opacity=".55" />
          <text x="55" y="140" text-anchor="middle" font-size="19" font-family="Songti SC, STSong, SimSun, serif" fill="#8b5e26" font-weight="700">开运</text>
          <rect x="51" y="164" width="8" height="10" rx="2" fill="#a83226" />
          <path d="M42 174 L68 174 L72 220 Q55 232 38 220 Z" fill="url(#alTassel)" />
          <path d="M48 176 L46 222 M55 176 L55 225 M62 176 L64 222" stroke="#d47a63" stroke-width="1" opacity=".55" />
        </svg>
      </div>
      <button class="btn primary al-cta fx-glow" :disabled="busy" @click="draw(false)">
        {{ busy ? '正在接福…' : `点击接收你的 ${year} 年专属祝福` }}
      </button>
      <div class="al-cta-tip">同一份心愿，也值得再换一支签</div>
    </section>

    <template v-if="data">
      <div class="al-section-hd">
        <b>你的 {{ year }} 幸运签</b>
        <span class="muted">已接收 {{ count }} 支</span>
      </div>

      <article class="al-card fx-awaken" :key="data.no + '-' + count">
        <div class="al-card-top">
          <svg class="al-mini-pendant" viewBox="0 0 60 128" aria-hidden="true">
            <rect x="10" y="10" width="40" height="82" rx="6" fill="url(#alGold)" stroke="#a97b3f" stroke-width="1.2" />
            <path d="M24 35 L36 48 L24 61 L36 74" fill="none" stroke="#a97b3f" stroke-width="1.5" opacity=".6" />
            <rect x="27" y="92" width="6" height="7" fill="#a83226" />
            <path d="M20 99 L40 99 L43 124 Q30 129 17 124 Z" fill="#a83226" />
          </svg>
          <div class="al-card-main">
            <div class="al-card-hd">
              <span class="al-no">第 {{ String(data.no).padStart(2, '0') }} 签</span>
              <span class="al-grade">{{ data.gradeLabel }}</span>
            </div>
            <div class="al-name">{{ data.name }}</div>
            <div class="al-line">{{ data.line }}</div>
            <div class="al-keyword">{{ year }} 关键词 · {{ data.keyword }}</div>
            <div class="al-tags">
              <span v-for="(t, i) in data.tags" :key="i" class="al-tag">{{ t }}</span>
            </div>
          </div>
        </div>

        <div class="al-lucky">
          <div class="al-lucky-cell">
            <span>幸运色</span>
            <b><i class="al-dot" :style="{ background: data.luckyColor.hex }"></i>{{ data.luckyColor.name }}</b>
          </div>
          <div class="al-lucky-cell">
            <span>幸运数字</span>
            <b>{{ data.luckyNumber }}</b>
          </div>
          <div class="al-lucky-cell">
            <span>幸运时段</span>
            <b>{{ data.luckyTime }}</b>
          </div>
        </div>

        <div class="al-poem">
          <div v-for="(p, i) in data.poem" :key="i">{{ p }}</div>
        </div>

        <div class="al-note"><b>{{ year }} 小叮嘱</b> · {{ data.note.replace(year + ' 小叮嘱：', '') }}</div>
      </article>

      <div class="card al-tasks">
        <div class="section-title" style="margin-top:0">{{ year }} 开运小事 <span class="muted" style="font-size:12px;font-weight:400">不用等好运，先把日子过热乎</span></div>
        <div v-for="(t, i) in data.tasks" :key="i" class="al-task">
          <span class="al-task-no">{{ i + 1 }}</span><span>{{ t }}</span>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">签等文化解读</div>
        <EssayBody :essay="data.essay" />
      </div>
      <ModuleSeal module="lot" />
      <ShareResultBar module="annual" :result="data" />

      <div class="card al-actions">
        <div class="field" style="margin-bottom:10px">
          <label>心里默念一件想成的事，再换一支（可选）</label>
          <input v-model="question" class="input" placeholder="如：愿新岁从容安稳" />
        </div>
        <div class="row">
          <button class="btn primary" style="flex:1" :disabled="busy" @click="draw(true)">{{ busy ? '换签中…' : '换一支签' }}</button>
          <button class="btn ghost" :disabled="busy" @click="copyBlessing">复制祝福语</button>
        </div>
        <div class="row" style="margin-top:10px;align-items:center;justify-content:space-between">
          <button class="btn sm ghost" @click="toggleMusic">{{ musicOn ? '♪ 配乐开' : '♪ 配乐关' }}</button>
          <span class="muted" style="font-size:12px">新岁签诗与开运小事为传统民俗文化整理，供文化阅读与自我激励</span>
        </div>
      </div>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" label="幸运签揭晓" :hold="820" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { load, save } from '../utils/storage.js';
import EssayBody from '../components/EssayBody.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import DramaRitual from '../components/DramaRitual.vue';

const year = ref(new Date().getFullYear() + 1);
const question = ref('');
const data = ref(null);
const count = ref(0);
const busy = ref(false);
const veilPlaying = ref(false);
const musicOn = ref(false);
const err = ref('');
const countKey = computed(() => `annual_lot_count_${year.value}`);
let audioCtx = null;

function chime() {
  if (!musicOn.value) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.85);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now + i * 0.14); osc.stop(now + i * 0.14 + 0.9);
    });
  } catch {}
}
function toggleMusic() {
  musicOn.value = !musicOn.value;
  if (musicOn.value) chime();
}
onMounted(async () => {
  count.value = Number(load(countKey.value, 0)) || 0;
  try {
    const r = await apiGet('/api/annual/catalog');
    if (r?.year) { year.value = r.year; count.value = Number(load(countKey.value, 0)) || 0; }
  } catch {}
});
onUnmounted(() => { if (audioCtx) { try { audioCtx.close(); } catch {} audioCtx = null; } });

async function draw(isSwap) {
  if (busy.value) return;
  busy.value = true; err.value = '';
  try {
    const r = await apiPost('/api/annual/lot', {
      year: year.value,
      question: question.value,
      excludeNo: isSwap && data.value ? data.value.no : undefined,
      save: false,
    });
    data.value = r;
    count.value = Number(load(countKey.value, 0)) || 0;
    count.value += 1;
    save(countKey.value, count.value);
    veilPlaying.value = true;
    chime();
  } catch (e) { err.value = e.message; }
  finally { busy.value = false; }
}
async function copyBlessing() {
  if (!data.value) return;
  const d = data.value;
  const text = `${year} 专属幸运签 · 第 ${String(d.no).padStart(2, '0')} 签「${d.name}」${d.gradeLabel}\n${d.line}\n${year} 关键词 · ${d.keyword}｜幸运色 ${d.luckyColor.name}｜幸运数字 ${d.luckyNumber}｜幸运时段 ${d.luckyTime}\n问道先问心 · 心诚方为正`;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else throw new Error('fallback');
    alert('祝福语已复制，可发给想祝福的人');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); alert('祝福语已复制，可发给想祝福的人'); }
    catch { alert('当前环境不支持一键复制，请长按文字手动复制'); }
    document.body.removeChild(ta);
  }
}
</script>
<style scoped>
/* 开运幕恒为黑金氛围，签卡与操作区跟随全局呈现配色（浅色主题用朱砂+古铜金，深色主题用鎏金） */
.page-annual {
  --al-title: var(--accent);
  --al-gold: var(--gold);
  --al-chip-bg: var(--accent-soft);
  --al-chip-border: rgba(154, 123, 79, .28);
  --al-chip-text: var(--accent);
  --al-rule: rgba(154, 123, 79, .28);
}
html[data-color-theme="zhiming-dark"] .page-annual,
html[data-color-theme="gold-festive"] .page-annual {
  --al-title: var(--gold-bright, #f7e2b0);
  --al-chip-bg: rgba(232, 200, 136, .08);
  --al-chip-border: rgba(232, 200, 136, .28);
  --al-chip-text: var(--gold-bright, #f7e2b0);
  --al-rule: rgba(232, 200, 136, .28);
}
.al-hero { --gold: #e8c888; --ink-2: #cbb99a; position: relative; overflow: hidden; border-radius: 14px; padding: 26px 18px 22px; text-align: center; margin-bottom: 18px; background: radial-gradient(circle at 50% 12%, rgba(247,226,176,.18), transparent 55%), linear-gradient(180deg, #1c130d, #120c09); border: 1px solid rgba(232,200,136,.32); }
.al-fireworks { position:absolute; top:0; right:0; bottom:0; left:0; pointer-events:none; }
.al-fw { position:absolute; width:130px; height:130px; border-radius:50%; opacity:.34; background: radial-gradient(circle, rgba(247,226,176,.55) 0 2px, transparent 3px), radial-gradient(circle, rgba(232,200,136,.28) 0 1px, transparent 2px); }
.fw1 { top:-20px; left:-10px; } .fw2 { top:8px; right:-16px; transform:scale(1.25); } .fw3 { top:80px; right:10px; transform:scale(.7); }
.al-spark { position:absolute; width:3px; height:3px; border-radius:50%; background:#f7e2b0; box-shadow:0 0 8px #f7e2b0; opacity:.8; animation: alFloat 5s ease-in-out infinite; }
.s1 { top:18%; left:14%; } .s2 { top:32%; right:12%; animation-delay:1s; } .s3 { top:62%; left:22%; animation-delay:2s; } .s4 { top:12%; right:28%; animation-delay:3s; }
.al-eyebrow { position:relative; display:inline-block; padding:4px 14px; border-radius:999px; border:1px solid rgba(232,200,136,.45); color:var(--gold); font-size:12px; letter-spacing:2px; }
.al-title { position:relative; margin:14px 0 6px; font-size:30px; font-weight:800; letter-spacing:2px; color:var(--gold-bright, #f7e2b0); text-shadow:0 2px 18px rgba(232,200,136,.36); font-family:var(--font-gu); }
.al-sub { position:relative; font-size:13px; color:var(--ink-2); letter-spacing:1px; }
.al-pendant-wrap { position:relative; margin:10px auto 6px; width:110px; transform-origin:50% 0; animation: alSway 4.6s ease-in-out infinite; }
.al-pendant { display:block; filter:drop-shadow(0 12px 22px rgba(0,0,0,.55)); }
.al-cta { position:relative; min-height:50px; border-radius:999px; font-size:16px; letter-spacing:1px; margin-top:6px; }
.al-cta-tip { position:relative; margin-top:10px; font-size:12px; color:var(--ink-2); }
.al-section-hd { display:flex; align-items:center; justify-content:space-between; margin:0 2px 10px; font-size:16px; }
.al-card { padding:18px 16px; border-top:3px solid var(--al-gold); }
.al-card-top { display:flex; gap:14px; align-items:flex-start; }
.al-mini-pendant { width:52px; flex:none; filter:drop-shadow(0 6px 12px rgba(0,0,0,.4)); }
.al-card-main { flex:1; min-width:0; }
.al-card-hd { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.al-no { font-size:12px; color:var(--ink-2); }
.al-grade { background:linear-gradient(135deg,#c04734,#9d2f22); color:#fff6e9; border-radius:6px; padding:4px 12px; font-size:13px; font-weight:700; letter-spacing:1px; }
.al-name { font-size:24px; font-weight:800; color:var(--al-title); font-family:var(--font-gu); margin:6px 0 4px; }
.al-line { font-size:14px; line-height:1.7; color:var(--ink); }
.al-keyword { font-size:12px; color:var(--al-gold); margin-top:8px; }
.al-tags { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
.al-tag { font-size:11px; padding:3px 10px; border-radius:999px; background:var(--al-chip-bg); border:1px solid var(--al-chip-border); color:var(--al-chip-text); }
.al-lucky { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:14px; }
.al-lucky-cell { padding:10px 6px; border-radius:8px; background:var(--al-chip-bg); border:1px solid var(--al-chip-border); text-align:center; }
.al-lucky-cell span { display:block; font-size:11px; color:var(--ink-2); }
.al-lucky-cell b { display:inline-flex; align-items:center; gap:5px; font-size:14px; margin-top:4px; color:var(--al-chip-text); }
.al-dot { width:10px; height:10px; border-radius:50%; display:inline-block; border:1px solid rgba(154,123,79,.35); }
.al-poem { margin:14px 0 0; padding:12px 10px; border-top:1px dashed var(--al-rule); border-bottom:1px dashed var(--al-rule); text-align:center; font-size:16px; font-family:var(--font-gu); letter-spacing:2px; line-height:1.9; color:var(--ink); }
.al-note { margin-top:12px; font-size:13px; color:var(--ink-2); line-height:1.7; }
.al-note b { color:var(--al-gold); }
.al-task { display:flex; align-items:flex-start; gap:10px; padding:8px 0; border-bottom:1px dashed var(--al-rule); font-size:13px; line-height:1.65; }
.al-task:last-child { border-bottom:0; padding-bottom:0; }
.al-task-no { flex:none; width:22px; height:22px; border-radius:50%; background:linear-gradient(135deg,#f7e2b0,#d4a65e); color:#2b1a0c; font-size:12px; font-weight:800; text-align:center; line-height:22px; }
.al-actions { margin-top:12px; }
@keyframes alSway { 0%,100% { transform:rotate(-3deg); } 50% { transform:rotate(3deg); } }
@keyframes alFloat { 0%,100% { transform:translateY(0); opacity:.35; } 50% { transform:translateY(-10px); opacity:.9; } }
@media (max-width: 420px) { .al-title { font-size:24px; } .al-mini-pendant { width:42px; } }
</style>
