<template>
  <div v-if="seal" class="module-seal">
    <span class="module-seal-stamp">{{ seal.key }}</span>
    <span class="module-seal-line">{{ seal.line }}</span>
  </div>
</template>
<script setup>
import { computed } from 'vue';
import { sealOf } from '../config/creed.js';
const props = defineProps({ module: { type: String, required: true } });
const seal = computed(() => sealOf(props.module));
</script>
<style scoped>
.module-seal {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0 4px;
  padding: 12px 14px;
  border-top: 1px solid rgba(154, 123, 79, .45);
  border-bottom: 1px solid rgba(154, 123, 79, .45);
  background: linear-gradient(90deg, rgba(154, 123, 79, .08), transparent 75%);
}
.module-seal-stamp {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 4px;
  background: var(--accent);
  color: #fff6e9;
  font-family: var(--font-gu);
  font-size: 14px;
  font-weight: 700;
  box-shadow: inset 0 0 0 1.5px rgba(255, 246, 233, .45);
  transform: rotate(-3deg);
}
.module-seal-line { font-family: var(--font-gu); font-size: 14px; letter-spacing: 1px; color: var(--ink); }
</style>
