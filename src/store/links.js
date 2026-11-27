// ============================================================
// 链接增删改：新增 / 编辑表单（锚点展开）/ 关闭 / 保存 / 批量新增 / 移出文件夹 / 打开链接
// 注意：deleteLink（确认删除入口）在 interactions.js，避免反向依赖交互层
// 依赖：state/ui/toast（state.js）、save（persistence.js）、pruneEmptyFolders（folders.js）、
//       ensureFavicon/hostOf（faviconCache.js）、uid/normalizeUrl（utils.js）
// ============================================================
import { nextTick } from 'vue'
import { state, ui, toast } from './state'
import { save } from './persistence'
import { pruneEmptyFolders } from './folders'
import { ensureFavicon, hostOf } from './faviconCache'
import { uid, normalizeUrl, titleFromUrl, uniqueTitle } from './utils'
import { fetchPageTitle } from './pageTitle'
import { t } from '../i18n'

/* ---------- 链接增删改 ---------- */
/* 表单关闭收尾定时器：打开/重新打开时取消，避免旧回调把新表单隐藏 */
let formCloseTimer = null
export function openAddForm(anchorEl, folderId) {
  /* 实时预览模式：禁止打开添加/编辑表单 */
  if (ui.preview) { toast(t('ui.toast.previewAddBlocked')); return }
  clearTimeout(formCloseTimer)   // 取消上一次关闭的收尾，避免旧回调把刚打开的表单隐藏
  ui.linkForm.closing = false   // 打开时重置关闭动画状态，避免残留 closing 类
  ui.linkForm.mode = 'add'
  ui.linkForm.id = null
  ui.linkForm.url = ''
  ui.linkForm.name = ''
  ui.linkForm.batch = false
  ui.linkForm.batchText = ''
  ui.linkForm.folderSel = folderId || ''
  ui.linkForm.newFolder = ''
  ui.linkForm.err = ''
  showForm(anchorEl)
}
/* 展示表单：若已打开（编辑 ⇄ 新增切换）先隐藏再显示，重播打开动画 */
function showForm(anchorEl) {
  if (ui.linkForm.visible) {
    ui.linkForm.visible = false
    nextTick(() => { ui.linkForm.visible = true; positionForm(anchorEl) })
  } else {
    ui.linkForm.visible = true
    nextTick(() => positionForm(anchorEl))
  }
}
export function openEditForm(anchorEl, id) {
  const l = state.links.find(x => x.id === id)
  if (!l) return
  clearTimeout(formCloseTimer)   // 取消上一次关闭的收尾
  ui.linkForm.closing = false   // 打开时重置关闭动画状态
  ui.linkForm.mode = 'edit'
  ui.linkForm.id = id
  ui.linkForm.url = l.url
  ui.linkForm.name = l.title
  ui.linkForm.folderSel = l.folderId || ''
  ui.linkForm.newFolder = ''
  ui.linkForm.err = ''
  showForm(anchorEl)
}
function positionForm(anchorEl) {
  if (!anchorEl) return
  const r = anchorEl.getBoundingClientRect()
  const formEl = document.querySelector('.overlay-form')
  // 测量真实高度（未渲染时用估算兜底）
  const fh = formEl ? formEl.offsetHeight : 360
  const margin = 14
  // 优先放磁贴上方；上方放不下则放下方；都放不下就贴顶并允许滚动
  let top = r.top - fh - margin
  if (top < margin) {
    top = r.bottom + margin
    if (top + fh > window.innerHeight - margin) top = margin
  }
  ui.linkForm.top = top
  const fw = formEl ? formEl.offsetWidth : 340
  // 水平居中且不越出视口：极窄窗口下 clamp 到 [0, vw-fw]，避免负坐标出屏
  const maxLeft = Math.max(margin, window.innerWidth - fw - margin)
  ui.linkForm.left = Math.max(0, Math.min(Math.max(margin, r.left + r.width / 2 - fw / 2), maxLeft))
  /* 展开锚点：transform-origin 指向触发磁贴中心，打开动画从磁贴位置展开、关闭收回磁贴 */
  ui.linkForm.origin = `${Math.round(r.left + r.width / 2 - ui.linkForm.left)}px ${Math.round(r.top + r.height / 2 - top)}px`
}
/* 关闭新增/编辑表单：先播退出动画（closing），动画结束再真正隐藏 */
export function closeForm() {
  if (!ui.linkForm.visible || ui.linkForm.closing) return
  ui.linkForm.closing = true
  clearTimeout(formCloseTimer)
  formCloseTimer = setTimeout(() => { ui.linkForm.visible = false; ui.linkForm.closing = false }, 190)
}
/* 保存后异步读取网页标题：仅在标题仍为兜底值、网址未变时更新，
   避免覆盖用户随后的手动修改 */
