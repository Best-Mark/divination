<template>
  <div v-if="open" class="sheet-mask" @click.self="$emit('update:open', false)">
    <div class="sheet ap-sheet">
      <div class="sheet-hd">
        <b>外观主题</b>
        <button class="btn sm ghost" @click="$emit('update:open', false)">完成</button>
      </div>
      <p class="ap-intro">按喜好搭配，仅保存在本设备，不影响其他访客。</p>

      <div class="ap-sec">
        <div class="ap-label">配色方案</div>
        <div class="ap-grid">
          <button v-for="o in COLOR_THEME_OPTIONS" :key="o.value" class="ap-card"
            :class="{ active: presentation.colorTheme === o.value }"
            @click="choose('colorTheme', o.value)">
            <span class="ap-swatch" :style="SWATCH[o.value]"></span>
            <span>{{ THEME_NAME[o.value] || o.label }}</span>
            <em v-if="siteBaseline.colorTheme === o.value" class="ap-def">站点默认</em>
          </button>
        </div>
      </div>

      <div class="ap-sec">
        <div class="ap-label">PC 布局 <small>电脑端生效</small></div>
        <div class="ap-row">
          <button v-for="o in LAYOUT_OPTIONS" :key="o.value" class="chip"
            :class="{ active: presentation.uiLayout === o.value }"
            @click="choose('uiLayout', o.value)">{{ o.label }}</button>
        </div>
      </div>

      <div class="ap-sec">
        <div class="ap-label">正文字体</div>
        <div class="ap-wrap">
          <button v-for="o in FONT_OPTIONS" :key="o.value" class="chip"
            :class="{ active: presentation.uiFont === o.value }"
            @click="choose('uiFont', o.value)">{{ o.label }}</button>
        </div>
      </div>

      <div class="ap-sec">
        <div class="ap-label">文字</div>
        <div class="ap-row">
          <button v-for="o in LANG_OPTIONS" :key="o.value" class="chip"
            :class="{ active: presentation.uiLanguage === o.value }"
            @click="choose('uiLanguage', o.value)">{{ o.label }}</button>
        </div>
        <div class="ap-row" style="margin-top:8px">
          <button class="chip" :class="{ active: presentation.retroEnabled }" @click="choose('retroEnabled', true)">复古呈现 · 开</button>
          <button class="chip" :class="{ active: !presentation.retroEnabled }" @click="choose('retroEnabled', false)">复古呈现 · 关</button>
        </div>
      </div>

      <div class="ap-foot">
        <button class="btn ghost sm" :disabled="!hasCustom" @click="restore">恢复站点默认</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { COLOR_THEME_OPTIONS, LAYOUT_OPTIONS, FONT_OPTIONS, LANG_OPTIONS } from '../config/presentation.js';
import { presentation, siteBaseline, userAppearance, setUserAppearance, resetUserAppearance } from '../utils/presentation.js';

defineProps({ open: { type: Boolean, default: false } });
defineEmits(['update:open']);

const THEME_NAME = {
  'purple-vision': '紫金幻境',
  'default': '宣纸朱砂',
  'zhiming-dark': '玄夜鎏金',
  'zhiming-light': '素卷描金',
  'gold-festive': '开运黑金',
  'qingyu-mint': '澄明薄荷',
};
const SWATCH = {
  'purple-vision': { background: 'linear-gradient(135deg, #ecedf9 0%, #f7f7fe 50%, #7e66f6 100%)' },
  'default': { background: 'linear-gradient(135deg, #f6f1e7 0%, #fbf8f1 50%, #a63a2a 100%)' },
  'zhiming-dark': { background: 'linear-gradient(135deg, #170d0b 0%, #2b1511 55%, #cfa55b 100%)' },
  'zhiming-light': { background: 'linear-gradient(135deg, #f4f1ea 0%, #ffffff 55%, #9b2c22 100%)' },
  'gold-festive': { background: 'linear-gradient(135deg, #140e0b 0%, #211712 55%, #e8c888 100%)' },
  'qingyu-mint': { background: 'linear-gradient(135deg, #eaf6f5 0%, #f4fbfb 50%, #179d8d 100%)' },
};
const hasCustom = computed(() => Object.keys(userAppearance).length > 0);
function choose(key, value) { setUserAppearance({ [key]: value }); }
function restore() { resetUserAppearance(); }
</script>

<style scoped>
.ap-sheet { max-height: 84vh; overflow-y: auto; }
.ap-intro { font-size: 12px; color: var(--ink-2); margin: 2px 0 14px; }
.ap-sec { margin-bottom: 16px; }
.ap-label { font-size: 13px; font-weight: 700; color: var(--ink); margin-bottom: 8px; }
.ap-label small { font-weight: 400; color: var(--ink-2); margin-left: 6px; font-size: 11px; }
.ap-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ap-card { display: flex; align-items: center; gap: 8px; padding: 9px 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--paper-2); font-size: 12px; color: var(--ink); text-align: left; }
.ap-card.active { border-color: var(--accent); color: var(--accent); font-weight: 700; box-shadow: 0 0 0 2px rgba(111, 87, 171, .14); }
.ap-swatch { flex: none; width: 26px; height: 26px; border-radius: 8px; border: 1px solid rgba(0, 0, 0, .08); }
.ap-def { margin-left: auto; font-style: normal; font-size: 10px; color: var(--ink-2); background: var(--paper); border-radius: 999px; padding: 1px 6px; }
.ap-row { display: flex; gap: 8px; flex-wrap: wrap; }
.ap-row .chip { flex: 1; text-align: center; }
.ap-wrap { display: flex; gap: 8px; flex-wrap: wrap; }
.ap-foot { border-top: 1px solid var(--line); padding-top: 12px; display: flex; justify-content: flex-end; }
</style>
