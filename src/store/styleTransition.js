// ============================================================
// 设计风格切换（毛玻璃 / Fluent / 无界）：新材质从上到下扫过覆盖旧画面
// 依赖：state（state.js）、save（persistence.js）、runReveal（revealTransition.js）
// 低配模式 / 减少动效 / 不支持 View Transitions 时直接切换
// ============================================================
import { state } from './state'
import { save } from './persistence'
import { runReveal } from './revealTransition'

const STYLES = ['glass', 'fluent', 'borderless']
const REVEAL_MS = 440

export function setStyleWithReveal(value, event) {
  const target = STYLES.includes(value) ? value : 'glass'
  if (state.style === target) return
  runReveal(() => { state.style = target; save() }, {
    disabled: state.motionOff,
    mode: 'linear',
    angle: '180deg',   // 固定从上到下
    ms: REVEAL_MS,
    event
  })
}
