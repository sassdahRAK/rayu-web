# 06 — UI Inconsistency Register


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

**Baseline:** `3e20b559750cb2a846f9d841fad8ed918af811f0` (`main`) · **Audit date:** 2026-12-31

**Scope:** Phase 1 only — inconsistencies found by static inspection of shared/duplicated controls across `app/(main)`, `app/(app)`, `app/admin`, `app/miniapp`, `components/`, CSS, and `public/brand`. Component ownership and reuse gaps are catalogued in [03-COMPONENT-INVENTORY.md](./03-COMPONENT-INVENTORY.md).

**Method:** source inspection at the baseline commit. Every item below states the observed code, the impact, a suggested change, and verification criteria. No runtime checks were run; WCAG and live-browser findings belong in audit doc 07, and target-state proposals in [08-RECOMMENDATIONS.md](./08-RECOMMENDATIONS.md). Values mentioned as current are observed code, not proposed targets.

**Priority definitions**

- **P0** — confirmed breakage that blocks use or ships a misleading/broken UI everywhere.
- **P1** — single-source-of-truth violation that already produces a visibly wrong result or that misleads every future change.
- **P2** — structural duplication/compatibility debt that causes drift, inconsistent results between screens, or high regression risk.
- **P3** — cleanup, naming, or polish-level divergence.

## Summary

| ID | Priority | Finding | Primary evidence |
|---|---|---|---|
| UI-01 | P1 | Portalled sign-out confirm paints violet primary on Blue Aurora surfaces | `globals.css:194–219` vs `console.css:39`, `site.css:33` |
| UI-02 | P1 | Foundation comments describe the wrong design worlds | `globals.css:1–16`, `admin.css:1–25`, `blue-home.css:1–14` vs shipped tokens |
| UI-03 | P2 | Dialog/overlay stack fragmented; one rationale comment is stale | 18 files with inline dialogs; `ConfirmSignOut.tsx:37–41` vs `ui.tsx:363–481` |
| UI-04 | P2 | Token tables duplicated across ≥10 CSS scopes | `site-header.css:17–121`, docs/plans/models/auth/miniapp modules |
| UI-05 | P2 | Admin runs two button systems; product runs 8 button systems | `admin.css:1880–1940` vs `admin.css:721–779`; 40 vs 16 admin usages |
| UI-06 | P2 | No toast/feedback primitive; duplicated banners; string-prefix message tone | console banner repeats; `users/[id]/page.tsx:880` |
| UI-07 | P2 | Table fragmentation + unlayered global `table/th/td` rules apply to every world | `globals.css:701–740`, `ui.tsx:185–227`, `models.module.css:54–56` |
| UI-08 | P2 | Chart palettes hardcoded and drifting; shared chart fallback is violet | `DailyCharts.tsx:8–16`, `AnalyticsGraphs.tsx:13–21`, `Charts.tsx:14–18` |
| UI-09 | P2 | Admin theming depends on a large legacy Tailwind-colour remap layer | 1,699 occurrences across 63 admin files; `admin.css:316–666` |
| UI-10 | P3 | Orphaned 1,716-line legacy homepage stylesheet | `app/(main)/_home/home.css` (no importer) |
| UI-11 | P3 | Empty/loading/error primitives differ per world and are hand-rolled | `EmptyState`/`Skeleton` shapes; no `error.tsx` in `(app)`/`admin` |
| UI-12 | P3 | Text glyphs used as icons beside Lucide; no shared icon-button/size scale | 63 files with glyph icons; `components/admin/ui.tsx:61–67` |
| UI-13 | P3 | Badge/pill/tag families proliferate with no shared tone map | `ui.tsx:129–176`, `admin.css:1746–1791`, `site.css:1083–1097` |
| UI-14 | P3 | Brand name spelling splits between "Rayu Code" and "RayuCode" in UI copy | 23 vs 52 TSX files; metadata `app/layout.tsx:31–36` |

**P0: none confirmed** by static inspection at this baseline.

---

## P1

### UI-01 — Portalled sign-out confirm paints a violet primary button on Blue Aurora surfaces

**Evidence**

