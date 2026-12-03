<script setup>
/* 位置设置并排成列：每列标题在上、九宫格在下。
   由 SettingsModal 在「页面布局」分组（三行）与「常用设置」收藏区（两项及以上）共用；
   搜索过滤或收藏不足两项时回退到单行渲染 */
import { computed } from 'vue'
import { state, save } from '../../store'
import { t } from '../../i18n'
import { UNPINNABLE_ROWS } from '../../settings/config'
import PosGrid from './PosGrid.vue'

const props = defineProps({ rows: { type: Array, required: true } })

/* 行 id → state 字段 / 布局键 */
const FIELD = { pos: 'clockPos', searchPos: 'searchPos', dockPos: 'dockPos' }
const KIND = { pos: 'clock', searchPos: 'search', dockPos: 'dock' }

const cols = computed(() => props.rows.length)

function isPinned(id) { return (state.pinnedSettings || []).includes(id) }
function togglePin(id) {
  const list = state.pinnedSettings || (state.pinnedSettings = [])
  const i = list.indexOf(id)
  if (i >= 0) list.splice(i, 1)
  else list.push(id)
  save()
}
/* 切换位置预设：清除该元素的自定义坐标（保留大小/宽度），使预设立即生效 */
function clearCustomPos(kind) {
  const c = state.layoutCustom
  if (!c || !c[kind]) return
  delete c[kind].x
  delete c[kind].y
  if (!Object.keys(c[kind]).length) delete c[kind]
  if (!Object.keys(c).length) state.layoutCustom = null
}
function setPos(id, v) {
  state[FIELD[id]] = v
  clearCustomPos(KIND[id])
  save()
}
const valueOf = id => state[FIELD[id]]
</script>

<template>
  <div class="pos-group" :style="{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }">
    <div v-for="r in props.rows" :key="r.id" class="pos-col">
      <div class="r-t">
        {{ t(r.titleKey) }}
        <button v-if="!UNPINNABLE_ROWS.has(r.id)" class="pin-btn" :class="{ on: isPinned(r.id) }"
                :title="t(isPinned(r.id) ? 'settings.pin.remove' : 'settings.pin.add')"
                :aria-label="t(isPinned(r.id) ? 'settings.pin.remove' : 'settings.pin.add')"
                :aria-pressed="isPinned(r.id)" @click.stop.prevent="togglePin(r.id)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/></svg>
        </button>
      </div>
      <div class="r-d">{{ t(r.descKey) }}</div>
      <PosGrid :model-value="valueOf(r.id)" @update:model-value="v => setPos(r.id, v)" />
    </div>
  </div>
</template>

<style scoped>
.pos-group{display:grid;gap:14px 18px;margin:.2rem 0 .5rem;}
/* 整列居中：标题、描述与下方点阵同一中心线对齐 */
.pos-col{display:flex;flex-direction:column;align-items:center;text-align:center;gap:.4rem;min-width:0;}
.pos-col .r-t{font-size:.9rem;line-height:1.3;}
.pos-col .r-d{font-size:.72rem;color:var(--text-faint);line-height:1.35;}
/* 点阵贴底对齐，三列高度不一致时也整齐 */
.pos-col .pos-grid{margin-top:auto;align-self:center;}
/* 星标紧跟标题文字，不再绝对定位到列边缘 */
.pin-btn{
  display:inline-grid;place-items:center;vertical-align:middle;
  width:20px;height:20px;margin-left:.2rem;border-radius:6px;color:var(--text-faint);
  transition:color .2s,background .2s;
}
.pin-btn:hover{color:var(--accent-text);background:var(--glass-soft);}
.pin-btn.on{color:var(--accent);}
.pin-btn.on svg{fill:currentColor;}
</style>
