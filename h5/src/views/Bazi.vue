<template>
  <div class="page page-bazi zm-scroll-head" :class="{ 'has-result': !!data }">
    <div class="page-title">生辰八字排盘</div>
    <div class="bazi-layout">
    <div class="bazi-form">
    <div class="card">
      <div class="field">
        <label>历法</label>
        <div class="row">
          <button class="chip" :class="{ active: form.calendar === 'gregorian' }" @click="switchCalendar('gregorian')">公历</button>
          <button class="chip" :class="{ active: form.calendar === 'lunar' }" @click="switchCalendar('lunar')">农历</button>
        </div>
      </div>
      <div class="field">
        <label>出生日期</label>
        <TraditionalTimePicker mode="date" v-model="form.date" :calendar="form.calendar" :with-hour-field="true" label="出生日期" placeholder="请选择出生日期" />
      </div>
      <div class="field">
        <label>出生时辰 · 十二时辰（含「时辰不详」）</label>
        <TraditionalTimePicker mode="hour" v-model="form.hour" :date="form.date" :calendar="form.calendar" :allow-unknown="true" label="出生时辰" placeholder="请选择出生时辰" />
      </div>
      <div class="field">
        <label>性别</label>
        <div class="row">
          <button class="chip" :class="{ active: form.gender === 'male' }" @click="form.gender = 'male'">男</button>
          <button class="chip" :class="{ active: form.gender === 'female' }" @click="form.gender = 'female'">女</button>
        </div>
      </div>
      <div class="field">
        <label>出生地经度（选填，用于真太阳时校正）</label>
        <input v-model="form.longitude" type="number" step="0.1" class="input" placeholder="如 116.4，可关闭留空" />
      </div>
      <button class="btn primary block" :disabled="loading" @click="run">{{ loading ? '排盘中…' : '开始排盘' }}</button>
    </div>
    </div>

    <div class="bazi-result">
    <template v-if="data">
      <div v-if="data.note" class="tip warn">{{ data.note }}</div>
      <div v-if="data.hasBoundaryRisk" class="tip warn">
        <b>排盘临界提示</b> · {{ (data.uncertainties || []).filter(u => u.level === 'attention').map(u => u.title).join('、') }}，请核对出生时刻与出生地后参看<a href="javascript:void(0)" @click.prevent="calOpen = true">排盘口径</a>。
      </div>
      <div class="zm-plaque zm-ink-fade" :key="plaqueKey">
        <MysticAtlas variant="stars" :size="260" :spin="false" class="zm-atlas-bg" />
        <div class="zm-plaque-hd">
          <b>四柱牌匾</b><span>节气定月 · 立春定年</span>
        </div>
        <div class="zm-pillars">
          <div v-for="p in data.pillars" :key="p.key" class="zm-pillar">
            <div class="zm-pillar-label">{{ { year:'年柱', month:'月柱', day:'日柱', hour:'时柱' }[p.key] }}</div>
            <div class="zm-pillar-gz">{{ p.gan }}<br>{{ p.zhi }}</div>
            <div class="zm-pillar-rule"></div>
            <div class="zm-pillar-sub">{{ p.shishen }}<br>{{ p.nayin }}</div>
          </div>
        </div>
        <div class="zm-plaque-ft">
          <span>{{ data.shichen }}<TermHelp term="trueSolar" /></span>
          <span>·</span>
          <span>{{ data.solar.adjusted ? '真太阳时校正 ' + (data.solar.shiftMinutes >= 0 ? '+' : '') + data.solar.shiftMinutes + ' 分' : '未做经度校正' }}</span>
          <span class="zm-seal">排盘</span>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">藏干<TermHelp term="canggan" />与十神<TermHelp term="shishen" /></div>
        <div v-for="p in data.pillars" :key="p.key" class="yao-row">
          <b style="width:44px">{{ { year:'年', month:'月', day:'日', hour:'时' }[p.key] }}柱</b>
          <span v-for="c in p.canggan" :key="c.stem" class="tag" style="margin-right:4px">{{ c.stem }}({{ c.shishen }}·{{ c.role }})</span>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">五行分布<TermHelp term="wuxing" /> <span class="muted" style="font-size:12px;font-weight:400">个数统计与强弱占比，不作「缺什么补什么」结论</span></div>
        <div v-for="(pct, wx) in data.wuxing.percent" :key="wx" style="display:flex;align-items:center;gap:8px;margin:6px 0">
          <span style="width:24px;font-weight:700">{{ wx }}</span>
          <div style="flex:1;height:10px;background:var(--line);border-radius:5px;overflow:hidden">
            <div :style="{ width: pct + '%', height: '100%', background: 'var(--gold)' }"></div>
          </div>
          <span class="muted" style="width:56px;text-align:right">{{ data.wuxing.counts[wx] }} · {{ pct }}%</span>
        </div>
        <div class="zm-beads">
          <span v-for="wx in ['木','火','土','金','水']" :key="wx" class="zm-bead" :class="'w-' + wx">
            <i></i>{{ wx }}<small>{{ data.wuxing.percent[wx] }}%</small>
          </span>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">地支关系<TermHelp term="relation" />与空亡<TermHelp term="kongwang" /></div>
        <div class="row">
          <span v-for="(r, i) in data.relations" :key="i" class="tag mid">{{ r.type }} {{ r.pair }}</span>
          <span v-if="!data.relations.length" class="muted">未见明显合冲刑害</span>
        </div>
        <div class="muted" style="margin-top:6px">空亡：{{ data.kongwang.join('、') || '无' }}</div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">大运<TermHelp term="dayun" />（{{ data.dayun.direction }} · {{ data.dayun.startAge }} 岁起运）</div>
        <div class="yao-row" v-for="s in data.dayun.steps" :key="s.order">
          <span style="min-width:110px">{{ s.startAge }}–{{ s.endAge }}岁（{{ s.startYear }}）</span>
          <b>{{ s.gan }}{{ s.zhi }}</b><span class="muted">{{ s.shishen }}</span>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0">近 10 年流年<TermHelp term="liunian" /></div>
        <div class="row">
          <span v-for="l in data.liunian" :key="l.year" class="chip" style="font-size:12px">{{ l.year }} {{ l.gan }}{{ l.zhi }}</span>
        </div>
      </div>

      <div v-if="data.rhythm" class="card">
        <div class="section-title" style="margin-top:0">阶段节奏 · 长周期参考<TermHelp term="rhythm" /></div>
        <div class="muted" style="font-size:12px">{{ data.rhythm.basis }}</div>
        <div class="row rhythm-tabs" style="margin:10px 0 4px">
          <button class="chip" :class="{ active: rhythmTab === 'dayun' }" @click="rhythmTab = 'dayun'">十年大运</button>
          <button class="chip" :class="{ active: rhythmTab === 'liunian' }" @click="rhythmTab = 'liunian'">近 10 年流年</button>
        </div>
        <div class="rhythm-chart">
          <button v-for="(p, i) in data.rhythm[rhythmTab]" :key="i" class="rhythm-col" @click="rhythmSel = p">
            <span class="rhythm-score">{{ p.score }}</span>
            <span class="rhythm-bar" :class="'tier-' + tierKey(p.tier)" :style="{ height: (p.score - 30) * 1.5 + 'px' }"></span>
            <span class="rhythm-label">{{ rhythmTab === 'dayun' ? p.label.split('–')[0] + '岁' : p.label }}</span>
          </button>
        </div>
        <div class="rhythm-legend">
          <span><i class="dot ok"></i>吉（大吉／上吉）</span>
          <span><i class="dot mid"></i>中吉</span>
          <span><i class="dot weak"></i>凶</span>
          <span class="muted">传统学说参考分 · 点柱看阶段主题</span>
        </div>
        <div class="muted rhythm-note">{{ data.rhythm.note }}</div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-top:0;display:flex;align-items:center;justify-content:space-between">传统注解栏 <span class="zm-seal">参详</span></div>
        <p style="margin:0">{{ data.traditionalNote }}</p>
      </div>

      <div v-if="data.calibrationItems" class="card">
        <div class="section-title" style="margin-top:0">排盘口径与不确定项</div>
        <div class="muted" style="font-size:12px">起算规则先明示，再读四柱；凡遇节气、子时、时辰交界均逐项列出。</div>
        <div class="cal-grid">
          <div v-for="c in data.calibrationItems" :key="c.key" class="cal-item">
            <b>{{ c.label }}</b><span>{{ c.value }}</span>
          </div>
        </div>
        <div v-if="data.uncertainties && data.uncertainties.length" class="cal-flags">
          <button v-for="u in data.uncertainties" :key="u.key" class="chip" :class="{ active: u.level === 'attention' }" @click="calOpen = true">{{ u.title }}</button>
        </div>
        <button class="btn sm" style="margin-top:10px" @click="calOpen = true">查验临界说明</button>
      </div>

      <div v-if="data.classics" class="card">
        <div class="section-title" style="margin-top:0">典籍解读 · 诸法参详</div>
        <div class="muted" style="font-size:12px">{{ data.classics.basis }}</div>
        <p class="classics-summary">{{ data.classics.summary }}</p>
        <div class="zm-track">
          <template v-for="(t, i) in classicsTabs" :key="t.key">
            <button class="zm-node" :class="{ active: classicsTab === t.key }" @click="classicsTab = t.key"><em></em>{{ t.label }}</button>
            <span v-if="i < classicsTabs.length - 1" class="zm-track-line"></span>
          </template>
        </div>
        <div class="classics-body">
          <template v-if="classicsTab === 'tiaohou'">
            <div class="classics-head"><b>调候用神 · {{ data.classics.tiaohou.need }}</b><span class="tag">{{ data.classics.tiaohou.status }}</span></div>
            <p>{{ data.classics.tiaohou.text }}</p>
            <div class="muted classics-cite">{{ data.classics.tiaohou.classic }}</div>
          </template>
          <template v-else-if="classicsTab === 'strength'">
            <div class="classics-head"><b>得令得地得势 · {{ data.classics.strength.tendency }}</b><span class="tag">{{ data.classics.strength.deLing.split('（')[0] }}</span></div>
            <p>{{ data.classics.strength.text }}</p>
            <div class="muted classics-cite">{{ data.classics.strength.classic }}</div>
          </template>
          <template v-else-if="classicsTab === 'geju'">
            <div class="classics-head"><b>{{ data.classics.geju.name }}</b><span class="tag">{{ data.classics.geju.status }}</span></div>
            <p>{{ data.classics.geju.text }}</p>
            <div class="muted classics-cite">{{ data.classics.geju.classic }}</div>
          </template>
          <template v-else-if="classicsTab === 'gongwei'">
            <div class="muted">{{ data.classics.gongwei.basis }}</div>
            <div v-for="g in data.classics.gongwei.items" :key="g.key" class="yao-row classics-palace">
              <b style="width:44px">{{ g.label }}</b>
              <span style="min-width:96px">{{ g.ganZhi }} · {{ g.ages }}</span>
              <span class="muted">{{ g.note }}</span>
            </div>
            <div class="muted classics-cite">{{ data.classics.gongwei.classic }}</div>
          </template>
          <template v-else-if="classicsTab === 'bingyao'">
            <div class="classics-head"><b>病药说</b><span class="tag">{{ data.classics.bingyao.medicineInChart ? '药气有迹' : '药气未显' }}</span></div>
            <p>{{ data.classics.bingyao.text }}</p>
            <div class="muted classics-cite">{{ data.classics.bingyao.classic }}</div>
          </template>
          <template v-else>
            <div class="muted">{{ data.classics.shensha.basis }}</div>
            <p>{{ data.classics.shensha.text }}</p>
            <div v-if="data.classics.shensha.items.length" class="row" style="margin:8px 0">
              <span v-for="(s, i) in data.classics.shensha.items" :key="i" class="tag">{{ s.name }} · {{ s.pillar }}{{ s.branch }}</span>
            </div>
            <div class="muted classics-cite">{{ data.classics.shensha.classic }}</div>
          </template>
        </div>
        <div class="classics-sources">所本：{{ data.classics.sources.join(' · ') }}</div>
      </div>

      <div v-if="data.methodPlain" class="card">
        <div class="section-title" style="margin-top:0;display:flex;align-items:center;justify-content:space-between">
          方法与白话释义 <span class="zm-seal">明法</span>
        </div>
        <div class="muted" style="font-size:12px">先落确定性事实印章，再把测算方法与数据规律翻成白话。</div>
        <button class="btn sm" style="margin-top:10px" @click="mpOpen = !mpOpen">{{ mpOpen ? '收起白话释义' : '展开白话释义（' + data.methodPlain.readings.length + ' 条）' }}</button>
        <MethodPlainPanel v-if="mpOpen" :data="data.methodPlain" style="margin-top:10px" />
      </div>

      <div class="row">
        <router-link to="/naming" class="btn primary">数据带入起名</router-link>
        <button class="btn" @click="showPoster = true">导出排盘长图</button>
      </div>
      <div v-if="showPoster" class="sheet-mask" @click.self="showPoster = false">
        <div class="sheet">
          <div class="sheet-hd"><span>排盘长图</span><button class="btn sm ghost" @click="showPoster = false">关闭</button></div>
          <div v-for="(p, i) in posterPages" :key="i" class="card" style="background:#fff">
            <div style="white-space:pre-wrap;font-size:13px">{{ p.text }}</div>
            <div style="border-top:1px dashed var(--line);padding-top:6px;color:var(--ink-2);opacity:.6;font-size:11px">{{ p.disclaimer }}</div>
          </div>
          <button class="btn primary block" @click="copySummary">复制文字结果</button>
        </div>
      </div>
      <div v-if="calOpen" class="sheet-mask" @click.self="calOpen = false">
        <div class="sheet">
          <div class="sheet-hd"><span>排盘口径与临界说明</span><button class="btn sm ghost" @click="calOpen = false">关闭</button></div>
          <div class="section-title" style="margin-top:0">本次起算规则</div>
          <div v-for="c in (data.calibrationItems || [])" :key="c.key" class="cal-sheet-row">
            <b>{{ c.label }}</b><span>{{ c.value }}</span>
          </div>
          <div class="section-title">不确定项与临界检视</div>
          <div v-if="!(data.uncertainties || []).length" class="muted">本次输入未临近换日、节气或时辰交界。</div>
          <div v-for="u in (data.uncertainties || [])" :key="u.key" class="cal-sheet-row" :class="'lv-' + u.level">
            <b>{{ u.title }}</b><span>{{ u.detail }}</span>
          </div>
        </div>
      </div>
      <div v-if="rhythmSel" class="sheet-mask" @click.self="rhythmSel = null">
        <div class="sheet">
          <div class="sheet-hd"><span>{{ rhythmSel.label }} · {{ rhythmSel.ganZhi }}</span><button class="btn sm ghost" @click="rhythmSel = null">关闭</button></div>
          <div class="row" style="align-items:center;gap:8px">
            <span class="tag" :class="tc(rhythmSel.tier)">{{ rhythmSel.tier }}</span>
            <span class="muted">传统学说参考分 {{ rhythmSel.score }} · {{ rhythmSel.relation }}</span>
          </div>
          <p style="margin:10px 0 4px;font-size:14px">{{ rhythmSel.theme }}</p>
          <p style="margin:6px 0;font-size:13px;line-height:1.75">{{ rhythmSel.detail }}</p>
          <div class="muted" style="font-size:12px">十神（传统分类）：{{ rhythmSel.shishen }}</div>
          <div class="muted" style="font-size:11px;margin-top:10px">{{ data.rhythm.note }}</div>
        </div>
      </div>
      <ShareResultBar module="bazi" :result="data" />
    </template>
    </div>
    </div>
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, reactive, computed } from 'vue';
import { apiPost } from '../utils/api.js';
import TermHelp from '../components/TermHelp.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import MethodPlainPanel from '../components/MethodPlainPanel.vue';
import MysticAtlas from '../components/MysticAtlas.vue';
import { tierClass as tc } from '../utils/tier.js';
const form = reactive({ calendar: 'gregorian', date: '1995-06-15', hour: 9, gender: 'male', longitude: '' });
const data = ref(null);
const plaqueKey = computed(() => data.value ? data.value.pillars.map(p => p.gan + p.zhi).join('') + (data.value.solar?.shiftMinutes || 0) : '');
const loading = ref(false);
const showPoster = ref(false);
const rhythmTab = ref('dayun');
const rhythmSel = ref(null);
const calOpen = ref(false);
const mpOpen = ref(false);
const classicsTab = ref('tiaohou');
const classicsTabs = [
  { key: 'tiaohou', label: '调候' },
  { key: 'strength', label: '旺衰' },
  { key: 'geju', label: '格局' },
  { key: 'gongwei', label: '宫位' },
  { key: 'bingyao', label: '病药' },
  { key: 'shensha', label: '神煞' },
];
const tierKey = tc;
const posterPages = ref([]);
const pad = n => String(n).padStart(2, '0');
async function switchCalendar(c) {
  if (form.calendar === c) return;
  const [y, m, d] = (form.date || '').split('-').map(Number);
  if (y && m && d) {
    try {
      const r = c === 'lunar'
        ? await apiPost('/api/huangli/solar', { year: y, month: m, day: d, save: false })
        : await apiPost('/api/huangli/lunar', { year: y, month: m, day: d, leap: false, save: false });
      if (c === 'lunar' && r.lunar) form.date = `${r.lunar.year}-${pad(r.lunar.month)}-${pad(r.lunar.day)}`;
      else if (c === 'gregorian' && r.solar) form.date = `${r.solar.year}-${pad(r.solar.month)}-${pad(r.solar.day)}`;
    } catch {}
  }
  form.calendar = c;
}
async function run() {
  if (loading.value) return;
  loading.value = true;
  try {
    const [y, m, d] = form.date.split('-').map(Number);
    const payload = {
      calendar: form.calendar, year: y, month: m, day: d,
      hour: form.hour === '' ? 12 : Number(form.hour),
      hourUnknown: form.hour === '', gender: form.gender,
      longitude: form.longitude === '' ? null : Number(form.longitude),
    };
    data.value = await apiPost('/api/bazi/paipan', payload);
    posterPages.value = (await apiPost('/api/poster', {
      module: 'bazi', title: '四柱排盘参考',
      lines: [`四柱：${data.value.pillars.map(p => p.gan + p.zhi).join(' ')}`, data.value.traditionalNote],
    })).pages;
  } catch (e) { alert(e.message); }
  finally { loading.value = false; }
}
async function copySummary() {
  const t = `四柱：${data.value.pillars.map(p => p.gan+p.zhi).join(' ')}\n${data.value.traditionalNote}`;
  try { await navigator.clipboard.writeText(t); alert('已复制'); } catch { alert('当前环境不支持一键复制'); }
}
</script>
<style scoped>
.rhythm-tabs .chip { min-height: 34px; }
.rhythm-chart { display: flex; align-items: flex-end; gap: 4px; overflow-x: auto; padding: 8px 2px 4px; min-height: 130px; }
.rhythm-col { flex: 1 0 34px; min-width: 34px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; border: 0; background: transparent; padding: 0; font-family: inherit; }
.rhythm-score { font-size: 10px; color: var(--ink-2); }
.rhythm-bar { width: 100%; max-width: 30px; min-height: 8px; border-radius: 5px 5px 2px 2px; transition: opacity .15s; }
.rhythm-col:hover .rhythm-bar { opacity: .75; }
.rhythm-bar.tier-ok { background: var(--ok); }
.rhythm-bar.tier-mid { background: var(--warn); }
.rhythm-bar.tier-weak { background: var(--weak); }
.rhythm-label { font-size: 10px; color: var(--ink-2); white-space: nowrap; }
.rhythm-legend { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 8px; font-size: 11px; color: var(--ink-2); }
.rhythm-legend .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 3px; vertical-align: middle; }
.rhythm-legend .dot.ok { background: #6b9c7a; }
.rhythm-legend .dot.mid { background: #c79a55; }
.rhythm-legend .dot.weak { background: #b87063; }
.rhythm-note { font-size: 11px; margin-top: 8px; line-height: 1.6; }
.cal-grid { display: grid; gap: 6px; margin-top: 10px; }
.cal-item { display: flex; gap: 10px; font-size: 12px; line-height: 1.6; }
.cal-item b { flex: 0 0 72px; color: var(--ink); }
.cal-item span { flex: 1; color: var(--ink-2); }
.cal-flags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.cal-sheet-row { display: flex; flex-direction: column; gap: 3px; padding: 8px 0; border-bottom: 1px dashed var(--line); font-size: 12px; line-height: 1.65; }
.cal-sheet-row b { color: var(--ink); }
.cal-sheet-row span { color: var(--ink-2); }
.cal-sheet-row.lv-attention b { color: var(--warn); }
.classics-summary { margin: 10px 0 8px; padding: 10px 12px; background: var(--ok-bg, #f6f2e9); border-left: 3px solid var(--gold); font-size: 13px; line-height: 1.75; }
.classics-tabs { flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.classics-body { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; }
.classics-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.classics-body p { margin: 6px 0; font-size: 13px; line-height: 1.8; }
.classics-cite { font-size: 11px; margin-top: 6px; }
.classics-sources { margin-top: 8px; font-size: 11px; color: var(--ink-2); line-height: 1.6; }
.classics-palace { flex-wrap: wrap; font-size: 12px; }
</style>
