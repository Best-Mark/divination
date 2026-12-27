<template>
  <div class="desktop-shell" :class="{ collapsed }">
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
const route = useRoute();
const router = useRouter();
const collapsed = ref(false);
const navGroups = computed(() => visibleNavGroups({ isAdmin: isAdmin() }));
async function signOut() {
  await logout();
  if (route.meta?.requiresAdmin) router.replace('/login');
}
</script>
<style scoped>
.admin-mark { font-size: 11px; opacity: .72; margin-left: 2px; }
</style>
