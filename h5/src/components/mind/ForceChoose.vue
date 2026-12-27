<template>
  <DramaRitual
    :acts="acts"
    :act="act"
    seal="强迫"
    :space="act === 0"
    :show-next="act === 0"
    next-label="入局 →"
    @next="act += 1"
    @done="act = acts.length - 1"
  >
    <template #stage="{ index }">
      <!-- 第二幕：无倒计时，慢慢挑一枚，选中后由自己确认 -->
      <template v-if="index === 1">
        <div class="fc-row">
          <button v-for="(c, i) in chips" :key="i" class="fc-chip fx-tap"
            :class="{ picked: picked === i }"
            :disabled="act !== 1"
            @click="pick(i)">
            <span class="fc-chip-glyph">{{ c.glyph }}</span>
            <span class="fc-chip-name">{{ c.name }}</span>
          </button>
        </div>
        <p class="dr-notice">{{ picked === -1 ? '六枚正面各异，不必着急，挑你心里那一枚' : '已选中 · 确认后入阵照见' }}</p>
      </template>

      <!-- 终幕：所选筹码翻面，露出归心印 -->
      <template v-else-if="index === 3">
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
        <div class="dr-reveal-box fx-pop">
          <div style="font-size:30px;line-height:1.4;color:var(--accent)">{{ TAIJI }}</div>
          <b>六枚筹码，背面皆同一印</b>
        </div>
        <p class="dr-notice">「落子皆无悔」——只是这一子，早已为你定好</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 1">
        <div class="row" style="margin-top:12px">
          <button class="btn primary fx-tap" style="flex:1" :disabled="picked === -1" @click="confirm">
            {{ picked === -1 ? '请先选一枚' : '确认这一枚 · 入阵 →' }}
          </button>
        </div>
      </template>
      <template v-else-if="index === 3">
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="reset">再来一局</button>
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
  { title: '入场 · 六筹', line: '六枚玄门筹码，任你挑一枚……', sub: '慢慢看，凭心意选', curtain: '列筹' },
  { title: '一念 · 择定', line: '六枚各异，选你心里那一枚', sub: '点中后确认，再入阵照见', curtain: '择定' },
  { title: '读心 · 照念', line: '心念落定，阵盘自转……', sub: '不必动手，静待天机自显', curtain: '照念', reading: true },
  { title: '揭晓 · 同归', line: '六枚同背，一念归心', sub: '此局只留一刻戏趣，不为预测', curtain: '同归' },
];
const chips = BAGUA.slice(0, 6).map(b => ({ glyph: b.sym, name: `${b.name} · ${b.image}` }));
const act = ref(0);
const picked = ref(-1);
const flipReady = ref(false);
const pickedChip = computed(() => chips[Math.max(0, picked.value)]);

let flipTimer = null;

function pick(i) {
  if (act.value !== 1) return;
  picked.value = i;
}
function confirm() {
  if (act.value !== 1 || picked.value === -1) return;
  act.value = 2;
}
function reset() {
  clearTimeout(flipTimer);
  act.value = 0;
  picked.value = -1;
  flipReady.value = false;
}
watch(act, (a) => {
  clearTimeout(flipTimer);
  if (a === 3) {
    flipReady.value = false;
    flipTimer = setTimeout(() => { flipReady.value = true; }, 120);
  }
});
onUnmounted(() => clearTimeout(flipTimer));
</script>
<style scoped>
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
</style>
