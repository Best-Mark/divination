<template>
  <div class="xiang-diagram" :class="{ 'xd-wide': type === 'fingerprint' }">
    <!-- 脸部线稿：五官面相 / 痣相九宫共用，仅部位标注名不同 -->
    <svg v-if="type === 'face' || type === 'mole'" class="xd-svg" viewBox="0 0 300 320" role="img" :aria-label="type === 'face' ? '五官部位示意图' : '脸部九宫分区示意图'">
      <!-- 头面轮廓：颧部略宽、下颌圆收，宽约 136、高约 196，接近真人正面比例 -->
      <path class="xd-outline" d="M150 58 C 110 58 82 86 82 130 C 82 156 80 174 86 192 C 92 214 106 238 128 248 C 138 254 162 254 172 248 C 194 238 208 214 214 192 C 220 174 218 156 218 130 C 218 86 190 58 150 58 Z" />
      <!-- 双耳：上缘齐眉、下缘齐鼻底 -->
      <path class="xd-outline" d="M82 134 C 68 130 64 154 70 176 C 73 188 79 194 86 190" />
      <path class="xd-outline" d="M218 134 C 232 130 236 154 230 176 C 227 188 221 194 214 190" />
      <path class="xd-feat xd-faint" d="M76 146 C 70 154 72 170 80 178" />
      <path class="xd-feat xd-faint" d="M224 146 C 230 154 228 170 220 178" />
      <!-- 眉：内浓外淡的自然弓形，眉下淡影托出眉骨 -->
      <path class="xd-shade" d="M100 135 Q 118 125 138 131 Q 118 132 100 138 Z" />
      <path class="xd-shade" d="M200 135 Q 182 125 162 131 Q 182 132 200 138 Z" />
      <path class="xd-brow" d="M100 134 Q 118 124 138 131" />
      <path class="xd-brow" d="M162 131 Q 182 124 200 134" />
      <!-- 眼：上睑褶、眼睑、虹膜与下睑淡影 -->
      <path class="xd-feat xd-faint" d="M106 146 Q 120 137 134 146" />
      <path class="xd-feat xd-faint" d="M166 146 Q 180 137 194 146" />
      <path class="xd-feat" d="M106 150 Q 120 141 134 150" />
      <path class="xd-feat xd-faint" d="M106 150 Q 120 155 134 150" />
      <circle class="xd-feat" cx="120" cy="149" r="4" />
      <circle class="xd-pupil" cx="120" cy="149" r="1.5" />
      <path class="xd-feat" d="M166 150 Q 180 141 194 150" />
      <path class="xd-feat xd-faint" d="M166 150 Q 180 155 194 150" />
      <circle class="xd-feat" cx="180" cy="149" r="4" />
      <circle class="xd-pupil" cx="180" cy="149" r="1.5" />
      <path class="xd-feat xd-faint" d="M110 155 Q 120 158 130 155" />
      <path class="xd-feat xd-faint" d="M170 155 Q 180 158 190 155" />
      <!-- 鼻：正面立体——鼻梁左右明暗面、圆润鼻头、鼻翼与内收鼻孔 -->
      <path class="xd-shade" d="M146 140 C 144 154 142 168 139 180 Q 144 184 150 181 L150 140 Z" />
      <path class="xd-shade xd-shade-light" d="M154 140 C 156 154 158 168 161 180 Q 156 184 150 181 L150 140 Z" />
      <path class="xd-feat xd-faint" d="M146 140 C 144 154 142 168 139 180" />
      <path class="xd-feat xd-faint" d="M154 140 C 156 154 158 168 161 180" />
      <path class="xd-feat" d="M139 180 C 135 181 134 185 137 188" />
      <path class="xd-feat" d="M161 180 C 165 181 166 185 163 188" />
      <path class="xd-nostril" d="M140 187.8 Q 143 185.6 146 187.4" />
      <path class="xd-nostril" d="M154 187.4 Q 157 185.6 160 187.8" />
      <path class="xd-feat xd-faint" d="M150 184 L150 189.5" />
      <path class="xd-feat xd-faint" d="M146 189.8 Q 150 191.4 154 189.8" />
      <!-- 人中：鼻底至唇弓之间的轻浅沟影，虚描不压实 -->
      <path class="xd-shade xd-philtrum-shade" d="M147.5 195 Q 150 203 146.5 210 L153.5 210 Q 150 203 152.5 195 Z" />
      <path class="xd-philtrum" d="M147.5 195 Q 147 203 146.5 210" />
      <path class="xd-philtrum" d="M152.5 195 Q 153 203 153.5 210" />
      <!-- 唇：上下唇各自成形，下唇略丰于上唇，唇线分界，唇下淡影托出下唇 -->
      <path class="xd-shade xd-lip-upper" d="M132 217 C 138 212 144 211 150 214.5 C 156 211 162 212 168 217 Q 159 219 150 218.5 Q 141 219 132 217 Z" />
      <path class="xd-shade xd-shade-light" d="M132 217 Q 141 219 150 218.5 Q 159 219 168 217 Q 150 233 132 217 Z" />
      <path class="xd-feat" d="M132 217 C 138 212 144 211 150 214.5 C 156 211 162 212 168 217" />
      <path class="xd-feat" d="M132 217 Q 141 219 150 218.5 Q 159 219 168 217" />
      <path class="xd-feat" d="M132 217 Q 150 233 168 217" />
      <path class="xd-feat xd-faint" d="M140 228 Q 150 230.5 160 228" />
      <!-- 可点击部位标注（外侧胶囊 + 引线，线稿完整可见） -->
      <g v-for="p in faceParts" :key="p.key" class="xd-part" :class="{ active: active === p.key }" @click="$emit('pick', p.key)">
        <line class="xd-leader" :x1="p.ax" :y1="p.ay" :x2="p.lx" :y2="p.ly" />
        <circle class="xd-anchor" :cx="p.ax" :cy="p.ay" r="3" />
        <rect class="xd-pill" :x="p.lx - p.w / 2" :y="p.ly - 11" :width="p.w" height="22" :rx="11" />
        <text class="xd-label" :x="p.lx" :y="p.ly + 1">{{ p.label }}</text>
      </g>
    </svg>

    <!-- 十指簸箕斗：点按手指切换「斗 / 簸箕」 -->
    <div v-else-if="type === 'fingerprint'" class="xf-board">
      <div v-for="hand in [{ name: '左手', from: 0 }, { name: '右手', from: 5 }]" :key="hand.name" class="xf-hand">
        <div class="xf-hand-name">{{ hand.name }}</div>
        <div class="xf-fingers">
          <button v-for="(label, fi) in FINGER_LABELS" :key="label" type="button" class="xf-finger" :class="{ 'is-dou': fingers?.[hand.from + fi] === '斗' }" @click="$emit('toggle-finger', hand.from + fi)">
            <svg viewBox="0 0 32 44" class="xf-glyph" aria-hidden="true">
              <template v-if="fingers?.[hand.from + fi] === '斗'">
                <ellipse cx="16" cy="22" rx="10" ry="15" />
                <ellipse cx="16" cy="22" rx="6.5" ry="10" />
                <ellipse cx="16" cy="22" rx="3" ry="5" />
              </template>
              <template v-else>
                <path d="M7 36 C 5 18 10 7 16 7 C 23 7 27 17 25 30 C 24 36 20 39 15 38" />
                <path d="M11 34 C 10 20 12 12 16 12 C 20 12 23 19 21 29 C 20 33 18 35 15 34" />
                <path d="M14.5 30 C 14 22 15 17 16.5 17 C 18.5 17 19.5 21 18.5 27" />
              </template>
            </svg>
            <span class="xf-finger-name">{{ label }}</span>
            <span class="xf-finger-type">{{ fingers?.[hand.from + fi] === '斗' ? '斗' : '簸箕' }}</span>
          </button>
        </div>
      </div>
      <div class="xf-tip">点按手指切换「斗 / 簸箕」</div>
    </div>

    <!-- 手掌线稿：掌心朝己、拇指在左，六条主线贴合掌心弧度 -->
    <svg v-else class="xd-svg" viewBox="0 0 300 320" role="img" aria-label="手掌主线示意图">
      <path class="xd-outline" d="M114 302 C 110 282 102 268 92 254 C 78 236 64 208 60 192 C 56 180 66 172 76 178 C 86 184 94 200 100 212 C 102 202 103 194 104 188 L104 134 C 104 120 122 120 122 134 L122 188 C 122 194 126 194 126 188 L126 122 C 126 104 146 104 146 122 L146 188 C 146 194 150 194 150 188 L150 132 C 150 116 168 116 168 132 L168 194 C 168 200 172 200 172 194 L172 158 C 172 142 188 142 188 158 L190 226 C 192 250 188 276 182 302 Z" />
      <!-- 手指关节横纹：四指各两道指节纹、拇指一道（仅一处指间关节），轻弧贴合指节，仅作部位示意不改主线交互 -->
      <g class="xd-feat xd-faint">
        <path d="M 70 200 Q 77 194 84 189" />
        <path d="M 106 142 Q 113 145 120 142" /><path d="M 106 163 Q 113 166 120 163" />
        <path d="M 128 130 Q 136 133 144 130" /><path d="M 128 154 Q 136 157 144 154" />
        <path d="M 152 140 Q 159 143 166 140" /><path d="M 152 162 Q 159 165 166 162" />
        <path d="M 174 160 Q 180 162 186 160" /><path d="M 174 176 Q 180 178 186 176" />
      </g>
      <path class="xd-feat xd-faint" d="M 122 293 Q 150 285 178 294" />
      <g v-for="l in palmParts" :key="l.key" class="xd-line" :class="{ active: active === l.key }" @click="$emit('pick', l.key)">
        <path class="xd-stroke" :d="l.path" />
        <path class="xd-hit" :d="l.path" />
        <line class="xd-leader" :x1="l.ax" :y1="l.ay" :x2="l.lx" :y2="l.ly" />
        <circle class="xd-anchor" :cx="l.ax" :cy="l.ay" r="3" />
        <rect class="xd-pill" :x="l.lx - l.w / 2" :y="l.ly - 11" :width="l.w" height="22" :rx="11" />
        <text class="xd-label" :x="l.lx" :y="l.ly + 1">{{ l.label }}</text>
      </g>
    </svg>
    <div class="xd-cap">{{ type === 'fingerprint' ? '纹样为传统民俗示意 · 点按手指切换斗/簸箕' : '线稿为传统文化部位示意 · 点选部位查看民俗读法' }}</div>
  </div>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({ type: String, active: String, fingers: Array });
