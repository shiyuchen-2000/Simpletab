<script setup>
/* 外观预设：可折叠卡片组（内置 6 套材质矩阵 + 自定义预设）
   默认折叠只显示当前预设，展开后 2 列网格；自定义可删除、可添加为预设 */
import { ref, computed } from 'vue'
import { state, ui } from '../../store'
import { t } from '../../i18n'
import { PRESETS, applyPreset, presetTime, presetTags, presetName, isPresetActive } from '../../settings/presets'

const emit = defineEmits(['open-panel', 'anchor'])

const expanded = ref(false)
const activePreset = computed(() => PRESETS.find(isPresetActive))
const activeName = computed(() => activePreset.value ? presetName(activePreset.value) : t('presets.custom'))

/* 展开时上报父级：设置弹窗滚动锚定到「外观预设」分组顶部，保证 6 张卡片从头可见 */
function toggleFold() {
  const next = !expanded.value
  expanded.value = next
  if (next) emit('anchor')
}

function applyCustom(p, i) {
  applyPreset({ name: p.name, settings: p.settings }, i)
}
function askDeletePreset(p) {
  ui.confirm.kind = 'preset'
  ui.confirm.presetId = p.id
  ui.confirm.title = t('presets.deleteTitle')
  ui.confirm.desc = t('presets.deleteDesc')
  ui.confirm.visible = true
}
</script>

<template>
  <div class="preset-box">
    <!-- 折叠头：标题 + 当前生效预设，点击展开/收起 -->
    <button class="preset-head" :class="{ open: expanded }" @click="toggleFold">
      <span class="ph-title">{{ t('presets.foldTitle') }}</span>
      <span class="ph-current">{{ t('presets.currentPrefix') }}{{ activeName }}</span>
      <svg class="ph-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>

    <!-- 折叠区：grid-template-rows 0fr ↔ 1fr 过渡，收起时不占空间（inert 阻止键盘聚焦隐藏卡片） -->
    <div class="preset-fold" :class="{ open: expanded }" :inert="!expanded">
      <div class="preset-fold-inner">
        <div class="preset-list">
          <button v-for="p in PRESETS" :key="p.id" class="preset-card" :class="{ on: activePreset && activePreset.id === p.id }" @click="applyPreset(p)">
            <span class="preset-name">{{ t(p.nameKey) }}</span>
            <span class="preset-tags"><i v-for="tag in presetTags(p)" :key="tag">{{ t(tag) }}</i></span>
            <span class="preset-desc">{{ t(p.descKey) }}</span>
          </button>
          <div v-for="(p, i) in state.customPresets" :key="p.id" class="preset-card cp" @click="applyCustom(p, i)">
            <span class="preset-name">{{ presetName(p, i) }}</span>
            <span class="preset-tags"><i v-for="tag in presetTags(p)" :key="tag">{{ t(tag) }}</i></span>
            <span class="preset-desc">{{ p.desc || presetTime(p.time) }}</span>
            <button class="pd-del" :title="t('presets.deleteTitle')" @click.stop="askDeletePreset(p)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- 添加按钮固定在折叠区外，始终可见 -->
    <button class="preset-add" @click="emit('open-panel')">{{ t('presets.addExisting') }}</button>
  </div>
</template>

<style scoped>
/* 外观预设：折叠头 + 展开后的卡片网格 */
.preset-box{margin-bottom:1.4rem;}
.preset-head{
  display:flex;align-items:center;gap:.5rem;width:100%;
  padding:.55rem .75rem;border-radius:12px;text-align:left;cursor:pointer;
  background:var(--glass-soft);border:1px solid var(--glass-border);color:var(--text);
  transition:background .2s,border-color .2s;
}
.preset-head:hover{background:rgba(var(--accent-rgb),.1);border-color:rgba(var(--accent-rgb),.45);}
.ph-title{font-size:.88rem;font-weight:600;}
.ph-current{font-size:.72rem;color:var(--text-faint);margin-left:auto;}
.ph-chevron{flex:none;color:var(--text-faint);transition:transform .25s var(--ease);}
.preset-head.open .ph-chevron{transform:rotate(180deg);}
/* 折叠动画：0fr ↔ 1fr 平滑展开，内容高度自适应 */
.preset-fold{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .32s var(--ease),opacity .24s var(--ease);}
.preset-fold.open{grid-template-rows:1fr;opacity:1;}
.preset-fold-inner{overflow:hidden;min-height:0;padding-top:.55rem;}
.preset-list{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;}
.preset-card{
  position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:.2rem;
  padding:.6rem .75rem;border-radius:12px;text-align:left;cursor:pointer;
  background:var(--glass-soft);border:1px solid var(--glass-border);
  transition:background .2s,transform .2s var(--ease),border-color .2s;
}
.preset-card:hover{background:rgba(var(--accent-rgb),.12);border-color:rgba(var(--accent-rgb),.5);transform:translateY(-1px);}
/* 当前生效预设：主题色描边 + 淡底 */
.preset-card.on{background:rgba(var(--accent-rgb),.13);border-color:rgba(var(--accent-rgb),.7);box-shadow:inset 0 0 0 1px rgba(var(--accent-rgb),.35);}
.preset-name{font-size:.88rem;font-weight:600;color:var(--text);}
.preset-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:.05rem;}
.preset-tags i{font-style:normal;font-size:.62rem;line-height:1.5;padding:0 .34rem;border-radius:5px;color:var(--text-faint);background:rgba(127,127,127,.08);border:1px solid var(--glass-border);}
.preset-desc{font-size:.72rem;color:var(--text-faint);line-height:1.35;}
/* 自定义预设：删除按钮（hover 浮现，二次确认后删除） */
.preset-card.cp{cursor:pointer;}
.preset-card .pd-del{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:7px;display:grid;place-items:center;color:#ff8a94;background:rgba(231,76,86,.1);border:none;cursor:pointer;opacity:0;transition:opacity .2s;}
.preset-card:hover .pd-del{opacity:1;}
.preset-card .pd-del:hover{background:rgba(231,76,86,.22);}
.preset-add{margin-top:.7rem;width:100%;padding:.6rem;border-radius:11px;font-size:.86rem;color:var(--accent-text);background:var(--glass-soft);border:1px solid var(--glass-border);cursor:pointer;transition:background .2s,border-color .2s;}
.preset-add:hover{background:rgba(var(--accent-rgb),.12);border-color:rgba(var(--accent-rgb),.5);}
</style>