- The shared sign-out dialog is rendered through `createPortal(..., document.body)` with `data-rayu-dialog=""` ([ConfirmSignOut.tsx:121–133](<../../components/app/ConfirmSignOut.tsx#L121-L133>)).
- Its token block forces `--primary: var(--brand-purple)` in light and dark ([globals.css:194–219](<../../app/globals.css#L194-L219>)); `--brand-purple` is `#6d4bd8` / `#895ef6` ([globals.css:56,126](<../../app/globals.css#L56>)).
- The Cancel button is styled inline with `background: var(--primary)` and `color: var(--on-primary-button)` ([ConfirmSignOut.tsx:177–186](<../../components/app/ConfirmSignOut.tsx#L177-L186>)).
- The console defines its action as Rayu blue (`--primary: var(--ba-accent, #3b8bff)`, [console.css:39](<../../app/(app)/console.css#L39>); dark [:103](<../../app/(app)/console.css#L103>)) and the public site as blue ([site.css:33](<../../app/(main)/_site/site.css#L33>), [:107](<../../app/(main)/_site/site.css#L107>)). Because the dialog lives in `document.body`, it cannot inherit `.rc`/`.rs` and resolves the violet values instead.
- Call sites include the console settings page ([settings/page.tsx:61](<../../app/(app)/dashboard/settings/page.tsx#L61>)), the site/docs account menu ([AccountMenu.tsx:44](<../../app/(main)/components/AccountMenu.tsx#L44>)), the blue header ([BlueHomeChrome.tsx:713](<../../app/(main)/components/BlueHomeChrome.tsx#L713>)) and admin ([AdminShell.tsx:194](<../../app/admin/AdminShell.tsx#L194>)).

**Impact**

Every signed-in sign-out confirmation in the blue product (site header, docs, console) shows a violet action button in an otherwise blue UI. It also means a future palette change must be applied in two places, and the dialog's surface colours (`#fafaf7` light/`#161613` dark, `[data-rayu-dialog]` block) never follow `.rs`/`.rc` surface changes.

**Suggested change**

Map the `[data-rayu-dialog]` action roles onto the active product palette (e.g. blue action roles consistent with the direction recorded by the design-system proposal), or give the portal a scope hook (`data-rayu-dialog` + product class) so it resolves the same `--primary`/`--on-primary-button`/`--canvas-soft` as the surface that opened it. Keep the amber warning tile and danger button as they are.

**Verification criteria**

- Opening sign-out confirm from console, docs and the blue header in light and dark: computed `background-color` of the Cancel button equals the surrounding product's action fill (not `#6d4bd8`/`#895ef6`).
- Admin confirm still resolves its own accent.
- `globals.css` `[data-rayu-dialog]` block no longer references `--brand-purple`.
- Contrast of the resulting label/fill pair is re-checked in doc 07.

### UI-02 — Foundation comments describe the wrong design worlds

**Evidence**

- [app/globals.css:1–16](<../../app/globals.css#L1-L16>) states a single violet accent marks primary action and that “the public site (`.rs` …), the console (`.rc` …) and the portalled sign-out dialog map the same role values”. The shipped `.rs` tokens are Blue Aurora blue ([site.css:31–104](<../../app/(main)/_site/site.css#L31-L104>)) and `.rc` maps `--primary` to `var(--ba-accent)` ([console.css:38–47](<../../app/(app)/console.css#L38-L47>)). `site.css:2` still titles the file “The Relay” while its values are Blue Aurora.
- [app/admin/admin.css:4–6](<../../app/admin/admin.css#L4-L6>) says admin is the “Same DESIGN.md / ‘Relay’ world as the public site (.rs) and the customer console (.rc): … one violet action accent”; public site and console are blue, not violet.
- [app/(main)/_home/blue-home.css:1–14](<../../app/(main)/_home/blue-home.css#L1-L14>) says “Blue Aurora homepage — the `/` route only”, while `SiteChrome` applies `.rs-blue` to `/`, `/download`, `/product`, `/models`, `/plans` and `/dashboard` ([SiteChrome.tsx:66–69](<../../app/(main)/components/SiteChrome.tsx#L66-L69>)); the file is imported globally by `SiteChrome` ([SiteChrome.tsx:14](<../../app/(main)/components/SiteChrome.tsx#L14>)).
- [app/(main)/docs/docs.module.css:4–9](<../../app/(main)/docs/docs.module.css#L4-L9>) has been updated to describe Blue Aurora; [app/(app)/console.css:1–29](<../../app/(app)/console.css#L1-L29>) is accurate. The three headers above contradict them.

**Impact**

Comments are the first thing a contributor reads before adding a control. Three authoritative-looking headers disagree with the compiled token values and with each other (two claim violet for `.rs`/`.rc`; one claims a single-route scope for a six-route remap). This is the mechanism that produced UI-01 and the client-side token copies in UI-04: new components are told to read the wrong palette/scope.

**Suggested change**

Rewrite the three comment headers to match shipped reality: Blue Aurora for `.rs` (all public routes) and `.rc` (console), Relay for `.admin-root` and the portalled dialog, Blue Aurora `.rs-blue` applied on the six route families listed by `SiteChrome`, and the current action-blue values. Keep the observed palette in the comment; do not bake proposal values into code comments.

**Verification criteria**

- `grep -n "violet\|Relay" app/globals.css app/admin/admin.css app/(main)/_home/blue-home.css app/(main)/_site/site.css` shows no statement that contradicts the token blocks in the same files.
- Each header names the exact scope selector(s) and routes it affects.
- Review against the token table in [03-COMPONENT-INVENTORY.md §1](./03-COMPONENT-INVENTORY.md).

---

## P2

### UI-03 — Dialog/overlay stack is fragmented and one rationale comment is stale

**Evidence**

- Two shared primitives exist: `Dialog` ([components/app/ui.tsx:363–481](<../../components/app/ui.tsx#L363-L481>), focus trap + Escape + scroll lock + focus restore, `role="dialog" aria-modal`, inline/non-portalled) and admin `ConfirmDialog` ([components/admin/ui.tsx:241–347](<../../components/admin/ui.tsx#L241-L347>), `role="alertdialog"`, Cancel focused first).
- `ConfirmSignOut` says it does not reuse `components/app/ui.tsx → Dialog` because that primitive is “a plain `role="dialog"` with no focus trap, no Escape handling, no initial focus, no `alertdialog` role and no focus restore” ([ConfirmSignOut.tsx:37–41](<../../components/app/ConfirmSignOut.tsx#L37-L41>)). The current `Dialog` has focus-in, Tab trap, Escape, focus restore and `aria-modal` ([components/app/ui.tsx:388–442,446–479](<../../components/app/ui.tsx#L388-L479>)); the claim is stale.
- 21 `role="dialog"` matches across 18 files (e.g. [media/page.tsx:913](<../../app/admin/(protected)/media/page.tsx#L913>), [CreatePlanModal.tsx:251–253](<../../app/admin/(protected)/plans/_components/CreatePlanModal.tsx#L251-L253>), [BudgetDialog.tsx:328–336](<../../app/admin/(protected)/model-analytics/_components/BudgetDialog.tsx#L328-L336>), [AudioModelDialog.tsx:167–175](<../../app/admin/(protected)/audio/AudioModelDialog.tsx#L167-L175>), [ProviderKeys.tsx](<../../app/admin/(protected)/providers/_components/ProviderKeys.tsx>)), using three overlay families (`.dialog-overlay/.dialog` [globals.css:845–867](<../../app/globals.css#L845-L867>) + [admin.css:928–958](<../../app/admin/admin.css#L928-L958>); `.au-modal-overlay/.au-modal-card` [admin.css:2022–2085](<../../app/admin/admin.css#L2022-L2085>); inline `fixed inset-0 z-50` shells — 15 in admin, e.g. [PlanPreviewPanel.tsx:322](<../../app/admin/(protected)/plans/_components/PlanPreviewPanel.tsx#L322>), [model-policies/page.tsx:508](<../../app/admin/(protected)/model-policies/page.tsx#L508>) — plus console [PacingSwitch.tsx:384, 440](<../../components/billing/PacingSwitch.tsx#L384-L440>)).
- One shared dismiss hook exists but serves two overlays ([useOverlayDismiss.ts:1–42](<../../app/admin/(protected)/providers/_components/useOverlayDismiss.ts#L1-L41>)); public dialogs are bespoke (docs search portal [DocsSearch.tsx:216–250](<../../app/(main)/docs/DocsSearch.tsx#L216-L250>), plan checkout [PlanCheckoutModal.tsx:457](<../../app/(main)/plans/PlanCheckoutModal.tsx#L457>), pop messages [PopMessages.tsx:301–411](<../../components/pop/PopMessages.tsx#L301-L411>)).

**Impact**

Behaviour (focus trap, Escape, scroll lock, portal use, mobile bottom-sheet treatment) varies by which copy a page inherited. The stale comment actively discourages reuse of the primitive that already implements the needed behaviour, so new destructive confirms copy `ConfirmSignOut` instead.

**Suggested change**

Adopt one dialog primitive per world (console: `components/app/ui.tsx Dialog` with an optional portal + alertdialog/danger mode; admin: one `Modal`/`ConfirmDialog` wrapper over the `au-modal-*` shell) and a single headless dismiss/focus hook reused by all admin overlays; replace inline `fixed inset-0` shells as screens are touched. Correct or delete the stale rationale in `ConfirmSignOut.tsx`.

**Verification criteria**

- Dialog inventory count (role=dialog/alertdialog without using a shared primitive) trends to zero.
- Every confirm dialog traps focus, closes on Escape, restores focus and locks body scroll identically; the differing overlay classes no longer appear inline.
- `ConfirmSignOut.tsx` comment matches the current `Dialog` capabilities.

### UI-04 — Token tables are duplicated across ≥10 CSS scopes

**Evidence**

- `.rs` tokens re-declared for the header: [site-header.css:17–121](<../../app/(main)/components/site-header.css#L17-L121>) (~90 values, dark + light block) — a third copy beside [site.css:31–175](<../../app/(main)/_site/site.css#L31-L175>) and [blue-home.css:26–86](<../../app/(main)/_home/blue-home.css#L26-L86>).
- Docs hardcodes the blue role set on `.app, .single, .notFound` ([docs.module.css:11–56](<../../app/(main)/docs/docs.module.css#L11-L56>)); plans and models each define `--action*`, `--link`, `--ok`, `--ok-tint` ([plans.module.css:9–20](<../../app/(main)/plans/plans.module.css#L9-L20>), [models.module.css:7–27](<../../app/(main)/models/models.module.css#L7-L27>)); auth defines a full `--a-*` table including Relay paper/ink ([auth.module.css:14–53](<../../app/(main)/_auth/auth.module.css#L14-L53>)).
- Module-local aliases: [BlueHomeChrome.module.css:25–32](<../../app/(main)/components/BlueHomeChrome.module.css#L25-L32>), [brand/layout.module.css:4–11](<../../app/(main)/brand/layout.module.css#L4-L11>), [TypeTester.module.css:21–28](<../../app/(main)/brand/_components/TypeTester.module.css#L21-L28>), [SubscriptionSpotlight.module.css:11–18](<../../app/(main)/components/SubscriptionSpotlight.module.css#L11-L18>), [supportChat.module.css:14–15](<../../app/(main)/components/supportChat.module.css#L14-L15>).
- The whole Relay palette is copied as `--mp-*` in [miniapp.module.css:3–54](<../../app/miniapp/miniapp.module.css#L3-L54>), including dark values, although the miniapp is the only consumer.
- Observable duplication seams: `--ok` literals in plans/models repeat the global `--success`; docs/header/plans/models hardcode the same blue hexes that live in `blue-aurora.css`; admin is violet while public/console are blue and the miniapp copy is violet too ([miniapp.module.css:12–17](<../../app/miniapp/miniapp.module.css#L12-L17>)) — the surface split is not recorded anywhere as intentional.

**Impact**

Every palette or blue-token refinement has to be edited in 10+ files and can be missed in one (site header vs page, docs vs site, miniapp vs app). It also hides which accent each surface is *supposed* to use.

**Suggested change**

Keep only the canonical tokens (`blue-aurora.css` `--ba-*`, `globals.css` roles) and derive local tokens from them (`--action: var(--ba-accent)`, `--ok: var(--success)`), leaving page modules only layout vars. Record the intended accent per surface in the design-system documentation owned by the recommendations track; do not change admin/miniapp accents as part of a token cleanup.

**Verification criteria**

- Raw hex colour literals remain only in the canonical token files (`blue-aurora.css`, `globals.css`, `admin.css` token block, and documented brand exceptions such as the KHQR band).
- Removing/changing one `--ba-accent` value updates `.rs`, `.rc`, the header, docs, plans and models consistently.
- Miniapp either derives from shared tokens or carries a documented rationale.

### UI-05 — Admin runs two button systems; the product runs eight

**Evidence**

- Admin button A: `.au-btn` and variants (32px min-height default, 28px small) at [admin.css:1880–1940](<../../app/admin/admin.css#L1880-L1940>), 16 TSX usages.
- Admin button B: legacy `.btn-primary / .btn-ghost / .btn-secondary` from [globals.css:452–557](<../../app/globals.css#L452-L557>) (base `min-height: 44px`, `padding: 10px 20px`), re-skinned at [admin.css:721–779](<../../app/admin/admin.css#L721-L779>) (padding 9px 15px, 13px text, **no min-height reset**, so 44px persists). Used in 40 admin files (`btn-primary`) and 31 (`btn-ghost`), e.g. [plans/page.tsx:658](<../../app/admin/(protected)/plans/page.tsx#L658>), [invoices/page.tsx:223](<../../app/admin/(protected)/invoices/page.tsx#L223>), [referrals/page.tsx:229](<../../app/admin/(protected)/referrals/page.tsx#L229>).
- Same screen can show both: [AdminShell.tsx:304](<../../app/admin/AdminShell.tsx#L304>) uses `au-btn au-btn-primary`, while content pages use `btn-primary`.
- Other worlds: console `Button`/`actionClass` ([ui.tsx:281–337](<../../components/app/ui.tsx#L281-L337>), sizes 36/44), gate CTA ([console.css:237–257](<../../app/(app)/console.css#L237-L257>)), public `hbtn` ([site.css:370–431](<../../app/(main)/_site/site.css#L370-L431>), 44px), models/docs/plans/home modules ([models.module.css:90–94](<../../app/(main)/models/models.module.css#L90-L94>), [docs.module.css:301–343](<../../app/(main)/docs/docs.module.css#L301-L343>), [plans.module.css:123–129](<../../app/(main)/plans/plans.module.css#L123-L129>), [sections.module.css:167–174](<../../app/(main)/_home/sections.module.css#L167-L174>)), confirm dialog inline button ([ConfirmSignOut.tsx:177–195](<../../components/app/ConfirmSignOut.tsx#L177-L195>)), KHQR inline button ([KhqrCard.tsx:99–107](<../../components/KhqrCard.tsx#L99-L107>)), miniapp `.retry` ([miniapp.module.css:137–153](<../../app/miniapp/miniapp.module.css#L137-L153>)).

**Impact**

Within admin, two “primary” buttons differ in height (44px vs 32px), padding and font size depending on which page they sit on; the legacy class remains the default because it is what pages copy. Product-wide, button height steps (28/32/36/40/44/46) and label weights diverge without a recorded scale.

**Suggested change**

Finish the admin migration to `au-btn` (or a thin `AdminButton` wrapper over it), keep the legacy selector as a documented bridge only, and state per-surface button height/weight rules in the design-system notes. Public page modules may legitimately differ in layout but should share one metric where the role is the same.

**Verification criteria**

- `grep -rl "btn-primary\|btn-ghost" app/admin components/admin --include=*.tsx` count decreases to zero (or files names only the documented bridge).
- No page renders both `.au-btn` and `.btn-primary` as unrelated primary actions.
- Inventory table in 03 §2.1 lists one primary button per world.

### UI-06 — No toast/feedback primitive; banners duplicated; message tone inferred from text

**Evidence**

- No toast provider or component exists (only comments mention toasts: [referrals/page.tsx:103](<../../app/(app)/dashboard/referrals/page.tsx#L103>), [media/page.tsx:212](<../../app/admin/(protected)/media/page.tsx#L212>)).
- Console repeats raw utility banners: the combination `rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)]` appears 11 times and `--danger-line` 25 times across console/shared files (e.g. [BillingOverviewSection.tsx:195,200](<../../app/(app)/dashboard/plan/BillingOverviewSection.tsx#L195-L200>), [team/[slug]/join/[token]/page.tsx:131](<../../app/(app)/dashboard/team/[slug]/join/[token]/page.tsx#L131>), [credits/page.tsx:440–448](<../../app/(app)/dashboard/credits/page.tsx#L440-L448>)); success uses the same raw pattern with `--success-*` ([BillingOverviewSection.tsx:195](<../../app/(app)/dashboard/plan/BillingOverviewSection.tsx#L195>)).
- Admin has `au-notice` tone classes ([admin.css:2087–2108](<../../app/admin/admin.css#L2087-L2108>)) used only by [StudioManagement.tsx:235,241,436](<../../app/admin/StudioManagement.tsx#L235>); other admin screens use ad-hoc rose text (e.g. [AddProviderWizard.tsx:282](<../../app/admin/(protected)/providers/_components/AddProviderWizard.tsx#L282>), [BudgetDialog.tsx:364](<../../app/admin/(protected)/model-analytics/_components/BudgetDialog.tsx#L364>)).
- [users/[id]/page.tsx:880](<../../app/admin/(protected)/users/[id]/page.tsx#L880>) selects colour by string inspection: `msg.startsWith('Error') ? 'var(--red)' : msg.includes('initiated') ? 'var(--warn)' : 'var(--green)'`.

**Impact**

Feedback looks different on every screen; success and error are hard to distinguish by structure; message severity depends on English wording, so localization or copy edits silently change colour.

**Suggested change**

Add a shared `Notice`/`Banner` primitive per world (or one shared component) with explicit `tone: info | success | warning | danger`, optional action, and the correct live-region role; reuse console tokens and the existing `au-notice` skin in admin; replace string-prefix tone logic with explicit tone state.

**Verification criteria**

- Inventory shows a single banner primitive used by the repeated console blocks and admin notices.
- No code derives presentation from message text (`startsWith`, `includes`).
- Live-region semantics are consistent (doc 07 verifies announcement behaviour).

### UI-07 — Table styling is fragmented and unlayered global table rules reach every world

**Evidence**

- `DataTable` ([ui.tsx:185–227](<../../components/app/ui.tsx#L185-L227>)) has 3 consumer files (dashboard, referrals, apps), while console also hand-rolls tables ([UsagePanels.tsx:144–160](<../../components/usage/UsagePanels.tsx#L144-L160>), [InvoiceDocument.tsx:306–320](<../../components/billing/InvoiceDocument.tsx#L306-L320>)).
- Admin uses `TableScroll` ([admin/ui.tsx:139–158](<../../components/admin/ui.tsx#L139-L158>), CSS [admin.css:870–893](<../../app/admin/admin.css#L870-L893>)) but most tables are raw Tailwind with legacy palette classes ([AuditTable.tsx:42–56](<../../components/admin/AuditTable.tsx#L42-L56>)).
- Public `/models` defines its own table reset ([models.module.css:54–56](<../../app/(main)/models/models.module.css#L54-L56>)) and `/plans` a comparison table ([PlansView.tsx:314](<../../app/(main)/plans/PlansView.tsx#L314>)).
- [globals.css:701–740](<../../app/globals.css#L701-L740>) ships **unlayered** `table`, `th`, `td`, `tr:hover` rules (margin-top, background, border, radius, font sizes) that apply to every table on every surface, including `.rc` and `.rs`. The same file documents at [globals.css:559–574](<../../app/globals.css#L559-L574>) that an earlier unlayered `.grid` rule beat Tailwind utilities and broke layout; the table rule is the same pattern (Tailwind utilities in `@layer utilities` lose to unlayered rules).

**Impact**

A new table anywhere inherits global margins/borders/background/borders-and-radius plus `td` font sizing that can override utility classes such as `DataTable`'s `m-0`, `border-none`, `[&_td]:text-[13px]` ([ui.tsx:205–221](<../../components/app/ui.tsx#L205-L221>)). Table density and chrome differ between console, admin and public pages, and regressions appear as unexplained spacing rather than a failed assertion.

**Suggested change**

Move the base table styling into a layer or scope it (e.g. under legacy selectors only) and make `DataTable`/admin `TableScroll` the explicit owners of table look inside their worlds; migrate console ad-hoc tables to `DataTable` where the shape fits.

**Verification criteria**

- Computed margin/border/font-size of a `DataTable` and a public model table match their component definitions in both themes (browser check in doc 07).
- No unlayered element selector in `globals.css` targets `table/th/td` for all worlds.
- Table inventory in 03 §2.9 shows one primitive per world plus explicit exceptions.

### UI-08 — Chart palettes are hardcoded and drift; shared chart fallback is violet

**Evidence**

- Shared charts: [components/Charts.tsx:14–18](<../../components/Charts.tsx#L14-L18>) resolves colours as `var(--primary, var(--green, #6d4bd8))` and `var(--primary-text, var(--green-dim, #6339bb))` — if a scope ever lacks `--primary`, charts fall back to violet.
- Admin model-analytics uses its own SVG charts with two hardcoded palettes that disagree: `DailyCharts.tsx` SERIES_PALETTE = `['#895ef6','#36c5ff','#a78bfa','#ffbd2e','#f46b7d','#38bdf8','#94a3b8']` ([DailyCharts.tsx:8–16](<../../app/admin/(protected)/model-analytics/_components/DailyCharts.tsx#L8-L16>)); `AnalyticsGraphs.tsx` DONUT_PALETTE = `['#895ef6','#60a5fa','#a78bfa','#f5b942','#f46b7d','#38bdf8','#94a3b8']` ([AnalyticsGraphs.tsx:13–21](<../../app/admin/(protected)/model-analytics/_components/AnalyticsGraphs.tsx#L13-L21>)). The cyan, amber and periwinkle slots differ.
- Admin analytics also renders charts from shared `Charts.tsx` ([admin/analytics/page.tsx:4](<../../app/admin/(protected)/analytics/page.tsx#L4>), [admin/(protected)/page.tsx:5](<../../app/admin/(protected)/page.tsx#L5>)), so two palette families appear in the same product area.

**Impact**

Series colours change meaning between views and are not theme-aware; a palette or accessibility pass must edit three files. The violet fallback also re-introduces the off-world accent if tokens are ever missing.

**Suggested change**

Define one chart token set (e.g. `--chart-1..n` plus series semantic aliases) per world, drive both admin chart families and `Charts.tsx` from it, and replace the violet fallback chain with the active token only.

**Verification criteria**

- No `#hex` literals in `DailyCharts.tsx`, `AnalyticsGraphs.tsx` or `Charts.tsx` colour constants.
- The same series index renders the same colour in shared-chart and admin-analytics views within one theme.
- Doc 07 confirms non-colour cues for series differentiation where required.

### UI-09 — Admin theming depends on a large legacy Tailwind-colour remap layer

**Evidence**

- [admin.css:316–666](<../../app/admin/admin.css#L316-L666>) re-points legacy classes (`.text-slate-*`, `.bg-white/5`, `.bg-emerald-500/*`, `.border-rose-500/*`, arbitrary hex text, etc.) onto admin tokens.
- 1,699 occurrences of those legacy colour classes remain across 63 admin TSX files (e.g. [AuditTable.tsx:45–73](<../../components/admin/AuditTable.tsx#L45-L73>), [AddProviderWizard.tsx:282](<../../app/admin/(protected)/providers/_components/AddProviderWizard.tsx#L282>)).
- `ModelDiscountBadge` default variant similarly uses emerald utility classes and relies on this remap ([ModelDiscountBadge.tsx:36–44](<../../components/ModelDiscountBadge.tsx#L36-L44>)).

**Impact**

The remap only covers the exact class names listed. A new admin component using a Tailwind colour not in the list (or a different opacity variant) will render in the raw Tailwind palette on a violet/paper theme with no error. The layer is also implicitly the admin's status-colour system, making tone changes hazardous.

**Suggested change**

Migrate admin screens to role tokens/`au-chip`/`au-notice`/`au-btn` components incrementally; until then add a lint/CI check that forbids Tailwind colour utilities in `app/admin`/`components/admin`, with an explicit allowlist for the bridge.

**Verification criteria**

- New admin PRs cannot add raw Tailwind palette classes.
- Legacy-colour occurrence count is tracked downward.
- Admin pages render identically before/after any removal of a remap rule (browser check in doc 07).

---

## P3

### UI-10 — Orphaned 1,716-line legacy homepage stylesheet

**Evidence**

- [app/(main)/_home/home.css](<../../app/(main)/_home/home.css>) defines `.rh`-scoped Relay tokens ([:9–30](<../../app/(main)/_home/home.css#L9-L30>)) and 600+ rule blocks, but no module, page or stylesheet imports it: only `blue-home.css` is imported by [HomePage.tsx:27](<../../app/(main)/_home/HomePage.tsx#L27>) and [SiteChrome.tsx:14](<../../app/(main)/components/SiteChrome.tsx#L14>). No `className="rh…"` or `--rh-*` reference exists in TSX.
- [relay-stage.css:5](<../../app/(main)/_home/relay-stage.css#L5>) still references `.rh in home.css` in a comment.

**Impact**

Dead CSS is shipped in the repository, misleads readers about which palette the homepage uses, and suggests a homepage theme that no longer renders.

**Suggested change**

Delete `home.css` and update the `relay-stage.css` comment after a grep for dynamic class construction confirms no consumer.

**Verification criteria**

- `grep -rn "home.css\|--rh-\|className=\"rh" app components` returns only `blue-home.css` references.
- `npm run typecheck`/`npm run lint` still pass after removal (when the host permits), and homepage references stay unchanged.

### UI-11 — Empty, loading and error primitives differ per world and are hand-rolled

**Evidence**

- `EmptyState` has two APIs: console title/description/action with decorative trace ([ui.tsx:231–254](<../../components/app/ui.tsx#L231-L254>), used by 5 console files) and admin children-only text ([admin/ui.tsx:199–202](<../../components/admin/ui.tsx#L199-L202>), referenced by 38 admin files). Console still hand-rolls empties ([UsagePanels.tsx:140](<../../components/usage/UsagePanels.tsx#L140>)).
- `Skeleton` semantics differ: console bars carry `role="status" aria-label="Loading"` ([ui.tsx:269–275](<../../components/app/ui.tsx#L269-L275>)); admin skeleton is `aria-hidden="true"` ([admin/ui.tsx:205–215](<../../components/admin/ui.tsx#L205-L215>)).
- Loading placeholders are sometimes text only: [StudioManagement.tsx:237](<../../app/admin/StudioManagement.tsx#L237>), [invoices/[id]/page.tsx:119](<../../app/admin/(protected)/invoices/[id]/page.tsx#L119>), [team/[slug]/page.tsx:790](<../../app/(app)/dashboard/team/[slug]/page.tsx#L790>).
- Error boundaries exist only for docs and changelog ([docs/error.tsx](<../../app/(main)/docs/error.tsx>), [changelog/error.tsx](<../../app/(main)/changelog/error.tsx>)); no `error.tsx` or `global-error.tsx` exists under `app/(app)` or `app/admin`.
- Public states are bespoke per page ([PlansView.tsx:1191,1201](<../../app/(main)/plans/PlansView.tsx#L1191-L1201>), [ModelsCatalogExperience.tsx:42–66](<../../app/(main)/models/ModelsCatalogExperience.tsx#L42-L66>), [PublicModelCatalog.tsx:134](<../../app/(main)/components/PublicModelCatalog.tsx#L134>)).

**Impact**

Users see different shapes of “nothing here”/“loading”/“failed” per page, and a runtime error in the console or admin has no route-level fallback.

**Suggested change**

Document one empty/loading/error contract per world, align `EmptyState` props (title/description/action) and skeleton accessibility intent across the two UI modules, and add route-level error boundaries where absent. Keep public page-specific visuals where they are intentionally illustrative.

**Verification criteria**

- One `EmptyState` signature documented per world; hand-rolled empties either replaced or listed as exceptions.
- Console and admin skeletons expose the same announcement strategy (verified in doc 07).
- `error.tsx` exists for each authenticated route group.

### UI-12 — Text glyphs used as icons beside Lucide; no shared icon-button/size scale

**Evidence**

- `lucide-react` is the de-facto icon family: 141 TSX files (public 59, admin 58, console 9, shared 15), plus docs map [docIcons.ts:1–19](<../../app/(main)/docs/docIcons.ts#L1-L15>).
- Text glyphs stand in for icons in 63 files: admin `StatCard` trend uses `'↑ '`/`'↓ '` ([admin/ui.tsx:61–67](<../../components/admin/ui.tsx#L61-L67>)); back link `← Back to users` ([users/[id]/page.tsx:733](<../../app/admin/(protected)/users/[id]/page.tsx#L733>)); success check `✓` ([models/request/[modelCode]/page.tsx:918](<../../app/(app)/dashboard/models/request/[modelCode]/page.tsx#L918>)); “Manage … →” links ([plan/page.tsx:1127](<../../app/(app)/dashboard/plan/page.tsx#L1127>), [ModelEditor.tsx:578](<../../app/admin/(protected)/providers/_components/ModelEditor.tsx#L578>)).
- Icon sizes are set per call and range 12–22 (`size={12}` AdminShell role badge [:480](<../../app/admin/AdminShell.tsx#L480>), 13, 14, 15, 16, 17, 18, 21, 22 in gates); stroke widths vary too (1.5–2).
- No shared icon-button primitive in `components/app/ui.tsx`; admin has `.au-icon-btn` ([admin.css:1252–1268](<../../app/admin/admin.css#L1252-L1268>)); console dialog close is a hand-written SVG ([ui.tsx:465–474](<../../components/app/ui.tsx#L465-L474>)).

**Impact**

Visual weight and alignment vary between screens; text arrows scale with font metrics and may be announced as text; a future icon change has no single place to change sizes.

**Suggested change**

Use Lucide icons (or an explicit visually-hidden text twin) for interactive glyphs, standardize 3–4 size/stroke steps, and add one icon-button primitive per world.

**Verification criteria**

- Glyph-icon count trends down; interactive arrows are marked `aria-hidden` or replaced by icons.
- `grep` for `size={...}` in icon calls uses the documented scale.
- One icon-button class/component per world in the inventory.

### UI-13 — Badge/pill/tag families proliferate without a shared tone map

**Evidence**

- Console `Pill` with 5 tones ([ui.tsx:129–176](<../../components/app/ui.tsx#L129-L176>)).
- Admin `Badge`/`au-chip` with 6 tones plus `statusTone()` mapping ([admin/ui.tsx:112–136](<../../components/admin/ui.tsx#L112-L136>), [admin.css:1746–1791](<../../app/admin/admin.css#L1746-L1791>)).
- Public `.rs .tag` / `.tag.g` / `.pill` ([site.css:1068–1097](<../../app/(main)/_site/site.css#L1068-L1097>)) plus module-local tags: homepage `s.tag` ([sections.module.css:259](<../../app/(main)/_home/sections.module.css#L259>)), models `.pubChip/.cardTag/.accessBadge` ([models.module.css:214,272,294](<../../app/(main)/models/models.module.css#L214>)), plans `.planTag/.savePill/.topBadge` ([plans.module.css:91–106](<../../app/(main)/plans/plans.module.css#L91-L106>)).
- `ModelDiscountBadge` has two independent visual variants (`site` tag vs Tailwind emerald badge) ([ModelDiscountBadge.tsx:17–45](<../../components/ModelDiscountBadge.tsx#L17-L45>)).
- Legacy `.badge` rules remain in [globals.css:636–665](<../../app/globals.css#L636-L665>) with no TSX consumers found by literal scan.

**Impact**

Equivalent statuses (active, warning, danger, discount) have different shapes, radii and colour derivations per screen; tone semantics (`positive` vs `active` vs `ok` vs `green`) must be relearned per module.

**Suggested change**

State one tone vocabulary and one visual recipe per world (pill radius, font, tint/line pairing), keep page-specific tags only where the shape carries page meaning, and remove unused legacy `.badge` CSS.

**Verification criteria**

Inventory lists one status primitive per world and every exception has a stated reason; legacy `.badge` has zero references.

### UI-14 — Brand-name spelling splits between "Rayu Code" and "RayuCode" in UI copy

**Evidence**

- Two words appears in metadata and visible copy: title/template/description/applicationName ([app/layout.tsx:31–36](<../../app/layout.tsx#L31-L36>)), sign-up title ([sign-up/page.tsx:22,39](<../../app/(main)/sign-up/page.tsx#L22>)), homepage demo label ([RelayDemo.tsx:491](<../../app/(main)/_home/RelayDemo.tsx#L491>)), brand rooms ([brand/page.tsx:116–120](<../../app/(main)/brand/page.tsx#L116-L120>)), footer lockups ([SiteChrome.tsx:152–160](<../../app/(main)/components/SiteChrome.tsx#L152-L160>)). 23 TSX files contain “Rayu Code”.
- One word appears in 52 TSX files, e.g. `RayuCode home`/footer aria labels ([SiteChrome.tsx:91](<../../app/(main)/components/SiteChrome.tsx#L91>)), docs/llms copy, login screens.
- The target spelling and brand rules are owned by [08-RECOMMENDATIONS.md](./08-RECOMMENDATIONS.md) and the design-system proposal; this register only records the observed split.

**Impact**

Search/SEO identity, page titles, accessible names and visible lockups disagree on the product name.

**Suggested change**

Pick up the spelling decision from 08 and apply it to metadata templates, visible headings, alt/aria labels and page titles as a single copy pass.

**Verification criteria**

- One spelling across `metadata`, visible text and ARIA labels; no remaining occurrences of the retired form outside historical changelog entries or brand rationale where the alternate spelling is deliberately quoted.

---

## Necessary surface differences (not defects)

These differences are deliberate or driven by external constraints; the register does not ask to erase them. What needs fixing is the *undocumented* or *contradicted* version of them (UI-02/UI-04).

- **Admin density and staff-only world.** 28–32px controls and the warm-paper/violet Relay skin inside `.admin-root` suit a desktop staff console on its own host (`app/admin/layout.tsx:7–12` documents chrome-free admin). Keeping admin distinct is valid; claiming it matches `.rs`/`.rc` is the defect.
- **Auth shell warm paper + blue action.** Auth routes are excluded from the `.rs-blue` list ([SiteChrome.tsx:69](<../../app/(main)/components/SiteChrome.tsx#L69>)) and draw their own 440px paper card ([auth.module.css:1–9](<../../app/(main)/_auth/auth.module.css#L1-L9>)). That composition is intentional; the issue is only its locally duplicated token table (UI-04).
- **Homepage dark-first Blue Aurora.** Blue routes invert the theme default (`blue-home.css:17–86`) while other `.rs` pages are light-first; deliberate. The comment scope is what is wrong (UI-02).
- **KHQR card bank branding.** Teal band, red KHQR strip and white QR body are the bank's branding plus a scanning constraint ([KhqrCard.tsx:3–10,37,81–82](<../../components/KhqrCard.tsx#L3-L10>)); its inner hardcoded button colours follow that white body. Leave unless the card is redesigned.
- **Miniapp host theming and compact column.** Telegram supplies the color scheme ([miniapp/page.tsx:61–79](<../../app/miniapp/page.tsx#L61-L79>)) and the 560px single-column layout ([miniapp.module.css:62–67](<../../app/miniapp/miniapp.module.css#L62-L67>)). The isolated surface is justified; the unrecorded accent choice and copied palette are the open questions (UI-04).
- **Page-specific marketing layouts.** `/plans` (featured tier, comparison table), `/docs` (reading column, TOC), `/models` (catalog table) and `/brand` (specimen rooms) legitimately own their composition; only duplicate token values and duplicated button recipes are flagged.
- **BillingIntervalSwitcher public vs app variants.** One component, two visual languages ([BillingIntervalSwitcher.tsx:48–93,95–138](<../../components/BillingIntervalSwitcher.tsx#L48-L138>)). The split is explicit in one module and is acceptable if the design-system notes say so.

## Boundary notes

- WCAG-level checks (contrast, focus visibility, dialog semantics, live-region announcements, touch targets) and runtime/browser verification are recorded in audit doc 07; this register only points to where such checks matter.
- Target-state colour, token and typography proposals belong to [08-RECOMMENDATIONS.md](./08-RECOMMENDATIONS.md) and the design-system proposal; no proposal values are asserted here.
- No application code, styles, or assets were changed for this audit; only [03-COMPONENT-INVENTORY.md](./03-COMPONENT-INVENTORY.md) and this file were written.
