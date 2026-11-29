# DR-DK Sovereign Repository Registry

**Purpose:** Integrate independently maintained repositories into the DR-DK SOVEREIGN AI OS without flattening codebases, rewriting history, transferring ownership, or removing upstream attribution.

**Inventory snapshot:** 2026-11-30. Source: GitHub repository search query `fork:true user:TRTT-VOYAGE`, pages 1–2. Returned **194 fork repositories**. The authenticated connector reported `push: true` for all 194 results at inventory time. This is a permission snapshot, not a guarantee of future access.

## Integration contract

1. Each repository remains an independent codebase with its own issues, releases, branches, and Git history.
2. DR-DK OS is the governance and coordination layer; it does not absorb or replace upstream repositories.
3. Preserve upstream owner, source URL, licence, copyright notices, and attribution.
4. Do not change default-branch READMEs or project code as part of this registry integration.
5. Any future repository-level changes must use a dedicated `feature/*` branch and Pull Request, with tests/read-back before owner review.
6. Classify each repository by purpose, upstream identity, licence, activity, and TRTT relevance before enabling automation or branding.
7. Do not sync upstream blindly; review conflicts and security changes first.
8. This registry records the fork inventory and access snapshot. It does not claim that all 194 projects have completed individual technical, licence, or upstream-parent audits.

## Fork inventory

