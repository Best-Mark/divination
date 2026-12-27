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
      <!-- 第二幕：无倒计时，慢慢挑一张，选中后由自己确认 -->
      <template v-if="index === 1">
        <div class="fc-row">
          <button v-for="(c, i) in cards" :key="i" class="fc-card fx-tap"
            :class="{ picked: picked === i }"
            :disabled="act !== 1"
            @click="pick(i)">
            <PokerCardFace :rank="c.rank" :suit="c.suit" :red="c.red" />
          </button>
        </div>
        <p class="dr-notice">{{ picked === -1 ? '六张牌正面各异，挑你心里那一张' : '已选中 · 确认后入阵照见' }}</p>
      </template>

      <!-- 终幕：所选牌翻面，露出同一张归心牌 -->
      <template v-else-if="index === 3">
        <div class="fc-flip fx-card" :class="{ flipped: flipReady }">
          <div class="fx-card-inner">
            <div class="fx-face fc-front">
              <PokerCardFace :rank="pickedCard.rank" :suit="pickedCard.suit" :red="pickedCard.red" />
            </div>
            <div class="fx-face back fc-back">
              <PokerCardFace :rank="seal.rank" :suit="seal.suit" :red="seal.red" />
              <small class="fc-seal-label">{{ seal.label }}</small>
            </div>
          </div>
        </div>
        <div class="dr-reveal-box fx-pop">
          <div class="fc-seal-mark" :class="{ red: seal.red }">{{ seal.suit }}</div>
          <b>{{ seal.label }} · {{ seal.rank }}{{ seal.suit }}</b>
        </div>
        <p class="dr-notice">「落子皆无悔」——只是这一张，早已为你定好</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 2">
        <div class="fc-fan" aria-hidden="true">
          <span v-for="i in 6" :key="i" class="fc-fan-card" :style="{ animationDelay: `${((i - 1) * 0.16).toFixed(2)}s` }"></span>
        </div>
      </template>
      <template v-if="index === 1">
        <div class="fc-actions">
          <button class="btn primary fx-tap" style="flex:1" :disabled="picked === -1" @click="confirm">
            {{ picked === -1 ? '请先选一张' : '确认这一张 · 入阵 →' }}
          </button>
        </div>
      </template>
      <template v-else-if="index === 3">
        <div class="fc-actions">
          <button class="btn fx-tap" style="flex:1" @click="reset">再来一局</button>
        </div>
      </template>
    </template>
  </DramaRitual>
</template>
<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import DramaRitual from '../DramaRitual.vue';
import PokerCardFace from './PokerCardFace.vue';
import { FORCE_CARDS, FORCE_SEALS } from '../../config/symbols.js';

const acts = [
  { title: '入场 · 六牌', line: '六张纸牌，任你挑一张……', sub: '慢慢看，凭心意选', curtain: '列牌' },
  { title: '一念 · 择定', line: '六张各异，选你心里那一张', sub: '点中后确认，再入阵照见', curtain: '择定' },
  { title: '读心 · 照念', line: '心念落定，阵盘自转……', curtain: '照念', reading: true },
  { title: '揭晓 · 同归', line: '六张同背，一念归心', sub: '此局只留一刻戏趣，不为预测', curtain: '同归' },
];
const cards = ref([]);
const seal = ref(FORCE_SEALS[0]);
const act = ref(0);
const picked = ref(-1);
const flipReady = ref(false);
const pickedCard = computed(() => cards.value[Math.max(0, picked.value)]);

let flipTimer = null;

// 开阵即定当局归心牌与牌序，六张牌背同一张；换局重抽，不固定某一张
function newRound() {
  const pool = FORCE_SEALS.filter(s => s !== seal.value);
  seal.value = pool[Math.floor(Math.random() * pool.length)] || FORCE_SEALS[0];
  const deck = FORCE_CARDS.slice();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  cards.value = deck;
}
newRound();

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
  newRound();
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
.fc-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; max-width: 340px; margin: 0 auto; }
.fc-actions { display: flex; gap: 9px; max-width: 340px; margin: 12px auto 0; }
.fc-card {
  display: block; width: 100%; padding: 0;
  border: 0; border-radius: 8px; background: transparent; box-shadow: none;
}
.fc-card:disabled { cursor: default; }
.fc-card.picked { box-shadow: 0 0 0 2px var(--accent), 0 6px 18px rgba(166,58,42,.2); transform: translateY(-3px); }
.fc-card.picked :deep(.pc-card) { border-color: var(--accent); }
.fc-flip { width: 140px; height: auto; margin: 4px auto 0; }
.fc-flip .fx-card-inner { height: 168px; }
.fc-front, .fc-back {
  position: relative; overflow: hidden;
  border: 2px solid var(--gold); border-radius: 8px;
  box-shadow: var(--shadow);
}
.fc-front .pc-card, .fc-back .pc-card { height: 100%; }
.fc-back { border-color: var(--accent); }
.fc-seal-label {
  position: absolute; bottom: 6px; left: 50%; z-index: 3;
  transform: translateX(-50%);
  padding: 1px 7px; border-radius: 3px;
  background: rgba(255, 253, 248, .88);
  font-family: var(--font-gu); font-size: 11px; font-weight: 700;
  color: var(--ink-2); letter-spacing: 2px; white-space: nowrap;
}
.fc-seal-mark { font-size: 30px; line-height: 1.4; color: var(--ink-2); animation: fxSealIn .7s ease both; }
.fc-seal-mark.red { color: var(--accent); }
@keyframes fxSealIn { from { opacity: 0; transform: scale(.4) rotate(-28deg); } to { opacity: 1; transform: scale(1) rotate(0); } }
.fc-fan { display: flex; justify-content: center; gap: 7px; margin-top: 14px; }
.fc-fan-card {
  width: 28px; height: 38px; border-radius: 3px;
  border: 1px solid rgba(217, 184, 110, .7);
  background: repeating-linear-gradient(45deg, rgba(166, 58, 42, .32) 0 3px, rgba(166, 58, 42, .14) 3px 6px), var(--paper-2);
  box-shadow: 0 2px 6px rgba(80, 40, 20, .12);
  animation: fxFanWake 1.4s ease-in-out infinite alternate;
}
@keyframes fxFanWake {
  from { transform: translateY(0) rotate(-6deg); opacity: .78; }
  to { transform: translateY(-6px) rotate(6deg); opacity: 1; }
}
@media (max-width: 420px) {
  .fc-flip { width: 124px; }
  .fc-flip .fx-card-inner { height: 148px; }
}
</style>
