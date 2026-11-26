<script setup>
/* 九宫格位置选择器：3×3 点阵，点选即生效；
   三个组件选同一位置时会自动垂直错开（容器 title 提示） */
import { t } from '../../i18n'
import { posOptions } from '../../settings/config'

defineProps({ modelValue: { type: String, default: 'mid' } })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="pos-grid" :title="t('settings.rows.pos.autoOffset')">
    <button v-for="[v, key] in posOptions" :key="v" type="button" class="pg-cell"
            :class="{ on: modelValue === v }"
            :aria-label="t(key)" :aria-pressed="modelValue === v" :title="t(key)"
            @click="$emit('update:modelValue', v)">
      <span class="pg-dot"></span>
    </button>
  </div>
</template>

<style scoped>
.pos-grid{
  display:grid;grid-template-columns:repeat(3,22px);grid-template-rows:repeat(3,22px);gap:5px;
  padding:6px;border-radius:13px;flex:none;
  background:var(--glass-soft);border:1px solid var(--glass-border);
}
.pg-cell{
  width:22px;height:22px;border-radius:7px;display:grid;place-items:center;
  background:rgba(127,127,127,.1);border:1px solid transparent;cursor:pointer;
  transition:background .16s,border-color .16s;
}
.pg-cell:hover{background:rgba(var(--accent-rgb),.22);border-color:rgba(var(--accent-rgb),.35);}
.pg-cell.on{background:var(--accent);box-shadow:0 0 0 2px rgba(var(--accent-rgb),.22);}
.pg-dot{width:4px;height:4px;border-radius:50%;background:var(--text-faint);opacity:.7;}
.pg-cell.on .pg-dot{background:var(--accent-on);opacity:1;}
</style>
