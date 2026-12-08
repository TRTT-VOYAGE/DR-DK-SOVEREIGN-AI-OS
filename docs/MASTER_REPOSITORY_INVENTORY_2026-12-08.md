# Master Repository Inventory — 2026-12-08

**Status: PARTIAL INVENTORY / SOURCE METADATA VERIFIED; CODE AUDIT NOT YET COMPLETE**

## Scope and evidence

- Source: authenticated GitHub `list_repositories_by_affiliation(affiliation=owner)`, pages 0–2.
- Records returned: **251** repositories.
- All records were returned under the authenticated account's owner affiliation; the live metadata includes administrative permission for each listed repository.
- This is not a claim that every repository is original work. The listing endpoint did not expose fork, parent/upstream, license, default-branch SHA, Actions, PR, or code-tree metadata. Those fields remain **NOT VERIFIED** pending repository-by-repository audit.
- Public/private visibility, default branch, archived flag and size are from the live listing response.
- Role assignments are provisional, based on the known project map or repository name. Unknown repositories remain unclassified.
- No repository content was modified by this inventory operation except this documentation branch and file.

## Governance and reuse rules

1. Preserve every repository and its history; do not bulk-move, delete, overwrite, or merge repositories.
2. Before reuse, inspect fork/parent/upstream, license and notices, dependencies, secrets, security posture, build/test status, and maintenance.
3. Treat forks as upstream-dependent until license and divergence are checked. Do not copy code with unclear or incompatible rights.
4. Integrate through documented contracts/adapters; avoid coupling all repositories into one monolith.
5. Every code change uses a feature/docs branch and pull request. No direct main push.
6. No merge, deploy, publish, secret change, production setting change, or destructive operation without explicit owner approval.
7. Mark every result PASS / FAIL / NOT TESTED / BLOCKED. CI success is not proof of cross-repository runtime integration.
8. Keep paused projects in inventory-only status unless the owner explicitly lifts the pause. TRTT-WORLD-RACING remains a separately authorized exception.

## Target OS architecture

- **Control plane:** DR-DK Sovereign AI OS — identity, policies, registry, orchestration, audit and approvals.
- **Operator interface:** Diamond King Command Center — task intake, progress, approvals and evidence.
- **Execution plane:** repository-specific workflows and adapters, scoped to their own repositories.
- **Product plane:** independent SaaS, publishing, learning, utility and game products.
- **Memory plane:** append-only evidence log with source links and commit identifiers.
- **Safety boundary:** AI may inspect, plan, code on branches, test and open PRs; merge/deploy/publish and sensitive actions remain owner-gated.

## Repository inventory

