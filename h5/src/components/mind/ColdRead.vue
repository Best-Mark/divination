<template>
  <DramaRitual
    :acts="acts"
    :act="act"
    seal="观心"
    :show-next="act < acts.length - 1 && !acts[act]?.reading"
    :next-label="act === 0 ? '我试着说说 →' : '下一句 →'"
    done-label="揭晓"
    @next="act += 1"
    @done="act = acts.length - 1"
  >
    <template #stage="{ index }">
      <template v-if="index >= 1 && index <= 3">
        <div class="fx-breathe cr-sigil">{{ sigils[index - 1] }}</div>
        <p class="dr-notice">{{ acts[index].sub }}</p>
      </template>

      <template v-else-if="index === 5">
        <div class="dr-reveal-box fx-pop">
          <div style="font-size:30px;line-height:1.4;color:var(--accent)">{{ TAIJI }}</div>
          <b>这些话，几乎对每个人都成立</b>
        </div>
        <p class="dr-notice" style="margin-top:10px">问道先问心 · 此局只留一刻「被说中」的戏趣</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 5">
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="act = 0">再观一次</button>
        </div>
      </template>
    </template>
  </DramaRitual>
</template>
<script setup>
import { ref } from 'vue';
import DramaRitual from '../DramaRitual.vue';
import { TAIJI, QI_YAO } from '../../config/symbols.js';

const acts = [
  { title: '入场 · 悬念', line: '在心里想一个你熟悉的人，或一件近来悬着的事', sub: '不必说出来，只轻轻点头', curtain: '悬念' },
  { title: '观心 · 其一', line: '你心里有一件事，搁了些日子，还没完全落定。', sub: '像不像？心里应一声就好', curtain: '其一' },
  { title: '观心 · 其二', line: '外人看你多半从容，可你心里往往比说出来的，多想了一层。', sub: '不必答，自己知道就好', curtain: '其二' },
  { title: '观心 · 其三', line: '你有时很想被真正懂得，却又不习惯把话一次说尽。', sub: '再回头想想方才那一念', curtain: '其三' },
  { title: '读心 · 照念', line: '心念浮沉，层层照见……', sub: '不必动手，静待天机自显', curtain: '照念', reading: true },
  { title: '揭晓 · 问心', line: '这些话，几乎对每个人都成立', sub: '此局只留一刻戏趣，不为预测', curtain: '问心' },
];
const sigils = [TAIJI, QI_YAO.月.sym, QI_YAO.日.sym];
const act = ref(0);
</script>
<style scoped>
.cr-sigil { font-size: 60px; color: var(--gold); line-height: 1.3; }
@media (prefers-reduced-motion: reduce) {
  .cr-sigil { animation: none !important; }
}
</style>
