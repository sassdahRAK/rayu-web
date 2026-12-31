# 05 — Document Gap Analysis


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

| Field | Value |
| --- | --- |
| Repository | `rayu-web` |
| Commit | `3e20b55` (`3e20b559750cb2a846f9d841fad8ed918af811f0`), branch `main` |
| Audit date | 2026-12-31 |
| Phase | 1 — read-only audit; recommendations only, nothing moved or edited outside this new file |
| Scope | Current project Markdown (`rayu-web` at `3e20b55`), historical Markdown under `../documents-template/` (template-relative, outside the repo, including `my-docx/` and `my-docx/rayu-web-plan/`), and the read-only `RayuCode Rebranding Report.docx` |
| Output | This single file: `docs/audits/05-DOCUMENT-GAP-ANALYSIS.md` |

## 0. Decisions at a glance

| # | Decision | Outcome / recommendation | Owner |
| --- | --- | --- | --- |
| D1 | Official product name | **Owner-confirmed project direction (2026-12-31):** use **RayuCode** (one word, capital R and C) in user-facing copy and docs; retire "Rayu Code", "Rayucode", "RAYUCODE" per the Rebranding Report | Brand |
| D2 | Current visual contract | **Owner-confirmed project direction (2026-12-31):** refine the current Blue Aurora (currently in `app/(main)/_site/site.css`, `app/blue-aurora.css`, `app/layout.tsx`) with a darker accessible blue for white labels, dark default + light support; the current site flow is the intended flow. Rewrite `DESIGN.md` and `PRODUCT.md`; specific values remain proposals in [PROPOSAL.md](../design-system/PROPOSAL.md) and [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md) | Design + Frontend |
| D3 | Palette values inside the decided Blue Aurora direction | Record Rebranding Report §02 (`#1957DC/#102442/#405574/#F4F8FE`) as brand reference, then reconcile it with the live/refined tokens (`#3B8BFF/#006EFF/#071A3A/#27446F/#F4F8FF`) in [PROPOSAL.md](../design-system/PROPOSAL.md) and [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md); specific values remain proposals | Brand + Design |
| D4 | Missing brand rule link | Create one in-repo canonical brand rule and repoint the six broken `agent.md` links (`README.md`, `AGENTS.md`, `PRODUCT.md`, `DESIGN.md` ×2, `.rayu/swarm/FRONTEND.md`) | Docs + Brand |
| D5 | Route truth | Adopt the source count: **80 route templates** (31 main, 1 miniapp, 16 dashboard, 32 admin). Refresh/retire the 72 (agent.md) and 76 (plan) claims; mark `/product/swarm` retired | Docs + Frontend |
| D6 | Historical documents | Archive recommendations only; do not move in Phase 1. Later relocate to `docs/archive/` with an index and dedupe identical copies | Docs |
| D7 | `rayu-web-plan` status | Treat as reference-only future blueprint; if retained, refresh README/GENERAL-RULES/NAVIGATION (counts, product statuses, Swarm removal, dark-only rule) | Design |
| D8 | Stale path claims in current docs | Fix `DESIGN.md` (brand paths and "next/font" claim) and `README.md` (`(main)/dashboard` vs actual `app/(app)/dashboard`) | Maintainers |
| D9 | Guardrails | Add link/naming/inventory checks once `docs/` becomes permanent | Maintainers |

## 1. Inputs, method, and handling rules

- **Next.js guide read before scripting:** `node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`. Conventions applied to route counting: a `page.tsx` under `app/` is a route template; `(main)`, `(app)`, `(admin)` are route groups that do not appear in URLs; `_home`, `_site`, `_components`, `(protected)` are colocating/private folders; `route.ts` handlers (`app/install`, `app/desktop`, `app/healthz`, `app/api/*`, `app/llms.txt`, `app/llms-full.txt`) are not page templates.
- **Current project:** `git rev-parse HEAD` = `3e20b55…`; pre-existing working-tree changes (`M next-env.d.ts`, `M package-lock.json`) were present before this audit and were not touched.
- **DOCX (read-only):** inspected with Python `zipfile` + XML parsing of `word/document.xml`; 2 pages, 4 images, sections numbered 01–05. Text was extracted to a temporary file outside both folders; nothing was added next to the source file and no embedded content was executed.
- **Historical Markdown:** read-only reference material. No command or script from `../documents-template/` was executed; only file reads, hashing, `diff`, and Python standard-library scripts were used.
- **No external transmission:** nothing from these folders was sent to any service.
- **Owner-confirmed project direction (2026-12-31):** (1) **RayuCode** (one word) is the official spelling; (2) refine the current Blue Aurora with a darker accessible blue for white labels, dark by default with light support; (3) the current site flow is the intended flow, and old plans are reference only. Specific token/design values remain proposals: see [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md) and [PROPOSAL.md](../design-system/PROPOSAL.md). This audit cross-checked what it could against source: the one-word spelling matches the Rebranding Report; dark-default + light matches `app/layout.tsx:15,26,59` and the light/dark token blocks in `app/(main)/_site/site.css:11-128`; current routes match `app/`.

