<template>
  <div class="card annotation-panel">
    <div class="section-title" style="margin:0 0 4px">用大白话读这一卦</div>
    <div class="muted" style="font-size:12px;margin-bottom:10px">站在起卦者的角度，逐爻说清「现在是什么情况、更适合怎么做」</div>
    <div v-if="loading" class="loading">注解整理中…</div>
    <template v-else-if="data">
      <div v-for="y in data.yaos" :key="y.pos" class="annotation-yao">
        <b>{{ y.name }}爻</b>
        <div class="reader-text">{{ y.reader || y.baihua }}</div>
      </div>
      <details class="annotation-classic">
        <summary>古籍原文对照（卦辞 · 彖传 · 象传 · 逐爻原文）</summary>
        <div v-for="c in data.classic" :key="c.title" class="annotation-row">
          <b>{{ c.title }}</b>
          <p style="margin:4px 0">{{ c.text }}</p>
          <div class="muted" style="font-size:12px">{{ c.note }}</div>
        </div>
        <div class="section-title" style="margin:14px 0 8px">逐爻原文与旧注</div>
        <div v-for="y in data.yaos" :key="'c' + y.pos" class="annotation-yao">
          <b>{{ y.name }}爻</b>
          <div style="font-size:13px;margin-top:2px">原文：{{ y.text }}</div>
          <div class="muted" style="font-size:12px;margin-top:2px">白话：{{ y.baihua }}</div>
          <div class="muted" style="font-size:12px;margin-top:2px">要点：{{ y.point }}</div>
        </div>
      </details>
      <div class="muted" style="font-size:12px;margin-top:10px">{{ data.note }}</div>
    </template>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import { apiPost } from '../utils/api.js';
const props = defineProps({ order: { type: Number, required: true } });
const data = ref(null), loading = ref(true);
onMounted(async () => {
  try { data.value = await apiPost('/api/meta/annotation', { order: props.order, save: false }); }
  catch {}
  finally { loading.value = false; }
});
</script>
<style scoped>
.annotation-yao { padding:9px 0; border-bottom:1px dashed var(--line); font-size:13px; line-height:1.6; }
.annotation-yao:last-child { border-bottom:0; }
.reader-text { margin-top:3px; font-size:14px; line-height:1.75; color:var(--text); }
.annotation-classic { margin-top:12px; border-top:1px solid var(--line); padding-top:8px; }
.annotation-classic summary { cursor:pointer; font-size:13px; color:var(--t-accent, #a62b2b); padding:4px 0; }
.annotation-row { padding:8px 0; border-bottom:1px dashed var(--line); }
.annotation-row:last-child { border-bottom:0; }
</style>
