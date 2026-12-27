<template>
  <DramaRitual
    :acts="acts"
    :act="act"
    seal="数理"
    :show-next="act < acts.length - 1"
    :next-label="act === 2 ? '就是它，揭晓 →' : '下一幕 →'"
    done-label="揭晓"
    @next="act += 1"
    @done="act = acts.length - 1"
  >
    <template #stage="{ index }">
      <template v-if="index === 1">
        <div class="ml-formula fx-breathe">{{ TAIJI }}</div>
        <p class="dr-notice">例：心里想着 47，便算 4 + 7 = 11，再算 47 − 11 = 36</p>
      </template>

      <template v-else-if="index === 2">
        <div class="ml-grid">
          <div v-for="c in cells" :key="c.n" class="ml-cell">
            <span class="ml-num">{{ c.n }}</span>
            <span class="ml-sym">{{ c.sym }}</span>
          </div>
        </div>
        <p class="dr-notice">在阵中找到你算出的得数，记住它旁边的符号 · 不必说出来</p>
      </template>

      <template v-else-if="index === 3">
        <div class="dr-reveal-box fx-pop">
          <div style="font-size:42px;line-height:1.3;color:var(--accent)">{{ TAIJI }}</div>
          <b>你看到的，是「归心」</b>
          <div class="muted" style="margin-top:6px">无论你最初想的是哪一个两位数，最终落到的符号，都是这一枚。</div>
        </div>
        <p class="dr-notice" style="margin-top:10px">数有定数，心无定心 · 此局只留一刻「被算准」的戏趣</p>
      </template>
    </template>

    <template #after="{ index }">
      <template v-if="index === 3">
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="act = 0">再来一局</button>
          <button class="btn ghost sm" style="width:100%;margin-top:8px" @click="secret = !secret">
            {{ secret ? '收起数理说明' : '机关在哪里？' }}
          </button>
        </div>
        <div v-if="secret" class="dr-secret">
          数学锁定：设两位数为 10a + b，减去十位与个位之和 (a + b)，得 9a，必定是 9 的倍数。阵中凡是 9 的倍数都配同一枚「☯ 归心」，且每行错列排布，让这些格子分散在各方而不显于行列，于是看似随手一指，其实早已被算术锁死。
        </div>
      </template>
    </template>
  </DramaRitual>
</template>
<script setup>
import { ref } from 'vue';
import DramaRitual from '../DramaRitual.vue';
import { TAIJI, BAGUA } from '../../config/symbols.js';

const acts = [
  { title: '入场 · 定数', line: '心中默想一个两位数，十至九十九之间', sub: '不须说出，也不须输入', curtain: '定数' },
  { title: '演算 · 归约', line: '把十位与个位相加，再用原数减去这个和', sub: '得数记住就好，不必报出来', curtain: '归约' },
  { title: '洛书 · 寻符', line: '在符号阵里，找到得数旁边那一枚符号', sub: '看清它，敲空格键揭晓', curtain: '寻符' },
  { title: '揭晓 · 归心', line: '数有定数，一念归心', sub: '此局只留一刻戏趣，不为预测', curtain: '归心' },
];

// 每行 9 个连续数做循环错位，使 9 的倍数分散到不同行列，不露整齐一列
const OTHER_SYMS = BAGUA.map(b => b.sym);
const cells = [];
for (let row = 0; row < 11; row++) {
  const nums = [];
  for (let k = 0; k < 9; k++) nums.push(row * 9 + k + 1);
  const shift = (row * 4) % 9;
  const rotated = nums.slice(shift).concat(nums.slice(0, shift));
  for (const n of rotated) {
    const nine = n % 9 === 0;
    cells.push({ n, sym: nine ? TAIJI : OTHER_SYMS[(n * 7 + (n % 5)) % OTHER_SYMS.length] });
  }
}
const act = ref(0);
const secret = ref(false);
</script>
<style scoped>
.ml-formula { font-size: 62px; color: var(--gold); line-height: 1.3; }
.ml-grid {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 2px;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid rgba(154, 123, 79, .38);
  background: rgba(154, 123, 79, .06);
}
.ml-cell {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 34px; border-radius: 4px;
  background: var(--paper-2);
  border: 1px solid rgba(154, 123, 79, .18);
}
.ml-num { font-size: 10px; color: var(--ink-2); line-height: 1.2; }
.ml-sym { font-size: 14px; color: var(--ink); line-height: 1.25; }
html[data-color-theme="zhiming-dark"] .ml-cell { background: #2c1c17; }
@media (max-width: 420px) {
  .ml-cell { min-height: 30px; }
  .ml-num { font-size: 9px; }
  .ml-sym { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .ml-formula { animation: none !important; }
}
</style>