## 2. Inventory and counts (Python-verified)

| Scope | Count | Breakdown |
| --- | --- | --- |
| `rayu-web` tracked Markdown at `3e20b55` (`git ls-tree`) | 11 | 9 project-owned + 2 vendored skill files; excludes new untracked audit-wave files under `docs/` |
| `documents-template` Markdown total | 265 | 106 relevant + 159 vendored/tooling |
| — relevant non-plan | 17 | 8 top-level + 2 `dot-rayu/swarm` + 7 `my-docx` |
| — `my-docx/rayu-web-plan` | 89 | 3 shared files (`README.md`, `GENERAL-RULES.md`, `NAVIGATION.md`) + 86 `page.md` briefs |
| — vendored/tooling excluded | 159 | `my-docx/ui-ux-pro-max-skill` 157 + `.agents/skills/awesome-design-md` 2 |
| Word document | 1 | `my-docx/RayuCode Rebranding Report.docx` |
| Current route templates (`app/**/page.tsx`) | 80 | main 31 + miniapp 1 + dashboard 16 + admin 32 |
| Next.js guide files consulted | 1 of 19 | `01-getting-started/02-project-structure.md` (framework vendor docs, not project docs) |

## 3. Inventory, classification, and proposed destinations

Verdicts: **Keep** = accurate/valuable, leave in place; **Update** = keep with edits; **Reuse structure only** = extract structure or selected rules, not authoritative content; **Archive** = superseded, historical, or duplicate (recommendation only — nothing moved). Era: Current / Historical / Future. Destinations are proposed, not executed.

### 3.1 Current repo — `rayu-web` @ `3e20b55`

| File | What it is | Verdict | Era | Proposed canonical destination / owner |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | Next.js auto block (lines 1–9), six-service relationship map, Web Bridge notes, `../../agent.md` link (line 11) | Update | Current | Stay root `AGENTS.md`; fix link (§5). Maintainers |
| `README.md` | Repo/service overview; `../../agent.md` link (line 3); route tree says dashboard lives in `(main)` (lines 11, 28) though source has `app/(app)/dashboard` | Update | Current | Stay root `README.md`; fix link and route group. Maintainers |
| `PRODUCT.md` | Audiences, purpose, positioning; stale constraints/commitments: dark-only, neon green `#00d992` on `#101010`, "premium green", name "Rayu / Rayu Code" (lines 28–33), read-first link (line 5) | Update | Current (stale) | Stay root `PRODUCT.md`; rebase on approved brand. Product |
| `DESIGN.md` | Visual contract; frontmatter purple `#895ef6`, paper/graphite (lines 6, 15, 29); stale green lines (151, 216, 222); title weight 600 (line 59); stale brand paths + `next/font` claim + broken link (lines 137, 166) | Update | Current (stale) | Stay root `DESIGN.md`; reconcile to live tokens + brand rule. Design + Frontend |
| `DESIGN.voltagent.bak.md` | Pre-rebrand Voltagent backup; hash-identical to template copy | Archive | Historical | `docs/archive/design/DESIGN.voltagent.bak.md`. Design |
| `SECURITY-AUDIT-REPORT.md` | Point-in-time security/bug audit dated 2026-10-20 (lines 3–5); 555 lines | Keep as historical record | Historical | `docs/audits/archive/SECURITY-AUDIT-REPORT-2026-10-20.md`. Security |
| `.rayu/swarm/FRONTEND.md` | Old AGENTIX token note (`#00FF88` on `#030507`, Orbitron/DM Mono/Inter, lines 7–27), old `app/page.tsx` routes; broken link (line 3) | Archive | Historical | `docs/archive/design/FRONTEND.agentix.md`. Frontend |
| `.rayu/swarm/REVIEW.md` | Undated internal review report with hard-coded `/home`-prefixed machine paths; hash-identical to template copy | Archive | Historical | `docs/audits/archive/REVIEW.md`. Engineering |
| `.github/pull_request_template.md` | PR checklist (lint/typecheck/test, supportBot sync, no secrets, screenshot) | Keep | Current | Stay `.github/`. Maintainers |
| `.agents/skills/awesome-design-md/SKILL.md`, `.agents/skills/awesome-design-md/references/brands.md` | Vendored design skill, identical in both roots | Excluded scope (vendor/tooling) | — | Remains vendored tooling; not project documentation |

