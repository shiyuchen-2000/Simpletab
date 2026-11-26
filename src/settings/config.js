// ============================================================
// 设置弹窗配置：分组声明 / 选项枚举 / 开关字段映射 / 置灰规则（纯数据）
// 供 SettingsModal 与 settings/ 下的行组件共用
// 文案一律存 i18n key（titleKey / descKey / labelKey），渲染时用 t() 取当前语言
// ============================================================
import { t } from '../i18n'

/* 每个设置行的文案与搜索关键词。分组按「改哪块」分区，实时预览固定顶部不在此列 */
export const GROUPS = [
  {
    labelKey: 'settings.groups.general',
    rows: [
      { id: 'lang', titleKey: 'settings.rows.lang.title', descKey: 'settings.rows.lang.desc', keywords: ['语言', 'language', 'locale', '中文', 'english'] }
    ]
  },
  {
    labelKey: 'settings.groups.appearance',
    rows: [
      { id: 'presets', titleKey: 'settings.rows.presets.title', descKey: 'settings.rows.presets.desc', keywords: ['外观预设', '预设', '一键应用', '整套外观', 'preset', 'appearance'] }
    ]
  },
  {
    labelKey: 'settings.groups.layout',
    rows: [
      { id: 'pos', titleKey: 'settings.rows.pos.title', descKey: 'settings.rows.pos.desc', keywords: ['时钟位置', '位置', 'top', 'mid', 'bottom', 'left', 'right', 'clock', 'position'] },
      { id: 'searchPos', titleKey: 'settings.rows.searchPos.title', descKey: 'settings.rows.searchPos.desc', keywords: ['搜索框位置', '位置', '顶部', '中部', '底部', '左上', '右上', 'search', 'position'] },
      { id: 'dockPos', titleKey: 'settings.rows.dockPos.title', descKey: 'settings.rows.dockPos.desc', keywords: ['拓展坞位置', '位置', '顶部', '中部', '底部', '左上', '右上', 'dock', 'position'] },
      { id: 'layout', titleKey: 'settings.rows.layout.title', descKey: 'settings.rows.layout.desc', keywords: ['自定义', '页面布局', '布局', '拖拽', '位置', '大小', '调整', 'layout', 'drag'] }
    ]
  },
  {
    labelKey: 'settings.groups.theme',
    rows: [
      { id: 'theme', titleKey: 'settings.rows.theme.title', descKey: 'settings.rows.theme.desc', keywords: ['外观', '主题', '亮色', '黑暗', 'theme', 'light', 'dark'] },
      { id: 'style', titleKey: 'settings.rows.style.title', descKey: 'settings.rows.style.desc', keywords: ['风格', '毛玻璃', 'Fluent', '设计', '微软', 'style', 'glass', 'fluent', 'borderless'] },
      { id: 'accentColor', titleKey: 'settings.rows.accentColor.title', descKey: 'settings.rows.accentColor.desc', keywords: ['主题色', '强调色', '自定义颜色', '颜色', 'accent', 'color'] },
      { id: 'vignette', titleKey: 'settings.rows.vignette.title', descKey: 'settings.rows.vignette.desc', keywords: ['壁纸暗角', '暗角', '晕影', '压暗', 'vignette', 'wallpaper'] }
    ]
  },
  {
    labelKey: 'settings.groups.material',
    rows: [
      { id: 'glass', titleKey: 'settings.rows.glass.title', descKey: 'settings.rows.glass.desc', keywords: ['毛玻璃', '强度', '透明', 'glass', 'blur', 'opacity'] },
      { id: 'glassShine', titleKey: 'settings.rows.glassShine.title', descKey: 'settings.rows.glassShine.desc', keywords: ['玻璃高光', '高光', '反光', 'shine', 'highlight'] },
      { id: 'radius', titleKey: 'settings.rows.radius.title', descKey: 'settings.rows.radius.desc', keywords: ['圆角', 'radius', '卡片', 'corner'] },
      { id: 'motion', titleKey: 'settings.rows.motion.title', descKey: 'settings.rows.motion.desc', warnKey: 'settings.rows.motion.warn', keywords: ['关闭动效', '动效', '动画', '性能', '低配', '省电', 'motion', 'performance', 'reduce', 'low-end'] }
    ]
  },
  {
    labelKey: 'settings.groups.clock',
    rows: [
      { id: 'hour', titleKey: 'settings.rows.hour.title', descKey: 'settings.rows.hour.desc', keywords: ['时间格式', '12小时', '24小时', 'hour', 'format', '12-hour', '24-hour'] },
      { id: 'sec', titleKey: 'settings.rows.sec.title', descKey: 'settings.rows.sec.desc', keywords: ['显示秒', '秒', 'second', 'seconds'] },
      { id: 'blink', titleKey: 'settings.rows.blink.title', descKey: 'settings.rows.blink.desc', keywords: ['分隔符', '闪烁', '冒号', 'blink', 'colon'] },
      { id: 'clockColor', titleKey: 'settings.rows.clockColor.title', descKey: 'settings.rows.clockColor.desc', keywords: ['时间颜色', '颜色', 'color', 'clock'] },
      { id: 'date', titleKey: 'settings.rows.date.title', descKey: 'settings.rows.date.desc', keywords: ['显示日期', '日期', 'date'] },
      { id: 'dateFmt', titleKey: 'settings.rows.dateFmt.title', descKey: 'settings.rows.dateFmt.desc', keywords: ['日期格式', '格式', 'date', 'format'] },
      { id: 'dateColor', titleKey: 'settings.rows.dateColor.title', descKey: 'settings.rows.dateColor.desc', keywords: ['日期颜色', '颜色', 'color', 'date'] },
      { id: 'autoColor', titleKey: 'settings.rows.autoColor.title', descKey: 'settings.rows.autoColor.desc', keywords: ['自动适配', '壁纸', '颜色', '主色', 'auto', 'color', 'wallpaper'] },
      { id: 'font', titleKey: 'settings.rows.font.title', descKey: 'settings.rows.font.desc', keywords: ['时钟字体', '字体', 'font', 'clock'] }
    ]
  },
  {
    labelKey: 'settings.groups.tiles',
    rows: [
      { id: 'density', titleKey: 'settings.rows.density.title', descKey: 'settings.rows.density.desc', keywords: ['密度', '间距', '紧凑', '宽松', 'density', 'spacing'] },
      { id: 'iconShape', titleKey: 'settings.rows.iconShape.title', descKey: 'settings.rows.iconShape.desc', keywords: ['图标形状', '形状', '方形', '圆形', '半圆角', '圆角', 'icon', 'shape'] },
      { id: 'iconSize', titleKey: 'settings.rows.iconSize.title', descKey: 'settings.rows.iconSize.desc', keywords: ['图标尺寸', '图标大小', '大小', '尺寸', 'icon', 'size'] },
      { id: 'iconGlow', titleKey: 'settings.rows.iconGlow.title', descKey: 'settings.rows.iconGlow.desc', keywords: ['图标光晕', '光晕', '阴影', '发光', 'glow', 'shadow'] },
      { id: 'tileText', titleKey: 'settings.rows.tileText.title', descKey: 'settings.rows.tileText.desc', keywords: ['磁贴名称', '名称', '文字', '隐藏', 'label', 'text'] },
      { id: 'tileHover', titleKey: 'settings.rows.tileHover.title', descKey: 'settings.rows.tileHover.desc', keywords: ['悬浮动效', '悬浮', '上浮', 'hover', 'lift', 'motion'] },
      { id: 'openIn', titleKey: 'settings.rows.openIn.title', descKey: 'settings.rows.openIn.desc', keywords: ['打开方式', '新标签页', '当前页', '新开', 'open', 'tab'] },
      { id: 'tileEnter', titleKey: 'settings.rows.tileEnter.title', descKey: 'settings.rows.tileEnter.desc', keywords: ['磁贴入场', '入场', '动画', '落位', '淡入', 'enter', 'animation'] },
      { id: 'folderAnim', titleKey: 'settings.rows.folderAnim.title', descKey: 'settings.rows.folderAnim.desc', keywords: ['文件夹', '展开', '动画', '翻转', '缩放', 'folder', 'animation'] }
    ]
  },
  {
    labelKey: 'settings.groups.search',
    rows: [
      { id: 'searchWidth', titleKey: 'settings.rows.searchWidth.title', descKey: 'settings.rows.searchWidth.desc', keywords: ['搜索宽度', '搜索框', '宽度', '宽', 'width', 'search'] },
      { id: 'searchOpacity', titleKey: 'settings.rows.searchOpacity.title', descKey: 'settings.rows.searchOpacity.desc', keywords: ['搜索框透明度', '搜索框', '透明度', 'search', 'opacity'] },
      { id: 'searchRadius', titleKey: 'settings.rows.searchRadius.title', descKey: 'settings.rows.searchRadius.desc', keywords: ['搜索框圆角', '搜索框', '圆角', 'radius', 'search'] },
      { id: 'searchAnim', titleKey: 'settings.rows.searchAnim.title', descKey: 'settings.rows.searchAnim.desc', keywords: ['搜索框动画', '动画', '3D', '沉入', '浮升', '动效', 'search', 'animation'] },
      { id: 'searchSwap', titleKey: 'settings.rows.searchSwap.title', descKey: 'settings.rows.searchSwap.desc', keywords: ['交换位置', '搜索引擎', '图标', '位置', 'swap', 'search'] },
      { id: 'searchSuggest', titleKey: 'settings.rows.searchSuggest.title', descKey: 'settings.rows.searchSuggest.desc', keywords: ['链接联想', '联想', '搜索', '标题', '建议', 'suggest', 'link'] }
    ]
  },
  {
    labelKey: 'settings.groups.dock',
    rows: [
      { id: 'dock', titleKey: 'settings.rows.dock.title', descKey: 'settings.rows.dock.desc', keywords: ['显示拓展坞', '拓展坞', 'dock'] },
      { id: 'dockCount', titleKey: 'settings.rows.dockCount.title', descKey: 'settings.rows.dockCount.desc', keywords: ['图标数量', '拓展坞', '数量', 'dock', 'count'] },
      { id: 'dockOpacity', titleKey: 'settings.rows.dockOpacity.title', descKey: 'settings.rows.dockOpacity.desc', keywords: ['拓展坞透明度', '拓展坞', '透明度', 'dock', 'opacity'] },
      { id: 'dockHover', titleKey: 'settings.rows.dockHover.title', descKey: 'settings.rows.dockHover.desc', keywords: ['悬浮幅度', '悬浮', '浮起', '拓展坞', 'dock', 'hover', 'lift'] },
      { id: 'dockName', titleKey: 'settings.rows.dockName.title', descKey: 'settings.rows.dockName.desc', keywords: ['悬浮名称', '名称', '拓展坞', 'dock', 'name'] }
    ]
  }
]

