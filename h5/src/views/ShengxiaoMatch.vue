<template>
  <div class="page page-sx-match">
    <div class="page-title" v-if="!hideTitle">生肖配对</div>
    <div class="tip" style="margin-top:0">
      以双方属相的地支六合、三合、冲害刑与五行作文化对照，供相处参考；生肖只按农历年份归类，不作关系成败断言。
    </div>

    <div class="card">
      <div class="field">
        <label>合参场景</label>
        <div class="row">
          <button v-for="s in SCENES" :key="s.key" class="chip" :class="{ active: scene === s.key }" @click="scene = s.key">{{ s.label }}</button>
        </div>
      </div>
      <div class="field">
        <label>甲方属相</label>
        <BottomSelect v-model="a" :options="ZODIAC_OPTIONS" label="选择甲方属相" placeholder="请选择甲方属相" />
      </div>
      <div class="field">
        <label>或按甲方出生年份（选填，农历年）</label>
        <input v-model="yearA" class="input" type="number" min="1900" max="2100" placeholder="如 1990" />
      </div>
      <div class="field">
        <label>乙方属相</label>
        <BottomSelect v-model="b" :options="ZODIAC_OPTIONS" label="选择乙方属相" placeholder="请选择乙方属相" />
      </div>
      <div class="field">
        <label>或按乙方出生年份（选填，农历年）</label>
        <input v-model="yearB" class="input" type="number" min="1900" max="2100" placeholder="如 1992" />
      </div>
      <button class="btn primary block" :disabled="loading" @click="run">{{ loading ? '合参中…' : '开始合参' }}</button>
    </div>

    <template v-if="data">
      <div class="card fx-awaken" style="border-top:3px solid var(--accent)">
        <div class="sx-pair">
          <div class="sx-one"><b>{{ data.a.name }}</b><span>{{ data.a.branch }} · {{ data.a.wuxing }}</span></div>
          <span class="sx-link">{{ data.relation }}</span>
          <div class="sx-one"><b>{{ data.b.name }}</b><span>{{ data.b.branch }} · {{ data.b.wuxing }}</span></div>
        </div>
        <div class="sx-hd">
          <span class="tag" :class="tc(data.tier)">{{ data.tier }}</span>
          <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span>
        </div>
        <div class="sx-rel">{{ data.relationLabel }}</div>
        <p style="margin:10px 0 0">{{ data.fit }}</p>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">三层合参</div>
        <div v-for="(p, i) in data.points" :key="p.key" class="sx-point" :style="'--d:' + (i * .08) + 's'">
          <div class="sx-point-hd"><b>{{ p.title }}</b><span class="tag mid">{{ p.tag }}</span></div>
          <p style="margin:6px 0 0">{{ p.text }}</p>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">相处提示 · {{ data.sceneLabel }}</div>
        <p style="margin:0">{{ data.advice }}</p>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">「{{ data.relation }}」文化解读</div>
        <EssayBody :essay="data.essay" />
      </div>
      <ModuleSeal module="shengxiao-match" />
      <ShareResultBar module="shengxiao-match" :result="data" />
      <button class="btn primary block" style="margin-top:12px" @click="reset">重新合参</button>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" label="合参揭晓" :hold="780" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref } from 'vue';
import { apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import BottomSelect from '../components/BottomSelect.vue';
import EssayBody from '../components/EssayBody.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import DramaRitual from '../components/DramaRitual.vue';

defineProps({ hideTitle: Boolean });

const SCENES = [
  { key: 'love', label: '姻缘' },
  { key: 'friendship', label: '友情' },
  { key: 'cooperation', label: '合作' },
];
const ZODIAC = [
  { name: '鼠', branch: '子' }, { name: '牛', branch: '丑' },
  { name: '虎', branch: '寅' }, { name: '兔', branch: '卯' },
  { name: '龙', branch: '辰' }, { name: '蛇', branch: '巳' },
  { name: '马', branch: '午' }, { name: '羊', branch: '未' },
  { name: '猴', branch: '申' }, { name: '鸡', branch: '酉' },
  { name: '狗', branch: '戌' }, { name: '猪', branch: '亥' },
];
const ZODIAC_OPTIONS = ZODIAC.map(z => ({ value: z.name, label: `${z.name} · ${z.branch}` }));

const scene = ref('love');
const a = ref('');
const b = ref('');
const yearA = ref('');
const yearB = ref('');
const data = ref(null);
const loading = ref(false);
const veilPlaying = ref(false);
const err = ref('');

function reset() { data.value = null; veilPlaying.value = false; err.value = ''; }
async function run() {
  if (loading.value) return;
  loading.value = true; err.value = ''; data.value = null;
  try {
    const payload = { relation: scene.value, save: false };
    if (a.value) payload.zodiacA = a.value;
    if (b.value) payload.zodiacB = b.value;
    if (yearA.value) payload.birthYearA = Number(yearA.value);
    if (yearB.value) payload.birthYearB = Number(yearB.value);
    data.value = await apiPost('/api/shengxiao/match', payload);
    veilPlaying.value = true;
  } catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
</script>
<style scoped>
.sx-pair { display:flex; align-items:center; justify-content:center; gap:14px; padding:14px 0 10px; }
.sx-one { text-align:center; min-width:76px; }
.sx-one b { display:block; font-size:26px; font-family:var(--font-gu); color:var(--accent); }
.sx-one span { font-size:12px; color:var(--ink-2); }
.sx-link { padding:4px 12px; border-radius:999px; background:var(--accent-soft); color:var(--accent); font-size:13px; font-weight:700; letter-spacing:1px; }
.sx-hd { display:flex; align-items:center; justify-content:center; gap:8px; margin-top:8px; }
.sx-rel { text-align:center; font-size:17px; font-weight:700; letter-spacing:2px; margin-top:8px; font-family:var(--font-gu); }
.sx-point { padding:10px 0; border-bottom:1px dashed var(--line); }
.sx-point:last-child { border-bottom:0; padding-bottom:0; }
.sx-point-hd { display:flex; align-items:center; justify-content:space-between; gap:8px; }
</style>
