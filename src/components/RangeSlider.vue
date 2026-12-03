<script setup>
// 统一滑块：磨砂厚胶囊轨道 + 玻璃圆珠，轨道与滑块同高（18px）
// 已填充比例通过 --range-p 写入，样式见 styles/global.css 的 input[type="range"]
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Number, required: true },
  min: { type: Number, required: true },
  max: { type: Number, required: true },
  step: { type: Number, default: 1 },
  disabled: Boolean
})
const emit = defineEmits(['update:modelValue'])

const fill = computed(() => {
  const span = props.max - props.min
  const v = Math.min(props.max, Math.max(props.min, Number(props.modelValue) || 0))
  return (span > 0 ? ((v - props.min) / span) * 100 : 0) + '%'
})
function onInput(e) {
  emit('update:modelValue', Number(e.target.value))
}
</script>

<template>
  <input type="range" :min="min" :max="max" :step="step" :value="modelValue" :disabled="disabled"
         :style="{ '--range-p': fill }" @input="onInput">
</template>
