<template>
  <!-- 读心过程：三层玄门阵盘错转、扫描光束与符文轮亮、朱砂指针十秒扫定，走完自动揭晓 -->
  <div class="mr-wrap" aria-hidden="true">
    <div class="mr-orbit">
      <div class="mr-ticks"></div>
      <div class="mr-beam"></div>
      <div class="mr-ring mr-ring-outer">
        <span v-for="(d, i) in DIZHI" :key="'d' + i" class="mr-glyph mr-dizhi"
          :style="{ transform: `rotate(${i * 30}deg) translateY(-116px) rotate(${-i * 30}deg)` }">{{ d.glyph }}</span>
      </div>
      <div class="mr-ring mr-ring-mid">
        <span v-for="(b, i) in BAGUA" :key="'b' + i" class="mr-glyph mr-bagua"
          :style="{ transform: `rotate(${i * 45}deg) translateY(-86px) rotate(${-i * 45}deg)`, animationDelay: `${(i * 0.3).toFixed(2)}s` }">{{ b.sym }}</span>
      </div>
      <div class="mr-ring mr-ring-inner">
        <span v-for="(y, i) in YAO_LIST" :key="'y' + i" class="mr-glyph mr-yao"
          :style="{ transform: `rotate(${i * (360 / YAO_LIST.length)}deg) translateY(-54px) rotate(${-i * (360 / YAO_LIST.length)}deg)` }">{{ y.sym }}</span>
      </div>
      <span v-for="i in 3" :key="'p' + i" class="mr-pulse" :style="{ animationDelay: `${((i - 1) * 0.8).toFixed(2)}s` }"></span>
      <div class="mr-needle" :style="{ '--aim': `${aim}deg` }"><i></i></div>
      <div class="mr-core">{{ TAIJI }}</div>
    </div>
    <div class="mr-stage-word" :key="phase">{{ steps[phase] || steps[steps.length - 1] }}</div>
    <div class="mr-dots">
      <span v-for="(s, i) in steps" :key="s" :class="{ on: i <= phase }"></span>
    </div>
    <div class="mr-bar"><i></i></div>
  </div>
</template>
<script setup>
import { TAIJI, BAGUA, DIZHI, QI_YAO } from '../../config/symbols.js';

defineProps({
  phase: { type: Number, default: 0 },
  aim: { type: Number, default: 0 },
  steps: { type: Array, default: () => ['凝神', '观照', '寻念', '锁心'] },
});

const YAO_LIST = Object.values(QI_YAO);
</script>
