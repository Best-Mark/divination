<template>
  <DramaRitual
    :acts="acts"
    :act="act"
    seal="观心"
    :show-next="act < acts.length - 1"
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

      <template v-else-if="index === 4">
        <div class="dr-reveal-box fx-pop">
          <div style="font-size:30px;line-height:1.4;color:var(--accent)">{{ TAIJI }}</div>
          <b>这些话，几乎对每个人都成立</b>
          <div class="muted" style="margin-top:6px">越是模糊、越留白，人越容易把自己最在意的那件事填进去。</div>
        </div>
        <p class="dr-notice" style="margin-top:10px">问道先问心 · 此局只留一刻「被说中」的戏趣</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 4">
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="act = 0">再观一次</button>
          <button class="btn ghost sm" style="width:100%;margin-top:8px" @click="secret = !secret">
            {{ secret ? '收起手法说明' : '为什么这么准？' }}
          </button>
        </div>
        <div v-if="secret" class="dr-secret">
          冷读术：不靠道具，也不靠预知，只说留白足够大的话——「有一件还没落定的事」「比说出来的多想一层」「想被懂得又不多说」，几乎人人都能对号入座。这种把笼统描述当成精准判断的倾向，叫做巴纳姆效应；越是在心里自己补全细节，越觉得被看穿了。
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
  { title: '揭晓 · 问心', line: '这些话，几乎对每个人都成立', sub: '此局只留一刻戏趣，不为预测', curtain: '问心' },
];
const sigils = [TAIJI, QI_YAO.月.sym, QI_YAO.日.sym];
const act = ref(0);
const secret = ref(false);
</script>
<style scoped>
.cr-sigil { font-size: 60px; color: var(--gold); line-height: 1.3; }
@media (prefers-reduced-motion: reduce) {
  .cr-sigil { animation: none !important; }
}
</style>
