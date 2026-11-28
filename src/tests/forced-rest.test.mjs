import { backupJSON, parseBackup } from '../storage.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { datesOfMonth, generateSchedule as generate, validateSchedule as validate } from '../scheduler.ts'
const referenceDate = '2030-01-01'
const withoutBoundaryNotices = issues => issues.filter(issue => !['boundary-history-incomplete', 'boundary-future-unconfirmed'].includes(issue.type))
const generateSchedule = (state, seed) => { const result = generate(state, seed, undefined, { referenceDate }); return { ...result, issues: withoutBoundaryNotices(result.issues) } }
const validateSchedule = state => withoutBoundaryNotices(validate(state, { referenceDate }))
import { checkDesktopResult } from '../DesktopSolver.ts'

const shifts = [
  { id: 'day', name: '早班', shortName: '早', start: '08:00', end: '16:00', color: '#abc', required: 0 },
  { id: 'night', name: '夜班', shortName: '夜', start: '22:00', end: '06:00', color: '#def', required: 0 },
]
const employee = (id = 'a', extra = {}) => ({ id, name: id === 'a' ? '小林' : id, role: '员工', group: '一组', color: '#abc', minHoursPerMonth: 0, minHoursPerWeek: 0, maxHoursPerWeek: 168, eligibleShiftIds: ['day', 'night'], unavailableDates: [], ...extra })
const assignment = (date, shiftId = 'day', employeeId = 'a', locked = false) => ({ date, shiftId, employeeId, locked })
const noAdjacent = shiftId => ({ id: `nonconsecutive-${shiftId}`, shiftId })
const weekly = (shiftId, maxPerWeek) => ({ id: `weekly-${shiftId}`, shiftId, maxPerWeek })
const fixture = (rules = {}, extra = {}) => ({ version: 1, teamName: '规则回归', month: '2026-10', employees: [employee()], shifts: structuredClone(shifts), rules: { minRestHours: 0, maxConsecutiveDays: 31, ...rules }, assignments: [], ...extra })
const ruleIssues = state => validateSchedule(state).filter(issue => ['consecutive-shift', 'weekly-shift-limit'].includes(issue.type))

test('forced rest rejects work on third day and survives backup roundtrip', () => {
  const state = fixture({ forcedRestRules: [{ id: 'r', firstShiftId: 'day', secondShiftId: 'night' }] }, { assignments: [assignment('2026-09-30'), assignment('2026-10-01', 'night'), assignment('2026-10-02')] })
  assert.equal(validateSchedule(state).filter(i => i.type === 'forced-rest').length, 1)
  assert.deepEqual(parseBackup(backupJSON(state)).rules.forcedRestRules, state.rules.forcedRestRules)
  state.assignments[2].shiftId = 'off'
  assert.equal(validateSchedule(state).filter(i => i.type === 'forced-rest').length, 0)
})
