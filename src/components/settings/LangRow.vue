<script setup>
/* 语言设置行：自定义下拉（与 seg / 玻璃浮层同一套材质，避免原生 select 的系统样式割裂）
   切换后 t() 立即重渲染；点击外部 / Esc 收起 */
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { state, ui, setLocaleWithReveal } from '../../store'
import { t } from '../../i18n'
import { localeOptions } from '../../settings/config'

const open = ref(false)
const current = computed(() => {
  const item = localeOptions.find(([v]) => v === state.locale)
  return item ? t(item[1]) : t('settings.options.locale.zh')
})
function toggle() { open.value = !open.value }
function pick(v) {
  setLocaleWithReveal(v)
  open.value = false
}
function onDocClick(e) {
  if (open.value && !e.target.closest('.lang-select')) open.value = false
}
function onDocKey(e) { if (e.key === 'Escape') open.value = false }
onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onDocKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onDocKey)
})
/* 设置弹窗关闭时复位下拉：组件常驻，否则下次打开设置仍是展开态 */
watch(() => ui.modal, v => { if (v !== 'settings') open.value = false })
</script>

<template>
  <div class="set-row">
    <div><div class="r-t">{{ t('settings.rows.lang.title') }}</div><div class="r-d">{{ t('settings.rows.lang.desc') }}</div></div>
    <div class="lang-select" :class="{ open }">
      <button type="button" class="lang-btn" :aria-expanded="open" @click.stop="toggle">
        <span>{{ current }}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <Transition name="lang-drop">
        <div v-if="open" class="lang-menu">
          <button v-for="[v, key] in localeOptions" :key="v" type="button" class="lang-item" :class="{ on: state.locale === v }" @click.stop="pick(v)">
            <span>{{ t(key) }}</span>
            <svg v-if="state.locale === v" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
          </button>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.lang-select{position:relative;flex:none;z-index:6;}
.lang-btn{
  display:flex;align-items:center;justify-content:space-between;gap:.55rem;min-width:136px;
  padding:.42rem .7rem;border-radius:12px;font-size:.85rem;font-family:inherit;color:var(--text);
  background:var(--glass-soft);border:1px solid var(--glass-border);cursor:pointer;
  transition:background .2s,border-color .2s;
}
.lang-btn:hover{background:rgba(var(--accent-rgb),.1);border-color:rgba(var(--accent-rgb),.4);}
.lang-select.open .lang-btn{border-color:rgba(var(--accent-rgb),.6);}
.lang-btn svg{flex:none;color:var(--text-faint);transition:transform .22s var(--ease);}
.lang-select.open .lang-btn svg{transform:rotate(180deg);}
/* 下拉浮层：与搜索框引擎下拉/设置下拉同一套玻璃材质 */
.lang-menu{
  position:absolute;right:0;top:calc(100% + 6px);min-width:100%;padding:4px;
  border-radius:12px;background:var(--glass-strong);border:1px solid var(--glass-border);
  box-shadow:0 12px 34px rgba(0,0,0,.3);
  backdrop-filter:blur(18px) saturate(160%);-webkit-backdrop-filter:blur(18px) saturate(160%);
}
.lang-item{
  display:flex;align-items:center;justify-content:space-between;gap:1rem;width:100%;
  padding:.45rem .6rem;border-radius:9px;font-size:.85rem;font-family:inherit;color:var(--text);
  text-align:left;cursor:pointer;transition:background .16s,color .16s;
}
.lang-item:hover{background:rgba(var(--accent-rgb),.12);color:var(--accent-text);}
.lang-item.on{color:var(--accent-text);font-weight:600;}
.lang-item svg{flex:none;}
.lang-drop-enter-active,.lang-drop-leave-active{transition:opacity .16s ease,transform .16s var(--ease);}
.lang-drop-enter-from,.lang-drop-leave-to{opacity:0;transform:translateY(-4px);}
</style>
