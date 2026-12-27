// 玄门符号唯一真相源：按门类收拢传统符号，供罗盘、黄历与心法「符号一览」取用
// 与服务端计算数据同口径（二十八星宿顺序、七曜、兽象、四象归属与 server/src/data/huangli.js 一致）
// 仅作文化符号展示，不附会吉凶断语；页面按场景取用，不堆砌。

export const TAIJI = '☯';

/** 后天八卦：符号、卦名、方位、五行、取象 */
export const BAGUA = [
  { sym: '☰', name: '乾', dir: '西北', wx: '金', image: '天' },
  { sym: '☱', name: '兑', dir: '西', wx: '金', image: '泽' },
  { sym: '☲', name: '离', dir: '南', wx: '火', image: '火' },
  { sym: '☳', name: '震', dir: '东', wx: '木', image: '雷' },
  { sym: '☴', name: '巽', dir: '东南', wx: '木', image: '风' },
  { sym: '☵', name: '坎', dir: '北', wx: '水', image: '水' },
  { sym: '☶', name: '艮', dir: '东北', wx: '土', image: '山' },
  { sym: '☷', name: '坤', dir: '西南', wx: '土', image: '地' },
];

/** 五行：字形、物性、生克次序 */
export const WUXING = [
  { glyph: '木', phase: '生发', sheng: '火', ke: '土' },
  { glyph: '火', phase: '炎上', sheng: '土', ke: '金' },
  { glyph: '土', phase: '稼穑', sheng: '金', ke: '水' },
  { glyph: '金', phase: '从革', sheng: '水', ke: '木' },
  { glyph: '水', phase: '润下', sheng: '木', ke: '火' },
];

/** 十天干：阴阳与五行 */
export const TIANGAN = [
  { glyph: '甲', yy: '阳', wx: '木' }, { glyph: '乙', yy: '阴', wx: '木' },
  { glyph: '丙', yy: '阳', wx: '火' }, { glyph: '丁', yy: '阴', wx: '火' },
  { glyph: '戊', yy: '阳', wx: '土' }, { glyph: '己', yy: '阴', wx: '土' },
  { glyph: '庚', yy: '阳', wx: '金' }, { glyph: '辛', yy: '阴', wx: '金' },
  { glyph: '壬', yy: '阳', wx: '水' }, { glyph: '癸', yy: '阴', wx: '水' },
];

/** 十二地支：生肖、时辰、五行 */
export const DIZHI = [
  { glyph: '子', animal: '鼠', hour: '23–01', wx: '水' },
  { glyph: '丑', animal: '牛', hour: '01–03', wx: '土' },
  { glyph: '寅', animal: '虎', hour: '03–05', wx: '木' },
  { glyph: '卯', animal: '兔', hour: '05–07', wx: '木' },
  { glyph: '辰', animal: '龙', hour: '07–09', wx: '土' },
  { glyph: '巳', animal: '蛇', hour: '09–11', wx: '火' },
  { glyph: '午', animal: '马', hour: '11–13', wx: '火' },
  { glyph: '未', animal: '羊', hour: '13–15', wx: '土' },
  { glyph: '申', animal: '猴', hour: '15–17', wx: '金' },
  { glyph: '酉', animal: '鸡', hour: '17–19', wx: '金' },
  { glyph: '戌', animal: '狗', hour: '19–21', wx: '土' },
  { glyph: '亥', animal: '猪', hour: '21–23', wx: '水' },
];

/** 七曜符号：日、月、金、木、水、火、土 */
export const QI_YAO = {
  日: { sym: '☉', name: '日曜' },
  月: { sym: '☽', name: '月曜' },
  金: { sym: '♀', name: '金曜' },
  木: { sym: '♃', name: '木曜' },
  水: { sym: '☿', name: '水曜' },
  火: { sym: '♂', name: '火曜' },
  土: { sym: '♄', name: '土曜' },
};

/** 四象与二十八宿分野 */
export const SI_XIANG = [
  { name: '东方青龙', short: '青龙', season: '春', xiu: '角亢氐房心尾箕' },
  { name: '北方玄武', short: '玄武', season: '冬', xiu: '斗牛女虚危室壁' },
  { name: '西方白虎', short: '白虎', season: '秋', xiu: '奎娄胃昴毕觜参' },
  { name: '南方朱雀', short: '朱雀', season: '夏', xiu: '井鬼柳星张翼轸' },
];

