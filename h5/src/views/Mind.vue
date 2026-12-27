<template>
  <div class="page page-mind">
    <div class="page-title">心有灵犀 · 默念揭晓</div>
    <div class="tip" style="margin-top:0">
      先在心里默念，不要说出来；跟着节奏一步步来，最后揭晓的那一刻，往往正是你心里那个答案。本页为趣味心理互动，非读心与预测。
    </div>

    <div class="row" style="margin-bottom:14px">
      <button v-for="t in tabs" :key="t.k" class="chip" :class="{ active: tab === t.k }" @click="switchTab(t.k)">{{ t.ico }} {{ t.name }}</button>
    </div>

    <!-- ① 六牌问心 · 逐幕读心仪式（金光巡牌锁定默想的那一张，逐幕揭晓） -->
    <template v-if="tab === 'mindcard'">
      <DramaRitual
        :acts="mindActs"
        :act="mindAct"
        seal="问心"
        :space="mindAct !== 2"
        :show-next="mindAct < mindActs.length - 1 && mindAct !== 2"
        next-label="下一幕 →"
        done-label="揭晓"
        @next="mindAct += 1"
        @done="mindAct = mindActs.length - 1"
      >
        <template #stage="{ act, index }">
          <template v-if="index === 1">
            <div class="dr-cards">
              <div v-for="(c, i) in mindCards" :key="c.no" class="dr-card" :style="{ '--d': (i * .06) + 's' }">
                <span class="dr-card-no">第 {{ c.no }} 张</span>
                <span class="dr-card-glyph">{{ c.glyph }}</span>
                <span class="dr-card-name">{{ c.name }}</span>
              </div>
            </div>
            <p class="dr-notice">不要用鼠标点击它 · 只需在心里记住它</p>
          </template>

          <template v-else-if="index === 2">
            <div class="dr-cards">
              <div v-for="(c, i) in mindCards" :key="c.no" class="dr-card"
                :class="{ sensing: i === mindCursor }">
                <span class="dr-card-no">第 {{ c.no }} 张</span>
                <span class="dr-card-glyph">{{ c.glyph }}</span>
                <span class="dr-card-name">{{ c.name }}</span>
              </div>
            </div>
            <p class="dr-notice">{{ act.sub }}</p>
            <button class="btn primary fx-tap dr-sense-btn" :disabled="!mindArmed || mindLocked" @click="lockMindPick">
              {{ mindArmed ? '就是这一张 · 敲空格键' : '凝神待启…' }}
            </button>
          </template>

          <template v-else-if="index === 3">
            <div class="dr-cards">
              <div v-for="(c, i) in mindCards" :key="c.no" class="dr-card"
                :class="{ taken: i !== mindPick, chosen: i === mindPick }"
                :style="{ '--d': (i * .05) + 's' }">
                <span class="dr-card-no">第 {{ c.no }} 张</span>
                <span class="dr-card-glyph">{{ c.glyph }}</span>
                <span class="dr-card-name">{{ c.name }}</span>
              </div>
            </div>
          </template>

          <template v-else-if="index === 4">
            <div class="dr-reveal-box fx-pop">
              <div class="muted" style="font-size:12px">取走的那一张 · 第 {{ mindChosen.no }} 张</div>
              <div style="font-size:38px;line-height:1.3;color:var(--accent)">{{ mindChosen.glyph }}</div>
              <b>{{ mindChosen.name }}</b>
              <div class="muted" style="margin-top:6px">「{{ mindChosen.line }}」</div>
            </div>
            <p class="dr-notice" style="margin-top:10px">落子皆无悔，自省常守静 · 正是你心里默想的那一张</p>
          </template>
        </template>

        <template #after="{ index }">
          <template v-if="index === 4">
            <div class="row" style="margin-top:12px">
              <button class="btn fx-tap" style="flex:1" @click="resetMindCard">再演一次</button>
              <button class="btn primary fx-tap" style="flex:1" @click="switchTab('number')">换个玩法：默念数字</button>
            </div>
            <button class="btn ghost sm" style="width:100%;margin-top:8px" @click="mindSecret = !mindSecret">
              {{ mindSecret ? '收起机关说明' : '戏法是怎么变的？' }}
            </button>
            <div v-if="mindSecret" class="dr-secret">
              机关不在牌上，而在第三幕那圈巡游的金光：你在光掠过心里默想的那一张时敲下空格或按下按钮，仪式便记下了这一张，随后取走、揭晓的正是它。此为趣味心理互动，并非读心或预测，只为留一刻「被看穿」的戏趣。
            </div>
          </template>
        </template>
      </DramaRitual>
    </template>

    <!-- ② 默念数字读心（四张二进制卡，100% 还原 1–9） -->
    <template v-else-if="tab === 'number'">
      <div class="fx-stage fx-focus" v-if="step === 0">
        <div class="fx-float" style="font-size:46px">🔮</div>
        <div style="font-size:17px;font-weight:700;margin:10px 0 4px">请在心里默念 1～9 的一个数字</div>
        <div class="muted">牢牢记住它，不用输入、也别说出来</div>
        <button class="btn primary fx-tap" style="margin-top:18px;min-width:160px" @click="step = 1">我默念好了，开始感应 →</button>
      </div>

      <template v-else-if="step >= 1 && step <= 4">
        <div class="card fx-pop" :key="'c'+step">
          <div class="muted" style="font-size:12px">第 {{ step }} / 4 张 · 凭第一感觉作答</div>
          <div class="section-title" style="margin:8px 0 4px">{{ cards[step-1].title }}</div>
          <div class="fx-stage" style="margin:10px 0;padding:18px 10px">
            <div class="row" style="justify-content:center;gap:10px">
              <span v-for="n in cards[step-1].nums" :key="n" class="mind-num">{{ n }}</span>
            </div>
          </div>
          <div class="muted" style="text-align:center;margin-bottom:12px">你默念的数字，在这张卡上吗？</div>
          <div class="row">
            <button class="btn fx-tap" style="flex:1" @click="answer(true)">✓ 在</button>
            <button class="btn fx-tap" style="flex:1" @click="answer(false)">✕ 不在</button>
          </div>
        </div>
      </template>

      <template v-else>
        <div v-if="loading" class="fx-stage fx-focus">
          <div class="fx-float" style="font-size:42px">✨</div>
          <div style="margin-top:10px;font-weight:700">凝神感应中…</div>
          <div class="muted">把你选中的线索收拢起来</div>
        </div>
        <div v-else class="card fx-pop" style="text-align:center;border-top:3px solid var(--accent)">
          <div class="fx-confetti" v-if="celebrate">
            <i v-for="i in 14" :key="i" :style="confettiStyle(i)"></i>
          </div>
          <span class="fx-badge">心有灵犀</span>
          <div v-if="reveal.valid" class="fx-stage" style="margin:14px 0;padding:22px">
            <div class="muted" style="font-size:12px">你心里默念的数字，是——</div>
            <div class="mind-reveal fx-pop">{{ reveal.number }}</div>
            <div style="color:var(--accent);font-weight:700;margin-top:6px">正是这个数，对吗？</div>
          </div>
          <div v-else class="tip warn" style="margin:14px 0">四张卡都选了「不在」，1～9 的数字必然至少出现在一张卡上，再试一次吧。</div>
          <div class="muted" style="text-align:left;line-height:1.7">{{ reveal.note }}</div>
          <div class="section-title" style="margin:16px 0 4px">互动文化解读</div>
          <EssayBody :essay="reveal.essay" />
          <div class="row" style="margin-top:12px">
            <button class="btn fx-tap" style="flex:1" @click="resetNumber">再玩一次</button>
            <button class="btn primary fx-tap" style="flex:1" @click="switchTab('lot')">换个玩法：默念抽签</button>
          </div>
        </div>
      </template>
    </template>

    <!-- ② 默念抽签 / ③ 默念翻牌 -->
    <template v-else>
      <div class="fx-stage fx-focus" v-if="castStep === 0">
        <div class="fx-float" style="font-size:46px">{{ tab === 'lot' ? '🎋' : '🃏' }}</div>
        <div style="font-size:17px;font-weight:700;margin:10px 0 4px">{{ tab === 'lot' ? '静心默念一件事' : '静心默念一个念头' }}</div>
        <div class="muted">不用写下来，放在心里就好</div>
        <input v-model="question" class="input" style="margin-top:14px;max-width:320px" placeholder="（可选）也可以记一句此刻的心情" />
        <button class="btn primary fx-tap" style="margin-top:14px;min-width:180px" @click="startCast">
          {{ tab === 'lot' ? '默念好了，摇一支签 →' : '默念好了，翻一张牌 →' }}
        </button>
      </div>

      <div v-else-if="castStep === 1" class="fx-stage fx-focus">
        <div v-if="tab === 'lot'" class="tube fx-shake">🎋</div>
        <div v-else class="deck">
          <div class="mini-card fx-shuffle" style="--i:0">🂠</div>
          <div class="mini-card fx-shuffle" style="--i:1;animation-delay:.12s">🂠</div>
          <div class="mini-card fx-shuffle" style="--i:2;animation-delay:.24s">🂠</div>
        </div>
        <div style="margin-top:14px;font-weight:700">{{ tab === 'lot' ? '签筒轻摇，静待一签…' : '洗牌凝神，静待一牌…' }}</div>
        <div class="muted">把注意力放在刚才默念的那一念上</div>
      </div>

      <div v-else class="card fx-pop" style="border-top:3px solid var(--accent)">
        <div class="fx-confetti" v-if="celebrate"><i v-for="i in 14" :key="i" :style="confettiStyle(i)"></i></div>
        <span class="fx-badge">{{ tab === 'lot' ? '灵签揭晓' : '牌面揭晓' }}</span>
        <div class="muted" style="margin:8px 0">{{ revealCast.note }}</div>

        <template v-if="tab === 'lot'">
          <div class="fx-stage fx-stick-out" style="margin:12px 0;padding:20px">
            <div class="row" style="justify-content:center;gap:6px;margin-bottom:6px">
              <span class="tag">第 {{ revealCast.no }} 签</span>
              <span class="tag" :class="tc(gradeTier(revealCast.grade))">传统签等 · {{ revealCast.grade }}</span>
            </div>
            <div v-for="(line, i) in revealCast.poem" :key="i" class="lot-line">{{ line }}</div>
          </div>
          <div class="card" style="margin-bottom:8px"><b>签解</b><p>{{ revealCast.meaning }}</p><p class="muted">{{ revealCast.story }}</p></div>
          <div class="tip"><b>行动提示：</b>{{ revealCast.advice }}</div>
        </template>

        <template v-else>
          <div class="fx-stage fx-pop" style="margin:12px 0;padding:22px">
            <div style="font-size:42px">{{ revealCast.cards?.[0]?.symbol }}</div>
            <div style="font-size:18px;font-weight:700;margin-top:4px">{{ revealCast.cards?.[0]?.name }}</div>
            <div class="muted" style="font-size:12px">{{ revealCast.cards?.[0]?.en }} · {{ revealCast.cards?.[0]?.reversed ? '逆位' : '正位' }}</div>
          </div>
          <div class="row" style="margin:8px 0">
            <span v-for="(k, i) in revealCast.cards?.[0]?.keywords" :key="i" class="tag">{{ k }}</span>
          </div>
          <div class="tip">{{ revealCast.cards?.[0]?.text }}</div>
        </template>

        <div class="section-title" style="margin:16px 0 4px">互动文化解读</div>
        <EssayBody :essay="revealCast.essay" />
        <div class="row" style="margin-top:12px">
          <button class="btn fx-tap" style="flex:1" @click="castStep = 0">再默念一次</button>
          <button class="btn primary fx-tap" style="flex:1" @click="switchTab(tab === 'lot' ? 'tarot' : 'number')">
            {{ tab === 'lot' ? '试试默念翻牌' : '试试默念数字' }}
          </button>
        </div>
      </div>
    </template>

    <div v-if="err" class="error-box">{{ err }}</div>
    <DramaRitual mode="veil" :playing="veilPlaying" :label="castStep >= 2 ? '灵犀揭晓' : '凝神感应'" :hold="760" @done="veilPlaying = false" />
  </div>