### 3.2 Historical workspace — `../documents-template/` (template-relative)

| File | What it is | Verdict | Era | Proposed canonical destination / owner |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | Older copy of current `AGENTS.md`; diff is only the missing `Read first` line | Archive (duplicate) | Historical | Current root `AGENTS.md` is canonical. Docs |
| `README.md` | Older copy of current `README.md`; diff is only the missing `Read first` block | Archive (duplicate) | Historical | Current root `README.md` is canonical. Docs |
| `PRODUCT.md` | Older copy; diff is only the missing read-first block | Archive (duplicate) | Historical | Current root `PRODUCT.md` is canonical after update. Product |
| `DESIGN.md` | Older copy: typography still Inter + Instrument Serif italic (lines 43–80, 165), no read-first block | Archive (superseded) | Historical | Current `DESIGN.md` is canonical after reconcile. Design |
| `DESIGN.voltagent.bak.md` | Hash-identical backup | Archive (duplicate) | Historical | Same as §3.1. Design |
| `SECURITY-AUDIT-REPORT.md` | Hash-identical report | Archive (duplicate) | Historical | Same as §3.1. Security |
| `RAYU.md` | Rayu-managed project-context stub for `rayu-web`; lists top-level dirs including `docs` (absent at `3e20b55`), verification commands | Reuse structure only | Future | Adopt as `rayu-web/RAYU.md` once `docs/` exists. Maintainers |
| `INSTALL_NO_RESTRICTIONS.md` | 2026-12-20 installer research/plan (Windows SAC, macOS TCC, `$0` paths; references `rayu-web/public/install-desktop.*`) | Archive (extract open actions if still active) | Historical | `docs/archive/research/INSTALL_NO_RESTRICTIONS.md`. Release engineering |
| `dot-rayu/swarm/FRONTEND.md` | Older copy of the AGENTIX note (missing read-first line) | Archive (duplicate) | Historical | Same as `.rayu/swarm/FRONTEND.md`. Frontend |
| `dot-rayu/swarm/REVIEW.md` | Hash-identical to `.rayu/swarm/REVIEW.md` | Archive (duplicate) | Historical | Same as §3.1. Engineering |
| `my-docx/README.md` | 2026-12-28 rebrand workspace handoff: sibling roots, live URLs, mandatory brand rule (lines 54–66), product-site state, casting verdicts, gotchas; paths point outside this repo | Reuse structure only (extract brand rule + asset map) | Historical | Brand rules → `docs/brand/BRAND.md`; rest → `docs/archive/rebrand/README.md`. Brand + Design |
| `my-docx/README-Nested.md` | Pointer to the no-space Vite sibling root | Archive | Historical | `docs/archive/rebrand/README-Nested.md`. Docs |
| `my-docx/PROJECT_UNDERSTANDING.md` | Early asset audit (mascot, typography, concepts; 4 experiences) | Archive | Historical | `docs/archive/rebrand/PROJECT_UNDERSTANDING.md`. Design |
| `my-docx/WEBSITE_UI_FLOW.md` | 2026-12-28 planning-only blueprint (948 lines): precedence §1.1, route plan §5.1, tokens §7.3, typography §7.4; different IA and tokens | Archive | Historical | `docs/archive/rebrand/WEBSITE_UI_FLOW.md`. Design |
| `my-docx/agent.md` | 2026-12-28 1,273-line "The Relay" planning guide: mandatory brand rule (lines 7–21), route truth 72 (line 86), colour conflict (lines 176–194), typography (218), casting verdicts (134–174); paths assume `web-flow/rayu-web`; Khmer variant on line 230 | Reuse structure only (extract mandatory brand rule + colour analysis) | Historical | Brand rule → `docs/brand/BRAND.md`; doc → `docs/archive/rebrand/agent.md`. Brand + Design |
| `my-docx/animation-guide.md` | 299-clip fox animation study catalogue (internal; never publish) | Archive | Historical | `docs/archive/rebrand/animation-guide.md`. Design |
| `my-docx/rayu_code_agent_design_instruction.md` | 2026-12-27 redesign brief ("One request. One orchestrator. A team of agents.", dark-first visual direction, animated signature component); superseded | Archive | Historical | `docs/archive/rebrand/rayu_code_agent_design_instruction.md`. Design |
| `my-docx/RayuCode Rebranding Report.docx` | 2026-12-29 identity reference, 2 pages/4 images: §01 logo/wordmark, §02 color, §03 typography, §04 example, §05 final check; "Recommended marks a new suggestion" | Keep (brand authority) | Current | `docs/brand/RayuCode Rebranding Report.docx` + distilled `docs/brand/BRAND.md`. Brand |

