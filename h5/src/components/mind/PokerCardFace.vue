<template>
  <!-- 复古版画扑克：J/Q/K 为人物画牌，A 为纹章，数字牌为花色点阵；两局共用同一套画风 -->
  <div class="pc-card" :class="{ red }">
    <span v-if="no" class="pc-no">第 {{ no }} 张</span>
    <span class="pc-idx pc-idx-tl">{{ rank }}<em>{{ suit }}</em></span>
    <span class="pc-idx pc-idx-br">{{ rank }}<em>{{ suit }}</em></span>
    <svg class="pc-art" viewBox="0 0 100 130" aria-hidden="true">
      <rect x="4" y="4" width="92" height="122" rx="5" fill="none" stroke="#c9a25e" stroke-width=".9" />
      <rect x="7" y="7" width="86" height="116" rx="3" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width=".6" />
      <path d="M10 19 Q10 10 19 10 M81 10 Q90 10 90 19 M10 111 Q10 120 19 120 M81 120 Q90 120 90 111"
        fill="none" stroke="#c9a25e" stroke-width=".9" />

      <!-- 人物画牌：K 国王 / Q 皇后 / J 侍从，共用同一版画框与色系 -->
      <g v-if="isFace">
        <rect x="16" y="22" width="68" height="86" rx="2" fill="currentColor" fill-opacity=".055" stroke="#c9a25e" stroke-width=".8" />
        <path d="M20 27 H32 M68 27 H80 M20 103 H32 M68 103 H80" stroke="#c9a25e" stroke-width=".8" />

        <template v-if="rank === 'K'">
          <path d="M34 45 L36 33 L43 39 L50 28 L57 39 L64 33 L66 45 Z" fill="#c9a25e" stroke="currentColor" stroke-width="1" />
          <circle cx="50" cy="38" r="2" fill="currentColor" />
          <path d="M25 104 Q28 84 40 80 L60 80 Q72 84 75 104 Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.1" />
          <ellipse cx="50" cy="56" rx="11.5" ry="13" fill="#faf6ec" stroke="currentColor" stroke-width="1.1" />
          <path d="M39 61 Q42 77 50 79 Q58 77 61 61 Q55 67 50 67 Q45 67 39 61 Z" fill="currentColor" fill-opacity=".78" />
          <circle cx="46" cy="54" r="1.1" fill="currentColor" />
          <circle cx="54" cy="54" r="1.1" fill="currentColor" />
          <path d="M40 80 L50 90 L60 80" fill="none" stroke="#c9a25e" stroke-width="1.4" />
          <line x1="27" y1="45" x2="27" y2="97" stroke="#c9a25e" stroke-width="1.4" />
          <circle cx="27" cy="42" r="2.6" fill="currentColor" />
        </template>

        <template v-else-if="rank === 'Q'">
          <path d="M36 45 L40 34 L46 40 L50 30 L54 40 L60 34 L64 45 Z" fill="#c9a25e" stroke="currentColor" stroke-width="1" />
          <circle cx="50" cy="39" r="1.8" fill="currentColor" />
          <path d="M36 52 Q32 72 37 84 L63 84 Q68 72 64 52 Z" fill="currentColor" fill-opacity=".2" />
          <path d="M24 104 Q30 84 41 80 L59 80 Q70 84 76 104 Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.1" />
          <ellipse cx="50" cy="56" rx="10.5" ry="12.5" fill="#faf6ec" stroke="currentColor" stroke-width="1.1" />
          <circle cx="46" cy="54" r="1.1" fill="currentColor" />
          <circle cx="54" cy="54" r="1.1" fill="currentColor" />
          <path d="M47 62 Q50 64 53 62" fill="none" stroke="currentColor" stroke-width="1" />
          <path d="M40 80 Q50 88 60 80" fill="none" stroke="#c9a25e" stroke-width="1.4" />
          <circle cx="50" cy="87" r="1.8" fill="#c9a25e" />
          <path d="M72 48 Q80 55 72 64" fill="none" stroke="#c9a25e" stroke-width="1.2" />
        </template>

        <template v-else>
          <path d="M36 45 Q45 34 61 39 L64 46 Z" fill="currentColor" fill-opacity=".45" stroke="currentColor" stroke-width=".9" />
          <path d="M57 38 Q68 23 75 30 Q67 35 61 41" fill="none" stroke="#c9a25e" stroke-width="1.4" />
          <path d="M26 104 Q30 84 42 80 L58 80 Q70 84 74 104 Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.1" />
          <ellipse cx="50" cy="57" rx="10.5" ry="12" fill="#faf6ec" stroke="currentColor" stroke-width="1.1" />
          <circle cx="46" cy="55" r="1.1" fill="currentColor" />
          <circle cx="54" cy="55" r="1.1" fill="currentColor" />
          <path d="M40 80 L50 88 L60 80" fill="none" stroke="#c9a25e" stroke-width="1.4" />
          <line x1="70" y1="46" x2="62" y2="96" stroke="#c9a25e" stroke-width="1.4" />
          <path d="M66 56 H74" stroke="#c9a25e" stroke-width="1.4" />
        </template>

        <text x="50" y="100" text-anchor="middle" font-size="10" fill="currentColor">{{ suit }}</text>
      </g>

      <!-- A：主牌纹章 -->
      <g v-else-if="isAce">
        <circle cx="50" cy="65" r="30" fill="currentColor" fill-opacity=".06" stroke="#c9a25e" stroke-width=".9" />
        <path d="M50 25 V36 M50 94 V105 M10 65 H21 M79 65 H90 M22 37 L30 45 M70 85 L78 93 M78 37 L70 45 M30 85 L22 93"
          stroke="#c9a25e" stroke-width="1.1" />
        <text x="50" y="76" text-anchor="middle" font-size="34" fill="currentColor">{{ suit }}</text>
      </g>

      <!-- 数字牌：传统花色点阵 -->
      <g v-else>
        <text v-for="(p, i) in pips" :key="i" :x="p[0]" :y="p[1]" text-anchor="middle"
          font-size="12" fill="currentColor">{{ suit }}</text>
      </g>
    </svg>
  </div>
