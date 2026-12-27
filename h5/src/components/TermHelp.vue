<template>
  <span class="term-wrap">
    <button type="button" class="term-q" :title="info?.title || '术语说明'" @click.stop="open = true">?</button>
    <div v-if="open" class="sheet-mask" @click.self="open = false">
      <div class="sheet">
        <div class="sheet-hd"><span>{{ info?.title || '术语小抄' }}</span><button class="btn sm ghost" @click="open = false">关闭</button></div>
        <p class="term-text">{{ info?.text || '暂无该词条说明' }}</p>
        <div class="muted term-foot">传统学说名词的文化科普，仅供阅读参考</div>
      </div>
    </div>
  </span>
</template>
<script setup>
import { ref, computed } from 'vue';
import { termOf } from '../utils/terms.js';
const props = defineProps({ term: { type: String, required: true } });
const open = ref(false);
const info = computed(() => termOf(props.term));
</script>
<style scoped>
.term-wrap { display: inline-flex; vertical-align: middle; }
.term-q { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; min-height: 18px; padding: 0; margin-left: 4px; border-radius: 50%; border: 1px solid var(--gold); background: transparent; color: var(--gold); font-size: 11px; font-weight: 700; line-height: 1; cursor: pointer; }
.term-q::after { content: ''; position: absolute; left: -11px; right: -11px; top: -11px; bottom: -11px; }
.term-q:hover { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.term-text { margin: 0; font-size: 14px; line-height: 1.85; }
.term-foot { margin-top: 12px; font-size: 11px; }
</style>
