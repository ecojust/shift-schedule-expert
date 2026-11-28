<script setup lang="ts">
import { ref } from 'vue'
import type { PlannerState } from './domain.ts'
import ShiftSelect from './ShiftSelect.vue'
const props = defineProps<{ state: PlannerState }>()
const emit = defineEmits<{ change: [message: string] }>()
const first = ref(''), second = ref(''), error = ref('')
function add() {
  const rules = props.state.rules.forcedRestRules ?? []
  if (![first.value, second.value].every(id => props.state.shifts.some(s => s.id === id))) { error.value = '请选择第一天和第二天班次。'; return }
  if (rules.some(r => r.firstShiftId === first.value && r.secondShiftId === second.value)) { error.value = '该班次组合已存在。'; return }
  if (rules.length >= 24) { error.value = '最多添加 24 条规则。'; return }
  props.state.rules.forcedRestRules = [...rules, { id: `rest-${Date.now()}-${Math.random().toString(36).slice(2)}`, firstShiftId: first.value, secondShiftId: second.value }]
  error.value = ''; emit('change', '强制休假规则已保存，已有排班会重新检查。')
}
function remove(id: string) {
  props.state.rules.forcedRestRules = props.state.rules.forcedRestRules?.filter(r => r.id !== id)
  emit('change', '强制休假规则已删除。')
}
const name = (id: string) => props.state.shifts.find(s => s.id === id)?.name ?? '已删除班次'
</script>
<template>
  <section class="forced-rest" data-rule-kind="forcedRestRules">
    <h3>强制休假 <small>{{ state.rules.forcedRestRules?.length ?? 0 }} 条</small></h3>
    <p>适用于每位成员：连续两天为指定班次时，第三天必须休假。支持多条规则，包含跨月已知安排。</p>
    <div v-for="rule in state.rules.forcedRestRules" :key="rule.id" class="saved">
      <span>第一天 {{ name(rule.firstShiftId) }} → 第二天 {{ name(rule.secondShiftId) }} → 第三天必须休假</span>
      <button type="button" @click="remove(rule.id)">删除</button>
    </div>
    <form @submit.prevent="add">
      <label>第一天<ShiftSelect v-model="first" :shifts="state.shifts" :disabled-ids="[]" label="强制休假第一天班次" /></label>
      <label>第二天<ShiftSelect v-model="second" :shifts="state.shifts" :disabled-ids="[]" label="强制休假第二天班次" /></label>
      <span>第三天必须休假</span><button type="submit">＋ 添加规则</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>
<style scoped>
.forced-rest{background:white;border:1px solid #e1e9e5;border-radius:12px;padding:18px;color:#39545a}.forced-rest h3{font-size:15px;margin:0}.forced-rest small{color:#84998d;font-weight:400}.forced-rest p{font-size:12px;line-height:1.8;color:#7c9087}form,.saved{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:16px}label{display:grid;gap:7px;min-width:150px;font-size:12px}button{padding:10px;border:1px solid #dce7e1;border-radius:7px;background:white;color:#527b68;cursor:pointer}.saved{border-top:1px solid #edf1ee;padding-top:12px;font-size:12px}.saved button{margin-left:auto}form>span{font-size:12px}
</style>
