<template>
  <div class="page page-mind">
    <div class="page-title">心有灵犀 · 三局问心</div>
    <div class="tip" style="margin-top:0">
      一念强迫、数理归心、冷读问心，三局皆留一刻会心之趣；只作趣味心理互动，不为读心与预测。
    </div>

    <div class="row" style="margin-bottom:14px">
      <button v-for="t in tabs" :key="t.k" class="chip" :class="{ active: tab === t.k }" @click="tab = t.k">{{ t.ico }} {{ t.name }}</button>
    </div>

    <ForceChoose v-if="tab === 'force'" />
    <MathLock v-else-if="tab === 'math'" />
    <ColdRead v-else />
  </div>
</template>
<script setup>
import { ref } from 'vue';
import ForceChoose from '../components/mind/ForceChoose.vue';
import MathLock from '../components/mind/MathLock.vue';
import ColdRead from '../components/mind/ColdRead.vue';

const tabs = [
  { k: 'force', name: '一念强迫', ico: '🎯' },
  { k: 'math', name: '数理归心', ico: '🧮' },
  { k: 'cold', name: '冷读问心', ico: '🔮' },
];
const tab = ref('force');
</script>
