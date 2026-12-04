<script setup>
/* 设置行渲染主体：按行 id 分派所有特殊行（预设/字体行抽为子组件），
   layout 行通过事件上报父级（需父级弹窗实例执行关闭/进入编辑器）。
   state 全局响应式，行组件直接读写 store */
import { computed } from 'vue'
import { state, save, toast, resolvedTheme, autoFitClockColors, setThemeWithReveal, setStyleWithReveal } from '../../store'
import { t } from '../../i18n'
import {
  hourOptions, themeOptions, styleOptions, dateOptions, dockCountOptions,
  shapeOptions, tileTextOptions, searchAnimOptions, tileEnterOptions, folderAnimOptions,
  densityOptions, openInOptions, toggleField, FIXED_ROWS, UNPINNABLE_ROWS
} from '../../settings/config'
import PresetBox from './PresetBox.vue'
import FontRow from './FontRow.vue'
import NumberField from './NumberField.vue'
import RangeSlider from '../RangeSlider.vue'
import LangRow from './LangRow.vue'
import AccentRow from './AccentRow.vue'
import PosGrid from './PosGrid.vue'

const props = defineProps({ rows: { type: Array, required: true } })
defineEmits(['layout-edit', 'layout-reset', 'open-preset-panel', 'preset-anchor'])

/* 常用设置：星标收藏到 state.pinnedSettings（按点击顺序），再点取消 */
const isPinned = id => (state.pinnedSettings || []).includes(id)
function togglePin(id) {
  const list = state.pinnedSettings || (state.pinnedSettings = [])
  const i = list.indexOf(id)
  if (i >= 0) list.splice(i, 1)
  else list.push(id)
  save()
}

/* 材质类设置项置灰：Fluent 全部固定；无界仅去卡片化相关项固定，搜索框透明度/圆角仍可调 */
const rowFixed = r => {
  if (state.style === 'fluent') return FIXED_ROWS.includes(r.id)
  if (state.style === 'borderless') return FIXED_ROWS.includes(r.id) && !['searchOpacity', 'searchRadius'].includes(r.id)
  return false
}

const clockColorVal = computed(() => state.clockColor || (resolvedTheme.value === 'dark' ? '#f2fdfb' : '#0d2b2e'))
const dateColorVal = computed(() => state.dateColor || (resolvedTheme.value === 'dark' ? '#e9fbf9' : '#0d2b2e'))

/* 布局微调：毛玻璃强度 / 卡片圆角 / 卡片密度 */
const engineName = computed(() => (state.engines.find(x => x.key === state.engine) || {}).name || '')
const glassVal = computed(() => state.glassStrength ?? 0.5)
const radiusVal = computed(() => state.cardRadius ?? 19)
const searchRadiusVal = computed(() => state.searchRadius ?? 29)
function setGlass(v) { state.glassStrength = parseFloat(v); save() }
function setRadius(v) { state.cardRadius = parseInt(v, 10); save() }
function setSearchRadius(v) { state.searchRadius = parseInt(v, 10); save() }
/* 搜索宽度：独立设置优先，未设置时兼容旧自定义布局里的宽度 */
const searchWidthVal = computed(() => state.searchWidth ?? state.layoutCustom?.search?.width ?? 400)
function setSearchWidth(v) {
  state.searchWidth = v
  if (state.layoutCustom?.search) delete state.layoutCustom.search.width
  save()
}
function setSearchAnim(v) { state.searchAnim = v; save() }
function setTileEnter(v) { state.tileEnter = v; save() }
function setFolderAnim(v) { state.folderAnim = v; save() }
function setDensity(v) { state.tileDensity = v; save() }

/* 图标形状 / 尺寸 / 光晕 / 悬浮动效 / 磁贴名称 */
const iconSizeVal = computed(() => state.iconSize ?? 46)
function setIconShape(v) { state.iconShape = v; save() }
function setIconSize(v) { state.iconSize = parseInt(v, 10); save() }
function resetIconSize() { state.iconSize = null; save() }
function setIconGlow(v) { state.iconGlow = parseInt(v, 10); save() }
function setTileHover(v) { state.tileHoverLift = parseInt(v, 10); save() }
function setTileText(v) { state.tileText = v; save() }

/* 链接打开方式 */
function setOpenIn(v) { state.linkOpenIn = v; save() }

function setHour(v) { state.hour12 = v === '12'; save() }
/* 自动适配开关：开启立即重算并锁定手动调色；关闭恢复主题默认色 */
const colorAutoFixed = r => state.autoColor && (r.id === 'clockColor' || r.id === 'dateColor')
/* 切换位置预设：九宫格是自动排布入口，清除所有元素的手动坐标（保留时钟自定义大小），
   避免残留的自定义坐标绕开「同一位置自动错开」 */