defineEmits(['pick', 'toggle-finger']);
const FINGER_LABELS = ['拇指', '食指', '中指', '无名指', '小指'];

// 锚点(ax,ay)落在脸线稿对应部位，标签(lx,ly)在外侧，引线相连，线稿完整可见
const FACE_POS = [
  { key: '额',   label: '额',   ax: 150, ay: 98,  lx: 254, ly: 80,  w: 32 },
  { key: '眉',   label: '眉',   ax: 120, ay: 129, lx: 44,  ly: 118, w: 32 },
  { key: '眼',   label: '眼',   ax: 120, ay: 149, lx: 44,  ly: 152, w: 32 },
  { key: '鼻',   label: '鼻',   ax: 150, ay: 176, lx: 254, ly: 176, w: 32 },
  { key: '口',   label: '口',   ax: 150, ay: 217, lx: 254, ly: 214, w: 32 },
  { key: '颧',   label: '颧',   ax: 98,  ay: 182, lx: 44,  ly: 190, w: 32 },
  { key: '耳',   label: '耳',   ax: 228, ay: 160, lx: 254, ly: 140, w: 32 },
  { key: '下巴', label: '下巴', ax: 150, ay: 246, lx: 254, ly: 250, w: 40 },
];
const MOLE_POS = [
  { key: '额头', label: '额头', ax: 150, ay: 98,  lx: 254, ly: 80,  w: 44 },
  { key: '眉',   label: '眉',   ax: 120, ay: 129, lx: 44,  ly: 118, w: 32 },
  { key: '眼',   label: '眼',   ax: 120, ay: 149, lx: 44,  ly: 152, w: 32 },
  { key: '鼻',   label: '鼻',   ax: 150, ay: 176, lx: 254, ly: 176, w: 32 },
  { key: '口周', label: '口周', ax: 150, ay: 217, lx: 254, ly: 214, w: 44 },
  { key: '颧',   label: '颧',   ax: 98,  ay: 182, lx: 44,  ly: 190, w: 32 },
  { key: '耳',   label: '耳',   ax: 228, ay: 160, lx: 254, ly: 140, w: 32 },
  { key: '下巴', label: '下巴', ax: 150, ay: 246, lx: 254, ly: 250, w: 44 },
];
// 掌纹主线：按真实右手掌（掌心朝己、拇指在左）的相对位置与间距布置
// ① 生命线与智慧线同起于虎口（拇指食指间）形成「Y」字分叉；
// ② 生命线绕拇指鱼际向掌心微鼓（最右约 x=130），止于掌根拇指侧；
// ③ 感情线在智慧线上方、指根之下，两线中段间距约 18px，互不相交；
// ④ 事业线自掌根正中上达中指下，位于生命线鼓出部右侧约 18px，不相撞；
// ⑤ 太阳线在无名指下、事业线右侧约 18px；婚姻线为小指根下感情线上方的短横纹
const PALM_POS = [
  { key: '感情线', label: '感情线', path: 'M 186 218 C 166 200 138 198 116 206', ax: 130, ay: 202, lx: 36,  ly: 194, w: 48 },
  { key: '智慧线', label: '智慧线', path: 'M 108 218 C 134 212 162 222 184 240', ax: 124, ay: 216, lx: 36,  ly: 232, w: 48 },
  { key: '生命线', label: '生命线', path: 'M 108 216 C 134 226 138 262 118 290', ax: 130, ay: 246, lx: 36,  ly: 274, w: 48 },
  { key: '婚姻线', label: '婚姻线', path: 'M 172 200 C 178 198 183 199 188 202', ax: 180, ay: 199, lx: 254, ly: 190, w: 48 },
  { key: '太阳线', label: '太阳线', path: 'M 164 240 C 166 256 164 272 160 284', ax: 165, ay: 259, lx: 254, ly: 240, w: 48 },
  { key: '事业线', label: '事业线', path: 'M 148 291 C 146 272 145 254 146 236', ax: 146, ay: 269, lx: 254, ly: 282, w: 48 },
];
const faceParts = computed(() => props.type === 'mole' ? MOLE_POS : FACE_POS);
const palmParts = PALM_POS;
</script>
<style scoped>
.xiang-diagram { text-align: center; margin: 0 auto 14px; max-width: 300px; }
.xiang-diagram.xd-wide { max-width: 340px; }
.xf-board { margin: 0 auto; }
.xf-hand { margin-bottom: 10px; }
.xf-hand-name { font-size: 12px; font-weight: 600; color: var(--ink-2); margin-bottom: 6px; }
.xf-fingers { display: flex; gap: 6px; justify-content: center; }
.xf-finger { flex: 1 1 0; max-width: 62px; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 2px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper-2); cursor: pointer; transition: border-color .15s, background .15s; }
.xf-finger:hover { border-color: var(--accent); }
.xf-finger.is-dou { border-color: var(--accent); background: var(--accent-soft); }
.xf-glyph { display: block; width: 26px; height: 36px; fill: none; stroke: var(--gold); stroke-width: 1.4; stroke-linecap: round; }
.xf-finger.is-dou .xf-glyph { stroke: var(--accent); }
.xf-finger-name { font-size: 11px; color: var(--ink); }
.xf-finger-type { font-size: 10px; color: var(--ink-2); }
.xf-finger.is-dou .xf-finger-type { color: var(--accent); font-weight: 700; }
.xf-tip { font-size: 11px; color: var(--ink-2); opacity: .8; margin-top: 2px; }
.xd-svg { display: block; width: 100%; height: auto; }
.xd-outline { fill: #fbf6ec; stroke: var(--gold); stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
.xd-feat { fill: none; stroke: var(--gold); stroke-width: 1.4; stroke-linecap: round; opacity: .82; }
.xd-faint { opacity: .45; stroke-width: 1.1; }
.xd-brow { fill: none; stroke: var(--gold); stroke-width: 2.4; stroke-linecap: round; opacity: .9; }
.xd-pupil { fill: var(--gold); opacity: .8; }
.xd-shade { fill: var(--gold); opacity: .08; stroke: none; }
.xd-shade-light { opacity: .04; }
.xd-lip-upper { opacity: .12; }
.xd-philtrum-shade { opacity: .035; }
.xd-philtrum { fill: none; stroke: var(--gold); stroke-width: 1; stroke-linecap: round; opacity: .22; }
.xd-nostril { fill: none; stroke: var(--gold); stroke-width: 2; stroke-linecap: round; opacity: .8; }
.xd-part, .xd-line { cursor: pointer; }
.xd-pill { fill: var(--paper-2); stroke: var(--gold); stroke-width: 1.2; transition: fill .15s, stroke .15s; }
.xd-label { font-size: 11px; fill: var(--ink-2); text-anchor: middle; dominant-baseline: central; user-select: none; transition: fill .15s; }
.xd-part:hover .xd-pill, .xd-line:hover .xd-pill { fill: var(--accent-soft); stroke: var(--accent); }
.xd-part.active .xd-pill, .xd-line.active .xd-pill { fill: var(--accent); stroke: var(--accent); }
.xd-part.active .xd-label, .xd-line.active .xd-label { fill: #fff; font-weight: 700; }
.xd-anchor { fill: var(--gold); opacity: .7; }
.xd-part.active .xd-anchor, .xd-line.active .xd-anchor { fill: var(--accent); opacity: 1; }
.xd-leader { stroke: var(--line); stroke-width: 1; }
.xd-part.active .xd-leader, .xd-line.active .xd-leader { stroke: var(--accent); }
.xd-stroke { fill: none; stroke: var(--gold); stroke-width: 1.8; stroke-linecap: round; transition: stroke .15s, stroke-width .15s; }
.xd-hit { fill: none; stroke: transparent; stroke-width: 16; }
.xd-line.active .xd-stroke, .xd-line:hover .xd-stroke { stroke: var(--accent); stroke-width: 3.2; }
.xd-cap { font-size: 11px; color: var(--ink-2); opacity: .8; margin-top: 4px; }
</style>
