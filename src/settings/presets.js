// ============================================================
// 外观预设：内置预设定义 + 应用 / 标签派生 / 时间格式化
// 依赖：store（state / save / toast）、i18n（t）
// 预设按「材质 × 明暗」矩阵组织，只覆盖外观字段，不动布局/链接/时钟偏好
// 名称/描述存 i18n key；用户自定义预设的名称是用户数据，不翻译
// ============================================================
import { state, save, toast, PRESET_FIELDS } from '../store'
import { t } from '../i18n'

/* 外观预设：一键应用整套外观（不涉及链接/文件夹/布局），应用后仍可展开逐项细调 */
export const PRESETS = [
  {
    id: 'minimal', nameKey: 'presets.items.minimal.name', descKey: 'presets.items.minimal.desc',
    settings: {
      theme: 'dark', style: 'borderless', accentColor: null,
      glassStrength: null, glassShine: false, cardRadius: 10,
      tileDensity: 'compact', searchWidth: 400, searchRadius: 14, searchOpacity: 0.9, dockOpacity: 0.9,
      iconShape: 'rounded', iconSize: 44, iconGlow: 0, tileHoverLift: 0, dockHoverLift: 0, tileText: 'always',
      searchAnim: 'none', tileEnter: 'fade', folderAnim: 'normal',
      motionOff: true, wallpaperVignette: false
    }
  },
  {
    id: 'glass-light', nameKey: 'presets.items.glassLight.name', descKey: 'presets.items.glassLight.desc',
    settings: {
      theme: 'light', style: 'glass', accentColor: null,
      glassStrength: 0.5, glassShine: true, cardRadius: 24,
      tileDensity: 'comfort', searchWidth: 420, searchRadius: 29, searchOpacity: 0.75, dockOpacity: 0.68,
      iconShape: 'rounded', iconSize: null, iconGlow: 50, tileHoverLift: 5, dockHoverLift: 6, tileText: 'always',
      searchAnim: 'sink', tileEnter: 'drop', folderAnim: 'normal',
      motionOff: false, wallpaperVignette: true
    }
  },
  {
    id: 'glass-dark', nameKey: 'presets.items.glassDark.name', descKey: 'presets.items.glassDark.desc',
    settings: {
      theme: 'dark', style: 'glass', accentColor: null,
      glassStrength: 0.45, glassShine: true, cardRadius: 24,
      tileDensity: 'comfort', searchWidth: 420, searchRadius: 29, searchOpacity: 0.75, dockOpacity: 0.65,
      iconShape: 'rounded', iconSize: null, iconGlow: 60, tileHoverLift: 6, dockHoverLift: 6, tileText: 'always',
      searchAnim: 'sink', tileEnter: 'drop', folderAnim: 'flip',
      motionOff: false, wallpaperVignette: true
    }
  },
  {
    id: 'fluent-light', nameKey: 'presets.items.fluentLight.name', descKey: 'presets.items.fluentLight.desc',
    settings: {
      theme: 'light', style: 'fluent', accentColor: null,
      glassStrength: null, glassShine: true, cardRadius: null,
      tileDensity: 'comfort', searchWidth: 440, searchRadius: null, searchOpacity: 0.82, dockOpacity: 0.72,
      iconShape: 'rounded', iconSize: null, iconGlow: 40, tileHoverLift: 4, dockHoverLift: 4, tileText: 'always',
      searchAnim: 'lift', tileEnter: 'fade', folderAnim: 'normal',
      motionOff: false, wallpaperVignette: true
    }
  },
  {
    id: 'fluent-dark', nameKey: 'presets.items.fluentDark.name', descKey: 'presets.items.fluentDark.desc',
    settings: {
      theme: 'dark', style: 'fluent', accentColor: null,
      glassStrength: null, glassShine: true, cardRadius: null,
      tileDensity: 'comfort', searchWidth: 440, searchRadius: null, searchOpacity: 0.82, dockOpacity: 0.72,
      iconShape: 'rounded', iconSize: null, iconGlow: 40, tileHoverLift: 4, dockHoverLift: 4, tileText: 'always',
      searchAnim: 'lift', tileEnter: 'fade', folderAnim: 'normal',
      motionOff: false, wallpaperVignette: true
    }
  },
  {
    id: 'borderless', nameKey: 'presets.items.borderless.name', descKey: 'presets.items.borderless.desc',
    settings: {
      theme: 'light', style: 'borderless', accentColor: null,
      glassStrength: null, glassShine: false, cardRadius: 14,
      tileDensity: 'comfort', searchWidth: 400, searchRadius: 22, searchOpacity: 0.8, dockOpacity: 0.8,
      iconShape: 'squircle', iconSize: null, iconGlow: 30, tileHoverLift: 4, dockHoverLift: 4, tileText: 'always',
      searchAnim: 'lift', tileEnter: 'fade', folderAnim: 'normal',
      motionOff: false, wallpaperVignette: true
    }
  }
]

/* 卡片标签：风格 / 明暗 / 动效，返回 i18n key，由调用方 t() 取文案 */
const STYLE_TAG = { glass: 'presets.tags.style.glass', fluent: 'presets.tags.style.fluent', borderless: 'presets.tags.style.borderless' }
const TONE_TAG = { light: 'presets.tags.tone.light', dark: 'presets.tags.tone.dark' }
export function presetTags(p) {
  const s = (p && p.settings) || {}
  return [
    STYLE_TAG[s.style] || STYLE_TAG.glass,
    TONE_TAG[s.theme] || TONE_TAG.dark,
    s.motionOff ? 'presets.tags.motion.off' : 'presets.tags.motion.on'
  ]
}
/* 预设显示名：内置走 i18n，自定义用其用户填写的名称 */
export function presetName(p, index) {
  if (!p) return t('presets.custom')
  if (p.nameKey) return t(p.nameKey)
  return p.name || t('presets.customName', { n: (index || 0) + 1 })
}
/* 当前状态是否与该预设一致：只比较预设声明的字段 */
export function isPresetActive(p) {
  return !!p && Object.entries(p.settings).every(([k, v]) => state[k] === v)
}

export function applyPreset(p, index) {
  /* 只应用预设白名单字段：防止损坏/导入的预设借 Object.assign 覆盖 links、engines 等任意 state */
  if (p && p.settings && typeof p.settings === 'object') {
    for (const k of PRESET_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(p.settings, k)) state[k] = p.settings[k]
    }
  }
  save()
  toast(t('presets.applied', { name: presetName(p, index) }))
}
/* 自定义预设保存时间格式化（跟随当前语言，如「11月26日 14:30」/「Nov 26, 14:30」） */
export function presetTime(time) {
  const d = new Date(time)
  return new Intl.DateTimeFormat(state.locale, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(d)
}
