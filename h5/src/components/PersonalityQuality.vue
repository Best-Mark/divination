<template>
  <div class="pq-wrap">
    <section v-if="!compact && quality" class="card pq-panel">
      <div class="pq-hd">作答质量与依据</div>
      <div class="pq-metrics">
        <div class="pq-metric"><span>有效性</span><b :class="validClass">{{ quality.validLabel }}</b></div>
        <div class="pq-metric"><span>倾向稳定度</span><b>{{ quality.stability }}% · {{ quality.stabilityLabel }}</b></div>
        <div class="pq-metric"><span>反向题矛盾</span><b>{{ quality.badPairs }} / {{ quality.totalPairs }}</b></div>
        <div v-if="reliability" class="pq-metric"><span>设计期 α</span><b>{{ reliability.meanAlpha }}</b></div>
      </div>
      <div v-if="quality.warning" class="pq-warn">{{ quality.warning }}</div>
      <button class="pq-link" @click="open">查看方法与依据 ›</button>
    </section>
    <button v-else class="pq-link" @click="open">方法与依据 ›</button>

    <div v-if="openSheet" class="sheet-mask" @click.self="openSheet = false">
      <div class="sheet pq-sheet">
        <div class="sheet-hd"><span>方法与依据</span><button class="btn sm ghost" @click="openSheet = false">关闭</button></div>
        <div v-if="method" class="pq-doc">
          <div v-for="title in DOC_GROUPS" :key="title" class="pq-doc-group">
            <b>{{ GROUP_LABEL[title] }}</b>
            <div v-for="(line, i) in method[title] || []" :key="i">· {{ line }}</div>
          </div>
          <div v-if="alphaLines.length" class="pq-doc-group">
            <b>设计期内部一致性自检（Cronbach α）</b>
            <div>{{ alphaLines }}</div>
          </div>
        </div>
        <div v-else class="muted">方法说明加载中，请稍后重试。</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { apiGet } from '../utils/api.js';

const props = defineProps({
  quality: { type: Object, default: null },
  reliability: { type: Object, default: null },
  compact: { type: Boolean, default: false },
});

const DOC_GROUPS = ['basis', 'scoring', 'boundary'];
const GROUP_LABEL = { basis: '理论来源', scoring: '计分与校验', boundary: '边界说明' };
const openSheet = ref(false);
const method = ref(null);
const alphaLines = computed(() => {
  const r = props.reliability;
  return r ? `本档平均 α ${r.meanAlpha}（各维度最低 ${r.minAlpha}）；${r.note || ''}` : '';
});

async function open() {
  openSheet.value = true;
  if (method.value) return;
  try {
    const r = await apiGet('/api/personality64/method');
    method.value = r.method || null;
  } catch { method.value = null; }
}
</script>

<style scoped>
.pq-wrap { margin-top: 14px; }
.pq-panel { color: var(--ink); }
.pq-hd { font-size: 14px; font-weight: 700; color: var(--accent); margin-bottom: 10px; }
.pq-metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pq-metric { padding: 8px 10px; border-radius: 8px; background: var(--paper-2); border: 1px solid var(--line); }
.pq-metric span { display: block; font-size: 11px; color: var(--ink-2); }
.pq-metric b { display: block; margin-top: 2px; font-size: 13px; }
.pq-metric b.good { color: var(--ok); }
.pq-metric b.fair { color: var(--warn); }
.pq-metric b.low { color: var(--weak); }
.pq-warn { margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: var(--mid-bg); border: 1px solid var(--line); font-size: 12px; line-height: 1.6; }
.pq-link { margin-top: 10px; padding: 0; border: none; background: none; color: var(--accent); font-size: 12px; text-decoration: underline; cursor: pointer; }
.pq-sheet { max-height: 78vh; overflow-y: auto; }
.pq-doc-group { margin: 12px 0; font-size: 13px; line-height: 1.8; }
.pq-doc-group b { display: block; color: var(--accent); margin-bottom: 4px; }
</style>
