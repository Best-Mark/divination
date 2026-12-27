<template>
  <div class="page page-shengxiao">
    <div class="page-title">生肖流年 · 配对</div>
    <div class="row" style="margin-bottom:12px">
      <button class="chip" :class="{ active: tab === 'year' }" @click="switchTab('year')">流年运势</button>
      <button class="chip" :class="{ active: tab === 'match' }" @click="switchTab('match')">生肖配对</button>
    </div>
    <QuickModule v-if="tab === 'year'" module="shengxiao" hide-title />
    <ShengxiaoMatch v-else hide-title />
  </div>
</template>
<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import QuickModule from './QuickModule.vue';
import ShengxiaoMatch from './ShengxiaoMatch.vue';

const route = useRoute();
const router = useRouter();
const tab = ref(route.query.tab === 'match' ? 'match' : 'year');

function switchTab(next) {
  tab.value = next;
  router.replace({ path: '/shengxiao', query: next === 'match' ? { tab: 'match' } : {} });
}
watch(() => route.query.tab, (v) => { tab.value = v === 'match' ? 'match' : 'year'; });
</script>