### 3.3 `my-docx/rayu-web-plan/` — 89 files (3 shared + 86 briefs)

| File | What it is | Verdict | Era | Proposed canonical destination / owner |
| --- | --- | --- | --- | --- |
| `README.md` | Page index: 86 briefs = 76 existing + 8 proposed + 2 special; journey/phase tables; host boundaries; redirects | Update (stale statuses and counts) | Future/reference | `docs/plans/rayu-web-plan/README.md` or archive. Design + Docs |
| `GENERAL-RULES.md` | Blue Aurora system: §1 brief format, §2 brand assets, §3 nine-hex dark-only palette + contrast, §4 type scale, §6 motion, §7 states, §8 accessibility, §12 QA, §13 known exceptions (76 templates; 72 in agent.md) | Reuse structure only (brief/QA/state structure; palette/theme/type scale values remain proposals to align with the decided Blue Aurora refinement) | Future (proposal) | [PROPOSAL.md](../design-system/PROPOSAL.md) or plan folder. Design |
| `NAVIGATION.md` | Nav/footer/journey/active-state spec; Product menu lists CLI/VS Code/Desktop/Studio/Swarm and `/#swarm` (§2, §4, §9); dark-only theme rules (§11) | Reuse structure only / Update | Future (stale vs `lib/siteNav.ts`) | Plan folder. Design + Frontend |
| 86 briefs (enumerated below) | One `page.md` per route following the GENERAL-RULES brief format | Reuse structure only (extract brief template/sections; archive as a set) | Future (proposal) with stale "Current" claims | `docs/plans/rayu-web-plan/` (reference) or `docs/archive/plans/`. Design |

**Brief enumeration (86 `page.md` files, grouped as in the plan README):**

| Journey (count) | Brief paths | Status notes (verified) |
| --- | --- | --- |
| Discover (13) | `page.md`, `product/page.md`, `product/cli/page.md`, `product/vscode/page.md`, `product/desktop/page.md`, `product/swarm/page.md`, `about/page.md`, `about/events/page.md`, `social/page.md`, `concept/page.md`, `brand/page.md`, `brand/typography/page.md`, `brand/mascot/page.md` | 4 product pages marked Proposed now exist in `app/(main)/product/`; `product/swarm/page.md` is Proposed but no route exists (retired in `3e20b55`); `about/events` still Proposed; `brand*` exists but is gated per GENERAL-RULES §13 |
| Install and learn (7) | `download/page.md`, `docs/page.md`, `docs/[slug]/page.md`, `faq/page.md`, `changelog/page.md`, `chatbot/page.md`, `miniapp/page.md` | Existing routes in source |
| Compare, buy and sign in (13) | `models/page.md`, `models/[modelCode]/page.md`, `plans/page.md`, `credits/page.md`, `terms/page.md`, `privacy/page.md`, `refund-policy/page.md`, `sign-up/page.md`, `sign-in/page.md`, `checkout/page.md`, `checkout/status/page.md`, `billing/page.md`, `billing/invoices/[id]/page.md` | `checkout` and `checkout/status` Proposed, not built; `billing`, `billing/invoices/[id]`, `credits` are existing redirects |
| Device sign-in (3) | `cli-login/page.md`, `vscode-login/page.md`, `studio-login/page.md` | Existing routes in source |
| Account workspace (16) | `dashboard/page.md`, `dashboard/usage/page.md`, `dashboard/credits/page.md`, `dashboard/plan/page.md`, `dashboard/api-keys/page.md`, `dashboard/models/page.md`, `dashboard/models/request/[modelCode]/page.md`, `dashboard/referrals/page.md`, `dashboard/team/page.md`, `dashboard/team/new/page.md`, `dashboard/team/[slug]/page.md`, `dashboard/team/[slug]/invite/[token]/page.md`, `dashboard/team/[slug]/join/[token]/page.md`, `dashboard/apps/page.md`, `dashboard/settings/page.md`, `dashboard/invoices/[id]/page.md` | Existing routes under `app/(app)/dashboard/` |
| Staff console (32) | `admin/sign-in/page.md`, `admin/page.md`, `admin/analytics/page.md`, `admin/model-analytics/page.md`, `admin/users/page.md`, `admin/users/[id]/page.md`, `admin/organizations/page.md`, `admin/organizations/[id]/page.md`, `admin/plans/page.md`, `admin/credit-settings/page.md`, `admin/team-plans/page.md`, `admin/invoice-settings/page.md`, `admin/invoices/page.md`, `admin/invoices/[id]/page.md`, `admin/promo-codes/page.md`, `admin/referrals/page.md`, `admin/payments/page.md`, `admin/billing/page.md`, `admin/providers/page.md`, `admin/models/page.md`, `admin/model-policies/page.md`, `admin/model-access-requests/page.md`, `admin/media/page.md`, `admin/audio/page.md`, `admin/studio/page.md`, `admin/model-order/page.md`, `admin/testimonials/page.md`, `admin/pop-messages/page.md`, `admin/feedback/page.md`, `admin/access-control/page.md`, `admin/login-logs/page.md`, `admin/audit/page.md` | Existing routes under `app/admin/`; `credit-settings` and `team-plans` are redirects to `/admin/plans` |
| Handoffs and fallback (2, Special) | `studio/page.md`, `not-found/page.md` | Existing `/studio` 308 handoff and global 404; special briefs, not new pages |

