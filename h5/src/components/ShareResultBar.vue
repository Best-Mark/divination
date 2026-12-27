<template>
  <div v-if="card" class="card sr-bar">
    <div class="sr-hd">
      <div class="sr-txt">
        <b>把这份结果分享给朋友</b>
        <div class="muted">生成分享卡片，朋友点开即可「我也来测测」</div>
      </div>
      <button class="btn primary sm" :disabled="busy" @click="create">{{ busy ? '生成中…' : '分享结果 ›' }}</button>
    </div>
    <div v-if="err" class="error-box" style="margin-top:8px">{{ err }}</div>

    <div v-if="sheet" class="sheet-mask" @click.self="sheet = false">
      <div class="sheet">
        <div class="sheet-hd"><span>分享结果 · 邀友同测</span><button class="btn sm ghost" @click="sheet = false">关闭</button></div>
        <div class="sr-preview">
          <span class="tag">{{ card.badge || shareModuleName(card.module) }}</span>
          <b>{{ card.title }}</b>
          <div class="muted">{{ card.subtitle || card.lines[0] }}</div>
          <div class="sr-cta">我也来测测 · {{ shareModuleName(card.module) }}</div>
        </div>
        <div class="field" style="margin-top:12px">
          <label>分享链接</label>
          <input ref="linkEl" class="input" :value="link" readonly @focus="$event.target.select()" />
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn primary" style="flex:1" @click="copy">{{ copied ? '已复制链接' : '复制分享链接' }}</button>
          <button class="btn ghost" @click="sheet = false">知道了</button>
        </div>
        <div class="tip" style="margin-top:10px">微信内可点右上角「···」发给好友或朋友圈；分享卡片只含结果摘要，不含你的姓名、号码、出生信息与提问。</div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue';
import { apiPost } from '../utils/api.js';
import { shareCardOf, shareModuleName } from '../utils/shareCard.js';
import { syncShareCard } from '../utils/site.js';

const props = defineProps({ module: String, result: { type: Object, default: null } });
const card = computed(() => shareCardOf(props.module, props.result));
const busy = ref(false);
const sheet = ref(false);
const copied = ref(false);
const link = ref('');
const err = ref('');
const linkEl = ref(null);

async function create() {
  if (busy.value || !card.value) return;
  busy.value = true; err.value = '';
  try {
    const r = await apiPost('/api/share', card.value);
    const base = (location.href.split('#')[0] || location.origin + location.pathname).replace(/\/+$/, '');
    link.value = `${base}/#/share/${r.id}`;
    // 微信内「···」分享立即使用这份结果卡片，离开本页后 syncSiteRoute 自动复位
    syncShareCard({
      title: `朋友邀你同测「${shareModuleName(card.value.module)}」· ${card.value.title}`,
      description: `${card.value.badge || ''} ${card.value.subtitle || card.value.lines[0] || ''}`.trim(),
      link: link.value,
    });
    copied.value = false;
    sheet.value = true;
  } catch (e) { err.value = e?.message || '生成分享链接失败，请稍后重试'; }
  finally { busy.value = false; }
}

async function copy() {
  if (!link.value) return;
  const text = link.value;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else throw new Error('fallback');
    copied.value = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (!ok) throw new Error('不支持复制');
      copied.value = true;
    } catch {
      if (linkEl.value) { linkEl.value.select(); linkEl.value.setSelectionRange(0, text.length); }
      alert('当前环境不支持一键复制，请长按链接手动复制');
    }
  }
}
</script>
<style scoped>
.sr-bar { margin-top: 12px; border: 1px solid var(--gold, var(--line)); }
.sr-hd { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.sr-txt b { font-size: 14px; }
.sr-txt .muted { font-size: 12px; margin-top: 3px; }
.sr-preview { padding: 14px; border-radius: 10px; background: var(--paper-2, var(--paper)); border: 1px solid var(--line); }
.sr-preview b { display: block; font-size: 17px; margin: 8px 0 4px; }
.sr-preview .muted { font-size: 12px; line-height: 1.6; }
.sr-cta { display: inline-block; margin-top: 10px; padding: 5px 12px; border-radius: 999px; background: var(--accent); color: #fff; font-size: 12px; font-weight: 700; }
</style>
