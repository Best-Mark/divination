<template>
  <!-- 戏剧仪式舞台：逐幕布幕、鎏金掠线、悬念停顿、空格/点击推进 -->
  <div v-if="mode === 'stage'" class="drama-rite" :class="{ compact, parting }" :key="'act-' + act">
    <!-- 布幕层：每一幕开场合拢再向两侧徐徐拉开，露出幕中内容 -->
    <div class="dr-curtain" aria-hidden="true">
      <div class="dr-panel dr-panel-l"></div>
      <div class="dr-panel dr-panel-r"></div>
      <div class="dr-seam"></div>
      <div class="dr-sweep"></div>
      <div class="dr-sigil">
        <span class="dr-sigil-ring">{{ BAGUA.map(b => b.sym).join('') }}</span>
        <span class="dr-sigil-core">{{ TAIJI }}</span>
      </div>
      <div class="dr-curtain-word">{{ curtainWord }}</div>
    </div>

    <div class="dr-head">
      <div class="dr-meta">
        <span class="dr-seal">{{ seal }}</span>
        <span class="dr-act-no">第 {{ CN_NUM[act] || act + 1 }} 幕 · 共 {{ CN_NUM[acts.length - 1] || acts.length }} 幕</span>
      </div>
      <div class="dr-title">{{ current.title }}</div>
      <div v-if="current.line" class="dr-line">{{ current.line }}</div>
      <div v-if="current.sub" class="dr-sub">{{ current.sub }}</div>
    </div>

    <div class="dr-stage">
      <slot name="stage" :act="current" :index="act">
        <div v-if="current.glyph" class="dr-glyph fx-awaken">{{ current.glyph }}</div>
      </slot>
    </div>

    <div v-if="showNext" class="dr-foot">
      <button class="btn primary fx-tap dr-next" :disabled="busy || locked" @click="advance">
        {{ nextText }}
      </button>
      <div v-if="space" class="dr-hint">或按空格键继续</div>
    </div>
    <slot name="after" :act="current" :index="act" />
  </div>

  <!-- 揭晓布幕：包在结果揭晓瞬间，合幕悬念 → 鎏金掠线 → 拉开见分晓 -->
  <div v-else-if="playing" class="drama-veil" :key="'veil-' + veilKey" aria-hidden="true">
    <div class="dr-panel dr-panel-l"></div>
    <div class="dr-panel dr-panel-r"></div>
    <div class="dr-seam"></div>
    <div class="dr-sweep"></div>
    <div class="dr-veil-word">
      <span class="dr-veil-glyph">{{ TAIJI }}</span>
      <span>{{ label }}</span>
    </div>
  </div>
</template>
<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { TAIJI, BAGUA } from '../config/symbols.js';

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const props = defineProps({
  mode: { type: String, default: 'stage' }, // stage | veil
  acts: { type: Array, default: () => [] },
  act: { type: Number, default: 0 },
  seal: { type: String, default: '问心' },
  busy: { type: Boolean, default: false },
  space: { type: Boolean, default: true },
  showNext: { type: Boolean, default: true },
  nextLabel: { type: String, default: '' },
  doneLabel: { type: String, default: '揭晓' },
  compact: { type: Boolean, default: false },
  playing: { type: Boolean, default: false },
  label: { type: String, default: '天机将显' },
  hold: { type: Number, default: 860 },
});
const emit = defineEmits(['next', 'done']);

const current = computed(() => props.acts[props.act] || {});
const isLast = computed(() => props.act >= props.acts.length - 1);
const nextText = computed(() => props.nextLabel || (isLast.value ? props.doneLabel : '下一幕 →'));
const curtainWord = computed(() => current.value.curtain || current.value.title || '凝神');
const parting = ref(true);
const locked = ref(false);
const veilKey = ref(0);

let partTimer = null;
let veilTimer = null;

function playPart() {
  // 每幕切换先落幕再徐徐拉开，锁 460ms 防连点/空格穿透（防时序问题）
  parting.value = false;
  locked.value = true;
  clearTimeout(partTimer);
  partTimer = setTimeout(() => {
    parting.value = true;
    setTimeout(() => { locked.value = false; }, 260);
  }, 40);
}

function advance() {
  if (props.busy || locked.value) return;
  locked.value = true;
  if (isLast.value) emit('done');
  else emit('next');
  // 父级若同步改 act，watch 会重置；若异步则 460ms 后自解
  clearTimeout(partTimer);
  partTimer = setTimeout(() => { locked.value = false; }, 460);
}

function onKeydown(e) {
  if (!props.space || props.mode !== 'stage' || !props.showNext) return;
  if (e.key !== ' ' && e.code !== 'Space' && e.key !== 'Enter') return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (props.busy || locked.value) return;
  e.preventDefault();
  advance();
}

watch(() => props.act, () => { if (props.mode === 'stage') playPart(); });
watch(() => props.playing, (v) => {
  if (props.mode !== 'veil' || !v) return;
  veilKey.value += 1;
  clearTimeout(veilTimer);
  veilTimer = setTimeout(() => emit('done'), props.hold);
});

onMounted(() => {
  if (props.mode === 'stage') playPart();
  if (props.mode === 'veil' && props.playing) {
    veilKey.value += 1;
    veilTimer = setTimeout(() => emit('done'), props.hold);
  }
  window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
  clearTimeout(partTimer);
  clearTimeout(veilTimer);
  window.removeEventListener('keydown', onKeydown);
});
</script>