All briefs cite `web-flow/rayu-web/...` as their "Current source" path prefix (e.g. `admin/analytics/page.md` Status line); the current repo is flat (`app/...`, `lib/...`). Treat those as stale path references.

### 3.4 Vendor/tooling excluded by scope (grouped)

| Group | Location | Count | Why excluded |
| --- | --- | --- | --- |
| Vendored third-party skill | `documents-template/my-docx/ui-ux-pro-max-skill/**` | 157 `.md` | Third-party clone with its own `.git` (named as vendored in `my-docx/README.md` casting table) |
| Vendored design skill (template) | `documents-template/.agents/skills/awesome-design-md/**` | 2 `.md` | Vendored skill; hash-identical copy of the repo files |
| Vendored design skill (repo) | `rayu-web/.agents/skills/awesome-design-md/**` | 2 `.md` | Same skill; tooling, not project documentation |
| Framework docs | `rayu-web/node_modules/next/dist/docs/**` | vendor (19 in `01-getting-started/`) | Next.js reference docs; the project-structure guide was read, not inventoried as project docs |

## 4. What to keep

- **Repository entry points:** `README.md`, `AGENTS.md`, `PRODUCT.md`, `DESIGN.md` (all updated), `.github/pull_request_template.md`.
- **Brand authority:** the Rebranding Report (name, logo, typefaces, contrast rules) plus a new in-repo `docs/brand/BRAND.md` distilled from Report §01–§05, `agent.md` §Mandatory brand rule, and `rayu-web-plan/GENERAL-RULES.md` §2 (naming, logo `public/brand/Fox.svg`, fonts via `public/brand/brand.css`, Khmer `រាយុកូដ`, palette/theme decision record).
- **Design system truth for now:** the tokens and preference script in `app/(main)/_site/site.css`, `app/blue-aurora.css`, and `app/layout.tsx` — documented in `DESIGN.md`; target refinements go to [PROPOSAL.md](../design-system/PROPOSAL.md).
- **Route truth for now:** `app/**/page.tsx` at `3e20b55` (80 templates); `lib/siteNav.ts` as current navigation truth.
- **Historical records to preserve but de-emphasise:** `SECURITY-AUDIT-REPORT.md`, `.rayu/swarm/REVIEW.md`, `DESIGN.voltagent.bak.md`, `.rayu/swarm/FRONTEND.md`, and the external rebrand/planning set.
- **Reusable template:** `RAYU.md` (project-context stub) once `docs/` exists.

## 5. Missing `../../agent.md`

Every current-repo doc that points at the mandatory brand rule is broken:

| File and line | Link text | Resolves from repo root to | Exists? |
| --- | --- | --- | --- |
| `README.md:3` | `../../agent.md` | Outside repository (`../../agent.md`) | No |
| `AGENTS.md:11` | `../../agent.md` | Outside repository (`../../agent.md`) | No |
| `PRODUCT.md:5` | `../../agent.md` | Outside repository (`../../agent.md`) | No |
| `DESIGN.md:137` | `../../agent.md` | Outside repository (`../../agent.md`) | No |
| `DESIGN.md:166` | `../../agent.md#mandatory-brand-rule` | Outside repository (`../../agent.md`) | No |
| `.rayu/swarm/FRONTEND.md:3` | `../../../../agent.md` | Outside repository (`../../agent.md`) | No |

- No `agent.md` exists in the repo root or at the resolved path. The only existing file with that name is `../documents-template/my-docx/agent.md` (template-relative; historical planning guide, 1,273 lines), outside the repository.
- **Root cause:** the current docs were copied from the nested workspace layout (`rebranding-rayu /web-flow/rayu-web/`), where `../../agent.md` resolved to the workspace-root `agent.md`. At repo root the relative links escape the repository.
- **Recommendation:** do not copy the whole historical guide; extract its mandatory brand rule (lines 7–21) into `docs/brand/BRAND.md` (or a root `agent.md` if tooling requires that name) and repoint the six links. Keep the 1,273-line planning guide in the archive.

