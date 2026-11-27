// ============================================================
// 页面级揭示动画（View Transitions API）：亮暗主题 / 设计风格切换共用
// 圆形扩散（主题）与线性扫过（风格）只差 mask 形状与动画目标；
// 降级判断、点击位置、连续切换的清理都收在这里，领域模块只传 commit。
// 依赖：vue（nextTick）。不依赖 state，禁用条件由调用方传入。
// ============================================================
import { nextTick } from 'vue'

const EASE = 'cubic-bezier(.4,0,.2,1)'

/* 连续切换时 View Transition 会跳过上一次；用递增 token 保证只有
   最新一次负责清理 dataset，避免旧过渡把新过渡的模式删掉 */
let activeRun = 0

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function pointerOf(event) {
  return {
    x: event && Number.isFinite(event.clientX) ? event.clientX : innerWidth / 2,
    y: event && Number.isFinite(event.clientY) ? event.clientY : innerHeight / 2
  }
}

/**
 * 播放一次页面揭示动画。
 * @param {() => void} commit 动画提交回调（必须是同步的状态写入）
 * @param {object} options
 * @param {boolean} options.disabled 调用方的禁用条件（如低配模式）
 * @param {number} options.ms 动画时长
 * @param {'circle'|'linear'} options.mode 圆形扩散 / 线性扫过
 * @param {string} options.angle 线性模式的方向（CSS 渐变角度，默认 180deg 从上到下）
 * @param {MouseEvent} [options.event] 触发点击，圆形模式以它为圆心
 */
export function runReveal(commit, options = {}) {
  const { disabled = false, ms = 400, mode = 'circle', angle = '180deg', event } = options
  if (disabled || prefersReducedMotion() || typeof document === 'undefined' || typeof document.startViewTransition !== 'function') {
    commit()
    return null
  }

  const { x, y } = pointerOf(event)
  const root = document.documentElement
  const run = ++activeRun

  root.style.setProperty('--reveal-x', `${x}px`)
  root.style.setProperty('--reveal-y', `${y}px`)
  root.dataset.reveal = mode
  if (mode === 'linear') root.style.setProperty('--reveal-angle', angle)

  const transition = document.startViewTransition(async () => {
    commit()
    /* 等 Vue 把 data-theme / data-style 写入 html，快照才是新状态 */
    await nextTick()
  })

  transition.ready.then(() => {
    if (mode === 'linear') {
      /* 新画面从起始边覆盖到对侧；起点 -8% 让边缘没有预亮，
         终点 108% 保证末尾羽化区也被完全覆盖 */
      root.animate(
        { '--reveal-p': ['-8%', '108%'] },
        { duration: ms, easing: EASE, fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
      )
      return
    }
    /* 圆形：半径取点击点到四角的最远距离，保证完全覆盖可见窗口 */
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.animate(
      { '--reveal-r': ['0px', `${radius}px`] },
      { duration: ms, easing: 'ease-out', fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
    )
  }).catch(() => { /* 过渡被跳过（快速连点等）时无需处理 */ })

  transition.finished.finally(() => {
    if (run !== activeRun) return
    delete root.dataset.reveal
    root.style.removeProperty('--reveal-angle')
    root.style.removeProperty('--reveal-x')
    root.style.removeProperty('--reveal-y')
  })

  return transition
}
