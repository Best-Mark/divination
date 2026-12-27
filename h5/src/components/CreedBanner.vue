<template>
  <div class="creed-banner">
    <div class="creed-corner tl"></div>
    <div class="creed-corner tr"></div>
    <div class="creed-corner bl"></div>
    <div class="creed-corner br"></div>

    <MysticAtlas class="creed-compass" variant="compass" :size="200" :spin="true" />

    <div class="creed-seal" aria-hidden="true">易</div>

    <div class="creed-body">
      <div class="creed-kicker">周易易学 · 卷首</div>
      <h1 class="creed-couplet">
        <template v-for="(part, i) in coupletParts" :key="i">
          <i v-if="i" class="creed-divider" aria-hidden="true"></i>
          <span>{{ part }}</span>
        </template>
      </h1>
      <div class="creed-mantra">{{ CREED_MANTRA }}</div>
      <button class="creed-open" @click="open = true">展卷读心法 · 大道相同 ›</button>
    </div>

    <div v-if="open" class="sheet-mask" @click.self="open = false">
      <div class="sheet creed-sheet">
        <div class="sheet-hd">
          <span>{{ sheetView === 'methods' ? '方法与规律源 · 白话释义' : sheetView === 'symbols' ? '玄门符号 · 一览' : '心法总纲' }}</span>
          <div class="row" style="gap:6px">
            <button class="btn sm" :class="{ primary: sheetView === 'creed' }" @click="sheetView = 'creed'">读心法</button>
            <button class="btn sm" :class="{ primary: sheetView === 'methods' }" @click="sheetView = 'methods'">方法白话</button>
            <button class="btn sm" :class="{ primary: sheetView === 'symbols' }" @click="sheetView = 'symbols'">玄门符号</button>
            <button class="btn sm ghost" @click="open = false">合卷</button>
          </div>
        </div>
        <MethodPlainPanel v-if="sheetView === 'methods'" catalog-mode />
        <div v-else-if="sheetView === 'symbols'" class="creed-symbols">
          <div class="sym-lead">太极两仪、八卦五行、干支星宿、七曜九宫，各归其位；按门类取用，不堆砌于测算页。</div>
          <div v-for="g in SYMBOL_GROUPS" :key="g.key" class="sym-group">
            <div class="sym-group-hd"><b>{{ g.title }}</b><span class="muted">{{ g.note }}</span></div>
            <div class="sym-grid">
              <div v-for="(it, i) in g.items" :key="i" class="sym-chip" :title="it.desc">
                <span class="sym-glyph">{{ it.glyph }}</span>
                <span class="sym-label">{{ it.label }}</span>
              </div>
            </div>
            <div class="sym-desc muted">{{ g.desc }}</div>
          </div>
        </div>
        <template v-else>
        <div class="creed-oath">
          <div class="creed-oath-atlas"><MysticAtlas variant="sigil" :size="112" :spin="false" /></div>
          <p v-for="(line, i) in CREED_OATH" :key="i" :class="{ 'oath-final': i === CREED_OATH.length - 1 }">{{ line }}</p>
        </div>

        <div class="creed-oneness">
          <span class="oneness-seal">{{ GREAT_DAO.title }}</span>
          <span class="oneness-line">{{ GREAT_DAO.line }}</span>
        </div>

        <template v-for="s in SCROLLS" :key="s.title">
          <div class="section-title">{{ s.title }}</div>
          <div class="creed-scroll">
            <div class="scroll-meta">{{ s.source }}</div>
            <div class="scroll-summary">{{ s.summary }}</div>
            <div v-for="it in s.items" :key="it.key" class="scroll-item">
              <div class="scroll-key">{{ it.key }}</div>
              <div class="scroll-body">
                <div class="scroll-quote">{{ it.quote }}</div>
                <div class="muted">{{ it.note }}</div>
              </div>
            </div>
            <div v-if="s.closing" class="scroll-closing">{{ s.closing }}</div>
          </div>
        </template>

        <div class="section-title">{{ SIX_ORIGINS.title }}</div>
        <div class="creed-origins">
          <div class="origin-lead">{{ SIX_ORIGINS.lead }}</div>
          <div v-for="o in SIX_ORIGINS.items" :key="o.key" class="origin-item">
            <b>{{ o.key }}</b><span>{{ o.line }}</span>
          </div>
        </div>

        <div class="section-title">六式归心</div>
        <div class="creed-gates">
          <div v-for="g in SIX_GATES" :key="g.key" class="creed-gate">
            <div class="gate-seal">{{ g.key }}</div>
            <div class="gate-text">
              <b>{{ g.from }}</b>
              <div class="muted">{{ g.line }}</div>
            </div>
          </div>
        </div>
        <div class="creed-sign">心诚方为正</div>
        </template>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue';
