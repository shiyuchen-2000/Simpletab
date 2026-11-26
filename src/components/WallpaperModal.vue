<script setup>
import { computed, ref } from 'vue'
import { state, ui, save, toast, resolvedTheme, isVideoWallpaper, importWallpaperFolder, clearWallpaperFolder, rotateWallpaperNow, setWallpaperRotateMode, setWallpaperRotateInterval, saveWallpaperThumb, saveVideoThumb, clearWallpaperThumb } from '../store'
import { saveWallpaperBlob, clearWallpaperBlob } from '../store/wallpaperDB'
import { useGearModal } from '../store/useGearModal'
import { t } from '../i18n'

const fileInput = ref(null)
const folderInput = ref(null)

const previewStyle = computed(() => {
  /* 图片壁纸：预览背景；视频壁纸/默认壁纸：占位（视频由下方 video 元素实时渲染） */
  if (state.wallpaper && !isVideoWallpaper.value) return { backgroundImage: `url(${state.wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  /* 默认壁纸：跟随主题展示亮/暗两张图片，与初始页背景一致 */
  const img = resolvedTheme.value === 'dark' ? "url('/wallpaper/dark.jpg')" : "url('/wallpaper/light.jpg')"
  return { backgroundImage: img, backgroundSize: 'cover', backgroundPosition: 'center' }
})

function pick() { fileInput.value?.click() }

/* 壁纸：≤3840 的原图直接原样存 Blob（零重编码、零画质损失）；超大图才降采样（JPEG 0.9，透明图保留 PNG）。
   IndexedDB 配额充足，原图直存不再像 base64 时代那样拖累内存与每次保存 */
const MAX_DIM = 3840

/* 替换当前壁纸：URL + 类型成对更新。objectURL 换新前 revoke 旧的避免内存泄漏；
   video 元素正在解码时立即 revoke 会报 Failed to load resource，故延迟 1s 释放 */
function swap(url, type) {
  const old = state.wallpaper
  if (old && old.startsWith('blob:')) {
    if (state.wallpaperType === 'video') setTimeout(() => URL.revokeObjectURL(old), 1000)
    else URL.revokeObjectURL(old)
  }
  state.wallpaper = url
  state.wallpaperType = type
  state.wallpaperFolderIndex = -1   // 手动选壁纸即脱离文件夹轮换标记
}

/* 视频壁纸体积上限 */
const MAX_VIDEO_BYTES = 500 * 1024 * 1024   // 500MB（配合 unlimitedStorage）

/* 视频有效性探测：能解析出元数据（时长/尺寸）才算有效，.txt 改名 .mp4 之类在此被拦下。
   探测用临时 objectURL 用后即 revoke，无泄漏 */
function probeVideo(file) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video')
    const url = URL.createObjectURL(file)
    const done = ok => { URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); ok ? resolve() : reject() }
    const timer = setTimeout(() => done(false), 8000)
    v.preload = 'metadata'
    v.onloadedmetadata = () => { clearTimeout(timer); done(true) }
    v.onerror = () => { clearTimeout(timer); done(false) }
    v.src = url
  })
}

/* 像素是否含透明（alpha<250 视为透明） */
function hasAlpha(ctx, w, h) {
  try {
    const d = ctx.getImageData(0, 0, w, h).data
    for (let i = 3; i < d.length; i += 4) { if (d[i] < 250) return true }
  } catch (e) { /* 读取像素失败按无透明处理 */ }
  return false
}

async function onFile(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return

  /* 视频分支：直接存原始 File（不重编码，与图片原图直存哲学一致），500MB 上限 + 元数据探测。
     保存失败绝不先 swap——否则内存态壁纸刷新即丢，且类型与落盘不一致 */
  if (f.type.startsWith('video/')) {
    if (f.size > MAX_VIDEO_BYTES) { toast(t('wallpaper.toast.videoTooLarge'), 'err'); return }
    try { await probeVideo(f) } catch (err) { toast(t('wallpaper.toast.videoUnreadable'), 'err'); return }
    try { await saveWallpaperBlob(f) } catch (err) { toast(t('wallpaper.toast.saveFailed'), 'err'); return }
    swap(URL.createObjectURL(f), 'video')
    saveVideoThumb(f)   // 首帧缩略图：下次刷新先用小图顶上，避免闪默认壁纸
    save()
    toast(t('wallpaper.toast.videoApplied') + (f.size > 100 * 1024 * 1024 ? t('wallpaper.toast.videoSize', { size: (f.size / 1024 / 1024).toFixed(0) }) : ''))
    return
  }

  if (!/^image\//.test(f.type)) { toast(t('wallpaper.toast.needFile'), 'err'); return }
  try {
    const bmp = await createImageBitmap(f)
    let blob
    if (Math.max(bmp.width, bmp.height) <= MAX_DIM) {
      /* 原图直存：File 本就是 Blob，不经 canvas 重编码，保持原画质 */
      blob = f
    } else {
      const scale = MAX_DIM / Math.max(bmp.width, bmp.height)
      const w = Math.round(bmp.width * scale)
      const h = Math.round(bmp.height * scale)
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      const ctx = c.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bmp, 0, 0, w, h)
      blob = await new Promise(res => c.toBlob(res, hasAlpha(ctx, w, h) ? 'image/png' : 'image/jpeg', 0.9))
    }
    bmp.close && bmp.close()
    if (!blob) { toast(t('wallpaper.toast.imageFailed'), 'err'); return }
    try { await saveWallpaperBlob(blob) } catch (err) { toast(t('wallpaper.toast.saveFailed'), 'err'); return }
    swap(URL.createObjectURL(blob), 'image')
    saveWallpaperThumb(blob)   // 首帧缩略图：下次刷新先用小图顶上，避免闪默认壁纸
    save()
    toast(t('wallpaper.toast.imageApplied'))
  } catch (err) {
    toast(t('wallpaper.toast.imageUnreadable'), 'err')
  }
}

async function remove() {
  await clearWallpaperBlob().catch(() => {})
  swap(null, null)
  clearWallpaperThumb()   // 同时移除首帧缓存与 <html> 上的内联背景变量
  save()
  toast(t('wallpaper.toast.restored'))
}

/* ---------- 文件夹轮换壁纸 ---------- */
function pickFolder() { folderInput.value?.click() }
async function onFolder(e) {
  const files = Array.from(e.target.files || []).filter(f => /^image\//.test(f.type))
  e.target.value = ''
  if (!files.length) { toast(t('wallpaper.toast.noImages'), 'err'); return }
  await importWallpaperFolder(files)
}
function clearFolder() { clearWallpaperFolder(); toast(t('wallpaper.toast.folderCleared')) }

/* ---------- 从设置按钮弹出 / 落回 ---------- */
const { modalRef, modalOrigin, closing, closeModal } = useGearModal('wallpaper')
</script>

<template>
  <div class="modal-backdrop" :class="{ show: ui.modal === 'wallpaper' && !closing, closing }" @click.self="closeModal">
    <div class="modal" ref="modalRef" :style="{ transformOrigin: modalOrigin }">
      <div class="m-head">
        <span class="m-title">{{ t('wallpaper.title') }}</span>
        <button class="m-close" @click="closeModal"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div class="wp-preview" :style="previewStyle">
        <video v-if="isVideoWallpaper" class="wp-preview-video" :src="state.wallpaper" muted autoplay loop playsinline></video>
        <span class="wp-tag">{{ isVideoWallpaper ? t('wallpaper.currentVideo') : t('wallpaper.current') }}</span>
      </div>
      <p class="wp-desc">{{ t('wallpaper.desc') }}</p>
      <div class="wp-actions">
        <button class="btn btn-primary" @click="pick">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
          {{ t('wallpaper.pick') }}
        </button>
        <button class="btn btn-ghost" @click="remove">{{ t('wallpaper.remove') }}</button>
      </div>

      <!-- 文件夹轮换壁纸 -->
      <div class="wp-rotate">
        <div class="set-row">
          <div><div class="r-t">{{ t('wallpaper.rotate.title') }}</div><div class="r-d">{{ t('wallpaper.rotate.desc') }}</div></div>
          <div class="seg">
            <button :class="{ on: !state.wallpaperFolderMode }" @click="setWallpaperRotateMode('off')">{{ t('wallpaper.rotate.off') }}</button>
            <button :class="{ on: state.wallpaperFolderMode === 'open' }" @click="setWallpaperRotateMode('open')">{{ t('wallpaper.rotate.open') }}</button>
            <button :class="{ on: state.wallpaperFolderMode === 'timer' }" @click="setWallpaperRotateMode('timer')">{{ t('wallpaper.rotate.timer') }}</button>
          </div>
        </div>
        <div v-if="state.wallpaperFolderMode === 'timer'" class="set-row">
          <div><div class="r-t">{{ t('wallpaper.interval.title') }}</div><div class="r-d">{{ t('wallpaper.interval.desc') }}</div></div>
          <div class="seg">
            <button v-for="m in [5, 15, 30, 60]" :key="m" :class="{ on: state.wallpaperFolderInterval === m }" @click="setWallpaperRotateInterval(m)">{{ t('wallpaper.interval.minutes', { m }) }}</button>
          </div>
        </div>
        <div class="wp-folder">
          <button class="btn btn-ghost" @click="pickFolder">{{ t('wallpaper.pickFolder') }}</button>
          <span class="wp-fcount">{{ t('wallpaper.imported', { n: state.wallpaperFolderCount }) }}</span>
          <button v-if="state.wallpaperFolderCount" class="btn-mini" @click="rotateWallpaperNow">{{ t('wallpaper.next') }}</button>
          <button v-if="state.wallpaperFolderCount" class="btn-mini danger" @click="clearFolder">{{ t('wallpaper.clear') }}</button>
        </div>
        <input type="file" ref="folderInput" webkitdirectory multiple hidden @change="onFolder">
      </div>

      <input type="file" ref="fileInput" accept="image/*,video/*" hidden @change="onFile">
    </div>
  </div>
</template>

<style scoped>
/* 文件夹轮换壁纸设置区 */
.wp-rotate{margin-top:1.1rem;padding-top:1rem;border-top:1px solid var(--glass-border);display:flex;flex-direction:column;gap:.7rem;}
.set-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;}
.r-t{font-size:.88rem;font-weight:600;}
.r-d{font-size:.72rem;color:var(--text-faint);}
.seg{display:flex;gap:.3rem;flex-wrap:wrap;justify-content:flex-end;}
.seg button{padding:.3rem .6rem;border-radius:8px;font-size:.78rem;border:1px solid var(--glass-border);background:var(--glass-soft);color:var(--text);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.seg button.on{background:var(--accent);color:var(--accent-on);border-color:var(--accent);}
.wp-folder{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;}
.wp-fcount{font-size:.78rem;color:var(--text-faint);}
.btn-mini.danger{color:#ff8a94;}
.btn-mini.danger:hover{background:rgba(231,76,86,.15);}
</style>