/** 二十八星宿：与 server/src/data/huangli.js XINGXIU 同序，palace 与 huangliLore.js 同归属 */
export const XINGXIU_28 = [
  { name: '角', yao: '木', beast: '蛟', palace: '东方青龙' },
  { name: '亢', yao: '金', beast: '龙', palace: '东方青龙' },
  { name: '氐', yao: '土', beast: '貉', palace: '东方青龙' },
  { name: '房', yao: '日', beast: '兔', palace: '东方青龙' },
  { name: '心', yao: '月', beast: '狐', palace: '东方青龙' },
  { name: '尾', yao: '火', beast: '虎', palace: '东方青龙' },
  { name: '箕', yao: '水', beast: '豹', palace: '东方青龙' },
  { name: '斗', yao: '木', beast: '獬', palace: '北方玄武' },
  { name: '牛', yao: '金', beast: '牛', palace: '北方玄武' },
  { name: '女', yao: '土', beast: '蝠', palace: '北方玄武' },
  { name: '虚', yao: '日', beast: '鼠', palace: '北方玄武' },
  { name: '危', yao: '月', beast: '燕', palace: '北方玄武' },
  { name: '室', yao: '火', beast: '猪', palace: '北方玄武' },
  { name: '壁', yao: '水', beast: '貐', palace: '北方玄武' },
  { name: '奎', yao: '木', beast: '狼', palace: '西方白虎' },
  { name: '娄', yao: '金', beast: '狗', palace: '西方白虎' },
  { name: '胃', yao: '土', beast: '雉', palace: '西方白虎' },
  { name: '昴', yao: '日', beast: '鸡', palace: '西方白虎' },
  { name: '毕', yao: '月', beast: '乌', palace: '西方白虎' },
  { name: '觜', yao: '火', beast: '猴', palace: '西方白虎' },
  { name: '参', yao: '水', beast: '猿', palace: '西方白虎' },
  { name: '井', yao: '木', beast: '犴', palace: '南方朱雀' },
  { name: '鬼', yao: '金', beast: '羊', palace: '南方朱雀' },
  { name: '柳', yao: '土', beast: '獐', palace: '南方朱雀' },
  { name: '星', yao: '日', beast: '马', palace: '南方朱雀' },
  { name: '张', yao: '月', beast: '鹿', palace: '南方朱雀' },
  { name: '翼', yao: '火', beast: '蛇', palace: '南方朱雀' },
  { name: '轸', yao: '水', beast: '蚓', palace: '南方朱雀' },
];

/** 九宫洛书：戴九履一、左三右七、二四为肩、六八为足 */
export const JIU_GONG = [
  [4, 9, 2], [3, 5, 7], [8, 1, 6],
];

/** 六神：六爻纳甲配十二地支轮转的六位神煞记号 */
export const LIU_SHEN = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];

/** 月相八名：朔至上弦、望、下弦至晦 */
export const YUE_XIANG = ['朔', '蛾眉', '上弦', '盈凸', '望', '亏凸', '下弦', '残月'];

/** 黄道十二宫符号 */
export const XING_ZUO = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

/** 六牌问心牌面真相源：沿用魔术.PPs 原稿两组扑克牌，点数花色同家族、具体牌面零重合 */
export const POKER_CARDS = {
  first: [
    { rank: 'K', suit: '♥', red: true },
    { rank: 'J', suit: '♣', red: false },
    { rank: 'K', suit: '♠', red: false },
    { rank: 'Q', suit: '♦', red: true },
    { rank: 'Q', suit: '♣', red: false },
    { rank: 'J', suit: '♦', red: true },
  ],
  second: [
    { rank: 'Q', suit: '♥', red: true },
    { rank: 'K', suit: '♣', red: false },
    { rank: 'J', suit: '♥', red: true },
    { rank: 'Q', suit: '♠', red: false },
    { rank: 'K', suit: '♦', red: true },
  ],
};

