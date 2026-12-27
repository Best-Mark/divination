<template>
  <div class="page page-share">
    <section class="sr-hero">
      <div class="sr-seal">易</div>
      <div class="sr-eyebrow">一位朋友邀你同测</div>
      <div class="sr-title">见字如面 · 共赴一问</div>
      <div class="sr-sub">先看这份结果，再自己起一局</div>
    </section>

    <div v-if="loading" class="loading">正在展开结果卡片…</div>
    <div v-else-if="err" class="error-box">
      <div>{{ err }}</div>
      <button class="btn sm primary" style="margin-top:10px" @click="load()">重新加载</button>
      <button class="btn sm ghost" style="margin-top:10px;margin-left:8px" @click="goModule('/')">回到首页</button>
    </div>

    <template v-else-if="card">
      <article class="card sr-card fx-awaken">
        <div class="sr-card-hd">
          <span class="tag">{{ card.badge || shareModuleName(card.module) }}</span>
          <span class="muted" style="font-size:12px">{{ shareModuleName(card.module) }}</span>
        </div>
        <h1 class="sr-card-title">{{ card.title }}</h1>
        <div v-if="card.subtitle" class="sr-card-sub">{{ card.subtitle }}</div>
        <div v-if="card.lines?.length" class="sr-card-lines">
          <p v-for="(l, i) in card.lines" :key="i">{{ l }}</p>
        </div>
        <div v-if="card.tags?.length" class="sr-tags">
          <span v-for="(t, i) in card.tags" :key="i" class="tag">{{ t }}</span>
        </div>
        <div class="sr-meta">已有 {{ card.views || 1 }} 人展开过这张卡片</div>
      </article>

      <div class="card sr-invite">
        <div class="sr-invite-title">换你来测一局</div>
        <div class="muted" style="font-size:12px;margin:4px 0 12px">同一门测算，输入自己的信息，读一份属于自己的结果</div>
        <button class="btn primary block" @click="goModule(card.path)">我也来测测 · {{ shareModuleName(card.module) }} ›</button>
        <div class="row" style="margin-top:10px">
          <button class="btn ghost" style="flex:1" @click="goModule('/')">先逛逛首页</button>
          <button class="btn ghost" style="flex:1" @click="copyLink">{{ copied ? '已复制链接' : '转发这张卡片' }}</button>
        </div>
      </div>

      <div class="tip" style="margin-top:12px">分享卡片只呈现结果摘要，不含对方的姓名、号码、出生信息与提问；传统测算内容为民俗文化整理，供文化阅读与自我激励。</div>
    </template>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiGet } from '../utils/api.js';
import { shareModuleName, shareLandingInfo } from '../utils/shareCard.js';
import { syncShareCard } from '../utils/site.js';
import { setShareTitle } from '../utils/presentation.js';

const route = useRoute();
const router = useRouter();
const card = ref(null);
const loading = ref(true);
const err = ref('');
const copied = ref(false);
const id = computed(() => String(route.params.id || ''));
let loadStarted = false;

async function load() {
  if (!id.value) { err.value = '分享链接无效'; loading.value = false; return; }
  loading.value = true; err.value = '';
  try {
    const r = await apiGet('/api/share/' + encodeURIComponent(id.value));
    card.value = r;
    const info = shareLandingInfo(r);
    setShareTitle(info.title);
    syncShareCard({ ...info, link: location.href.split('#')[0] + '#/share/' + id.value });
  } catch (e) {
    card.value = null;
    err.value = e?.message || '分享卡片不存在或已过期';
  } finally { loading.value = false; }
}

function goModule(path) { router.push(path || '/'); }

async function copyLink() {
  const text = location.href;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else throw new Error('fallback');
    copied.value = true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); copied.value = true; }
    catch { alert('当前环境不支持一键复制，请长按地址栏复制'); }
    document.body.removeChild(ta);
  }
}

onMounted(() => { if (!loadStarted) { loadStarted = true; load(); } });
watch(id, () => { loadStarted = true; load(); });
</script>
<style scoped>
.sr-hero { text-align: center; padding: 24px 16px 20px; border-radius: 14px; margin-bottom: 14px; background: radial-gradient(circle at 50% 0%, rgba(232,200,136,.3), transparent 62%), linear-gradient(180deg, #6e1f18, #40120e); border: 1px solid rgba(232,200,136,.45); color: #fff5e6; }
.sr-seal { width: 48px; height: 48px; line-height: 48px; margin: 0 auto 10px; border-radius: 50%; border: 1px solid #e8c888; color: #f7e2b0; font-size: 24px; font-family: var(--font-gu); }
.sr-eyebrow { display: inline-block; font-size: 12px; letter-spacing: 2px; color: #f7e2b0; }
.sr-title { font-size: 26px; font-weight: 800; letter-spacing: 2px; margin: 8px 0 4px; font-family: var(--font-gu); }
.sr-sub { font-size: 13px; color: #ecd7bd; }
.sr-card { padding: 18px 16px; border-top: 3px solid var(--accent); }
.sr-card-hd { display: flex; align-items: center; justify-content: space-between; }
.sr-card-title { font-size: 21px; line-height: 1.5; margin: 10px 0 4px; font-family: var(--font-gu); }
.sr-card-sub { font-size: 13px; color: var(--ink-2); line-height: 1.7; }
.sr-card-lines { margin-top: 12px; padding: 10px 0; border-top: 1px dashed var(--line); border-bottom: 1px dashed var(--line); }
.sr-card-lines p { margin: 4px 0; font-size: 14px; line-height: 1.8; }
.sr-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.sr-meta { margin-top: 12px; font-size: 11px; color: var(--ink-2); }
.sr-invite { margin-top: 12px; text-align: center; padding: 18px 16px; }
.sr-invite-title { font-size: 17px; font-weight: 700; }
</style>