</template>
<script setup>
import { computed } from 'vue';

const props = defineProps({
  rank: { type: String, required: true },
  suit: { type: String, required: true },
  red: { type: Boolean, default: false },
  no: { type: String, default: '' },
});

const isFace = computed(() => ['J', 'Q', 'K'].includes(props.rank));
const isAce = computed(() => props.rank === 'A');
const PIP_LAYOUT = {
  '2': [[50, 38], [50, 94]],
  '3': [[50, 36], [50, 66], [50, 96]],
  '4': [[33, 38], [67, 38], [33, 96], [67, 96]],
  '5': [[33, 38], [67, 38], [50, 67], [33, 96], [67, 96]],
  '6': [[33, 36], [67, 36], [33, 67], [67, 67], [33, 98], [67, 98]],
  '7': [[33, 34], [67, 34], [50, 51], [33, 68], [67, 68], [33, 100], [67, 100]],
  '8': [[33, 34], [67, 34], [50, 51], [33, 68], [67, 68], [50, 85], [33, 100], [67, 100]],
  '9': [[33, 32], [67, 32], [33, 56], [67, 56], [50, 68], [33, 82], [67, 82], [33, 104], [67, 104]],
  '10': [[33, 30], [67, 30], [50, 44], [33, 56], [67, 56], [33, 80], [67, 80], [50, 92], [33, 104], [67, 104]],
};
const pips = computed(() => PIP_LAYOUT[props.rank] || [[50, 67]]);
</script>
<style scoped>
.pc-card {
  position: relative;
  width: 100%; height: 142px;
  border-radius: 8px;
  border: 1px solid rgba(154, 123, 79, .55);
  background: linear-gradient(160deg, #fffdf8, var(--paper-2));
  box-shadow: var(--shadow), inset 0 0 0 2px rgba(255, 255, 255, .8);
  color: #26221f;
  overflow: hidden;
}
.pc-card.red { color: var(--accent); }
.pc-no { position: absolute; top: 5px; left: 7px; z-index: 2; font-size: 10px; color: var(--gold); letter-spacing: .5px; }
.pc-idx {
  position: absolute; z-index: 2;
  font-family: var(--font-gu); font-size: 11px; font-weight: 700; line-height: 1;
  display: flex; flex-direction: column; align-items: center;
}
.pc-idx em { font-style: normal; font-size: 10px; margin-top: 1px; }
.pc-idx-tl { top: 6px; right: 7px; }
.pc-idx-br { bottom: 6px; left: 7px; transform: rotate(180deg); }
.pc-art { display: block; width: 100%; height: 100%; }
html[data-color-theme="zhiming-dark"] .pc-card { background: linear-gradient(160deg, #2c1c17, #241612); color: #e8dcc4; }
html[data-color-theme="zhiming-dark"] .pc-card.red { color: #e0735f; }
@media (max-width: 420px) {
  .pc-card { height: 122px; }
}
</style>
