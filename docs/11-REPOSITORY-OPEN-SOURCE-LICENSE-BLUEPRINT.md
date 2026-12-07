# 11-Repository Open-Source Licensing Blueprint

**Project:** DR-DK SOVEREIGN AI OS / TRTT VOYAGE  
**Owner:** Abu Taher  
**Audit date:** 2026-12-07  
**Scope:** the 11 Owner-identified core repositories listed below  
**Status:** blueprint and root-license inventory only — no license, repository visibility, or source-code changes are authorized by this document.

## 1. Owner objective

Make the eligible TRTT software genuinely useful to independent developers:

- Source code is publicly readable and available at no charge where the repository is intentionally public.
- Developers may use, study, modify, build on, and redistribute first-party code under a recognized open-source license.
- Contributions and derivative works preserve legally required copyright, license, attribution, and change notices.
- No custom anti-spam or field-of-use restriction is inserted into an OSI-approved software license.
- Spam, scams, harassment, malicious submissions, impersonation, and abuse are handled through repository/community moderation and, for hosted services, separate service terms and operational controls.
- Private memory, personal records, credentials, backups, third-party snapshots, trademarks, and unlicensed assets are not accidentally published or relicensed.

“Free for everyone” here means no fee or royalty is required to obtain and exercise the rights granted by the chosen license. It does not promise that hosting, infrastructure, support, API usage, or third-party services will be free.

## 2. Critical open-source boundary

The Open Source Definition requires free redistribution, permission to make and distribute derived works, and no discrimination against persons, groups, or fields of endeavor. Therefore a clause such as “you may not use this code for spam” would make the license non-OSI-compliant.

The correct separation is:

1. **Software license:** grants broad rights to use, modify, and redistribute the code.
2. **Community policy:** governs conduct in GitHub Issues, Discussions, pull requests, chat, and other community spaces; moderators may remove spam or abusive participation.
3. **Hosted-service terms:** may govern access to a TRTT-operated hosted service, subject to applicable law. These terms must not be presented as restrictions in the open-source software license.
4. **Security controls:** private vulnerability reporting, rate limits, abuse reporting, secret scanning, and moderation are operational controls, not license restrictions.

The upstream license text must remain unmodified. Do not append a “no spam”, “non-commercial”, “no competitor”, or “no AI” clause to MIT or Apache-2.0 and continue calling it that license.

## 3. Recommended license architecture

### Existing MIT repositories

Six repositories currently contain a root MIT license with a first-party scope statement. Preserve those existing grants unless the Owner confirms that every relevant copyright holder has authority to relicense the affected material.

- Do not silently replace MIT with Apache-2.0.
- Retain the existing copyright and license notices.
- Make the first-party scope and third-party exclusions easy to find in README.
- Use an SPDX identifier and standard license scanner in future source headers/manifests where appropriate.
- For future contributions, add a Developer Certificate of Origin (DCO) sign-off process or another reviewed contributor-rights mechanism. Do not assume a contributor transferred copyright merely by opening a pull request.

### New or currently unlicensed developer code

For new first-party software in repositories that are approved for public release, the recommended default is the unmodified **Apache License 2.0**:

- broad use, modification, redistribution, and commercial use;
- no license fee or royalty;
- express patent grant and patent-litigation termination provision;
- preservation of the license, copyright and applicable NOTICE information;
- prominent notices in modified files when redistributing modified versions.

This follows the licensing approach used for OpenAI's gpt-oss model release, which publishes Apache-2.0 license text alongside a separate usage policy. That example is a reference, not a claim that every OpenAI product or repository has the same license.

### Documentation and README files

Where documentation is intended to be reusable independently from software, consider **CC BY 4.0** for original documentation, with Apache-2.0 for code. If a repository uses one license for both code and documentation, state that scope explicitly.

There is no standard “50% README modification” rule. Recommended policy: allow developers to modify the entire README and other licensed documentation, while retaining required attribution/license notices and clearly marking substantial changes where the selected license requires it. Do not require a fixed percentage of original wording to remain; that would be an unusual additional restriction and can confuse reuse.

### Brand, identity and non-code assets

Open-source software licensing does not automatically grant trademark rights. Explicitly exclude TRTT VOYAGE, DR-DK, Diamond King names/logos, founder identity, photographs, personal records, third-party fonts, stock images, music, video, datasets, and partner marks unless their owner and license are verified. Put approved third-party material in `THIRD-PARTY-NOTICES.md` with source, version, license, attribution, and modification details.

