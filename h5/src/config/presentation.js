// 呈现管理配置唯一真相源：与服务端 DEFAULT_CONFIG 同口径，前端负责即时生效
export const DEFAULT_PRESENTATION = {
  uiLanguage: 'simplified',
  uiFont: 'default',
  colorTheme: 'purple-vision',
  uiLayout: 'vision',
  retroEnabled: false,
};

export const LANG_OPTIONS = [
  { value: 'simplified', label: '简体中文' },
  { value: 'traditional', label: '繁體中文' },
];

export const FONT_OPTIONS = [
  { value: 'default', label: '默认（雅黑正文 · 宋体古籍）' },
  { value: 'song', label: '宋刻古籍（全站宋体）' },
  { value: 'kai', label: '楷书手抄（全站楷体）' },
  { value: 'hei', label: '黑体新式（全站黑体）' },
  { value: 'li', label: '隶碑金石（全站隶书）' },
];

// 系统字体栈，零外链、离线可用、老 WebView 安全降级
export const FONT_STACKS = {
  default: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
  song: '"Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif',
  kai: '"Kaiti SC", "STKaiti", "KaiTi", "楷体", "Songti SC", serif',
  hei: '"PingFang SC", "Microsoft YaHei", "Heiti SC", "SimHei", sans-serif',
  li: '"LiSu", "STLiti", "隶书", "Songti SC", serif',
};

// 知命玄金配色：与服务端 DEFAULT_CONFIG 同口径（玄夜鎏金 / 素卷描金）
export const COLOR_THEME_OPTIONS = [
  { value: 'purple-vision', label: '默认 · 紫金幻境' },
  { value: 'zhiming-dark', label: '知命 · 玄夜鎏金' },
  { value: 'zhiming-light', label: '知命 · 素卷描金' },
  { value: 'gold-festive', label: '金粉 · 开运黑金' },
  { value: 'qingyu-mint', label: '青玉 · 澄明薄荷' },
  { value: 'default', label: '雅墨 · 宣纸朱砂' },
];

// PC 呈现布局：幻境（顶部导航 + 居中宽栏，默认）/ 经典（左侧固定导航 + 多栏）
export const LAYOUT_OPTIONS = [
  { value: 'vision', label: '幻境 · 顶部导航居中' },
  { value: 'classic', label: '经典 · 左侧导航分栏' },
];

const LANG_SET = new Set(LANG_OPTIONS.map(o => o.value));
const FONT_SET = new Set(FONT_OPTIONS.map(o => o.value));
const COLOR_THEME_SET = new Set(COLOR_THEME_OPTIONS.map(o => o.value));
const LAYOUT_SET = new Set(LAYOUT_OPTIONS.map(o => o.value));

export function sanitizePresentation(cfg) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  return {
    uiLanguage: LANG_SET.has(c.uiLanguage) ? c.uiLanguage : DEFAULT_PRESENTATION.uiLanguage,
    uiFont: FONT_SET.has(c.uiFont) ? c.uiFont : DEFAULT_PRESENTATION.uiFont,
    colorTheme: COLOR_THEME_SET.has(c.colorTheme) ? c.colorTheme : DEFAULT_PRESENTATION.colorTheme,
    uiLayout: LAYOUT_SET.has(c.uiLayout) ? c.uiLayout : DEFAULT_PRESENTATION.uiLayout,
    retroEnabled: typeof c.retroEnabled === 'boolean'
      ? c.retroEnabled
      : (c.retroEnabled === 1 || c.retroEnabled === '1' || c.retroEnabled === 'true'),
  };
}
