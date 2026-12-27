<template>
  <div class="page page-liuyao">
    <div class="page-title">六爻排盘</div>

    <!-- 中断恢复弹层 -->
    <div v-if="resumeSheet" class="sheet-mask" @click.self="resumeSheet = false">
      <div class="sheet">
        <div class="sheet-hd"><span>继续上次摇卦</span><button class="btn sm ghost" @click="resumeSheet = false">关闭</button></div>
        <p class="muted">检测到上次未完成摇卦（已摇 {{ draft.coins.length }}/6 爻），是否继续？</p>
        <div class="row">
          <button class="btn primary" @click="resumeDraft">继续上次摇卦</button>
          <button class="btn" @click="resetDraft">重新开始</button>
        </div>
      </div>
    </div>

    <!-- 起卦仪式：四种方式共用，凝神片刻再看卦象 -->
    <div v-if="ritual && !result" class="ritual-mask">
      <div class="ritual-box fx-stage">
        <div class="ritual-wheel">☯</div>
        <div class="ritual-ring"></div>
        <div class="ritual-halo fx-breathe-ring"></div>
        <div style="font-weight:700;margin-top:8px">凝神起卦…</div>
        <div class="muted" style="font-size:12px">{{ ritualLabel }}</div>
      </div>
    </div>

    <!-- 起卦表单 -->
    <template v-if="!result">
      <div class="card">
        <div class="field">
          <label>所问之事（限 60 字，可跳过；跳过后结果显示「默问」）</label>
          <textarea v-model="question" class="textarea" maxlength="60" placeholder="一事一卦，同一件事不重复起卦"></textarea>
          <div class="ask-row">
            <span class="muted">一事一卦，同一件事不重复起卦</span>
            <button class="ask-tip-btn" @click="askHelp = true">怎么问更清楚 ›</button>
          </div>
        </div>
        <div v-if="askHelp" class="sheet-mask" @click.self="askHelp = false">
          <div class="sheet">
            <div class="sheet-hd"><span>把问题说具体</span><button class="btn sm ghost" @click="askHelp = false">关闭</button></div>
            <p class="muted" style="margin:0 0 8px">一次只问一件事，交代清楚三点，解卦时更容易对照：</p>
            <div class="ask-points">
              <div><b>1</b> 已经发生了什么</div>
              <div><b>2</b> 需要在什么时候决定</div>
              <div><b>3</b> 最想梳理哪一点</div>
            </div>
            <div class="tip ask-example">示例：「收到一个新项目邀请，两周内答复，对工作量不确定，想梳理接之前该问清哪些事。」</div>
            <div class="row">
              <button class="btn primary" @click="fillExample">填入示例措辞</button>
              <button class="btn" @click="askHelp = false">自己来写</button>
            </div>
            <div class="muted" style="font-size:11px;margin-top:10px">提示只帮你把所问表述得更清楚；卦象说的是当下节奏，读的是节奏不是结局。</div>
          </div>
        </div>
        <div class="field">
          <label>起卦方式</label>
          <div class="row">
            <button v-for="m in methods" :key="m.value" class="chip" :class="{ active: method === m.value }" @click="method = m.value">{{ m.label }}</button>
          </div>
        </div>

        <!-- 铜钱摇卦 -->
        <template v-if="method === 'coins'">
          <div class="tip">铜钱有字面（乾隆通寶）与背（方孔四侧各一道竖纹）：以字为阳面、背为阴面。1背2字=少阳（—）、2背1字=少阴（--）、3背=老阳（○，动）、3字=老阴（×，动）。自下而上，初爻先摇。</div>
          <div class="coin-stage fx-stage" :class="{ 'is-rolling': rolling }">
            <div class="coin-progress">进度 {{ coins.length }}/6 · {{ ['初爻','二爻','三爻','四爻','五爻','上爻'][coins.length] || '已完成' }}</div>
            <div class="coin-row">
              <span v-for="(c, i) in rollingCoins" :key="i" class="coin" :class="[rolling ? 'coin-toss' : 'coin-land', c === '字' ? 'coin-word' : 'coin-back']" :style="{ animationDelay: (i * 0.07) + 's' }">
                <span class="coin-hole"></span>
                <template v-if="c === '字'">
                  <i class="coin-ch ch-top">乾</i><i class="coin-ch ch-bot">隆</i><i class="coin-ch ch-right">通</i><i class="coin-ch ch-left">寶</i>
                </template>
                <template v-else>
                  <i class="coin-back-bar bar-top"></i><i class="coin-back-bar bar-bot"></i>
                  <i class="coin-back-bar bar-left"></i><i class="coin-back-bar bar-right"></i>
                </template>
              </span>
            </div>
            <div v-if="!rolling && lastToss" class="coin-result fx-awaken">
              <b>{{ lastToss.name }}</b><span class="coin-symbol">{{ lastToss.symbol }}</span>
              <span class="tag" :class="lastToss.moving ? 'mid' : ''">{{ lastToss.moving ? '动爻' : '静爻' }}</span>
            </div>
            <div v-else-if="rolling" class="muted" style="font-size:12px">铜钱起落中，静心看它落下…</div>
            <div v-else class="muted" style="font-size:12px">点「开始摇卦」，看三枚铜钱逐次落定</div>
          </div>
          <!-- 六爻自下而上成形 -->
          <div v-if="coins.length" class="yao-build">
            <div v-for="i in 6" :key="i" class="yao-build-row" :class="{ done: coins.length >= (7 - i), fresh: coins.length === (7 - i) }">
              <span class="yao-build-label">{{ ['上','五','四','三','二','初'][i-1] }}</span>
              <span class="yao-build-symbol" :class="{ moving: yaoNameOf(coins[6-i]).moving }">{{ coins.length >= (7 - i) ? yaoNameOf(coins[6-i]).symbol : '·' }}</span>
              <span class="muted" style="font-size:11px">{{ coins.length >= (7 - i) ? yaoNameOf(coins[6-i]).name : '待摇' }}</span>
            </div>
          </div>
          <div class="row">
            <button class="btn primary fx-tap" :disabled="rolling || coins.length >= 6 || casting" @click="shakeCoin">{{ rolling ? '摇卦中…' : (coins.length ? '摇下一爻' : '开始摇卦') }}</button>
            <button class="btn" :disabled="rolling || !coins.length" @click="undoCoin">撤销上一爻</button>
            <button class="btn ghost" :disabled="rolling || !coins.length" @click="resetDraft">重新摇卦</button>
          </div>
          <div v-if="coins.length < 6" class="muted" style="margin-top:8px">还差 {{ 6 - coins.length }} 爻</div>
          <button v-else class="btn primary block fx-tap fx-glow" style="margin-top:10px" :disabled="casting" @click="submitCast">{{ casting ? '装卦中…' : '装卦并查看七层解读' }}</button>
        </template>

        <!-- 时间起卦 -->
        <template v-else-if="method === 'time'">
          <div class="field"><label>起卦时间</label><TraditionalTimePicker v-model="timeStr" /></div>
          <button class="btn primary block" :disabled="casting" @click="submitCast">{{ casting ? '起卦中…' : '时间起卦并查看结果' }}</button>
        </template>

        <!-- 数字起卦 -->
        <template v-else-if="method === 'number'">
          <div class="field">
            <label>输入 1–3 个数字（逗号分隔）</label>
            <input v-model="numbersStr" class="input" placeholder="如 3,5,2" />
          </div>
          <div class="row">
            <button class="btn ghost" @click="numbersStr = [1,2,3].map(() => Math.floor(Math.random()*99)+1).join(',')">随机生成</button>
            <button class="btn primary" :disabled="casting" @click="submitCast">{{ casting ? '起卦中…' : '数字起卦' }}</button>
          </div>
        </template>

        <!-- 手动排卦 -->
        <template v-else>
          <div class="tip">自下而上逐爻点选阴阳，可勾选动爻（老阳○/老阴×）。</div>
          <div v-for="i in 6" :key="i" class="yao-row">
            <b style="min-width:36px">{{ ['初','二','三','四','五','上'][i-1] }}爻</b>
            <button class="chip" :class="{ active: manual[i-1].yao === 1 }" @click="manual[i-1].yao = 1">阳 —</button>
            <button class="chip" :class="{ active: manual[i-1].yao === 0 }" @click="manual[i-1].yao = 0">阴 --</button>
            <label style="font-size:12px;display:flex;align-items:center;gap:4px"><input type="checkbox" v-model="manual[i-1].moving" /> 动爻</label>
          </div>
          <button class="btn primary block" style="margin-top:10px" :disabled="casting" @click="submitCast">手动排卦并查看结果</button>
        </template>
      </div>
    </template>

    <!-- 结果页 -->
    <template v-else>
      <div class="liuyao-result-grid">
      <div class="liuyao-left">
      <div class="card" style="border-top:3px solid var(--accent)">
        <div class="muted" style="font-size:12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
          <span>起卦时间：{{ fmtTime(cast.castTime) }}<template v-if="castLunar"> · {{ castLunar }}</template></span>
          <span>方式：{{ methodLabel }}</span>
          <span>所问：{{ cast.question }}</span>
        </div>
      </div>

      <div class="card">
        <div class="dual-gua">
          <div class="gua-col">
            <h4>本卦 · {{ cast.ben.name }}</h4>
            <div class="muted" style="text-align:center;font-size:12px">{{ cast.ben.fullName }} · {{ cast.palace }}宫 · {{ cast.relation }}</div>
            <div class="gua-lines fx-stagger">
              <div v-for="(y, i) in cast.ben.yaos.slice().reverse()" :key="y.pos" class="gua-line" :class="{ dong: y.moving }" :style="{ '--d': (i * 0.08) + 's' }" @click="openYao(cast.ben.order, y.pos, y)">
                {{ y.symbol }} <span style="font-size:11px;color:var(--ink-2);font-family:sans-serif">{{ y.liuqin }}·{{ y.branch }}{{ y.wuxing }}{{ y.shiying ? '·'+y.shiying : '' }}{{ y.kongwang ? '·空' : '' }}</span>
              </div>
            </div>
          </div>
          <div class="gua-col">
            <h4>变卦 · {{ cast.bian.name }}</h4>
            <div class="muted" style="text-align:center;font-size:12px">{{ cast.bian.fullName }}</div>
            <div class="gua-lines fx-stagger">
              <div v-for="(y, i) in cast.bian.yaos.slice().reverse()" :key="y.pos" class="gua-line" :style="{ '--d': (0.2 + i * 0.08) + 's' }">
                {{ y.symbol }} <span style="font-size:11px;color:var(--ink-2);font-family:sans-serif">{{ y.liuqin }}·{{ y.branch }}{{ y.wuxing }}{{ y.shiying ? '·'+y.shiying : '' }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="tip" style="margin-top:10px">本卦与变卦<TermHelp term="benBian" /> · {{ cast.isStatic ? '静卦（无动爻）' : '动爻：第 ' + cast.movingPositions.join('、') + ' 爻' }} · {{ cast.wangshuaiRef }}</div>
        <div class="muted" style="font-size:12px">卦辞：{{ cast.ben.ci }}</div>
        <div class="muted" style="font-size:12px">白话参考：{{ cast.ben.baihua }}</div>
      </div>

      </div>
      <div class="liuyao-right">
        <!-- 白话解卦：先给通俗版，大白话讲清这一卦说什么 -->
        <template v-if="interpret?.plain">
          <div class="section-title" style="margin-top:0">白话解卦 <span class="muted" style="font-size:12px;font-weight:400">用大白话讲这一卦</span></div>
          <div class="card fx-pop" style="border-top:3px solid var(--accent)">
            <div class="row" style="justify-content:space-between;align-items:center">
              <span class="fx-badge">{{ interpret.plain.fullName }}</span>
              <span><span class="tag" :class="tc(interpret.plain.tier)">{{ interpret.plain.tier }}</span> <span class="muted" style="font-size:12px">{{ interpret.plain.scoreNote }}</span></span>
            </div>
            <div class="fx-stagger">
              <div v-for="(s, i) in interpret.plain.sections" :key="s.key" class="plain-sec" :style="'--d:' + (i * .05) + 's'">
                <b>{{ s.title }}</b>
                <div class="plain-text">{{ s.text }}</div>
              </div>
            </div>
          </div>

          <div v-if="interpret.plain.methodPlain" class="card">
            <div class="section-title" style="margin-top:0;display:flex;align-items:center;justify-content:space-between">方法与白话释义 <span class="zm-seal">明法</span></div>
            <button class="btn sm" @click="mpOpen = !mpOpen">{{ mpOpen ? '收起白话释义' : '展开白话释义（' + interpret.plain.methodPlain.readings.length + ' 条）' }}</button>
            <MethodPlainPanel v-if="mpOpen" :data="interpret.plain.methodPlain" style="margin-top:10px" />
          </div>

          <div class="card" style="margin-bottom:12px">
            <button class="row plain-toggle" @click="showGlossary = !showGlossary">
              <b>排盘术语小抄（看不懂专业版时点这里）</b><span>{{ showGlossary ? '收起 ▴' : '展开 ▾' }}</span>
            </button>
            <div v-if="showGlossary" class="fx-stagger" style="margin-top:8px">
              <div v-for="(g, i) in interpret.plain.glossary" :key="g.term" class="yao-row" :style="'--d:' + (i * .03) + 's'">
                <b style="width:48px;flex:none">{{ g.term }}</b><span>{{ g.text }}</span>
              </div>
            </div>
            <div v-if="showGlossary && interpret.plain.yongshenPlain" class="tip" style="margin-top:8px">{{ interpret.plain.yongshenPlain }}</div>
          </div>
        </template>

        <div class="section-title">七层解读 <span class="muted" style="font-size:12px;font-weight:400">专业进阶 · 默认展开前三层</span></div>
        <LayerList v-if="interpret" :layers="interpret.layers" :tail="interpret.tail" :title="'六爻·' + cast.ben.name" />
        <div v-else class="loading">解读生成中…</div>

        <div class="section-title">进阶注解包 <span class="muted" style="font-size:12px;font-weight:400">用大白话读这一卦 · 附古籍对照</span></div>
        <AdUnlock unlock-key="annotation-pack" title="进阶注解 · 用大白话读这一卦" desc="站在起卦者角度逐爻解读，附卦辞、彖传、象传与逐爻原文对照，传统文化学习资料">
          <AnnotationPanel :order="cast.ben.order" />
        </AdUnlock>
      </div>
      </div>

      <ModuleSeal module="liuyao" />
      <ShareResultBar v-if="cast" module="liuyao" :result="cast" />
      <div class="card" style="margin-top:12px">
        <div class="row">
          <button class="btn primary" @click="showPoster = true">生成长图 / 分享</button>
          <button class="btn" @click="resetDraft">重摇一卦</button>
        </div>
        <div class="muted" style="margin-top:8px;font-size:12px">结果不可编辑，只能重摇；重摇不覆盖旧记录。</div>
      </div>
      <AdSlot type="banner" unit-key="banner" />

      <!-- 爻辞弹层 -->
      <div v-if="yaoDetail" class="sheet-mask" @click.self="yaoDetail = null">
        <div class="sheet">
          <div class="sheet-hd"><span>第 {{ yaoDetail.pos }} 爻 · {{ yaoDetail.yaoName }}</span><button class="btn sm ghost" @click="yaoDetail = null">关闭</button></div>
          <p><b>爻辞：</b>{{ yaoDetail.text || '该爻辞暂未收录' }}</p>
          <p><b>白话：</b>{{ yaoDetail.baihua || '该爻辞暂未收录' }}</p>
          <p><b>要点：</b>{{ yaoDetail.point || '—' }}</p>
          <div class="tip">六神·六亲·地支五行：{{ yaoDetail.liuqin }}·{{ yaoDetail.branch }}{{ yaoDetail.wuxing }}（{{ yaoDetail.liushen }}）<br>旺衰参考：{{ yaoDetail.wangshuai }}<br>动爻说明：{{ yaoDetail.moving ? '动爻，变卦对应爻已改变' : '静爻' }}</div>
        </div>
      </div>

      <!-- 长图/分享弹层 -->
      <div v-if="showPoster" class="sheet-mask" @click.self="showPoster = false">
        <div class="sheet">
          <div class="sheet-hd"><span>分享结果</span><button class="btn sm ghost" @click="showPoster = false">关闭</button></div>
          <div v-for="(p, i) in posterPages" :key="i" class="card" style="background:#fff">
            <div class="muted" style="font-size:12px">{{ cast.ben.name }} · 第 {{ p.page }} 页</div>
            <div style="white-space:pre-wrap;margin:8px 0;font-size:13px">{{ p.text }}</div>
          </div>
          <button class="btn primary block" @click="savePoster">生成并保存长图</button>
        </div>
      </div>
    </template>
    <DramaRitual mode="veil" :playing="veilPlaying" :label="veilLabel" :hold="780" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import ShareResultBar from '../components/ShareResultBar.vue';
import { ref, reactive, computed, onMounted } from 'vue';
import { apiPost } from '../utils/api.js';
import { load, save, remove, LIUYAO_DRAFT_KEY } from '../utils/storage.js';
import LayerList from '../components/LayerList.vue';
import AdUnlock from '../components/AdUnlock.vue';
import AdSlot from '../components/AdSlot.vue';
import AnnotationPanel from '../components/AnnotationPanel.vue';
import TermHelp from '../components/TermHelp.vue';
import DramaRitual from '../components/DramaRitual.vue';
import ModuleSeal from '../components/ModuleSeal.vue';
import TraditionalTimePicker from '../components/TraditionalTimePicker.vue';
import MethodPlainPanel from '../components/MethodPlainPanel.vue';
import { tierClass as tc } from '../utils/tier.js';

const question = ref('');
const askHelp = ref(false);
const EXAMPLE_QUESTION = '收到一个新项目邀请，两周内答复，对工作量不确定，想梳理接之前该问清哪些事。';
function fillExample() { question.value = EXAMPLE_QUESTION; askHelp.value = false; }
const method = ref('coins');
const methods = [
  { value: 'coins', label: '铜钱摇卦' }, { value: 'time', label: '时间起卦' },
  { value: 'number', label: '数字起卦' }, { value: 'manual', label: '手动排卦' },
];
const methodLabel = computed(() => methods.find(m => m.value === method.value)?.label || '');
const coins = ref([]);
const rolling = ref(false);
const rollingCoins = ref(['字', '字', '背']);
// 三枚铜钱按背数归爻：1背=少阳、2背=少阴、3背=老阳(动)、0背=老阴(动)
function yaoNameOf(group) {
  if (!group || group.length !== 3) return { name: '待摇', symbol: '·', moving: false };
  const backs = group.filter(c => c === '背').length;
  if (backs === 1) return { name: '少阳', symbol: '—', moving: false };
  if (backs === 2) return { name: '少阴', symbol: '--', moving: false };
  if (backs === 3) return { name: '老阳', symbol: '○', moving: true };
  return { name: '老阴', symbol: '×', moving: true };
}
const lastToss = computed(() => coins.value.length ? yaoNameOf(coins.value[coins.value.length - 1]) : null);
const casting = ref(false);
const ritual = ref(false);
const ritualLabel = ref('');
const timeStr = ref(localDateTime(new Date()));
const numbersStr = ref('3,5,2');
const manual = ref(Array.from({ length: 6 }, () => ({ yao: 1, moving: false })));
const result = ref(null);
const veilPlaying = ref(false);
const veilLabel = ref('卦成揭晓');
const cast = ref(null);
const castLunar = ref('');
const interpret = ref(null);
const showGlossary = ref(false);
const mpOpen = ref(false);
const yaoDetail = ref(null);
const showPoster = ref(false);
const posterPages = ref([]);
const resumeSheet = ref(false);
const draft = ref({ coins: [], question: '' });
onMounted(() => {
  const d = load(LIUYAO_DRAFT_KEY);
  if (d && Array.isArray(d.coins) && d.coins.length > 0 && d.coins.length < 6) {
    draft.value = d;
    resumeSheet.value = true;
  }
});

function shakeCoin() {
  if (rolling.value || coins.value.length >= 6) return;
  rolling.value = true;
  let ticks = 0;
  const timer = setInterval(() => {
    // 固定三枚铜钱，逐帧翻转（原实现只翻转两枚）
    rollingCoins.value = Array.from({ length: 3 }, () => ['字', '背'][Math.floor(Math.random() * 2)]);
    ticks++;
    if (ticks >= 8) {
      clearInterval(timer);
      const final = rollingCoins.value.slice();
      coins.value.push(final);
      save(LIUYAO_DRAFT_KEY, { coins: coins.value, question: question.value });
      rolling.value = false;
    }
  }, 110);
}
function undoCoin() { coins.value.pop(); save(LIUYAO_DRAFT_KEY, { coins: coins.value, question: question.value }); }
function resumeDraft() { coins.value = draft.value.coins; question.value = draft.value.question || ''; resumeSheet.value = false; }
function resetDraft() {
  remove(LIUYAO_DRAFT_KEY);
  coins.value = []; result.value = null; cast.value = null; interpret.value = null; showPoster.value = false; showGlossary.value = false; mpOpen.value = false;
}
function localDateTime(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fmtTime(t) {
  if (!t) return '';
  return `${t.year}-${String(t.month).padStart(2,'0')}-${String(t.day).padStart(2,'0')} ${String(t.hour).padStart(2,'0')}:${String(t.minute).padStart(2,'0')}`;
}
async function loadCastLunar(t) {
  castLunar.value = '';
  if (!t) return;
  try {
    const info = await apiPost('/api/huangli/solar', { year: t.year, month: t.month, day: t.day, save: false });
    const idx = Math.floor(((t.hour + 1) % 24) / 2);
    const branch = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'][idx];
    const gz = info.shichen?.[idx]?.gz || '';
    castLunar.value = `${info.lunar?.label || ''} · ${branch}时${gz ? '（' + gz + '）' : ''}`;
  } catch { castLunar.value = ''; }
}

async function submitCast() {
  if (casting.value) return;
  if (method.value === 'coins' && coins.value.length < 6) { alert(`还差 ${6 - coins.value.length} 爻`); return; }
  casting.value = true;
  ritual.value = true;
  ritualLabel.value = method.value === 'coins' ? '六爻既定，装卦成象…' : '铜钱起落，卦象渐成…';
  try {
    const payload = { method: method.value, question: question.value, time: timeStr.value ? new Date(timeStr.value).toISOString() : undefined };
    if (method.value === 'coins') payload.coins = coins.value;
    if (method.value === 'number') payload.numbers = numbersStr.value;
    if (method.value === 'manual') payload.manualLines = manual.value;
    // 仪式动画至少呈现 900ms，避免接口过快一闪而过
    const [c] = await Promise.all([
      apiPost('/api/liuyao/cast', payload),
      new Promise(r => setTimeout(r, 900)),
    ]);
    cast.value = c;
    veilLabel.value = `卦成 · ${c.ben.name}`;
    veilPlaying.value = true;
    result.value = true;
    ritual.value = false;
    remove(LIUYAO_DRAFT_KEY);
    loadCastLunar(c.castTime);
    interpret.value = await apiPost('/api/liuyao/interpret', { cast: c, question: c.question });
  } catch (e) { alert(e.message); }
  finally { casting.value = false; ritual.value = false; }
}

async function openYao(order, pos, y) {
  const h = await apiGetYao(order, pos);
  yaoDetail.value = { pos, yaoName: ['初','二','三','四','五','上'][pos-1] + '爻', ...y, ...h };
}
async function apiGetYao(order, pos) {
  const data = await apiPost('/api/meta/yao', { order, pos }).catch(() => null);
  return data || {};
}
async function savePoster() {
  try {
    posterPages.value = (await apiPost('/api/poster', {
      module: 'liuyao', title: '六爻·' + cast.value.ben.name,
      lines: interpret.value.layers.map(l => `${l.title}：${l.content}`),
    })).pages;
    showPoster.value = true;
  } catch (e) { alert(e.message); }
}
</script>
<style scoped>
.ask-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.ask-tip-btn { border: 0; background: transparent; color: var(--accent); font-size: 12px; font-weight: 600; padding: 8px 0 8px 10px; min-height: 40px; font-family: inherit; white-space: nowrap; }
.ask-points > div { display: flex; align-items: center; gap: 8px; padding: 7px 0; font-size: 14px; border-bottom: 1px dashed var(--line); }
.ask-points > div:last-child { border-bottom: 0; }
.ask-points b { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); font-size: 12px; flex: none; }
.ask-example { line-height: 1.7; }

/* 铜钱摇卦：三枚铜钱翻落 + 逐爻成形 */
.coin-stage { padding: 14px 12px 12px; margin: 10px 0; }
.coin-stage.is-rolling { background: radial-gradient(circle 150px at 50% 45%, rgba(166,58,42,.12), transparent 72%), radial-gradient(circle at 50% 35%, #fbf3e3 0%, #f2e9d5 62%, #e9ddc5 100%); }
.coin-progress { font-size: 13px; color: var(--ink-2); }
.coin-row { display: flex; justify-content: center; align-items: center; gap: 16px; min-height: 82px; margin: 10px 0 6px; }
/* 外圆内方古铜钱：钱体带内外廓，中央方孔，字面「乾隆通寶」四字，背面方孔四侧各铸一道竖纹 */
.coin { position: relative; display: inline-block; width: 64px; height: 64px; border-radius: 50%; border: 2px solid #9a7b4f; box-shadow: inset 0 0 0 3px rgba(255,248,225,.45), inset 0 0 0 5px rgba(122,92,48,.55), 0 3px 8px rgba(43,38,32,.18); }
.coin-word { background: radial-gradient(circle at 35% 30%, #f0dcaa 0%, #d9b775 52%, #b78d49 100%); }
.coin-back { background: radial-gradient(circle at 35% 30%, #efe8d9 0%, #d6ccb6 55%, #b5a88e 100%); border-color: #8d8068; box-shadow: inset 0 0 0 3px rgba(255,255,255,.4), inset 0 0 0 5px rgba(122,112,90,.45), 0 3px 8px rgba(43,38,32,.18); }
.coin-hole { position: absolute; top: 50%; left: 50%; width: 15px; height: 15px; transform: translate(-50%, -50%); background: #f7f1e3; border: 2px solid #8a6b3c; box-shadow: inset 0 1px 3px rgba(60,42,18,.45), 0 0 0 1px rgba(255,250,235,.6); }
.coin-back .coin-hole { border-color: #82765e; }
.coin-ch { position: absolute; font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 12px; font-weight: 700; line-height: 1; color: #5a3c1a; font-style: normal; }
/* 背面铸纹：方孔上下左右各一道竖道，仿满文/铸痕的凹凸质感 */
.coin-back-bar { position: absolute; width: 2px; height: 9px; border-radius: 1px; background: #6d6250; box-shadow: 1px 0 0 rgba(255,255,255,.45), inset 0 0 1px rgba(40,34,24,.4); font-style: normal; }
.bar-top { top: 9px; left: 50%; transform: translateX(-50%); }
.bar-bot { bottom: 9px; left: 50%; transform: translateX(-50%); }
.bar-left { left: 9px; top: 50%; transform: translateY(-50%); }
.bar-right { right: 9px; top: 50%; transform: translateY(-50%); }
.ch-top { top: 5px; left: 50%; transform: translateX(-50%); }
.ch-bot { bottom: 5px; left: 50%; transform: translateX(-50%); }
.ch-left { left: 5px; top: 50%; transform: translateY(-50%); }
.ch-right { right: 5px; top: 50%; transform: translateY(-50%); }
.coin.coin-toss { animation: coinFlip .24s linear infinite; }
.coin.coin-land { animation: coinLand .42s cubic-bezier(.2,1.3,.4,1) both; }
@keyframes coinFlip {
  0% { transform: translateY(0) rotateX(0) scale(1); }
  50% { transform: translateY(-12px) rotateX(180deg) scale(1.06); }
  100% { transform: translateY(0) rotateX(360deg) scale(1); }
}
@keyframes coinLand {
  0% { transform: translateY(-14px) rotateX(180deg) scale(.9); opacity: .5; }
  60% { transform: translateY(2px) rotateX(0) scale(1.08); opacity: 1; }
  100% { transform: translateY(0) rotateX(0) scale(1); }
}
.coin-result { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 4px; font-size: 13px; }
.coin-result b { font-size: 14px; }
.coin-symbol { font-family: monospace; font-size: 22px; line-height: 1; }
.yao-build { border: 1px solid var(--line); border-radius: 10px; background: var(--paper-2); padding: 6px 10px; margin-bottom: 12px; }
.yao-build-row { display: flex; align-items: center; gap: 10px; min-height: 26px; border-bottom: 1px dashed var(--line); }
.yao-build-row:last-child { border-bottom: 0; }
.yao-build-label { width: 22px; font-size: 11px; color: var(--ink-2); flex: none; }
.yao-build-symbol { width: 30px; text-align: center; font-family: monospace; font-size: 17px; flex: none; color: var(--ink-2); }
.yao-build-row.done .yao-build-symbol { color: var(--ink); font-weight: 700; }
.yao-build-row.done .yao-build-symbol.moving { color: var(--accent); }
.yao-build-row.fresh { animation: yaoAppear .5s cubic-bezier(.2,1.3,.4,1) both; }
@keyframes yaoAppear {
  0% { background: rgba(166,58,42,.16); transform: translateX(-8px); opacity: .4; }
  100% { background: transparent; transform: translateX(0); opacity: 1; }
}

/* 起卦仪式：四种方式共用 */
.ritual-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 125; background: rgba(43,38,32,.5); display: flex; align-items: center; justify-content: center; padding: 24px; }
.ritual-box { position: relative; width: 240px; min-height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; text-align: center; border-radius: 16px; padding: 20px; }
.ritual-wheel { font-size: 60px; line-height: 1; color: var(--accent); animation: ritualSpin 2.4s linear infinite; }
.ritual-halo { position: absolute; top: 50%; left: 50%; width: 180px; height: 180px; margin: -90px 0 0 -90px; border-radius: 50%; background: radial-gradient(circle, rgba(166,58,42,.16), transparent 68%); pointer-events: none; }
.ritual-ring { position: absolute; top: 50%; left: 50%; width: 150px; height: 150px; margin: -75px 0 0 -75px; border-radius: 50%; border: 1px dashed var(--gold); animation: ritualSpin 6s linear infinite reverse; opacity: .65; pointer-events: none; }
@keyframes ritualSpin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .coin.coin-toss, .coin.coin-land, .yao-build-row.fresh, .ritual-wheel, .ritual-ring { animation: none !important; }
}
</style>
