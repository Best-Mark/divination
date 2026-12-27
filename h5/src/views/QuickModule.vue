<template>
  <div class="page page-quick" :class="{ 'has-result': !!data }">
    <div class="page-title" v-if="!hideTitle">{{ cfg.title }}</div>

    <!-- 梅花易数 -->
    <template v-if="module === 'meihua'">
      <div class="card quick-form-card">
        <div class="field"><label>起卦方式</label><div class="row">
          <button v-for="m in [{v:'time',l:'时间'},{v:'number',l:'数字'},{v:'strokes',l:'汉字笔画'},{v:'manual',l:'自选上下卦'}]" :key="m.v" class="chip" :class="{ active: mf.method === m.v }" @click="mf.method = m.v">{{ m.l }}</button>
        </div></div>
        <div v-if="mf.method === 'time'" class="field"><label>起卦时间</label><TraditionalTimePicker v-model="mf.time" /></div>
        <div v-else-if="mf.method === 'number'" class="field"><label>输入 1–3 个数字</label><input v-model="mf.numbers" class="input" placeholder="如 3,5,2" /></div>
        <div v-else-if="mf.method === 'strokes'" class="field"><label>输入汉字（按笔画起卦）</label><input v-model="mf.text" class="input" placeholder="如 清明" /></div>
        <template v-else>
          <div class="field"><label>上卦 / 下卦</label><div class="row">
            <BottomSelect v-model="mf.upper" label="上卦" placeholder="选择上卦" :options="trigramOptions" />
            <BottomSelect v-model="mf.lower" label="下卦" placeholder="选择下卦" :options="trigramOptions" />
          </div></div>
          <div class="field"><label>动爻位（1–6）</label><input v-model.number="mf.movingPos" type="number" min="1" max="6" class="input" /></div>
        </template>
        <button class="btn primary block" :disabled="loading" @click="run('meihua')">{{ loading ? '起卦中…' : '起卦并查看解读' }}</button>
      </div>
      <div v-if="data?.ben" class="quick-result">
        <div class="card">
          <div class="row" style="justify-content:space-between">
            <span>本卦 <b>{{ data.ben.name }}</b></span><span>互卦 <b>{{ data.hu.name }}</b></span><span>变卦 <b>{{ data.bian.name }}</b></span>
          </div>
          <div class="tip">{{ data.detail }}</div>
          <div class="tip">体用与互卦<TermHelp term="tiYong" /> · 体：{{ data.ti.trigram }}（{{ data.ti.wuxing }}） · 用：{{ data.yong.trigram }}（{{ data.yong.wuxing }}） · {{ data.tiYongRelation }}</div>
        </div>
        <div class="section-title">七层解读</div>
        <LayerList :layers="data.layers" :title="'梅花·' + data.ben.name" />
        <div class="section-title">进阶注解包 <span class="muted" style="font-size:12px;font-weight:400">用大白话读这一卦 · 附古籍对照</span></div>
        <AdUnlock unlock-key="annotation-pack" title="进阶注解 · 用大白话读这一卦" desc="站在起卦者角度逐爻解读，附卦辞、彖传、象传与逐爻原文对照，传统文化学习资料">
          <AnnotationPanel :order="data.ben.order" />
        </AdUnlock>
        <ModuleSeal module="meihua" />
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 号码测评 -->
    <template v-else-if="module === 'number'">
      <div class="card quick-form-card">
        <div class="field"><label>号码类型</label><div class="row">
          <button v-for="t in [{v:'phone',l:'手机号'},{v:'qq',l:'QQ号'},{v:'plate',l:'车牌号'},{v:'other',l:'其他数字串'}]" :key="t.v" class="chip" :class="{ active: nf.type === t.v }" @click="nf.type = t.v">{{ t.l }}</button>
        </div></div>
        <div class="field"><label>号码</label><input v-model="nf.number" class="input" :placeholder="nf.type === 'plate' ? '如 京A12345' : '请输入号码'" /></div>
        <button class="btn primary block" :disabled="loading" @click="run('number')">开始测评</button>
      </div>
      <div v-if="data?.segments" class="quick-result">
        <div class="card tier-card" :class="'tier-' + tc(data.tier)" style="text-align:center">
          <div class="score-ring" :class="'tier-' + tc(data.tier)">
            <b>{{ data.score }}</b>
            <span class="tier-text" :class="'tier-' + tc(data.tier)" style="font-size:11px">{{ data.tier }}</span>
          </div>
          <div class="muted">{{ data.scoreNote }} · {{ data.display }}</div>
          <div style="margin-top:8px"><span class="tag" :class="tc(data.tier)">{{ data.tier }} · {{ data.num81.name }}</span></div>
        </div>
        <div v-if="data.split" class="card">
          <div class="section-title" style="margin-top:0">{{ data.split.label }} 分段拆解 <TermHelp term="wuge" /></div>
          <div class="muted" style="margin-bottom:10px">{{ data.split.caption }}</div>
          <div class="split-grid">
            <div v-for="p in data.split.parts" :key="p.key" class="split-part" :class="[p.role === '主' ? 'is-main' : '', 'tier-' + tc(p.num81.tier)]">
              <div class="row" style="justify-content:space-between;align-items:center">
                <b>{{ p.name }}</b><span class="tag" :class="tc(p.num81.tier)">{{ p.role }} · {{ p.num81.tier }}</span>
              </div>
              <div class="split-digits">{{ p.displayDigits }}</div>
              <div class="split-title">第 {{ p.num81.number }} 数 · {{ p.num81.name }} <span class="muted">（{{ p.num81.theme }}）</span></div>
              <div class="muted">{{ p.num81.meaning }}</div>
              <div v-if="p.num81.commend" class="commend" :class="'commend-' + commendLevel(p.num81.commend)"><em class="commend-tag">{{ commendParts(p.num81.commend).tag }}</em>{{ commendParts(p.num81.commend).text }}</div>
              <details v-if="p.num81.verse" class="num-lore">
                <summary>诗曰与分项参照</summary>
                <div class="num-verse">{{ p.num81.verse }}</div>
                <div class="num-lore-row"><b>运类</b><span>{{ p.num81.fortune }}</span></div>
                <div class="num-lore-row"><b>基业参照</b><span>{{ p.num81.base }}</span></div>
                <div class="num-lore-row"><b>相处参照</b><span>{{ p.num81.family }}</span></div>
              </details>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="section-title" style="margin-top:0">两位磁场（每两位一组）</div>
          <div class="row">
            <span v-for="(s, i) in data.segments" :key="i" class="tag" :class="s.strength === '偏旺' ? 'ok' : s.strength === '偏弱' ? 'weak' : 'mid'">{{ s.pair }} · {{ s.field }}</span>
          </div>
          <details v-if="fieldLore.length" class="num-lore">
            <summary>八星来历与民俗读法</summary>
            <div v-for="f in fieldLore" :key="f.name" class="num-lore-item">
              <b>{{ f.name }}</b>
              <div class="muted">{{ f.origin }}</div>
              <div class="muted">{{ f.reading }}</div>
            </div>
          </details>
        </div>
        <div class="card tier-card" :class="'tier-' + tc(data.num81.tier)">
          <div class="section-title" style="margin-top:0">全号八十一数理明细 <TermHelp term="wuge" /></div>
          <div class="row" style="align-items:center;margin-bottom:8px">
            <b>第 {{ data.num81.number }} 数 · {{ data.num81.name }}</b>
            <span class="tag" :class="tc(data.num81.tier)">{{ data.num81.tier }}</span>
            <span class="tag">{{ data.num81.theme }}</span>
            <span v-if="data.num81.fortune" class="tag">{{ data.num81.fortune }}</span>
          </div>
          <div>{{ data.num81.meaning }}</div>
          <div v-if="data.num81.commend" class="commend" :class="'commend-' + commendLevel(data.num81.commend)"><em class="commend-tag">{{ commendParts(data.num81.commend).tag }}</em>{{ commendParts(data.num81.commend).text }}</div>
          <details v-if="data.num81.verse" class="num-lore">
            <summary>诗曰与分项参照</summary>
            <div class="num-verse">{{ data.num81.verse }}</div>
            <div class="num-lore-row"><b>基业参照</b><span>{{ data.num81.base }}</span></div>
            <div class="num-lore-row"><b>相处参照</b><span>{{ data.num81.family }}</span></div>
            <div class="muted" style="font-size:11px;margin-top:4px">{{ data.num81.readingNote }}</div>
          </details>
          <div class="muted" style="margin-top:6px">全号数字和 {{ data.num81.sum }} · 除以 81 取余归第 {{ data.num81.number }} 数</div>
          <div class="row" style="margin-top:8px"><span v-for="(p, wx) in data.wuxing.percent" :key="wx" class="chip">{{ wx }} {{ p }}%</span></div>
        </div>
        <div class="card">
          <div class="section-title" style="margin-top:0">原理科普 <TermHelp term="tier" /></div>
          <div v-for="(pr, i) in data.principles" :key="pr.key" class="principle-item">
            <b>{{ i + 1 }}. {{ pr.title }}</b>
            <div class="muted">{{ pr.text }}</div>
          </div>
        </div>
        <div class="tip">{{ data.traditionalNote }}</div>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 生肖流年 -->
    <template v-else-if="module === 'shengxiao'">
      <div class="card quick-form-card">
        <div class="field"><label>出生年份或直接选属相</label>
          <input v-model.number="sf.birthYear" type="number" class="input" placeholder="如 1996" />
          <div class="row" style="margin-top:8px">
            <button v-for="s in ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪']" :key="s" class="chip" :class="{ active: sf.zodiac === s }" @click="sf.zodiac = s; sf.birthYear = ''">{{ s }}</button>
          </div>
        </div>
        <div class="field"><label>查看年份（默认当年，可切近三年）</label>
          <div class="row"><button v-for="y in [year-1, year, year+1]" :key="y" class="chip" :class="{ active: Number(sf.year) === y }" @click="sf.year = y">{{ y }}</button></div>
        </div>
        <button class="btn primary block" :disabled="loading" @click="run('shengxiao')">查看流年提示</button>
      </div>
      <div v-if="data?.tips" class="quick-result">
        <div class="card">
          <div class="section-title" style="margin-top:0">{{ data.zodiac }} · {{ data.year }}（{{ data.yearGanzhi }}）{{ data.isBenmingNian ? ' · 本命年' : '' }}</div>
          <div v-for="(r, i) in data.relations" :key="i" class="tip">{{ r.type }}：{{ r.detail }}</div>
        </div>
        <div class="card"><div class="section-title" style="margin-top:0">四维行为建议</div>
          <div v-for="(v, k) in data.tips" :key="k" class="yao-row"><b style="width:44px">{{ { career:'事业', wealth:'财运', love:'感情', health:'健康' }[k] }}</b><span>{{ v }}</span></div>
        </div>
        <div class="card"><div class="section-title" style="margin-top:0">传统年俗科普</div><div v-for="(h, i) in data.habits" :key="i" class="muted" style="margin-bottom:4px">· {{ h }}</div></div>
        <div class="card"><div class="section-title" style="margin-top:0">生肖流年文化解读</div><EssayBody :essay="data.essay" /></div>
        <div class="card"><div class="section-title" style="margin-top:0">12 属相同年简表</div>
          <div class="row"><span v-for="r in data.allZodiacTable" :key="r.name" class="chip" style="font-size:12px">{{ r.name }} {{ r.relation }}</span></div>
        </div>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 痣相解读 -->
    <template v-else-if="module === 'mole'">
      <div class="card quick-form-card">
        <XiangDiagram type="mole" :active="mf2.area" @pick="mf2.area = $event; mf2.part = ''" />
        <div class="field"><label>脸部九宫分区点选</label>
          <div class="row"><button v-for="a in Object.keys(faceAreas)" :key="a" class="chip" :class="{ active: mf2.area === a }" @click="mf2.area = a; mf2.part = ''">{{ a }}</button></div>
        </div>
        <div class="field"><label>身体部位（二级选择）</label>
          <div class="row"><button v-for="p in Object.keys(bodyParts)" :key="p" class="chip" :class="{ active: mf2.part === p }" @click="mf2.part = p; mf2.area = ''">{{ p }}</button></div>
        </div>
        <button class="btn primary block" :disabled="loading" @click="run('mole')">查看民间说法</button>
      </div>
      <div v-if="data?.text" class="quick-result">
        <div class="card">
          <div class="tag">{{ data.attribute }}</div>
          <EssayBody :essay="data.essay" :fallback="data.text" />
          <div class="muted">出处：{{ data.source }}</div>
        </div>
        <div class="tip warn">{{ data.healthTail }}</div>
        <details v-if="data.culture?.length" class="num-lore card">
          <summary>相术文化小知识 · 来历与民俗脉络</summary>
          <div v-for="(k, i) in data.culture" :key="i" class="num-lore-item">
            <b>{{ k.title }}</b>
            <div class="muted">{{ k.text }}</div>
          </div>
        </details>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 五官面相 -->
    <template v-else-if="module === 'face'">
      <div class="card quick-form-card">
        <XiangDiagram type="face" :active="xf.feature" @pick="xf.feature = $event" />
        <div class="field"><label>五官部位点选</label>
          <div class="row"><button v-for="f in faceFeatures" :key="f" class="chip" :class="{ active: xf.feature === f }" @click="xf.feature = f">{{ f }}</button></div>
        </div>
        <button class="btn primary block" :disabled="loading" @click="run('face')">查看民间说法</button>
      </div>
      <div v-if="data?.text" class="quick-result">
        <div class="card">
          <div class="tag">{{ data.attribute }}</div>
          <EssayBody :essay="data.essay" :fallback="data.text" />
          <div class="muted">出处：{{ data.source }}</div>
        </div>
        <div class="tip warn">{{ data.healthTail }}</div>
        <details v-if="data.culture?.length" class="num-lore card">
          <summary>相术文化小知识 · 来历与民俗脉络</summary>
          <div v-for="(k, i) in data.culture" :key="i" class="num-lore-item">
            <b>{{ k.title }}</b>
            <div class="muted">{{ k.text }}</div>
          </div>
        </details>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 手纹手相 -->
    <template v-else-if="module === 'palm'">
      <div class="card quick-form-card">
        <div class="row" style="margin-bottom:12px">
          <button class="chip" :class="{ active: palmTab === 'line' }" @click="palmTab = 'line'; data = null; err = ''">掌纹主线</button>
          <button class="chip" :class="{ active: palmTab === 'finger' }" @click="palmTab = 'finger'; data = null; err = ''">簸箕斗</button>
        </div>
        <template v-if="palmTab === 'line'">
          <XiangDiagram type="palm" :active="xf.line" @pick="xf.line = $event" />
          <div class="field"><label>掌纹主线点选</label>
            <div class="row"><button v-for="l in palmLines" :key="l" class="chip" :class="{ active: xf.line === l }" @click="xf.line = l">{{ l }}</button></div>
          </div>
        </template>
        <template v-else>
          <XiangDiagram type="fingerprint" :fingers="xf.fingers" @toggle-finger="toggleFinger" />
          <div class="field"><label>斗 / 簸箕组合</label>
            <div class="row" style="align-items:center">
              <span class="tag">{{ douCount }} 斗 · {{ 10 - douCount }} 簸箕</span>
              <button class="chip" style="margin-left:auto" @click="xf.fingers = ['簸箕','斗','簸箕','簸箕','簸箕','簸箕','斗','簸箕','簸箕','簸箕']">恢复默认</button>
            </div>
          </div>
        </template>
        <button class="btn primary block" :disabled="loading" @click="run('palm')">查看民间说法</button>
      </div>
      <div v-if="data?.text" class="quick-result">
        <div class="card">
          <div class="row" style="justify-content:space-between;align-items:center">
            <div class="tag">{{ data.attribute }}</div>
            <span v-if="data.douSummary" class="tag">{{ data.douSummary }}</span>
          </div>
          <div v-if="data.title" style="font-size:17px;font-weight:700;margin:10px 0 4px">{{ data.title }}</div>
          <div v-if="data.distribution" class="muted" style="margin-bottom:8px">{{ data.distribution }}</div>
          <EssayBody :essay="data.essay" :fallback="data.text" />
          <details v-if="data.fingerLore?.length" class="num-lore">
            <summary>呈「斗」手指的民俗比附</summary>
            <div v-for="(k, i) in data.fingerLore" :key="i" class="num-lore-item">
              <b>{{ k.name }}</b>
              <div class="muted">{{ k.note }}</div>
            </div>
          </details>
          <div class="muted">出处：{{ data.source }}</div>
        </div>
        <div class="tip warn">{{ data.healthTail }}</div>
        <details v-if="data.culture?.length" class="num-lore card">
          <summary>相术文化小知识 · 来历与民俗脉络</summary>
          <div v-for="(k, i) in data.culture" :key="i" class="num-lore-item">
            <b>{{ k.title }}</b>
            <div class="muted">{{ k.text }}</div>
          </div>
        </details>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <!-- 血型性格（星座 × 血型 民俗对照） -->
    <template v-else-if="module === 'blood'">
      <div class="card quick-form-card">
        <div class="field"><label>选择血型</label>
          <div class="row"><button v-for="b in bloodTypes" :key="b" class="chip" :class="{ active: xf.blood === b }" @click="xf.blood = b">{{ b }} 型</button></div>
        </div>
        <div class="field"><label>搭配星座（选填，星座 × 血型民俗对照）</label>
          <BottomSelect v-model="xf.sign" label="搭配星座" placeholder="不限" :options="signOptions" />
        </div>
        <button class="btn primary block" :disabled="loading" @click="run('blood')">查看民俗说法</button>
      </div>
      <div v-if="data?.text" class="quick-result">
        <div class="card">
          <div class="row" style="justify-content:space-between;align-items:center">
            <b style="font-size:18px">{{ data.blood }} <span class="muted" style="font-size:13px;font-weight:400">{{ data.sign || '民俗性格速写' }}</span></b>
            <div class="tag">{{ data.attribute }}</div>
          </div>
          <div class="row" style="margin:8px 0"><span v-for="t in data.traits" :key="t" class="tag">{{ t }}</span></div>
          <EssayBody :essay="data.essay" :fallback="data.text" />
          <div class="tip" style="margin:8px 0">{{ data.relationTip }}</div>
          <div v-if="data.signNote" class="tip" style="margin:8px 0">{{ data.signNote }}</div>
          <div class="muted">出处：{{ data.source }}</div>
        </div>
        <div class="tip warn">{{ data.healthTail }}</div>
        <details v-if="data.culture?.length" class="num-lore card">
          <summary>血型文化小知识 · 来历与民俗脉络</summary>
          <div v-for="(k, i) in data.culture" :key="i" class="num-lore-item">
            <b>{{ k.title }}</b>
            <div class="muted">{{ k.text }}</div>
          </div>
        </details>
        <AdSlot type="banner" unit-key="banner" />
      </div>
    </template>

    <ShareResultBar :module="module" :result="data" />
    <div v-if="err" class="error-box">{{ err }}</div>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, reactive, computed, watch } from 'vue';