import MethodPlainPanel from './MethodPlainPanel.vue';
import MysticAtlas from './MysticAtlas.vue';
import { CREED_COUPLET, CREED_MANTRA, CREED_OATH, GREAT_DAO, HEART_SUTRA, THREE_WAYS, DAO_DE_JING, SHAOLIN_LAW, YI_JIN_JING, SIX_ORIGINS, SIX_GATES } from '../config/creed.js';
import { SYMBOL_GROUPS } from '../config/symbols.js';
const open = ref(false);
const sheetView = ref('creed');
const coupletParts = CREED_COUPLET.split('，');
const SCROLLS = [HEART_SUTRA, THREE_WAYS, DAO_DE_JING, SHAOLIN_LAW, YI_JIN_JING];
</script>
<style scoped>
.creed-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 6px 0 18px;
  padding: 20px 18px;
  border: 1px solid rgba(154, 123, 79, .55);
  border-radius: var(--radius);
  background:
    radial-gradient(circle at 88% 18%, rgba(166, 58, 42, .12), transparent 46%),
    linear-gradient(135deg, #2b2620 0%, #3a3028 58%, #2b231d 100%);
  color: #f4ead9;
  box-shadow: 0 6px 22px rgba(43, 38, 32, .18), inset 0 0 0 3px rgba(154, 123, 79, .14);
  overflow: hidden;
}
.creed-corner { position: absolute; width: 14px; height: 14px; border-color: rgba(212, 178, 122, .65); border-style: solid; pointer-events: none; }
.creed-corner.tl { top: 6px; left: 6px; border-width: 1px 0 0 1px; }
.creed-corner.tr { top: 6px; right: 6px; border-width: 1px 1px 0 0; }
.creed-corner.bl { bottom: 6px; left: 6px; border-width: 0 0 1px 1px; }
.creed-corner.br { bottom: 6px; right: 6px; border-width: 0 1px 1px 0; }
.creed-compass { position: absolute; right: -28px; top: 50%; margin-top: -100px; opacity: .18; pointer-events: none; }

