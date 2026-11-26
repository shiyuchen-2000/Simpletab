<script setup>
import { ref } from 'vue'
import { state, ui, save as persist, addEngine, updateEngine, deleteEngine } from '../store'
import { useGearModal } from '../store/useGearModal'
import { t } from '../i18n'

const adding = ref(false)   // 顶部"新增"表单是否展开
const editing = ref(null)   // 正在行内编辑的引擎 key
const form = ref({ name: '', url: '' })
const err = ref('')

/* 已知域名的搜索地址后缀：输入域名 → 自动拼成完整搜索 URL（含 {q}） */
const ENGINE_SUFFIX = {
  'baidu.com': '/s?wd={q}',
  'bing.com': '/search?q={q}',
  'google.com': '/search?q={q}',
  'sogou.com': '/web?query={q}',
  'duckduckgo.com': '/?q={q}',
  'zhihu.com': '/search?type=content&q={q}',
  'zh.wikipedia.org': '/w/index.php?search={q}'
}
/* 常用模板：完整拼好的搜索网址（不同引擎参数不同，模板最可靠），点选自动填入 */
const TEMPLATES = [
  { nameKey: 'engine.templates.baidu', url: 'https://www.baidu.com/s?wd={q}' },
  { nameKey: 'engine.templates.bing', url: 'https://www.bing.com/search?q={q}' },
  { nameKey: 'engine.templates.google', url: 'https://www.google.com/search?q={q}' },
  { nameKey: 'engine.templates.sogou', url: 'https://www.sogou.com/web?query={q}' },
  { nameKey: 'engine.templates.duckduckgo', url: 'https://duckduckgo.com/?q={q}' },
  { nameKey: 'engine.templates.yandex', url: 'https://yandex.com/search/?text={q}' },
  { nameKey: 'engine.templates.wikipedia', url: 'https://zh.wikipedia.org/w/index.php?search={q}' },
  { nameKey: 'engine.templates.zhihu', url: 'https://www.zhihu.com/search?type=content&q={q}' }
]
function applyTemplate(tpl) { startAdd(); form.value = { name: t(tpl.nameKey), url: tpl.url } }

/* 拼装：输入「www.baidu.com」→「https://www.baidu.com/s?wd={q}」；
   输入带路径/参数的前缀则补 https 并确保带 {q}；未知域名统一补 ?q={q} */
function assembleUrl(raw) {
  let u = String(raw || '').trim()
  if (!u) return ''
  u = u.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  const host = u.split('/')[0].replace(/^www\./, '').split(':')[0]
  if (u.includes('?') || u.includes('=')) {
    if (!u.includes('{q}')) u += (u.includes('?') ? '&' : '?') + 'q={q}'
    return 'https://' + u
  }
  return 'https://' + u + (ENGINE_SUFFIX[host] || '/?q={q}')
}

function startAdd() { adding.value = true; editing.value = null; form.value = { name: '', url: '' }; err.value = '' }
function startEdit(e) { adding.value = false; editing.value = e.key; form.value = { name: e.name, url: e.url }; err.value = '' }
function cancel() { adding.value = false; editing.value = null; form.value = { name: '', url: '' }; err.value = '' }
function save() {
  const name = form.value.name.trim()
  if (!name) { err.value = t('engine.err.nameRequired'); return }
  if (name.length > 10) { err.value = t('engine.err.nameTooLong'); return }
  const url = assembleUrl(form.value.url)
  if (!url || !url.includes('{q}')) { err.value = t('engine.err.urlInvalid'); return }
  if (editing.value) updateEngine(editing.value, name, url)
  else addEngine(name, url)
  cancel()
}
const confirmDel = ref(null)   // 待确认删除的引擎 key

/* 拖拽排序：直接调整 state.engines 顺序，搜索框引擎下拉同步更新；
   目标行按鼠标上下半高显示「插入到前 / 后」的定位线 */
const dragKey = ref(null)
const dragOverKey = ref(null)
const dragPos = ref(null)   // 'before' | 'after'
function onDragStart(e, key) { dragKey.value = key; e.dataTransfer.effectAllowed = 'move' }
function onDragOver(e, key) {
  e.preventDefault(); e.dataTransfer.dropEffect = 'move'
  if (dragKey.value === key) return
  const r = e.currentTarget.getBoundingClientRect()
  dragPos.value = e.clientY < r.top + r.height / 2 ? 'before' : 'after'
  dragOverKey.value = key
}
function onDragLeave(e, key) {
  if (dragOverKey.value === key) { dragOverKey.value = null; dragPos.value = null }
}
function onDrop(e, targetKey) {
  e.preventDefault()
  const key = dragKey.value
  dragKey.value = null; dragOverKey.value = null; dragPos.value = null
  if (!key || key === targetKey) return
  const list = state.engines
  const from = list.findIndex(x => x.key === key)
  let to = list.findIndex(x => x.key === targetKey)
  if (from === -1 || to === -1) return
  if (dragPos.value === 'after') to += 1
  const [item] = list.splice(from, 1)
  if (from < to) to -= 1
  list.splice(Math.max(0, Math.min(to, list.length)), 0, item)
  persist()
}
function onDragEnd() { dragKey.value = null; dragOverKey.value = null; dragPos.value = null }
function askDelete(e) {
  if (state.engines.length <= 1) { err.value = t('engine.err.lastOne'); return }
  confirmDel.value = e.key
}
function doDelete(e) {
  confirmDel.value = null
  deleteEngine(e.key)
}

