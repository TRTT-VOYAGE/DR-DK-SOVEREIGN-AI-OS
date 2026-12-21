import importlib.util
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("validate_cycle",ROOT/"continuous-work-cycle/validation/validate_cycle.py")
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
class ContinuousWorkCycleTests(unittest.TestCase):
    def test_contract_and_checkpoint_are_valid(self):
        self.assertEqual(module.validate(),[])
    def test_new_task_requires_controller_acceptance(self):
        from json import load
        with (ROOT/"continuous-work-cycle/lifecycle/state-machine.json").open(encoding="utf-8") as f: m=load(f)
        self.assertTrue(any(x["from"]=="NEXT_TASK_READY" and x["to"]=="START" and "separately accepts" in x["when"] for x in m["transitions"]))
    def test_no_background_or_unbounded_execution(self):
        from json import load
        with (ROOT/"continuous-work-cycle/contract.json").open(encoding="utf-8") as f: c=load(f)
        self.assertFalse(c["safety"]["background_execution"])
        self.assertFalse(c["safety"]["unbounded_repeat"])
        self.assertFalse(c["safety"]["automatic_authorization_renewal"])
if __name__=="__main__": unittest.main()
