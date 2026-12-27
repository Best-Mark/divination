<template>
  <div class="page page-records">
    <div class="page-title">历史记录</div>
    <div class="card filter-bar">
      <div class="row">
        <BottomSelect v-model="filter.module" label="模块筛选" placeholder="全部模块" :options="[{ value: '', label: '全部模块' }, ...moduleNames.map(m => ({ value: m.key, label: m.label }))]" />
        <button class="btn" @click="load">筛选</button>
        <button class="btn ghost" @click="clearAll">一键清空</button>
      </div>
      <div class="muted" style="font-size:12px;margin-top:8px">游客记录存于本地；手机号、QQ 号、生日等输入摘要已加密存储并脱敏展示。</div>
    </div>
    <div v-for="r in records" :key="r.id" class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <b>{{ moduleLabel(r.module) }}</b>
        <span class="muted" style="font-size:12px">{{ r.createdAt.slice(0,16).replace('T',' ') }}</span>
      </div>
      <div class="muted" style="font-size:12px;margin:4px 0">输入摘要：{{ prettyInput(r.inputSummary) }}</div>
      <div class="row">
        <button class="btn sm" @click="show = r">查看结果</button>
        <button class="btn sm ghost" @click="del(r.id)">删除</button>
      </div>
    </div>
    <div v-if="!records.length && loaded" class="loading">暂无记录</div>
    <ModuleSeal module="records" />

    <div v-if="show" class="sheet-mask" @click.self="show = null">
      <div class="sheet">
        <div class="sheet-hd"><span>{{ moduleLabel(show.module) }} · 结果快照</span><button class="btn sm ghost" @click="show = null">关闭</button></div>
        <div class="rec-scroll">
          <RecordResult :module="show.module" :snapshot="show.resultSnapshot || {}" />
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { apiGet, apiDelete } from '../utils/api.js';
import BottomSelect from '../components/BottomSelect.vue';
import RecordResult from '../components/RecordResult.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
const moduleNames = [
  { key: 'liuyao', label: '六爻' }, { key: 'meihua', label: '梅花' }, { key: 'bazi', label: '八字' },
  { key: 'name', label: '起名/姓名' }, { key: 'number', label: '号码' }, { key: 'zodiac', label: '星座' },
  { key: 'shengxiao', label: '生肖' }, { key: 'mole', label: '痣相' },
  { key: 'face', label: '五官面相' }, { key: 'palm', label: '手纹手相' }, { key: 'blood', label: '血型性格' },
];
const filter = reactive({ module: '' });
const records = ref([]), loaded = ref(false), show = ref(null);
function moduleLabel(k) { return moduleNames.find(m => m.key === k)?.label || k; }
// 兼容存量记录：旧摘要可能是原始请求体 JSON 字符串
function prettyInput(s) {
  const text = String(s || '');
  if (!text.trim().startsWith('{')) return text;
  try {
    const o = JSON.parse(text);
    const bits = [];
    for (const k of ['method', 'numbers', 'text', 'type', 'number', 'year', 'month', 'day', 'hour', 'surname', 'name', 'area', 'part', 'sign', 'birthYear', 'zodiac']) {
      if (o[k] !== undefined && o[k] !== null && o[k] !== '') {
        const v = k === 'number' ? String(o[k]).replace(/^(\d{3})\d+(\d{4})$/, '$1****$2') : o[k];
        bits.push(`${v}`);
      }
    }
    return bits.length ? bits.join(' · ').slice(0, 60) : '按默认参数查询';
  } catch { return text.slice(0, 60); }
}
async function load() {
  records.value = await apiGet('/api/records?limit=100' + (filter.module ? '&module=' + filter.module : ''));
  loaded.value = true;
}
async function del(id) { await apiDelete('/api/records?id=' + encodeURIComponent(id)); await load(); }
async function clearAll() { if (confirm('确定清空全部历史记录？')) { await apiDelete('/api/records'); await load(); } }
onMounted(load);
</script>
<style scoped>
.rec-scroll { max-height: 62vh; overflow-y: auto; -webkit-overflow-scrolling: touch; }
</style>
