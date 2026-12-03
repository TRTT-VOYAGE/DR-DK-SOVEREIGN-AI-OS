# TRTT Video Studio — Product Requirements Document

**Product:** TRTT Video Studio  
**Workspace:** `products/trtt-video-studio/`  
**Control plane:** DR-DK SOVEREIGN AI OS  
**Market:** Bangladesh-first, global-ready  
**Product scope:** Browser-based video editor + AI video generation  
**Investment posture:** High-budget, phased delivery; budget is not permission to incur vendor spend  
**Status:** Foundation specification; implementation and market validation in progress

## 1. Product vision

Build an accessible, reliable video creation platform for individuals and teams who need to create, edit, localize and distribute video. Serve beginners and professional workflows without pretending that one interface can satisfy every segment equally well.

Bangladesh is the first launch market. The product must handle Bangla and English content well, work on common mobile devices and variable network connections, and support local business workflows. Global expansion follows only after product-market evidence and operational readiness.

## 2. Audience and jobs to be done

| Segment | Core job | Initial priority |
|---|---|---|
| Facebook/social commerce sellers | Turn product photos and clips into trustworthy promotional videos | P0 |
| YouTube / Facebook / TikTok creators | Edit long and short videos, captions and reusable formats | P0 |
| Freelancers and editors | Produce repeatable client deliverables efficiently | P1 |
| Digital marketing agencies | Manage clients, brand kits, approvals and batch exports | P1 |
| SMEs and internal marketing teams | Create consistent product, training and campaign videos | P1 |
| Enterprise / education / publishers | Governed collaboration, scale, support and access controls | P2 |

## 3. Product pillars

### A. Video Editor
- Upload and manage video, audio, image and font assets.
- Multi-track timeline with trim, split, reorder, crop, resize and transitions.
- Text, captions, subtitle tracks, overlays, audio mixing and brand assets.
- Canvas presets: 9:16, 16:9, 1:1 and configurable dimensions.
- Project autosave, version history and resumable export jobs.
- Preview proxy workflow and background rendering for final output.

### B. AI Creation Studio
- Text-to-video and image-to-video through replaceable provider adapters.
- Product-photo-to-ad workflows with editable scenes and templates.
- Script, storyboard, shot list and caption generation.
- Speech-to-text, subtitle alignment and optional voiceover.
- Long-video highlight and short-clip suggestions.
- Human-editable outputs; AI results are suggestions, not silently published content.

### C. Collaboration and commerce
- Personal workspaces, team workspaces, roles and project sharing.
- Brand kits, reusable templates, review comments and approval states.
- Usage metering for storage, transcription, generation and rendering.
- Subscription plans, invoices, quota controls and admin support tools.
- Bangladesh payment integrations only after merchant onboarding, provider approval and sandbox verification.

## 4. Bangladesh-first product requirements

- Bangla and English UI/content support; Unicode-safe text end-to-end.
- User-selectable Bangla fonts with correct shaping in preview and render.
- Editable Bangla transcripts, punctuation and subtitle timing.
- Local commerce templates for product, price, offer, delivery and contact details.
- Mobile-first upload and project recovery on unstable networks.
- Transparent BDT pricing experiments; no fabricated local payment availability.
- Data minimization, clear retention controls and consent for AI processing.
- Do not infer customer claims, product specifications or endorsements.

## 5. MVP release sequence

### Foundation 0 — Research and specification
- Competitor and customer discovery across all target segments.
- Product positioning, use cases, pricing hypotheses and unit economics.
- UX flows, design system, threat model, architecture and acceptance criteria.
- License and provider review for all proposed engines and AI APIs.

### MVP 1 — Core editing workflow
- Authentication and isolated user workspaces.
- Upload, media library, project creation and local preview.
- Timeline editing for basic cuts, trims, text and subtitle tracks.
- SRT import/export and Bangla font/rendering validation.
- Background render queue, progress, retry and downloadable MP4.
- Responsive mobile web interface.

