<template>
  <div class="zm-atlas" :class="['zm-atlas-' + variant, { 'is-spin': spin && variant === 'compass' }]" :style="{ width: size + 'px', height: size + 'px' }" :aria-hidden="decorative ? 'true' : undefined" role="img" :aria-label="decorative ? undefined : label">
    <svg viewBox="0 0 320 320" :width="size" :height="size" aria-hidden="true">
      <!-- 天球罗盘：黄道十二宫、月相、十二地支、八卦、八角星与朱砂指针 -->
      <g v-if="variant === 'compass'">
        <g class="ma-outer">
          <circle cx="160" cy="160" r="148" class="ma-line ma-faint" />
          <circle cx="160" cy="160" r="136" class="ma-line" />
          <circle cx="160" cy="160" r="120" class="ma-line ma-faint" />
          <circle cx="160" cy="160" r="106" class="ma-line ma-dash" />
          <circle cx="160" cy="160" r="82" class="ma-line" />
          <!-- 十二宫刻度与罗马数字 -->
          <g v-for="(r, i) in romans" :key="'r' + i" :transform="'rotate(' + (i * 30 - 90) + ' 160 160)'">
            <line x1="160" y1="24" x2="160" y2="40" class="ma-line ma-faint" />
            <text x="160" y="52" text-anchor="middle" class="ma-num">{{ r }}</text>
          </g>
          <!-- 外环月相：盈亏十二象 -->
          <g v-for="(m, i) in moons" :key="'m' + i" :transform="'rotate(' + (i * 30 - 90) + ' 160 160) translate(160 12)'">
            <circle cx="0" cy="0" r="6.5" class="ma-moon-base" />
            <path :d="m" class="ma-moon-lit" />
          </g>
        </g>
        <!-- 十二地支与二十八星宿中环：与外环同向、较慢；不依赖字符字体 -->
        <g class="ma-branches">
          <g v-for="(z, i) in branches" :key="'z' + i" :transform="'rotate(' + (i * 30 - 90) + ' 160 160)'">
            <text x="160" y="70" text-anchor="middle" class="ma-glyph">{{ z }}</text>
          </g>
          <!-- 二十八星宿环：四象各七宿，朱砂点记四象分野 -->
          <g v-for="(x, i) in xingxiu" :key="'x' + i" :transform="'rotate(' + (i * (360 / 28) - 90) + ' 160 160)'">
            <text x="160" y="34" text-anchor="middle" class="ma-xiu-glyph">{{ x.name }}</text>
            <circle v-if="i % 7 === 0" cx="160" cy="24" r="2" class="ma-xiu-mark" />
          </g>
        </g>
        <!-- 内圆八卦矢量三爻：与外环反向快转 -->
        <g class="ma-trigrams">
          <g v-for="(t, i) in trigrams" :key="'t' + i" :transform="'rotate(' + (i * 45 - 90) + ' 160 160)'">
            <rect v-for="(bar, j) in t" :key="j" x="148" :y="87 + j * 7" :width="bar ? 24 : 10" height="3" rx="1" class="ma-bar" />
            <rect v-if="!t[0]" x="162" y="87" width="10" height="3" rx="1" class="ma-bar" />
            <rect v-if="!t[1]" x="162" y="94" width="10" height="3" rx="1" class="ma-bar" />
            <rect v-if="!t[2]" x="162" y="101" width="10" height="3" rx="1" class="ma-bar" />
          </g>
        </g>
        <!-- 十字准线与内环八角星 -->
        <line x1="160" y1="14" x2="160" y2="306" class="ma-line ma-faint" />
        <line x1="14" y1="160" x2="306" y2="160" class="ma-line ma-faint" />
        <circle cx="160" cy="160" r="58" class="ma-line ma-faint" />
        <rect x="121" y="121" width="78" height="78" class="ma-line ma-faint" />
        <rect x="121" y="121" width="78" height="78" transform="rotate(45 160 160)" class="ma-line ma-faint" />
        <polygon points="160,104 166,154 216,160 166,166 160,216 154,166 104,160 154,154" class="ma-star" />
        <!-- 朱砂指针：按十二地支方位随机指向 -->
        <g class="ma-needle" :style="{ transform: 'rotate(' + needleAngle + 'deg)' }">
          <polygon points="160,112 164,160 160,170 156,160" class="ma-needle-red" />
          <polygon points="160,208 164,160 160,150 156,160" class="ma-needle-pale" />
        </g>
        <circle cx="160" cy="160" r="8" class="ma-hub" />
        <text x="160" y="254" text-anchor="middle" class="ma-center-word">易</text>
      </g>

      <!-- 星轨：同心细圆、虚线弧、八角星芒与散点星 -->
      <g v-else-if="variant === 'stars'">
        <circle cx="160" cy="160" r="148" class="ma-line ma-dash ma-faint" />
        <circle cx="160" cy="160" r="118" class="ma-line ma-faint" />
        <circle cx="160" cy="160" r="86" class="ma-line ma-dash" />
        <circle cx="160" cy="160" r="52" class="ma-line ma-faint" />
        <path d="M 22 160 A 138 138 0 0 1 160 22" class="ma-arc" />
        <path d="M 298 160 A 138 138 0 0 1 160 298" class="ma-arc ma-faint" />
        <polygon points="160,72 168,152 248,160 168,168 160,248 152,168 72,160 152,152" class="ma-star-big" />
        <polygon points="160,110 164,156 210,160 164,164 160,210 156,164 110,160 156,156" class="ma-star" />
        <g v-for="(p, i) in starDots" :key="'s' + i">
          <path :d="'M ' + p.x + ' ' + (p.y - p.r) + ' L ' + (p.x + 1.5) + ' ' + (p.y - 1.5) + ' L ' + (p.x + p.r) + ' ' + p.y + ' L ' + (p.x + 1.5) + ' ' + (p.y + 1.5) + ' L ' + p.x + ' ' + (p.y + p.r) + ' L ' + (p.x - 1.5) + ' ' + (p.y + 1.5) + ' L ' + (p.x - p.r) + ' ' + p.y + ' L ' + (p.x - 1.5) + ' ' + (p.y - 1.5) + ' Z'" class="ma-star-dot" />
        </g>
        <circle cx="160" cy="160" r="6" class="ma-hub" />
      </g>

      <!-- 月相环：盈亏八相与星点 -->
      <g v-else-if="variant === 'moon'">
        <circle cx="160" cy="160" r="140" class="ma-line ma-dash ma-faint" />
        <circle cx="160" cy="160" r="104" class="ma-line ma-faint" />
        <circle cx="160" cy="160" r="66" class="ma-line ma-dash" />
        <g v-for="(m, i) in moons" :key="'pm' + i" :transform="'rotate(' + (i * 30 - 90) + ' 160 160) translate(160 42)'">
          <circle cx="0" cy="0" r="10" class="ma-moon-base" />
          <path :d="m" class="ma-moon-lit" />
        </g>
        <circle cx="160" cy="160" r="28" class="ma-moon-base ma-moon-center" />
        <path :d="moons[4]" transform="translate(160 160) scale(1.9) translate(-160 -160)" class="ma-moon-lit" />
        <circle cx="160" cy="160" r="34" class="ma-line ma-faint" />
      </g>

      <!-- 玄印：六合几何 + 朱砂菱印 -->
      <g v-else>
        <circle cx="160" cy="160" r="132" class="ma-line ma-faint" />
        <polygon points="160,28 274,94 274,226 160,292 46,226 46,94" class="ma-line" />
        <polygon points="160,42 262,101 262,219 160,278 58,219 58,101" transform="rotate(30 160 160)" class="ma-line ma-dash ma-faint" />
        <polygon points="160,76 171,149 244,160 171,171 160,244 149,171 76,160 149,149" class="ma-star" />
        <rect x="132" y="132" width="56" height="56" rx="4" class="ma-seal" />
        <rect x="138" y="138" width="44" height="44" rx="2" class="ma-seal-inner" />
        <text x="160" y="170" text-anchor="middle" class="ma-seal-word">问心</text>
      </g>
    </svg>
  </div>
