<script setup>
import { ref, computed, watch } from 'vue'
import { ui, toast, hasSyncStorage, syncUsage, refreshSyncUsage, pushToCloud } from '../store'
import { exportConfig, applyImport, loadFromSync } from '../store/backup'
import { useGearModal } from '../store/useGearModal'
import { t } from '../i18n'

const fileInput = ref(null)
const pending = ref(null)   // 待确认应用的数据（文件导入 / 云端恢复共用）
const importErr = ref('')
const opts = ref({ settings: true, links: true })   // 导入范围勾选（设置 / 链接与文件夹）

function onExport() {
  exportConfig()
  toast(t('data.toast.exported'))
}

function pickFile() { fileInput.value?.click() }

function onFile(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  if (!/\.json$/i.test(f.name) && f.type !== 'application/json') { importErr.value = t('data.err.notJson'); return }
  const fr = new FileReader()
  fr.onload = () => {
    try {
      pending.value = JSON.parse(fr.result)
      opts.value = { settings: true, links: true }
      importErr.value = ''
    } catch (err) { pending.value = null; importErr.value = t('data.err.parse') }
  }
  fr.readAsText(f)
}

async function onRestoreCloud() {
  try {
    const data = await loadFromSync()
    if (!data) { importErr.value = t('data.err.noCloud'); return }
    pending.value = data
    opts.value = { settings: true, links: true }
    importErr.value = ''
  } catch (err) { importErr.value = t('data.err.readCloud') }
}

async function onPush() {
  const ok = await pushToCloud()
  await refreshSyncUsage()
  toast(ok ? t('data.toast.pushOk', { kb: (syncUsage.value / 1024).toFixed(1) }) : t('data.toast.pushFail'), ok ? '' : 'err')
}

function confirmApply() {
  const err = applyImport(pending.value, { settings: opts.value.settings, links: opts.value.links })
  if (err) { importErr.value = err; pending.value = null; return }
  const linkCount = pending.value?.data?.state?.links?.length ?? 0
  const both = opts.value.settings && opts.value.links
  const key = both ? 'data.toast.importedBoth' : opts.value.settings ? 'data.toast.importedSettings' : 'data.toast.importedLinks'
  pending.value = null
  closeModal()
  toast(t(key, { n: linkCount }))
}
function cancelApply() { pending.value = null }

/* ---------- 从设置按钮弹出 / 落回 ---------- */
const { modalRef, modalOrigin, closing, closeModal } = useGearModal('data')

/* 同步状态 / 用量进度：打开数据管理时刷新；100KB 配额按字节换算百分比（bytes / 1024 = %） */
watch(() => ui.modal, v => { if (v === 'data') refreshSyncUsage() })
const syncKb = computed(() => (syncUsage.value / 1024).toFixed(1))
const syncPct = computed(() => Math.min(100, syncUsage.value / 1024))
const syncWarn = computed(() => syncPct.value >= 90)
</script>

<template>
  <div class="modal-backdrop" :class="{ show: ui.modal === 'data' && !closing, closing }" @click.self="closeModal">
    <div class="modal" ref="modalRef" :style="{ transformOrigin: modalOrigin }">
      <div class="m-head">
        <span class="m-title">{{ t('data.title') }}</span>
        <button class="m-close" @click="closeModal"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>

      <div class="dm-sec">
        <div class="dm-sec-title">{{ t('data.exportImport') }}</div>
        <p class="dm-desc" v-html="t('data.exportDesc')"></p>
        <div class="dm-actions">
          <button class="btn btn-primary" @click="onExport">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>
            {{ t('data.export') }}
          </button>
          <button class="btn btn-ghost" @click="pickFile">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5-5 5 5"/><path d="M12 5v12"/></svg>
            {{ t('data.import') }}
          </button>
        </div>
        <input type="file" ref="fileInput" accept=".json,application/json" hidden @change="onFile">
      </div>

      <div class="dm-sec">
        <div class="dm-sec-title">{{ t('data.cloud') }}</div>
        <p class="dm-desc">{{ t('data.cloudDesc') }}</p>
        <div class="sync-status-row">
          <span>{{ t('data.syncStatus') }}</span>
          <span :class="{ 'sync-ok': hasSyncStorage }">{{ hasSyncStorage ? t('data.syncOk') : t('data.syncOff') }}</span>
        </div>
        <div class="sync-meter">
          <div class="sync-meter-bar" :class="{ warn: syncWarn }" :style="{ width: (hasSyncStorage ? syncPct : 0) + '%' }"></div>
        </div>
        <div class="sync-meter-label">{{ hasSyncStorage ? t('data.usage', { kb: syncKb, pct: Math.round(syncPct) }) : t('data.localOnly') }}</div>
        <div class="dm-actions">
          <button class="btn btn-ghost" @click="onPush">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
            {{ t('data.push') }}
          </button>
          <button class="btn btn-ghost" @click="onRestoreCloud">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M8 12h8"/><path d="m12 8 4 4-4 4"/></svg>
            {{ t('data.restore') }}
          </button>
        </div>
      </div>

      <p v-if="importErr" class="dm-err">{{ importErr }}</p>

      <div v-if="pending" class="dm-confirm">
        <div class="dm-confirm-title">{{ t('data.confirmTitle') }}</div>
        <div class="dm-confirm-desc">{{ t('data.confirmDesc') }}</div>
        <div class="dm-options">
          <label class="dm-opt"><input type="checkbox" v-model="opts.settings"> {{ t('data.optSettings') }}</label>
          <label class="dm-opt"><input type="checkbox" v-model="opts.links"> {{ t('data.optLinks') }}</label>
        </div>
        <div class="dm-confirm-actions">
          <button class="btn btn-ghost" @click="cancelApply">{{ t('data.cancel') }}</button>
          <button class="btn btn-danger" @click="confirmApply">{{ t('data.confirm') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
