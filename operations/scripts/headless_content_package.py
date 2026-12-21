#!/usr/bin/env python3
"""Build a deterministic, review-only editorial package. No network or publishing."""
from __future__ import annotations
import argparse, hashlib, json, re, sys
from pathlib import Path
from urllib.parse import quote, urlparse
REQUIRED={"schema_version","content_id","title","slug","language","audience","destination","summary","body_markdown","sources","claims","human_review_required","publication_status"}
SOURCE_KEYS={"id","title","url"}; CLAIM_KEYS={"id","text","source_ids"}
class BriefError(ValueError): pass
def _pairs(pairs):
    out={}
    for k,v in pairs:
        if k in out: raise BriefError(f"duplicate JSON key: {k}")
        out[k]=v
    return out
def _text(v,field,limit):
    if not isinstance(v,str) or not v.strip() or len(v)>limit: raise BriefError(f"{field} must be non-empty text (max {limit})")
    if any(ord(c)<32 and c not in "\n\r\t" for c in v): raise BriefError(f"{field} contains a control character")
    return v.strip()
def _markdown_label(value: str) -> str:
    return value.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")


def _markdown_url(value: str) -> str:
    # Parentheses and brackets are encoded so an HTTPS URL cannot break out
    # of the generated Markdown link destination.
    return quote(value, safe=":/?&=#%+;,@!*-._~")

