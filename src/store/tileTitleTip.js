// ============================================================
// 磁贴标题气泡：标题单行显示被截断（scrollWidth > clientWidth）时，
// 悬停磁贴显示完整标题气泡；短标题不显示。
// 纯副作用模块（无导出，随 import 注册）：事件委托覆盖主页磁贴与文件夹面板磁贴
// ============================================================
const SHOW_DELAY = 280
const HIDE_DELAY = 80

let tipEl = null
let showTimer = 0
let hideTimer = 0
let activeTile = null

function ensureTip() {
  if (tipEl) return tipEl
  tipEl = document.createElement('div')
  tipEl.className = 'tile-title-tip'
  document.body.appendChild(tipEl)
  return tipEl
}

/* 标题是否被单行截断 */
function isTruncated(name) {
  return name.scrollWidth > name.clientWidth + 1
}

function hideNow() {
  clearTimeout(showTimer)
  activeTile = null
  if (tipEl) tipEl.classList.remove('show')
}

/* 显示在磁贴正上方，上方空间不足时放到下方；水平居中并夹在视口内 */
function place(tile, name) {
  if (!tile.isConnected) { hideNow(); return }
  const tip = ensureTip()
  tip.textContent = name.textContent
  tip.classList.remove('show')
  tip.style.left = '0px'
  tip.style.top = '0px'
  const r = tile.getBoundingClientRect()
  const tw = tip.offsetWidth
  const th = tip.offsetHeight
  let left = r.left + r.width / 2 - tw / 2
  left = Math.max(8, Math.min(innerWidth - tw - 8, left))
  let top = r.top - th - 8
  if (top < 8) top = r.bottom + 8
  tip.style.left = left + 'px'
  tip.style.top = top + 'px'
  tip.classList.add('show')
}

function scheduleShow(tile) {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  const name = tile.querySelector('.t-name')
  if (!name || !isTruncated(name)) { hideNow(); return }
  activeTile = tile
  showTimer = setTimeout(() => {
    if (activeTile === tile) place(tile, name)
  }, SHOW_DELAY)
}

document.addEventListener('pointerover', e => {
  /* 触屏 / 触控笔不显示悬停气泡 */
  if (e.pointerType && e.pointerType !== 'mouse') return
  const tile = e.target.closest && e.target.closest('.tile')
  if (!tile || (e.relatedTarget && tile.contains(e.relatedTarget))) return
  scheduleShow(tile)
})

document.addEventListener('pointerout', e => {
  const tile = e.target.closest && e.target.closest('.tile')
  if (!tile || (e.relatedTarget && tile.contains(e.relatedTarget))) return
  clearTimeout(hideTimer)
  hideTimer = setTimeout(hideNow, HIDE_DELAY)
})

/* 滚动 / 窗口变化：立即收起，避免气泡停留在旧位置 */
window.addEventListener('scroll', hideNow, true)
window.addEventListener('resize', hideNow)
