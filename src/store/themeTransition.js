// ============================================================
// 亮暗主题切换：从点击位置圆形扩散到全窗口（View Transitions API）
// 依赖：state（state.js）、save（persistence.js）、resolvedTheme（theme.js）
// 不支持 / 低配模式 / 系统减少动效时直接切换，不留动画
// ============================================================
import { nextTick } from 'vue'
import { state } from './state'
import { save } from './persistence'
import { resolvedTheme } from './theme'

const REVEAL_MS = 400
const EASE = 'ease-out'

function reducedMotion() {
  if (state.motionOff) return true
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
function commit(value) {
  state.theme = value
  save()
}

/* 点击位置作为圆心；无事件时用窗口中心 */
export function setThemeWithReveal(value, event) {
  const target = value === 'light' ? 'light' : 'dark'
  /* 已是目标主题：仅清理旧数据里的非法值，不播动画 */
  if (resolvedTheme.value === target) {
    if (state.theme !== target) commit(target)
    return
  }
  if (reducedMotion() || typeof document === 'undefined' || typeof document.startViewTransition !== 'function') {
    commit(target)
    return
  }

  const x = event && Number.isFinite(event.clientX) ? event.clientX : innerWidth / 2
  const y = event && Number.isFinite(event.clientY) ? event.clientY : innerHeight / 2
  /* 最终半径：圆心到四角的最远距离，保证完全覆盖可见窗口 */
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

  /* 圆心写入 :root，伪元素继承后作为 mask 的径向渐变中心 */
  document.documentElement.style.setProperty('--reveal-x', `${x}px`)
  document.documentElement.style.setProperty('--reveal-y', `${y}px`)

  const transition = document.startViewTransition(async () => {
    commit(target)
    /* 等 Vue 把 data-theme 写入 html，快照才是新主题 */
    await nextTick()
  })

  transition.ready.then(() => {
    /* 用 mask 半径变量做动画（@property --reveal-r），渐变在半径外再铺 64px 羽化，
       边缘柔和；最终半径不变，四角仍被完整覆盖 */
    document.documentElement.animate(
      { '--reveal-r': ['0px', `${radius}px`] },
      { duration: REVEAL_MS, easing: EASE, fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
    )
  }).catch(() => { /* 过渡被跳过（快速连点等）时无需处理 */ })
}
