// ============================================================
// 亮暗主题切换：从点击位置圆形扩散到全窗口（View Transitions API）
// 依赖：state（state.js）、save（persistence.js）、resolvedTheme（theme.js）、
//      runReveal（revealTransition.js）
// 不支持 / 低配模式 / 系统减少动效时直接切换，不留动画
// ============================================================
import { state } from './state'
import { save } from './persistence'
import { resolvedTheme } from './theme'
import { runReveal } from './revealTransition'

const REVEAL_MS = 400

function commit(value) {
  state.theme = value
  save()
}

export function setThemeWithReveal(value, event) {
  const target = value === 'light' ? 'light' : 'dark'
  /* 已是目标主题：仅清理旧数据里的非法值，不播动画 */
  if (resolvedTheme.value === target) {
    if (state.theme !== target) commit(target)
    return
  }
  runReveal(() => commit(target), {
    disabled: state.motionOff,
    mode: 'circle',
    ms: REVEAL_MS,
    event
  })
}
