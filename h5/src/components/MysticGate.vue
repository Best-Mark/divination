<template>
  <div v-if="visible" class="mystic-gate" :class="{ opening, fading }" @click="skip" role="button" aria-label="进入玄门">
    <!-- 门后罗盘光晕：开门时缓缓显形 -->
    <div class="gate-behind">
      <MysticAtlas class="gate-compass" variant="compass" :size="280" :spin="true" />
    </div>

    <!-- 朱漆双扇门 -->
    <div class="gate-frame">
      <div class="gate-seam"></div>
      <div class="gate-door gate-left">
        <div class="gate-nails"></div>
        <div class="gate-ring">
          <svg viewBox="0 0 60 60" width="52" height="52" aria-hidden="true">
            <circle cx="30" cy="24" r="14" fill="#9a7b4f" stroke="#e5c88e" stroke-width="1.5" />
            <circle cx="30" cy="24" r="8" fill="#6d512f" />
            <circle cx="30" cy="39" r="11" fill="none" stroke="#d4b27a" stroke-width="4" />
          </svg>
        </div>
      </div>
      <div class="gate-door gate-right">
        <div class="gate-nails"></div>
        <div class="gate-ring">
          <svg viewBox="0 0 60 60" width="52" height="52" aria-hidden="true">
            <circle cx="30" cy="24" r="14" fill="#9a7b4f" stroke="#e5c88e" stroke-width="1.5" />
            <circle cx="30" cy="24" r="8" fill="#6d512f" />
            <circle cx="30" cy="39" r="11" fill="none" stroke="#d4b27a" stroke-width="4" />
          </svg>
        </div>
      </div>
      <div class="gate-knock" aria-hidden="true"></div>
    </div>

    <!-- 门楣匾额 -->
    <div class="gate-plaque">
      <div class="plaque-inner">
        <span class="plaque-seal">易</span>
        <span class="plaque-title">奇门 · 问道</span>
        <span class="plaque-sub">心诚方为正</span>
      </div>
    </div>
    <div v-if="!opening" class="gate-hint">轻叩玄门 · 点按即入</div>
  </div>
</template>
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import MysticAtlas from './MysticAtlas.vue';
const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// 减少动效下仍展示门后玄门罗盘，不整段跳过
const visible = ref(true);
const opening = ref(false);
const fading = ref(false);
let timers = [];

function skip() { visible.value = false; }
onMounted(() => {
  if (reduced) {
    // 减少动效不做叩门涟漪与金光骤闪，门扇仍缓缓 3D 内推，保留「徐徐推门」入门仪式
    timers = [
      setTimeout(() => { opening.value = true; }, 260),
      setTimeout(() => { fading.value = true; }, 3400),
      setTimeout(() => { visible.value = false; }, 3800),
    ];
    return;
  }
  // 静立 420ms → 2.35s 徐徐内推开门 → 门后罗盘完整停留约 930ms → 淡出
  timers = [
    setTimeout(() => { opening.value = true; }, 420),
    setTimeout(() => { fading.value = true; }, 3700),
    setTimeout(() => { visible.value = false; }, 4100),
  ];
});
onUnmounted(() => timers.forEach(clearTimeout));
</script>
<style scoped>
.mystic-gate {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 200;
  overflow: hidden;
  background: #1b1511;
  cursor: pointer;
  transition: opacity .38s ease;
}
.mystic-gate.fading { opacity: 0; pointer-events: none; }

.gate-behind {
  --ma-line: #d4b27a;
  --ma-red: #c04734;
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 48%, rgba(229, 185, 120, .72) 0%, rgba(166, 58, 42, .32) 34%, #1b1511 72%);
}
.gate-compass { opacity: 1; filter: drop-shadow(0 0 18px rgba(229, 185, 120, .5)); }