## 4. Live 11-repository root-license inventory

The following findings are based on root `LICENSE` and `README.md` read-back from each repository's `main` branch on 2026-12-07. This is not a recursive file-level or dependency license scan.

| # | Repository | Visibility | Root license observed | Blueprint treatment |
|---:|---|---|---|---|
| 1 | [TRTT-Voyage-Publishing-Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Public | MIT with first-party scope and editorial/media exclusions | Keep existing MIT for eligible first-party software; explicitly exclude articles, photos, video, fonts, brand and third-party content unless separately licensed. |
| 2 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | Public | MIT with first-party scope | Keep existing MIT; audit workflow dependencies, copied templates, assets and any embedded third-party source before claiming every file is open source. |
| 3 | [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | Public | MIT with first-party scope | Keep existing MIT for eligible original code/docs; redact private conversation material and exclude third-party tools/assets and trademarks. |
| 4 | [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | Public | MIT with first-party scope | Keep existing MIT only for eligible first-party material; review personal narratives, conversation excerpts, images and third-party learning resources before redistribution. |
| 5 | [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | Public | MIT with first-party scope | Keep existing MIT for eligible first-party code; inventory every tool's embedded assets, dependencies, copied snippets and external API terms. |
| 6 | [ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER) | Public | MIT scoped to original documentation and first-party work | Keep scoped MIT only for material intended for reuse; exclude personal identity rights, photographs, logos, third-party assets and any private personal data. |
| 7 | [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | Private | Proprietary first-party materials notice; third-party snapshots remain under upstream terms | Keep private. Do not apply a blanket open-source license to this warehouse. Curate individual original projects into clean public repositories only after provenance, permission, secrets, personal-data and dependency review. |
| 8 | [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | Private | Proprietary software/documentation license | Keep private and proprietary. It is a protected memory/recovery vault, not a public developer distribution target. Extract only independently approved, sanitized, non-sensitive components. |
| 9 | [TRTT-VOYAGE-ALL-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP) | Private | Proprietary first-party materials notice; source snapshots retain upstream licenses | Keep private. A backup copy never changes the source license. Do not publish the backup as one open-source package. |
| 10 | [The-Rules](https://github.com/TRTT-VOYAGE/The-Rules) | Public | No root LICENSE file found | Currently no explicit public license grant was found. Public visibility alone does not grant reuse rights. Owner approval is required before adding Apache-2.0 for eligible original text/workflows or CC BY 4.0 for documentation. |
| 11 | [TRTT-Python-100](https://github.com/TRTT-VOYAGE/TRTT-Python-100) | Public | No root LICENSE file found | Currently no explicit public license grant was found. Owner approval is required before adding Apache-2.0 for original Python source and tests; preserve third-party dependency licenses. |

### Inventory totals

- 6 repositories have a root MIT license with a stated first-party scope.
- 2 public repositories have no root LICENSE file: The-Rules and TRTT-Python-100.
- 3 repositories carry proprietary notices and are currently private.
- 8 repositories are public and 3 are private.
- No repository visibility was changed during this audit.
- No recursive scan of all files, dependencies, submodules, Git history, binary assets, model weights, datasets, or copied upstream snapshots was performed. Those checks remain **NOT TESTED**.

## 5. Public release eligibility and privacy gates

A repository must not be declared “fully open source” merely because it is public or has a root LICENSE file. Before release, each public repository must pass:

1. **Ownership:** identify copyright holder for each first-party component; confirm contributor rights and imported material.
2. **Dependency inventory:** enumerate direct/transitive packages, Git submodules, copied snippets, fonts, icons, images, datasets, model weights and generated assets; record exact license and attribution.
3. **Secret/privacy scan:** scan current tree and relevant history for credentials, personal data, private conversations, recovery details, internal URLs and sensitive logs. Rotate any exposed credential; do not merely delete the latest copy.
4. **License scope:** state what is covered and what is excluded. Do not claim a license applies to third-party material without permission.
5. **Notices:** include canonical license text, copyright, SPDX identifiers where appropriate, `NOTICE` and `THIRD-PARTY-NOTICES.md` as required.
6. **Contribution rights:** publish CONTRIBUTING guidance and implement DCO sign-off or an Owner-approved CLA. Explain that contributors retain copyright while granting the project the rights stated by the contribution terms.
7. **README clarity:** add license name/link, what is covered, what is excluded, contribution instructions, security reporting and moderation links.
8. **Release check:** validate license compatibility and provenance in CI; block release when a dependency has an unknown or incompatible license.

## 6. Anti-spam and community-quality blueprint

Apply these controls to public collaboration spaces, not as restrictions in the software license:

- Publish a Code of Conduct and contribution rules.
- Use GitHub issue templates and pull-request templates to require a reproducible report, affected version, expected/actual result and test evidence.
- Disable or limit Discussions/Issues where a repository is not ready for public support.
- Moderate repetitive promotions, unsolicited links, phishing, impersonation, abusive content and irrelevant mass submissions.
- Use GitHub spam reporting and repository moderation controls; apply rate limits to any TRTT-operated hosted API or community service.
- Never ask contributors to post credentials, private logs, personal data or exploit details publicly.
- Keep security reports private until triaged; do not promise a response SLA unless one is staffed.
- Do not automatically ban legitimate developers because they criticize the project or submit competing implementations.

A separate hosted-service Acceptable Use Policy may prohibit spam and abuse on TRTT-operated services. It must be reviewed independently and must not be described as a restriction in MIT or Apache-2.0 code.

## 7. README developer-facing standard

Every repository README should have a concise **License & Reuse** section containing:

- Exact license name and link to the root license file.
- Clear statement that eligible first-party code is available at no charge under that license.
- Permission to use, modify, and redistribute under the license terms.
- Attribution, copyright, NOTICE and modified-file obligations.
- Explicit exclusions for trademarks, personal identity, private data, and third-party materials.
- Dependency/provenance status, with unknown items labelled NOT VERIFIED.
- Contribution, security-reporting and Code of Conduct links.
- A statement that hosted service, support, API, or infrastructure fees are separate from the software license.

For a README covered by the repository's license, developers may adapt the full document. No arbitrary 50% cap is recommended. Preserve notices required by the license and clearly identify your own changes.

## 8. Implementation sequence

| Phase | Work | Acceptance evidence |
|---|---|---|
| 0 — Owner decision | Confirm which repositories are intended to be public; confirm license choices and whether docs use a separate license | Written Owner decision; no visibility change by automation |
| 1 — Provenance audit | Scan all files, Git history, dependencies, submodules, assets and copied material | Per-repository inventory with source, version, license and unresolved items |
| 2 — Public policy files | Add approved LICENSE, README License & Reuse section, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT and THIRD-PARTY-NOTICES where applicable | Files read back; license scanner and policy checks PASS |
| 3 — CI enforcement | Add dependency/license inventory, secret scanning where available, and policy validation | Exact-head Actions runs PASS; tool coverage documented |
| 4 — Community controls | Configure moderation and reporting; publish hosted-service terms only if a TRTT-hosted service exists | Settings and moderation workflow verified; no spam restriction added to code license |
| 5 — Release | Publish only approved public repositories and releases | Owner-approved PR merge; release asset and source provenance verified |

## 9. Explicit safeguards

- This blueprint does not change any root license, repository visibility, branch protection, secrets, deployment, or production setting.
- Do not make Ideas Godown, Private Vault, or All Back-Up public as part of a license task.
- Do not apply a new license to third-party snapshots or imported content.
- Do not replace existing MIT grants without verifying authority over all affected copyrights.
- Do not claim all 11 repositories are publicly open source: three are private, two public repositories lack a root license, and recursive provenance scans are still outstanding.
- The Owner must approve each license addition/relicensing and any public-visibility change through a reviewed repository-specific PR or explicit GitHub action.

## 10. References

- Open Source Initiative — [The Open Source Definition](https://opensource.org/osd)
- Open Source Initiative — [FAQ: restrictions on software use](https://opensource.org/faq)
- Apache Software Foundation — [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.html)
- Apache Software Foundation — [Applying the Apache License 2.0](https://www.apache.org/legal/apply-license.html)
- OpenAI Help Center — [gpt-oss open-weight models and licensing](https://help.openai.com/en/articles/11870455-openai-open-weight-models-gpt-oss)
- OpenAI — [gpt-oss repository and LICENSE](https://github.com/openai/gpt-oss)

This is an engineering and governance blueprint, not jurisdiction-specific legal advice. Obtain qualified legal review before relicensing contributed works, publishing private repositories, or making claims about ownership of mixed-provenance material.
