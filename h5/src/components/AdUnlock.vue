<template>
  <div>
    <slot v-if="unlocked" />
    <div v-else class="card ad-unlock">
      <div class="row ad-head">
        <span class="ad-ico">📖</span>
        <div style="flex:1;min-width:0">
          <b style="font-size:14px">{{ title }}</b>
          <div class="muted" style="font-size:12px;margin-top:2px">{{ desc }}</div>
        </div>
      </div>
      <button class="btn primary block fx-tap" style="margin-top:12px" :disabled="busy" @click="open">
        {{ busy ? '准备中…' : cta }}
      </button>
      <div v-if="hint" class="ad-hint">{{ hint }}</div>
      <div class="muted ad-note">解锁的是传统文化注解内容，排盘结果、参考分与签等始终免费</div>
    </div>

    <div v-if="showModal" class="sheet-mask" @click.self="close">
      <div class="sheet ad-sheet">
        <div class="sheet-hd"><span>文化短片</span><button class="btn sm ghost" @click="close">关闭</button></div>
        <div class="ad-card fx-stage">
          <div class="ad-card-ico">{{ ad.ico }}</div>
          <b>{{ ad.title }}</b>
          <p class="muted" style="font-size:13px;line-height:1.7;margin:8px 0 0">{{ ad.text }}</p>
        </div>
        <div class="muted" style="text-align:center;font-size:12px;margin:12px 0">{{ countdown > 0 ? `${countdown} 秒后可领取` : '已可领取' }}</div>
        <button class="btn primary block fx-tap" :disabled="countdown > 0" @click="claim">领取并解锁 →</button>
        <div class="muted ad-note">完整观看后可免费解锁传统文化注解内容</div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onUnmounted } from 'vue';
import { isUnlocked, markUnlocked, getAdProvider, requestRewardAd, rewardCtaText } from '../utils/adReward.js';

const props = defineProps({
  unlockKey: { type: String, required: true },
  title: { type: String, default: '进阶注解包' },
  desc: { type: String, default: '解锁更完整的传统注解与引文对照' },
});
const provider = getAdProvider();
const cta = rewardCtaText(provider);
const unlocked = ref(isUnlocked(props.unlockKey));
const showModal = ref(false), busy = ref(false), countdown = ref(0), hint = ref('');
const ad = ref({ ico: '📜', title: '传统文化小知识', text: '' });
const ADS = [
  { ico: '📜', title: '什么是「卦辞」', text: '卦辞是古人概括一卦主旨的短句，相当于全卦的提纲。读卦时先看卦辞，再看爻辞，就有个总的脉络。' },
  { ico: '🌿', title: '「彖传」在讲什么', text: '彖传是后世对卦辞的解释，多从卦象与卦德入手，帮助理解一卦为何得名、主旨从何而来。' },
  { ico: '🔔', title: '「象传」的两层意思', text: '象传分大象与小象：大象论整卦的卦象，小象逐爻解释。古人借它把自然意象与人事提醒联系起来。' },
  { ico: '🪶', title: '爻辞怎么读', text: '爻辞是每一爻下的文辞，传统上按初、二、三、四、五、上的顺序读，配合位置与变化参看。' },
];
let timer = null;
onUnmounted(() => clearInterval(timer));

function open() {
  if (busy.value) return;
  hint.value = '';
  if (provider) {
    busy.value = true;
    requestRewardAd(provider).then(ok => {
      if (ok) grant();
      else hint.value = '广告暂时不可用，请稍后再试';
    }).finally(() => { busy.value = false; });
    return;
  }
  ad.value = ADS[Math.floor(Math.random() * ADS.length)];
  countdown.value = 5;
  showModal.value = true;
  clearInterval(timer);
  timer = setInterval(() => { if (countdown.value > 0) countdown.value--; else clearInterval(timer); }, 1000);
}
function close() { showModal.value = false; clearInterval(timer); }
function claim() { if (countdown.value > 0) return; grant(); close(); }
function grant() { markUnlocked(props.unlockKey); unlocked.value = true; }
</script>
<style scoped>
.ad-unlock { border:1px dashed var(--gold); background:#fdf9f0; }
.ad-head { align-items:center; gap:10px; }
.ad-ico { font-size:26px; flex:none; }
.ad-card { gap:2px; }
.ad-card-ico { font-size:40px; }
.ad-hint { font-size:12px; color:var(--warn); text-align:center; margin-top:8px; }
.ad-note { font-size:11px; text-align:center; margin-top:8px; }
</style>
