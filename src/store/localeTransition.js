// ============================================================
// 语言切换：复用设置弹窗的关闭/打开动画——弹窗原地歪出淡出 → 换语言 → 歪入淡入
// 依赖：state（state.js）、save（persistence.js）
// 低配 / 减少动效 / 弹窗不在页面上时直接切换
// ============================================================
import { state } from './state'
import { save } from './persistence'

const LOCALES = ['zh-CN', 'en-US']
const OUT_MS = 200
const IN_MS = 320
const EASE = 'cubic-bezier(.22,1,.36,1)'   // 与 tokens.css --ease 一致

/* 与 modal.css 的 modalOut / modalIn 完全一致：绕「左上↔右下」对角线轴倾斜 16° */
const OUT_FRAMES = [
  { opacity: 1, transform: 'perspective(900px) rotate3d(1.15,1,0,0deg)', transformOrigin: 'center' },
  { opacity: 0, transform: 'perspective(900px) rotate3d(1.15,1,0,16deg)', transformOrigin: 'center' }
]
const IN_FRAMES = [
  { opacity: 0, transform: 'perspective(900px) rotate3d(1.15,1,0,16deg)', transformOrigin: 'center' },
  { opacity: 1, transform: 'perspective(900px) rotate3d(1.15,1,0,0deg)', transformOrigin: 'center' }
]

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/* 进行中的切换动画：连续切换时先取消旧动画，避免多个动画叠加 */
let current = null

export function setLocaleWithReveal(value) {
  const target = LOCALES.includes(value) ? value : 'zh-CN'
  if (state.locale === target) return
  const commit = () => { state.locale = target; save() }
  const modal = document.querySelector('.settings-modal')
  if (state.motionOff || prefersReducedMotion() || !modal) { commit(); return }

  if (current) { current.forEach(a => a.cancel()); current = null }
  const out = modal.animate(OUT_FRAMES, { duration: OUT_MS, easing: EASE, fill: 'forwards' })
  current = [out]
  out.finished.then(() => {
    commit()
    const inn = modal.animate(IN_FRAMES, { duration: IN_MS, easing: EASE, fill: 'forwards' })
    current = [out, inn]
    return inn.finished
  }).then(() => {
    /* 动画结束取消 WAAPI 动画：弹窗回到基态（0° / 不透明），
       内联 transform-origin（齿轮锚点）也随之恢复 */
    if (current) { current.forEach(a => a.cancel()); current = null }
  }).catch(() => { /* 被 cancel（快速连切）时无需处理 */ })
}