.creed-seal {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 6px;
  background: var(--accent);
  color: #fff6e9;
  font-family: var(--font-gu);
  font-size: 32px;
  font-weight: 700;
  box-shadow: inset 0 0 0 2px rgba(255, 246, 233, .4);
  transform: rotate(-4deg);
}
.creed-body { flex: 1; min-width: 0; }
.creed-kicker { font-size: 11px; letter-spacing: 4px; color: #d4b27a; }
.creed-couplet {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin: 6px 0 8px;
  font-family: var(--font-gu);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
  line-height: 1.4;
  color: #f7eedd;
}
.creed-divider { display: inline-block; width: 1px; height: 18px; background: rgba(212, 178, 122, .55); }
.creed-mantra { font-family: var(--font-gu); font-size: 12px; letter-spacing: 1px; color: #d9cbb4; line-height: 1.7; }
.creed-open {
  margin-top: 10px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: #e5b978;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
  font-family: inherit;
  min-height: 30px;
}
.creed-open:hover { color: #f7eedd; }

.creed-sheet { color: var(--ink); }
.creed-oath {
  padding: 14px 16px;
  border: 1px solid rgba(154, 123, 79, .45);
  border-radius: 8px;
  background:
    repeating-radial-gradient(circle at 88% 12%, rgba(212,178,122,.05) 0px, rgba(212,178,122,.05) 1px, transparent 1px, transparent 22px),
    linear-gradient(180deg, #2e2721, #3b3128);
  color: #f2e7d5;
  font-family: var(--font-gu);
  font-size: 16px;
  line-height: 2;
  letter-spacing: 1px;
}
.creed-oath p { margin: 0; }
.creed-oath-atlas { --ma-line: #d4b27a; --ma-red: #c04734; display: flex; justify-content: center; margin-bottom: 6px; }
.creed-oath .oath-final { margin-top: 6px; color: #e5b978; font-weight: 700; font-size: 18px; }
.creed-oneness { display: flex; align-items: flex-start; gap: 10px; margin: 12px 0 14px; padding: 10px 12px; border: 1px solid rgba(154, 123, 79, .45); border-radius: 8px; background: var(--paper-2); }
.oneness-seal { flex: none; padding: 3px 8px; border-radius: 4px; background: var(--accent); color: #fff6e9; font-family: var(--font-gu); font-size: 12px; font-weight: 700; letter-spacing: 1px; }
.oneness-line { flex: 1; min-width: 0; font-family: var(--font-gu); font-size: 13px; line-height: 1.8; color: var(--ink); }
.creed-scroll { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); }
.scroll-meta { font-size: 11px; color: var(--ink-2); letter-spacing: 1px; }
.scroll-summary { margin: 6px 0 10px; font-family: var(--font-gu); font-size: 14px; color: var(--accent); letter-spacing: .5px; }
.scroll-item { display: flex; align-items: flex-start; gap: 10px; padding: 10px 0; border-top: 1px dashed var(--line); }
.scroll-key { flex: none; padding: 2px 8px; border: 1px solid rgba(166,58,42,.35); border-radius: 4px; background: var(--accent-soft); color: var(--accent); font-family: var(--font-gu); font-size: 12px; font-weight: 700; white-space: nowrap; }
.scroll-body { flex: 1; min-width: 0; font-size: 13px; }
.scroll-quote { margin-bottom: 5px; padding-left: 8px; border-left: 2px solid var(--gold); font-family: var(--font-gu); color: var(--ink); line-height: 1.75; }
.scroll-closing { margin-top: 8px; padding: 9px 10px; border-radius: 6px; background: linear-gradient(180deg, #2e2721, #3b3128); color: #e5b978; font-family: var(--font-gu); font-size: 13px; letter-spacing: 1px; text-align: center; line-height: 1.7; }
.creed-origins { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); }
.origin-lead { margin-bottom: 8px; font-family: var(--font-gu); font-size: 13px; color: var(--accent); line-height: 1.7; }
.origin-item { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; border-top: 1px dashed var(--line); font-size: 12px; line-height: 1.7; }
.origin-item b { flex: none; min-width: 64px; color: var(--ink); font-family: var(--font-gu); }
.origin-item span { flex: 1; min-width: 0; color: var(--ink-2); }
.creed-gates { display: grid; gap: 10px; }
.creed-gate { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); }
.gate-seal {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 5px;
  background: var(--accent);
  color: #fff6e9;
  font-family: var(--font-gu);
  font-size: 17px;
  font-weight: 700;
  box-shadow: inset 0 0 0 2px rgba(255, 246, 233, .35);
}
.gate-text { flex: 1; min-width: 0; font-size: 13px; }
.gate-text b { font-family: var(--font-gu); letter-spacing: .5px; }
.creed-sign { margin-top: 16px; text-align: center; font-family: var(--font-gu); font-size: 16px; letter-spacing: 6px; color: var(--accent); font-weight: 700; }
.creed-symbols { padding-bottom: 6px; }
.sym-lead { margin-bottom: 10px; padding: 8px 10px; border-left: 2px solid var(--gold); background: var(--paper); font-family: var(--font-gu); font-size: 12px; line-height: 1.7; color: var(--ink-2); }
.sym-group { margin-bottom: 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); }
.sym-group-hd { display: flex; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.sym-group-hd b { font-family: var(--font-gu); font-size: 13px; color: var(--accent); letter-spacing: .5px; }
.sym-group-hd .muted { font-size: 11px; }
.sym-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 6px; }
.sym-chip { display: flex; align-items: center; gap: 6px; padding: 5px 7px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper-2); }
.sym-glyph { flex: none; min-width: 18px; text-align: center; font-family: var(--font-gu); font-size: 15px; color: var(--gold); }
.sym-label { font-size: 11px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sym-desc { margin-top: 7px; font-size: 11px; line-height: 1.6; }

@media (max-width: 420px) {
  .creed-banner { gap: 12px; padding: 16px 14px; }
  .creed-seal { width: 46px; height: 46px; font-size: 26px; }
  .creed-couplet { font-size: 17px; letter-spacing: 1px; }
  .creed-divider { display: none; }
  .creed-couplet span { display: block; }
  .creed-compass { right: -48px; opacity: .13; }
}
</style>
