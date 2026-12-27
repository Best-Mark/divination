<template>
  <div class="page page-mind">
    <div class="page-title">心有灵犀 · 问心二局</div>
    <div class="tip" style="margin-top:0">
      六牌问心、一念强迫，两局皆留一刻会心之趣；只作趣味心理互动，不为读心与预测。
    </div>

    <div class="row" style="margin-bottom:14px">
      <button v-for="t in tabs" :key="t.k" class="chip" :class="{ active: tab === t.k }" @click="switchTab(t.k)">{{ t.ico }} {{ t.name }}</button>
    </div>

    <!-- 六牌问心：六牌列阵 → 读心阵盘自动照见 → 取牌亮五张，同屏收束「你的那一张，已不在局中」 -->
    <template v-if="tab === 'mindcard'">
      <DramaRitual
        :acts="mindActs"
        :act="mindAct"
        seal="问心"
        :show-next="mindAct < mindActs.length - 1 && !mindActs[mindAct]?.reading"
        next-label="下一幕 →"
        done-label="揭晓"
        @next="mindAct += 1"
        @done="mindAct = mindActs.length - 1"
      >
        <template #stage="{ index }">
          <template v-if="index === 0">
            <div class="dr-cards">
              <div v-for="(c, i) in mindFirst" :key="c.no" class="dr-card" :class="{ red: c.red }" :style="{ '--d': (i * .06) + 's' }">
                <span class="dr-card-no">第 {{ c.no }} 张</span>
                <span class="dr-card-rank">{{ c.rank }}</span>
                <span class="dr-card-suit">{{ c.suit }}</span>
              </div>
            </div>
            <p class="dr-notice">不要用鼠标点击它 · 只需在心里记住它</p>
          </template>

          <template v-else-if="index === 2">
            <div class="dr-cards dr-cards-five">
              <div v-for="(c, i) in mindSecond" :key="c.no" class="dr-card fx-pop" :class="{ red: c.red }" :style="{ '--d': (i * .08) + 's' }">
                <span class="dr-card-no">第 {{ c.no }} 张</span>
                <span class="dr-card-rank">{{ c.rank }}</span>
                <span class="dr-card-suit">{{ c.suit }}</span>
              </div>
            </div>
            <div class="dr-reveal-box fx-pop">
              <div style="font-size:30px;line-height:1.4;color:var(--accent)">{{ TAIJI }}</div>
              <b>你的那一张，已不在局中</b>
            </div>
            <p class="dr-notice" style="margin-top:10px">问道先问心，心诚方为正 · 此局只留一刻「被看穿」的戏趣</p>
          </template>
        </template>

        <template #after="{ index }">
          <template v-if="index === 2">
            <div class="row" style="margin-top:12px">
              <button class="btn fx-tap" style="flex:1" @click="resetMindCard">再演一次</button>
              <button class="btn primary fx-tap" style="flex:1" @click="switchTab('force')">换个玩法：一念强迫</button>
            </div>
          </template>
        </template>
      </DramaRitual>
    </template>

    <ForceChoose v-else />
  </div>
</template>
<script setup>
import { ref } from 'vue';
import DramaRitual from '../components/DramaRitual.vue';
import ForceChoose from '../components/mind/ForceChoose.vue';
import { TAIJI, POKER_CARDS } from '../config/symbols.js';

const tabs = [
  { k: 'mindcard', name: '六牌问心', ico: '🎭' },
  { k: 'force', name: '一念强迫', ico: '🎯' },
];
const CN_NO = ['一', '二', '三', '四', '五', '六'];
// 两组同为 J/Q/K 且花色交错，具体牌面零重合，默想任意一张都不会出现在第二组
const mindFirst = POKER_CARDS.first.map((c, i) => ({ no: CN_NO[i], ...c }));
const mindSecond = POKER_CARDS.second.map((c, i) => ({ no: CN_NO[i], ...c }));
const mindActs = [
  { title: '六牌列阵', line: '眼前六牌，默想其中一张', sub: '默默的想，不要用手指点它，但要记住它', curtain: '列阵' },
  { title: '读心 · 照念', line: '心念入阵，层层照见……', curtain: '照念', reading: true },
  { title: '取牌 · 看！', line: '看！我取走了——你的那一张！', sub: '落子皆无悔，此刻牌已离阵', curtain: '揭晓' },
];
const tab = ref('mindcard');
const mindAct = ref(0);

function resetMindCard() {
  mindAct.value = 0;
}
function switchTab(k) {
  tab.value = k;
  if (k === 'mindcard') resetMindCard();
}
</script>
