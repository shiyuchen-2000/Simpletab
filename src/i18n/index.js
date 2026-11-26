// ============================================================
// 轻量 i18n：t(key, params) 读取响应式 state.locale
// 词典按语言 / 领域拆分，index 仅合并出口；缺 key 回退中文
// 依赖：store/state（locale 字段）
// ============================================================
import { state } from '../store/state'
import zhCommon from './zh-CN/common'
import zhSettings from './zh-CN/settings'
import zhPresets from './zh-CN/presets'
import zhGear from './zh-CN/gear'
import zhTour from './zh-CN/tour'
import zhWallpaper from './zh-CN/wallpaper'
import zhData from './zh-CN/data'
import zhEngine from './zh-CN/engine'
import zhUi from './zh-CN/ui'
import enCommon from './en-US/common'
import enSettings from './en-US/settings'
import enPresets from './en-US/presets'
import enGear from './en-US/gear'
import enTour from './en-US/tour'
import enWallpaper from './en-US/wallpaper'
import enData from './en-US/data'
import enEngine from './en-US/engine'
import enUi from './en-US/ui'

export const SUPPORTED_LOCALES = ['zh-CN', 'en-US']

const MESSAGES = {
  'zh-CN': { ...zhCommon, ...zhSettings, ...zhPresets, ...zhGear, ...zhTour, ...zhWallpaper, ...zhData, ...zhEngine, ...zhUi },
  'en-US': { ...enCommon, ...enSettings, ...enPresets, ...enGear, ...enTour, ...enWallpaper, ...enData, ...enEngine, ...enUi }
}

export function resolveLocale(v) {
  return SUPPORTED_LOCALES.includes(v) ? v : 'zh-CN'
}

/* 模板 / 脚本中调用；读取 state.locale 使渲染随语言切换自动更新 */
export function t(key, params) {
  const locale = resolveLocale(state.locale)
  const raw = MESSAGES[locale][key] ?? MESSAGES['zh-CN'][key] ?? key
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (m, k) => (params[k] == null ? m : String(params[k])))
}
