<template>
  <div class="page page-naming" :class="{ 'has-result': tab === 'generate' ? !!genData : !!anData }">
    <div class="page-title">名字测算</div>
    <div class="row" style="margin-bottom:12px">
      <button class="chip" :class="{ active: tab === 'generate' }" @click="tab = 'generate'">起名候选</button>
      <button class="chip" :class="{ active: tab === 'analyze' }" @click="tab = 'analyze'">姓名分析</button>
    </div>

    <!-- 起名 -->
    <template v-if="tab === 'generate'">
      <div class="naming-layout">
      <div class="naming-form">
      <div class="card">
        <div class="field"><label>起名类型</label><div class="row">
          <button v-for="t in ['宝宝','成人改名','公司店铺','产品品牌']" :key="t" class="chip" :class="{ active: form.type === t }" @click="form.type = t">{{ t }}</button>
        </div></div>
        <template v-if="isOrg">
          <div class="field"><label>{{ form.type === '产品品牌' ? '品类 / 行业' : '公司类型 / 行业' }}</label>
            <BottomSelect v-model="form.industry" :label="form.type === '产品品牌' ? '品类 / 行业' : '公司类型'" placeholder="不限" :options="industryOptions" />
          </div>
          <div class="field"><label>字号（选填，留空由字库生成）</label><input v-model="form.zihao" class="input" placeholder="如 云智 / 清和，可留空自动生成" /></div>
          <div class="field"><label>字号字数</label><div class="row">
            <button class="chip" :class="{ active: form.charCount === 1 }" @click="form.charCount = 1">单字</button>
            <button class="chip" :class="{ active: form.charCount === 2 }" @click="form.charCount = 2">双字</button>
          </div></div>
        </template>
        <template v-else>
          <div class="field"><label>姓氏（单姓、复姓或父母双姓组合）</label><input v-model="form.surname" class="input" placeholder="如 林 / 欧阳 / 林陈" /></div>
          <div class="field"><label>性别</label><div class="row">
            <button v-for="g in ['男','女','中性']" :key="g" class="chip" :class="{ active: form.gender === g }" @click="form.gender = g">{{ g }}</button>
          </div></div>
          <div class="field"><label>字数</label><div class="row">
            <button class="chip" :class="{ active: form.charCount === 1 }" @click="form.charCount = 1">单字名</button>
            <button class="chip" :class="{ active: form.charCount === 2 }" @click="form.charCount = 2">双字名</button>
          </div></div>
        </template>
        <div class="field"><label>风格偏好</label><BottomSelect v-model="form.style" label="风格偏好" placeholder="不限" :options="styleOptions" /></div>
        <div class="field"><label>避讳不用字（逗号分隔）</label><input v-model="form.avoidChars" class="input" placeholder="如 伟,强" /></div>
        <div class="field"><label>期望寓意关键词（选填）</label><input v-model="form.keywords" class="input" placeholder="如 智慧,格局,清雅" /></div>
        <div class="field">
          <label>{{ isOrg ? '创始人生辰 / 开业日期（选填，取五行参考）' : '生辰（选填，从八字排盘取喜用方向）' }}</label>
          <TraditionalTimePicker mode="date" v-model="form.date" :hour="form.hour" @pick-shichen="p => form.hour = p.startHour" label="生辰" placeholder="选填 · 点选公历与农历" />
        </div>
        <div class="row">
          <button class="btn primary" :disabled="loading" @click="gen">{{ loading ? '生成中…' : (isOrg ? '生成候选字号' : '生成候选名') }}</button>
          <button class="btn ghost" @click="customOpen = true">字库自选组合</button>
        </div>
      </div>
      </div>
      <div class="naming-result">

      <template v-if="genData">
        <div class="section-title">{{ isOrg ? '候选字号' : '候选名' }}（{{ genData.count }} 个）<span class="muted" style="font-size:12px;font-weight:400">按五行 / 笔画 / 风格筛选</span></div>
        <div class="row" style="margin-bottom:10px">
          <button class="chip" :class="{ active: !filter.wx }" @click="filter.wx = ''">全部五行</button>
          <button v-for="wx in ['木','火','土','金','水']" :key="wx" class="chip" :class="{ active: filter.wx === wx }" @click="filter.wx = wx">{{ wx }}</button>
        </div>
        <div class="tip" v-if="genData.favorable">{{ genData.favorable.note }}</div>
        <div v-for="c in filtered" :key="c.name" class="card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <b style="font-size:20px">{{ c.name }}</b>
              <span class="muted" style="margin-left:8px;font-size:12px">{{ c.pinyin }} · {{ c.tone }}</span>
            </div>
            <span class="tag" :class="tierClass(c.tier)">{{ c.tier }}</span>
          </div>
          <div class="muted" style="font-size:12px;margin-top:4px">{{ c.scoreNote }} · 重名率 {{ c.duplicateRateEstimate }}</div>
          <div style="margin-top:8px;font-size:13px">{{ c.basis }}</div>
          <div class="muted" style="font-size:12px;margin-top:6px">音韵：{{ c.phonetic.note }}</div>
          <div class="row" style="margin-top:8px">
            <button class="btn sm" @click="toggleFav(c.name)">{{ favorites.includes(c.name) ? '★ 已收藏' : '☆ 收藏' }}</button>
            <button class="btn sm ghost" @click="detail = c">详细报告</button>
          </div>
        </div>
      </template>
      <ShareResultBar v-if="genData" module="naming" :result="genData" />

      <!-- 详细报告弹层 -->
      <div v-if="detail" class="sheet-mask" @click.self="detail = null">
        <div class="sheet">
          <div class="sheet-hd"><span>{{ detail.name }} · 详细报告</span><button class="btn sm ghost" @click="detail = null">关闭</button></div>
          <div class="tip">喜用说明：{{ genData.favorable?.note || '未提供生辰，未作喜用分析。' }}</div>
          <div class="section-title">五格表</div>
          <div class="yao-row" v-for="(g, k) in detail.wuge.grids" :key="k"><b style="width:44px">{{ k }}</b><span>{{ g.value }} · {{ g.number.tier }} · {{ g.wuxing }} · {{ g.note }}</span></div>
          <div class="section-title">三才配置</div>
          <div class="tip">天·人·地：{{ detail.wuge.sancai.join(' · ') }}（{{ detail.wuge.sancaiTier }}）</div>
          <div class="section-title">音韵分析</div>
          <div class="tip">{{ detail.phonetic.note }}</div>
          <div class="tip warn">优化建议：{{ detail.advice }} 不承诺运势效果。</div>
        </div>
      </div>

      <!-- 字库自选组合 -->
      <div v-if="customOpen" class="sheet-mask" @click.self="customOpen = false">
        <div class="sheet">
          <div class="sheet-hd"><span>字库自选组合</span><button class="btn sm ghost" @click="customOpen = false">关闭</button></div>
          <div class="row">
            <input v-model="customSurname" class="input" style="flex:1" placeholder="姓氏" />
            <input v-model="customGiven" class="input" style="flex:2" placeholder="自选名字 1-2 字" />
          </div>
          <button class="btn primary block" style="margin-top:10px" @click="runCustom">实时算分</button>
          <div v-if="customResult" class="card" style="margin-top:10px">
            <b>{{ customResult.name }}</b> <span class="tag" :class="tierClass(customResult.tier)">{{ customResult.tier }}</span>
            <div style="margin-top:6px">{{ customResult.scoreNote }}</div>
            <div class="muted" style="font-size:12px;margin-top:6px">五格：{{ customResult.wuge.wugeTier }} · 三才：{{ customResult.wuge.sancaiTier }}</div>
            <div class="muted" style="font-size:12px">音韵：{{ customResult.phonetic.note }}</div>
          </div>
        </div>
      </div>
    </div>
    </div>
    </template>

    <!-- 姓名分析 -->
    <template v-else>
      <div class="naming-layout">
      <div class="naming-form">
      <div class="card">
        <div class="field"><label>姓名</label><input v-model="anForm.name" class="input" placeholder="请输入姓名" /></div>
        <div class="field"><label>出生日期（选填，用于八字五行匹配度）</label><TraditionalTimePicker mode="date" v-model="anForm.date" :hour="anForm.hour" @pick-shichen="p => anForm.hour = p.startHour" label="出生日期" placeholder="选填 · 点选公历与农历" /></div>
        <button class="btn primary block" :disabled="loading" @click="analyze">{{ loading ? '分析中…' : '开始分析' }}</button>
      </div>
      </div>
      <div class="naming-result">
      <template v-if="anData">
        <div class="card" style="text-align:center">
          <div class="score-ring" :class="'tier-' + tc(anData.totalTier)"><b>{{ anData.totalScore }}</b><span class="tier-text" :class="'tier-' + tc(anData.totalTier)" style="font-size:11px">{{ anData.totalTier }}</span></div>
          <div class="muted">{{ anData.scoreNote }}</div>
        </div>
        <div v-if="anData.advisory" class="tip avoid"><b>{{ anData.advisory.title }}</b> · {{ anData.advisory.text }}</div>
        <div class="card">
          <div class="section-title" style="margin-top:0">五项维度</div>
          <div v-for="d in anData.dimensions" :key="d.key" class="layer">
            <div class="layer-hd" @click="toggleDim(d.key)"><span>{{ d.title }}</span><span class="muted">{{ d.score !== null ? d.score + ' 分' : '未提供' }} {{ d.tier || '' }} {{ openDim[d.key] ? '▴' : '▾' }}</span></div>
            <div v-if="openDim[d.key]" class="layer-bd">{{ d.note }}</div>
          </div>
        </div>
        <div class="card">
          <div class="section-title" style="margin-top:0">五格对照表</div>
          <div class="yao-row" v-for="(g, k) in anData.sancaiTable" :key="k">
            <b style="width:44px">{{ k }}</b>
            <span>{{ g.value }} · {{ g.number.tier }} · {{ g.wuxing }}</span>
            <span v-if="g.number.commend" class="commend" :class="'commend-' + commendLevel(g.number.commend)"><em class="commend-tag">{{ commendParts(g.number.commend).tag }}</em>{{ commendParts(g.number.commend).text }}</span>
            <span v-else class="muted">{{ g.number.note }}</span>
          </div>
          <div class="tip">三才关系：{{ anData.dimensions[1].detail.join(' · ') }}</div>
        </div>
        <div class="card">
          <div class="section-title" style="margin-top:0">优化建议</div>
          <p class="muted" style="margin:0 0 8px">{{ anData.optimization.reason }}（定位为结构与审美协调建议）</p>
          <div class="row">
            <button v-for="r in anData.optimization.replacements" :key="r.char" class="btn sm" @click="applyReplace(r.char)">
              {{ r.char }} · {{ r.wuxing }} · {{ r.strokes }}画
            </button>
          </div>
          <div v-if="anData.optimization.last" class="tip">已改字重测：{{ anData.optimization.last.name }} · {{ anData.optimization.last.scoreNote }}</div>
        </div>
        <ShareResultBar module="name-analyze" :result="anData" />
      </template>
      </div>
      </div>
    </template>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { apiGet, apiPost } from '../utils/api.js';
