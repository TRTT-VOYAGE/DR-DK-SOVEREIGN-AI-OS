import sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "validation"))
from validate_structure import EXPECTED, EXPECTED_FIRST_STEP_CHECKS, EXPECTED_CHECK_STATUSES, EXPECTED_OVERALL_STATUSES, EXPECTED_GATE_ORDER, read_json, validate
class LoopBossStructureTests(unittest.TestCase):
    def test_exact_twelve_part_order(self):
        self.assertEqual([m["id"] for m in read_json(ROOT / "manifest.json")["modules"]], EXPECTED)
    def test_each_part_has_readme_and_contract(self):
        for m in read_json(ROOT / "manifest.json")["modules"]:
            with self.subTest(module=m["id"]):
                self.assertTrue((ROOT.parent / m["readme"]).is_file())
                self.assertTrue((ROOT.parent / m["contract"]).is_file())
    def test_dependencies_resolve(self):
        manifest = read_json(ROOT / "manifest.json"); known = {m["id"] for m in manifest["modules"]}
        for m in manifest["modules"]: self.assertTrue(set(m["dependencies"]).issubset(known))
    def test_dependency_graph_is_acyclic(self):
        manifest = read_json(ROOT / "manifest.json")
        graph = {m["id"]: m.get("dependencies", []) for m in manifest["modules"]}
        visiting, visited = set(), set()
        def visit(node):
            self.assertNotIn(node, visiting, f"dependency cycle at {node}")
            if node in visited:
                return
            visiting.add(node)
            for dep in graph[node]:
                visit(dep)
            visiting.remove(node)
            visited.add(node)
        for node in graph:
            visit(node)

    def test_owner_retains_merge_authority(self):
        manifest = read_json(ROOT / "manifest.json")
        self.assertTrue(manifest["authority"]["owner_reviews_and_merges"])
        self.assertFalse(manifest["authority"]["assistant_merge"])
        self.assertFalse(manifest["owner"]["assistant_may_merge"])
    def test_first_step_gate_is_complete_and_fail_closed(self):
        gate = read_json(ROOT.parent / "control-plane" / "contract.json")["first_step_gate"]
        self.assertEqual(gate["required_checks"], EXPECTED_FIRST_STEP_CHECKS)
        self.assertEqual(gate["check_status_values"], EXPECTED_CHECK_STATUSES)
        self.assertEqual(gate["overall_status_values"], EXPECTED_OVERALL_STATUSES)
        self.assertEqual(gate["gate_order"], EXPECTED_GATE_ORDER)
        self.assertTrue(gate["bridge_requires_overall_pass"])
        self.assertFalse(gate["pass_grants_write_authority"])
        self.assertTrue(gate["fail_closed"])
        self.assertEqual(set(gate["transition_rules"]), set(EXPECTED_OVERALL_STATUSES))
        self.assertGreaterEqual(len(gate["revalidate_on"]), 6)
    def test_runtime_is_not_claimed(self):
        readiness = read_json(ROOT / "manifest.json")["readiness"]
        self.assertEqual(readiness["module_runtime"], "NOT_IMPLEMENTED")
        self.assertEqual(readiness["production_readiness"], "NOT_CLAIMED")
    def test_full_validator(self): self.assertEqual(validate(), [])
if __name__ == "__main__": unittest.main()
