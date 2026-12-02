// ============================================================
// 页面布局：时钟 / 搜索框 / 拓展坞各自独立坐标（自定义优先，否则按位置预设）
// 依赖：state（state.js）、save（persistence.js）
// 副作用（模块加载即注册）：watchEffect 写布局 CSS 变量 / clock-pos body 类
// ============================================================
import { watchEffect } from 'vue'
import { state } from './state'
import { save } from './persistence'

/* 九宫格预设：x/y 为元素中心（百分比），覆盖上下左右与四角。
   同一行共用一条 y 基线（上 14 / 中 44 / 下 88），左右格向中列对齐，
   避免时钟与搜索框同行时高度不齐；同一格放多个元素时走 STEP 纵向错开 */
const LAYOUT_POS = {
  'top-left':     { x: 24, y: 14 },
  top:            { x: 50, y: 14 },
  'top-right':    { x: 76, y: 14 },
  left:           { x: 22, y: 44 },
  mid:            { x: 50, y: 44 },
  right:          { x: 78, y: 44 },
  'bottom-left':  { x: 24, y: 88 },
  bottom:         { x: 50, y: 88 },
  'bottom-right': { x: 76, y: 88 }
}
/* 错开方向：顶部行向下排、底部行向上排、中间行（左/中/右）以预设点对称排 */
const TOP_ROW = new Set(['top-left', 'top', 'top-right'])
const BOTTOM_ROW = new Set(['bottom-left', 'bottom', 'bottom-right'])
/* 解析各元素实际坐标（自定义优先，否则按位置预设），供布局编辑与 CSS 变量使用。
   同预设的多个元素自动垂直错开（时钟在上、拓展坞在下），保证任意主题下不重叠：
   - 顶部行：从上往下依次排布；中间行：以预设点对称排布；底部行：从下往上依次排布
   - 错开 15vh（约 162px）大于时钟高度（约 150px），避免无界等主题下时钟更宽/更高时重叠 */
export function resolveLayout() {
  const ORDER = ['clock', 'search', 'dock']
  const STEP = 15   // 错开间距（vh）
  /* 统计各预设被选次数（仅未自定义的元素参与排布） */
  const count = {}
  ORDER.forEach(k => {
    const c = state.layoutCustom && state.layoutCustom[k]
    if (c && c.x != null) return
    const pos = state[k + 'Pos'] || 'mid'
    count[pos] = (count[pos] || 0) + 1
  })
  const idx = {}
  const resolve = (kind, defSize, defWidth) => {
    const c = state.layoutCustom && state.layoutCustom[kind]
    const pos = state[kind + 'Pos'] || 'mid'
    const p = LAYOUT_POS[pos] || LAYOUT_POS.mid
    /* 搜索框宽度独立于布局坐标：设置项优先，其次兼容旧自定义布局里的 width */
    const width = kind === 'search'
      ? (state.searchWidth != null ? state.searchWidth : (c && c.width != null ? c.width : defWidth))
      : (c && c.width != null ? c.width : defWidth)
    if (c && c.x != null) return { x: c.x, y: c.y, size: c.size != null ? c.size : defSize, width }
    const i = idx[pos] || 0
    idx[pos] = i + 1
    const n = count[pos] || 1
    let y
    if (BOTTOM_ROW.has(pos)) y = p.y - (n - 1 - i) * STEP   // 底部行：dock 贴底，依次向上
    else if (TOP_ROW.has(pos)) y = p.y + i * STEP           // 顶部行：clock 贴顶，依次向下
    else y = p.y + (i - (n - 1) / 2) * STEP                 // 中间行：以预设点对称排布
    return { x: p.x, y: Math.min(90, Math.max(6, y)), size: defSize, width }
  }
  return { clock: resolve('clock', 100, 400), search: resolve('search', 100, 400), dock: resolve('dock', 100, 400) }
}
/* 将布局坐标写入 CSS 变量（布局编辑器可调用刷新） */
export function applyLayoutVars() {
  const root = document.documentElement
  const { clock, search, dock } = resolveLayout()
  root.style.setProperty('--clock-x', clock.x + '%')
  root.style.setProperty('--clock-y', clock.y + '%')
  root.style.setProperty('--clock-scale', String(clock.size / 100))
  root.style.setProperty('--search-x', search.x + '%')
  root.style.setProperty('--search-y', search.y + '%')
  root.style.setProperty('--search-w', search.width + 'px')
  root.style.setProperty('--dock-x', dock.x + '%')
  root.style.setProperty('--dock-y', dock.y + '%')
}
watchEffect(applyLayoutVars)
/* 重置页面布局：清除自定义坐标并恢复默认居中预设（时钟顶 / 搜索框中 / 拓展坞底） */
export function resetPageLayout() {
  state.layoutCustom = null
  state.clockPos = 'top'
  state.searchPos = 'mid'
  state.dockPos = 'bottom'
  applyLayoutVars()
  save()
}
