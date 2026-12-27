<template>
  <div class="page page-dream">
    <div class="page-title">周公解梦</div>
    <div class="tip" style="margin-top:0">
      输入梦里的关键意象，或按分类浏览。传统梦书说法因流派与地域而异，另附现代心理视角参考，按传统说法阅读。
    </div>

    <div class="card">
      <div class="field" style="margin-bottom:10px">
        <label>梦见了什么？输入关键词</label>
        <div class="row" style="flex-wrap:nowrap">
          <input v-model="keyword" class="input" style="flex:1" placeholder="如：鱼、掉牙、考试、房子、下雨" @keyup.enter="run({ keyword })" />
          <button class="btn primary fx-tap" :disabled="loading" @click="run({ keyword })">{{ loading ? '查阅中…' : '解梦' }}</button>
        </div>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:8px">热门梦象</div>
      <div class="row">
        <button v-for="k in hotWords" :key="k" class="chip fx-tap" @click="run({ keyword: k })">{{ k }}</button>
      </div>
    </div>

    <div class="section-title">按分类浏览</div>
    <div class="row" style="margin-bottom:14px">
      <button v-for="c in categories" :key="c.key" class="chip fx-tap" :class="{ active: activeCat === c.key }" @click="pickCategory(c.key)">
        {{ c.ico }} {{ c.name }}
      </button>
    </div>

    <div v-if="loading" class="fx-stage fx-focus">
      <div class="fx-float" style="font-size:40px">🌙</div>
      <div style="margin-top:10px;font-weight:700">正在翻阅传统梦书…</div>
    </div>

    <template v-else-if="data">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px">
        <div><span class="fx-badge">{{ data.keyword ? '「' + data.keyword + '」' : '分类梦象' }}</span> <span class="muted" style="font-size:12px">收录 {{ data.matched }} 条</span></div>
        <div><span class="tag" :class="tc(data.tier)">{{ data.tier }}</span> <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span></div>
      </div>

      <div class="card fx-pop">
        <div class="section-title" style="margin-top:0">梦象文化解读</div>
        <EssayBody :essay="data.essay" />
      </div>

      <div class="fx-stagger">
        <div v-for="(e, i) in data.entries" :key="e.name" class="card fx-lift" :style="'--d:' + (i * .06) + 's'">
          <div class="row" style="justify-content:space-between;align-items:center">
            <b style="font-size:16px">{{ e.name }}</b>
            <span class="tag">{{ e.categoryName }}</span>
          </div>
          <div class="dream-trad"><span class="tag">传统说法</span> {{ e.traditional }}</div>
          <div class="muted" style="font-size:12px;margin-top:6px">出处：{{ e.source }}</div>
          <div class="tip" style="margin:8px 0 0"><b>心理视角：</b>{{ e.psychology }}</div>
          <div class="muted" style="font-size:12px;margin-top:6px">💡 {{ e.tip }}</div>
        </div>
      </div>

      <div class="card" v-if="data.tips?.length">
        <b>阅读说明</b>
        <div v-for="(t, i) in data.tips" :key="i" class="muted" style="margin-top:6px">· {{ t }}</div>
      </div>
      <ShareResultBar module="dream" :result="data" />
    </template>

    <div v-else class="card" style="text-align:center;padding:26px 16px">
      <div style="font-size:40px">🌙</div>
      <div style="margin-top:8px;font-weight:700">输入一个梦象，或点选上方分类开始</div>
      <div class="muted" style="margin-top:4px">例如：梦见鱼、掉牙、赶考、爬楼梯、老屋</div>
    </div>

    <div v-if="err" class="error-box">{{ err }}</div>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, onMounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import EssayBody from '../components/EssayBody.vue';

const hotWords = ['鱼', '掉牙', '考试', '房子', '下雨', '蛇', '飞行', '太阳', '父母', '吃饭'];
const categories = ref([
  { key: 'nature', name: '天地自然', ico: '☀' }, { key: 'animal', name: '飞禽走兽', ico: '🐟' },
  { key: 'person', name: '人物亲眷', ico: '👥' }, { key: 'body', name: '身体发肤', ico: '✋' },
  { key: 'object', name: '器物日用', ico: '🏮' }, { key: 'place', name: '居所建筑', ico: '🏠' },
  { key: 'action', name: '行为际遇', ico: '🚶' }, { key: 'food', name: '饮食器物', ico: '🍚' },
]);
const keyword = ref('');
const activeCat = ref('');
const data = ref(null);
const loading = ref(false);
const err = ref('');

onMounted(async () => {
  try { const c = await apiGet('/api/meta/dream'); if (c.categories?.length) categories.value = c.categories; } catch {}
});
async function run({ keyword: kw = '', category = '' }) {
  loading.value = true; err.value = ''; data.value = null;
  activeCat.value = category;
  try { data.value = await apiPost('/api/dream/interpret', { keyword: kw, category, save: false }); }
  catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
function pickCategory(k) { keyword.value = ''; run({ category: k }); }
</script>
<style scoped>
.dream-trad { margin-top:10px; line-height:1.7; font-size:14px; }
</style>
