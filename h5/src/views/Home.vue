<template>
  <div class="page page-home">
    <CreedBanner />

    <!-- 头部常用提醒：今日黄历摘要卡（公共信息，不绑定个人资料） -->
    <router-link v-if="todayHl" to="/huangli" class="card hl-today fx-lift">
      <div class="hl-today-hd">
        <span class="hl-today-ico">📜</span>
        <div style="flex:1">
          <div class="hl-today-title">今日黄历 · {{ todayHl.lunar ? todayHl.lunar.label : '—' }}</div>
          <div class="muted" style="font-size:12px">{{ fmtSolar(todayHl.solar) }} · 传统说法参考</div>
        </div>
        <span class="hl-today-more">查看详情 ›</span>
      </div>
        <div class="hl-today-tags">
          <span class="tag">{{ todayHl.ganzhi.year }}年 · {{ todayHl.ganzhi.month }}月 · {{ todayHl.ganzhi.day }}日</span>
          <span v-if="todayHl.jieqi?.isTermDay" class="tag ok">今日节气 · {{ todayHl.jieqi.current.name }}</span>
          <span v-else-if="todayHl.jieqi?.current" class="tag ok">{{ todayHl.jieqi.current.name }} · 下节气{{ todayHl.jieqi.next?.name }}</span>
          <span class="tag">{{ todayHl.jianchu.full }}</span>
          <span class="tag" :class="todayHl.huangdao.type === '黄道' ? 'ok' : 'mid'">{{ todayHl.huangdao.type }} · {{ todayHl.huangdao.name }}</span>
          <span class="tag mid">冲{{ todayHl.chongsha.chong }}煞{{ todayHl.chongsha.direction }}</span>
          <span v-if="todayHl.daily" class="tag" :class="tc(todayHl.daily.status.tier)">
            <i class="hl-dot" :style="{ background: todayHl.daily.color.hex }"></i>{{ todayHl.daily.status.tier }} · {{ todayHl.daily.color.name }}
          </span>
        </div>
      <div class="hl-today-yiji">
        <span><b class="hl-yi">宜</b> {{ todayHl.jianchu.yi.slice(0, 3).join(' · ') }}</span>
        <span><b class="hl-ji">忌</b> {{ todayHl.jianchu.ji.slice(0, 3).join(' · ') }}</span>
      </div>
    </router-link>

    <div class="home-main">
      <div class="home-primary">
        <template v-for="(g, gi) in groups" :key="g.title">
          <div class="section-title" :style="gi === 0 ? 'margin-top:0' : ''">{{ g.title }}</div>
          <div class="grid-menu">
            <router-link v-for="m in g.items" :key="m.path" :to="m.path" class="menu-item fx-lift">
              <span class="ico">{{ m.ico }}</span>
              <span class="nm">{{ m.name }}</span>
              <span class="ds">{{ m.desc }}</span>
            </router-link>
          </div>
        </template>
      </div>

      <div class="home-side">
        <div class="section-title" style="margin-top:0">典籍与工具</div>
        <div class="grid-menu">
          <router-link to="/huangli" class="menu-item fx-lift"><span class="ico">📜</span><span class="nm">老黄历 · 宜忌</span><span class="ds">建除·黄黑道·冲煞</span></router-link>
          <router-link to="/hexagrams" class="menu-item fx-lift"><span class="ico">☰</span><span class="nm">六十四卦文库</span><span class="ds">卦辞·彖传·象传·爻辞</span></router-link>
          <router-link to="/ganzhi" class="menu-item fx-lift"><span class="ico">◷</span><span class="nm">干支日历</span><span class="ds">节气·六十甲子·对照表</span></router-link>
          <router-link to="/privacy" class="menu-item fx-lift"><span class="ico">◈</span><span class="nm">隐私政策</span><span class="ds">脱敏·加密·一键清空</span></router-link>
        </div>

        <div class="tip" style="margin-top:16px">
          <MysticAtlas variant="sigil" :size="96" :spin="false" class="zm-atlas-inline" />
          <b>问心之约</b> <span class="zm-seal">问心</span><br>
          天意不可违，因果不可改；但人生得到未必是福，失去也未必是祸。所得所失皆作文化参照，落子无悔，心诚方为正。
        </div>
        <div class="muted" style="font-size:12px;margin-top:8px">问道先问心，反朴方归真；大道相同，心诚方为正。</div>
      </div>
    </div>
    <AdSlot type="feed" unit-key="feed" />
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import { apiGet } from '../utils/api.js';
import AdSlot from '../components/AdSlot.vue';
import CreedBanner from '../components/CreedBanner.vue';
import MysticAtlas from '../components/MysticAtlas.vue';
import { tierClass as tc } from '../utils/tier.js';