.gate-frame {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  perspective: 1400px;
  perspective-origin: 50% 48%;
}
.gate-door {
  position: relative;
  width: 50%;
  height: 100%;
  background:
    repeating-linear-gradient(90deg, rgba(30, 12, 8, .16) 0px, rgba(30, 12, 8, .16) 2px, transparent 2px, transparent 76px),
    linear-gradient(180deg, #5c2119 0%, #8a2f23 42%, #632319 100%);
  border-top: 10px solid #3d150f;
  border-bottom: 10px solid #3d150f;
  box-shadow: inset 0 0 60px rgba(0, 0, 0, .45);
  transform-style: preserve-3d;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
/* 门扇内推时内缘渐暗，显出厚重朱漆门的进深 */
.gate-door::after {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(90deg, rgba(0, 0, 0, .6), transparent 55%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 1.6s ease .3s;
}
.gate-left { border-right: 2px solid #d4b27a; transform-origin: left center; }
.gate-right { border-left: 2px solid #d4b27a; transform-origin: right center; }
.gate-right::after { background: linear-gradient(270deg, rgba(0, 0, 0, .6), transparent 55%); }
.opening .gate-left { animation: gatePushLeft 2.35s cubic-bezier(.42, .04, .2, 1) both; }
.opening .gate-right { animation: gatePushRight 2.35s cubic-bezier(.42, .04, .2, 1) both; }
.opening .gate-door::after { opacity: .8; }
.gate-seam {
  position: absolute;
  top: 0; bottom: 0; left: 50%;
  width: 3px;
  transform: translateX(-50%);
  z-index: 3;
  background: linear-gradient(180deg, transparent, #e5b978 28%, #fff1d2 50%, #e5b978 72%, transparent);
  box-shadow: 0 0 18px 3px rgba(229, 185, 120, .55);
  opacity: .85;
  transition: width 2.1s ease .25s, opacity 1s ease 1.1s, box-shadow 2.1s ease .25s;
}
/* 门缝金光随双扇推开慢慢铺开，再随门尽而隐 */
.opening .gate-seam { width: 62%; opacity: 0; box-shadow: 0 0 90px 28px rgba(229, 185, 120, .45); }
.gate-knock {
  position: absolute;
  top: 48%; left: 50%;
  width: 60px; height: 60px;
  margin: -30px 0 0 -30px;
  border: 2px solid #e5b978;
  border-radius: 50%;
  z-index: 4;
  pointer-events: none;
  opacity: 0;
  animation: gateKnock .42s ease-out .06s both;
}
.opening .gate-knock { opacity: 0; animation: none; }

.gate-nails {
  position: absolute;
  top: 14%; left: 14%; right: 14%; bottom: 14%;
  border: 1px solid rgba(212, 178, 122, .35);
  background-image: radial-gradient(circle, #d4b27a 2.5px, rgba(90, 52, 26, .8) 3.5px, transparent 4px);
  background-size: 52px 64px;
  background-position: 16px 16px;
  opacity: .72;
  pointer-events: none;
}
.gate-ring {
  position: absolute;
  top: 48%;
  transform: translateY(-50%);
  width: 52px;
  height: 52px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, .45));
}
.gate-left .gate-ring { right: 14px; }
.gate-right .gate-ring { left: 14px; }

.gate-plaque {
  position: absolute;
  top: 14%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  transition: opacity .5s ease, transform .5s ease;
}
.opening .gate-plaque { opacity: 0; transform: translateX(-50%) translateY(-18px); }
.plaque-inner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border: 2px solid #d4b27a;
  border-radius: 4px;
  background: linear-gradient(180deg, #33241a, #211711);
  box-shadow: 0 6px 20px rgba(0, 0, 0, .5), inset 0 0 0 3px rgba(212, 178, 122, .16);
  white-space: nowrap;
}
.plaque-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 3px;
  background: var(--accent);
  color: #fff6e9;
  font-family: var(--font-gu);
  font-size: 17px;
  font-weight: 700;
}
.plaque-title { font-family: var(--font-gu); font-size: 20px; font-weight: 700; letter-spacing: 3px; color: #f2e3c8; }
.plaque-sub { font-family: var(--font-gu); font-size: 11px; letter-spacing: 2px; color: #d4b27a; }
.gate-hint {
  position: absolute;
  bottom: 9%;
  left: 0; right: 0;
  text-align: center;
  z-index: 2;
  font-family: var(--font-gu);
  font-size: 13px;
  letter-spacing: 4px;
  color: #d4b27a;
  opacity: .85;
}

@keyframes gateKnock {
  0% { transform: scale(.3); opacity: .9; }
  100% { transform: scale(2.8); opacity: 0; }
}
/* 徐徐推门：起手轻按门扇，再绕外侧门轴向内缓缓推开 */
@keyframes gatePushLeft {
  0% { transform: rotateY(0deg); opacity: 1; }
  8% { transform: rotateY(3deg); opacity: 1; }
  70% { transform: rotateY(62deg); opacity: 1; }
  100% { transform: rotateY(84deg); opacity: .2; }
}
@keyframes gatePushRight {
  0% { transform: rotateY(0deg); opacity: 1; }
  8% { transform: rotateY(-3deg); opacity: 1; }
  70% { transform: rotateY(-62deg); opacity: 1; }
  100% { transform: rotateY(-84deg); opacity: .2; }
}
@media (max-width: 420px) {
  .plaque-inner { padding: 8px 12px; gap: 7px; }
  .plaque-title { font-size: 16px; letter-spacing: 2px; }
  .plaque-sub { font-size: 10px; }
  .gate-ring { width: 40px; height: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .gate-knock { animation: none !important; }
  /* 减少动效下仍徐徐推门，只放缓节奏、收敛门缝金光 */
  .opening .gate-left { animation: gatePushLeft 3.1s cubic-bezier(.42, .04, .2, 1) both !important; }
  .opening .gate-right { animation: gatePushRight 3.1s cubic-bezier(.42, .04, .2, 1) both !important; }
  .gate-door::after { transition: opacity 2.6s ease .2s; }
  .gate-seam { transition: width 2.8s ease, opacity 2.4s ease, box-shadow 2.8s ease; }
  .opening .gate-seam { width: 12%; opacity: 0; box-shadow: 0 0 24px 6px rgba(229, 185, 120, .25); }
  .gate-plaque { transition: opacity .8s ease; }
  .mystic-gate { transition: opacity .38s ease; }
}
</style>