/** 一念强迫牌面：六张正面各异，背面统一为当局「归心牌」 */
export const FORCE_CARDS = [
  { rank: 'A', suit: '♠', red: false },
  { rank: 'K', suit: '♥', red: true },
  { rank: 'Q', suit: '♣', red: false },
  { rank: 'J', suit: '♦', red: true },
  { rank: '10', suit: '♠', red: false },
  { rank: '9', suit: '♥', red: true },
];

/** 归心牌池：每局开阵前先定一张，六张牌背同一张；换局即换，不固定某一张 */
export const FORCE_SEALS = [
  { rank: 'A', suit: '♥', red: true, label: '归心' },
  { rank: 'Q', suit: '♠', red: false, label: '守静' },
  { rank: 'K', suit: '♦', red: true, label: '无悔' },
  { rank: 'J', suit: '♣', red: false, label: '自省' },
  { rank: '10', suit: '♥', red: true, label: '问心' },
  { rank: '9', suit: '♠', red: false, label: '归真' },
  { rank: '8', suit: '♦', red: true, label: '心诚' },
  { rank: '7', suit: '♣', red: false, label: '守正' },
];
export const FORCE_SEAL = FORCE_SEALS[0];

/** 心法弹层「符号一览」分组：按门类列出，不铺到测算页 */
export const SYMBOL_GROUPS = [
  { key: 'taiji', title: '太极 · 两仪', note: '一阴一阳，易之根', desc: '阴阳相抱，消长有序。', items: [{ glyph: TAIJI, label: '太极', desc: '阴阳相抱，消长有序' }] },
  { key: 'bagua', title: '八卦 · 八方', note: '后天方位与五行取象', desc: '乾坤震巽坎离艮兑，各配方位、五行与物象。', items: BAGUA.map(b => ({ glyph: b.sym, label: b.name, desc: `${b.dir} · ${b.wx} · ${b.image}` })) },
  { key: 'wuxing', title: '五行 · 生克', note: '木火土金水，相生相制', desc: '木火土金水递相生，隔位相制，以见消长。', items: WUXING.map(w => ({ glyph: w.glyph, label: w.phase, desc: `生${w.sheng} · 克${w.ke}` })) },
  { key: 'ganzhi', title: '十天干 · 十二地支', note: '干支纪时与十二时辰', desc: '十干分阴阳五行，十二支配生肖、时辰与节气。', items: [...TIANGAN.map(t => ({ glyph: t.glyph, label: `${t.yy}${t.wx}`, desc: '天干' })), ...DIZHI.map(d => ({ glyph: d.glyph, label: d.animal, desc: `${d.hour}时 · ${d.wx}` }))] },
  { key: 'xiang', title: '四象 · 二十八星宿', note: '东方青龙、北方玄武、西方白虎、南方朱雀', desc: '四象各统七宿，配七曜与兽象，为古人纪天之坐标。', items: SI_XIANG.map(s => ({ glyph: s.short, label: s.season, desc: s.xiu })) },
  { key: 'yao', title: '七曜 · 月相', note: '日月五星与盈亏八相', desc: '日月五星为七曜，月有朔望盈亏八相。', items: [...Object.entries(QI_YAO).map(([k, v]) => ({ glyph: v.sym, label: v.name, desc: `配${k}宿` })), ...YUE_XIANG.map(m => ({ glyph: '☽', label: m, desc: '月相' }))] },
  { key: 'gong', title: '九宫 · 六神', note: '洛书数阵与六爻神煞', desc: '洛书戴九履一、左三右七；六神为六爻轮值记号。', items: [...JIU_GONG.flat().map(n => ({ glyph: String(n), label: '洛书', desc: '九宫数位' })), ...LIU_SHEN.map(s => ({ glyph: '◇', label: s, desc: '六神' }))] },
  { key: 'zodiac', title: '黄道十二宫', note: '星象分宫记号', desc: '黄道十二宫，为星象分野的记号。', items: XING_ZUO.map((z, i) => ({ glyph: z, label: String(i + 1), desc: '黄道宫' })) },
];

export function yaoGlyphOf(yao) {
  return QI_YAO[yao]?.sym || '';
}
