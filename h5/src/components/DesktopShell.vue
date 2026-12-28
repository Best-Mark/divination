<template>
  <!-- 幻境布局：顶部导航 + 居中宽栏，与紫金幻境整体风格配套；经典布局保留左侧分栏 -->
  <div v-if="vision" class="vision-shell">
    <header class="vision-top">
      <div class="vision-top-inner">
        <router-link to="/" class="brand" title="返回首页">
          <span class="brand-seal">{{ site.siteSeal }}</span>
          <span>{{ site.siteName }}</span>
        </router-link>
        <div class="vision-top-actions">
          <span class="vision-note">{{ site.siteSubtitle }}</span>
          <button class="top-link theme-entry" @click="appearanceOpen = true"><span class="theme-ico">✦</span>外观主题</button>
          <router-link v-if="auth.user" to="/records" class="top-link">{{ auth.user.nickname }}<span v-if="auth.user.role === 'admin'" class="admin-mark">·管理员</span></router-link>
          <router-link v-else to="/login" class="top-link">登录 / 注册</router-link>
          <button v-if="auth.user" class="top-link" @click="signOut">退出</button>
          <router-link to="/" class="top-link" title="返回首页">⌂ 首页</router-link>
        </div>
      </div>
    </header>
    <nav class="vision-nav" aria-label="功能导航">
      <div class="vision-nav-inner">
        <router-link
          v-for="item in flatNav" :key="item.path" :to="item.path"
          class="vision-nav-item" :class="{ active: isActive(route.name, item) }"
        >
          <span class="nav-ico">{{ item.icon }}</span>{{ item.name }}
        </router-link>
      </div>
    </nav>
    <main class="vision-main desktop-main">
      <slot />
    </main>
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
          <span class="top-note">{{ site.siteSubtitle }}</span>
          <button class="top-link theme-entry" @click="appearanceOpen = true"><span class="theme-ico">✦</span>外观主题</button>
          <router-link v-if="auth.user" to="/records" class="top-link" title="当前账号">{{ auth.user.nickname }}<span v-if="auth.user.role === 'admin'" class="admin-mark">·管理员</span></router-link>
          <router-link v-else to="/login" class="top-link">登录 / 注册</router-link>
          <button v-if="auth.user" class="top-link" @click="signOut">退出</button>
          <router-link to="/" class="top-link" title="返回首页">⌂ 首页</router-link>
        </div>
      </header>
      <main class="desktop-main">
        <slot />
      </main>
    </div>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue';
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
const flatNav = computed(() => navGroups.value.reduce((acc, g) => acc.concat(g.items), []));
async function signOut() {
  await logout();
  if (route.meta?.requiresAdmin) router.replace('/login');
}
</script>
<style scoped>
.admin-mark { font-size: 11px; opacity: .72; margin-left: 2px; }
</style>
