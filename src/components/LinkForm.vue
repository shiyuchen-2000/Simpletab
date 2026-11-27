<script setup>
import { computed } from 'vue'
import { ui, saveForm, saveBatchForm, closeForm } from '../store'
import { t } from '../i18n'

const titleText = computed(() => ui.linkForm.batch ? t('ui.form.batchTitle') : (ui.linkForm.mode === 'add' ? t('ui.form.addTitle') : t('ui.form.editTitle')))
const okText = computed(() => ui.linkForm.batch ? t('ui.form.batchOk') : (ui.linkForm.mode === 'add' ? t('ui.form.addOk') : t('ui.form.saveOk')))
const formStyle = computed(() => ({ top: ui.linkForm.top + 'px', left: ui.linkForm.left + 'px', transformOrigin: ui.linkForm.origin }))

function onKeydown(e) {
  /* 阻止 Esc 冒泡到 App：否则关闭表单的同时会切页/关文件夹 */
  if (e.key === 'Escape') { e.stopPropagation(); closeForm(); return }
  if (e.key !== 'Enter') return
  /* 批量模式 Enter 用于换行，Ctrl/⌘+Enter 提交 */
  if (ui.linkForm.batch) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); saveBatchForm() }
    return
  }
  const tag = e.target && e.target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') { e.preventDefault(); saveForm() }
}
</script>

<template>
  <div class="overlay-form" :class="{ closing: ui.linkForm.closing }" v-show="ui.linkForm.visible" :style="formStyle" @keydown="onKeydown">
    <div class="f-title">{{ titleText }}</div>
    <div class="seg f-mode" v-if="ui.linkForm.mode === 'add'">
      <button :class="{ on: !ui.linkForm.batch }" @click="ui.linkForm.batch = false">{{ t('ui.form.single') }}</button>
      <button :class="{ on: ui.linkForm.batch }" @click="ui.linkForm.batch = true">{{ t('ui.form.batch') }}</button>
    </div>
    <template v-if="ui.linkForm.batch">
      <div class="f-field">
        <label>{{ t('ui.form.urlList') }}</label>
        <textarea class="f-batch" v-model="ui.linkForm.batchText" rows="6" spellcheck="false" :placeholder="t('ui.form.batchPlaceholder')"></textarea>
      </div>
    </template>
    <template v-else>
      <div class="f-field">
        <label>{{ t('ui.form.url') }}</label>
        <input type="text" v-model="ui.linkForm.url" :placeholder="t('ui.form.urlPlaceholder')">
      </div>
      <div class="f-field">
        <label>{{ t('ui.form.title') }}</label>
        <input type="text" v-model="ui.linkForm.name" :placeholder="t('ui.form.titlePlaceholder')">
      </div>
    </template>
    <div class="f-err">{{ ui.linkForm.err }}</div>
    <div class="f-actions">
      <button class="btn btn-ghost" @click="closeForm">{{ t('ui.form.cancel') }}</button>
      <button class="btn btn-primary" @click="ui.linkForm.batch ? saveBatchForm() : saveForm()">{{ okText }}</button>
    </div>
  </div>
</template>
