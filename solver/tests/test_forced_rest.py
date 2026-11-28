import unittest
from test_shift_rules import request, assignment, solve

class ForcedRestTest(unittest.TestCase):
    def test_locked_triple_is_infeasible(self):
        data = request(assignments=[assignment('2026-10-01'), assignment('2026-10-02'), assignment('2026-10-03')])
        data['state']['rules']['forcedRestRules'] = [dict(id='rest', firstShiftId='early', secondShiftId='early')]
        result = solve(data)
        self.assertNotIn(result['status'], ('OPTIMAL', 'FEASIBLE'), result)

    def test_pair_then_off_is_feasible(self):
        data = request(assignments=[assignment('2026-09-30'), assignment('2026-10-01'), assignment('2026-10-02', 'off')])
        data['state']['rules']['forcedRestRules'] = [dict(id='rest', firstShiftId='early', secondShiftId='early')]
        result = solve(data)
        self.assertIn(result['status'], ('OPTIMAL', 'FEASIBLE'), result)
