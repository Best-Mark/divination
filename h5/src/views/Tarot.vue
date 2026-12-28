<template>
  <div class="page page-tarot zm-scroll-head">
    <MysticAtlas variant="moon" :size="300" :spin="false" class="zm-atlas-stage" />
    <div class="zm-scroll-rule">ARCANA · 图像解读</div>
    <div class="page-title">塔罗牌 · 图像解读 <span class="zm-seal">观象</span></div>
    <div class="tip" style="margin-top:0">
      塔罗是西方民俗文化中的图像解读游戏。静心想着一个念头，选牌阵、洗牌、翻牌，借一张牌面文字回看当下。
    </div>

    <div class="card">
      <div class="field">
        <label>选择牌阵</label>
        <div class="row">
          <button v-for="s in spreads" :key="s.key" class="chip fx-tap" :class="{ active: spread === s.key }" @click="spread = s.key; reset()">{{ s.name }} · {{ s.count }}张</button>
        </div>
        <div v-if="currentSpread" class="muted" style="font-size:12px;margin-top:6px">{{ currentSpread.focus }}</div>
      </div>
      <div class="field">
        <label>此刻的心念（可选，帮助静心）</label>
        <input v-model="question" class="input" placeholder="如：这段时间该怎样安排节奏" />
      </div>
      <div class="field" style="margin-bottom:0">
        <label>静心数字（选填，同一数字可复现同一牌阵）</label>
        <input v-model="seedInput" type="number" class="input" placeholder="如 2026，留空则随抽随变" />
      </div>
    </div>

    <!-- 洗牌 / 翻牌舞台 -->
    <div v-if="stage === 'idle'" class="fx-stage">
      <div class="deck">
        <div class="mini-card fx-float" style="--i:0"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
        <div class="mini-card fx-float" style="--i:1;animation-delay:.4s"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
        <div class="mini-card fx-float" style="--i:2;animation-delay:.8s"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
      </div>
      <button class="btn primary fx-tap fx-glow" style="margin-top:18px;min-width:180px" @click="shuffle">洗牌并揭晓 →</button>
    </div>

    <div v-else-if="stage === 'shuffling'" class="fx-stage fx-focus">
      <div class="deck">
        <div class="mini-card fx-shuffle" style="--i:0"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
        <div class="mini-card fx-shuffle" style="--i:1;animation-delay:.1s"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
        <div class="mini-card fx-shuffle" style="--i:2;animation-delay:.2s"><MysticAtlas variant="sigil" :size="54" :spin="false" /></div>
      </div>
      <div style="margin-top:14px;font-weight:700">洗牌凝神中…</div>
      <div class="muted">把念头轻轻放在牌面上</div>
    </div>

    <template v-else>
      <div class="row" style="justify-content:space-between;align-items:center;margin:10px 0">
        <span class="fx-badge">{{ data.spreadName }}</span>
        <span><span class="tag" :class="tc(data.tier)">{{ data.tier }}</span> <span class="muted" style="font-size:12px">{{ data.scoreNote }}</span></span>
      </div>
      <div class="fx-stagger tarot-grid" :class="{ 'single-grid': data.cards.length === 1, 'multi-grid': data.cards.length >= 5 }">
        <div v-for="(c, i) in data.cards" :key="i" class="fx-card" :class="{ flipped: flipped[i] }" :style="'--d:' + (i * .18) + 's'" @click="flip(i)">
          <div class="fx-card-inner">
            <div class="fx-face tarot-back zm-arch fx-tap" title="点击翻牌">
              <MysticAtlas variant="sigil" :size="96" :spin="false" class="ma-card-sigil" />
              <div style="font-size:12px;margin-top:6px;color:#d8c39d">点此翻开</div>
            </div>
            <div class="fx-face back tarot-front zm-arch">
              <div class="fx-badge">{{ c.position }}</div>
              <div style="font-size:40px;margin-top:8px">{{ c.symbol }}</div>
              <div style="font-size:17px;font-weight:700">{{ c.name }}</div>
              <div class="muted" style="font-size:11px">{{ c.en }} · {{ c.reversed ? '逆位' : '正位' }}</div>
              <div class="row tarot-tags" style="justify-content:center">
                <span v-for="(k, j) in c.keywords" :key="j" class="tag">{{ k }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="muted" style="font-size:12px;text-align:center;margin:8px 0 14px">点按牌面可翻面 / 合上</div>

      <div v-for="(c, i) in data.cards" :key="'t'+i" class="card fx-pop" v-show="flipped[i]">
        <div class="row" style="justify-content:space-between;align-items:center">
          <b>{{ c.position }} · {{ c.name }}（{{ c.reversed ? '逆位' : '正位' }}）</b>
          <span class="muted" style="font-size:12px">{{ c.num }}</span>
        </div>
        <div class="tip" style="margin:8px 0 0">{{ c.text }}</div>
        <EssayBody :essay="c.essay" />
      </div>

      <div v-if="data.relationSummary" class="card fx-pop">
        <div class="section-title" style="margin-top:0">牌间关系 · 合参</div>
        <div class="muted" style="font-size:12px">{{ data.spreadFocus }}</div>
        <p style="margin:8px 0 0;font-size:13px;line-height:1.75">{{ data.relationSummary }}</p>
        <div class="row" style="margin-top:10px;align-items:flex-start">
          <button v-for="(r, i) in shownRelations" :key="i" class="chip" :class="{ active: relSel === i }" @click="relSel = relSel === i ? -1 : i">{{ r.type }} · {{ r.pair }}</button>
        </div>
        <div v-if="relSel >= 0 && shownRelations[relSel]" class="tip" style="margin-top:10px">
          <b>{{ shownRelations[relSel].positions.join(' × ') }}</b> · {{ shownRelations[relSel].text }}
        </div>
        <button v-if="data.relations.length > 6" class="btn sm" style="margin-top:8px" @click="showAllRelations = !showAllRelations">{{ showAllRelations ? '收起关系' : '展开全部 ' + data.relations.length + ' 条关系' }}</button>
        <div class="muted" style="font-size:11px;margin-top:10px">牌阵指纹 {{ data.digest }} · 同一静心数字与牌阵可复现；关系为传统牌意并置参照，不作单点断言。</div>
      </div>

      <div v-if="data.methodPlain" class="card">
        <div class="section-title" style="margin-top:0;display:flex;align-items:center;justify-content:space-between">方法与白话释义 <span class="zm-seal">明法</span></div>
        <button class="btn sm" @click="mpOpen = !mpOpen">{{ mpOpen ? '收起白话释义' : '展开白话释义（' + data.methodPlain.readings.length + ' 条）' }}</button>
        <MethodPlainPanel v-if="mpOpen" :data="data.methodPlain" style="margin-top:10px" />
      </div>
      <ShareResultBar module="tarot" :result="data" />
      <button class="btn primary block fx-tap" style="margin-top:12px" @click="reset">重新洗牌</button>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" label="牌面揭晓" :hold="760" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import EssayBody from '../components/EssayBody.vue';
import MethodPlainPanel from '../components/MethodPlainPanel.vue';
import MysticAtlas from '../components/MysticAtlas.vue';
import DramaRitual from '../components/DramaRitual.vue';

const fallbackSpreads = [
  { key: 'single', name: '单张指引', count: 1, focus: '只取一张，把注意力收回到此刻最值得看的一处。' },
  { key: 'three', name: '三张牌阵', count: 3, focus: '沿「来处—此刻—去处」看一条线索，适合理清阶段节奏。' },
];
const spreads = ref(fallbackSpreads);
const spread = ref('single');
const question = ref('');
const seedInput = ref('');
const stage = ref('idle');
const veilPlaying = ref(false);
const data = ref(null);
const flipped = reactive([]);
const err = ref('');
const relSel = ref(-1);
const showAllRelations = ref(false);
const mpOpen = ref(false);
const currentSpread = computed(() => spreads.value.find(s => s.key === spread.value) || spreads.value[0]);
const shownRelations = computed(() => {
  const list = data.value?.relations || [];
  return showAllRelations.value ? list : list.slice(0, 6);
});
let timer = null;
onMounted(async () => {
  try {
    const r = await apiGet('/api/meta/tarot');
    if (Array.isArray(r?.spreads) && r.spreads.length) spreads.value = r.spreads;
  } catch {}
});
onUnmounted(() => clearTimeout(timer));

function reset() { stage.value = 'idle'; veilPlaying.value = false; data.value = null; flipped.length = 0; err.value = ''; relSel.value = -1; showAllRelations.value = false; mpOpen.value = false; }
function flip(i) { flipped[i] = !flipped[i]; }
async function shuffle() {
  stage.value = 'shuffling'; err.value = '';
  timer = setTimeout(async () => {
    try {
      const payload = { spread: spread.value, question: question.value, save: false };
      if (seedInput.value !== '') payload.seed = Number(seedInput.value);
      data.value = await apiPost('/api/tarot/cast', payload);
      flipped.splice(0, flipped.length, ...data.value.cards.map(() => false));
      stage.value = 'done';
      veilPlaying.value = true;
      // 依次自动翻开，制造揭晓节奏
      data.value.cards.forEach((_, i) => {
        setTimeout(() => { flipped[i] = true; }, 260 + i * 420);
      });
    } catch (e) { stage.value = 'idle'; err.value = e.message; }
  }, 1400);
}
</script>
<style scoped>
.deck { position:relative; height:116px; width:140px; display:flex; align-items:center; justify-content:center; }
.mini-card { --ma-line: #f2e3c8; --ma-red: #f2e3c8; position:absolute; width:78px; height:110px; border-radius:10px; background:linear-gradient(160deg,#a63a2a,#7d281b); border:2px solid var(--gold); color:#f6e7c8; font-size:38px; display:flex; align-items:center; justify-content:center; box-shadow:var(--shadow); }
.tarot-back { --ma-line: #d9b86e; --ma-red: #c04734; }
html[data-color-theme="zhiming-light"] .tarot-back { --ma-line: #a88446; --ma-red: #a83226; }
.ma-card-sigil { display:block; margin:0 auto; }
.mini-card:nth-child(2){ transform:rotate(9deg); } .mini-card:nth-child(3){ transform:rotate(-9deg); }
.tarot-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:0 0 8px; }
.tarot-grid.single-grid { grid-template-columns:minmax(0,190px); justify-content:center; }
.tarot-grid.multi-grid { grid-template-columns:repeat(auto-fit,minmax(96px,1fr)); }
.fx-card { cursor:pointer; }
/* 牌面固定高度 + 固定槽位：关键词一行或两行都不推挤徽标、牌名与图案，五张牌严格齐平 */
.fx-card-inner { height:196px; }
.tarot-back, .tarot-front {
  height:196px; min-height:196px; padding:12px 8px 10px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;
}
.tarot-front { justify-content:flex-start; }
.tarot-front .fx-badge { flex:none; }
.tarot-front > div:nth-child(2) { flex:none; height:46px; line-height:46px; font-size:36px; margin-top:6px; }
.tarot-front > div:nth-child(3) { flex:none; margin-top:2px; }
.tarot-front > div:nth-child(4) { flex:none; }
.tarot-front .tarot-tags { flex:none; margin-top:auto; height:50px; row-gap:4px; align-content:center; align-items:flex-start; }
.tarot-front .muted { color: #d8c39d; }
.tarot-front .tag { background: rgba(207,165,91,.14); border-color: rgba(207,165,91,.35); color: #f3e3c4; }
</style>
