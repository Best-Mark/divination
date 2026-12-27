<template>
  <div>
    <div v-for="(l, i) in layers" :key="l.key" class="layer">
      <div class="layer-hd" @click="toggle(i)">
        <span>{{ l.title }}</span>
        <span class="muted">{{ opened[i] ? '收起 ▴' : '展开 ▾' }}</span>
      </div>
      <div v-if="opened[i]" class="layer-bd">{{ l.content }}</div>
    </div>
    <button class="btn sm ghost" style="margin-top:6px" @click="posterVisible = true">生成七层长图</button>
    <div v-if="posterVisible" class="sheet-mask" @click.self="posterVisible = false">
      <div class="sheet">
        <div class="sheet-hd"><span>结果长图</span><button class="btn sm ghost" @click="posterVisible = false">关闭</button></div>
        <p class="muted">点击生成分页长图，可保存相册或分享。</p>
        <div v-for="(p, idx) in posterPages" :key="idx" class="card" style="background:#fff">
          <div class="muted" style="font-size:12px">{{ title }} · 第 {{ p.page }} 页</div>
          <div style="white-space:pre-wrap;margin:8px 0;font-size:13px">{{ p.text }}</div>
        </div>
        <div class="row">
          <button class="btn primary" @click="downloadPoster">保存长图</button>
          <button class="btn" @click="copyText">复制文字结果</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, reactive, watch } from 'vue';
import { apiPost } from '../utils/api.js';
const props = defineProps({ layers: { type: Array, default: () => [] }, title: { type: String, default: '传统文化学习参考' } });
const opened = reactive(props.layers.map((_, i) => i < 3));
const posterVisible = ref(false);
const posterPages = ref([]);

function toggle(i) { opened[i] = !opened[i]; }
async function openPoster() {
  posterPages.value = (await apiPost('/api/poster', { module: 'liuyao', title: props.title, lines: props.layers.map(l => `${l.title}：${l.content}`) })).pages;
}
async function downloadPoster() {
  if (!posterPages.value.length) await openPoster();
  const width = 640, lineHeight = 26, pad = 32;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const pageTexts = posterPages.value;
  // 简易逐页绘制：每页一张 PNG，此处拼接为一张长图
  const blocks = pageTexts.map(p => {
    const chars = [...p.text];
    const lines = [];
    let cur = '';
    for (const ch of chars) { cur += ch; if (cur.length >= 26) { lines.push(cur); cur = ''; } }
    if (cur) lines.push(cur);
    return { title: `${props.title} · 第 ${p.page} 页`, lines };
  });
  const totalH = blocks.reduce((h, b) => h + pad * 3 + b.lines.length * lineHeight, 0) + 30;
  canvas.width = width; canvas.height = totalH;
  ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, width, totalH);
  let y = pad;
  for (const b of blocks) {
    ctx.fillStyle = '#2b2620'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText(b.title, pad, y + 20); y += 44;
    ctx.font = '15px sans-serif';
    for (const line of b.lines) {
      ctx.fillStyle = '#2b2620';
      ctx.fillText(line, pad, y); y += lineHeight;
    }
    y += pad;
  }
  const a = document.createElement('a');
  a.download = '传统文化学习参考长图.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
}
async function copyText() {
  const text = props.layers.map(l => `【${l.title}】\n${l.content}`).join('\n\n');
  try { await navigator.clipboard.writeText(text); alert('已复制文字结果'); }
  catch { alert('当前环境不支持一键复制，请长按选择文本'); }
}
// 打开弹层时自动取海报数据
watch(posterVisible, v => { if (v) openPoster(); });
</script>
