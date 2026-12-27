<template>
  <!-- 读心过程：三层玄门阵盘错转、卦象逐次点亮、朱砂指针疾转定念，走完自动揭晓 -->
  <div class="mr-wrap" aria-hidden="true">
    <div class="mr-orbit">
      <div class="mr-ring mr-ring-outer">
        <span v-for="(d, i) in DIZHI" :key="'d' + i" class="mr-glyph mr-dizhi"
          :style="{ transform: `rotate(${i * 30}deg) translateY(-116px) rotate(${-i * 30}deg)` }">{{ d.glyph }}</span>
      </div>
      <div class="mr-ring mr-ring-mid">
        <span v-for="(b, i) in BAGUA" :key="'b' + i" class="mr-glyph mr-bagua"
          :style="{ transform: `rotate(${i * 45}deg) translateY(-86px) rotate(${-i * 45}deg)`, animationDelay: `${(i * 0.28).toFixed(2)}s` }">{{ b.sym }}</span>
      </div>
      <div class="mr-ring mr-ring-inner">
        <span v-for="(y, i) in YAO_LIST" :key="'y' + i" class="mr-glyph mr-yao"
          :style="{ transform: `rotate(${i * (360 / YAO_LIST.length)}deg) translateY(-54px) rotate(${-i * (360 / YAO_LIST.length)}deg)` }">{{ y.sym }}</span>
      </div>
      <span v-for="i in 3" :key="'p' + i" class="mr-pulse" :style="{ animationDelay: `${((i - 1) * 0.55).toFixed(2)}s` }"></span>
      <div class="mr-needle" :style="{ transform: `rotate(${spun ? 1080 + aim : -1080}deg)` }"><i></i></div>
      <div class="mr-core">{{ TAIJI }}</div>
    </div>
    <div class="mr-stage-word" :key="phase">{{ steps[phase] || steps[steps.length - 1] }}</div>
    <div class="mr-bar"><i></i></div>
  </div>
</template>
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { TAIJI, BAGUA, DIZHI, QI_YAO } from '../../config/symbols.js';

defineProps({
  phase: { type: Number, default: 0 },
  aim: { type: Number, default: 0 },
  steps: { type: Array, default: () => ['凝神', '观照', '寻念', '锁心'] },
});

const YAO_LIST = Object.values(QI_YAO);
const spun = ref(false);
let spinTimer = null;

onMounted(() => {
  spinTimer = setTimeout(() => { spun.value = true; }, 40);
});
onUnmounted(() => clearTimeout(spinTimer));
</script>
