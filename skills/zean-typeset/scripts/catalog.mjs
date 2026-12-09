/**
 * Machine-readable catalog shared by the skill docs and renderer.
 * Theme keys are the stable IDs used by the studio. Display names are the
 * names users can say in natural language.
 */

export const THEMES = {
  warm: {
    name: '温暖专栏',
    en: 'LETTER',
    accent: '#a05e42',
    tags: ['暖纸', '故事', '长文', '随笔'],
    bestFor: '长文、随笔、人物故事、品牌叙事',
  },
  guide: {
    name: '步骤教程',
    en: 'GUIDE',
    accent: '#2563eb',
    tags: ['教程', '步骤', '清晰'],
    bestFor: '教程、操作步骤、工具说明',
  },
  minimal: {
    name: '极简清单',
    en: 'MINIMAL',
    accent: '#333333',
    tags: ['极简', '清单', '冷静'],
    bestFor: '清单、短评、观点短文',
  },
  mist: {
    name: '雾蓝专栏',
    en: 'COLUMN',
    accent: '#4a7c9b',
    tags: ['雾蓝', '理性', '专栏'],
    bestFor: '分析、行业观察、教程',
  },
  forest: {
    name: '青瓷手记',
    en: 'CELADON',
    accent: '#4f7a68',
    tags: ['青瓷', '自然', '手记'],
    bestFor: '生活手记、自然、品牌故事',
  },
  terracotta: {
    name: '赤陶日落',
    en: 'TERRACOTTA',
    accent: '#c2643f',
    tags: ['暖橙', '力量', '复盘'],
    bestFor: '观点、复盘、案例、成长',
  },
  press: {
    name: '铅印黑白',
    en: 'PRESS',
    accent: '#1a1a18',
    tags: ['报纸', '事实', '深度'],
    bestFor: '报道、深度分析、严肃评论',
  },
  ink: {
    name: '墨韵朱砂',
    en: 'SEAL',
    accent: '#b23a2e',
    tags: ['东方', '朱砂', '文化'],
    bestFor: '文化、书评、随笔、东方美学',
  },
  emerald: {
    name: '苍梧快讯',
    en: 'CANGWU',
    accent: '#059669',
    tags: ['翡翠绿', '快讯', '卡片', '教程'],
    bestFor: '教程、测评、工具盘点、信息密度高的文章',
  },
  redwhite: {
    name: '朱栏社论',
    en: 'VERMILION',
    accent: '#dc2626',
    tags: ['红白', '社论', '观点'],
    bestFor: '观点、深度分析、有力量感的话题',
  },
  graphite: {
    name: '砚灰秩序',
    en: 'ORDER',
    accent: '#52525b',
    tags: ['灰阶', '结构', '留白'],
    bestFor: '设计、科技评论、专业观点、高端品牌',
  },
  zen: {
    name: '空山听墨',
    en: 'SILENCE',
    accent: '#4a5d52',
    tags: ['衬线', '留白', '禅意', '慢读'],
    bestFor: '深度随笔、艺术、生活方式、需要呼吸感的长文',
  },
  ticket: {
    name: '月台手账',
    en: 'PLATFORM',
    accent: '#059669',
    tags: ['票据', '手账', '硬阴影', '测评'],
    bestFor: '测评、工具对比、旅行、体验记录',
  },
  olive: {
    name: '苔痕档案',
    en: 'ARCHIVE',
    accent: '#ed7b2f',
    tags: ['橄榄', '内刊', '档案', '复盘'],
    bestFor: '内刊手记、深度评测、案例复盘、系统说明',
  },
  lime: {
    name: '青柠气泡',
    en: 'LIME',
    accent: '#65a30d',
    tags: ['青柠', '轻快', '气泡', '教程'],
    bestFor: '轻量教程、清单、年轻化内容',
  },
  nocturne: {
    name: '夜航蓝调',
    en: 'NOCTURNE',
    accent: '#1e3a5f',
    tags: ['深蓝', '金色', '夜航', '长文'],
    bestFor: '深度长文、品牌稿、科技与商业观察',
  },
};

export const HEADINGS = {
  auto: { name: '跟随主题', tags: ['主题自带'] },
  editorial: { name: '大字刊物', tags: ['大字', '编号', '刊物'] },
  splitlabel: { name: '黑标拼贴', tags: ['黑标', '章节', '拼贴'] },
  folio: { name: '侧页索引', tags: ['衬线', '索引', '编辑'] },
  frame: { name: '双框书签', tags: ['细框', '居中', '书签'] },
  ribbon: { name: '折角色签', tags: ['色签', '折角', '清爽'] },
  notch: { name: '留白坐标', tags: ['极简', '右上索引', '留白'] },
  techplate: { name: '科技刊头', tags: ['色条', '科技', '刊头'] },
  sticker: { name: '错位标签', tags: ['边框', '错位', '活泼'] },
  sidenote: { name: '章节侧签', tags: ['大侧注', '杂志', '目录'] },
  magazine: { name: '杂志横栏', tags: ['横栏', '专题', '杂志'] },
  marker: { name: '重点荧光', tags: ['荧光', '强调', '重点'] },
  rail: { name: '左侧竖线', tags: ['竖线', '提纲', '清爽'] },
  underline: { name: '细线分隔', tags: ['细线', '安静', '章节'] },
  card: { name: '浅底卡片', tags: ['浅底', '卡片', '分区'] },
  number: { name: '编号标签', tags: ['编号', '步骤', '标签'] },
  center: { name: '居中章节', tags: ['居中', '双线', '仪式感'] },
  double: { name: '双线强调', tags: ['双线', '结论', '力度'] },
  tagline: { name: '居中浅底', tags: ['居中', '浅底', '标签'] },
};

export const BACKGROUNDS = {
  none: '无背景',
  grid: '细网格',
  dots: '点阵',
  lines: '横线纸',
  vertical: '竖线纸',
  paper: '纸纹',
  warm: '暖色渐变',
  mist: '雾蓝渐变',
};

export const IMAGE_MODES = {
  swipe: '左右滑动',
  auto: '自动轮播',
  off: '竖排显示',
};

export const IMAGE_PROXIES = {
  auto: '自动',
  all: '全部',
  none: '不改写',
};

export const DEFAULT_THEME = 'warm';
export const DEFAULT_HEADING = 'auto';

const aliases = (catalog) => {
  const out = {};
  for (const [key, item] of Object.entries(catalog)) {
    out[key.toLowerCase()] = key;
    out[item.name] = key;
    if (item.en) out[item.en.toLowerCase()] = key;
  }
  return out;
};

export const THEME_ALIASES = aliases(THEMES);
export const HEADING_ALIASES = aliases(HEADINGS);

export function resolveTheme(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return DEFAULT_THEME;
  return THEME_ALIASES[text.toLowerCase()] || THEME_ALIASES[text] || null;
}

export function resolveHeading(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return DEFAULT_HEADING;
  return HEADING_ALIASES[text.toLowerCase()] || HEADING_ALIASES[text] || null;
}