import { apiPost } from '../utils/api.js';
import BottomSelect from '../components/BottomSelect.vue';
import LayerList from '../components/LayerList.vue';
import AdUnlock from '../components/AdUnlock.vue';
import AdSlot from '../components/AdSlot.vue';
import AnnotationPanel from '../components/AnnotationPanel.vue';
import TermHelp from '../components/TermHelp.vue';
import XiangDiagram from '../components/XiangDiagram.vue';
import EssayBody from '../components/EssayBody.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import { tierClass as tc } from '../utils/tier.js';
const props = defineProps({ module: String, hideTitle: Boolean });
const CFG = {
  meihua: { title: '梅花易数' }, number: { title: '号码测评' },
  shengxiao: { title: '生肖流年' }, mole: { title: '痣相解读' },
  face: { title: '五官面相' }, palm: { title: '手纹手相' }, blood: { title: '血型性格' },
};
const cfg = computed(() => CFG[props.module] || { title: '传统文化学习查阅' });
const commendLevel = s => String(s || '').startsWith('首选') ? 'top' : String(s || '').startsWith('上选') ? 'up' : String(s || '').startsWith('平选') ? 'mid' : 'weak';
const commendParts = s => { const [tag, ...rest] = String(s || '').split(' · '); return { tag, text: rest.join(' · ') }; };
const year = new Date().getFullYear();
const trigramOptions = ['乾','兑','离','震','巽','坎','艮','坤'].map(t => ({ value: t, label: t }));
const faceAreas = { 额头:1, 眉:1, 眼:1, 鼻:1, 口周:1, 下巴:1, 颧:1, 耳:1 };
const bodyParts = { 颈部:1, 肩背:1, 手臂:1, 手掌:1, 胸腹:1, 腰臀:1, 腿部:1, 足部:1 };
const faceFeatures = ['眉','眼','鼻','耳','口','额','颧','下巴'];
const palmLines = ['生命线','智慧线','感情线','事业线','婚姻线','太阳线'];
const bloodTypes = ['A','B','O','AB'];
const signOptions = ['白羊座','金牛座','双子座','巨蟹座','狮子座','处女座','天秤座','天蝎座','射手座','摩羯座','水瓶座','双鱼座'].map(s => ({ value: s, label: s }));
const mf = reactive({ method: 'time', time: localDT(new Date()), numbers: '3,5,2', text: '清明', upper: '乾', lower: '坤', movingPos: 2 });
const nf = reactive({ type: 'phone', number: '' });
const sf = reactive({ birthYear: 1996, zodiac: '', year });
const mf2 = reactive({ area: '额头', part: '' });
const xf = reactive({
  feature: '眉', line: '生命线', blood: 'A', sign: '',
  fingers: ['簸箕','斗','簸箕','簸箕','簸箕','簸箕','斗','簸箕','簸箕','簸箕'],
});
const palmTab = ref('line');
const douCount = computed(() => xf.fingers.filter(f => f === '斗').length);
function toggleFinger(i) { xf.fingers[i] = xf.fingers[i] === '斗' ? '簸箕' : '斗'; }
const data = ref(null), loading = ref(false), err = ref('');
// 同一组件在多个模块路由间复用，切换模块时清空旧结果与标题态
watch(() => props.module, () => { data.value = null; err.value = ''; loading.value = false; });
const fieldLore = computed(() => {
  const seen = new Map();
  for (const s of data.value?.segments || []) {
    if (s.origin && !seen.has(s.field)) seen.set(s.field, { name: s.field, origin: s.origin, reading: s.reading });
  }
  return [...seen.values()];
});
function localDT(d) { const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
async function run(mod) {
  if (loading.value) return;
  loading.value = true; err.value = ''; data.value = null;
  try {
    let payload;
    if (mod === 'meihua') {
      payload = { ...mf, time: mf.time ? new Date(mf.time).toISOString() : undefined };
      if (mf.method === 'number') payload.numbers = mf.numbers;
    } else if (mod === 'number') payload = { ...nf };
    else if (mod === 'shengxiao') payload = { birthYear: sf.birthYear, zodiac: sf.zodiac, year: sf.year };
    else if (mod === 'mole') payload = { area: mf2.area, part: mf2.part };
    else if (mod === 'face') payload = { feature: xf.feature };
    else if (mod === 'palm') payload = palmTab.value === 'finger' ? { fingers: [...xf.fingers] } : { line: xf.line };
    else if (mod === 'blood') payload = { blood: xf.blood, sign: xf.sign };
    const endpoint = { meihua: 'meihua/cast', number: 'number/score', shengxiao: 'shengxiao/year', mole: 'mole/interpret', face: 'face/interpret', palm: 'palm/interpret', blood: 'blood/interpret' }[mod];
    data.value = await apiPost(`/api/${endpoint}`, payload);
  } catch (e) { err.value = e.message; }
  finally { loading.value = false; }
}
</script>
<style scoped>
.split-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }
.split-part { border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; background: var(--paper); }
.split-part.is-main { border-width: 2px; }
.split-part.tier-ok { border-left: 3px solid var(--ok); }
.split-part.tier-mid { border-left: 3px solid var(--warn); }
.split-part.tier-weak { border-left: 3px solid var(--weak); }
.split-digits { font-size: 22px; font-weight: 700; letter-spacing: 2px; margin: 8px 0 4px; }
.split-title { font-size: 13px; font-weight: 600; margin-bottom: 4px; }
.split-part .muted { font-size: 12px; line-height: 1.6; }
.principle-item { padding: 8px 0; border-bottom: 1px dashed var(--line); }
.principle-item:last-child { border-bottom: 0; padding-bottom: 0; }
.principle-item b { font-size: 13px; }
.principle-item .muted { font-size: 12px; line-height: 1.7; margin-top: 3px; }
/* 诗曰与分项解读折叠 */
.num-lore { margin-top: 8px; border-top: 1px dashed var(--line); padding-top: 6px; }
.num-lore summary { cursor: pointer; font-size: 12px; font-weight: 600; color: var(--accent); padding: 2px 0; }
.num-verse { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 13px; line-height: 1.8; color: var(--ink); margin: 4px 0 6px; }
.num-lore-row { display: flex; gap: 8px; align-items: baseline; font-size: 12px; line-height: 1.6; padding: 3px 0; }
.num-lore-row b { flex: none; color: var(--ink); }
.num-lore-row span { color: var(--ink-2); }
.num-lore-item { padding: 6px 0; border-bottom: 1px dashed var(--line); }
.num-lore-item:last-child { border-bottom: 0; }
.num-lore-item b { font-size: 13px; }
.num-lore-item .muted { font-size: 12px; line-height: 1.65; margin-top: 2px; }
</style>