| # | Repository | Default branch | Push access at snapshot |
|---:|---|---|---|
| 1 | [opencv](https://github.com/TRTT-VOYAGE/opencv) | `5.x` | Confirmed |
| 2 | [free-programming-books](https://github.com/TRTT-VOYAGE/free-programming-books) | `main` | Confirmed |
| 3 | [project-based-learning](https://github.com/TRTT-VOYAGE/project-based-learning) | `master` | Confirmed |
| 4 | [computer-science-flash-cards](https://github.com/TRTT-VOYAGE/computer-science-flash-cards) | `main` | Confirmed |
| 5 | [code-catalog-python](https://github.com/TRTT-VOYAGE/code-catalog-python) | `master` | Confirmed |
| 6 | [CS-Notes](https://github.com/TRTT-VOYAGE/CS-Notes) | `master` | Confirmed |
| 7 | [Python](https://github.com/TRTT-VOYAGE/Python) | `master` | Confirmed |
| 8 | [javascript-algorithms](https://github.com/TRTT-VOYAGE/javascript-algorithms) | `master` | Confirmed |
| 9 | [pytorch](https://github.com/TRTT-VOYAGE/pytorch) | `main` | Confirmed |
| 10 | [courses](https://github.com/TRTT-VOYAGE/courses) | `master` | Confirmed |
| 11 | [opensre](https://github.com/TRTT-VOYAGE/opensre) | `main` | Confirmed |
| 12 | [instagram-agent-skill](https://github.com/TRTT-VOYAGE/instagram-agent-skill) | `main` | Confirmed |
| 13 | [stitch-skills](https://github.com/TRTT-VOYAGE/stitch-skills) | `main` | Confirmed |
| 14 | [diagram-design](https://github.com/TRTT-VOYAGE/diagram-design) | `main` | Confirmed |
| 15 | [posthog-js](https://github.com/TRTT-VOYAGE/posthog-js) | `main` | Confirmed |
| 16 | [gitignore](https://github.com/TRTT-VOYAGE/gitignore) | `main` | Confirmed |
| 17 | [bootstrap](https://github.com/TRTT-VOYAGE/bootstrap) | `main` | Confirmed |
| 18 | [awesome-python](https://github.com/TRTT-VOYAGE/awesome-python) | `master` | Confirmed |
| 19 | [Python-100-Days](https://github.com/TRTT-VOYAGE/Python-100-Days) | `master` | Confirmed |
| 20 | [spring-framework](https://github.com/TRTT-VOYAGE/spring-framework) | `main` | Confirmed |
| 21 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | `main` | Confirmed |
| 22 | [ARTEX](https://github.com/TRTT-VOYAGE/ARTEX) | `main` | Confirmed |
| 23 | [You-Dont-Know-JS](https://github.com/TRTT-VOYAGE/You-Dont-Know-JS) | `2nd-ed` | Confirmed |
| 24 | [Trtt-frok-from-skill](https://github.com/TRTT-VOYAGE/Trtt-frok-from-skill) | `main` | Confirmed |
| 25 | [github-readme-stats](https://github.com/TRTT-VOYAGE/github-readme-stats) | `master` | Confirmed |
| 26 | [swot](https://github.com/TRTT-VOYAGE/swot) | `master` | Confirmed |
| 27 | [TRTT-VOYAGE-DIAMOND-KING---TRTT-MAGIC-HTML](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING---TRTT-MAGIC-HTML) | `main` | Confirmed |
| 28 | [nginx](https://github.com/TRTT-VOYAGE/nginx) | `master` | Confirmed |
| 29 | [AFFiNE](https://github.com/TRTT-VOYAGE/AFFiNE) | `canary` | Confirmed |
| 30 | [odoo](https://github.com/TRTT-VOYAGE/odoo) | `20.0` | Confirmed |
| 31 | [agency-agents](https://github.com/TRTT-VOYAGE/agency-agents) | `main` | Confirmed |
| 32 | [AvaTax-Calc-REST-PHP](https://github.com/TRTT-VOYAGE/AvaTax-Calc-REST-PHP) | `master` | Confirmed |
| 33 | [register](https://github.com/TRTT-VOYAGE/register) | `main` | Confirmed |
| 34 | [TRTT-VOYAGE-GIT-ALL-BACK-UP-TWO](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-GIT-ALL-BACK-UP-TWO) | `main` | Confirmed |
| 35 | [minimind](https://github.com/TRTT-VOYAGE/minimind) | `master` | Confirmed |
| 36 | [kickstart.nvim](https://github.com/TRTT-VOYAGE/kickstart.nvim) | `master` | Confirmed |
| 37 | [patchwork](https://github.com/TRTT-VOYAGE/patchwork) | `gh-pages` | Confirmed |
| 38 | [core](https://github.com/TRTT-VOYAGE/core) | `dev` | Confirmed |
| 39 | [MoonTV](https://github.com/TRTT-VOYAGE/MoonTV) | `main` | Confirmed |
| 40 | [jbbmo-Introduction-to-Git-and-GitHub](https://github.com/TRTT-VOYAGE/jbbmo-Introduction-to-Git-and-GitHub) | `master` | Confirmed |
| 41 | [langchain](https://github.com/TRTT-VOYAGE/langchain) | `master` | Confirmed |
| 42 | [TRTT-VOYAGE-RISE-FROM-ASHES-STUDIO](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-RISE-FROM-ASHES-STUDIO) | `main` | Confirmed |
| 43 | [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | `main` | Confirmed |
| 44 | [CLI-Anything](https://github.com/TRTT-VOYAGE/CLI-Anything) | `main` | Confirmed |
| 45 | [cluster-api](https://github.com/TRTT-VOYAGE/cluster-api) | `main` | Confirmed |
| 46 | [edgetunnel](https://github.com/TRTT-VOYAGE/edgetunnel) | `main` | Confirmed |
| 47 | [LibreTV](https://github.com/TRTT-VOYAGE/LibreTV) | `main` | Confirmed |
| 48 | [Travelpayout](https://github.com/TRTT-VOYAGE/Travelpayout) | `main` | Confirmed |
| 49 | [AntennaPod](https://github.com/TRTT-VOYAGE/AntennaPod) | `develop` | Confirmed |
| 50 | [DeepTutor](https://github.com/TRTT-VOYAGE/DeepTutor) | `main` | Confirmed |
| 51 | [sherlock](https://github.com/TRTT-VOYAGE/sherlock) | `master` | Confirmed |
| 52 | [ant-design](https://github.com/TRTT-VOYAGE/ant-design) | `master` | Confirmed |
| 53 | [next.js](https://github.com/TRTT-VOYAGE/next.js) | `canary` | Confirmed |
| 54 | [stable-diffusion-webui](https://github.com/TRTT-VOYAGE/stable-diffusion-webui) | `master` | Confirmed |
| 55 | [BPB-Worker-Panel](https://github.com/TRTT-VOYAGE/BPB-Worker-Panel) | `main` | Confirmed |
| 56 | [machine-learning](https://github.com/TRTT-VOYAGE/machine-learning) | `master` | Confirmed |
| 57 | [analytics](https://github.com/TRTT-VOYAGE/analytics) | `master` | Confirmed |
| 58 | [Premium-blogger-templates](https://github.com/TRTT-VOYAGE/Premium-blogger-templates) | `main` | Confirmed |
| 59 | [javascript-exercises](https://github.com/TRTT-VOYAGE/javascript-exercises) | `main` | Confirmed |
| 60 | [skills](https://github.com/TRTT-VOYAGE/skills) | `main` | Confirmed |
| 61 | [magpie](https://github.com/TRTT-VOYAGE/magpie) | `main` | Confirmed |
| 62 | [machine-learning-for-software-engineers](https://github.com/TRTT-VOYAGE/machine-learning-for-software-engineers) | `master` | Confirmed |
| 63 | [cpp-experiments](https://github.com/TRTT-VOYAGE/cpp-experiments) | `master` | Confirmed |
| 64 | [awesome](https://github.com/TRTT-VOYAGE/awesome) | `main` | Confirmed |
| 65 | [JavaScript30](https://github.com/TRTT-VOYAGE/JavaScript30) | `master` | Confirmed |
| 66 | [hallmark](https://github.com/TRTT-VOYAGE/hallmark) | `main` | Confirmed |
| 67 | [DietPi](https://github.com/TRTT-VOYAGE/DietPi) | `dev` | Confirmed |
| 68 | [practice-cpp](https://github.com/TRTT-VOYAGE/practice-cpp) | `master` | Confirmed |
| 69 | [octocat.github.io](https://github.com/TRTT-VOYAGE/octocat.github.io) | `master` | Confirmed |
| 70 | [security-audit-skill](https://github.com/TRTT-VOYAGE/security-audit-skill) | `main` | Confirmed |
| 71 | [node](https://github.com/TRTT-VOYAGE/node) | `main` | Confirmed |
| 72 | [ollama](https://github.com/TRTT-VOYAGE/ollama) | `main` | Confirmed |
| 73 | [TRTT-VOYAGE-AFFILIATE-COMPASS](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-AFFILIATE-COMPASS) | `main` | Confirmed |
| 74 | [TRTT-VOYAGE-BLOGGER-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-BLOGGER-BACK-UP) | `main` | Confirmed |
| 75 | [c-note](https://github.com/TRTT-VOYAGE/c-note) | `master` | Confirmed |
| 76 | [cgm-remote-monitor](https://github.com/TRTT-VOYAGE/cgm-remote-monitor) | `master` | Confirmed |
| 77 | [vue-element-admin](https://github.com/TRTT-VOYAGE/vue-element-admin) | `master` | Confirmed |
| 78 | [django](https://github.com/TRTT-VOYAGE/django) | `main` | Confirmed |
| 79 | [system-design-primer](https://github.com/TRTT-VOYAGE/system-design-primer) | `master` | Confirmed |
| 80 | [plannotator](https://github.com/TRTT-VOYAGE/plannotator) | `main` | Confirmed |
| 81 | [freeradius-server](https://github.com/TRTT-VOYAGE/freeradius-server) | `master` | Confirmed |
| 82 | [firecrawl](https://github.com/TRTT-VOYAGE/firecrawl) | `main` | Confirmed |
| 83 | [scikit-learn](https://github.com/TRTT-VOYAGE/scikit-learn) | `main` | Confirmed |
| 84 | [material-ui](https://github.com/TRTT-VOYAGE/material-ui) | `master` | Confirmed |
| 85 | [TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER](https://github.com/TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER) | `main` | Confirmed |
| 86 | [TRTT-VOYAGE-SMART-INVOICE-SAAS](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-SMART-INVOICE-SAAS) | `main` | Confirmed |
| 87 | [openvino](https://github.com/TRTT-VOYAGE/openvino) | `master` | Confirmed |
| 88 | [NextChat](https://github.com/TRTT-VOYAGE/NextChat) | `main` | Confirmed |
| 89 | [coding-interview-university](https://github.com/TRTT-VOYAGE/coding-interview-university) | `main` | Confirmed |
| 90 | [claw-code](https://github.com/TRTT-VOYAGE/claw-code) | `main` | Confirmed |
| 91 | [vue](https://github.com/TRTT-VOYAGE/vue) | `main` | Confirmed |
| 92 | [TRTT-VOYAGE-AI](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-AI) | `main` | Confirmed |
| 93 | [transformers](https://github.com/TRTT-VOYAGE/transformers) | `main` | Confirmed |
| 94 | [cpp-practice](https://github.com/TRTT-VOYAGE/cpp-practice) | `master` | Confirmed |
| 95 | [RepData_PeerAssessment1](https://github.com/TRTT-VOYAGE/RepData_PeerAssessment1) | `master` | Confirmed |
| 96 | [newspaper-bot-tg](https://github.com/TRTT-VOYAGE/newspaper-bot-tg) | `main` | Confirmed |
| 97 | [kubernetes](https://github.com/TRTT-VOYAGE/kubernetes) | `master` | Confirmed |
| 98 | [three.js](https://github.com/TRTT-VOYAGE/three.js) | `dev` | Confirmed |
| 99 | [genomic-read-matching](https://github.com/TRTT-VOYAGE/genomic-read-matching) | `master` | Confirmed |
| 100 | [angular](https://github.com/TRTT-VOYAGE/angular) | `main` | Confirmed |
| 101 | [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | `main` | Confirmed |
| 102 | [TRTT-VOYAGE-MUSE-DIARY](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-MUSE-DIARY) | `main` | Confirmed |
| 103 | [autoclip](https://github.com/TRTT-VOYAGE/autoclip) | `main` | Confirmed |
| 104 | [vscode](https://github.com/TRTT-VOYAGE/vscode) | `main` | Confirmed |
| 105 | [system-prompts-and-models-of-ai-tools](https://github.com/TRTT-VOYAGE/system-prompts-and-models-of-ai-tools) | `main` | Confirmed |
| 106 | [spring-petclinic](https://github.com/TRTT-VOYAGE/spring-petclinic) | `main` | Confirmed |
| 107 | [practice-python](https://github.com/TRTT-VOYAGE/practice-python) | `master` | Confirmed |
| 108 | [simple-java-maven-app](https://github.com/TRTT-VOYAGE/simple-java-maven-app) | `master` | Confirmed |
| 109 | [kubevirt](https://github.com/TRTT-VOYAGE/kubevirt) | `main` | Confirmed |
| 110 | [agent-browser](https://github.com/TRTT-VOYAGE/agent-browser) | `main` | Confirmed |
| 111 | [rea](https://github.com/TRTT-VOYAGE/rea) | `main` | Confirmed |
| 112 | [SmartThingsPublic](https://github.com/TRTT-VOYAGE/SmartThingsPublic) | `master` | Confirmed |
| 113 | [hermes-agent](https://github.com/TRTT-VOYAGE/hermes-agent) | `main` | Confirmed |
| 114 | [build-your-own-x](https://github.com/TRTT-VOYAGE/build-your-own-x) | `master` | Confirmed |
| 115 | [dsh-our-free-model](https://github.com/TRTT-VOYAGE/dsh-our-free-model) | `main` | Confirmed |
| 116 | [Hello-World](https://github.com/TRTT-VOYAGE/Hello-World) | `master` | Confirmed |
| 117 | [git](https://github.com/TRTT-VOYAGE/git) | `master` | Confirmed |
| 118 | [lubanovic-python](https://github.com/TRTT-VOYAGE/lubanovic-python) | `master` | Confirmed |
| 119 | [awesome-travel-blogging](https://github.com/TRTT-VOYAGE/awesome-travel-blogging) | `main` | Confirmed |
| 120 | [IPSender](https://github.com/TRTT-VOYAGE/IPSender) | `master` | Confirmed |
| 121 | [opencode](https://github.com/TRTT-VOYAGE/opencode) | `dev` | Confirmed |
| 122 | [claude-mem](https://github.com/TRTT-VOYAGE/claude-mem) | `main` | Confirmed |
| 123 | [jekyll-now](https://github.com/TRTT-VOYAGE/jekyll-now) | `master` | Confirmed |
| 124 | [linux](https://github.com/TRTT-VOYAGE/linux) | `master` | Confirmed |
| 125 | [barebones](https://github.com/TRTT-VOYAGE/barebones) | `master` | Confirmed |
| 126 | [ECC](https://github.com/TRTT-VOYAGE/ECC) | `main` | Confirmed |
| 127 | [public-apis](https://github.com/TRTT-VOYAGE/public-apis) | `master` | Confirmed |
| 128 | [Claude-BugHunter](https://github.com/TRTT-VOYAGE/Claude-BugHunter) | `main` | Confirmed |
| 129 | [OpenMausBot](https://github.com/TRTT-VOYAGE/OpenMausBot) | `main` | Confirmed |
| 130 | [css-exercises](https://github.com/TRTT-VOYAGE/css-exercises) | `main` | Confirmed |
| 131 | [docs](https://github.com/TRTT-VOYAGE/docs) | `main` | Confirmed |
| 132 | [models](https://github.com/TRTT-VOYAGE/models) | `master` | Confirmed |
| 133 | [DO180-apps](https://github.com/TRTT-VOYAGE/DO180-apps) | `master` | Confirmed |
| 134 | [docker-ghost-template](https://github.com/TRTT-VOYAGE/docker-ghost-template) | `master` | Confirmed |
| 135 | [casper-startup-next-door](https://github.com/TRTT-VOYAGE/casper-startup-next-door) | `master` | Confirmed |
| 136 | [TRTT-VOYAGE-MUSE-GIFT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-MUSE-GIFT) | `main` | Confirmed |
| 137 | [deepseek-harness](https://github.com/TRTT-VOYAGE/deepseek-harness) | `master` | Confirmed |
| 138 | [assembly-and-c](https://github.com/TRTT-VOYAGE/assembly-and-c) | `master` | Confirmed |
| 139 | [websites](https://github.com/TRTT-VOYAGE/websites) | `master` | Confirmed |
| 140 | [practice-go](https://github.com/TRTT-VOYAGE/practice-go) | `master` | Confirmed |
| 141 | [daily_stock_analysis](https://github.com/TRTT-VOYAGE/daily_stock_analysis) | `main` | Confirmed |
| 142 | [free-programming-books-zh_CN](https://github.com/TRTT-VOYAGE/free-programming-books-zh_CN) | `main` | Confirmed |
| 143 | [generative-ai-for-beginners](https://github.com/TRTT-VOYAGE/generative-ai-for-beginners) | `main` | Confirmed |
| 144 | [it-cert-automation-practice](https://github.com/TRTT-VOYAGE/it-cert-automation-practice) | `master` | Confirmed |
| 145 | [gatherpress](https://github.com/TRTT-VOYAGE/gatherpress) | `develop` | Confirmed |
| 146 | [impeccable](https://github.com/TRTT-VOYAGE/impeccable) | `main` | Confirmed |
| 147 | [framework](https://github.com/TRTT-VOYAGE/framework) | `13.x` | Confirmed |
| 148 | [JavaGuide](https://github.com/TRTT-VOYAGE/JavaGuide) | `main` | Confirmed |
| 149 | [flutter](https://github.com/TRTT-VOYAGE/flutter) | `master` | Confirmed |
| 150 | [Complete-Python-3-Bootcamp](https://github.com/TRTT-VOYAGE/Complete-Python-3-Bootcamp) | `master` | Confirmed |
| 151 | [spring-boot](https://github.com/TRTT-VOYAGE/spring-boot) | `main` | Confirmed |
| 152 | [freeCodeCamp](https://github.com/TRTT-VOYAGE/freeCodeCamp) | `main` | Confirmed |
| 153 | [mall](https://github.com/TRTT-VOYAGE/mall) | `master` | Confirmed |
| 154 | [avatar-service](https://github.com/TRTT-VOYAGE/avatar-service) | `master` | Confirmed |
| 155 | [AMAZON](https://github.com/TRTT-VOYAGE/AMAZON) | `main` | Confirmed |
| 156 | [bengalgram-ai-automation](https://github.com/TRTT-VOYAGE/bengalgram-ai-automation) | `main` | Confirmed |
| 157 | [superpowers](https://github.com/TRTT-VOYAGE/superpowers) | `main` | Confirmed |
| 158 | [awesome-cheatsheet](https://github.com/TRTT-VOYAGE/awesome-cheatsheet) | `master` | Confirmed |
| 159 | [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | `main` | Confirmed |
| 160 | [plugins](https://github.com/TRTT-VOYAGE/plugins) | `main` | Confirmed |
| 161 | [last30days-skill](https://github.com/TRTT-VOYAGE/last30days-skill) | `main` | Confirmed |
| 162 | [app-store-compliance](https://github.com/TRTT-VOYAGE/app-store-compliance) | `main` | Confirmed |
| 163 | [t3code](https://github.com/TRTT-VOYAGE/t3code) | `main` | Confirmed |
| 164 | [dio-lab-open-source](https://github.com/TRTT-VOYAGE/dio-lab-open-source) | `main` | Confirmed |
| 165 | [cpython](https://github.com/TRTT-VOYAGE/cpython) | `main` | Confirmed |
| 166 | [react](https://github.com/TRTT-VOYAGE/react) | `main` | Confirmed |
| 167 | [tutorials](https://github.com/TRTT-VOYAGE/tutorials) | `master` | Confirmed |
| 168 | [abu-taher](https://github.com/TRTT-VOYAGE/abu-taher) | `main` | Confirmed |
| 169 | [spark](https://github.com/TRTT-VOYAGE/spark) | `master` | Confirmed |
| 170 | [digraph-degree-distribution](https://github.com/TRTT-VOYAGE/digraph-degree-distribution) | `master` | Confirmed |
| 171 | [sentiment-classifier-service](https://github.com/TRTT-VOYAGE/sentiment-classifier-service) | `master` | Confirmed |
| 172 | [qmk_firmware](https://github.com/TRTT-VOYAGE/qmk_firmware) | `master` | Confirmed |
| 173 | [lecture-reference](https://github.com/TRTT-VOYAGE/lecture-reference) | `master` | Confirmed |
| 174 | [openclaw](https://github.com/TRTT-VOYAGE/openclaw) | `main` | Confirmed |
| 175 | [bitcoin](https://github.com/TRTT-VOYAGE/bitcoin) | `master` | Confirmed |
| 176 | [Ghost-Downloader-3](https://github.com/TRTT-VOYAGE/Ghost-Downloader-3) | `main` | Confirmed |
| 177 | [practice-c](https://github.com/TRTT-VOYAGE/practice-c) | `master` | Confirmed |
| 178 | [tensorflow](https://github.com/TRTT-VOYAGE/tensorflow) | `master` | Confirmed |
| 179 | [ProgrammingAssignment2](https://github.com/TRTT-VOYAGE/ProgrammingAssignment2) | `master` | Confirmed |
| 180 | [Spoon-Knife](https://github.com/TRTT-VOYAGE/Spoon-Knife) | `main` | Confirmed |
| 181 | [datasharing](https://github.com/TRTT-VOYAGE/datasharing) | `master` | Confirmed |
| 182 | [dotfiles](https://github.com/TRTT-VOYAGE/dotfiles) | `master` | Confirmed |
| 183 | [developer-roadmap](https://github.com/TRTT-VOYAGE/developer-roadmap) | `master` | Confirmed |
| 184 | [undici](https://github.com/TRTT-VOYAGE/undici) | `main` | Confirmed |
| 185 | [TRTT-VOYAGE-ASHES-FALL-KING](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ASHES-FALL-KING) | `main` | Confirmed |
| 186 | [TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT) | `main` | Confirmed |
| 187 | [docker-nuke](https://github.com/TRTT-VOYAGE/docker-nuke) | `master` | Confirmed |
| 188 | [ExData_Plotting1](https://github.com/TRTT-VOYAGE/ExData_Plotting1) | `master` | Confirmed |
| 189 | [casper-gah](https://github.com/TRTT-VOYAGE/casper-gah) | `master` | Confirmed |
| 190 | [Casper](https://github.com/TRTT-VOYAGE/Casper) | `master` | Confirmed |
| 191 | [n8n](https://github.com/TRTT-VOYAGE/n8n) | `master` | Confirmed |
| 192 | [DefinitelyTyped](https://github.com/TRTT-VOYAGE/DefinitelyTyped) | `master` | Confirmed |
| 193 | [AutoGPT](https://github.com/TRTT-VOYAGE/AutoGPT) | `master` | Confirmed |
| 194 | [TRTT-VOYAGE-GIT-ALL-BACK-UP-ONE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-GIT-ALL-BACK-UP-ONE) | `main` | Confirmed |

## Audit status

- Fork search inventory: **PASS — 194 results**.
- Push permission snapshot: **PASS — 194/194 returned `push: true`**.
- README existence/content per repository: **NOT TESTED**.
- Upstream parent, licence, security, and project-purpose review: **NOT TESTED**.
- Cross-repository automation: **NOT TESTED**.