### MVP 2 — AI assistance
- Script/storyboard assistance.
- Speech transcription and subtitle timing.
- Provider-adapter framework for text/image-to-video and voiceover.
- Per-job cost estimates, quotas, consent and failure handling.
- AI output provenance and editable scene timeline.

### MVP 3 — Business and team
- Product-ad templates, brand kits and batch variations.
- Team roles, client workspaces, comments and approvals.
- Subscription, usage ledger, billing and customer support.
- Agency workflows and export presets.

### MVP 4 — Scale and global readiness
- Regional storage/CDN strategy, render autoscaling and observability.
- Accessibility, load, security, privacy and restore testing.
- Localization and currency/provider expansion.
- Production operations, incident response and support SLAs.

## 6. Non-functional requirements

- Tenant isolation enforced server-side for every object and job.
- Private media by default; short-lived signed access URLs.
- Encryption in transit and at rest; secret manager for credentials.
- Upload limits, MIME/content validation, malware scanning and quota checks.
- Idempotent render/generation jobs with retries and cancellation.
- Durable job status and event audit trail.
- Backups, restore drills, retention and deletion workflows.
- WCAG-informed accessible controls and keyboard-operable editor actions.
- Performance budgets defined from measured device/network baselines.
- Dependency, license, secret and vulnerability scanning in CI.

## 7. Business model hypotheses

- Free trial with strict storage/export and AI quotas.
- Creator plan for individuals.
- Pro plan for advanced editing and higher export limits.
- Business plan for commerce sellers and small teams.
- Agency plan for multi-client workflows and brand kits.
- Enterprise plan for governance, support and custom capacity.

All prices and quotas remain hypotheses until customer interviews, competitor analysis and compute-cost modelling are complete. AI generation and rendering must be metered against actual provider and infrastructure costs.

## 8. Success measures

- Activation: user completes first export.
- Time to first useful video.
- Weekly active creators and repeat projects.
- Export completion rate and median render latency.
- Subtitle correction rate for Bangla and English.
- Cost per exported minute and per AI-generated asset.
- Trial-to-paid conversion, churn and support burden.
- Commerce campaign reuse and agency retention.

Do not claim product-market fit or profitability from sign-ups, stars, page views or generated demos alone.

## 9. Risks and controls

| Risk | Control |
|---|---|
| High GPU/API cost | Quotas, per-job estimates, provider abstraction, spend alerts |
| Bangla font/shaping defects | Script-specific fixture set and rendered visual QA |
| Unauthorized media use | User rights attestation, takedown path, license review |
| Deepfake / deceptive content | Consent and provenance controls; prohibit impersonation and deceptive endorsements |
| Tenant data leakage | Server-side authorization, isolation tests and security review |
| Long render times | Async queue, progress, cancellation, retry and capacity limits |
| Provider lock-in | Adapter interfaces and exportable project manifests |
| Payment availability uncertainty | Merchant onboarding and sandbox/live verification before launch |

## 10. Definition of done for public beta

- Core edit → render → download workflow works end-to-end.
- AI features are labelled by provider and verified capability; failures are visible.
- Bangla and English subtitle fixtures pass visual and text tests.
- Tenant isolation, access controls and secret scanning pass review.
- Privacy notice, terms, retention, support and refund policies are reviewed.
- Load, backup/restore and cost-control tests have evidence.
- Staging deployment and rollback are verified.
- Owner approves production release explicitly.

## 11. Current honest status

- Product decision: ALL segments; Editor + AI Generator; high-budget phased build.
- This document is a product specification, not a market-validation report.
- No payment provider, AI model, cloud account, GPU capacity or production host is confirmed.
- No customer demand, pricing, performance, security or production readiness is claimed.


## Prototype increment — overlay motion and transition controls

The current browser prototype includes independently timed Video B picture-in-picture overlays with position, size and opacity controls plus linear start/end transform keyframes. Video A clips include fade-in/fade-out controls and basic visual presets. These capabilities are local WebM prototype functionality only; they do not satisfy the full multi-track, frame-accurate editing requirements above. Real-browser QA and device/codec validation remain outstanding.