function applyFetchedTitle(link, url, fallback) {
  fetchPageTitle(url).then(title => {
    if (!title) return
    /* 用 id 找当前响应式对象再更新：不能拿原始对象做 includes / 比较，
       Vue 数组里存的是响应式代理，引用不相等会导致误判"已删除"而丢弃标题 */
    const cur = state.links.find(x => x.id === link.id)
    if (!cur || cur.url !== url || cur.title !== fallback) return
    cur.title = title
    save()
  })
}
export function saveForm() {
  const url = normalizeUrl(ui.linkForm.url)
  const titleInput = ui.linkForm.name.trim()
  /* 标题、网址都空（仅添加模式）→ 新建空文件夹。
     优先用「＋新建文件夹」里输入的名称，否则默认「新文件夹」，重名自动加序号 */
  if (!url && !titleInput && ui.linkForm.mode === 'add') {
    const base = (ui.linkForm.folderSel === '__new' ? ui.linkForm.newFolder.trim() : '') || t('ui.folder.newName')
    const ft = uniqueTitle(base, state.folders)
    state.folders.push({ id: uid(), title: ft })
    ui.linkForm.visible = false
    save()
    toast(t('ui.links.created', { name: ft }))
    return
  }
  if (!url) { ui.linkForm.err = t('ui.form.errInvalidUrl'); return }
  /* 标题留空时先用域名兜底（中文域名保留原样），保存后再异步读取网页标题替换 */
  const title = titleInput || titleFromUrl(ui.linkForm.url) || new URL(url).hostname.replace(/^www\./, '')
  let folderId = null
  const fv = ui.linkForm.folderSel
  if (fv === '__new') {
    const name = ui.linkForm.newFolder.trim() || t('ui.folder.newName')
    const nf = { id: uid(), title: name }
    state.folders.push(nf)
    folderId = nf.id
  } else if (fv) folderId = fv
  else folderId = null
  if (ui.linkForm.mode === 'add') {
    const link = { id: uid(), title, url, folderId, inDock: false, iconMode: 'auto' }
    state.links.push(link)
    toast(t('ui.links.added', { title }))
    ensureFavicon(hostOf(url))   // 新链接图标即时预热，不必等下次开新标签页
    if (!titleInput) applyFetchedTitle(link, url, title)
  } else {
    const l = state.links.find(x => x.id === ui.linkForm.id)
    if (l) {
      const oldFid = l.folderId
      l.url = url; l.title = title; l.folderId = folderId
      if (oldFid && oldFid !== folderId) pruneEmptyFolders()
      toast(t('ui.links.saved'))
      ensureFavicon(hostOf(url))   // 编辑换网址后刷新图标缓存
      if (!titleInput) applyFetchedTitle(l, url, title)
    }
  }
  ui.linkForm.visible = false
  save()
}

/* ---------- 批量新增：多行解析 → 去重 → 一次写入 ---------- */
const looksLikeUrl = v => /^https?:\/\//i.test(v) || /^[\w-]+(\.[\w-]+)+/.test(v)
export function saveBatchForm() {
  const existing = new Set(state.links.map(l => normalizeUrl(l.url)))
  const batch = []
  let skipped = 0
  for (const raw of (ui.linkForm.batchText || '').split('\n')) {
    const line = raw.trim()
    if (!line) continue
    // 每行：名称,网址 或 网址,名称（兼容全角逗号）；无逗号则整行为网址
    const sep = line.search(/[,，]/)
    let name = '', url = line
    if (sep > -1) {
      const left = line.slice(0, sep).trim()
      const right = line.slice(sep + 1).trim()
      if (looksLikeUrl(left) && !looksLikeUrl(right)) { url = left; name = right }
      else { name = left; url = right }
    }
    const u = normalizeUrl(url)
    if (!u || existing.has(u)) { skipped++; continue }
    existing.add(u)
    const title = name.trim() || titleFromUrl(url)
    batch.push({ id: uid(), title, url: u, folderId: null, inDock: false, iconMode: 'auto' })
  }
  if (!batch.length) {
    ui.linkForm.err = skipped ? t('ui.form.errNoValid') : t('ui.form.errNeedUrl')
    return
  }
  // 文件夹（含新建）只创建一次
  let folderId = null
  const fv = ui.linkForm.folderSel
  if (fv === '__new') {
    const nf = { id: uid(), title: ui.linkForm.newFolder.trim() || t('ui.folder.newName') }
    state.folders.push(nf)
    folderId = nf.id
  } else if (fv) folderId = fv
  batch.forEach(l => { l.folderId = folderId })
  state.links.push(...batch)
  batch.forEach(l => ensureFavicon(hostOf(l.url)))   // 统一预热图标
  toast(skipped ? t('ui.links.addedBatchSkipped', { n: batch.length, skipped }) : t('ui.links.addedBatch', { n: batch.length }))
  ui.linkForm.visible = false
  save()
}

/* ---------- 链接操作 ---------- */
export function moveOutFolder(id) {
  const l = state.links.find(x => x.id === id)
  if (l) {
    const fid = l.folderId
    l.folderId = null
    if (fid) pruneEmptyFolders()
    save(); toast(t('ui.links.movedOut'))
  }
}
/* 打开链接：按设置决定新标签页 / 当前页。
   协议白名单：链接 url 可能来自导入/同步的不可信数据，拒绝非 http/https（H1） */
export function openLinkUrl(url) {
  if (!/^https?:\/\//i.test(url)) return
  /* 实时预览模式：禁止访问链接，仅提示 */
  if (ui.preview) { toast(t('ui.toast.previewOpenBlocked')); return }
  window.open(url, state.linkOpenIn === 'self' ? '_self' : '_blank')
}
/* 两个链接合并为文件夹：新建空文件夹（默认命名「新文件夹」避重名）并把两链接移入。
   由 LinkGrid 拖拽图标重叠触发，返回新文件夹对象（未 push 到 folders——
   调用方在图标消失动画结束（after-leave）时 push，使剩余图标一次补位到含文件夹的
   最终布局，避免「先补位、文件夹出现再让位」的两段移动）。任一路径缺失返回 null */
export function mergeLinksToFolder(idA, idB) {
  const a = state.links.find(x => x.id === idA)
  const b = state.links.find(x => x.id === idB)
  if (!a || !b) return null
  const title = uniqueTitle(t('ui.folder.newName'), state.folders)
  const f = { id: uid(), title }
  a.folderId = f.id
  b.folderId = f.id
  return f
}
