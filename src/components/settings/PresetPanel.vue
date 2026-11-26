<script setup>
/* 自定义预设：右侧滑出面板（透明无边框，分条动画加载），保存/删除默认预设不可删 */
import { ref, computed, watch, onMounted } from 'vue'
import { state, ui, toast, saveCurrentAsPreset } from '../../store'
import { t } from '../../i18n'
import { themeOptions, styleOptions, posOptions, dateOptions, densityOptions, shapeOptions, tileTextOptions, searchAnimOptions } from '../../settings/config'

const emit = defineEmits(['close'])

const findOpt = (arr, key) => { const x = arr.find(a => a[0] === key); return x ? t(x[1]) : '' }
const presetPanelRows = computed(() => [
  { label: t('presets.panel.appearance'), value: findOpt(themeOptions, state.theme) },
  { label: t('presets.panel.style'), value: findOpt(styleOptions, state.style) },
  { label: t('presets.panel.accent'), value: state.accentColor || t('common.default') },
  { label: t('presets.panel.hour'), value: state.hour12 ? t('settings.options.hour12') : t('settings.options.hour24') },
  { label: t('presets.panel.clockPos'), value: findOpt(posOptions, state.clockPos) },
  { label: t('presets.panel.dateFmt'), value: state.dateFormat === 'lunar' ? t('settings.options.date.lunar') : findOpt(dateOptions, state.dateFormat) },
  { label: t('presets.panel.density'), value: findOpt(densityOptions, state.tileDensity) },
  { label: t('presets.panel.iconShape'), value: findOpt(shapeOptions, state.iconShape) },
  { label: t('presets.panel.tileText'), value: findOpt(tileTextOptions, state.tileText) },
  { label: t('presets.panel.searchAnim'), value: findOpt(searchAnimOptions, state.searchAnim) },
  { label: t('presets.panel.motion'), value: state.motionOff ? t('common.off') : t('common.on') },
  { label: t('presets.panel.dock'), value: state.dockEnabled ? t('common.show') : t('common.hide') }
])
const presetName = ref('')
const presetDesc = ref('')
const panelClosing = ref(false)
/* 打开时重置默认名称 / 描述（父级 v-if 控制：每次打开组件重新挂载，onMounted 即初始化） */
onMounted(() => {
  presetName.value = t('presets.customName', { n: state.customPresets.length + 1 })
  presetDesc.value = ''
  panelClosing.value = false
})
/* 关闭设置弹窗时，预设侧窗同步关闭 */
watch(() => ui.modal, v => { if (v !== 'settings') { emit('close'); panelClosing.value = false } })
function closePresetPanel() {
  panelClosing.value = true
  /* 关闭：分条逐条收起（第一条先消失，依次收起），面板最后淡出 */
  const panel = document.querySelector('.preset-panel')
  if (panel) {
    const items = panel.querySelectorAll('.pp-item')
    items.forEach((el, i) => { el.style.animationDelay = (i * 45) + 'ms' })
  }
  setTimeout(() => { panelClosing.value = false; emit('close') }, 760)
}
function savePreset() {
  saveCurrentAsPreset(presetName.value.trim() || t('presets.customName', { n: state.customPresets.length + 1 }), presetDesc.value.trim())
  emit('close')
  toast(t('presets.saved'))
}
</script>

<template>
  <div class="preset-panel" :class="{ closing: panelClosing }">
    <div class="pp-head">
      <span class="pp-title">{{ t('presets.panelTitle') }}</span>
      <button class="pp-close" :title="t('common.close')" @click="closePresetPanel">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
      </button>
    </div>
    <div class="pp-fields">
      <input v-model="presetName" class="pp-input" :placeholder="t('presets.namePlaceholder')" maxlength="20" spellcheck="false">
      <input v-model="presetDesc" class="pp-input" :placeholder="t('presets.descPlaceholder')" maxlength="40" spellcheck="false">
    </div>
    <div class="pp-list">
      <div v-for="(it, idx) in presetPanelRows" :key="it.label" class="pp-item" :style="{ animationDelay: (idx * 70) + 'ms' }">
        <span>{{ it.label }}</span><b>{{ it.value }}</b>
      </div>
    </div>
    <div class="pp-save">
      <button class="btn btn-primary" @click="savePreset">{{ t('presets.saveCurrent') }}</button>
    </div>
  </div>
</template>

<style scoped>
/* 右侧面板：透明无边框，内容分条动画加载 */
.preset-panel{position:absolute;left:calc(100% + 20px);top:0;bottom:0;width:250px;z-index:5;display:flex;flex-direction:column;pointer-events:auto;transition:transform .3s var(--ease);}
.pp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:.6rem;}
.pp-title{font-size:.78rem;letter-spacing:.14em;color:var(--text-faint);}
.pp-fields{display:flex;flex-direction:column;gap:8px;margin-bottom:.7rem;}
.pp-input{width:100%;padding:.5rem .7rem;border-radius:10px;font-size:.85rem;color:var(--text);background:var(--glass-soft);border:1px solid var(--glass-border);outline:none;transition:border-color .2s;box-sizing:border-box;}
.pp-input:focus{border-color:rgba(var(--accent-rgb),.55);}
.pp-input::placeholder{color:var(--text-faint);}
.pp-close{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:var(--text-dim);background:rgba(255,255,255,.06);border:none;cursor:pointer;transition:background .2s,color .2s,transform .2s;}
.pp-close:hover{background:rgba(231,76,86,.15);color:#ff8a94;transform:scale(1.06);}
/* 点击关闭：分条逐条收起（淡出 + 微缩），面板最后整体淡出 */
.preset-panel.closing{animation:ppOutPanel .2s var(--ease) .6s forwards;}
@keyframes ppOutPanel{to{opacity:0}}
.preset-panel.closing .pp-item{animation:ppOutItem .18s var(--ease) backwards;}
@keyframes ppOutItem{from{opacity:1;transform:none}to{opacity:0;transform:translateX(-14px)}}
.pp-item{display:flex;justify-content:space-between;align-items:center;padding:.42rem 0;font-size:.85rem;color:var(--text);opacity:0;animation:ppIn .35s var(--ease) forwards;}
.pp-item span{color:var(--text-dim);}
.pp-item b{font-weight:600;color:var(--accent-text);max-width:62%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
/* 分条从左到右逐条展示（从左侧滑入，不经过 modal 右缘，避免边缘光晕） */
@keyframes ppIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
.pp-save{padding-top:1rem;}
.pp-save .btn{width:100%;justify-content:center;}
/* 亮色模式：侧拉面板文字用白色（面板为透明底） */
[data-theme="light"] .preset-panel .pp-title{color:rgba(255,255,255,.78);}
[data-theme="light"] .preset-panel .pp-item{color:#fff;}
[data-theme="light"] .preset-panel .pp-item span{color:rgba(255,255,255,.88);}
[data-theme="light"] .preset-panel .pp-item b{color:#fff;}
[data-theme="light"] .preset-panel .pp-input{color:#fff;background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.22);}
[data-theme="light"] .preset-panel .pp-input::placeholder{color:rgba(255,255,255,.55);}
</style>
