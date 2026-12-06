# OS-AI-তে ৩০টি Godown Resource কী কাজে লাগবে — বাংলা ব্যবহার মানচিত্র

**Project:** DR-TRTT-OPS-001  
**Registry:** `registry/godown-resource-usage-map.json`  
**Router:** `scripts/godown_resource_router.py`  
**Execution status:** সব ৩০টি resource-এর runtime HOLD; এই release-এ reference routing ও capability discovery সক্রিয় করা হয়েছে, upstream source code চালানো বা কপি করা হয়নি।

## এখন OS-AI-তে বাস্তবে কী যোগ হয়েছে

1. **৩০টি source commit pin:** প্রতিটি source repository-এর নির্দিষ্ট 40-character commit SHA usage map-এ রাখা হয়েছে, যাতে পরে কোন revision যাচাই করা হয়েছে তা বোঝা যায়।
2. **বাংলা capability map:** প্রতিটি resource-এর নাম, কাজ, category, keyword, source link, license metadata, language evidence ও integration mode রাখা হয়েছে।
3. **Task router:** বাংলা বা ইংরেজিতে কাজ লিখলে প্রাসঙ্গিক resource reference খুঁজে দেয়।
4. **Fail-closed boundary:** কোনো resource execute, install, deploy, publish বা code transfer করে না। প্রতিটি result-এ `execution_allowed=false` এবং `execution_status=HOLD` থাকে।
5. **Rights blocker:** missing license, proprietary, commercial terms বা specialist review প্রয়োজন এমন resource আলাদা blocked হিসেবে দেখায়।

## ৩০টি resource-এর ব্যবহার

