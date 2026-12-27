<template>
  <template v-if="essay?.sections?.length">
    <p class="essay-lead">{{ essay.lead }}</p>
    <div v-for="(s, i) in essay.sections" :key="i" class="essay-sec">
      <div class="essay-h">{{ s.h }}</div>
      <p class="essay-p">{{ s.p }}</p>
    </div>
  </template>
  <p v-else style="margin:10px 0">{{ fallback }}</p>
</template>
<script setup>
defineProps({ essay: Object, fallback: String });
</script>
<style scoped>
/* 千字长文解读正文 */
.essay-lead { font-size: 13px; line-height: 1.8; color: var(--ink-2); margin: 8px 0 14px; padding: 8px 12px; background: var(--paper); border-left: 3px solid var(--accent); border-radius: 0 6px 6px 0; }
.essay-sec { margin: 0 0 12px; }
.essay-h { font-size: 14px; font-weight: 700; color: var(--ink); margin: 14px 0 6px; padding-left: 8px; border-left: 2px solid var(--gold); }
.essay-p { font-size: 13px; line-height: 1.9; color: var(--ink); margin: 0; text-align: justify; }
</style>