</template>
<script setup>
import { ref, reactive, computed, watch, onUnmounted } from 'vue';
import { apiPost } from '../utils/api.js';
import { tierClass as tc } from '../utils/tier.js';
import EssayBody from '../components/EssayBody.vue';
import DramaRitual from '../components/DramaRitual.vue';
import { BAGUA } from '../config/symbols.js';
const GRADE_TIER = { 上上: '上吉', 上吉: '大吉', 中吉: '中吉', 中平: '中吉', 中下: '凶', 下下: '凶' };
const gradeTier = g => GRADE_TIER[g] || '中吉';

const tabs = [
  { k: 'mindcard', name: '六牌问心', ico: '🎭' },
  { k: 'number', name: '默念数字', ico: '🔢' },
  { k: 'lot', name: '默念抽签', ico: '🎋' },
  { k: 'tarot', name: '默念翻牌', ico: '🃏' },
];
// 六张玄门牌取后天八卦之六，符号统一由 symbols.js 真相源取用
const mindCards = [
  { no: '一', ...BAGUA[0], line: '天行健，君子以自强不息' },
  { no: '二', ...BAGUA[1], line: '泽润万物，言笑有度' },
  { no: '三', ...BAGUA[2], line: '明两作离，照见本心' },
  { no: '四', ...BAGUA[3], line: '雷动而醒，起于静处' },
  { no: '五', ...BAGUA[4], line: '风入无痕，顺时而入' },
  { no: '六', ...BAGUA[5], line: '水洊至，习坎而守静' },
].map(c => ({ no: c.no, glyph: c.sym, name: `${c.name} · ${c.image}`, line: c.line }));
const mindActs = [
  { title: '入场 · 起幕', line: '稍候，我将引你入一场心念之局……', sub: '你只是此局中的一念；不须输入，只须默想', curtain: '起幕' },
  { title: '六牌列阵', line: '眼前六牌，默想其中一张', sub: '默默的想，不要用手指点它，但要记住它', curtain: '列阵' },
  { title: '凝神 · 感应', line: '我不认识你，也看不见你；但我能了解你的心念……', sub: '默想你的那一张：金光落到它上面时，敲空格键或点下方按钮', curtain: '凝神' },
  { title: '取牌 · 看！', line: '看！我取走了——你的那一张！', sub: '落子皆无悔，此刻牌已离阵', curtain: '取牌' },
  { title: '揭晓 · 问心', line: '问道先问心，心诚方为正', sub: '此局只留一刻戏趣，不为预测', curtain: '揭晓' },
];
const cards = [
  { bit: 1, title: '第一张 · 灵犀卡', nums: [1, 3, 5, 7, 9] },
  { bit: 2, title: '第二张 · 灵犀卡', nums: [2, 3, 6, 7] },
  { bit: 4, title: '第三张 · 灵犀卡', nums: [4, 5, 6, 7] },
  { bit: 8, title: '第四张 · 灵犀卡', nums: [8, 9] },
];
const tab = ref('mindcard');
const mindAct = ref(0);
const mindPick = ref(-1);
const mindCursor = ref(0);
const mindArmed = ref(false);
const mindLocked = ref(false);
const mindSecret = ref(false);
const mindChosen = computed(() => mindCards[Math.max(0, mindPick.value)]);
const step = ref(0);
const flags = reactive([false, false, false, false]);
const reveal = ref(null);
const castStep = ref(0);
const veilPlaying = ref(false);
const revealCast = ref(null);
const question = ref('');
const loading = ref(false);
const celebrate = ref(false);
const err = ref('');
let timer = null;
let mindSweepTimer = null;
let mindArmTimer = null;
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