## 6. Contradiction register (exact references)

| Topic | Source A | Source B | Current source evidence | Recommended resolution |
| --- | --- | --- | --- | --- |
| Product name spelling | Report §01 "Logo & wordmark" and §05 "Final check": write `RayuCode` as one word, capital R and C; do not write "Rayu Code", "Rayucode" or "RAYUCODE" | `rayu-web-plan/GENERAL-RULES.md` §2: English wordmark `RayuCode` in lockup, "running prose uses 'Rayu Code'"; `DESIGN.md` frontmatter `name: Rayu Code` + heading; `PRODUCT.md` §Positioning/Brand Commitments; `my-docx/agent.md` line 1 | `app/layout.tsx:31-36` metadata and `applicationName` use "Rayu Code"; grep over `app/**/*.ts,tsx` finds 65 "Rayu Code" vs 446 "RayuCode" | D1: `RayuCode` everywhere user-facing; update docs and later metadata |
| Khmer brand name | `my-docx/agent.md` §Mandatory brand rule line 19: always `រាយុកូដ` (short vowel), including dynamic/escaped strings; `GENERAL-RULES.md` §2 and `my-docx/README.md` line 65 agree | `my-docx/agent.md` §One creative plate for About line 230: `“រ៉ាយូ កូដ”` (different diacritics and spacing) | Current `DESIGN.md` uses the mandatory-rule wording without spelling examples | Enforce `រាយុកូដ` in `BRAND.md`; fix or archive the historical line |
| Purple vs green in current docs | `DESIGN.md` frontmatter/§Colors: primary `#895ef6`, paper `#f7f7f4`, graphite `#11110e` (lines 6, 15, 29, 158) | `PRODUCT.md` §Capabilities line 28: dark only, neon green `#00d992` on `#101010`; §Brand Commitments line 32: "premium green"; `DESIGN.md` §Overview line 151 "Green appears on the main action…"; Decisions Log lines 216 and 222 still say green `#0f7b4f` | `app/(main)/_site/site.css:33-58,107-128` defines blue tokens (`#3b8bff`, `#006eff`, light canvas `#f4f8ff`, dark canvas `#050b1c`); `app/blue-aurora.css` exists | D2: rewrite both docs from live tokens; delete green/purple leftovers; record current vs proposal |
| Brand report palette vs live/proposal palette | Report §02 "Color" web home palette: canvas `#FFFFFF`, soft `#F4F8FE`, headings `#102442`, body `#405574`, action `#1957DC`; §04 example repeats it | `GENERAL-RULES.md` §3: nine-hex dark-only palette `#050B1C/#08112A/#0B1433/#1B315A/#006EFF/#3B8BFF/#FFFFFF/#B9CFF0/#8FA8D8`, forbids teal/violet and old previews; `site.css` uses a refined blue set with light and dark themes | Report §02 is not labelled "Recommended"; report preamble says only "Recommended" items are new suggestions and everything else restates current brand files | D3: the direction is decided (refine current Blue Aurora); reconcile these values as proposals in [PROPOSAL.md](../design-system/PROPOSAL.md) and [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md), then record one palette contract in `BRAND.md` |
| Theme mode | `PRODUCT.md` §Capabilities line 29: light mode undecided; `DESIGN.md` §Colors line 156: light is server default, follows OS | `GENERAL-RULES.md` §3.1: single dark theme, no `rayu-theme` toggle, no light tokens, no OS mode; `NAVIGATION.md` §11: remove theme controls ("Blue Aurora is dark-only") | `app/layout.tsx:15,26,59`: `rayu-theme` light or dark, default dark; both themes defined in `site.css` | Decided: dark default + light support; record in `DESIGN.md`/`PRODUCT.md` and retire the plan's dark-only rule if the plan is retained |
| Typefaces | Report §03; `agent.md` §Mandatory brand rule lines 13–19; `GENERAL-RULES.md` §2/§4 — Rayu Custom Color Regular (Latin display), Rayu Khmer Regular (Khmer display), Kantumruy Pro variable (body/UI) | Template `DESIGN.md` §Typography (lines 43–80, 165): Inter everywhere + Instrument Serif italic; `WEBSITE_UI_FLOW.md` §7.4 (lines 368–378): Inter UI/reading; `.rayu/swarm/FRONTEND.md` §1: Orbitron/DM Mono/Inter | `public/brand/brand.css` registers the three brand faces; `app/layout.tsx:6-13` documents `/brand/brand.css` and `--rayu-heading`/`--rayu-body` | D2/D4: brand faces are the contract; archive Inter/Orbitron docs |
| Display weight | Report §03 and `GENERAL-RULES.md` §2: Rayu Custom Color/Rayu Khmer ship Regular only; never synthesise bold | `DESIGN.md` frontmatter `title.fontWeight: 600` with font family "Rayu Custom Color, Rayu Khmer" (line 59) | `public/brand/brand.css` `--rayu-heading` stack; brand faces ship Regular 400 | D2: change display roles to weight 400; use Kantumruy Pro for emphasis in body |
| Minimum type size | Report §03: 16px body on 1.5 line-height, 13px captions; `GENERAL-RULES.md` §4: 14px minimum readable | `DESIGN.md` §Typography line 168: "No functional text is set below 11px" | — | Align `DESIGN.md` to approved scale (14px minimum, 13px captions per report) |
| Route counts | `my-docx/agent.md` §Route truth line 86: 72 templates = 23 main + 1 miniapp + 16 dashboard + 32 staff | `rayu-web-plan/README.md` intro and GENERAL-RULES §13: 76 existing page templates (main 27) + 8 proposed + 2 special = 86 briefs | Python walk of `app/**/page.tsx` at `3e20b55`: 80 = 31 main + 1 miniapp + 16 dashboard + 32 admin; `/product`, `/product/cli`, `/product/vscode`, `/product/desktop` exist | D5: adopt 80; refresh plan counts/statuses |
| Proposed product routes now built | `rayu-web-plan/README.md` Discover table marks `/product`, `/product/cli`, `/product/vscode`, `/product/desktop` as Proposed; each brief's `Status:` says "not built" | — | `app/(main)/product/{page,cli,vscode,desktop}/page.tsx` exist; `lib/siteNav.ts:32-35` links them | Mark these Existing in any retained plan |
| Swarm listing | `rayu-web-plan/README.md` Discover lists `/product/swarm` Proposed; `product/swarm/page.md` says Proposed; `NAVIGATION.md` §2/§4/§9 includes a Swarm menu item and `/#swarm` | — | No `app/(main)/product/swarm`; `lib/siteNav.ts:32-36` lists overview, cli, vscode, desktop, studio and no Swarm; HEAD `3e20b55` is "…retire Swarm product listing" | Mark Swarm retired in plan/navigation; no new Swarm route without owner decision |
| Route scheme | `WEBSITE_UI_FLOW.md` §5.1: `/features/`, `/get-started/`, `/docs/<category>/<slug>/`, `/help/`, `/search/?q=`, `/404.html`, trailing slashes | `rayu-web-plan/README.md` redirects + current app routes: `/download`, `/docs/[slug]`, `/faq`, `/plans`, `/studio-login` and 308s (`/pricing`→`/plans`, `/account`→`/dashboard`, `/studio`→`studio.rayucode.com`); `agent.md` line 82 redirect truth | `app/(main)/` route list at `3e20b55` has no `/features`, `/get-started`, `/help`, `/search` | Archive `WEBSITE_UI_FLOW.md`; current app + refreshed plan are route truth |
| README route group | `README.md` lines 11 and 28: dashboard shown inside `(main)` and `(main)/dashboard` | `rayu-web-plan/README.md` How plan is organised: `dashboard/page.md` covers `app/(app)/dashboard/page.tsx` | Source has `app/(app)/dashboard/` (16 templates); `app/(main)/` has 31 templates without dashboard | Fix README wording |
| Asset paths + font loading | `DESIGN.md` line 166: project-root paths `brand/Fox.svg`, `brand/RayuCustom-Color.ttf`, `text/khmer/RayuKhmer-Regular.ttf`, `brand/KantumruyPro-*.woff2`; "Fonts load through `next/font`" | `my-docx/README.md` line 66: app self-hosts from `public/relay/` registered in `app/globals.css` | Actual files: `public/brand/Fox.svg`, `public/brand/RayuCustom-Color.ttf`, `public/brand/RayuKhmer-Regular.ttf`, `public/brand/KantumruyPro-*.woff2`, `public/brand/brand.css` (plus duplicate copies in `public/relay/`); `app/layout.tsx:6-13` says fonts load via `/brand/brand.css`, no `next/font` import | Update `DESIGN.md` paths/loading statement; decide which directory is canonical and remove duplicate story |
| Historical path prefixes | `rayu-web-plan` briefs and `agent.md` line 32 use `web-flow/rayu-web/...` paths | Current repo paths are flat (`app/...`, `lib/...`, `public/...`) | Repo root has `app/`, no `web-flow/` directory | Treat plan as historical reference; strip prefixes if any brief is retained |
| `docs/` expectation vs repo | `documents-template/RAYU.md` managed block lists top-level directories `.github`, `.rayu`, `app`, `components`, `docs`, `jest`, `lib`, `public`, `scripts`, `types` | — | At `3e20b55` there is no `docs/` directory; the audit set adds `docs/audits/` (including this file) | Adopt `RAYU.md` and make `docs/` the durable home for audits/brand/plans |

