import hashlib,json,tempfile,unittest
from pathlib import Path
from scripts.headless_content_package import BriefError,build_package,load_brief
def fixture():
 return {"schema_version":"1.0","content_id":"pipeline-proof-sample","title":"Sample editorial package","slug":"sample-editorial-package","language":"en","audience":"TRTT Voyage readers","destination":"blogger_draft","summary":"Synthetic fixture for draft packaging tests.","body_markdown":"This sample demonstrates a review-only content package. It makes no external product or news claims.","sources":[],"claims":[],"human_review_required":True,"publication_status":"draft"}
class PipelineTests(unittest.TestCase):
 def write(self,root,data,raw=None):
  p=Path(root)/"brief.json"; p.write_text(raw if raw is not None else json.dumps(data),encoding="utf-8"); return p
 def test_builds_package_and_hashes(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t); result=build_package(self.write(root,fixture()),root/"out"); target=root/"out"/"pipeline-proof-sample"; article=(target/"article.md").read_bytes(); evidence=json.loads((target/"evidence-manifest.json").read_text())
   self.assertEqual(result["status"],"draft"); self.assertTrue(result["human_review_required"]); self.assertFalse(result["publication_performed"]); self.assertEqual(result["files"]["article.md"]["sha256"],hashlib.sha256(article).hexdigest()); self.assertEqual(evidence["network_requests_performed"],0); self.assertFalse(evidence["publication_performed"])
 def test_claim_maps_to_https_source(self):
  d=fixture(); d["sources"]=[{"id":"S001","title":"Official source","url":"https://example.org/facts"}]; d["claims"]=[{"id":"C001","text":"This sample demonstrates a review-only content package.","source_ids":["S001"]}]
  with tempfile.TemporaryDirectory() as t:
   root=Path(t); build_package(self.write(root,d),root/"out"); self.assertIn("https://example.org/facts",(root/"out"/"pipeline-proof-sample"/"article.md").read_text())
 def test_rejects_unknown_source(self):
  d=fixture(); d["claims"]=[{"id":"C001","text":"Unsupported statement","source_ids":["S999"]}]
  with tempfile.TemporaryDirectory() as t:
   with self.assertRaises(BriefError): load_brief(self.write(t,d))
 def test_rejects_http_and_credentials(self):
  for url in ("http://example.org","https://user:pass@example.org/x"):
   d=fixture(); d["sources"]=[{"id":"S001","title":"Source","url":url}]
   with tempfile.TemporaryDirectory() as t:
    with self.assertRaises(BriefError): load_brief(self.write(t,d))
 def test_rejects_publish_or_review_bypass(self):
  for key,value in (("publication_status","published"),("human_review_required",False)):
   d=fixture(); d[key]=value
   with tempfile.TemporaryDirectory() as t:
    with self.assertRaises(BriefError): load_brief(self.write(t,d))
 def test_rejects_duplicate_json_keys(self):
  with tempfile.TemporaryDirectory() as t:
   with self.assertRaises(BriefError): load_brief(self.write(t,fixture(),'{"schema_version":"1.0","schema_version":"1.0"}'))
 def test_markdown_source_links_escape_untrusted_titles_and_urls(self):
  d=fixture()
  d["sources"]=[{"id":"S001","title":"Official ](javascript:alert(1)) source","url":"https://example.org/a)[x](javascript:alert(1)"}]
  d["claims"]=[{"id":"C001","text":"This sample demonstrates a review-only content package.","source_ids":["S001"]}]
  with tempfile.TemporaryDirectory() as t:
   root=Path(t); build_package(self.write(root,d),root/"out")
   article=(root/"out"/"pipeline-proof-sample"/"article.md").read_text()
   self.assertIn("https://example.org/a%29%5Bx%5D%28javascript:alert%281%29",article)
   self.assertNotIn("](javascript:",article)
 def test_rejects_whitespace_and_backslash_in_source_urls(self):
  for url in ("https://example.org/a b","https://example.org\\\\evil"):
   d=fixture(); d["sources"]=[{"id":"S001","title":"Source","url":url}]
   with tempfile.TemporaryDirectory() as t:
    with self.assertRaises(BriefError): load_brief(self.write(t,d))
 def test_refuses_overwrite(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t); p=self.write(root,fixture()); target=root/"out"/"pipeline-proof-sample"; target.mkdir(parents=True); keep=target/"keep.txt"; keep.write_text("preserve")
   with self.assertRaises(BriefError): build_package(p,root/"out")
   self.assertEqual(keep.read_text(),"preserve")
if __name__=="__main__": unittest.main()