function stopMindSweep() {
  clearInterval(mindSweepTimer);
  clearTimeout(mindArmTimer);
  mindSweepTimer = null;
  mindArmTimer = null;
  mindArmed.value = false;
  window.removeEventListener('keydown', onMindKey);
}
function onMindKey(e) {
  if (e.key !== ' ' && e.code !== 'Space' && e.key !== 'Enter') return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  e.preventDefault();
  lockMindPick();
}
function lockMindPick() {
  if (tab.value !== 'mindcard' || mindAct.value !== 2 || mindLocked.value || !mindArmed.value) return;
  mindLocked.value = true;
  mindPick.value = mindCursor.value;
  stopMindSweep();
  mindAct.value = 3;
}
// 第三幕金光巡牌：不点击牌面，光掠过默想的那一张时敲空格/点按钮即锁定
watch([tab, mindAct], ([t, a]) => {
  if (t !== 'mindcard' || a !== 2) { stopMindSweep(); return; }
  mindCursor.value = 0;
  mindArmed.value = false;
  mindLocked.value = false;
  // 等布幕落定再起巡，避免幕间误触
  mindArmTimer = setTimeout(() => {
    mindArmed.value = true;
    window.addEventListener('keydown', onMindKey);
  }, 520);
  mindSweepTimer = setInterval(() => {
    mindCursor.value = (mindCursor.value + 1) % mindCards.length;
  }, 640);
});
onUnmounted(() => { clearTimeout(timer); stopMindSweep(); });