## 7. Historical vs current vs future

| Layer | Authority | Notes |
| --- | --- | --- |
| Observed current product (code) | `app/**`, `lib/**`, `public/brand/**` at `3e20b55` | 80 route templates; blue tokens with dark default + light; brand fonts through `public/brand/brand.css`; metadata still uses "Rayu Code" |
| Current docs to update | `README.md`, `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.github/pull_request_template.md` | Stale brand, theme, path and route-group statements listed in §6 |
| Current brand authority | `RayuCode Rebranding Report.docx` (2026-12-29) + mandatory brand rule (extracted from `agent.md`) | `RayuCode` one word; `public/brand/Fox.svg`; Rayu Custom Color / Rayu Khmer / Kantumruy Pro; Khmer `រាយុកូដ`; palette values still proposals (D3) |
| Future proposal | [PROPOSAL.md](../design-system/PROPOSAL.md) and [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md), refreshed Blue Aurora plan, `/about/events`, `/checkout`, `/checkout/status` | Current site flow is the intended flow and old plans are reference only; specific token/design values remain proposals |
| Historical archive | Everything else under `documents-template`, plus `DESIGN.voltagent.bak.md`, `.rayu/swarm/FRONTEND.md`, `.rayu/swarm/REVIEW.md`, `SECURITY-AUDIT-REPORT.md` as a dated record | Reference only; no authority over current implementation |

