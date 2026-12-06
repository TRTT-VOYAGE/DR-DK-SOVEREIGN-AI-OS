import copy, tempfile, unittest
from pathlib import Path
from scripts.record_godown_transfer import ReceiptError, record_transfer

class GodownTransferReceiptTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.root=Path(self.temp.name)
        dest="promoted/godown/example/LICENSE"
        target=self.root/dest
        target.parent.mkdir(parents=True)
        target.write_text("MIT License\n",encoding="utf-8")
        self.manifest={"schema_version":"1.0.0",
            "source_registry":{"repository":"TRTT-VOYAGE/DK-IDEAS-GODOWN","main_commit":"d"*40,"registry_blob_sha":"e"*40},
            "policy":{"owner_approval_required":True,"per_resource_approval_required":True,
            "source_commit_pin_required":True,"source_blob_sha_pin_required":True,
            "explicit_file_allowlist_required":True,"preserve_license_and_notice":True,
            "text_files_only":True,"overwrite_existing_files":False},
            "candidates":[{
            "repository_id":"123","repository":"TRTT-VOYAGE/example","source_class":"fork","source_branch":"main",
            "source_commit_sha":"a"*40,"decision":"APPROVED","transfer_status":"NOT_TRANSFERRED",
            "reviews":{"license":"PASS","provenance":"PASS","dependencies":"PASS",
            "security_privacy":"PASS","duplicate_destination":"PASS"},
            "owner_approval":{"approved":True,"approved_by":"ABU TAHER",
            "approval_reference":"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/999",
            "approved_at":"2026-12-06T00:00:00Z"},
            "files":[{"source_path":"LICENSE","source_blob_sha":"b"*40,"destination_path":dest}]
        }],"summary":{"candidate_count":1,"approved_count":1,"transferred_count":0}}
    def tearDown(self):
        self.temp.cleanup()
    def test_receipt_records_commit_and_paths(self):
        candidate=record_transfer(self.manifest,"123","a"*40,self.root)
        self.assertEqual(candidate["transfer_status"],"TRANSFERRED")
        self.assertEqual(candidate["transfer_commit"],"a"*40)
        self.assertEqual(candidate["transfer_paths"],["promoted/godown/example/LICENSE"])
        self.assertEqual(self.manifest["summary"]["transferred_count"],1)
    def test_hold_candidate_cannot_be_recorded(self):
        data=copy.deepcopy(self.manifest); data["candidates"][0]["decision"]="HOLD"
        with self.assertRaises(ReceiptError): record_transfer(data,"123","a"*40,self.root)
    def test_missing_transfer_commit_blocked(self):
        with self.assertRaises(ReceiptError): record_transfer(self.manifest,"123","bad",self.root)
    def test_missing_review_blocks_receipt(self):
        data=copy.deepcopy(self.manifest); data["candidates"][0]["reviews"]["security_privacy"]="NOT_TESTED"
        with self.assertRaises(ReceiptError): record_transfer(data,"123","a"*40,self.root)
    def test_agent_skill_receipt_accepted(self):
        data=copy.deepcopy(self.manifest); candidate=data["candidates"][0]
        candidate["destination_root"]=".agents/skills/example-skill/"
        old="promoted/godown/example/LICENSE"; new=".agents/skills/example-skill/LICENSE"
        candidate["files"][0]["destination_path"]=new
        target=self.root/new; target.parent.mkdir(parents=True,exist_ok=True); target.write_text("MIT License\n")
        receipt=record_transfer(data,"123","a"*40,self.root)
        self.assertEqual(receipt["transfer_paths"],[new])
    def test_missing_file_blocks_receipt(self):
        with self.assertRaises(ReceiptError): record_transfer(self.manifest,"123","a"*40,Path(self.temp.name)/"missing")
    def test_duplicate_resource_id_blocked(self):
        data=copy.deepcopy(self.manifest); data["candidates"].append(copy.deepcopy(data["candidates"][0]))
        with self.assertRaises(ReceiptError): record_transfer(data,"123","a"*40,self.root)

if __name__=="__main__": unittest.main()
