<template>
  <div>
    <div class="input" @click="open = true" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer">
      <span>{{ currentLabel || placeholder }}</span><span class="muted">▾</span>
    </div>
    <div v-if="open" class="sheet-mask" @click.self="open = false">
      <div class="sheet">
        <div class="sheet-hd"><span>{{ label }}</span><button class="btn sm ghost" @click="open = false">关闭</button></div>
        <div v-for="o in options" :key="o.value" class="input" style="margin-bottom:8px;cursor:pointer" @click="choose(o.value)">
          {{ o.label }}
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue';
const props = defineProps({ modelValue: [String, Number], options: { type: Array, default: () => [] }, label: String, placeholder: String });
const emit = defineEmits(['update:modelValue']);
const open = ref(false);
const currentLabel = computed(() => props.options.find(o => o.value === props.modelValue)?.label || '');
function choose(v) { emit('update:modelValue', v); open.value = false; }
</script>