function clearCustomPos() {
  const c = state.layoutCustom
  if (!c) return
  for (const k of ['clock', 'search', 'dock']) {
    if (!c[k]) continue
    delete c[k].x
    delete c[k].y
    if (!Object.keys(c[k]).length) delete c[k]
  }
  if (!Object.keys(c).length) state.layoutCustom = null
}
function setClockPos(v) { state.clockPos = v; clearCustomPos(); save() }
function setSearchPos(v) { state.searchPos = v; clearCustomPos(); save() }
function setDockPos(v) { state.dockPos = v; clearCustomPos(); save() }
function setTheme(v, e) { setThemeWithReveal(v, e) }
function setStyle(v, e) { setStyleWithReveal(v, e) }
function setDateFormat(v) { state.dateFormat = v; save() }
function setDockCount(v) { state.dockCount = parseInt(v, 10); save() }
function toggle(field) {
  state[field] = !state[field]
  if (field === 'autoColor') {
    if (state.autoColor) autoFitClockColors()
    else { state.clockColor = null; state.dateColor = null }
  }
  save()
}
</script>

<template>
  <div v-for="r in props.rows" :key="r.id" class="set-row-wrap">
    <!-- 星标：收藏 / 取消常用设置 -->
    <button v-if="!UNPINNABLE_ROWS.has(r.id)" class="pin-btn" :class="{ on: isPinned(r.id) }" @click.stop.prevent="togglePin(r.id)"
            :title="t(isPinned(r.id) ? 'settings.pin.remove' : 'settings.pin.add')"
            :aria-label="t(isPinned(r.id) ? 'settings.pin.remove' : 'settings.pin.add')" :aria-pressed="isPinned(r.id)">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/></svg>
    </button>
    <!-- 外观预设：一键应用整套外观 -->
    <PresetBox v-if="r.id === 'presets'" @open-panel="$emit('open-preset-panel')" @anchor="$emit('preset-anchor')" />
    <!-- 语言：下拉选择，切换即时生效 -->
    <LangRow v-else-if="r.id === 'lang'" />
    <!-- 时钟：时间格式 -->
    <div v-else-if="r.id === 'hour'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in hourOptions" :key="v" :class="{ on: (state.hour12 ? '12' : '24') === v }" @click="setHour(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 时钟：位置 -->
    <div v-else-if="r.id === 'pos'" class="set-row pos-row">
      <div class="pos-head"><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <PosGrid :model-value="state.clockPos" @update:model-value="setClockPos" />
    </div>
    <div v-else-if="r.id === 'searchPos'" class="set-row pos-row">
      <div class="pos-head"><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <PosGrid :model-value="state.searchPos" @update:model-value="setSearchPos" />
    </div>
    <div v-else-if="r.id === 'dockPos'" class="set-row pos-row">
      <div class="pos-head"><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <PosGrid :model-value="state.dockPos" @update:model-value="setDockPos" />
    </div>
    <!-- 自定义页面布局：进入全屏拖拽调整（动作在父级执行） -->
    <div v-else-if="r.id === 'layout'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }} <span class="layout-warn">{{ t('settings.rows.layout.warn') }}</span></div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="layout-actions">
        <button class="btn btn-ghost" @click="$emit('layout-reset')">{{ t('settings.rows.layout.reset') }}</button>
        <button class="btn btn-primary" @click="$emit('layout-edit')">{{ t('settings.rows.layout.edit') }}</button>
      </div>
    </div>
    <!-- 开关行 -->
    <div v-else-if="toggleField[r.id]" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}<span v-if="r.warnKey" class="row-warn">{{ t(r.warnKey) }}</span></div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <button class="switch" :class="{ on: state[toggleField[r.id]] }" :disabled="rowFixed(r)" @click="toggle(toggleField[r.id])"></button>
    </div>
    <!-- 日期格式 -->
    <div v-else-if="r.id === 'dateFmt'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg" id="segDateFmt">
        <button v-for="[v, label] in dateOptions" :key="v" :class="{ on: state.dateFormat === v }" @click="setDateFormat(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 颜色行 -->
    <div v-else-if="['clockColor','dateColor'].includes(r.id)" class="set-row" :class="{ fixed: colorAutoFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}<span v-if="r.warnKey" class="row-warn">{{ t(r.warnKey) }}</span></div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="color-row">
        <input type="color" :disabled="colorAutoFixed(r)" :value="r.id === 'clockColor' ? clockColorVal : dateColorVal"
               @input="e => { state[r.id === 'clockColor' ? 'clockColor' : 'dateColor'] = e.target.value; save() }">
        <button class="btn-mini" :disabled="colorAutoFixed(r)" @click="() => { state[r.id === 'clockColor' ? 'clockColor' : 'dateColor'] = null; save(); toast(t(r.id === 'clockColor' ? 'settings.toast.clockColorDefault' : 'settings.toast.dateColorDefault')) }">{{ t('common.default') }}</button>
      </div>
    </div>
    <!-- 搜索宽度 -->
    <div v-else-if="r.id === 'searchWidth'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="searchWidthVal" :min="240" :max="720" @update:model-value="setSearchWidth" />
        <NumberField :model-value="searchWidthVal" :min="240" :max="720" unit="px"
                     @update:model-value="setSearchWidth" />
      </div>
    </div>
    <!-- 透明度滑块 -->
    <div v-else-if="['searchOpacity','dockOpacity'].includes(r.id)" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}<span v-if="r.warnKey" class="row-warn">{{ t(r.warnKey) }}</span></div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="state[r.id]" :min="r.id === 'dockOpacity' ? 0 : 0.3" :max="0.95" :step="0.01" :disabled="rowFixed(r)"
                     @update:model-value="v => { state[r.id] = v; save() }" />
        <NumberField :model-value="state[r.id]" :min="r.id === 'dockOpacity' ? 0 : 0.3" :max="0.95" :step="0.01" unit="%" percent
                     :disabled="rowFixed(r)" @update:model-value="v => { state[r.id] = v; save() }" />
      </div>
    </div>
    <!-- 拓展坞图标悬浮幅度 -->
    <div v-else-if="r.id === 'dockHover'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="state.dockHoverLift" :min="0" :max="11" @update:model-value="v => { state.dockHoverLift = v; save() }" />
        <NumberField :model-value="state.dockHoverLift" :min="0" :max="11" unit="px"
                     @update:model-value="v => { state.dockHoverLift = v; save() }" />
      </div>
    </div>
    <!-- 搜索框圆角 -->
    <div v-else-if="r.id === 'searchRadius'" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="searchRadiusVal" :min="10" :max="29" :disabled="rowFixed(r)" @update:model-value="setSearchRadius" />
        <NumberField :model-value="searchRadiusVal" :min="10" :max="29" unit="px" :disabled="rowFixed(r)"
                     @update:model-value="setSearchRadius" />
      </div>
    </div>
    <!-- 搜索框动画 -->
    <div v-else-if="r.id === 'searchAnim'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in searchAnimOptions" :key="v" :class="{ on: state.searchAnim === v }" @click="setSearchAnim(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 字体 -->
    <FontRow v-else-if="r.id === 'font'" />
    <!-- 主题 -->
    <div v-else-if="r.id === 'theme'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in themeOptions" :key="v" :class="{ on: state.theme === v }" @click="setTheme(v, $event)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 风格 -->
    <div v-else-if="r.id === 'style'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg seg-nowrap">
        <button v-for="[v, label] in styleOptions" :key="v" :class="{ on: state.style === v }" @click="setStyle(v, $event)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 主题色：内置色块 + 自定义色块（可添加 / 拖出删除） -->
    <AccentRow v-else-if="r.id === 'accentColor'" />
    <!-- 毛玻璃强度 -->
    <div v-else-if="r.id === 'glass'" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="glassVal" :min="0.15" :max="0.85" :step="0.01" :disabled="rowFixed(r)" @update:model-value="setGlass" />
        <NumberField :model-value="glassVal" :min="0.15" :max="0.85" :step="0.01" unit="%" percent
                     :disabled="rowFixed(r)" @update:model-value="setGlass" />
      </div>
    </div>
    <!-- 卡片圆角 -->
    <div v-else-if="r.id === 'radius'" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="radiusVal" :min="8" :max="30" :disabled="rowFixed(r)" @update:model-value="setRadius" />
        <NumberField :model-value="radiusVal" :min="8" :max="30" unit="px" :disabled="rowFixed(r)"
                     @update:model-value="setRadius" />
      </div>
    </div>
    <!-- 卡片密度 -->
    <div v-else-if="r.id === 'density'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in densityOptions" :key="v" :class="{ on: state.tileDensity === v }" @click="setDensity(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 图标形状 -->
    <div v-else-if="r.id === 'iconShape'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in shapeOptions" :key="v" :class="{ on: state.iconShape === v }" @click="setIconShape(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 图标尺寸 -->
    <div v-else-if="r.id === 'iconSize'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="iconSizeVal" :min="28" :max="64" :step="2" @update:model-value="setIconSize" />
        <NumberField :model-value="iconSizeVal" :min="28" :max="64" unit="px"
                     @update:model-value="setIconSize" />
        <button class="btn-mini" :class="{ on: state.iconSize == null }" @click="resetIconSize" :title="t('settings.rows.iconSize.autoTitle')">{{ t('common.auto') }}</button>
      </div>
    </div>
    <!-- 图标光晕 -->
    <div v-else-if="r.id === 'iconGlow'" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="state.iconGlow" :min="0" :max="100" :disabled="rowFixed(r)" @update:model-value="setIconGlow" />
        <NumberField :model-value="state.iconGlow" :min="0" :max="100" unit="%" :disabled="rowFixed(r)"
                     @update:model-value="setIconGlow" />
      </div>
    </div>
    <!-- 磁贴悬浮幅度 -->
    <div v-else-if="r.id === 'tileHover'" class="set-row" :class="{ fixed: rowFixed(r) }">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="opacity-row">
        <RangeSlider :model-value="state.tileHoverLift" :min="0" :max="12" :disabled="rowFixed(r)" @update:model-value="setTileHover" />
        <NumberField :model-value="state.tileHoverLift" :min="0" :max="12" unit="px" :disabled="rowFixed(r)"
                     @update:model-value="setTileHover" />
      </div>
    </div>
    <!-- 磁贴名称 -->
    <div v-else-if="r.id === 'tileText'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in tileTextOptions" :key="v" :class="{ on: state.tileText === v }" @click="setTileText(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 图标数量 -->
    <div v-else-if="r.id === 'dockCount'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in dockCountOptions" :key="v" :class="{ on: String(state.dockCount) === v }" @click="setDockCount(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 打开方式 -->
    <div v-else-if="r.id === 'openIn'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in openInOptions" :key="v" :class="{ on: state.linkOpenIn === v }" @click="setOpenIn(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 磁贴入场动画 -->
    <div v-else-if="r.id === 'tileEnter'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in tileEnterOptions" :key="v" :class="{ on: state.tileEnter === v }" @click="setTileEnter(v)">{{ t(label) }}</button>
      </div>
    </div>
    <!-- 文件夹展开动画 -->
    <div v-else-if="r.id === 'folderAnim'" class="set-row">
      <div><div class="r-t">{{ t(r.titleKey) }}</div><div class="r-d">{{ t(r.descKey) }}</div></div>
      <div class="seg">
        <button v-for="[v, label] in folderAnimOptions" :key="v" :class="{ on: state.folderAnim === v }" @click="setFolderAnim(v)">{{ t(label) }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 位置预设行：标题在上、九宫格在下，充分利用宽向空间 */
.set-row.pos-row{flex-direction:column;align-items:flex-start;gap:.6rem;}
.pos-head{display:flex;flex-direction:column;gap:2px;width:100%;}
.opacity-row{display:flex;align-items:center;gap:.5rem;}
.opacity-row input[type="range"]{width:110px;}
.btn-mini.on{background:var(--accent);color:var(--accent-on);font-weight:600;}
/* Fluent 风格提示：独立整行，不挤压 seg 控件宽度 */
/* 页面布局调整提示：红色弱提示，提醒元素可能存在遮挡 */
.layout-warn{font-size:.68rem;font-weight:400;color:#ff8a94;margin-left:.4rem;vertical-align:1px;}
/* 设置项内联备注（如「关闭动效」的不推荐提示）：红色弱提示，不单独占行 */
.row-warn{font-size:.68rem;font-weight:400;color:#ff8a94;margin-left:.45rem;vertical-align:1px;}
.layout-actions{display:flex;align-items:center;gap:.5rem;flex:none;}
/* Fluent 风格下材质类设置固定：置灰不可交互 */
.set-row.fixed{opacity:.5;}
.set-row.fixed input[type="range"],.set-row.fixed input[type="color"],.set-row.fixed .switch,.set-row.fixed .btn-mini{cursor:not-allowed;}
/* 常用设置星标：每行左侧，实心表示已收藏 */
.set-row-wrap{display:flex;align-items:flex-start;gap:7px;}
.set-row-wrap > :not(.pin-btn){flex:1;min-width:0;}
/* 星标与设置行标题垂直居中：行有 .6rem 上内边距，星标 22px 比标题文字行高略高，
   上移 2px 让两者中心对齐（原来固定 5px 偏低） */
.pin-btn{flex:none;width:22px;height:22px;margin-top:calc(.6rem - 2px);display:grid;place-items:center;border-radius:7px;color:var(--text-faint);transition:color .2s,background .2s;}
.pin-btn:hover{color:var(--accent-text);background:var(--glass-soft);}
.pin-btn.on{color:var(--accent);}
.pin-btn.on svg{fill:currentColor;}
/* 风格行三项固定一行：Fluent 选中时文案最长且加粗，临界宽度会触发 .seg 换行 */
.seg-nowrap{flex:none;flex-wrap:nowrap;}
.seg-nowrap button{white-space:nowrap;}
</style>
