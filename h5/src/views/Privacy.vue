<template>
  <div class="page page-privacy">
    <div class="page-title">隐私政策</div>
    <div class="card">
      <h3 style="margin-top:0">{{ data?.title || '隐私政策' }}</h3>
      <ol style="padding-left:20px">
        <li v-for="(p, i) in data?.points || []" :key="i" style="margin-bottom:8px">{{ p }}</li>
      </ol>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import { apiGet } from '../utils/api.js';
const data = ref(null);
onMounted(async () => { data.value = await apiGet('/api/privacy'); });
</script>
