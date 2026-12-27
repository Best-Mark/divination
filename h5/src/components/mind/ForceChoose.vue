<template>
  <DramaRitual
    :acts="acts"
    :act="act"
    seal="强迫"
    :space="act !== 1"
    :show-next="act === 0 || act === 2"
    :next-label="act === 0 ? '入局 →' : '揭晓 →'"
    @next="act += 1"
    @done="act = acts.length - 1"
  >
    <template #stage="{ index }">
      <!-- 第二幕：催促下的「自由」挑选，倒计时归零自动替你定一枚 -->
      <template v-if="index === 1">
        <div class="fc-urgent" :class="{ pulse: countdown <= 2 }">
          {{ picked !== -1 ? '已定' : countdown > 0 ? `快选 · ${countdown}` : '就是这一枚' }}
        </div>
        <div class="fc-row">
          <button v-for="(c, i) in chips" :key="i" class="fc-chip fx-tap"
            :class="{ picked: picked === i }"
            :disabled="act !== 1 || picked !== -1"
            @click="pick(i)">
            <span class="fc-chip-glyph">{{ c.glyph }}</span>
            <span class="fc-chip-name">{{ c.name }}</span>
          </button>
        </div>
        <p class="dr-notice">六枚看似各异，快些，凭第一直觉点一枚</p>
      </template>

      <!-- 第三幕：所选筹码翻面，露出归心印 -->
      <template v-else-if="index === 2">
        <div class="fc-flip fx-card" :class="{ flipped: flipReady }">
          <div class="fx-card-inner">
            <div class="fx-face fc-front">
              <span>{{ pickedChip.glyph }}</span>
              <small>{{ pickedChip.name }}</small>
            </div>
            <div class="fx-face back fc-back">
              <span>{{ TAIJI }}</span>
              <small>归心印</small>
            </div>
          </div>
        </div>
        <p class="dr-notice">你指尖落定的这一枚，背面刻着「归心」</p>
      </template>

      <!-- 第四幕：点破六枚背面本同一印 -->
      <template v-else-if="index === 3">
        <div class="dr-reveal-box fx-pop">
          <div style="font-size:30px;line-height:1.4;color:var(--accent)">{{ TAIJI }}</div>
          <b>六枚筹码，背面皆同一印</b>
          <div class="muted" style="margin-top:6px">你以为是自由挑中，其实无论点哪一枚，翻过来都是这一枚。</div>
        </div>
        <p class="dr-notice">「落子皆无悔」——只是这一子，早已为你定好</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 3">
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="reset">再来一局</button>
          <button class="btn ghost sm" style="width:100%;margin-top:8px" @click="secret = !secret">
            {{ secret ? '收起手法说明' : '这是怎么做到的？' }}
          </button>
        </div>
        <div v-if="secret" class="dr-secret">
          心理强迫（Force）：筹码正面刻着六样不同卦象，背面却全是同一枚「归心印」。倒计时与「快些、别细想」把选择压进一瞬，让人把「我亲手挑的」误当成「我挑中了唯一」。选择是真的，结果却是被道具与节奏悄悄定死的。
        </div>
      </template>
    </template>
  </DramaRitual>
</template>
<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import DramaRitual from '../DramaRitual.vue';
import { TAIJI, BAGUA } from '../../config/symbols.js';

const acts = [
  { title: '入场 · 六筹', line: '六枚玄门筹码，任你挑一枚……', sub: '只凭第一直觉，莫要细想', curtain: '列筹' },
  { title: '一念 · 速定', line: '快些！莫犹豫……', sub: '倒计时落定之前，点下你掌心那一枚', curtain: '速定' },
  { title: '翻面 · 归心', line: '翻过来看看，你选中的是什么', sub: '这一枚，只属于你', curtain: '翻面' },
  { title: '揭晓 · 同归', line: '六枚同背，一念归心', sub: '此局只留一刻戏趣，不为预测', curtain: '同归' },
];
const chips = BAGUA.slice(0, 6).map(b => ({ glyph: b.sym, name: `${b.name} · ${b.image}` }));
const act = ref(0);
const picked = ref(-1);
const countdown = ref(5);
const flipReady = ref(false);
const secret = ref(false);
const pickedChip = computed(() => chips[Math.max(0, picked.value)]);

let tickTimer = null;
let flipTimer = null;

function stopTimers() {
  clearInterval(tickTimer);
  clearTimeout(flipTimer);
  tickTimer = null;
  flipTimer = null;
}
function pick(i) {
  if (act.value !== 1 || picked.value !== -1) return;
  picked.value = i;
  stopTimers();
  flipTimer = setTimeout(() => { act.value = 2; }, 420);
}
function reset() {
  stopTimers();
  act.value = 0;
  picked.value = -1;
  countdown.value = 5;
  flipReady.value = false;
  secret.value = false;
}
watch(act, (a) => {
  stopTimers();
  if (a === 1 && picked.value === -1) {
    tickTimer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) pick(Math.floor(Math.random() * chips.length));
    }, 1000);
  }
  if (a === 2) {
    flipReady.value = false;
    flipTimer = setTimeout(() => { flipReady.value = true; }, 80);
  }
});
onUnmounted(stopTimers);
</script>
<style scoped>
.fc-urgent {
  font-family: var(--font-gu);
  font-size: 15px; font-weight: 700; letter-spacing: 3px;
  color: var(--accent); margin-bottom: 10px;
}
.fc-urgent.pulse { animation: fxPulseRing 1.1s ease-out infinite; }
.fc-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
.fc-chip {
  min-height: 90px; border-radius: 9px;
  border: 1px solid rgba(154, 123, 79, .5);
  background: linear-gradient(160deg, var(--paper), var(--paper-2));
  box-shadow: var(--shadow), inset 0 0 0 2px rgba(154, 123, 79, .1);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  color: var(--ink);
}
.fc-chip:disabled { cursor: default; }
.fc-chip.picked { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent), 0 6px 18px rgba(166,58,42,.2); transform: translateY(-3px); }
.fc-chip-glyph { font-size: 27px; color: var(--accent); line-height: 1.2; }
.fc-chip-name { font-family: var(--font-gu); font-size: 12px; font-weight: 700; }
.fc-flip { width: 140px; height: 156px; margin: 4px auto 0; }
.fc-front, .fc-back {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  border: 2px solid var(--gold);
  background: linear-gradient(160deg, var(--paper), var(--paper-2));
  box-shadow: var(--shadow), inset 0 0 0 4px rgba(154, 123, 79, .12);
}
.fc-front span, .fc-back span { font-size: 48px; color: var(--accent); line-height: 1.2; }
.fc-front small, .fc-back small { font-family: var(--font-gu); font-size: 13px; font-weight: 700; color: var(--ink-2); }
.fc-back { background: linear-gradient(160deg, var(--accent-soft), var(--paper-2)); border-color: var(--accent); }
html[data-color-theme="zhiming-dark"] .fc-chip,
html[data-color-theme="zhiming-dark"] .fc-front { background: linear-gradient(160deg, #2c1c17, #241612); }
@media (max-width: 420px) {
  .fc-chip { min-height: 80px; }
  .fc-flip { width: 124px; height: 140px; }
}
@media (prefers-reduced-motion: reduce) {
  .fc-urgent.pulse { animation: none !important; }
}
</style>
