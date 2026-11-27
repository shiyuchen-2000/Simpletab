<script setup>
/* 主题色行：内置色块 + 用户自定义色块（可添加、可拖动到范围外删除）
   自定义色块存 state.customAccentPresets，随设置持久化 */
import { computed, ref, onBeforeUnmount } from 'vue'
import { state, save, toast } from '../../store'
import { t } from '../../i18n'
import { ACCENT_PRESETS } from '../../settings/config'

const accentColorVal = computed(() => state.accentColor || '#FF8A3D')
/* 只接受合法 #RRGGBB 字符串，防止导入畸形数据导致渲染崩溃 */
const custom = computed(() => (Array.isArray(state.customAccentPresets) ? state.customAccentPresets : [])
  .filter(c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)))

function setAccentColor(c) {
  /* 选中默认青色 → 置 null，回落到 CSS 内置默认（保持出厂观感一致） */
  state.accentColor = String(c).toLowerCase() === '#39c5bb' ? null : c
  save()
}
function resetAccentColor() { state.accentColor = null; save(); toast(t('settings.toast.accentDefault')) }

/* 添加当前颜色到预设：内置色与已有自定义色不重复 */
function addCurrent() {
  const c = accentColorVal.value.toLowerCase()
  if (ACCENT_PRESETS.some(x => x.toLowerCase() === c) || custom.value.some(x => x.toLowerCase() === c)) {
    toast(t('settings.toast.accentExists'))
    return
  }
  if (!Array.isArray(state.customAccentPresets)) state.customAccentPresets = []
  state.customAccentPresets.push(c)
  save()
  toast(t('settings.toast.accentAdded'))
}

/* ---------- 自定义色块：拖动到色块区域外删除 ---------- */
const dragging = ref(null)
let dropped = false
let cancelled = false

function onKey(e) {
  if (e.key === 'Escape' && dragging.value) { cancelled = true; e.stopPropagation() }
}
function onDragStart(e, c) {
  dragging.value = c
  dropped = false
  cancelled = false
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', c)
  document.addEventListener('keydown', onKey, true)
}
function onDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' }
function onDrop(e) { e.preventDefault(); dropped = true }
function onDragEnd() {
  document.removeEventListener('keydown', onKey, true)
  /* 没落在色块区域内且未被 Esc 取消 → 删除 */
  if (dragging.value && !dropped && !cancelled) removeCustom(dragging.value)
  dragging.value = null
  dropped = false
  cancelled = false
}
/* 拖动中被卸载（切换搜索过滤/关闭设置）时移除 capture 监听，避免永久残留 */
onBeforeUnmount(() => document.removeEventListener('keydown', onKey, true))
function removeCustom(c) {
  state.customAccentPresets = custom.value.filter(x => x.toLowerCase() !== c.toLowerCase())
  save()
  toast(t('settings.toast.accentRemoved'))
}
</script>

<template>
  <div class="set-row" style="align-items:flex-start;">
    <div>
      <div class="r-t">{{ t('settings.rows.accentColor.title') }}</div>
      <div class="r-d">{{ t('settings.rows.accentColor.desc') }}</div>
      <div class="accent-hint">{{ t('settings.rows.accentColor.dragHint') }}</div>
    </div>
    <div class="accent-box">
      <div class="accent-swatches" @dragover="onDragOver" @drop="onDrop">
        <button v-for="c in ACCENT_PRESETS" :key="c" class="accent-swatch"
                :class="{ on: accentColorVal.toLowerCase() === c.toLowerCase() }"
                :style="{ background: c }" :title="c" @click="setAccentColor(c)"></button>
        <button v-for="c in custom" :key="c" class="accent-swatch custom"
                :class="{ on: accentColorVal.toLowerCase() === c.toLowerCase(), 'is-dragging': dragging === c }"
                draggable="true" :style="{ background: c }" :title="c"
                @click="setAccentColor(c)" @dragstart="onDragStart($event, c)" @dragend="onDragEnd"></button>
        <button class="accent-swatch accent-add" :title="t('settings.rows.accentColor.add')" @click="addCurrent">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>
      </div>
      <div class="color-row">
        <input type="color" :value="accentColorVal" @input="e => setAccentColor(e.target.value)">
        <button class="btn-mini" @click="resetAccentColor">{{ t('common.default') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.accent-box{display:flex;flex-direction:column;align-items:flex-end;gap:.55rem;}
.accent-swatches{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:248px;}
.accent-swatch{
  width:22px;height:22px;border-radius:7px;flex:none;cursor:pointer;
  transition:transform .2s var(--ease),box-shadow .2s,opacity .2s;
}
.accent-swatch:hover{transform:scale(1.15);box-shadow:0 3px 8px rgba(0,0,0,.25);}
.accent-swatch.on{outline:2px solid var(--text);outline-offset:2px;}
/* 自定义色块：可拖动删除，拖动中半透明 */
.accent-swatch.custom{cursor:grab;}
.accent-swatch.custom:active{cursor:grabbing;}
.accent-swatch.is-dragging{opacity:.35;transform:scale(.92);}
.accent-add{
  display:grid;place-items:center;
  background:var(--glass-soft);border:1px solid var(--glass-border);color:var(--text-faint);
}
.accent-add:hover{border-color:rgba(var(--accent-rgb),.6);color:var(--accent-text);background:rgba(var(--accent-rgb),.1);}
.accent-hint{font-size:.68rem;color:var(--text-faint);margin-top:3px;}
</style>