## Prototype increment — multi-keyframe overlay motion

Video B overlays now expose an editable list of motion keyframes. Each keyframe controls normalized timeline progress, X/Y position, width and opacity; the local WebM renderer linearly interpolates between adjacent keyframes. Project JSON version 3 persists these keyframes while continuing to accept version 1 and 2 projects. Bezier curves, easing presets, frame-accurate playback, and real-browser visual QA remain outside the verified scope.


## Prototype increment — overlay keyframe easing

Video B motion keyframes now expose a per-keyframe segment easing selector: linear, ease-in, ease-out and ease-in-out. The selected easing shapes interpolation from that keyframe to the next. New keyframes default to linear. Project JSON v3 persists the easing field within the existing keyframe records; older v1/v2 projects and v3 keyframes without a recognized easing value fall back to linear. This remains a browser-local prototype capability and is not evidence of frame-accurate timeline playback or manual browser QA.


## 2026-12-03 — MP4 export acceptance boundary

- The local prototype exposes MP4 export only when the browser confirms a supported video/mp4 MediaRecorder MIME type.
- Unsupported browsers must receive a clear blocked status and must not download WebM data with an MP4 extension.
- This browser-native path is an incremental compatibility gate, not the universal MP4 requirement for the product.
- MVP acceptance still requires actual MP4 files validated for container/codec, audio, playback, duration, sync and representative mobile/browser compatibility. This acceptance remains **NOT MET / NOT TESTED** until real media QA is recorded.
- Cross-browser production MP4 export remains assigned to a validated WebCodecs + MP4 muxer or isolated FFmpeg worker.


## 2026-12-03 — Video Studio MP4 handler syntax regression repair

- Latest PR Product Factory CI run 47103856247 failed only in Video Studio subtest 13: inline JavaScript syntax parsing; the other 22 Video Studio subtests passed (22 PASS, 1 FAIL). The full Python suite passed 103 tests with 1 skipped, governance schema validation passed, and Issue Radar tests passed 5/5.
- Root cause confirmed from workflow logs and branch read-back: a literal backslash-n sequence had been inserted between the WebM and MP4 click-handler registrations, producing JavaScript SyntaxError "Invalid or unexpected token". This was a source syntax defect, not an MP4 codec/runtime result.
- Fixed the handler separator to a real newline, aligned the prototype header and README wording with the constrained native MP4 capability gate, and updated the regression assertion to state that universal MP4 export is not provided.
- Changed files: products/trtt-video-studio/prototype/index.html; products/trtt-video-studio/tests/test-prototype.mjs; products/trtt-video-studio/README.md.
- Fix commits: 3e5ce9a8898171bf254d0fd788b192eded639cb7; fc180f4862fab59b76d3d892ec3d55f7a2b46dda; b26845a4e724e630c2ec93f994c70ae59f01ca46.
- Post-fix Product Factory CI, final branch-head read-back and real-browser/real-media export QA are pending. Do not mark the fix PASS until a fresh CI run confirms it.
- PR #253 remains OPEN and unmerged. No deployment, paid provider, external encoder or secret provisioning performed; owner retains merge authority.


## 2026-12-03 — Genuine MP4 export workstream

The current MediaRecorder MP4 option is experimental and does not satisfy the MVP MP4 acceptance gate. The next engineering increment is a separate MP4 export adapter using a validated MP4 muxing layer (Mediabunny is the preferred spike candidate) and runtime checks for exact H.264/AVC and AAC encoder configurations. The editor-composed canvas must be encoded using explicit frame timestamps; timeline audio must be mixed against the same project time origin. Unsupported browser/device configurations must fail clearly or route to a future isolated FFmpeg worker; never rename WebM as MP4 or silently downgrade the requested export.

This is an engineering direction, not a completed implementation. Real MP4 container inspection, audio/video sync, playback, Android/iOS coverage and Bangla typography rendering remain **NOT TESTED** until fixture-based QA evidence is recorded.
