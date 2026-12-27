<template>
  <div v-if="failed" class="heal-boundary card">
    <div class="heal-seal">易</div>
    <div class="section-title">此页暂时未能展开</div>
    <p class="muted heal-msg">{{ message }}</p>
    <div class="row" style="justify-content:center;gap:8px">
      <button class="btn primary" :disabled="retrying" @click="retry">{{ retrying ? '正在恢复…' : '重新展开' }}</button>
      <router-link to="/" class="btn" @click="reset">返回首页</router-link>
    </div>
    <div class="tip">其余功能照常可用，您也可稍后重试。</div>
  </div>
  <component :is="comp" v-else :key="routeKey + ':' + attempt" />
</template>
<script setup>
import { ref, watch, nextTick, onErrorCaptured } from 'vue';
import { reportHeal } from '../utils/selfHeal.js';

const props = defineProps({
  comp: { type: [Object, Function], default: null },
  routeKey: { type: String, default: '' },
});
const failed = ref(false);
const message = ref('');
const attempt = ref(0);
const retrying = ref(false);

function reset() { failed.value = false; message.value = ''; }

watch(() => props.routeKey, () => { reset(); attempt.value = 0; });

onErrorCaptured((err, instance, info) => {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err || '未知异常');
  failed.value = true;
  message.value = msg.slice(0, 180);
  reportHeal('runtime', `${props.routeKey || '当前页'} · ${info || 'render'} · ${msg}`,
    '已隔离单页异常，可重试或返回首页', true, 'boundary');
  return false;
});

async function retry() {
  if (retrying.value) return;
  retrying.value = true;
  reset();
  attempt.value += 1;
  await nextTick();
  retrying.value = false;
}
</script>
<style scoped>
.heal-boundary { padding: 28px 18px; text-align: center; margin: 12px 0; }
.heal-seal { width: 44px; height: 44px; line-height: 44px; margin: 0 auto 10px; border-radius: 50%; border: 1px solid var(--line); color: var(--accent); font-family: serif; font-size: 20px; }
.heal-msg { font-size: 12px; word-break: break-all; margin: 8px 0 14px; }
</style>