import BottomSelect from '../components/BottomSelect.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import { tierClass as tc } from '../utils/tier.js';
const route = useRoute();
const props = defineProps({ initialTab: String });
const tab = ref(props.initialTab || 'generate');
onMounted(async () => {
  if (route.query.tab === 'analyze') tab.value = 'analyze';
  try { const r = await apiGet('/api/meta/industries'); if (r.items?.length) industryOptions.value = r.items; } catch {}
});
const styleOptions = ['诗经楚辞','唐诗宋词','现代简约','大气稳重','清雅灵动','独特少见'].map(s => ({ value: s, label: s }));
const industryOptions = ref([
  { value: '不限', label: '不限' }, { value: '科技', label: '科技公司' },
  { value: '文化传媒', label: '文化传媒' }, { value: '餐饮食品', label: '餐饮食品' },
  { value: '商贸零售', label: '商贸零售' }, { value: '健康养生', label: '健康养生' },
  { value: '教育培训', label: '教育培训' }, { value: '建筑地产', label: '建筑地产' },
  { value: '金融投资', label: '金融投资' }, { value: '智能制造', label: '智能制造' },
  { value: '美业时尚', label: '美业时尚' }, { value: '农业生态', label: '农业生态' },
]);
const isOrg = computed(() => form.type === '公司店铺' || form.type === '产品品牌');
const form = reactive({ type: '宝宝', surname: '林', gender: '女', industry: '不限', zihao: '', charCount: 2, style: '', avoidChars: '', keywords: '', date: '', hour: null });
watch(() => form.type, () => { genData.value = null; detail.value = null; filter.wx = ''; });
const anForm = reactive({ name: '林清瑶', date: '', hour: null });
const genData = ref(null), anData = ref(null), loading = ref(false), detail = ref(null);
const filter = reactive({ wx: '' });
const favorites = ref([]);
const customOpen = ref(false), customSurname = ref('林'), customGiven = ref('清瑶'), customResult = ref(null);
const openDim = reactive({ wuge: true, sancai: true, meaning: false, phonetic: false, bazi: false });
const filtered = computed(() => !genData.value ? [] : genData.value.candidates.filter(c => !filter.wx || c.chars.some(ch => ch.wuxing === filter.wx)));
function tierClass(t) { return tc(t); }
function commendLevel(s) { return String(s || '').startsWith('首选') ? 'top' : String(s || '').startsWith('上选') ? 'up' : String(s || '').startsWith('平选') ? 'mid' : 'weak'; }
function commendParts(s) { const [tag, ...rest] = String(s || '').split(' · '); return { tag, text: rest.join(' · ') }; }
function toggleFav(n) { favorites.value = favorites.value.includes(n) ? favorites.value.filter(x => x !== n) : [...favorites.value, n]; }
function toggleDim(k) { openDim[k] = !openDim[k]; }
function birthOf(d, h = null) { if (!d) return null; const [year, month, day] = d.split('-').map(Number); return { year, month, day, hour: h == null ? 12 : Number(h) }; }
async function gen() {
  loading.value = true;
  try {
    const payload = {
      type: form.type, charCount: form.charCount,
      style: form.style, avoidChars: form.avoidChars, keywords: form.keywords,
      birth: birthOf(form.date, form.hour), limit: 24,
    };
    if (isOrg.value) {
      payload.industry = form.industry;
      payload.zihao = form.zihao;
    } else {
      payload.surname = form.surname;
      payload.gender = form.gender;
    }
    genData.value = await apiPost('/api/name/generate', payload);
  } catch (e) { alert(e.message); } finally { loading.value = false; }
}
async function analyze() {
  loading.value = true;
  try { anData.value = await apiPost('/api/name/analyze', { name: anForm.name, birthDate: birthOf(anForm.date, anForm.hour) }); }
  catch (e) { alert(e.message); } finally { loading.value = false; }
}
async function runCustom() {
  try { customResult.value = await apiPost('/api/name/analyze', { name: customSurname.value + customGiven.value }); }
  catch (e) { alert(e.message); }
}
async function applyReplace(ch) {
  const arr = [...anForm.name]; arr[arr.length - 1] = ch;
  anForm.name = arr.join('');
  await analyze();
  if (anData.value) anData.value.optimization.last = { name: anForm.name, scoreNote: anData.value.scoreNote };
}
</script>
