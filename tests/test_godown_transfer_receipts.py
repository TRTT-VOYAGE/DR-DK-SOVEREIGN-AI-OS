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
        self.manifest={"candidates":[{
            "repository_id":"123","repository":"TRTT-VOYAGE/example",
            "decision":"APPROVED","transfer_status":"NOT_TRANSFERRED",
            "files":[{"destination_path":dest}]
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
    def test_missing_file_blocks_receipt(self):
        with self.assertRaises(ReceiptError): record_transfer(self.manifest,"123","a"*40,Path(self.temp.name)/"missing")
    def test_duplicate_resource_id_blocked(self):
        data=copy.deepcopy(self.manifest); data["candidates"].append(copy.deepcopy(data["candidates"][0]))
        with self.assertRaises(ReceiptError): record_transfer(data,"123","a"*40,self.root)

if __name__=="__main__": unittest.main()