</template>
<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { XINGXIU_28 } from '../config/symbols.js';

const props = defineProps({
  variant: { type: String, default: 'compass' }, // compass | stars | moon | sigil
  size: { type: [Number, String], default: 280 },
  spin: { type: Boolean, default: true },
  decorative: { type: Boolean, default: true },
});
// 朱砂指针按十二地支方位（30° 档）随机寻向，每次避开当前方位
const needleAngle = ref(0);
let needleTimer = null;
function aimNeedle() {
  let idx = Math.floor(Math.random() * 12);
  if (idx * 30 === needleAngle.value) idx = (idx + 1 + Math.floor(Math.random() * 11)) % 12;
  needleAngle.value = idx * 30;
}
onMounted(() => {
  if (props.variant !== 'compass' || !props.spin) return;
  aimNeedle();
  needleTimer = setInterval(aimNeedle, 2600);
});
onUnmounted(() => clearInterval(needleTimer));

const label = computed(() => ({
  compass: '天球罗盘：黄道十二宫、月相、二十八星宿、十二地支与八卦',
  stars: '星轨与八角星芒纹',
  moon: '月相盈亏环',
  sigil: '六合玄印',
}[props.variant] || '玄门图形'));

const xingxiu = XINGXIU_28;
const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 先天八卦三爻（自下而上，1=实线、0=断线）：乾兑离震巽坎艮坤
const trigrams = [[1,1,1], [1,1,0], [1,0,1], [1,0,0], [0,1,1], [0,1,0], [0,0,1], [0,0,0]];
const starDots = [
  { x: 58, y: 96, r: 7 }, { x: 264, y: 88, r: 9 }, { x: 244, y: 248, r: 6 },
  { x: 74, y: 230, r: 8 }, { x: 160, y: 36, r: 5 }, { x: 286, y: 168, r: 5 },
];

