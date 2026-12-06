import base64, copy, unittest
from scripts.promote_godown_resource import (
    PromotionError, decode_github_file, safe_relative_path, validate_candidate,
    verify_source_identity,
)

class GodownResourceTransferTests(unittest.TestCase):
    def setUp(self):
        sha="a"*40
        self.manifest={"schema_version":"1.0.0","policy":{
            "owner_approval_required":True,"per_resource_approval_required":True,
            "source_commit_pin_required":True,"source_blob_sha_pin_required":True,
            "explicit_file_allowlist_required":True,"preserve_license_and_notice":True,
            "text_files_only":True,"overwrite_existing_files":False},
            "source_registry":{"repository":"TRTT-VOYAGE/DK-IDEAS-GODOWN","main_commit":"d"*40,"registry_blob_sha":"e"*40},
            "candidates":[{"repository_id":"123","repository":"TRTT-VOYAGE/example","source_class":"fork","source_branch":"main",
            "source_commit_sha":sha,"decision":"APPROVED","transfer_status":"NOT_TRANSFERRED",
            "reviews":{"license":"PASS","provenance":"PASS","dependencies":"PASS",
            "security_privacy":"PASS","duplicate_destination":"PASS"},
            "owner_approval":{"approved":True,"approved_by":"ABU TAHER",
            "approval_reference":"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/999",
            "approved_at":"2026-12-06T00:00:00Z"},
            "files":[{"source_path":"LICENSE","source_blob_sha":"b"*40,
            "destination_path":"promoted/godown/example/LICENSE"},
            {"source_path":"src/adapter.py","source_blob_sha":"c"*40,
            "destination_path":"promoted/godown/example/src/adapter.py"}]}]}
    def test_approved_candidate_passes(self):
        self.assertEqual(validate_candidate(self.manifest,"123")["repository"],"TRTT-VOYAGE/example")
    def test_agent_skill_destination_root_allowed(self):
        d=copy.deepcopy(self.manifest); c=d["candidates"][0]
        c["destination_root"]=".agents/skills/example-skill/"
        c["files"][0]["destination_path"]=".agents/skills/example-skill/LICENSE"
        c["files"][1]["destination_path"]=".agents/skills/example-skill/src/adapter.py"
        self.assertEqual(validate_candidate(d,"123")["destination_root"],".agents/skills/example-skill/")
    def test_unapproved_destination_root_blocked(self):
        d=copy.deepcopy(self.manifest); c=d["candidates"][0]
        c["destination_root"]=".github/workflows/"
        c["files"][0]["destination_path"]=".github/workflows/LICENSE"
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_nested_agent_skill_root_blocked(self):
        d=copy.deepcopy(self.manifest); c=d["candidates"][0]
        c["destination_root"]=".agents/skills/example/nested/"
        c["files"][0]["destination_path"]=".agents/skills/example/nested/LICENSE"
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_unapproved_candidate_blocked(self):
        d=copy.deepcopy(self.manifest); d["candidates"][0]["owner_approval"]["approved"]=False
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_missing_review_blocked(self):
        d=copy.deepcopy(self.manifest); d["candidates"][0]["reviews"]["security_privacy"]="NOT_TESTED"
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_missing_commit_pin_blocked(self):
        d=copy.deepcopy(self.manifest); d["candidates"][0]["source_commit_sha"]=None
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_empty_allowlist_blocked(self):
        d=copy.deepcopy(self.manifest); d["candidates"][0]["files"]=[]
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_license_must_be_allowlisted(self):
        d=copy.deepcopy(self.manifest); d["candidates"][0]["files"].pop(0)
        with self.assertRaises(PromotionError): validate_candidate(d,"123")
    def test_path_traversal_blocked(self):
        with self.assertRaises(PromotionError): safe_relative_path("../secrets.txt")
    def test_symlink_blocked(self):
        with self.assertRaises(PromotionError):
            decode_github_file({"type":"symlink","encoding":"base64","sha":"b"*40,"content":"eA=="},"b"*40)
    def test_blob_sha_mismatch_blocked(self):
        payload={"type":"file","encoding":"base64","sha":"d"*40,"content":base64.b64encode(b"hello").decode()}
        with self.assertRaises(PromotionError): decode_github_file(payload,"b"*40)
    def test_binary_file_blocked(self):
        payload={"type":"file","encoding":"base64","sha":"b"*40,"content":base64.b64encode(b"\xff\xfe").decode()}
        with self.assertRaises(PromotionError): decode_github_file(payload,"b"*40)
    def test_live_repository_identity_matches(self):
        candidate=self.manifest["candidates"][0]
        metadata={"id":123,"full_name":"TRTT-VOYAGE/example","default_branch":"main","archived":False,"fork":True}
        verify_source_identity(candidate,metadata)
    def test_repository_id_mismatch_blocked(self):
        candidate=self.manifest["candidates"][0]
        metadata={"id":999,"full_name":"TRTT-VOYAGE/example","default_branch":"main","archived":False,"fork":True}
        with self.assertRaises(PromotionError): verify_source_identity(candidate,metadata)
    def test_wrong_default_branch_blocked(self):
        candidate=self.manifest["candidates"][0]
        metadata={"id":123,"full_name":"TRTT-VOYAGE/example","default_branch":"develop","archived":False,"fork":True}
        with self.assertRaises(PromotionError): verify_source_identity(candidate,metadata)
    def test_archived_source_blocked(self):
        candidate=self.manifest["candidates"][0]
        metadata={"id":123,"full_name":"TRTT-VOYAGE/example","default_branch":"main","archived":True,"fork":True}
        with self.assertRaises(PromotionError): verify_source_identity(candidate,metadata)

if __name__=="__main__": unittest.main()
