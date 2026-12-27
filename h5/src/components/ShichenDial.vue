<template>
  <div class="sc-dial-wrap">
    <div class="sc-dial">
      <div class="sc-dial-halo fx-breathe-ring"></div>
      <div class="sc-dial-ring sc-ring-outer"></div>
      <div class="sc-dial-ring sc-ring-inner"></div>
      <div class="sc-dial-cross"></div>
      <!-- 十二地支环：子午卯酉为四正，朱砂加重 -->
      <button v-for="(b, i) in branches" :key="b.branch"
        class="sc-node" :class="{ zheng: b.zheng, on: active === i }"
        :style="posOf(i)"
        @click="$emit('select', i)">
        <b>{{ b.branch }}</b>
        <small>{{ b.shengxiao }}</small>
      </button>
      <!-- 中心太极与当前选中时辰 -->
      <div class="sc-dial-core">
        <div class="sc-core-inner fx-breathe">
          <span class="sc-taiji fx-taiji-spin">☯</span>
          <template v-if="current">
            <b>{{ current.branch }}时</b>
            <small>{{ current.gz }} · {{ current.alias }}</small>
            <small>{{ current.time }}</small>
          </template>
        </div>
      </div>
    </div>
    <div class="muted" style="font-size:11px;text-align:center;margin-top:8px">
      四正位「子午卯酉」以朱砂标出 · 点地支可看该时辰宜忌与方位
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({
  shichen: { type: Array, default: () => [] },
  active: { type: Number, default: -1 },
});
defineEmits(['select']);
const branches = computed(() => props.shichen || []);
const current = computed(() => props.active >= 0 ? branches.value[props.active] : null);
// 子时在正上，顺时针每支 30°，用三角函数定位（半径百分比，兼容老 WebView）
function posOf(i) {
  const deg = (i * 30 - 90) * Math.PI / 180;
  const r = 39;
  const x = 50 + r * Math.cos(deg);
  const y = 50 + r * Math.sin(deg);
  return { left: x.toFixed(2) + '%', top: y.toFixed(2) + '%' };
}
</script>
<style scoped>
.sc-dial-wrap { display: flex; flex-direction: column; align-items: center; margin: 4px 0 12px; }
.sc-dial { position: relative; width: 248px; height: 248px; max-width: 100%; border-radius: 50%;
  background: radial-gradient(circle at 50% 46%, #fbf6ea 0%, #f3e9d4 62%, #eadcc0 100%);
  border: 2px solid var(--gold); box-shadow: inset 0 0 0 5px rgba(154,123,79,.15), 0 4px 18px rgba(43,38,32,.1); }
.sc-dial-halo { position: absolute; top: 22%; left: 22%; right: 22%; bottom: 22%; border-radius: 50%; background: radial-gradient(circle, rgba(166,58,42,.14), transparent 70%); pointer-events: none; }
.sc-dial-ring { position: absolute; border-radius: 50%; pointer-events: none; }
.sc-ring-outer { top: 7%; left: 7%; right: 7%; bottom: 7%; border: 1px solid rgba(154,123,79,.45); }
.sc-ring-inner { top: 25%; left: 25%; right: 25%; bottom: 25%; border: 1px dashed rgba(154,123,79,.55); }
.sc-dial-cross { position: absolute; top: 25%; left: 50%; width: 1px; height: 50%; background: rgba(154,123,79,.22); transform: translateX(-50%); pointer-events: none; }
.sc-dial-cross::after { content: ''; position: absolute; top: 50%; left: -100px; width: 200px; height: 1px; background: rgba(154,123,79,.22); }
.sc-node { position: absolute; transform: translate(-50%, -50%); width: 38px; height: 38px; border-radius: 50%;
  border: 1px solid rgba(154,123,79,.35); background: var(--paper-2); color: var(--ink);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; line-height: 1.15; padding: 0; }
.sc-node b { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 15px; }
.sc-node small { font-size: 9px; color: var(--ink-2); }
.sc-node.zheng { border-color: var(--accent); background: #fbf0ec; box-shadow: inset 0 0 0 1px rgba(166,58,42,.35); }
.sc-node.zheng b { color: var(--accent); font-size: 17px; }
.sc-node.on { background: var(--accent); border-color: var(--accent); color: #fff; box-shadow: 0 2px 8px rgba(166,58,42,.3); }
.sc-node.on b, .sc-node.on small { color: #fff; }
.sc-dial-core { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 96px; height: 96px; border-radius: 50%;
  background: var(--paper-2); border: 1px solid var(--gold); box-shadow: 0 1px 6px rgba(43,38,32,.08);
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; line-height: 1.3; }
.sc-core-inner { width: 100%; height: 100%; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.sc-taiji { font-size: 20px; color: var(--accent); line-height: 1; margin-bottom: 2px; }
.sc-dial-core b { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 14px; }
.sc-dial-core small { font-size: 9px; color: var(--ink-2); }
@media (max-width: 340px) { .sc-dial { width: 224px; height: 224px; } .sc-dial-core { width: 86px; height: 86px; } }
</style>