| Repository | Default branch | Visibility | Archived | Size (KB) | Admin | Provisional role | Source / rights audit |
|---|---|---|---|---:|---|---|---|
| `ABU-TAHER` | main | public | No | 744 | Admin verified | Founder profile / public identity | Fork/upstream/license: NOT VERIFIED |
| `AFFiNE` | canary | public | No | 465482 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `agency-agents` | main | public | No | 5343 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `agent-browser` | main | public | No | 42630 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `agent_skills` | master | public | No | 4 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `analytics` | master | public | No | 46 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `angular` | main | public | No | 676945 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `ant-design` | master | public | No | 282583 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `AntennaPod` | develop | public | No | 118473 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `app-store-compliance` | main | public | No | 1993 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `ARTEX` | main | public | No | 17666 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `assembly-and-c` | master | public | No | 48 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `astro-paper` | main | public | No | 9683 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `auto-registrar` | master | public | No | 41588 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `autoclip` | main | public | No | 113200 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `AutoGPT` | master | public | No | 687282 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `avatar-service` | master | public | No | 2 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `AvaTax-Calc-REST-PHP` | master | public | No | 249 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `awesome` | main | public | No | 1566 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `awesome-cheatsheet` | master | public | No | 9398 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `awesome-python` | master | public | No | 7083 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `awesome-travel-blogging` | main | public | No | 40 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `barebones` | master | public | No | 163 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `bb-cli` | main | public | No | 118 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `bengalgram-ai-automation` | main | public | No | 1054 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `billboard.js` | master | public | No | 241005 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `bitcoin` | master | public | No | 334074 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `bootstrap` | main | public | No | 332944 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `BPB-Worker-Panel` | main | public | No | 66261 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `build-your-own-x` | master | public | No | 1182 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `c-note` | master | public | No | 116 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `C4-PlantUML` | master | public | No | 8211 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `caprover` | master | public | No | 47322 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Casper` | master | public | No | 1091 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `casper-gah` | master | public | No | 60 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `casper-startup-next-door` | master | public | No | 66 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `cgm-remote-monitor` | master | public | No | 59791 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Claude-BugHunter` | main | public | No | 5024 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `claude-code-action` | main | public | No | 3657 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `claude-cookbooks` | main | public | No | 231699 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `claude-mem` | main | public | No | 969033 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `claude-plugins-official` | main | public | No | 22533 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `claw-code` | main | public | No | 26848 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `cli` | trunk | public | No | 75114 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `CLI-Anything` | main | public | No | 42161 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `cluster-api` | main | public | No | 244738 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `code-catalog-python` | master | public | No | 33531 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `codex-autorunner` | main | public | No | 25722 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `coding-interview-university` | main | public | No | 24629 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `COMP3206MachineLearningLabs` | master | public | No | 202 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `Complete-Python-3-Bootcamp` | master | public | No | 52492 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `computer-science-flash-cards` | main | public | No | 464 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `convert2mermaid` | main | public | No | 575 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `core` | dev | public | No | 954789 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `courses` | master | public | No | 1083379 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `cpp-experiments` | master | public | No | 3 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `cpp-practice` | master | public | No | 23 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `cpython` | main | public | No | 920593 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `CS-Notes` | master | public | No | 260298 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `css-exercises` | main | public | No | 7242 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `daily_stock_analysis` | main | public | No | 125221 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `datasharing` | master | public | No | 590 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `deepseek-harness` | master | public | No | 424393 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `DeepTutor` | main | public | No | 286299 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `DefinitelyTyped` | master | public | No | 837583 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `deno` | main | public | No | 259986 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `developer-roadmap` | master | public | No | 365728 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `diagram-design` | main | public | No | 40629 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `DietPi` | dev | public | No | 155581 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `digraph-degree-distribution` | master | public | No | 1 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `dio-lab-open-source` | main | public | No | 4651134 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `django` | main | public | No | 285114 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `DK-IDEAS-GODOWN` | main | private | No | 6480 | Admin verified | Private ideas backlog | Fork/upstream/license: NOT VERIFIED |
| `DO180-apps` | master | public | No | 224 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `docker-ghost-template` | master | public | No | 32 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `docker-nuke` | master | public | No | 1 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `docs` | main | public | No | 2375932 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `dotfiles` | master | public | No | 227 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `DR-DK-SAAS-NEW` | main | public | No | 645 | Admin verified | SaaS product factory | Fork/upstream/license: NOT VERIFIED |
| `DR-DK-SOVEREIGN-AI-OS` | main | public | No | 6172 | Admin verified | OS Core / governance / registry / memory | Fork/upstream/license: NOT VERIFIED |
| `dsh-our-free-model` | main | public | No | 329785 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `ECC` | main | public | No | 64285 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `edgetunnel` | main | public | No | 9032 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `element-bend-libs` | main | public | No | 301 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `enums` | master | public | No | 54 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `ExData_Plotting1` | master | public | No | 61643 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `financial-services` | main | public | No | 936 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `firecrawl` | main | public | No | 196088 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `flirextractor` | master | public | No | 1365 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `flutter` | master | public | No | 473421 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `flutter_login_ui` | master | public | No | 144 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `framework` | 13.x | public | No | 109897 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `free-nextjs-admin-dashboard` | main | public | No | 17692 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `free-programming-books` | main | public | No | 22475 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `free-programming-books-zh_CN` | main | public | No | 1168 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `freeCodeCamp` | main | public | No | 586499 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `freeradius-server` | master | public | No | 182809 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `gatherpress` | develop | public | No | 99177 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `generative-ai-for-beginners` | main | public | No | 6650942 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `genomic-read-matching` | master | public | No | 1 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Ghost-Downloader-3` | main | public | No | 101258 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `git` | master | public | No | 311394 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `github-readme-stats` | master | public | No | 7982 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `gitignore` | main | public | No | 3284 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `hallmark` | main | public | No | 233523 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `herb` | main | public | No | 130726 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `hermes-agent` | main | public | No | 1571362 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `HTMLpaper` | master | public | No | 3264 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `immers` | master | public | No | 4530 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `impeccable` | main | public | No | 932148 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `instagram-agent-skill` | main | public | No | 75 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `ipaddr` | master | public | No | 254 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `IPSender` | master | public | No | 13 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `it-cert-automation-practice` | master | public | No | 16 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `JavaGuide` | main | public | No | 183870 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `javascript-algorithms` | master | public | No | 14964 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `javascript-exercises` | main | public | No | 5766 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `JavaScript30` | master | public | No | 46998 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `jbbmo-Introduction-to-Git-and-GitHub` | master | public | No | 15 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `jekyll-now` | master | public | No | 8406 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `kickstart.nvim` | master | public | No | 991 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `kubernetes` | master | public | No | 1568298 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `kubevirt` | main | public | No | 391408 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `last30days-skill` | main | public | No | 59787 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `lecture-reference` | master | public | No | 30 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `LibreTV` | main | public | No | 4355 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `linkedom` | main | public | No | 3474 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `linux` | master | public | No | 6480850 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `llm-usage-bar` | main | public | No | 2105 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `lubanovic-python` | master | public | No | 8 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `machine-learning` | master | public | No | 8064 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `machine-learning-for-software-engineers` | master | public | No | 104 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `magpie` | main | public | No | 418821 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `mall` | master | public | No | 58744 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `markdown-core` | master | public | No | 12603 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `material-ui` | master | public | No | 750394 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `mermaid` | develop | public | No | 285200 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `mermaid-v13` | mermaid-v13 | public | No | 288328 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `minimind` | master | public | No | 39574 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `models` | master | public | No | 660062 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `MoonTV` | main | public | No | 25490 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `n8n` | master | public | No | 902755 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `nanoclaw` | main | public | No | 10084 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `newspaper-bot-tg` | main | public | No | 2003 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `next.js` | canary | public | No | 2648779 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `NextChat` | main | public | No | 23969 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `nginx` | master | public | No | 77028 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `node` | main | public | No | 1707865 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `octocat.github.io` | master | public | No | 335 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `odoo` | 20.0 | public | No | 18627735 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `ollama` | main | public | No | 98277 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `open-design` | main | public | No | 3662408 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `openclaw` | main | public | No | 18304693 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `opencode` | dev | public | No | 778133 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `opencv` | 5.x | public | No | 573814 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `OpenMausBot` | main | public | No | 680673 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `opensre` | main | public | No | 199957 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `openvino` | master | public | No | 1057207 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `paperclip` | master | public | No | 596031 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `patchwork` | gh-pages | public | No | 192800 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `plannotator` | main | public | No | 445700 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `plugins` | main | public | No | 19390 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `pm-slop` | main | public | No | 757 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `posthog-js` | main | public | No | 147410 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `practice-c` | master | public | No | 76 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `practice-cpp` | master | public | No | 694 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `practice-go` | master | public | No | 1103 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `practice-python` | master | public | No | 389 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `Premium-blogger-templates` | main | public | No | 4492 | Admin verified | Web / publishing candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `pretender` | master | public | No | 84 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `prettier` | main | public | No | 185498 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Private-Algorithm-Free-Utility-Hub` | main | public | No | 0 | Admin verified | Bangla-first utility product | Fork/upstream/license: NOT VERIFIED |
| `ProgrammingAssignment2` | master | public | No | 6670 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `project-based-learning` | master | public | No | 475 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `prompt-eng-interactive-tutorial` | master | public | No | 5685 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `proot-distro` | master | public | No | 7514 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `public-apis` | master | public | No | 20206 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `pwt` | main | public | No | 16105 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Python` | master | public | No | 18385 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `Python-100-Days` | master | public | No | 405586 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `pytorch` | main | public | No | 1735800 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `qmk_firmware` | master | public | No | 545240 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `rails` | main | public | No | 296716 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `rails-jsdom` | main | public | No | 291 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `rea` | main | public | No | 236957 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `react` | main | public | No | 1157267 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `reactionview` | main | public | No | 818 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `register` | main | public | No | 360389 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `remark-mermaid-dataurl` | master | public | No | 3551 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `RepData_PeerAssessment1` | master | public | No | 29349 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `roundhouse` | main | public | No | 38331 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `saas-starter` | main | public | No | 403 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `scikit-learn` | main | public | No | 188404 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `ScrewFast` | main | public | No | 11453 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `security-audit-skill` | main | public | No | 143 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `sentiment-classifier-service` | master | public | No | 4 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `sherlock` | master | public | No | 19108 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `simple-java-maven-app` | master | public | No | 135 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `skills` | main | public | No | 5542 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `SmartThingsPublic` | master | public | No | 21066 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `solid_cable` | main | public | No | 12408 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `SoulPlayer` | main | public | No | 233116 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `spark` | master | public | No | 658592 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `spring-boot` | main | public | No | 227502 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `spring-framework` | main | public | No | 253728 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `spring-petclinic` | main | public | No | 11005 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `stable-diffusion-webui` | master | public | No | 36552 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `startbootstrap-agency` | master | public | No | 33686 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `stimulus` | main | public | No | 4397 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `stitch-skills` | main | public | No | 297 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `superpowers` | main | public | No | 8382 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `swot` | master | public | No | 2540 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `system-design-primer` | master | public | No | 11273 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `system-prompts-and-models-of-ai-tools` | main | public | No | 1725 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `t3code` | main | public | No | 1098681 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `tailwind-nextjs-starter-blog` | main | public | No | 9802 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `tailwindcss` | main | public | No | 114750 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `tauri` | dev | public | No | 114343 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `tenancy` | master | public | No | 4132 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `tensorflow` | master | public | No | 1452615 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `termux-app` | master | public | No | 5292 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `termux-boot` | master | public | No | 295 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `termux-packages` | master | public | No | 119158 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `termux-tools` | master | public | No | 468 | Admin verified | Tool / automation candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `termux.github.io` | master | public | No | 1942 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `text-to-diagram-site` | master | public | No | 4806 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `The-Rules` | main | public | No | 15 | Admin verified | Owner principles / governance reference | Fork/upstream/license: NOT VERIFIED |
| `three.js` | dev | public | No | 1708674 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `transformers` | main | public | No | 583019 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-50-Projects` | master | public | No | 482 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-AI-Apps` | main | public | No | 222950 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `Trtt-frok-from-skill` | main | public | No | 2455 | Admin verified | AI / agent candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `TRTT-GSTACK` | main | public | No | 297970 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-LANGCHIAN` | master | public | No | 551003 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-OS` | master | public | No | 107 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-Python-100` | main | public | No | 15 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-README` | main | public | No | 215 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-VOYAGE-ALL-BACK-UP` | main | private | No | 39 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-` | main | public | No | 2713 | Admin verified | Command & control interface | Fork/upstream/license: NOT VERIFIED |
| `TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT` | main | private | No | 125 | Admin verified | Private vault / recovery records | Fork/upstream/license: NOT VERIFIED |
| `TRTT-VOYAGE-GIT-ALL-BACK-UP-FIVE` | main | private | No | 0 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-` | main | public | No | 851 | Admin verified | Learning / documentation | Fork/upstream/license: NOT VERIFIED |
| `TRTT-Voyage-Publishing-Website` | main | public | No | 4638 | Admin verified | Publishing / content / affiliate workflows | Fork/upstream/license: NOT VERIFIED |
| `tutorials` | master | public | No | 133557 | Admin verified | Learning / reference candidate — inspect source | Fork/upstream/license: NOT VERIFIED |
| `undici` | main | public | No | 19172 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `varar` | main | public | No | 17443 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `vscode` | main | public | No | 1809283 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `vue` | main | public | No | 32152 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `vue-element-admin` | master | public | No | 15433 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `websites` | master | public | No | 4247 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |
| `You-Dont-Know-JS` | 2nd-ed | public | No | 15294 | Admin verified | Unclassified — inspect source before assigning | Fork/upstream/license: NOT VERIFIED |

## Required next audit fields

For each repository, record: `fork`, `parent.full_name`, `source.full_name`, `license.spdx_id`, `default_branch_head_sha`, `languages`, `topics`, `last_commit_date`, `open_pr_count`, `workflow_status`, `test_commands`, `secret_scan_status`, `dependency_status`, `reuse_decision`, `OS_adapter_contract`, `integration_test_evidence`.

## Readiness rule

Do not assign integration-readiness from repository name, size, or ownership alone. Score only after evidence exists for ownership, source/license review, core artifact, automated validation, PR governance, and a verified end-to-end integration test. Until then: **NOT SCORED / NOT INTEGRATED**.

## Pilot sequence

1. DR-DK Sovereign AI OS — registry and governance contracts.
2. Diamond King Command Center — human-facing task and approval interface.
3. Private Algorithm Free Utility Hub — bounded product integration and QA adapter.
4. Publishing Website — content workflow adapter after existing PR/deployment state is rechecked.
5. Expand only after pilot integration tests pass and paused-project boundaries are respected.

---
Generated from live authenticated GitHub owner-affiliation listing on 2026-12-08. This inventory is a starting point for source/license/code audit, not a certification of repository contents.