// 十二相月相轮廓（局部坐标，圆心 0,0，半径 6.5 或 10）
function moonPath(r, phase) {
  const top = 'M 0 ' + (-r);
  const arc = {
    0: '',
    1: ` A ${r} ${r} 0 0 1 0 ${r} A ${(r * .68).toFixed(1)} ${r} 0 0 0 0 ${-r} Z`,
    2: ` A ${r} ${r} 0 0 1 0 ${r} Z`,
    3: ` A ${r} ${r} 0 0 1 0 ${r} A ${(r * .68).toFixed(1)} ${r} 0 0 1 0 ${-r} Z`,
    4: ` A ${r} ${r} 0 1 1 0 ${r} A ${r} ${r} 0 1 1 0 ${-r} Z`,
    5: ` A ${r} ${r} 0 0 0 0 ${r} A ${(r * .68).toFixed(1)} ${r} 0 0 0 0 ${-r} Z`,
    6: ` A ${r} ${r} 0 0 0 0 ${r} Z`,
    7: ` A ${r} ${r} 0 0 0 0 ${r} A ${(r * .68).toFixed(1)} ${r} 0 0 1 0 ${-r} Z`,
  };
  return top + arc[phase];
}
const moons = computed(() => {
  const r = props.variant === 'moon' ? 10 : 6.5;
  return [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3].map(p => moonPath(r, p));
});
</script>
<style scoped>
.zm-atlas { display: block; max-width: 100%; pointer-events: none; }
.zm-atlas svg { display: block; width: 100%; height: auto; }
.ma-line { fill: none; stroke: var(--ma-line, #a88446); stroke-width: .9; }
.ma-faint { opacity: .5; }
.ma-dash { stroke-dasharray: 2 6; }
.ma-arc { fill: none; stroke: var(--ma-line, #a88446); stroke-width: 1.1; opacity: .72; }
.ma-num { fill: var(--ma-line, #a88446); font-size: 9px; font-family: Georgia, "Times New Roman", serif; letter-spacing: 1px; opacity: .82; }
.ma-glyph { fill: var(--ma-line, #a88446); font-size: 11px; font-family: var(--font-gu); opacity: .9; }
.ma-xiu-glyph { fill: var(--ma-line, #a88446); font-size: 8px; font-family: var(--font-gu); opacity: .68; }
.ma-xiu-mark { fill: var(--ma-red, #a83226); opacity: .85; }
.ma-bar { fill: var(--ma-line, #a88446); opacity: .85; }
.ma-star { fill: none; stroke: var(--ma-line, #a88446); stroke-width: 1.1; opacity: .72; }
.ma-star-big { fill: none; stroke: var(--ma-line, #a88446); stroke-width: .7; opacity: .32; }
.ma-star-dot { fill: var(--ma-line, #a88446); opacity: .72; }
.ma-needle-red { fill: var(--ma-red, #a83226); }
.ma-needle-pale { fill: var(--ma-line, #a88446); opacity: .6; }
.ma-hub { fill: var(--ma-line, #a88446); }
.ma-center-word { fill: var(--ma-line, #a88446); font-size: 22px; font-family: var(--font-gu); opacity: .85; }
.ma-moon-base { fill: none; stroke: var(--ma-line, #a88446); stroke-width: .8; opacity: .6; }
.ma-moon-lit { fill: var(--ma-line, #a88446); opacity: .82; }
.ma-moon-center { stroke-width: 1; }
.ma-seal { fill: none; stroke: var(--ma-red, #a83226); stroke-width: 1.6; }
.ma-seal-inner { fill: none; stroke: var(--ma-red, #a83226); stroke-width: .7; opacity: .65; }
.ma-seal-word { fill: var(--ma-red, #a83226); font-size: 15px; font-family: var(--font-gu); font-weight: 700; letter-spacing: 1px; }
/* 天球罗盘三层错转：外环十二宫/月相顺时针快转，中环地支顺时针慢转，
   内圆八卦逆时针疾转；朱砂指针按十二地支方位随机寻向，「易」字恒定 */
.is-spin .ma-outer { transform-origin: 160px 160px; animation: maSpin 12s linear infinite; }
.is-spin .ma-branches { transform-origin: 160px 160px; animation: maSpin 24s linear infinite; }
.is-spin .ma-trigrams { transform-origin: 160px 160px; animation: maSpinReverse 8s linear infinite; }
.ma-needle { transform-origin: 160px 160px; transition: transform 1.1s cubic-bezier(.22, .9, .3, 1); }
@keyframes maSpin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
@keyframes maSpinReverse { from { transform: rotate(0); } to { transform: rotate(-360deg); } }
@media (prefers-reduced-motion: reduce) {
  /* 减少动效下仍保留旋转与随机指向，节奏放缓不骤停 */
  .is-spin .ma-outer { animation: maSpin 48s linear infinite; }
  .is-spin .ma-branches { animation: maSpin 72s linear infinite; }
  .is-spin .ma-trigrams { animation: maSpinReverse 32s linear infinite; }
  .ma-needle { transition: transform .6s ease; }
}
</style>
