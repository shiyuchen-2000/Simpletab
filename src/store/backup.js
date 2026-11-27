// ============================================================
// 数据管理：导出 / 导入配置 + 云端手动推拉
// 导出不含壁纸（壁纸走 IndexedDB，本设备独立）；导入为整体覆盖
// ============================================================
import { state, save, readSyncState, normalizeUrl, uid, DEFAULT_ENGINES } from './index'
import { PRESET_FIELDS } from './presets'
import { t } from '../i18n'

const APP_TAG = 'SimpleTab'

/* 校验导入数据，合法返回 ''，否则返回错误文案 */
function validate(data) {
  if (!data || typeof data !== 'object' || data.app !== APP_TAG) return t('data.err.invalidFile')
  const s = data.data && data.data.state
  if (!s || typeof s !== 'object' || !Array.isArray(s.links) || !Array.isArray(s.folders)) return t('data.err.incomplete')
  return ''
}

/* 导出当前配置为 JSON 文件下载（不含壁纸；view 为临时 UI 状态，不导出） */
export function exportConfig() {
  const snapshot = JSON.parse(JSON.stringify(state))
  delete snapshot.wallpaper
  delete snapshot.wallpaperType
  delete snapshot.view
  const payload = { app: APP_TAG, data: { state: snapshot } }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'simpletab-config.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/* 分项应用导入数据：opts.settings 覆盖设置字段，opts.links 替换链接与文件夹布局。
   设置字段按导入文件里实际存在的覆盖（旧版本文件缺字段时保留当前）；links 与 folders 必须成对替换
   （folderId 引用文件夹），因此合并为同一选项。壁纸 / view 永不参与导入。
   成功返回 null，否则返回错误文案 */
const SKIP_KEYS = ['links', 'folders', 'wallpaper', 'wallpaperType', 'view', '__proto__', 'constructor', 'prototype']

/* 链接条目清洗：必须为对象且含字符串 title/url，url 必须能通过 normalizeUrl 协议校验（http/https），
   否则整条丢弃——防止导入配置注入 javascript: 等危险协议（H1）或畸形条目导致渲染崩溃（H2） */
const sanitizeLink = l => {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null
  if (typeof l.title !== 'string' || typeof l.url !== 'string') return null
  const url = normalizeUrl(l.url)
  if (!url) return null
  return { ...l, title: l.title, url }
}
/* 文件夹条目清洗：必须为对象且含字符串 id，title 缺失补默认名 */
const sanitizeFolder = f => {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null
  if (typeof f.id !== 'string') return null
  return { ...f, title: typeof f.title === 'string' ? f.title : t('ui.folder.unnamed') }
}
/* 搜索引擎清洗：url 必须 http/https 且含 {q} 占位符，否则丢弃 */
const sanitizeEngine = e => {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null
  if (typeof e.name !== 'string' || typeof e.url !== 'string') return null
  if (!/^https?:\/\//i.test(e.url) || !e.url.includes('{q}')) return null
  return { key: typeof e.key === 'string' ? e.key : uid(), name: e.name, url: e.url }
}

/* 自定义预设：只保留白名单字段，防止导入文件借预设覆盖 links/engines 等任意 state */
function sanitizePresetEntry(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string') return null
  const settings = {}
  if (p.settings && typeof p.settings === 'object') {
    for (const k of PRESET_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(p.settings, k)) settings[k] = p.settings[k]
    }
  }
  return {
    id: p.id,
    name: typeof p.name === 'string' ? p.name.slice(0, 40) : '',
    desc: typeof p.desc === 'string' ? p.desc.slice(0, 80) : '',
    time: Number.isFinite(p.time) ? p.time : Date.now(),
    settings
  }
}

export function applyImport(data, opts = { settings: true, links: true }) {
  const err = validate(data)
  if (err) return err
  if (!opts.settings && !opts.links) return t('data.err.pickOne')
  const s = data.data.state
  if (opts.settings) {
    for (const k of Object.keys(s)) {
      if (SKIP_KEYS.includes(k)) continue
      /* 搜索引擎单独清洗：url 协议白名单 + {q} 校验，防止注入恶意搜索跳转（H1）；
         非数组也要走这里，否则原样赋值会让首页渲染抛错 */
      if (k === 'engines') {
        const cleaned = Array.isArray(s[k]) ? s[k].map(sanitizeEngine).filter(Boolean) : []
        state.engines = cleaned.length ? cleaned : DEFAULT_ENGINES
        continue
      }
      /* 拓展坞顺序只接受字符串 id 数组，避免畸形数据破坏渲染 */
      if (k === 'dockOrder') {
        state.dockOrder = Array.isArray(s[k]) ? s[k].filter(x => typeof x === 'string') : []
        continue
      }
      /* 常用设置收藏：只接受字符串数组，非数组会在设置弹窗里 .filter 抛错 */
      if (k === 'pinnedSettings') {
        state.pinnedSettings = Array.isArray(s[k]) ? s[k].filter(x => typeof x === 'string') : []
        continue
      }
      /* 自定义主题色：只接受合法 #RRGGBB */
      if (k === 'customAccentPresets') {
        state.customAccentPresets = Array.isArray(s[k])
          ? s[k].filter(x => typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x))
          : []
        continue
      }
      /* 自定义预设：逐项清洗并只保留白名单字段 */
      if (k === 'customPresets') {
        state.customPresets = Array.isArray(s[k]) ? s[k].map(sanitizePresetEntry).filter(Boolean) : []
        continue
      }
      state[k] = s[k]
    }
    /* 导入的当前引擎键必须存在于清洗后的 engines，否则回落第一个 */
    if (typeof s.engine === 'string' && !state.engines.some(e => e.key === s.engine)) {
      state.engine = state.engines[0]?.key || ''
    }
  }
  if (opts.links) {
    const folders = (Array.isArray(s.folders) ? s.folders.map(sanitizeFolder) : []).filter(Boolean)
    const folderIds = new Set(folders.map(f => f.id))
    state.folders = folders
    /* folderId 指向不存在的文件夹时置空，否则链接既不在根网格也不在文件夹里，等于“消失” */
    state.links = (Array.isArray(s.links) ? s.links.map(sanitizeLink) : []).filter(Boolean)
      .map(l => ({ ...l, folderId: l.folderId && folderIds.has(l.folderId) ? l.folderId : null }))
  }
  save()
  return null
}

/* 从云端备份读取配置，整理为与导出文件相同的结构；无备份返回 null。
   复用 readSyncState 完整读取（base 设置+文件夹 + 链接分块 startpage_links_*），
   否则 state 缺 links 数组，validate 会误判「配置内容不完整」 */
export async function loadFromSync() {
  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.sync) return null
  let data = null
  try { data = await readSyncState() } catch (e) { /* 读取失败按无备份处理 */ }
  if (!data) return null
  return { app: APP_TAG, data: { state: data } }
}
