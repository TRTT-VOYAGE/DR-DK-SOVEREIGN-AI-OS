import importlib.util
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("validate_assistant",ROOT/"assistant/validation/validate_assistant.py")
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
class AssistantStructureTests(unittest.TestCase):
    def test_assistant_contract_is_valid(self):
        self.assertEqual(module.validate(),[])
    def test_owner_remains_final_authority(self):
        from json import load
        with (ROOT/"assistant/contract.json").open(encoding="utf-8") as f: c=load(f)
        self.assertEqual(c["owner"]["human"],"ABU TAHER")
        self.assertTrue(c["owner"]["final_authority"])
        self.assertFalse(c["safety"]["assistant_merge"])
    def test_bridge_has_controller_and_executor(self):
        from json import load
        with (ROOT/"integrations/diamond-king-assistant-bridge.json").open(encoding="utf-8") as f: b=load(f)
        self.assertEqual(b["actors"]["controller"]["id"],"LOOP BOSS")
        self.assertEqual(b["actors"]["executor"]["id"],"TRTT LOOP")
        self.assertEqual(b["status"],"CONTRACT_ONLY_NOT_RUNTIME_CONNECTED")
if __name__=="__main__": unittest.main()
