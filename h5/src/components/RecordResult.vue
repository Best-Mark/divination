<template>
  <div class="rec-result">
    <div v-if="headline" class="rec-headline">{{ headline }}</div>

    <div v-for="sec in sections" :key="sec.key" class="rec-sec">
      <div v-if="sec.label" class="rec-sec-title">{{ sec.label }}</div>
      <div class="rec-rows">
        <div v-for="row in sec.rows" :key="row.key" class="rec-row">
          <span class="rec-key">{{ row.label }}</span>
          <span v-if="row.kind === 'scalar'" class="rec-val">{{ row.text }}</span>
          <span v-else-if="row.kind === 'tags'" class="rec-val">
            <span v-for="(t, i) in row.tags" :key="i" class="tag rec-tag">{{ t }}</span>
          </span>
          <span v-else class="rec-val">{{ row.text }}</span>
        </div>
      </div>
      <div v-if="sec.subs.length" class="rec-subs">
        <div v-for="sub in sec.subs" :key="sub.key" class="rec-sub">
          <div v-for="row in sub.rows" :key="row.key" class="rec-row">
            <span class="rec-key">{{ row.label }}</span><span class="rec-val">{{ row.text }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="muted rec-foot">以上为历史结果快照的可读整理，仅作传统文化内容回顾；明细字段以当时结果页为准。</div>
  </div>
</template>
<script setup>
import { computed } from 'vue';

const props = defineProps({ module: { type: String, default: '' }, snapshot: { type: Object, default: () => ({}) } });

// 合规元数据 / 内部字段不展示
const HIDDEN = new Set([
  'disclaimer', 'interpretTail', 'scoreNote', 'redline', 'version', 'disclaimerExtra',
  'banwordHits', 'tail', 'note', 'ok', 'error', 'code', 'tail', 'extraBanwords', 'essay',
]);
const LABELS = {
  // 时间与基础
  year: '年份', month: '月份', day: '日期', hour: '小时', minute: '分钟', date: '日期',
  weekday: '星期', time: '时刻', castTime: '起卦时间', adjusted: '已校正', shiftMinutes: '校正分钟',
  calendar: '历法', lunar: '农历', solar: '公历', solarTerms: '节气', leap: '闰月',
  input: '输入', id: '编号', index: '序号', key: '键', value: '值', label: '名称', text: '内容',
  // 六爻 / 梅花
  method: '起卦方式', question: '所问', questionType: '问题类型', ben: '本卦', bian: '变卦', hu: '互卦',
  benName: '本卦名', bianName: '变卦名', lines: '六爻', yaos: '爻位', yaoIndex: '爻位序',
  moving: '动爻', movingPos: '动爻位', movingPositions: '动爻', movingSummary: '动爻说明',
  isStatic: '静卦', palace: '宫位', palaceElement: '宫位五行', relation: '关系', relations: '关系',
  xunkong: '旬空', wangshuai: '旺衰', wangshuaiRef: '旺衰参考', yongshen: '用神',
  yongshenNote: '用神说明', yongshenPlain: '用神白话', sensitiveHints: '提示',
  ti: '体', yong: '用', tiYongRelation: '体用关系', detail: '说明', interpretation: '解读',
  layers: '分层解读', shi: '世', ying: '应', shiying: '世应', liuqin: '六亲', liushen: '六神',
  dayStem: '日干', dayBranch: '日支', monthBranch: '月支', ganzhi: '干支', ganzhiDayHint: '日干支提示',
  binary: '二进制', symbol: '卦象', upper: '上卦', lower: '下卦', ci: '卦辞', tuan: '彖传',
  xiang: '象传', baihua: '白话', fullName: '全名', name: '名称', title: '标题', content: '内容',
  // 八字 / 五行
  type: '类型', display: '展示号码', masked: '脱敏号码', segments: '分段', num81: '81 数理',
  wuxing: '五行', score: '参考分', tier: '三档', traditionalNote: '传统注解', traditional: '传统',
  pillars: '四柱', dayMaster: '日主', dayMasterWuxing: '日主五行', canggan: '藏干', kongwang: '空亡',
  dayun: '大运', liunian: '流年', rhythm: '阶段节奏', shichen: '时辰', shiche: '时辰',
  zodiac: '生肖', shengxiao: '生肖', yearGanzhi: '年干支', isBenmingNian: '本命年',
  stem: '天干', zhi: '地支', branch: '地支', stemWuxing: '天干五行', branchWuxing: '地支五行',
  shishen: '十神', role: '角色', percent: '占比', counts: '个数', sum: '和', number: '数理',
  field: '字段', strength: '强弱', pair: '组合', pairs: '组合', startAge: '起始岁',
  endAge: '结束岁', startYear: '起始年', endYear: '结束年', direction: '顺逆',
  relationType: '关系类型', favorable: '喜用方向', favorableHint: '喜用说明',
  basis: '依据', note: '说明', basisNote: '依据说明',
  // 生肖 / 星座 / 号码
  tips: '提示', habits: '年俗', allZodiacTable: '同年限表', count: '数量', sign: '星座',
  signA: '星座一', signB: '星座二', match: '配对', dimensions: '维度', traits: '特质',
  career: '事业', wealth: '财运', love: '感情', health: '健康', overall: '综合',
  lucky: '幸运', luckyNumbers: '幸运数字', colors: '色系', color: '色系',
  // 起名 / 姓名
  candidates: '候选名字', favorable: '喜用方向', style: '风格', surname: '姓', strokes: '笔画',
  pingze: '平仄', pinyin: '拼音', sancaiTable: '三才表', sancaiTier: '三才档',
  wugeTier: '五格档', char: '字', chars: '字', wordCount: '字数', totalScore: '总分',
  totalTier: '总档', duplicateRateEstimate: '重复率', homophoneRisk: '谐音提示',
  // 塔罗 / 灵签 / 六壬 / 解梦
  spread: '牌阵', spreadName: '牌阵名', cards: '牌面', no: '签号', grade: '签等',
  poem: '签诗', meaning: '签解', story: '典故', advice: '提示', keyword: '关键词',
  psychology: '心理视角', source: '出处', attribute: '属性', area: '脸部', part: '身体',
  healthTail: '健康提示', up: '上', down: '下', upText: '上象', downText: '下象',
  // 通用
  status: '状态', theme: '主题', current: '当前', next: '下一', days: '天数', range: '范围',
  start: '起始', end: '结束', min: '最小', max: '最大', total: '合计', summary: '摘要',
  level: '层级', categories: '分类', category: '分类', entries: '条目', children: '子项',
  pos: '位置', en: '英文', icon: '图标', ico: '图标', hint: '提示', tip: '提示',
  order: '序号', keywords: '关键词', tendency: '倾向', questions: '提问参考',
  wealth: '财运', career: '事业', love: '感情', health: '健康', careerLabel: '事业',
  flags: '标记', note1: '说明', note2: '补充', detailText: '详情', brief: '简介',
};
// 未在字典中的键一律显示为中文占位，绝不出现英文键名
function labelOf(k) { return LABELS[k] || '明细'; }
// 常见枚举值中文化（仅展示层，不改原数据）
const VALUES = {
  time: '时间起卦', number: '数字起卦', coins: '铜钱摇卦', strokes: '汉字笔画',
  manual: '手动排卦', phone: '手机号', qq: 'QQ 号', plate: '车牌号', other: '其他数字',
  male: '男', female: '女', gregorian: '公历', lunar: '农历',
  forward: '顺行', backward: '逆行', 顺行: '顺行', 逆行: '逆行',
};
function valueText(v) { return typeof v === 'string' && VALUES[v] ? VALUES[v] : scalarText(v); }
const HEAD_FIELDS = {
  liuyao: ['ben', 'bian'], meihua: ['ben', 'hu', 'bian'], bazi: ['pillars', 'dayMaster'],
  number: ['score', 'tier'], shengxiao: ['zodiac', 'year'], name: ['count', 'favorable'],
  tarot: ['spreadName'], lot: ['no', 'grade'], mole: ['attribute'],
  face: ['feature', 'attribute'], palm: ['line', 'douSummary', 'attribute'], blood: ['blood', 'sign', 'attribute'],
};

function scalarText(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? '是' : '否';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v.length > 260 ? v.slice(0, 260) + '…' : v;
  if (Array.isArray(v)) return v.length ? `${v.length} 项` : '—';
  if (typeof v === 'object') {
    const parts = [];
    for (const k of ['name', 'fullName', 'label', 'title', 'value', 'text', 'ganZhi', 'stem', 'gan', 'zhi', 'tier']) {
      if (v[k] !== undefined && typeof v[k] !== 'object') parts.push(String(v[k]));
    }
    if (!parts.length && Object.keys(v).length) {
      for (const [ik, iv] of Object.entries(v).slice(0, 8)) {
        if (iv !== null && typeof iv !== 'object') parts.push(`${labelOf(ik)} ${iv}`);
      }
    }
    return parts.length ? parts.slice(0, 5).join(' · ') : '（明细）';
  }
  return String(v);
}
function shortTag(x) {
  if (x === null || x === undefined) return '—';
  if (typeof x === 'object') {
    for (const k of ['name', 'label', 'title', 'value', 'text', 'pair', 'gan', 'stem']) {
      if (x[k] !== undefined && typeof x[k] !== 'object') return String(x[k]);
    }
    return '（明细）';
  }
  const s = String(x);
  return s.length > 24 ? s.slice(0, 24) + '…' : s;
}
function rowOf(k, v) {
  const label = labelOf(k);
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) {
    return { key: k, label, kind: 'scalar', text: valueText(v) };
  }
  if (Array.isArray(v)) {
    return { key: k, label, kind: 'tags', tags: v.slice(0, 30).map(shortTag) };
  }
  return { key: k, label, kind: 'scalar', text: scalarText(v) };
}
function subOf(k, v) {
  const rows = [];
  if (Array.isArray(v)) {
    v.slice(0, 8).forEach((item, i) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        for (const [ik, iv] of Object.entries(item)) {
          if (HIDDEN.has(ik) || (Array.isArray(iv) && iv.length > 20)) continue;
          rows.push(rowOf(ik, iv));
        }
      } else {
        const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
        const unit = k === 'lines' || k === 'yaos' ? '爻' : (k === 'layers' ? '层' : '项');
        const ordinal = i < 10 ? CN_NUM[i] : String(i + 1);
        rows.push({ key: i, label: `第${ordinal}${unit}`, kind: 'scalar', text: scalarText(item) });
      }
    });
  } else if (v && typeof v === 'object') {
    for (const [ik, iv] of Object.entries(v)) {
      if (HIDDEN.has(ik) || (Array.isArray(iv) && iv.length > 20)) continue;
      rows.push(rowOf(ik, iv));
    }
  }
  return { key: k, label: labelOf(k), rows };
}
const headline = computed(() => {
  const keys = HEAD_FIELDS[props.module] || [];
  const bits = keys.map(k => props.snapshot?.[k]).filter(v => v !== undefined && v !== null).map(scalarText);
  return bits.length ? bits.join(' · ') : '';
});
const sections = computed(() => {
  const out = [];
  const root = props.snapshot || {};
  for (const [k, v] of Object.entries(root)) {
    if (HIDDEN.has(k) || v === null || v === undefined || v === '') continue;
    const head = (HEAD_FIELDS[props.module] || []).includes(k);
    const isComplex = (v && typeof v === 'object') || (Array.isArray(v) && v.some(x => x && typeof x === 'object'));
    if (isComplex) out.push({ key: k, label: labelOf(k), rows: [], subs: [subOf(k, v)] }); // 分组标题已表达字段含义，明细行不再重复
    else out.push({ key: k, label: '', rows: [rowOf(k, v)], subs: [] });
    if (head) { /* 保持在主摘要中展示 */ }
  }
  return out;
});
</script>
<style scoped>
.rec-headline { background: var(--accent-soft); color: var(--accent); border-radius: 8px; padding: 10px 12px; font-weight: 700; font-size: 15px; margin-bottom: 12px; }
.rec-sec { margin-bottom: 14px; }
.rec-sec-title { font-size: 13px; font-weight: 700; color: var(--ink-2); border-left: 3px solid var(--gold); padding-left: 8px; margin-bottom: 6px; }
.rec-row { display: flex; gap: 10px; padding: 5px 0; border-bottom: 1px dashed var(--line); font-size: 13px; }
.rec-row:last-child { border-bottom: 0; }
.rec-key { color: var(--ink-2); flex: none; min-width: 56px; }
.rec-val { flex: 1; min-width: 0; word-break: break-word; line-height: 1.6; }
.rec-tag { font-size: 11px; margin: 0 4px 4px 0; }
.rec-sub { background: var(--paper); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; margin-top: 6px; }
.rec-sub-hd { font-size: 12px; font-weight: 700; color: var(--accent); margin-bottom: 4px; }
.rec-foot { font-size: 11px; margin-top: 12px; line-height: 1.6; }
</style>
