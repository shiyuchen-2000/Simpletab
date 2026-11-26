// ============================================================
// 液态玻璃：为搜索框 / 拓展坞挂上边缘折射（仅毛玻璃风格）
// 依赖：lens.js（liquidGlass）
// 副作用：MutationObserver 跟踪元素增删 + 风格切换
// 链接页整体大背景不走折射，由 styles/liquid.css 直接改 .bg 的材质滤镜
// ============================================================
import { liquidGlass, isLensSupported, whenVisible } from './lens'

/* 不支持 SVG 折射的浏览器（Firefox 等）不进入"0 宽等待"，搜索框直接显示 */
if (typeof document !== 'undefined' && !isLensSupported()) {
  document.documentElement.dataset.lensUnsupported = '1'
}
/* 材质生成失败或过慢时兜底：2.2s 后强制展开，避免搜索框一直隐藏 */
if (typeof window !== 'undefined') {
  setTimeout(() => {
    whenVisible(() => {
      document.querySelectorAll('.search-bar').forEach(el => {
        if (!el.hasAttribute('data-lens-ready')) el.dataset.lensReady = ''
      })
    })
  }, 2200)
}

// 需要边缘折射的表面：搜索框 / 拓展坞 / 链接页整页玻璃层
const TARGETS = [
  // 搜索框：薄玻璃材质（边宽 48px，边缘偏移 1.2 倍，衰减 2.2，色散 20%），
  // 折射范围更宽、更明显，配合更低的底色不透明度
  { selector: '.search-bar', options: { rim: 48, edge: 1.2, power: 2.2, dispersion: 0.2 } },
  // 拓展坞：固定边宽 18px，避免 hover 长高时反复重建滤镜
  { selector: '.dock', options: { rim: 18, edge: 1.1, power: 2.6, dispersion: 0.15 } },
  // 设置下拉列表：小面板用整张位移图（fullMap），避免九宫格拼接的接缝竖线。
  // 折射收敛到边缘一圈：边宽收窄、采样距离缩短、衰减加快、色散减弱，
  // 避免整块面板都在弯折背景导致内容发糊
  { selector: '.dropdown', options: { rim: 44, edge: 1.5, power: 2.2, dispersion: 0.18, fullMap: true } },
  // 搜索联想面板：动态出现的小面板，整图 + 中等折射
  { selector: '.suggest-panel', options: { rim: 40, edge: 1.4, power: 2, dispersion: 0.2, fullMap: true } },
  // 整页玻璃：保持边缘折射，但关闭色散（单通道位移），
  // 让文件夹等动画期间也能持续保持折射而不掉帧
  { selector: '.links-glass', options: { rim: 80, edge: 1.15, power: 2.2, dispersion: 0 } },
]

const lenses = new Map()   // Element -> liquidGlass 返回的 api
let enabled = false        // 仅毛玻璃风格启用
let started = false
let rafId = 0
let observer = null
let styleObserver = null

const isGlassStyle = () => document.documentElement.dataset.style === 'glass'
/* 低配模式：关闭动效时不做任何折射采样（SVG 滤镜是最大的 GPU 开销来源） */
const isMotionOff = () => document.documentElement.dataset.motion === 'off'
/* 跳过首屏 0 宽等待：关闭动效 / 停用折射时搜索框直接显示 */
function markSearchReady() {
  document.querySelectorAll('.search-bar').forEach(el => {
    if (!el.hasAttribute('data-lens-ready')) el.dataset.lensReady = ''
  })
}

function addSurface(el, options) {
  if (lenses.has(el)) return
  lenses.set(el, liquidGlass(el, options))
}

function removeSurface(el) {
  lenses.get(el)?.destroy()
  lenses.delete(el)
}

/* 全量对齐当前 DOM：新增注册、移除销毁 */
function reconcile() {
  rafId = 0
  if (!enabled) return
  const found = new Map()
  for (const { selector, options } of TARGETS) {
    for (const el of document.querySelectorAll(selector)) found.set(el, options)
  }
  for (const el of [...lenses.keys()]) {
    if (!found.has(el) || !el.isConnected) removeSurface(el)
  }
  for (const [el, options] of found) addSurface(el, options)
}

function schedule() {
  if (!rafId) rafId = requestAnimationFrame(reconcile)
}

/* 风格切换 / 低配模式切换：Fluent / 无界 / 关闭动效下不启用，恢复后再挂载 */
function syncEnabled() {
  const next = isGlassStyle() && !isMotionOff()
  if (next === enabled) return
  enabled = next
  if (enabled) {
    schedule()
    return
  }
  for (const el of [...lenses.keys()]) removeSurface(el)
  markSearchReady()
}

export function initLiquidGlass() {
  if (started) return
  started = true
  enabled = isGlassStyle() && !isMotionOff()
  if (enabled) schedule()
  else if (isMotionOff()) markSearchReady()
  observer = new MutationObserver(schedule)
  observer.observe(document.body, { childList: true, subtree: true })
  // 风格 / 动效维度由 theme.js、tune.js 写在 html[data-style] / html[data-motion]
  styleObserver = new MutationObserver(syncEnabled)
  styleObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-motion'] })
}