## 8. Actionable decisions (sequencing)

1. **Brand (D1/D3):** apply the decided `RayuCode` one-word spelling and `រាយុកូដ`; keep the specific palette values as proposals in [PROPOSAL.md](../design-system/PROPOSAL.md) and [08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md) while publishing `docs/brand/BRAND.md` and copying the report into `docs/brand/`.
2. **Design + Frontend (D2/D8):** rewrite `DESIGN.md` and `PRODUCT.md` for the decided refinement of the current Blue Aurora (dark default + light support, darker accessible blue for white labels, current site flow intended); remove green/purple remnants, display weight 600, 11px minimum, stale `next/font`/path claims; record target values in [PROPOSAL.md](../design-system/PROPOSAL.md).
3. **Docs + Brand (D4):** create the in-repo brand rule and repoint the six `agent.md` links.
4. **Docs + Design (D5/D7):** mark `rayu-web-plan` reference-only; update counts to 80, flip the four built product pages to Existing, mark Swarm retired, keep `/about/events`, `/checkout`, `/checkout/status` as future proposals, and align navigation notes with `lib/siteNav.ts`.
5. **Maintainers (D8/D9):** fix `README.md` route-group and dashboard wording; adopt `RAYU.md`; later add Markdown link/naming/inventory checks to CI.
6. **Docs (D6):** after approval, move archives listed in §3 to `docs/archive/` and `docs/audits/archive/`, add an index, and delete duplicate copies only after confirming nothing references them.

## 9. Verification performed

- **Python inventory:** 11 tracked Markdown files in `rayu-web` at `3e20b55` via `git ls-tree` (9 project-owned + 2 vendored; other new files under `docs/audits/` are not part of this inventory); 265 in `documents-template` = 106 relevant (17 non-plan + 89 plan) + 159 vendored; 86 plan briefs; 80 route templates (31 main, 1 miniapp, 16 dashboard, 32 admin). All paths enumerated in §3.1–§3.4 exist.
- **Markdown check:** fenced blocks balanced, every table row has a consistent column count, no trailing whitespace or tab characters, and every enumerated inventory path exists in its stated root. Links to companion documents ([08-RECOMMENDATIONS.md](08-RECOMMENDATIONS.md), [PROPOSAL.md](../design-system/PROPOSAL.md)) are forward references not present at write time.
- **`git diff --check`:** exit 0, no output for the working tree. The new untracked file was checked with `git diff --no-index --check /dev/null docs/audits/05-DOCUMENT-GAP-ANALYSIS.md`: no whitespace errors (exit 1 is only the expected files-differ result). `git status --short` shows the pre-existing `M next-env.d.ts`, `M package-lock.json`, and the new untracked `docs/` tree.
