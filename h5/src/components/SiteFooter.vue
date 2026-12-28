<template>
  <footer class="site-footer">
    <div class="site-footer-inner">
      <nav class="site-footer-links" aria-label="功能与条款">
        <router-link
          v-for="item in utilities" :key="item.path" :to="item.path"
          class="foot-link" :class="{ active: isActive(route.name, item) }"
        >
          <span class="foot-ico">{{ item.icon }}</span>{{ item.name }}
        </router-link>
      </nav>
      <p class="site-footer-note">{{ site.siteName }} · {{ site.siteSubtitle }}</p>
    </div>
  </footer>
</template>
<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { visibleUtilityLinks, isActive } from '../config/nav.js';
import { site } from '../utils/site.js';
import { isAdmin } from '../utils/auth.js';

const route = useRoute();
const utilities = computed(() => visibleUtilityLinks({ isAdmin: isAdmin() }));
</script>
<style scoped>
.site-footer { margin-top: auto; border-top: 1px solid var(--line); background: var(--paper-2); }
.site-footer-inner { max-width: 1280px; margin: 0 auto; padding: 16px 24px 20px; text-align: center; }
.site-footer-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; }
.foot-link { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; color: var(--ink-2); padding: 5px 10px; border-radius: 999px; }
.foot-link:hover, .foot-link.active { color: var(--accent); background: var(--accent-soft); }
.foot-ico { font-size: 13px; color: var(--gold); }
.site-footer-note { margin: 8px 0 0; font-size: 11px; color: var(--ink-2); opacity: .7; line-height: 1.5; }
</style>
