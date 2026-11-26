<script setup>
/* 滑块后的数值：外观仍是一段数字，点击即可直接输入。
   失焦 / 回车提交，自动 clamp 到范围并按步进取整；百分比类内部存 0~1。 */
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Number, required: true },
  min: { type: Number, required: true },
  max: { type: Number, required: true },
  step: { type: Number, default: 1 },
  unit: { type: String, default: '' },
  percent: Boolean,
  disabled: Boolean
})
const emit = defineEmits(['update:modelValue'])

const dMin = computed(() => props.percent ? Math.round(props.min * 100) : props.min)
const dMax = computed(() => props.percent ? Math.round(props.max * 100) : props.max)
const dStep = computed(() => props.percent ? 1 : props.step)
const display = computed(() => props.percent ? Math.round(props.modelValue * 100) : props.modelValue)

function commit(e) {
  const raw = e.target.value
  let n = Number(raw)
  if (raw === '' || !Number.isFinite(n)) { e.target.value = display.value; return }
  n = Math.min(dMax.value, Math.max(dMin.value, n))
  n = Math.round(n / dStep.value) * dStep.value
  const decimals = (String(dStep.value).split('.')[1] || '').length
  n = +n.toFixed(decimals)
  e.target.value = n
  emit('update:modelValue', props.percent ? n / 100 : n)
}
function onEnter(e) { if (e.key === 'Enter') e.target.blur() }
/* 聚焦时滚轮会改数字输入的值，直接失焦避免误改 */
function onWheel(e) { e.target.blur() }
</script>

<template>
  <label class="nf" :class="{ fixed: disabled }">
    <input class="nf-input" type="number" :value="display"
           :min="dMin" :max="dMax" :step="dStep" :disabled="disabled"
           @change="commit" @keydown="onEnter" @wheel="onWheel">
    <span v-if="unit" class="nf-unit">{{ unit }}</span>
  </label>
</template>

<style scoped>
.nf{display:inline-flex;align-items:baseline;gap:1px;color:var(--accent-text);font-variant-numeric:tabular-nums;font-size:.84rem;font-weight:600;}
.nf.fixed{opacity:.5;}
.nf-input{
  width:3.5em;padding:2px 3px;border:1px solid transparent;border-radius:7px;
  background:transparent;color:inherit;font:inherit;text-align:right;outline:none;
  appearance:textfield;-moz-appearance:textfield;
}
.nf-input::-webkit-inner-spin-button,.nf-input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
.nf-input:hover:not(:disabled){background:var(--glass-soft);border-color:var(--glass-border);}
.nf-input:focus{background:var(--glass-soft);border-color:var(--accent);}
.nf-input:disabled{cursor:not-allowed;}
.nf-unit{opacity:.8;}
</style>