function confettiStyle(i) {
  const ang = (i / 14) * Math.PI * 2;
  const dist = 70 + (i % 4) * 22;
  return { '--dx': `${Math.cos(ang) * dist}px`, '--dy': `${Math.sin(ang) * dist}px`, '--rot': `${(i * 37) % 360}deg`, animationDelay: `${(i % 5) * .04}s` };
}
function resetMindCard() {
  stopMindSweep();
  mindAct.value = 0;
  mindPick.value = -1;
  mindCursor.value = 0;
  mindLocked.value = false;
  mindSecret.value = false;
}
function switchTab(k) {
  tab.value = k; step.value = 0; castStep.value = 0;
  reveal.value = null; revealCast.value = null; celebrate.value = false; veilPlaying.value = false; err.value = '';
  if (k === 'mindcard') resetMindCard();
}
function resetNumber() {
  step.value = 0; flags.forEach((_, i) => { flags[i] = false; });
  reveal.value = null; celebrate.value = false;
}
function answer(yes) {
  flags[step.value - 1] = yes;
  step.value += 1;
  if (step.value > 4) {
    loading.value = true;
    later(async () => {
      try {
        reveal.value = await apiPost('/api/mind/reveal-number', { flags: [...flags] });
        celebrate.value = Boolean(reveal.value.valid);
      } catch (e) { err.value = e.message; }
      finally { loading.value = false; }
    }, 850);
  }
}
async function startCast() {
  castStep.value = 1; err.value = '';
  later(async () => {
    try {
      revealCast.value = await apiPost('/api/mind/reveal-cast', { mode: tab.value === 'lot' ? 'lot' : 'tarot', question: question.value, save: false });
      castStep.value = 2; celebrate.value = true; veilPlaying.value = true;
    } catch (e) { castStep.value = 0; err.value = e.message; }
  }, 1650);
}
</script>
<style scoped>
.mind-num { display:inline-flex; align-items:center; justify-content:center; width:52px; height:52px; border-radius:12px; background:var(--paper-2); border:1px solid var(--line); font-size:22px; font-weight:700; box-shadow:var(--shadow); }
.mind-reveal { font-size:76px; font-weight:800; line-height:1.1; color:var(--accent); text-shadow:0 4px 16px rgba(166,58,42,.18); }
.lot-line { font-size:19px; font-weight:700; letter-spacing:2px; margin:6px 0; }
.tube { font-size:64px; }
.deck { position:relative; height:110px; width:130px; display:flex; align-items:center; justify-content:center; }
.mini-card { position:absolute; width:74px; height:104px; border-radius:10px; background:var(--paper-2); border:2px solid var(--accent); color:var(--accent); font-size:38px; display:flex; align-items:center; justify-content:center; box-shadow:var(--shadow); }
.mini-card:nth-child(2){ transform:rotate(8deg); } .mini-card:nth-child(3){ transform:rotate(-8deg); }
.fx-confetti i { z-index:5; }
</style>