export const keywordMatch = (row, q) => {
  const text = (t(row.titleKey) + t(row.descKey) + row.keywords.join(' ')).toLowerCase()
  return q.split(/\s+/).every(k => text.includes(k))
}
/* 全部设置行与 id 映射：供「常用设置」栏按收藏 id 取回行配置 */
export const ALL_ROWS = GROUPS.flatMap(g => g.rows)
export const ROWS_BY_ID = Object.fromEntries(ALL_ROWS.map(r => [r.id, r]))
/* 不提供收藏星标的设置项：页面布局（需弹窗实例）与外观预设（整块面板） */
export const UNPINNABLE_ROWS = new Set(['layout', 'presets'])

/* ---- 分段 / 下拉选项：label 存 i18n key，渲染时 t(label) ---- */
export const hourOptions = [['12', 'settings.options.hour12'], ['24', 'settings.options.hour24']]
/* 九宫格顺序：左上 / 上 / 右上 / 左 / 中 / 右 / 左下 / 下 / 右下（PosGrid 按 3×3 渲染） */
export const posOptions = [
  ['top-left', 'settings.options.pos.topLeft'],
  ['top', 'settings.options.pos.top'],
  ['top-right', 'settings.options.pos.topRight'],
  ['left', 'settings.options.pos.left'],
  ['mid', 'settings.options.pos.mid'],
  ['right', 'settings.options.pos.right'],
  ['bottom-left', 'settings.options.pos.bottomLeft'],
  ['bottom', 'settings.options.pos.bottom'],
  ['bottom-right', 'settings.options.pos.bottomRight']
]
export const themeOptions = [['light', 'settings.options.theme.light'], ['dark', 'settings.options.theme.dark']]
export const styleOptions = [['glass', 'settings.options.style.glass'], ['fluent', 'settings.options.style.fluent'], ['borderless', 'settings.options.style.borderless']]
export const dateOptions = [
  ['cn-long', 'settings.options.date.cnLong'],
  ['cn-short', 'settings.options.date.cnShort'],
  ['en-long', 'settings.options.date.enLong'],
  ['numeric', 'settings.options.date.numeric'],
  ['weekday', 'settings.options.date.weekday'],
  ['lunar', 'settings.options.date.lunar']
]
export const dockCountOptions = [['3', '3'], ['5', '5'], ['7', '7']]
export const shapeOptions = [['rounded', 'settings.options.shape.rounded'], ['square', 'settings.options.shape.square'], ['squircle', 'settings.options.shape.squircle'], ['circle', 'settings.options.shape.circle']]
export const tileTextOptions = [['always', 'settings.options.tileText.always'], ['hover', 'settings.options.tileText.hover'], ['none', 'settings.options.tileText.none']]
export const searchAnimOptions = [['none', 'settings.options.searchAnim.none'], ['sink', 'settings.options.searchAnim.sink'], ['lift', 'settings.options.searchAnim.lift']]
export const tileEnterOptions = [['fade', 'settings.options.tileEnter.fade'], ['drop', 'settings.options.tileEnter.drop']]
export const folderAnimOptions = [['normal', 'settings.options.folderAnim.normal'], ['flip', 'settings.options.folderAnim.flip']]
export const densityOptions = [['compact', 'settings.options.density.compact'], ['comfort', 'settings.options.density.comfort'], ['spacious', 'settings.options.density.spacious']]
export const openInOptions = [['new', 'settings.options.openIn.new'], ['self', 'settings.options.openIn.self']]
export const localeOptions = [['zh-CN', 'settings.options.locale.zh'], ['en-US', 'settings.options.locale.en']]

/* 开关行字段映射（state 里的布尔字段名） */
export const toggleField = { sec: 'showSeconds', blink: 'blink', date: 'showDate', dock: 'dockEnabled', vignette: 'wallpaperVignette', glassShine: 'glassShine', autoColor: 'autoColor', searchSwap: 'searchSwap', searchSuggest: 'searchSuggest', dockName: 'dockName', motion: 'motionOff' }
/* 材质类设置项：在 Fluent / 无界下按需置灰。
   Fluent：全部固定为 Fluent 规范值（CSS [data-style="fluent"] 覆盖）；置灰不可调。
   无界：仅去卡片化相关项固定；搜索框保持玻璃背景，其透明度 / 圆角仍可调 */
export const FIXED_ROWS = ['glass', 'glassShine', 'radius', 'searchOpacity', 'searchRadius', 'dockOpacity', 'iconGlow', 'tileHover']

/* 主题色内置预设：只保留橙 / 蓝 / 紫 / 绿四个色相，其余交给用户自定义添加
   单一主色，按钮/图标/文字由 store 自动派生 */
export const ACCENT_PRESETS = ['#FF8A3D', '#3B82F6', '#8B5CF6', '#22C55E']
