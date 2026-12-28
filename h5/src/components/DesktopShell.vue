<template>
  <!-- 幻境布局：单行顶栏（品牌 + 一级菜单 + 账号操作）+ 居中宽栏；经典布局保留左侧分栏 -->
  <div v-if="vision" class="vision-shell">
    <header class="vision-top" :class="{ 'is-scrolled': scrolled }">
      <div class="vision-top-inner">
        <router-link to="/" class="brand vision-brand" title="返回首页">
          <span class="brand-seal">{{ site.siteSeal }}</span>
          <span class="vision-brand-text">
            <b>{{ site.siteName }}</b>
            <small>{{ site.siteSubtitle }}</small>
          </span>
        </router-link>
        <nav class="vision-menu" aria-label="功能导航">
          <div
            v-for="g in navGroups" :key="g.title" class="vision-group"
            :class="{ open: navGroupOpen === g.title, current: currentGroup === g.title }"
            @mouseenter="openGroup(g.title)" @mouseleave="scheduleCloseGroup()"
          >
            <button class="vision-group-btn" @click="toggleGroup(g.title)" :aria-expanded="navGroupOpen === g.title" aria-haspopup="true">
              {{ g.title }} <span class="vg-caret">▾</span>
            </button>
            <div v-if="navGroupOpen === g.title" class="vision-subpanel" @mouseenter="cancelCloseGroup()" @mouseleave="scheduleCloseGroup()">
              <div class="vg-sub-title">{{ g.title }}</div>
              <div class="vg-sub-grid">
                <router-link
                  v-for="item in g.items" :key="item.path" :to="item.path"
                  class="vg-item" :class="{ active: isActive(route.name, item) }"
                  @click="navGroupOpen = ''"
                >
                  <span class="vg-ico">{{ item.icon }}</span><span>{{ item.name }}</span>
                </router-link>
              </div>
            </div>
          </div>
        </nav>
        <div class="vision-top-actions">
          <button class="top-link theme-entry" @click="appearanceOpen = true"><span class="theme-ico">✦</span>外观主题</button>
          <router-link v-if="auth.user" to="/records" class="top-link">{{ auth.user.nickname }}<span v-if="auth.user.role === 'admin'" class="admin-mark">·管理员</span></router-link>
          <router-link v-else to="/login" class="top-link">登录 / 注册</router-link>
          <button v-if="auth.user" class="top-link" @click="signOut">退出</button>
        </div>
      </div>
    </header>
    <div v-if="navGroupOpen" class="vision-nav-backdrop" @mouseenter="closeGroup()" @click="closeGroup()"></div>
    <main class="vision-main desktop-main">
      <slot />
    </main>
    <SiteFooter />
  </div>

  <div v-else class="desktop-shell" :class="{ collapsed }">
    <aside class="desktop-side">
      <router-link to="/" class="side-brand" title="返回首页">
        <span class="brand-seal">{{ site.siteSeal }}</span>
        <div class="side-brand-text" v-if="!collapsed">
          <b>{{ site.siteName }}</b>
          <span>{{ site.siteSubtitle }}</span>
        </div>
      </router-link>

      <nav class="side-nav">
        <div v-for="group in navGroups" :key="group.title" class="nav-group">
          <div class="nav-group-title" v-if="!collapsed">{{ group.title }}</div>
          <router-link
            v-for="item in group.items" :key="item.path"
            :to="item.path"
            class="nav-item"
            :class="{ active: isActive(route.name, item) }"
            :title="item.name"
          >
            <span class="nav-ico">{{ item.icon }}</span>
            <span v-if="!collapsed" class="nav-name">{{ item.name }}</span>
          </router-link>
        </div>
      </nav>

      <div class="side-foot" v-if="!collapsed">
        <div>六爻算尽天下事 · 梅花化解天下苦</div>
      </div>
      <button class="collapse-btn" @click="collapsed = !collapsed" :title="collapsed ? '展开侧栏' : '收起侧栏'">
        {{ collapsed ? '»' : '«' }}
      </button>
    </aside>

    <div class="desktop-body">
      <header class="desktop-top">
        <div class="crumb">
          <span>{{ site.siteName }}</span>
          <span class="crumb-sep">/</span>
          <b>{{ pageTitleOf(route.name) }}</b>
        </div>
        <div class="top-actions">
          <button class="top-link theme-entry" @click="appearanceOpen = true"><span class="theme-ico">✦</span>外观主题</button>
          <router-link v-if="auth.user" to="/records" class="top-link" title="当前账号">{{ auth.user.nickname }}<span v-if="auth.user.role === 'admin'" class="admin-mark">·管理员</span></router-link>
          <router-link v-else to="/login" class="top-link">登录 / 注册</router-link>
          <button v-if="auth.user" class="top-link" @click="signOut">退出</button>
        </div>
      </header>
      <main class="desktop-main">
        <slot />
      </main>
      <SiteFooter />
    </div>
  </div>
</template>
<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import SiteFooter from './SiteFooter.vue';
import { useRoute, useRouter } from 'vue-router';
import { visibleNavGroups, isActive, pageTitleOf } from '../config/nav.js';
import { auth, isAdmin, logout } from '../utils/auth.js';
import { site } from '../utils/site.js';
import { presentation, appearanceOpen } from '../utils/presentation.js';
const route = useRoute();
const router = useRouter();
const collapsed = ref(false);
const vision = computed(() => presentation.uiLayout !== 'classic');
const navGroups = computed(() => visibleNavGroups({ isAdmin: isAdmin() }));
const navGroupOpen = ref('');
const scrolled = ref(false);
function onScroll() { scrolled.value = window.scrollY > 8; }
const currentGroup = computed(() => {
  const g = navGroups.value.find(group => group.items.some(item => isActive(route.name, item)));
  return g ? g.title : '';
});
// 悬停即展开；离开留 140ms 缓冲 + 隐形桥接覆盖按钮与面板间隙，避免鼠标滑落时闪烁
let closeTimer = null;
function cancelCloseGroup() { clearTimeout(closeTimer); closeTimer = null; }
function openGroup(title) { cancelCloseGroup(); navGroupOpen.value = title; }
function closeGroup() { cancelCloseGroup(); navGroupOpen.value = ''; }
function scheduleCloseGroup() {
  cancelCloseGroup();
  closeTimer = setTimeout(() => { navGroupOpen.value = ''; }, 140);
}
function toggleGroup(title) {
  cancelCloseGroup();
  navGroupOpen.value = navGroupOpen.value === title ? '' : title;
}
function onEsc(e) { if (e.key === 'Escape') closeGroup(); }
watch(() => route.path, closeGroup);
onMounted(() => {
  window.addEventListener('keydown', onEsc);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});
onUnmounted(() => {
  cancelCloseGroup();
  window.removeEventListener('keydown', onEsc);
  window.removeEventListener('scroll', onScroll);
});
async function signOut() {
  await logout();
  if (route.meta?.requiresAdmin) router.replace('/login');
}
</script>
<style scoped>
.admin-mark { font-size: 11px; opacity: .72; margin-left: 2px; }
</style>
