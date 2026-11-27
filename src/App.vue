<script setup>
import { computed, watch, ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { state, ui, setView, closeFolder, closeCtx, closeForm, openCtxAt, buildCtxItems, buildFolderCtxItems, dockVisible, isVideoWallpaper, initWallpaperRotate } from './store'
import ClockView from './components/ClockView.vue'
import SearchBar from './components/SearchBar.vue'
import LayoutEditor from './components/LayoutEditor.vue'
import LinkGrid from './components/LinkGrid.vue'
import SettingsGear from './components/SettingsGear.vue'
import SettingsModal from './components/SettingsModal.vue'
import WallpaperModal from './components/WallpaperModal.vue'
import DataModal from './components/DataModal.vue'
import SearchEngineModal from './components/SearchEngineModal.vue'
import AboutModal from './components/AboutModal.vue'
import LinkForm from './components/LinkForm.vue'
import ContextMenu from './components/ContextMenu.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import FolderPanel from './components/FolderPanel.vue'
import DockBar from './components/DockBar.vue'
import ToastView from './components/ToastView.vue'
import TourGuide from './components/TourGuide.vue'
import { t } from './i18n'

const homeClasses = computed(() => ({
  hidden: state.view !== 'home'
}))

const bgStyle = computed(() => {
  /* 视频壁纸时返回 {}：.bg 的极光渐变自然成为视频加载中的占位背景 */
  if (!state.wallpaper || isVideoWallpaper.value) return {}
  return { backgroundImage: `url(${state.wallpaper})` }
})

/* ---------- 视频壁纸播放控制 ---------- */
const bgVideo = ref(null)
const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')
const reduceMotion = ref(reduceMq.matches)
const onReduceChange = e => { reduceMotion.value = e.matches }

/* 播放状态：链接页暂停（blur 作用于静态帧，避免持续模糊运动视频的 GPU 开销）；
   prefers-reduced-motion / 关闭动效下不播放，只显示首帧静态图 */
function syncVideoPlayback() {
  const v = bgVideo.value
  if (!v) return
  if (state.view === 'links' || reduceMotion.value || state.motionOff) v.pause()
  else v.play().catch(() => {})
}
watch([isVideoWallpaper, () => state.view, reduceMotion, () => state.motionOff], syncVideoPlayback)
/* 新视频壁纸挂载后 video ref 才就绪，需 nextTick 后再同步一次播放状态 */
watch(isVideoWallpaper, async on => {
  if (on) { await nextTick(); syncVideoPlayback() }
})

/* 视图切换时重播入场动画：视图改为 visibility 常驻（毛玻璃层不重建），
   CSS animation 不会因隐藏/显示重启，需移类 → 强制 reflow → 加类来重触发。
   先 await nextTick：linksSection 的 :class="{ hidden: ... }" 在本轮渲染会用 el.className 覆盖手动加的类，
   不加 nextTick 的话 view-enter 刚加上就被覆盖，视图动画（含磁贴落位）永远不会生效 */
watch(() => state.view, async v => {
  const el = document.getElementById(v === 'links' ? 'linksSection' : 'homeSection')
  if (!el) return
  await nextTick()
  el.classList.remove('view-enter')
  void el.offsetWidth
  el.classList.add('view-enter')
})

const INTERACTIVE = '.tile, #gearZone, .dropdown, .modal-backdrop, .overlay-form, .context-menu, .confirm-backdrop, .folder-panel, .toast, .preview-back'

function onContextMenu(e) {
  /* 弹窗/确认框/链接表单打开时，右键交给它们自己的区域处理，不切视图 */
  if (ui.modal || ui.confirm.visible || ui.linkForm.visible) return
  /* 实时预览模式：仅保留主页空白右键切视图，其余（磁贴/拓展坞/文件夹右键菜单）一律禁用 */
  if (ui.preview) {
    if (state.view === 'home' && !e.target.closest('.search-bar') && !e.target.closest('.dock-item')) {
      e.preventDefault(); setView('links'); return
    }
    e.preventDefault()
    return
  }
  if (state.view === 'home') {
    if (ui.tourActive) {
      // 引导期间：仅当前步骤明确允许（「进入快捷链接页」步骤）时右键空白才切视图，
      // 否则屏蔽，避免误触导致引导步骤与视图错位
      if (!ui.tourRightClickEnter) { e.preventDefault(); return }
    }
    if (e.target.closest('.search-bar')) return
    e.preventDefault()
    setView('links')
    return
  }
  if (state.view === 'links') {
    const tile = e.target.closest('.tile')
    if (tile && !tile.classList.contains('add')) {
      e.preventDefault()
      if (tile.classList.contains('folder-tile')) {
        /* 文件夹磁贴：右键菜单（删除文件夹，二次确认） */
        openCtxAt(e, buildFolderCtxItems(tile.dataset.fid), null, false, tile.dataset.fid)
        return
      }
      const inFolder = !!e.target.closest('.fp-grid')
      const id = tile.dataset.id
      openCtxAt(e, buildCtxItems(id, inFolder), id, inFolder)
    }
  }
}

function onKeydown(e) {
  // 空格：主页无焦点输入时直接聚焦搜索框
  if (e.key === ' ' && state.view === 'home' && !ui.tourActive) {
    const t = e.target
    const tag = t && t.tagName
    if (tag && tag !== 'BODY' && tag !== 'HTML') return   // 焦点在控件上不劫持
    if (e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const inp = document.querySelector('#searchBar input')
    if (inp) inp.focus()
    return
  }
  if (e.key !== 'Escape') return
  if (ui.tourActive) return   // 新手指引期间锁定 Esc 切视图，避免打断引导
  /* 弹窗/确认框/链接表单自己处理 Esc，避免连带切页或关文件夹 */
  if (ui.modal || ui.confirm.visible || ui.linkForm.visible) return
  if (state.view === 'links') {
    if (ui.folderOpenId || ui.folderClosing) closeFolder()
    else setView('home')
  }
}

// 搜索页点击时间区域 → 进入链接页
function onClockClick(e) {
  if (state.view !== 'home') return
  e.stopPropagation() // 阻止冒泡到 document 空白点击逻辑
  setView('links')
}

// 返回设置：退出实时预览，切回主页并重新打开设置弹窗
function exitPreview() {
  ui.preview = false
  setView('home')
  ui.modal = 'settings'
}

// 空白点击判断：用 composedPath 判断是否点到交互区。
// 不能用 e.target.closest —— 若点击的元素在事件冒泡期间被 Vue 重渲染移除（如个性化按钮、搜索清除按钮），
// closest 会因元素已脱离文档而失效，把弹窗内点击误判为空白点击导致关窗回主页
function isInteractiveHit(e) {
  const path = e.composedPath ? e.composedPath() : [e.target]
  return path.some(n => n && n.nodeType === 1 && n.matches && n.matches(INTERACTIVE))
}

function onClick(e) {
  // 引导期间点空白关闭右键菜单 / 添加表单等弹层（不切视图、不回主页）；
  // 必须先于视图判断——home 视图的步骤（如第 3 步拓展坞右键菜单）同样要能点空白关闭
  if (ui.tourActive) {
    if (!isInteractiveHit(e)) { closeCtx(); closeForm() }
    return
  }
  if (state.view !== 'links') {
    /* 主页：拓展坞右键菜单 / 设置下拉打开时，点空白关闭——否则浮层卡住无法收起
       （links 页点空白走 setView('home') 会顺带关菜单，主页无此路径） */
    if (!isInteractiveHit(e)) {
      if (ui.ctxMenu.visible) closeCtx()
      if (ui.dropdownOpen) { ui.dropdownOpen = false; ui.dropdownClosing = false }
    }
    return
  }
  /* 链接页有浮层（设置下拉 / 新增编辑表单）时：点击空白先关闭浮层，不切视图。
     交互区内点击（右键菜单项触发编辑/新增、下拉项、磁贴等）用 composedPath 判断，不触发关闭 */
  if (ui.dropdownOpen || ui.linkForm.visible) {
    if (isInteractiveHit(e)) return
    if (ui.dropdownOpen) ui.dropdownClosing = true
    if (ui.linkForm.visible) closeForm()
    return
  }
  if (ui.folderOpenId || ui.folderClosing) {
    /* 空白关闭统一收口到这里（backdrop/cf 不再各自 @click.self 抢先触发）：
       表单打开时上方 linkForm 分支已先关表单并 return，此处不会误关文件夹——
       顺序即「先关添加弹窗，再点一次才关文件夹」。
       右键菜单同理：打开时点任意非菜单区域先只关菜单，再点一次才关文件夹，
       否则菜单会一直悬浮在关闭后的链接页上（links 分支没有关菜单的入口） */
    if (ui.ctxMenu.visible) { closeCtx(); return }
    if (e.target.classList.contains('folder-backdrop')) { closeFolder(); return }
    if (isInteractiveHit(e)) { closeCtx(); return }
    closeFolder()
    return
  }
  if (!isInteractiveHit(e)) setView('home')
}

onMounted(() => {
  document.addEventListener('contextmenu', onContextMenu)
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('click', onClick)
  reduceMq.addEventListener?.('change', onReduceChange)
  initWallpaperRotate()   // 文件夹壁纸轮换：每次打开随机 / 定时
})
onBeforeUnmount(() => {
  document.removeEventListener('contextmenu', onContextMenu)
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('click', onClick)
  reduceMq.removeEventListener?.('change', onReduceChange)
})
</script>

<template>
  <!-- 背景层（默认清新壁纸 / 图片 / 视频壁纸） -->
  <div class="bg" id="bg" :style="bgStyle">
    <video v-if="isVideoWallpaper" ref="bgVideo" class="bg-video"
      :autoplay="!reduceMotion && !state.motionOff && state.view === 'home'"
      muted loop playsinline preload="metadata" :src="state.wallpaper"
      @loadeddata="syncVideoPlayback" @canplay="syncVideoPlayback"></video>
    <div class="bg-dim"></div>
    <div class="bg-vignette"></div>
    <div class="bg-tint"></div>
  </div>

  <!-- 链接页整页液态玻璃层：采样壁纸、做模糊与边缘折射，覆盖在背景之上、内容之下 -->
  <div class="links-glass" id="linksGlass" aria-hidden="true"></div>

  <!-- 时钟：两页统一固定定位 -->
  <div id="clockWrap" :data-pos="state.clockPos" @click="onClockClick">
    <ClockView />
  </div>

  <main id="app">
    <!-- 主页：搜索框 -->
    <section id="homeSection" :class="homeClasses">
      <div class="search-wrap">
        <SearchBar />
      </div>
    </section>

    <!-- 快捷链接页 -->
    <section id="linksSection" :class="{ hidden: state.view !== 'links' }">
      <LinkGrid />
    </section>
  </main>

  <!-- 设置齿轮 + 下拉 -->
  <SettingsGear />
  <!-- 设置弹窗 -->
  <SettingsModal />
  <WallpaperModal />
  <DataModal />
  <SearchEngineModal />
  <AboutModal />
  <!-- 添加上拉框 -->
  <LinkForm />
  <!-- 右键菜单 -->
  <ContextMenu />
  <!-- 删除确认 -->
  <ConfirmDialog />
  <!-- 文件夹面板 -->
  <FolderPanel />
  <!-- 捷径拓展坞 -->
  <DockBar />
  <!-- toast -->
  <ToastView />
  <!-- 新手指引 -->
  <TourGuide />
  <!-- 页面布局全屏编辑器 -->
  <LayoutEditor />
  <!-- 实时预览：返回设置按钮 -->
  <button v-if="ui.preview" class="preview-back" @click="exitPreview">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
    {{ t('ui.previewBack') }}
  </button>
</template>
