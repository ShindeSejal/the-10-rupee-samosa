import unittest
from engine import Court, ROLES, local_start, local_move
import json

class EngineTest(unittest.TestCase):
    def test_full_trial(self):
        c = Court(20)
        for i in range(12):
            self.assertFalse(c.finished)
            c.bot()
        self.assertTrue(c.finished)
        self.assertEqual(c.revision, 12)
        self.assertEqual(sum(c.points.values()), c.chaos)
    def test_turn_and_revision(self):
        c = Court(1)
        with self.assertRaises(ValueError):
            c.apply("Judge", 0, 0)
        c.apply("Police", 1, 0)
        with self.assertRaises(ValueError):
            c.apply("Lawyer", 1, 0)
        with self.assertRaises(ValueError):
            c.apply("Lawyer", -1, 1)
    def test_determinism(self):
        a,b = Court(42),Court(42)
        for _ in range(12): a.bot(); b.bot()
        self.assertEqual(a.snapshot(),b.snapshot())
    def test_solo_roles(self):
        for role in ROLES:
            state=json.loads(local_start(29,role))
            for _ in range(3):
                self.assertEqual(state["role"],role)
                state=json.loads(local_move(role,1,state["revision"]))
            self.assertTrue(state["finished"])
if __name__ == "__main__":
    unittest.main()
