# Batch 02 provenance and rights preflight — 2026-12-08

Read-only preflight reviewed inventory indices 20–29: DietPi, ECC, ExData_Plotting1, Ghost-Downloader-3, HTMLpaper, IPSender, JavaGuide, JavaScript30, LibreTV and MoonTV.

Live GitHub API metadata confirmed all ten are public, unarchived forks owned by TRTT-VOYAGE and exposed parent/source relationships:
- DietPi → MichaIng/DietPi (GPL-2.0)
- ECC → affaan-m/ECC (MIT)
- ExData_Plotting1 → rdpeng/ExData_Plotting1 (no root licence located)
- Ghost-Downloader-3 → XiaoYouChR/Ghost-Downloader-3 (GPL-3.0)
- HTMLpaper parent knsv/HTMLpaper; source philer/HTMLpaper (no root licence located; mismatch retained)
- IPSender parent jwasham/IPSender; source iordic/IPSender (MIT; README documents mail credentials in mail.json and base64 password handling)
- JavaGuide → Snailclimb/JavaGuide (Apache-2.0)
- JavaScript30 → wesbos/JavaScript30 (no root licence located)
- LibreTV → LibreSpark/LibreTV (AGPL-3.0)
- MoonTV → samqin123/MoonTV (MIT; README attributes copyright to senshinya 2025)

All ten default branches, public visibility and owner permissions were observed. Security/capability flags: ECC has agent/tool execution surface; Ghost-Downloader-3 has downloader/browser-extension/proxy surface; IPSender has credential-file handling concerns; LibreTV and MoonTV aggregate video sources and need source authorization, privacy, copyright and proxy review. HTMLpaper and IPSender have distinct parent/source metadata and must not be silently normalized.

No target repo changed, no enrollment/runtime flag changed, no workflow dispatched, no receiver installed, no secrets/credential values accessed, no tests/builds run, and no deployment/publication occurred. Exact fork-point SHAs, full source/dependency/assets/security review and runtime validation remain NOT TESTED. Batch 02 remains BLOCKED for rollout pending per-repository rights, security and capability gates.