const todayHl = ref(null);
onMounted(async () => {
  try { todayHl.value = await apiGet('/api/huangli/today'); } catch {}
});
function fmtSolar(s) {
  return s ? `${s.year}年${s.month}月${s.day}日` : '';
}
// 与 nav.js 分类口径一致：起名与姓名分析合并为「名字测算」单一入口（页内双标签）
const groups = [
  {
    title: '易学排盘',
    items: [
      { path: '/liuyao', ico: '☯', name: '六爻排盘', desc: '铜钱·时间·数字·手动' },
      { path: '/meihua', ico: '✿', name: '梅花易数', desc: '体用·互卦·变卦' },
      { path: '/bazi', ico: '◴', name: '生辰八字', desc: '四柱·藏干·大运流年' },
      { path: '/bazi-match', ico: '◈', name: '八字合婚', desc: '双人四柱·日支日主' },
    ],
  },
  {
    title: '姓名与数字',
    items: [
      { path: '/naming', ico: '名', name: '名字测算', desc: '起名候选·姓名分析' },
      { path: '/number', ico: '№', name: '号码测评', desc: '数理·磁场·五行' },
    ],
  },
  {
    title: '相术民俗',
    items: [
      { path: '/face', ico: '◎', name: '五官面相', desc: '五官点选·民间说法' },
      { path: '/palm', ico: '✋', name: '手纹手相', desc: '掌纹点选·民俗文化' },
      { path: '/mole', ico: '◉', name: '痣相解读', desc: '九宫点选·民间说法' },
    ],
  },
  {
    title: '星象生肖',
    items: [
      { path: '/zodiac', ico: '♈', name: '星座馆', desc: '运势·查询·配对' },
      { path: '/blood', ico: '🩸', name: '血型性格', desc: '星座×血型·民俗对照' },
      { path: '/personality64', ico: '✦', name: '六十四型人格', desc: '六维照心·两型合参' },
      { path: '/shengxiao', ico: '肖', name: '生肖流年 · 配对', desc: '流年合冲·属相合参' },
    ],
  },
  {
    title: '趣味互动',
    items: [
      { path: '/mind', ico: '🔮', name: '心有灵犀', desc: '六牌问心 · 默想取牌' },
      { path: '/dream', ico: '🌙', name: '周公解梦', desc: '梦象·传统说法·心理视角' },
      { path: '/tarot', ico: '🃏', name: '塔罗牌', desc: '洗牌·六牌阵与牌间关系' },
      { path: '/liuren', ico: '☝', name: '小六壬', desc: '掐指一算·六宫口诀' },
      { path: '/lot', ico: '🎋', name: '灵签求签', desc: '综合·事业·姻缘·财运' },
      { path: '/annual-lot', ico: '✨', name: '年度幸运签', desc: '新岁祝福·开运小事' },
    ],
  },
];
</script>
<style scoped>
.hl-today { display: block; border-top: 3px solid var(--accent); margin-bottom: 18px; }
.hl-today-hd { display: flex; align-items: center; gap: 10px; }
.hl-today-ico { font-size: 26px; flex: none; }
.hl-today-title { font-size: 16px; font-weight: 700; }
.hl-today-more { font-size: 12px; color: var(--accent); flex: none; }
.hl-today-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.hl-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; vertical-align: middle; }
.hl-today-yiji { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; font-size: 13px; color: var(--ink-2); }
.hl-yi { color: var(--ok); margin-right: 4px; }
.hl-ji { color: var(--warn); margin-right: 4px; }
.home-side .grid-menu { grid-template-columns: repeat(2, 1fr); }
</style>
