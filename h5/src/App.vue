<template>
  <MysticGate />
  <div class="route-sweep" :class="{ active: sweeping }" aria-hidden="true"></div>
  <AppearanceSheet :open="appearanceOpen" @update:open="appearanceOpen = $event" />

  <!-- PC：桌面壳（左侧固定导航 + 顶栏 + 多栏内容区） -->
  <DesktopShell v-if="isPC">
    <router-view v-slot="{ Component, route: viewRoute }">
      <Transition :name="'route-' + transitionOf(viewRoute.path)" mode="out-in">
        <RouteBoundary :key="viewRoute.path" :comp="Component" :route-key="viewRoute.path" />
      </Transition>
    </router-view>
  </DesktopShell>

  <!-- 移动端：顶栏 + 内容 + 底部 tabbar + 更多抽屉 -->
  <div v-else class="app-shell">
    <header class="top-bar">
      <router-link to="/" class="brand">
        <span class="brand-seal">{{ site.siteSeal }}</span>
        <span>{{ site.siteName }}</span>
      </router-link>
      <div class="top-right">
        <router-link v-if="auth.user" to="/records" class="top-user">{{ auth.user.nickname }}<span v-if="isAdmin()" class="role-tag">管理员</span></router-link>
        <router-link v-else to="/login" class="top-user">登录</router-link>
        <button class="more-btn theme-entry" @click="appearanceOpen = true" aria-label="外观主题"><span class="theme-ico">✦</span><span>主题</span></button>
        <button class="more-btn" @click="drawerOpen = true" aria-label="打开功能菜单">☰ <span>更多</span></button>
      </div>
    </header>
    <router-view v-slot="{ Component, route: viewRoute }">
      <Transition :name="'route-' + transitionOf(viewRoute.path)" mode="out-in">
        <RouteBoundary :key="viewRoute.path" :comp="Component" :route-key="viewRoute.path" />
      </Transition>
    </router-view>

    <div v-if="drawerOpen" class="drawer-mask" @click.self="drawerOpen = false">
      <aside class="drawer">
        <div class="drawer-hd">
          <b>全部功能</b>
          <button class="btn sm ghost" @click="drawerOpen = false">关闭</button>
        </div>
        <div class="drawer-body">
          <button class="drawer-item" @click="drawerOpen = false; appearanceOpen = true">
            <span class="drawer-ico">✦</span>外观主题
          </button>
          <div v-for="group in drawerGroups" :key="group.title" class="drawer-group">
            <div class="drawer-group-title">{{ group.title }}</div>
            <router-link
              v-for="item in group.items" :key="item.path" :to="item.path"
              class="drawer-item" :class="{ active: isActive(route.name, item) }"
              @click="drawerOpen = false"
            >
              <span class="drawer-ico">{{ item.icon }}</span>{{ item.name }}
            </router-link>
          </div>
          <div v-if="utilityLinks.length" class="drawer-group">
            <div class="drawer-group-title">功能与条款</div>
            <router-link
              v-for="item in utilityLinks" :key="item.path" :to="item.path"
              class="drawer-item" :class="{ active: isActive(route.name, item) }"
              @click="drawerOpen = false"
            >
              <span class="drawer-ico">{{ item.icon }}</span>{{ item.name }}
            </router-link>
          </div>
        </div>
        <div class="drawer-account">
          <template v-if="auth.user">
            <span>{{ auth.user.nickname }}（{{ isAdmin() ? '管理员' : '已登录' }}）</span>
            <button class="btn sm ghost" @click="signOut">退出登录</button>
          </template>
          <router-link v-else to="/login" class="drawer-login" @click="drawerOpen = false">登录 / 注册 ›</router-link>
        </div>
        <div class="drawer-foot">{{ site.siteSubtitle }}</div>
      </aside>
    </div>

    <SiteFooter />

    <nav class="tabbar">
      <template v-for="tab in MOBILE_TABS" :key="tab.name">
        <button v-if="tab.action === 'drawer'" class="tab" @click="drawerOpen = true">
          <span class="ti">{{ tab.icon }}</span>{{ tab.name }}
        </button>
        <router-link v-else :to="tab.path" class="tab" :class="{ active: isActive(route.name, tab) }">
          <span class="ti">{{ tab.icon }}</span>{{ tab.name }}
        </router-link>
      </template>
    </nav>
  </div>
</template>
<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DesktopShell from './components/DesktopShell.vue';
import MysticGate from './components/MysticGate.vue';
import RouteBoundary from './components/RouteBoundary.vue';
import AppearanceSheet from './components/AppearanceSheet.vue';
import SiteFooter from './components/SiteFooter.vue';
import { useDevice } from './utils/device.js';
import { auth, isAdmin, logout } from './utils/auth.js';
import { visibleNavGroups, visibleUtilityLinks, MOBILE_TABS, isActive, transitionOf } from './config/nav.js';
import { site } from './utils/site.js';
import { appearanceOpen } from './utils/presentation.js';

const route = useRoute();
const router = useRouter();
const { isPC } = useDevice();
const drawerOpen = ref(false);
const drawerGroups = computed(() => visibleNavGroups({ isAdmin: isAdmin() }));
const utilityLinks = computed(() => visibleUtilityLinks({ isAdmin: isAdmin() }));
const sweeping = ref(false);
let sweepTimer = null;
let firstRoute = true;

watch(() => route.path, () => {
  drawerOpen.value = false;
  if (firstRoute) { firstRoute = false; return; }
  sweeping.value = false;
  clearTimeout(sweepTimer);
  requestAnimationFrame(() => { sweeping.value = true; });
  sweepTimer = setTimeout(() => { sweeping.value = false; }, 520);
});
onUnmounted(() => clearTimeout(sweepTimer));
async function signOut() {
  await logout();
  drawerOpen.value = false;
  if (route.meta?.requiresAdmin) router.replace('/login');
}
</script>
<style scoped>
.top-right { display: flex; align-items: center; gap: 8px; }
.top-user { font-size: 12px; color: var(--ink); padding: 4px 8px; border-radius: 999px; background: var(--paper); border: 1px solid var(--line); max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.role-tag { font-size: 10px; color: var(--accent); margin-left: 4px; }
.drawer-account { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 14px; border-top: 1px solid var(--line); font-size: 13px; }
.drawer-login { color: var(--accent); }
</style>
