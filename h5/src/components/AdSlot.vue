<template>
  <div v-show="visible" class="ad-slot" :class="'ad-slot-' + type" ref="box" />
</template>
<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { AD_TYPES, getAdProvider, mountAdSlot } from '../utils/adReward.js';

// 展示类广告位（横幅 / 信息流）：仅展示，不发放任何权益
// 无真实广告适配器或未配置广告位时零渲染，不影响任何页面布局
const props = defineProps({
  type: { type: String, default: AD_TYPES.BANNER },
  unitKey: { type: String, default: '' },
});
const provider = getAdProvider();
const box = ref(null), visible = ref(false);
let dispose = null;

onMounted(async () => {
  if (!provider || !provider.supports(props.type)) return;
  const hasMount = props.type === AD_TYPES.BANNER ? !!provider.mountBanner : !!provider.mountFeed;
  const hasShow = props.type === AD_TYPES.BANNER ? !!provider.showBanner : !!provider.showFeed;
  if (!hasMount && !hasShow) return;
  await nextTick();
  const cleanup = await mountAdSlot(provider, props.type, box.value, { unitKey: props.unitKey });
  if (typeof cleanup === 'function') {
    dispose = cleanup;
    if (hasMount) visible.value = true;
  } else if (hasMount && box.value && box.value.childNodes.length) {
    visible.value = true;
  }
});
onUnmounted(() => { if (typeof dispose === 'function') dispose(); });
</script>
<style scoped>
.ad-slot { width: 100%; min-height: 40px; margin: 12px 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.ad-slot > * { max-width: 100%; }
@media (min-width: 1024px) {
  .ad-slot { max-width: 728px; margin-left: auto; margin-right: auto; }
}
</style>
