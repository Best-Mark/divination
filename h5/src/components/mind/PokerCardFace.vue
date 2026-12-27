<template>
  <!-- 复古版画扑克牌面：公有领域英式画牌（CC0，Dmitry Fomin 绘），两局共用同一套牌 -->
  <div class="pc-card">
    <img :src="src" :alt="`${rank}${suit}`" draggable="false" />
  </div>
</template>
<script setup>
import { computed } from 'vue';

const SUIT_CODE = { '♥': 'H', '♣': 'C', '♠': 'S', '♦': 'D' };
const CARDS = import.meta.glob('../../assets/poker/*.png', { eager: true, import: 'default' });

const props = defineProps({
  rank: { type: String, required: true },
  suit: { type: String, required: true },
});

const src = computed(() => {
  const code = `${props.rank}${SUIT_CODE[props.suit] || ''}`;
  return CARDS[`../../assets/poker/${code}.png`] || '';
});
</script>
<style scoped>
.pc-card {
  width: 100%; height: 142px;
  border-radius: 8px; overflow: hidden;
  background: #fff;
  box-shadow: var(--shadow), inset 0 0 0 1px rgba(154, 123, 79, .35);
}
.pc-card img { display: block; width: 100%; height: 100%; object-fit: contain; }
@media (max-width: 420px) {
  .pc-card { height: 122px; }
}
</style>
