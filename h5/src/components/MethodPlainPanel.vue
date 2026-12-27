<template>
  <div class="mp-panel">
    <template v-if="catalogMode">
      <div class="mp-catalog-hd">
        <input v-if="showSearch" v-model="q" class="input" placeholder="搜方法、术语或规律源，如 三方四正 / 真太阳时" />
        <div class="row mp-groups">
          <button class="chip" :class="{ active: group === '' }" @click="group = ''">全部 {{ catTotal }}</button>
          <button v-for="g in groups" :key="g.key" class="chip" :class="{ active: group === g.key }" @click="group = g.key">{{ g.name }}</button>
        </div>
      </div>
      <div v-for="g in groups" :key="'g'+g.key" v-show="!group || group === g.key">
        <div v-if="visibleOf(g.key).length" class="section-title mp-group-title">
          {{ g.name }} <span class="muted" style="font-size:12px;font-weight:400">· {{ g.subtitle }}</span>
        </div>
        <div v-for="m in visibleOf(g.key)" :key="m.key" class="mp-item">
          <div class="mp-term"><b>{{ m.term }}</b><span class="zm-seal">{{ m.groupName }}</span></div>
          <div class="mp-source">规律源：{{ m.source }}</div>
          <div class="mp-rule"><em>怎么算</em>{{ m.rule }}</div>
          <div class="mp-plain"><em>白话释</em>{{ m.plain }}</div>
          <div v-if="m.schoolNote" class="mp-note">{{ m.schoolNote }}</div>
        </div>
      </div>
      <div v-if="!catTotal" class="muted">方法目录载入中…</div>
    </template>

    <template v-else-if="data">
      <div v-if="data.stamps && data.stamps.length" class="mp-stamps">
        <div class="mp-stamp-hd"><span>确定性事实印章</span><span class="zm-seal">已核</span></div>
        <div class="mp-stamp-grid">
          <div v-for="(s, i) in data.stamps" :key="i" class="mp-stamp">
            <span>{{ s.label }}</span><b>{{ s.value }}</b>
          </div>
        </div>
      </div>
      <div class="muted mp-basis">{{ data.basis }}</div>
      <div v-for="m in data.readings" :key="m.key" class="mp-item">
        <div class="mp-term"><b>{{ m.term }}</b><span class="muted mp-tag">{{ m.groupName }}</span></div>
        <div class="mp-source">规律源：{{ m.source }}</div>
        <div class="mp-rule"><em>怎么算</em>{{ m.rule }}</div>
        <div class="mp-plain"><em>白话释</em>{{ m.plain }}</div>
        <div v-if="m.schoolNote" class="mp-note">{{ m.schoolNote }}</div>
      </div>
      <div v-if="data.closing" class="mp-closing">
        <span class="zm-seal">心法</span>{{ data.closing }}
      </div>
    </template>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue';
import { apiGet } from '../utils/api.js';

const props = defineProps({
  data: { type: Object, default: null },
  catalogMode: { type: Boolean, default: false },
  showSearch: { type: Boolean, default: true },
});
const group = ref('');
const q = ref('');
const groups = ref([]);
const items = ref([]);
const catTotal = computed(() => items.value.length);
function visibleOf(gk) {
  const needle = q.value.trim().toLowerCase();
  return items.value.filter(m => m.group === gk && (!needle ||
    [m.term, m.source, m.rule, m.plain, m.groupName].some(v => String(v || '').toLowerCase().includes(needle))));
}
onMounted(async () => {
  if (!props.catalogMode) return;
  try {
    const r = await apiGet('/api/meta/method-plain');
    groups.value = r?.groups || [];
    items.value = r?.items || [];
  } catch {}
});
</script>
<style scoped>
.mp-panel { font-size: 13px; }
.mp-catalog-hd { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }
.mp-groups { flex-wrap: wrap; gap: 6px; }
.mp-group-title { margin: 14px 0 8px; }
.mp-stamps { padding: 10px 12px; border: 1px solid rgba(207,165,91,.45); border-radius: 8px; background: rgba(207,165,91,.07); }
.mp-stamp-hd { display: flex; align-items: center; justify-content: space-between; font-weight: 700; color: var(--zm-bronze); margin-bottom: 8px; }
.mp-stamp-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.mp-stamp { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper-2); }
.mp-stamp span { font-size: 11px; color: var(--ink-2); }
.mp-stamp b { font-size: 13px; color: var(--ink); font-family: var(--font-gu); }
.mp-basis { font-size: 12px; margin: 10px 0; line-height: 1.7; }
.mp-item { padding: 10px 0; border-top: 1px dashed var(--line); }
.mp-term { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.mp-term b { font-family: var(--font-gu); font-size: 14px; }
.mp-tag { font-size: 11px; }
.mp-source { font-size: 11px; color: var(--zm-bronze); margin-bottom: 6px; }
.mp-rule, .mp-plain { display: flex; gap: 8px; line-height: 1.75; margin: 4px 0; }
.mp-rule em, .mp-plain em { flex: 0 0 auto; font-style: normal; font-size: 11px; padding: 1px 6px; height: 20px; line-height: 18px; border-radius: 4px; border: 1px solid var(--line); color: var(--ink-2); }
.mp-plain { color: var(--ink); }
.mp-plain em { border-color: var(--zm-gold); color: var(--zm-vermilion); background: rgba(155,44,34,.06); }
.mp-note { font-size: 11px; color: var(--ink-2); background: var(--paper-2); border-left: 2px solid var(--zm-gold); padding: 5px 8px; margin-top: 6px; line-height: 1.6; }
.mp-closing { display: flex; align-items: flex-start; gap: 8px; margin-top: 12px; padding: 10px 12px; border: 1px solid rgba(155,44,34,.28); border-radius: 6px; background: rgba(155,44,34,.05); font-size: 12px; line-height: 1.75; }
</style>