def load_brief(path:Path):
    try: d=json.loads(path.read_text(encoding="utf-8"),object_pairs_hook=_pairs)
    except BriefError: raise
    except (OSError,UnicodeError,json.JSONDecodeError) as e: raise BriefError(f"invalid brief: {e}") from e
    if not isinstance(d,dict): raise BriefError("brief must be an object")
    if set(d)!=REQUIRED: raise BriefError(f"schema mismatch; missing={sorted(REQUIRED-set(d))}; extra={sorted(set(d)-REQUIRED)}")
    if d["schema_version"]!="1.0": raise BriefError("unsupported schema_version")
    if not isinstance(d["content_id"],str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,79}",d["content_id"]): raise BriefError("invalid content_id")
    if not isinstance(d["slug"],str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",d["slug"]): raise BriefError("invalid slug")
    if not isinstance(d["language"],str) or not re.fullmatch(r"[a-z]{2}(?:-[A-Z]{2})?",d["language"]): raise BriefError("invalid language locale")
    for f,n in (("title",180),("audience",240),("summary",500),("body_markdown",50000)): d[f]=_text(d[f],f,n)
    if d["destination"] not in {"blogger_draft","markdown_draft"}: raise BriefError("unsupported destination")
    if d["human_review_required"] is not True: raise BriefError("human review cannot be disabled")
    if d["publication_status"]!="draft": raise BriefError("only draft packages are supported")
    if not isinstance(d["sources"],list) or not isinstance(d["claims"],list): raise BriefError("sources and claims must be arrays")
    source_ids=set()
    for s in d["sources"]:
        if not isinstance(s,dict) or set(s)!=SOURCE_KEYS: raise BriefError("source requires exactly id,title,url")
        sid=s["id"]
        if not isinstance(sid,str) or not re.fullmatch(r"S[0-9]{3}",sid) or sid in source_ids: raise BriefError("source IDs must be unique S001-style IDs")
        source_ids.add(sid); s["title"]=_text(s["title"],sid+".title",240)
        u=s["url"]
        if not isinstance(u,str) or len(u)>2048: raise BriefError(f"invalid URL for {sid}")
        p=urlparse(u)
        if p.scheme!="https" or not p.hostname or p.username or p.password or any(ord(ch)<32 or ch.isspace() or ch=="\\" for ch in u): raise BriefError(f"{sid} must use a clean HTTPS URL without embedded credentials")
    claim_ids=set()
    for c in d["claims"]:
        if not isinstance(c,dict) or set(c)!=CLAIM_KEYS: raise BriefError("claim requires exactly id,text,source_ids")
        cid=c["id"]
        if not isinstance(cid,str) or not re.fullmatch(r"C[0-9]{3}",cid) or cid in claim_ids: raise BriefError("claim IDs must be unique C001-style IDs")
        claim_ids.add(cid); c["text"]=_text(c["text"],cid+".text",500)
        refs=c["source_ids"]
        if not isinstance(refs,list) or not refs or len(refs)!=len(set(refs)) or any(x not in source_ids for x in refs): raise BriefError(f"{cid} must map to known source IDs")
        if c["text"].casefold() not in d["body_markdown"].casefold(): raise BriefError(f"{cid} claim text must appear verbatim in body_markdown")
    return d
def build_package(brief_path:Path,output_root:Path):
    d=load_brief(brief_path); target=output_root/d["content_id"]
    try: target.mkdir(parents=True,exist_ok=False)
    except FileExistsError as e: raise BriefError(f"refusing to overwrite {target}") from e
    by_id={s["id"]:s for s in d["sources"]}
    lines=[f"# {d['title']}","","**Status:** DRAFT — human review required",f"**Language:** {d['language']}  ",f"**Audience:** {d['audience']}  ",f"**Destination:** {d['destination']}","",d["summary"],"",d["body_markdown"],"","## Evidence map",""]
    if d["claims"]:
        for c in d["claims"]:
            refs=", ".join(f"[{sid}]({_markdown_url(by_id[sid]['url'])})" for sid in c["source_ids"])
            lines.append(f"- **{c['id']}** — {c['text']} (sources: {refs})")
    else: lines.append("- No externally sourced factual claims were declared.")
    lines.extend(["","## Sources",""])
    for s in d["sources"]: lines.append(f"- **{s['id']}** — [{_markdown_label(s['title'])}]({_markdown_url(s['url'])})")
    if not d["sources"]: lines.append("- No external sources supplied.")
    lines.extend(["","## Human review checklist","","- [ ] Verify factual claims against cited sources.","- [ ] Check source date, context, attribution and rights.","- [ ] Review language, links, SEO metadata and accessibility.","- [ ] Founder/editor approves final copy.","- [ ] Separately authorize publication if desired.","","*Generated as a draft. This artifact has not been published.*",""])
    article="\n".join(lines).encode()
    evidence={"schema_version":"1.0","content_id":d["content_id"],"status":"draft","human_review_required":True,"sources":d["sources"],"claims":d["claims"],"source_count":len(d["sources"]),"claim_count":len(d["claims"]),"network_requests_performed":0,"publication_performed":False}
    ev=(json.dumps(evidence,ensure_ascii=False,indent=2)+"\n").encode()
    (target/"article.md").write_bytes(article); (target/"evidence-manifest.json").write_bytes(ev)
    manifest={"schema_version":"1.0","content_id":d["content_id"],"title":d["title"],"slug":d["slug"],"destination":d["destination"],"status":"draft","human_review_required":True,"publication_performed":False,"files":{"article.md":{"sha256":hashlib.sha256(article).hexdigest(),"bytes":len(article)},"evidence-manifest.json":{"sha256":hashlib.sha256(ev).hexdigest(),"bytes":len(ev)}}}
    (target/"package-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    return manifest
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__); g=p.add_mutually_exclusive_group(required=True); g.add_argument("--brief",type=Path); g.add_argument("--all",action="store_true"); p.add_argument("--output-root",type=Path,default=Path("artifacts/headless-content")); a=p.parse_args(argv)
    try:
        paths=sorted(Path("content/briefs").glob("*.json")) if a.all else [a.brief]
        if not paths: raise BriefError("no content briefs found")
        results=[build_package(x,a.output_root) for x in paths]
        print(json.dumps({"status":"draft_packages_built","count":len(results),"packages":results},indent=2)); return 0
    except BriefError as e: print(f"CONTENT_PACKAGE_BLOCKED: {e}",file=sys.stderr); return 2
if __name__=="__main__": raise SystemExit(main())


def load_brief(path:Path):
    try: d=json.loads(path.read_text(encoding="utf-8"),object_pairs_hook=_pairs)
    except BriefError: raise
    except (OSError,UnicodeError,json.JSONDecodeError) as e: raise BriefError(f"invalid brief: {e}") from e
    if not isinstance(d,dict): raise BriefError("brief must be an object")
    if set(d)!=REQUIRED: raise BriefError(f"schema mismatch; missing={sorted(REQUIRED-set(d))}; extra={sorted(set(d)-REQUIRED)}")
    if d["schema_version"]!="1.0": raise BriefError("unsupported schema_version")
    if not isinstance(d["content_id"],str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,79}",d["content_id"]): raise BriefError("invalid content_id")
    if not isinstance(d["slug"],str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",d["slug"]): raise BriefError("invalid slug")
    if not isinstance(d["language"],str) or not re.fullmatch(r"[a-z]{2}(?:-[A-Z]{2})?",d["language"]): raise BriefError("invalid language locale")
    for f,n in (("title",180),("audience",240),("summary",500),("body_markdown",50000)): d[f]=_text(d[f],f,n)
    if d["destination"] not in {"blogger_draft","markdown_draft"}: raise BriefError("unsupported destination")
    if d["human_review_required"] is not True: raise BriefError("human review cannot be disabled")
    if d["publication_status"]!="draft": raise BriefError("only draft packages are supported")
    if not isinstance(d["sources"],list) or not isinstance(d["claims"],list): raise BriefError("sources and claims must be arrays")
    source_ids=set()
    for s in d["sources"]:
        if not isinstance(s,dict) or set(s)!=SOURCE_KEYS: raise BriefError("source requires exactly id,title,url")
        sid=s["id"]
        if not isinstance(sid,str) or not re.fullmatch(r"S[0-9]{3}",sid) or sid in source_ids: raise BriefError("source IDs must be unique S001-style IDs")
        source_ids.add(sid); s["title"]=_text(s["title"],sid+".title",240)
        u=s["url"]
        if not isinstance(u,str) or len(u)>2048: raise BriefError(f"invalid URL for {sid}")
        p=urlparse(u)
        if p.scheme!="https" or not p.hostname or p.username or p.password: raise BriefError(f"{sid} must use HTTPS without embedded credentials")
    claim_ids=set()
    for c in d["claims"]:
        if not isinstance(c,dict) or set(c)!=CLAIM_KEYS: raise BriefError("claim requires exactly id,text,source_ids")
        cid=c["id"]
        if not isinstance(cid,str) or not re.fullmatch(r"C[0-9]{3}",cid) or cid in claim_ids: raise BriefError("claim IDs must be unique C001-style IDs")
        claim_ids.add(cid); c["text"]=_text(c["text"],cid+".text",500)
        refs=c["source_ids"]
        if not isinstance(refs,list) or not refs or len(refs)!=len(set(refs)) or any(x not in source_ids for x in refs): raise BriefError(f"{cid} must map to known source IDs")
        if c["text"].casefold() not in d["body_markdown"].casefold(): raise BriefError(f"{cid} claim text must appear verbatim in body_markdown")
    return d
def build_package(brief_path:Path,output_root:Path):
    d=load_brief(brief_path); target=output_root/d["content_id"]
    try: target.mkdir(parents=True,exist_ok=False)
    except FileExistsError as e: raise BriefError(f"refusing to overwrite {target}") from e
    by_id={s["id"]:s for s in d["sources"]}
    lines=[f"# {d['title']}","","**Status:** DRAFT — human review required",f"**Language:** {d['language']}  ",f"**Audience:** {d['audience']}  ",f"**Destination:** {d['destination']}","",d["summary"],"",d["body_markdown"],"","## Evidence map",""]
    if d["claims"]:
        for c in d["claims"]:
            refs=", ".join(f"[{sid}]({by_id[sid]['url']})" for sid in c["source_ids"])
            lines.append(f"- **{c['id']}** — {c['text']} (sources: {refs})")
    else: lines.append("- No externally sourced factual claims were declared.")
    lines.extend(["","## Sources",""])
    for s in d["sources"]: lines.append(f"- **{s['id']}** — [{s['title']}]({s['url']})")
    if not d["sources"]: lines.append("- No external sources supplied.")
    lines.extend(["","## Human review checklist","","- [ ] Verify factual claims against cited sources.","- [ ] Check source date, context, attribution and rights.","- [ ] Review language, links, SEO metadata and accessibility.","- [ ] Founder/editor approves final copy.","- [ ] Separately authorize publication if desired.","","*Generated as a draft. This artifact has not been published.*",""])
    article="\n".join(lines).encode()
    evidence={"schema_version":"1.0","content_id":d["content_id"],"status":"draft","human_review_required":True,"sources":d["sources"],"claims":d["claims"],"source_count":len(d["sources"]),"claim_count":len(d["claims"]),"network_requests_performed":0,"publication_performed":False}
    ev=(json.dumps(evidence,ensure_ascii=False,indent=2)+"\n").encode()
    (target/"article.md").write_bytes(article); (target/"evidence-manifest.json").write_bytes(ev)
    manifest={"schema_version":"1.0","content_id":d["content_id"],"title":d["title"],"slug":d["slug"],"destination":d["destination"],"status":"draft","human_review_required":True,"publication_performed":False,"files":{"article.md":{"sha256":hashlib.sha256(article).hexdigest(),"bytes":len(article)},"evidence-manifest.json":{"sha256":hashlib.sha256(ev).hexdigest(),"bytes":len(ev)}}}
    (target/"package-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    return manifest
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__); g=p.add_mutually_exclusive_group(required=True); g.add_argument("--brief",type=Path); g.add_argument("--all",action="store_true"); p.add_argument("--output-root",type=Path,default=Path("artifacts/headless-content")); a=p.parse_args(argv)
    try:
        paths=sorted(Path("content/briefs").glob("*.json")) if a.all else [a.brief]
        if not paths: raise BriefError("no content briefs found")
        results=[build_package(x,a.output_root) for x in paths]
        print(json.dumps({"status":"draft_packages_built","count":len(results),"packages":results},indent=2)); return 0
    except BriefError as e: print(f"CONTENT_PACKAGE_BLOCKED: {e}",file=sys.stderr); return 2
if __name__=="__main__": raise SystemExit(main())
