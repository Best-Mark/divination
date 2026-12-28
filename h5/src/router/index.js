import { createRouter, createWebHashHistory } from 'vue-router';
import Home from '../views/Home.vue';
import Liuyao from '../views/Liuyao.vue';
import Bazi from '../views/Bazi.vue';
import BaziMatch from '../views/BaziMatch.vue';
import Shengxiao from '../views/Shengxiao.vue';
import Naming from '../views/Naming.vue';
import QuickModule from '../views/QuickModule.vue';
import Hexagrams from '../views/Hexagrams.vue';
import Records from '../views/Records.vue';
import Admin from '../views/Admin.vue';
import Privacy from '../views/Privacy.vue';
import Mind from '../views/Mind.vue';
import Dream from '../views/Dream.vue';
import Tarot from '../views/Tarot.vue';
import Liuren from '../views/Liuren.vue';
import Lot from '../views/Lot.vue';
import AnnualLot from '../views/AnnualLot.vue';
import Personality64 from '../views/Personality64.vue';
import ShareResult from '../views/ShareResult.vue';
import Horoscope from '../views/Horoscope.vue';
import Huangli from '../views/Huangli.vue';
import Login from '../views/Login.vue';
import { auth, loadMe } from '../utils/auth.js';
import { syncSiteRoute } from '../utils/site.js';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/liuyao', name: 'liuyao', component: Liuyao },
    { path: '/meihua', name: 'meihua', component: QuickModule, props: { module: 'meihua' } },
    { path: '/bazi', name: 'bazi', component: Bazi },
    { path: '/bazi-match', name: 'bazi-match', component: BaziMatch },
    { path: '/naming', name: 'naming', component: Naming },
    { path: '/name-analyze', name: 'name-analyze', component: Naming, props: { initialTab: 'analyze' } },
    { path: '/number', name: 'number', component: QuickModule, props: { module: 'number' } },
    { path: '/zodiac', name: 'zodiac', component: Horoscope },
    { path: '/shengxiao', name: 'shengxiao', component: Shengxiao },
    { path: '/shengxiao-match', redirect: '/shengxiao?tab=match' },
    { path: '/mole', name: 'mole', component: QuickModule, props: { module: 'mole' } },
    { path: '/face', name: 'face', component: QuickModule, props: { module: 'face' } },
    { path: '/palm', name: 'palm', component: QuickModule, props: { module: 'palm' } },
    { path: '/blood', name: 'blood', component: QuickModule, props: { module: 'blood' } },
    { path: '/hexagrams', name: 'hexagrams', component: Hexagrams },
    { path: '/ganzhi', name: 'ganzhi', component: Hexagrams, props: { initialTab: 'ganzhi' } },
    { path: '/huangli', name: 'huangli', component: Huangli },
    { path: '/records', name: 'records', component: Records },
    { path: '/admin', name: 'admin', component: Admin, meta: { requiresAdmin: true } },
    { path: '/login', name: 'login', component: Login },
    { path: '/privacy', name: 'privacy', component: Privacy },
    { path: '/mind', name: 'mind', component: Mind },
    { path: '/dream', name: 'dream', component: Dream },
    { path: '/tarot', name: 'tarot', component: Tarot },
    { path: '/liuren', name: 'liuren', component: Liuren },
    { path: '/lot', name: 'lot', component: Lot },
    { path: '/annual-lot', name: 'annual-lot', component: AnnualLot },
    { path: '/personality64', name: 'personality64', component: Personality64 },
    { path: '/share/:id', name: 'share-result', component: ShareResult },
    // 未知路径自愈：避免误输入地址导致空白页
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() { return { top: 0 }; },
});

router.beforeEach(async (to) => {
  if (!to.meta?.requiresAdmin) return true;
  if (!auth.ready) await loadMe();
  if (!auth.user) return { path: '/login', query: { redirect: to.fullPath } };
  if (auth.user.role !== 'admin') return { path: '/login', query: { redirect: to.fullPath, err: 'admin' } };
  return true;
});

router.afterEach((to) => syncSiteRoute(to));

export default router;
