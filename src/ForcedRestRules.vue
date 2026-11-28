<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { PlannerState } from './domain.ts'
import ShiftSelect from './ShiftSelect.vue'
import SourceBadge from './SourceBadge.vue'
import ConfirmDialog from './ConfirmDialog.vue'
const props = defineProps<{ state: PlannerState }>()
const emit = defineEmits<{ change: [message: string] }>()
type Rule = NonNullable<PlannerState['rules']['forcedRestRules']>[number]
type Row = Rule & { source: string; error: string }
const rows = ref<Row[]>([])
const pendingDelete = ref<{ id: string; snapshot: string } | null>(null)
const saved = computed(() => props.state.rules.forcedRestRules ?? [])
const source = (r: Rule) => JSON.stringify([r.firstShiftId, r.secondShiftId])
const shifts = computed(() => props.state.shifts.map((shift, index) => ({ shift, index })).sort((a, b) => a.shift.start.localeCompare(b.shift.start) || a.index - b.index).map(x => x.shift))
function sync(reset = false) {
  const previous = reset ? [] : rows.value
  rows.value = [...saved.value.map(rule => previous.find(r => r.id === rule.id && r.source === source(rule)) ?? { ...rule, source: source(rule), error: '' }), ...previous.filter(r => !r.source)]
}
watch(() => [props.state.rules.forcedRestRules, props.state.shifts], () => sync(), { deep: true, immediate: true })
watch([() => props.state, () => props.state.month], () => { pendingDelete.value = null; sync(true) }, { flush: 'sync' })
const dirty = (row: Row) => !row.source || source(row) !== row.source
async function focus(id: string) {
  await nextTick()
  document.getElementById(`forced-rest-${id}`)?.querySelector<HTMLButtonElement>('[role="combobox"]')?.focus()
}
function add() {
  if (rows.value.length >= 24 || !shifts.value.length) return
  const id = `rest-${Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')}`
  rows.value.push({ id, firstShiftId: shifts.value[0]!.id, secondShiftId: shifts.value[0]!.id, source: '', error: '' })
  void focus(id)
}
function save(row: Row) {
  row.error = ''
  if (![row.firstShiftId, row.secondShiftId].every(id => props.state.shifts.some(s => s.id === id))) { row.error = '请选择现有班次。'; return }
  if (saved.value.some(r => r.id !== row.id && source(r) === source(row))) { row.error = '该班次组合已存在，请修改已有规则。'; return }
  if (row.source && !saved.value.some(r => r.id === row.id)) { row.error = '规则已不存在，请重新添加。'; return }
  if (!row.source && saved.value.length >= 24) { row.error = '最多保存 24 条规则。'; return }
  const rule: Rule = { id: row.id, firstShiftId: row.firstShiftId, secondShiftId: row.secondShiftId }
  props.state.rules.forcedRestRules = saved.value.some(r => r.id === row.id) ? saved.value.map(r => r.id === row.id ? rule : r) : [...saved.value, rule]
  row.source = source(rule)
  emit('change', '强制休假规则已保存，已有排班会重新检查。')
}
function cancel(row: Row) {
  const rule = saved.value.find(r => r.id === row.id)
  if (rule) Object.assign(row, rule, { source: source(rule), error: '' })
  else rows.value = rows.value.filter(r => r.id !== row.id)
}
function remove() {
  const request = pendingDelete.value
  pendingDelete.value = null
  if (!request || JSON.stringify(saved.value.find(r => r.id === request.id)) !== request.snapshot) return
  props.state.rules.forcedRestRules = saved.value.filter(r => r.id !== request.id)
  emit('change', '强制休假规则已删除，现有排班保持不变。')
}
</script>
<template>
  <section class="sp-shift-rule-card" data-rule-kind="forcedRestRules">
    <ConfirmDialog v-if="pendingDelete" title="删除强制休假规则？" description="将移除此班次组合的第三天强制休假限制，现有排班保持不变。此操作无法撤销。" @confirm="remove" @cancel="pendingDelete = null" />
    <header>
      <div><div class="sp-shift-rule-heading"><h3>强制休假 <span>{{ saved.length }} 条</span></h3><SourceBadge :state="state" path="rules.forcedRestRules" :pending="rows.some(dirty)" /></div><p>适用于每位成员：连续两天为指定班次时，第三天必须休假。</p></div>
      <button type="button" class="sp-shift-rule-button" :disabled="rows.length >= 24 || !shifts.length" aria-label="添加强制休假规则" @click="add">＋ 添加规则</button>
    </header>
    <div v-if="rows.length" class="sp-shift-rule-list">
      <form v-for="(row, index) in rows" :id="`forced-rest-${row.id}`" :key="row.id" class="sp-shift-rule-row forced-rest-row" :class="{ 'is-new': !row.source }" @submit.prevent="save(row)">
        <div class="sp-shift-rule-field"><span>第一天班次</span><ShiftSelect v-model="row.firstShiftId" :shifts="shifts" :disabled-ids="[]" :label="`第 ${index + 1} 条强制休假第一天班次`" @update:model-value="row.error = ''" /></div>
        <div class="sp-shift-rule-field"><span>第二天班次</span><ShiftSelect v-model="row.secondShiftId" :shifts="shifts" :disabled-ids="[]" :label="`第 ${index + 1} 条强制休假第二天班次`" @update:model-value="row.error = ''" /></div>
        <p class="sp-shift-rule-description">第三天必须休假</p>
        <div class="sp-shift-rule-actions"><template v-if="dirty(row)"><span class="sp-shift-rule-pending">{{ row.source ? '未保存修改' : '待保存' }}</span><button type="button" class="sp-shift-rule-button" @click="cancel(row)">取消</button><button type="submit" class="sp-shift-rule-button is-primary">保存</button></template><button v-else type="button" class="sp-shift-rule-remove" :aria-label="`删除第 ${index + 1} 条强制休假规则`" @click="pendingDelete = { id: row.id, snapshot: JSON.stringify(saved.find(r => r.id === row.id)) }">删除</button></div>
        <p v-if="row.error" class="sp-shift-rule-error" role="alert">{{ row.error }}</p>
      </form>
    </div>
    <p v-else class="sp-shift-rule-empty">暂无限制，可按班次组合添加多条规则。</p>
    <details class="sp-shift-rule-help"><summary>适用范围与示例</summary><p>例如第一天晚班、第二天早班，则第三天必须休假。按班次开始日期判断，包含相邻月份已有安排。每行单独保存，重新生成时须同时满足所有规则。</p></details>
  </section>
</template>
<style scoped src="./shiftRules.css"></style>
<style scoped>
.forced-rest-row{grid-template-columns:minmax(130px,1fr) minmax(130px,1fr) auto auto}
@media(max-width:1100px){.forced-rest-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.forced-rest-row .sp-shift-rule-actions{grid-column:auto}.forced-rest-row .sp-shift-rule-description{grid-column:auto}}
@media(max-width:720px){.forced-rest-row>.sp-shift-rule-field{grid-column:1/-1}.forced-rest-row .sp-shift-rule-actions{grid-column:1/-1}.forced-rest-row .sp-shift-rule-description{grid-column:1/-1}}
</style>