/* ---------- 从设置按钮弹出 / 落回 ---------- */
const { modalRef, modalOrigin, closing, closeModal } = useGearModal('engine')
</script>

<template>
  <div class="modal-backdrop" :class="{ show: ui.modal === 'engine' && !closing, closing }" @click.self="closeModal">
    <div class="modal" ref="modalRef" :style="{ transformOrigin: modalOrigin }">
      <div class="m-head">
        <span class="m-title">{{ t('engine.title') }}</span>
        <button class="m-close" @click="closeModal"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <p class="dm-desc" v-html="t('engine.desc')"></p>

      <!-- 常用模板：完整拼好的网址，点选自动填入（不同引擎参数不同，模板最可靠） -->
      <div class="se-templates">
        <span class="se-t-label">{{ t('engine.templates') }}</span>
        <div class="se-t-list">
          <button v-for="tpl in TEMPLATES" :key="tpl.url" class="btn-mini" @click="applyTemplate(tpl)">{{ t(tpl.nameKey) }}</button>
        </div>
      </div>

      <!-- 新增入口 -->
      <button class="btn btn-primary se-add-btn" @click="startAdd">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        {{ t('engine.add') }}
      </button>

      <!-- 引擎列表：编辑时文本就地变输入框，不弹出表单；左侧手柄拖拽排序 -->
      <div class="se-list">
        <!-- 新增态：列表顶部就地编辑 -->
        <div v-if="adding" class="se-item editing">
          <input class="se-input" v-model="form.name" maxlength="10" :placeholder="t('engine.namePlaceholder')" @keydown.enter="save">
          <input class="se-input" v-model="form.url" :placeholder="t('engine.urlPlaceholder')" @keydown.enter="save">
          <div class="se-actions">
            <button class="btn-mini" @click="save">{{ t('engine.addAction') }}</button>
            <button class="btn-mini" @click="cancel">{{ t('engine.cancel') }}</button>
          </div>
        </div>

        <div v-for="e in state.engines" :key="e.key" class="se-item"
             :class="{ editing: editing === e.key, dragging: dragKey === e.key,
                       'drag-over': dragOverKey === e.key, before: dragOverKey === e.key && dragPos === 'before',
                       after: dragOverKey === e.key && dragPos === 'after' }"
             :draggable="editing !== e.key && confirmDel !== e.key"
             @dragstart="onDragStart($event, e.key)" @dragover="onDragOver($event, e.key)"
             @dragleave="onDragLeave($event, e.key)" @drop="onDrop($event, e.key)" @dragend="onDragEnd">
          <span v-if="editing !== e.key" class="se-grip" :title="t('engine.dragTitle')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5" r="1.7"/><circle cx="15" cy="5" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="19" r="1.7"/><circle cx="15" cy="19" r="1.7"/></svg>
          </span>
          <template v-if="editing === e.key">
            <input class="se-input" v-model="form.name" maxlength="10" @keydown.enter="save">
            <input class="se-input" v-model="form.url" @keydown.enter="save">
            <div class="se-actions">
              <button class="btn-mini" @click="save">{{ t('engine.saveAction') }}</button>
              <button class="btn-mini" @click="cancel">{{ t('engine.cancel') }}</button>
            </div>
          </template>
          <template v-else>
            <div class="se-info">
              <span class="se-name" :class="{ on: e.key === state.engine }">{{ e.name }}</span>
              <span class="se-url">{{ e.url }}</span>
            </div>
            <div class="se-actions">
              <template v-if="confirmDel === e.key">
                <span class="se-del-hint">{{ t('engine.confirmDelete') }}</span>
                <button class="btn-mini se-del" @click="doDelete(e)">{{ t('engine.delete') }}</button>
                <button class="btn-mini" @click="confirmDel = null">{{ t('engine.cancel') }}</button>
              </template>
              <template v-else>
                <button class="btn-mini" @click="startEdit(e)">{{ t('engine.edit') }}</button>
                <button class="btn-mini se-del" @click="askDelete(e)">{{ t('engine.delete') }}</button>
              </template>
            </div>
          </template>
        </div>
      </div>
      <p v-if="err" class="se-err">{{ err }}</p>
    </div>
  </div>
</template>
