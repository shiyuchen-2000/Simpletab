// ============================================================
// 语言：把 state.locale 同步到 html.lang / data-locale
// 依赖：state（state.js）。纯副作用模块（无导出，随 import 注册）
// 文案翻译在 src/i18n（t 函数），本模块只负责文档语言标记
// ============================================================
import { watchEffect } from 'vue'
import { state } from './state'

watchEffect(() => {
  const locale = state.locale === 'en-US' ? 'en-US' : 'zh-CN'
  document.documentElement.lang = locale === 'en-US' ? 'en' : 'zh-CN'
  document.documentElement.dataset.locale = locale
})
