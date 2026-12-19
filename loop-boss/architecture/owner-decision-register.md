# Owner decision register — LOOP BOSS six-hub blueprint

**Decision authority:** ABU TAHER only.  
**Assistant rule:** record evidence and options; do not select a canonical repository or appoint maintainers on the Owner's behalf.

## D-001 — Canonical Discovery repository identity

**Status:** OWNER-HOLD — blocks Discovery routing and any dependent task hand-off.

### Evidence for option A
`TRTT-VOYAGE/GitHub-SEO-Spider-Web-` is named as Discovery in:
- `loop-boss/architecture/six-hub-system-map.json`
- `loop-boss/architecture/six-hub-responsibility-charter.json`
- Master PR #616 operating-contract body
- The README hub tables in the five sampled Spider supporting repositories

### Evidence for option B
`TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB` is named in:
- TheRules PR #238 — merged GUP six-hub master authorization
- TheRules PR #246 — merged Child-PR delegation scope, which explicitly lists this repository among the seven authorized GUP program repositories

### Why no automatic resolution is safe
These sources serve different governance/design purposes and do not explicitly state that one name supersedes the other. The assistant must not infer that the program target and the public Discovery/Spider Web catalogue are the same repository, nor silently substitute one for the other.

### Owner decision required
Choose one:
- **A.** Canonical Discovery Hub = `TRTT-VOYAGE/GitHub-SEO-Spider-Web-`; separately document the role of `TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB` under the GUP authorization.
- **B.** Canonical Discovery Hub = `TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB`; separately document `TRTT-VOYAGE/GitHub-SEO-Spider-Web-` as the Spider Web catalogue/engine.
- **C.** They are distinct but cooperating repositories; Owner supplies the exact responsibility split and primary canonical identity.

Until recorded, Discovery remains HOLD. No candidate routing, cross-repository writes or permissions are inferred.

## D-002 — Named Hub maintainers

**Status:** OWNER-OPTIONAL / NOT ASSIGNED.

The responsibility charter defines logical Hub accountabilities but does not name maintainers. Owner may assign named maintainers or explicitly keep the role seats unassigned until implementation. No user or service identity is invented.

## D-003 — Supporting repository licence/provenance approval

**Status:** HOLD BEFORE REUSE OR ROUTING.

Five supporting repositories have had README and selected source/contract review. GitHub licence metadata/root licence declarations were not verified. Before code reuse or routing, inspect the authoritative licence, ownership/provenance, dependency declarations and exact intended files. This is separate from listing a repository as a candidate reference.

## D-004 — Test acceptance on correction head

**Status:** NOT TESTED for full structure/test suite.

PR #618's exact head had a successful DR-DK Auto-Pilot push workflow only. That workflow checks out the branch and prints a watch message; it is not the LOOP BOSS structural validator or deterministic test suite. The parent PR #616's six workflows passed on its prior head, not on #618's new diff. Do not mark the correction as fully CI-verified until the correct validator/tests run on the resulting exact head.

## D-005 — Owner review and merge

**Status:** OWNER ACTION.

PR #618 is a stacked correction PR targeting the master feature branch. PR #616 targets `main`. Both remain open and unmerged. This register does not authorize or perform either merge.