| # | Repository / resource | OS-AI-তে নির্ধারিত ব্যবহার | ভাষা / license evidence | বর্তমান অবস্থা |
|---:|---|---|---|---|
| 1 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | মূল governance, registry, task routing ও evidence memory | HTML · NOASSERTION | Self-reference; runtime HOLD |
| 2 | [Command Center](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | Owner dashboard, trigger ও approval surface | HTML · NOASSERTION | Integration contract; HOLD |
| 3 | [Private Vault](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | Owner-only memory/backup reference; private data আলাদা থাকবে | Python · NOASSERTION | Proprietary boundary; blocked |
| 4 | [Publishing Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Blog/content handoff ও editorial publishing destination | HTML · NOASSERTION | Integration contract; HOLD |
| 5 | [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | SaaS, free tools ও calculator catalogue reference | HTML · NOASSERTION | Integration contract; HOLD |
| 6 | [Premium-blogger-templates](https://github.com/TRTT-VOYAGE/Premium-blogger-templates) | Blogger theme/layout reference | ভাষা যাচাই বাকি · license পাওয়া যায়নি | License blocker |
| 7 | [firecrawl](https://github.com/TRTT-VOYAGE/firecrawl) | Public web extraction ও research ingestion | ভাষা যাচাই বাকি · AGPL-3.0 | Legal isolation review |
| 8 | [last30days-skill](https://github.com/TRTT-VOYAGE/last30days-skill) | সাম্প্রতিক web/social trend ও evidence brief | ভাষা যাচাই বাকি · MIT | Adapter review; HOLD |
| 9 | [agent-browser](https://github.com/TRTT-VOYAGE/agent-browser) | Isolated browser automation/testing worker | ভাষা যাচাই বাকি · Apache-2.0 | Sandbox/security review |
| 10 | [n8n](https://github.com/TRTT-VOYAGE/n8n) | Workflow/webhook automation reference | ভাষা যাচাই বাকি · Fair-code terms | Commercial terms blocker |
| 11 | [openclaw](https://github.com/TRTT-VOYAGE/openclaw) | Isolated tool-using agent runtime reference | ভাষা যাচাই বাকি · MIT | Rebase/security review |
| 12 | [superpowers](https://github.com/TRTT-VOYAGE/superpowers) | Planning, TDD, task breakdown ও code-review skill patterns | ভাষা যাচাই বাকি · MIT | Process review; HOLD |
| 13 | [plugins](https://github.com/TRTT-VOYAGE/plugins) | Plugin/extension schema reference | ভাষা যাচাই বাকি · license যাচাই হয়নি | License blocker |
| 14 | [diagram-design](https://github.com/TRTT-VOYAGE/diagram-design) | Architecture ও workflow diagram তৈরির pattern | ভাষা যাচাই বাকি · MIT | Adapter review; HOLD |
| 15 | [stitch-skills](https://github.com/TRTT-VOYAGE/stitch-skills) | UI design ও design-to-code skill reference | ভাষা যাচাই বাকি · Apache-2.0 | Duplicate copy নয়; source reference |
| 16 | [opensre](https://github.com/TRTT-VOYAGE/opensre) | CI/CD reliability ও incident diagnosis helper | ভাষা যাচাই বাকি · Apache-2.0 | SRE/security review |
| 17 | [nginx](https://github.com/TRTT-VOYAGE/nginx) | Reverse proxy, TLS ও server configuration reference | ভাষা যাচাই বাকি · BSD-2-Clause | Config reference only |
| 18 | [security-audit-skill](https://github.com/TRTT-VOYAGE/security-audit-skill) | Code security audit ও machine-readable finding | ভাষা যাচাই বাকি · MIT | Duplicate source reference; HOLD |
| 19 | [CLI-Anything](https://github.com/TRTT-VOYAGE/CLI-Anything) | Software-কে agent-callable CLI interface-এ আনার pattern | ভাষা যাচাই বাকি · Apache-2.0 | Sandboxed adapter review |
| 20 | [openvino](https://github.com/TRTT-VOYAGE/openvino) | Optional isolated AI inference/optimization runtime | ভাষা যাচাই বাকি · Apache-2.0 | Hardware/model benchmark দরকার |
| 21 | [autoclip](https://github.com/TRTT-VOYAGE/autoclip) | Long video থেকে short clip/subtitle draft | ভাষা যাচাই বাকি · MIT | Optional media worker review |
| 22 | [t3code](https://github.com/TRTT-VOYAGE/t3code) | Phone/desktop থেকে coding-agent workspace reference | ভাষা যাচাই বাকি · MIT | Rebase; reference only |
| 23 | [claude-mem](https://github.com/TRTT-VOYAGE/claude-mem) | Agent session context memory pattern | ভাষা যাচাই বাকি · Apache-2.0 | Privacy/retention review |
| 24 | [plannotator](https://github.com/TRTT-VOYAGE/plannotator) | Plan/code annotation ও Owner approval UI pattern | ভাষা যাচাই বাকি · Apache-2.0 | Approval adapter review |
| 25 | [DeepTutor](https://github.com/TRTT-VOYAGE/DeepTutor) | Knowledge retrieval ও guided learning | ভাষা যাচাই বাকি · Apache-2.0 | Knowledge adapter review |
| 26 | [impeccable](https://github.com/TRTT-VOYAGE/impeccable) | UI polish, critique ও accessibility design guidance | ভাষা যাচাই বাকি · Apache-2.0 | Guideline reference |
| 27 | [gatherpress](https://github.com/TRTT-VOYAGE/gatherpress) | Event/community CMS reference | ভাষা যাচাই বাকি · GPL-2.0 | GPL/plugin compatibility review |
| 28 | [minimind](https://github.com/TRTT-VOYAGE/minimind) | Small language model training/research | ভাষা যাচাই বাকি · Apache-2.0 | Research only; production নয় |
| 29 | [OpenMausBot](https://github.com/TRTT-VOYAGE/OpenMausBot) | Sandboxed bot/VM agent research | ভাষা যাচাই বাকি · Apache-2.0 | Attribution/security review |
| 30 | [instagram-agent-skill](https://github.com/TRTT-VOYAGE/instagram-agent-skill) | Instagram research, caption ও Reels content preparation | ভাষা যাচাই বাকি · MIT | Source reference; posting disabled |

## ব্যবহার পরীক্ষা করার command

Repository root থেকে:

```bash
python scripts/godown_resource_router.py --query "ওয়েব রিসার্চ ও সাম্প্রতিক খবর"
python scripts/godown_resource_router.py --query "ভিডিও ক্লিপ এবং সাবটাইটেল"
python scripts/godown_resource_router.py --query "security audit vulnerability"
python scripts/godown_resource_router.py --query "Instagram caption"
python scripts/godown_resource_router.py --query "workflow automation" --json
```

Router কেবল প্রাসঙ্গিক module ও তার review state দেখায়। এটি source project চালায় না।

## এখনো যা করা হয়নি

- ৩০টি source repository-এর full dependency/SBOM, workflow, secret-handling ও security audit সম্পূর্ণ হয়নি।
- পাঁচটি first-party repo-র HTML/Python language metadata পাওয়া গেছে; বাকি source repo-গুলোর primary language GitHub metadata থেকে ফেরত আসেনি। তাই অনুমান করে ভাষা লেখা হয়নি; source-tree language audit বাকি।
- Firecrawl (AGPL), GatherPress (GPL), n8n fair-code terms, missing-license repository এবং Private Vault-এর rights review বাকি।
- কোনো external runtime, credential, service endpoint, browser action, publishing, social post বা production deployment চালু করা হয়নি।
- সব ৩০টি resource এখনও `HOLD / NOT_TRANSFERRED`; per-resource Owner approval ছাড়া source code transfer/execute করা যাবে না।

**সত্য অবস্থা:** OS-AI এখন ৩০টি resource-কে source-SHA-pinned, বাংলা-ব্যাখ্যাসহ searchable task-routing catalogue হিসেবে ব্যবহার করতে পারে। এটি ৩০টি upstream software-কে live runtime-এ integrate করার দাবি নয়।
