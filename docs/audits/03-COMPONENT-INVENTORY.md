# 03 — Component Inventory


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

**Baseline:** `3e20b559750cb2a846f9d841fad8ed918af811f0` (`main`) · **Audit date:** 2026-12-31

**Scope:** Phase 1 only — the real shared and duplicated UI controls across `app/(main)`, `app/(app)`, `app/admin`, `app/miniapp`, `components/`, the CSS layers, and `public/brand`.

**Method:** static source inspection at the baseline commit (file reads, class/usage scans). No runtime, browser, or contrast measurements. This document only records structure, ownership, variants, and reuse gaps; WCAG and runtime findings are recorded in audit doc 07, and recommendations in [08-RECOMMENDATIONS.md](./08-RECOMMENDATIONS.md).

**Reading the evidence:** `path:line` references are clickable. “Usages” are file counts from a literal scan of `*.tsx` unless noted; they are a floor for multi-line imports and are never claims about rendered behaviour.

---

## 1. Style foundations and token ownership

There are **three product worlds plus scoped copies of their tokens**:

| World | Token source | Scope selector | Action accent (light / dark) | Used by |
|---|---|---|---|---|
| **Blue Aurora** (public site, console) | [app/blue-aurora.css:14–73](<../../app/blue-aurora.css#L14-L73>), light remap [:83–103](<../../app/blue-aurora.css#L83-L103>) | `:root --ba-*`, remapped inside `.rs` / `.rc` | `#3b8bff` / `#3b8bff` on `--primary`, `#006eff` as `--primary-soft`/hover; labels white | public routes (`.rs`), dashboards (`.rc`) |
| **Public-site scope `.rs`** | [app/(main)/_site/site.css:23–175](<../../app/(main)/_site/site.css#L23-L175>) | `.rs` (light default, `[data-theme="dark"] .rs`) | `--primary: #3b8bff` (light [:33](<../../app/(main)/_site/site.css#L33>)); `#3b8bff` dark [:107](<../../app/(main)/_site/site.css#L107>); `--primary-text` deep blue light [:38](<../../app/(main)/_site/site.css#L38>) | every `(main)` route through `SiteChrome` |
| **Blue-route remap `.rs.rs-blue`** | [app/(main)/_home/blue-home.css:17–86](<../../app/(main)/_home/blue-home.css#L17-L86>), light [:99–](<../../app/(main)/_home/blue-home.css#L99>) | `html .rs.rs-blue` / `html[data-theme="light"] .rs.rs-blue` | maps `.rs` roles onto `--ba-*`; dark is the default base | `/`, `/download`, `/product`, `/models`, `/plans`, `/dashboard` (list in [SiteChrome.tsx:66–69](<../../app/(main)/components/SiteChrome.tsx#L66-L69>)) |
| **Console `.rc`** | [app/(app)/console.css:31–98](<../../app/(app)/console.css#L31-L98>), dark [:100–139](<../../app/(app)/console.css#L100-L139>) | `.rc` (set by `CustomerShell`) | `--primary: var(--ba-accent, #3b8bff)` [:39](<../../app/(app)/console.css#L39>), hover `--primary-soft: var(--ba-primary)` | authenticated dashboard, shared billing/usage components |
| **Admin `.admin-root` (Relay)** | [app/admin/admin.css:26–175](<../../app/admin/admin.css#L26-L175>) + dark block | `.admin-root` (wraps the whole admin tree, [app/admin/layout.tsx:14–16](<../../app/admin/layout.tsx#L14-L16>)) | **violet** `--action: #6d4bd8` (light) / `#895ef6` (dark); `--canvas: var(--paper) #f7f7f4` warm paper | all `app/admin/**` pages and `components/admin/**` |
| **Global Relay default** | [app/globals.css:41–121](<../../app/globals.css#L41-L121>), dark [:123–184](<../../app/globals.css#L123-L184>) | `:root` / `[data-theme="dark"]` | **violet** `--primary: #6d4bd8` / `#895ef6` | legacy global classes (`.btn*`, `.card`, `.badge`, `.seg`, `.dialog*`, `.skeleton`, `.admin-*`, base `table/th/td`), and any portal that escapes a scoped world |
| **Portalled confirm dialog** | [app/globals.css:194–219](<../../app/globals.css#L194-L219>) | `[data-rayu-dialog]` | `--primary: var(--brand-purple)` → **violet** in both themes | the shared sign-out confirm, rendered into `document.body` by [ConfirmSignOut.tsx:121–133](<../../components/app/ConfirmSignOut.tsx#L121-L133>) from site, docs, console and admin |
| **Miniapp (Telegram)** | [app/miniapp/miniapp.module.css:3–54](<../../app/miniapp/miniapp.module.css#L3-L54>) | `.shell --mp-*` | **violet** `#6d4bd8` / `#895ef6`, Relay paper/graphite | the single read-only Telegram webview screen |

### 1.1 Token-duplication map (scoped copies of the same palette)

| File | Lines | What is re-declared | Notes |
|---|---|---|---|
| [app/(main)/components/site-header.css](<../../app/(main)/components/site-header.css#L17-L121>) | 17–121 | ~90 `.rs` token values for `.rs .bhn-shell` (dark + `html[data-theme="light"]`) | duplicates `.rs` (site.css:31–175) and `.rs.rs-blue` (blue-home.css:26–86) so header children read the navy bar |
| [app/(main)/docs/docs.module.css](<../../app/(main)/docs/docs.module.css#L11-L56>) | 11–56 | `--action`, `--action-text`, `--tint/--line`, `--trace`, `--stage*` on `.app, .single, .notFound` | hardcoded blue values, including dark block; comment says tokens are local by design |
| [app/(main)/plans/plans.module.css](<../../app/(main)/plans/plans.module.css#L9-L20>) | 9–20 | `--action*`, `--link`, `--ok`, `--ok-tint` on `.page` (+ dark) | `--ok` values duplicated from globals `--success` |
| [app/(main)/models/models.module.css](<../../app/(main)/models/models.module.css#L7-L27>) | 7–27 | same local role set on `.page` (+ dark) | same `--ok` literals |
| [app/(main)/_auth/auth.module.css](<../../app/(main)/_auth/auth.module.css#L14-L53>) | 14–53 | full `--a-*` set: blue action roles **plus** Relay paper/ink (`#f7f7f4`, `#26251e`, `#e6e5e0`), status colours, demo stage | mixed-world auth shell, dark block follows |
| [app/(main)/components/BlueHomeChrome.module.css](<../../app/(main)/components/BlueHomeChrome.module.css#L25-L32>) | 25–32 | `--hc-*` aliases of `--ba-*` with hex fallbacks | header chrome |
| [app/(main)/brand/layout.module.css](<../../app/(main)/brand/layout.module.css#L4-L11>) | 4–11 | `--b-*` aliases of canvas/card/ink/body/muted/hairlines | brand rooms |
| [app/(main)/brand/_components/TypeTester.module.css](<../../app/(main)/brand/_components/TypeTester.module.css#L21-L28>) | 21–28 | `--sheet-*` proof-sheet paper/ink values | specimen sheet |
| [app/(main)/components/SubscriptionSpotlight.module.css](<../../app/(main)/components/SubscriptionSpotlight.module.css#L11-L18>) | 11–18 | `--sa-*` navy/card/blue literals | plan spotlight |
| [app/miniapp/miniapp.module.css](<../../app/miniapp/miniapp.module.css#L3-L54>) | 3–54 | full `--mp-*` Relay palette incl. dark block | Telegram host theme handling in [page.tsx:61–79](<../../app/miniapp/page.tsx#L61-L79>) |
| [app/(main)/_home/home.css](<../../app/(main)/_home/home.css#L9-L30>) | 9–30 | `--rh-*` legacy homepage palette | **no importer** in the tree (see 06 UI-10) |

### 1.2 Fonts and type

- Canonical faces are registered only in [public/brand/brand.css:5–59](<../../public/brand/brand.css#L5-L59>) (`Rayu Custom Color` + `Rayu Khmer` for headings, `Kantumruy Pro` Latin/Khmer variable for UI/body). Linked from `<head>` in [app/layout.tsx:61](<../../app/layout.tsx#L61>), mapped to `--font-display / --font-sans / --font-brand` in [app/globals.css:42–51](<../../app/globals.css#L42-L51>).
- Khmer rules: no tracking/uppercase for `[lang="km"]` in [brand.css:76–80](<../../public/brand/brand.css#L76-L80>) and [globals.css:1026–1030](<../../app/globals.css#L1026-L1030>); most chrome components pass `lang="km"` per label (e.g. [AccountMenu.tsx:59,74](<../../app/(main)/components/AccountMenu.tsx#L59-L74>)).
- Heading weight: `font-synthesis-weight: none` on headings ([brand.css:66–70](<../../public/brand/brand.css#L66-L70>)) and reset at zero specificity in `.rc` ([console.css:205–213](<../../app/(app)/console.css#L205-L213>)).
- Brand assets: `public/brand/` holds the fox mark, font files, and ~35 provider/model SVGs. Page icons are `lucide-react` (see §2.12).

### 1.3 Theme mechanics

- Pre-paint script in [app/layout.tsx:15–26](<../../app/layout.tsx#L15-L26>) sets `data-theme` (`light|dark`, **default dark**) and `data-lang` on `<html>`; `<html data-theme="dark" data-lang="en">` at [layout.tsx:59](<../../app/layout.tsx#L59>). One storage key `rayu-theme`, one cross-tab `storage` listener.
- Surfaces react differently: `.rs` defaults to light in CSS and overrides under `[data-theme="dark"]` ([site.css:31–175](<../../app/(main)/_site/site.css#L31-L175>)); Blue routes invert (dark default, `html[data-theme="light"]` override, [blue-home.css:17–120](<../../app/(main)/_home/blue-home.css#L17-L120>)); `.rc` switches via `html[data-theme='dark'] .rc` ([console.css:100](<../../app/(app)/console.css#L100>)); `.admin-root` switches via `[data-theme='dark'] .admin-root` ([admin.css:120](<../../app/admin/admin.css#L120>)).
- Theme controls: `HeaderThemeButton` (2-state, observes `data-theme`, [HeaderThemeButton.tsx:21–27](<../../app/(main)/components/HeaderThemeButton.tsx#L21-L27>)), docs `PillThemeToggle` (2-state, same observer, [PillThemeToggle.tsx:20–36](<../../app/(main)/docs/PillThemeToggle.tsx#L20-L36>)), docs `ThemeSwitch` (3-state light/dark/system, [ThemeSwitch.tsx:16–40](<../../app/(main)/docs/ThemeSwitch.tsx#L16-L40>)), `AdminThemeToggle` (2-state, reads once, [AdminShell.tsx:138–167](<../../app/admin/AdminShell.tsx#L138-L167>)). Shared docs explain the single source of truth `[data-theme]`.

---

## 2. Control inventory

### 2.1 Buttons and button-links

| Control | Source | Surface | Variants / size | Adoption & reuse note |
|---|---|---|---|---|
| `Button` + `actionClass` | [components/app/ui.tsx:281–337](<../../components/app/ui.tsx#L281-L337>) | console + shared billing/usage | `primary`, `outline`, `ghost`, `danger`; `sm` h-9, `md` h-11; radius 10 | imported in 21 files via `components/app/ui`; `Button` 9 files, `actionClass` 9 files; link-as-button via `actionClass` |
| `au-btn` | [admin.css:1880–1940](<../../app/admin/admin.css#L1880-L1940>) | admin | default (outline 32px), `au-btn-sm` 28px, `au-btn-primary`, `au-btn-danger`, `au-btn-ghost` | 16 TSX usages (AdminShell, StudioManagement, admin/ui ConfirmDialog, AdminCurrentSessionCard) |
| Legacy `.btn-primary / .btn-ghost / .btn-secondary` | [globals.css:452–557](<../../app/globals.css#L452-L557>); admin overrides [admin.css:721–779](<../../app/admin/admin.css#L721-L779>) | admin (still), any global markup | `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-hero-*`, `.btn-terminal`, `.btn.secondary`; 44px min-height from globals, admin retunes padding/font | **40 admin files** use `btn-primary`, **31** `btn-ghost`, 1 `btn-secondary` — the dominant admin button despite `.au-btn` |
| `hbtn` | [site.css:370–431](<../../app/(main)/_site/site.css#L370-L431>) | public site (header, 404, about, changelog, docs account CTA) | `hbtn-primary`, `hbtn-ink`, `hbtn-white`, `hbtn-text`; height 44px, radius 10, 14px/500 | used in SiteNav/AccountMenu trigger ([AccountMenu.tsx:105](<../../app/(main)/components/AccountMenu.tsx#L105>)), [NotFoundPanel.tsx:35–41](<../../app/(main)/components/NotFoundPanel.tsx#L35-L41>), [changelog/error.tsx:39–43](<../../app/(main)/changelog/error.tsx#L39-L43>), about page, [DocsAccount.tsx:41–58](<../../app/(main)/docs/DocsAccount.tsx#L41-L58>) |
| Per-module public buttons (`btnPrimary` / `btnSecondary` / `btnText` / `cta*`) | [models.module.css:90–94](<../../app/(main)/models/models.module.css#L90-L94>), [docs.module.css:301–343](<../../app/(main)/docs/docs.module.css#L301-L343>), [plans.module.css:123–129](<../../app/(main)/plans/plans.module.css#L123-L129>), [sections.module.css:167–174](<../../app/(main)/_home/sections.module.css#L167-L174>), product/concept/brand modules | public pages | models/docs ~44/40px; plans `.cta` 46px `ctaPrimary/ctaInk/ctaGhost`; docs 40px | already used by models 404 ([models/[modelCode]/not-found.tsx:22–25](<../../app/(main)/models/[modelCode]/not-found.tsx#L22-L25>)), docs error/state ([DocsStatePage.tsx:52–59](<../../app/(main)/docs/DocsStatePage.tsx#L52-L59>)), plan cards ([PlansView.tsx:493–496](<../../app/(main)/plans/PlansView.tsx#L493-L496>)) |
| Console gate CTA `.rc-gate-cta` | [console.css:237–257](<../../app/(app)/console.css#L237-L257>), [components/app/CustomerShell.tsx:102–107](<../../components/app/CustomerShell.tsx#L102-L107>) | console signed-out gate | one-off pill CTA with icon | only used by the gate |
| Icon buttons `.au-icon-btn` | [admin.css:1252–1268](<../../app/admin/admin.css#L1252-L1268>) | admin | 30×30, transparent | AdminShell close-nav/menu/sign-out, AdminCurrentSessionCard close; no equivalent shared icon-button in console (`Dialog` and pop components hand-roll a 36×36 close) |
| Dialog close button | [components/app/ui.tsx:465–474](<../../components/app/ui.tsx#L465-L474>) | console dialogs | 36×36 inline SVG X | duplicated as inline Tailwind in admin/other overlays |
| Sign-out confirm buttons | [ConfirmSignOut.tsx:177–195](<../../components/app/ConfirmSignOut.tsx#L177-L195>) | all worlds | hardcoded `h-10` + inline `style` (primary / danger) | bypasses every button system; uses `--primary` from `[data-rayu-dialog]` (violet) |
| KHQR copy button | [KhqrCard.tsx:99–107](<../../components/KhqrCard.tsx#L99-L107>) | console/public checkout | hardcoded light Tailwind (`border-[#ddd] bg-[#f8f8f8] text-[#555]`) inside the white QR body | deliberately inside the bank-branded white card (comment at [:81–82](<../../components/KhqrCard.tsx#L81-L82>)) |
| Miniapp retry | [miniapp.module.css:137–153](<../../app/miniapp/miniapp.module.css#L137-L153>), [page.tsx:192–199](<../../app/miniapp/page.tsx#L192-L199>) | miniapp | one local button | isolated surface |
| Billing interval control (radiogroup) | [BillingIntervalSwitcher.tsx:27–139](<../../components/BillingIntervalSwitcher.tsx#L27-L139>) | public `/plans` (`variant="public"`) and console (`variant="app"`) | one component, two visual bodies: pill segmented (public, `bg-[var(--ink)]` selected) vs 32px `h-8` app buttons (`bg-[var(--primary)]`) | good reuse of logic; two distinct visual languages inside one component |

**Button-system count on one screen.** Admin renders both `.au-btn` (e.g. [AdminShell.tsx:304](<../../app/admin/AdminShell.tsx#L304>)) and `.btn-primary` (e.g. [plans/page.tsx:658](<../../app/admin/(protected)/plans/page.tsx#L658>)) with different metrics (32px min vs 44px min-height from globals). Console uses `Button` plus `actionClass` plus the gate CTA. Public uses `hbtn` plus 5+ CSS-module button sets.

### 2.2 Inputs, fields, and form controls

| Control | Source | Surface | Notes |
|---|---|---|---|
| `Field` (app) | [components/app/ui.tsx:341–359](<../../components/app/ui.tsx#L341-L359>) | console | wraps `<label>` + uppercase mono caption + hint; imported once from `app/ui` (single-line scan) — most console forms hand-roll `<label>` + Tailwind input classes |
| `Field` (admin) | [components/admin/ui.tsx:231–238](<../../components/admin/ui.tsx#L231-L238>) | admin | `.au-field` / `.au-field-label` ([admin.css:1868–1878](<../../app/admin/admin.css#L1868-L1878>)); at least 5 files import it via single-line imports (dialogs also import it multi-line) |
| `.admin-input` / `.admin-select` / `.input-field` | base [globals.css:989–1005](<../../app/globals.css#L989-L1005>); admin override [admin.css:782–825](<../../app/admin/admin.css#L782-L825>) | admin | focus ring via border + box-shadow `--action-tint`; placeholder `--faint`; 73 native `<select>` elements exist repo-wide |
| `.admin-field-label` | [globals.css:1006–1015](<../../app/globals.css#L1006-L1015>); [admin.css:805–815](<../../app/admin/admin.css#L805-L815>) | admin | uppercase label legacy |
| Console raw inputs | 28 `<input>/<select>/<textarea>` occurrences in `app/(app)`, `components/app`, `components/billing`, `components/usage`, `ApiKeysManager.tsx`; e.g. [dashboard/credits/page.tsx:473](<../../app/(app)/dashboard/credits/page.tsx#L473>), [dashboard/team/new/page.tsx:590](<../../app/(app)/dashboard/team/new/page.tsx#L590>), [dashboard/models/request/[modelCode]/page.tsx:939](<../../app/(app)/dashboard/models/request/[modelCode]/page.tsx#L939>), [dashboard/plan/page.tsx:1202](<../../app/(app)/dashboard/plan/page.tsx#L1202>) | console | styled ad hoc with Tailwind token utilities; no shared Input component exists in `components/app/ui.tsx` |
| Public checkout inputs | [PlanCheckoutModal.tsx:629, 689](<../../app/(main)/plans/PlanCheckoutModal.tsx#L629-L689>) | public plans | inputs inside the plan checkout modal styled by `plans.module.css` |
| Docs search input | [DocsSearch.tsx:233–247](<../../app/(main)/docs/DocsSearch.tsx#L233-L247>), `.searchBtn`/`kbd` [docs.module.css:407–451](<../../app/(main)/docs/docs.module.css#L407-L451>) | docs | combobox inside a portalled dialog |
| Auth inputs/buttons | [auth.module.css:14–53](<../../app/(main)/_auth/auth.module.css#L14-L53>) | `/sign-in`, `/sign-up`, `*-login` | auth-local `--a-*` tokens; AuthShell rendered for all login screens |
| Base input typography | [globals.css:1017–1024](<../../app/globals.css#L1017-L1024>) | all | `input, select, textarea, button` set to `--rayu-body`; no base control chrome beyond that |

### 2.3 Dialogs, modals, confirms, drawers and overlays

| Primitive / family | Source | Used by | Traits recorded |
|---|---|---|---|
| `Dialog` (app) | [components/app/ui.tsx:363–481](<../../components/app/ui.tsx#L363-L481>) | 5 console modules: [ReferralClaimPrompt.tsx:111](<../../app/(app)/dashboard/ReferralClaimPrompt.tsx#L111>), [ReferralInvitePrompt.tsx:52](<../../app/(app)/dashboard/ReferralInvitePrompt.tsx#L52>), [apps/page.tsx:119](<../../app/(app)/dashboard/apps/page.tsx#L119>), [team/[slug]/page.tsx:1065,1852](<../../app/(app)/dashboard/team/[slug]/page.tsx#L1065>), [ApiKeysManager.tsx:764,815,913](<../../components/ApiKeysManager.tsx#L764-L913>) | controlled `open`; focus-in, Tab trap, Escape, scroll lock, focus restore, `role="dialog" aria-modal`; **rendered inline** (no portal), overlay `z-[200]`, max-w 520 ([:446–479](<../../components/app/ui.tsx#L446-L479>)) |
| `ConfirmDialog` (admin) | [components/admin/ui.tsx:241–347](<../../components/admin/ui.tsx#L241-L347>) | 2 imports (`providers/page.tsx`, `models/page.tsx`) | `role="alertdialog"`, focus Cancel first, Tab trap, Escape, scroll lock, focus restore; uses `.dialog-overlay`/`.dialog` ([globals.css:845–867](<../../app/globals.css#L845-L867>), admin skin [admin.css:928–958](<../../app/admin/admin.css#L928-L958>)) |
| `SignOutDialog` + `useConfirmSignOut` | [ConfirmSignOut.tsx:56–233](<../../components/app/ConfirmSignOut.tsx#L56-L233>) | [settings/page.tsx:61](<../../app/(app)/dashboard/settings/page.tsx#L61>), [AccountMenu.tsx:44](<../../app/(main)/components/AccountMenu.tsx#L44>), [BlueHomeChrome.tsx:713](<../../app/(main)/components/BlueHomeChrome.tsx#L713>), [AdminShell.tsx:194](<../../app/admin/AdminShell.tsx#L194>) | portalled to `document.body` with `data-rayu-dialog`; amber icon tile, Cancel = `--primary` inline style, Log out = `--danger` |
| `PopMessages` shell | [PopMessages.tsx:13–20, 301–411](<../../components/pop/PopMessages.tsx#L301-L411>), [popMessages.module.css](<../../components/pop/popMessages.module.css>) | public + console layouts ([main/layout.tsx:52](<../../app/(main)/layout.tsx#L52>), [app/layout.tsx:49](<../../app/(app)/layout.tsx#L49>)) | own dialog shell + focus trap + scroll lock + tone accents (hex in [PopMessages.tsx:49–70](<../../components/pop/PopMessages.tsx#L49-L70>)); rationale for not using `Dialog` at [:13–20](<../../components/pop/PopMessages.tsx#L13-L20>) |
| Docs search dialog | [DocsSearch.tsx:216–250](<../../app/(main)/docs/DocsSearch.tsx#L216-L250>) | docs top bar | portalled `role="dialog" aria-modal`, combobox/listbox inside |
| Plan checkout dialog | [PlanCheckoutModal.tsx:411–985](<../../app/(main)/plans/PlanCheckoutModal.tsx#L411-L985>) | `/plans` | own overlay + key handling; role `dialog` at [:457](<../../app/(main)/plans/PlanCheckoutModal.tsx#L457>) |
| Other public dialogs | `BlueHomeChrome` mobile drawer [BlueHomeChrome.tsx:905](<../../app/(main)/components/BlueHomeChrome.tsx#L905>); `SupportChatWidget` [SupportChatWidget.tsx:195](<../../app/(main)/components/SupportChatWidget.tsx#L195>); `MomentsFromTheRoad` portal [MomentsFromTheRoad.tsx:572–583](<../../app/(main)/components/road/MomentsFromTheRoad.tsx#L572-L583>); `GuidedTerminal` [GuidedTerminal.tsx:356](<../../app/(main)/download/GuidedTerminal.tsx#L356>) | public | each owns its own focus/overlay code |
| Console pacing dialogs | [PacingSwitch.tsx:384, 440](<../../components/billing/PacingSwitch.tsx#L384-L440>) | console billing | inline `fixed inset-0 z-50` custom overlays in a shared component |
| Admin inline dialogs | 21 `role="dialog"` matches in 18 files; e.g. [AudioModelDialog.tsx:167–175](<../../app/admin/(protected)/audio/AudioModelDialog.tsx#L167-L175>), [media/page.tsx:913](<../../app/admin/(protected)/media/page.tsx#L913>), [BudgetDialog.tsx:328–336](<../../app/admin/(protected)/model-analytics/_components/BudgetDialog.tsx#L328-L336>), [CreatePlanModal.tsx:251–253](<../../app/admin/(protected)/plans/_components/CreatePlanModal.tsx#L251-L253>), [PlanPreviewPanel.tsx:322–324](<../../app/admin/(protected)/plans/_components/PlanPreviewPanel.tsx#L322-L324>), [AddProviderWizard.tsx:158–168](<../../app/admin/(protected)/providers/_components/AddProviderWizard.tsx#L158-L168>), [ModelEditor.tsx:227–238](<../../app/admin/(protected)/providers/_components/ModelEditor.tsx#L227-L238>), [model-policies/page.tsx:509,749](<../../app/admin/(protected)/model-policies/page.tsx#L509>), [users/[id]/page.tsx:1605,1675](<../../app/admin/(protected)/users/[id]/page.tsx#L1605>), [organizations/[id]/page.tsx:660](<../../app/admin/(protected)/organizations/[id]/page.tsx#L660>), [providerTest.tsx:237](<../../app/admin/providerTest.tsx#L237>), [CreditAdjustDialog.tsx:100](<../../components/admin/CreditAdjustDialog.tsx#L100>), [DeleteUserDialog.tsx:64](<../../components/admin/DeleteUserDialog.tsx#L64>), [LifecycleDialog.tsx:108,230](<../../components/admin/LifecycleDialog.tsx#L108-L230>), [RefundDialog.tsx:64](<../../components/admin/RefundDialog.tsx#L64>), [ModelAssignmentsDrawer.tsx:344,722](<../../components/admin/ModelAssignmentsDrawer.tsx#L344>) (drawer) | admin | overlay classes split between `.dialog-overlay/.dialog` (13 files reference), `.au-modal-overlay/.au-modal-card` ([admin.css:2022–2085](<../../app/admin/admin.css#L2022-L2085>); only [AdminCurrentSessionCard.tsx:253](<../../components/admin/AdminCurrentSessionCard.tsx#L253>) modal and [StudioManagement.tsx:401](<../../app/admin/StudioManagement.tsx#L401>)), and 15 inline `fixed inset-0 z-50` shells; one shared dismiss hook [useOverlayDismiss.ts](<../../app/admin/(protected)/providers/_components/useOverlayDismiss.ts#L1-L41>) used by the wizard and model drawer only |
| Nested admin dialogs/drawers | [ModelAssignmentsDrawer.tsx:344, 450, 722](<../../components/admin/ModelAssignmentsDrawer.tsx#L344-L722>) (search dropdown at 450; second overlay at 722) | admin | drawer + inner dropdown + confirm layer in one module |

`role="dialog"`/`role="alertdialog"` total: 21+ matches in 18 files (plus primitives above). Three overlay class families + inline shells coexist; only some call sites implement focus traps/scroll lock/portals (structure recorded here; WCAG behaviour is recorded in doc 07).

### 2.4 Charts and data visualisation

| Component | Source | Surface | Notes |
|---|---|---|---|
| `BarChart`, `LineChart`, `Donut`, `HBar` | [components/Charts.tsx:58, 173, 308, 418](<../../components/Charts.tsx#L58>) | console usage + admin overview/analytics | dependency-free SVG; colours via CSS vars with **legacy fallbacks** (`--primary, --green, #6d4bd8` at [:14–18](<../../components/Charts.tsx#L14-L18>)); optional controlled scrub (`activeIndex`/`onScrub`, [:33–56](<../../components/Charts.tsx#L33-L56>)); imported by [admin overview:5](<../../app/admin/(protected)/page.tsx#L5>), [admin analytics:4](<../../app/admin/(protected)/analytics/page.tsx#L4>), [UserModelUsagePanel.tsx:18](<../../components/admin/UserModelUsagePanel.tsx#L18>), [UsagePanels.tsx:13](<../../components/usage/UsagePanels.tsx#L13>), [TeamPanels.tsx:15](<../../components/billing/TeamPanels.tsx#L15>) |
| Usage logbook panels | [UsagePanels.tsx:9–160](<../../components/usage/UsagePanels.tsx#L9-L160>) | console | wraps Charts with a “View as table” toggle that renders its own `<table>` ([:144–149](<../../components/usage/UsagePanels.tsx#L144-L149>)) |
| Admin analytics charts (separate family) | [DailyCharts.tsx:8–16, 39, 336](<../../app/admin/(protected)/model-analytics/_components/DailyCharts.tsx#L8-L16>) stacked bar + forecast; [AnalyticsGraphs.tsx:13–21](<../../app/admin/(protected)/model-analytics/_components/AnalyticsGraphs.tsx#L13-L21>) profit chart/donuts | admin model-analytics | own `SERIES_PALETTE` / `DONUT_PALETTE` **hardcoded hex arrays** that differ from each other in 3 slots (`#36c5ff` vs `#60a5fa`, `#ffbd2e` vs `#f5b942`); do not use `components/Charts.tsx` |
| Sparkline-ish / meters | [console.css:614–730](<../../app/(app)/console.css#L614-L730>) `.rc-meter*`; `.gate-demo-meter` [:311–322](<../../app/(app)/console.css#L311-L322>) | console | CSS-only progress meter, not a chart |

### 2.5 Cards, surfaces, stats and panels

| Primitive | Source | Surface | Notes |
|---|---|---|---|
| `PageHeader` | [components/app/ui.tsx:23–56](<../../components/app/ui.tsx#L23-L56>) | console | title + description + actions + eyebrow; 12 single-line imports |
| `Surface` | [components/app/ui.tsx:58–79](<../../components/app/ui.tsx#L58-L79>) | console | padded card, radius 14, `--canvas-soft`; 5 imports |
| `Stat` + `StatRow` | [components/app/ui.tsx:92–125](<../../components/app/ui.tsx#L92-L125>) | console | tone map `default/positive/warning/danger`; 5 files use Stat/StatRow (referrals, credits, …) |
| `StatCard` / `StatGrid` / `Panel` (admin) | [components/admin/ui.tsx:29–109](<../../components/admin/ui.tsx#L29-L109>); CSS [admin.css:1604–1745](<../../app/admin/admin.css#L1604-L1745>) | admin | tones `default/green/blue/purple/amber/rose`; icon + trend glyph; `Panel` = titled card with `right` slot |
| Legacy `.card` / `.stat-cell` | [globals.css:577–633](<../../app/globals.css#L577-L633>); admin override [admin.css:669–720](<../../app/admin/admin.css#L669-L720>) | legacy markup, admin | `.card` referenced in 27 TSX lines repo-wide, 33 admin files mention `card` |
| Usage panel container & stat cards (duplicate) | [UsagePanels.tsx:25–31, 59–73](<../../components/usage/UsagePanels.tsx#L25-L73>) | console | re-implements `Surface`/`Stat` as local strings (`PANEL`, `PANEL_HEAD`, `TITLE`, `CAPTION`, `TH`) instead of importing `Surface`/`Stat`/`DataTable` |
| Plan card | [plans.module.css:68–116](<../../app/(main)/plans/plans.module.css#L68-L116>) | `/plans` | `.card`, `.cardFeatured`, `.topBadge`, `.priceRow`, `.savePill`, `.planTag`, `.modelChip` |
| Console sheet (invoice) | [console.css:791–807](<../../app/(app)/console.css#L791-L807>) `.rc-sheet > article` | console invoice document | paper sheet on console stage |
| Miniapp card | [miniapp.module.css:84–92](<../../app/miniapp/miniapp.module.css#L84-L92>) `.stateCard` | miniapp | own radius 16 / shadow |
| Homepage cards | [sections.module.css](<../../app/(main)/_home/sections.module.css>), [BlueHero.module.css](<../../app/(main)/_home/BlueHero.module.css>), [relay-stage.css](<../../app/(main)/_home/relay-stage.css>) | homepage | Blue Aurora `--ba-*`; home-specific visual language (`--rd-*` maps to `--ba-*` at [relay-stage.css:11–18](<../../app/(main)/_home/relay-stage.css#L11-L18>)) |

### 2.6 Badges, pills, chips and tags

| Primitive | Source | Surface | Variants | Notes |
|---|---|---|---|---|
| `Pill` | [components/app/ui.tsx:129–176](<../../components/app/ui.tsx#L129-L176>) | console | `default`, `positive`, `warning`, `danger`, `info`; optional dot | token-based; 4 single-line imports (settings, plan, team, apps) |
| `Badge` + `statusTone` | [components/admin/ui.tsx:112–136](<../../components/admin/ui.tsx#L112-L136>); CSS [admin.css:1746–1791](<../../app/admin/admin.css#L1746-L1791>) | admin | `default`, `active`, `warn`, `danger`, `info`, `purple` (class-based `au-chip`) | `statusTone()` maps status strings to a tone; `Badge` 1 import from admin/ui, `au-chip` used across admin pages |
| Legacy `.badge` | [globals.css:636–665](<../../app/globals.css#L636-L665>) | global | `.active`, `.warn`, `.danger` | no TSX consumers found via literal `badge active` scan |
| Public `.tag` / `.tag.g` / `.pill` | [site.css:1068–1097](<../../app/(main)/_site/site.css#L1068-L1097>) | public | static tag, green/action tag, tool phase pills `.p-think/grep/read/edit/done` | `.tag` used by [models/[modelCode]/page.tsx:144](<../../app/(main)/models/[modelCode]/page.tsx#L144>), [ModelCatalogTable.tsx:228](<../../app/(main)/models/ModelCatalogTable.tsx#L228>); homepage uses its own module `s.tag` ([HomeSections.tsx:47,131](<../../app/(main)/_home/HomeSections.tsx#L47>)) |
| `ModelDiscountBadge` | [components/ModelDiscountBadge.tsx:17–45](<../../components/ModelDiscountBadge.tsx#L17-L45>) | admin + homepage | `default` = Tailwind emerald utility badge (relies on admin remap layer), `site` = `.tag.g` | 3 admin consumers ([ModelTable.tsx:267](<../../app/admin/(protected)/providers/_components/ModelTable.tsx#L267>), [AudioModelTable.tsx:206](<../../app/admin/(protected)/audio/AudioModelTable.tsx#L206>), [media/page.tsx:1156](<../../app/admin/(protected)/media/page.tsx#L1156>)) + [HomeSections.tsx:127](<../../app/(main)/_home/HomeSections.tsx#L127>) |
| Models badges/chips | [models.module.css:200–214, 272–274, 294–295](<../../app/(main)/models/models.module.css#L200-L295>) | `/models` | `.pubChip`, `.cardTag`, `.policyTag`, `.accessBadge` | each styled independently |
| Plans badges | [plans.module.css:91–106](<../../app/(main)/plans/plans.module.css#L91-L106>) | `/plans` | `.topBadge`, `.savePill`, `.planTag`, `.planTagSoft` | separate from `.tag`/`.pill` |
| Docs badges | [docs.module.css:1194](<../../app/(main)/docs/docs.module.css#L1194>), [stageKind](<../../app/(main)/docs/docs.module.css#L1182>) | docs | `.stageBadge`, `.stageKind` | docs-local |
| Miniapp status text | [miniapp.module.css:120+](<../../app/miniapp/miniapp.module.css#L120>) `.status` with `data-online`; [page.tsx:235](<../../app/miniapp/page.tsx#L235>) | miniapp | dot+text | fine on its surface |
| Admin role chips | [AdminShell.tsx:478](<../../app/admin/AdminShell.tsx#L478>); [admin.css:1193–1216](<../../app/admin/admin.css#L1193-L1216>) | admin | `.au-role-chip`, `.au-role-badge` | separate from `Badge`/`au-chip` |

### 2.7 Navigation, tabs, pagination, footers

| Element | Source | Surface | Notes |
|---|---|---|---|
| `SiteNav` → `BlueHomeNav` | [SiteNav.tsx:1–20](<../../app/(main)/components/SiteNav.tsx#L1-L20>), [BlueHomeChrome.tsx](<../../app/(main)/components/BlueHomeChrome.tsx>) (1293 lines) | public, docs, console, root 404 | single shared header; language + account + theme + mobile drawer live in `BlueHomeNav`; `SiteChrome` adds skip link + footer + `.rs` root ([SiteChrome.tsx:63–170](<../../app/(main)/components/SiteChrome.tsx#L63-L170>)) |
| Console shell | [CustomerShell.tsx:175–205](<../../components/app/CustomerShell.tsx#L175-L204>), [console.css:155–201](<../../app/(app)/console.css#L155-L201>) | console | no sidebar; centered `.rc-page`; shares SiteChrome header/footer (`SiteChrome.tsx:108–130`) |
| Docs navigation | [DocsLayout.tsx:104–160](<../../app/(main)/docs/DocsLayout.tsx#L104-L160>) | docs | uses `SiteNav` (line 107) plus `DocsSidebar`, `DocsMobileNav` (native `<details>`, [:15](<../../app/(main)/docs/DocsMobileNav.tsx#L15>)), `DocsSearch` (line 118), `DocsTocAside` (line 147), pager (`DocsPager`), `CopyPage` |
| Site footer | `BlueHomeFooter` in [BlueHomeChrome.tsx](<../../app/(main)/components/BlueHomeChrome.tsx>); paper footer [SiteChrome.tsx:147–200](<../../app/(main)/components/SiteChrome.tsx#L147-L200>); root-404 footer [app/not-found.tsx:33–70](<../../app/not-found.tsx#L33-L70>) | public | three footer code paths (blue footer, paper footer, nf footer) |
| Admin shell | [AdminShell.tsx:65–110](<../../app/admin/AdminShell.tsx#L65-L110>) nav groups; sidebar [:350–427](<../../app/admin/AdminShell.tsx#L350-L427>); topbar [:439–493](<../../app/admin/AdminShell.tsx#L439-L493>); mobile drawer focus trap [:240–280](<../../app/admin/AdminShell.tsx#L240-L280>); CSS [admin.css:981–1268, 1275–1415](<../../app/admin/admin.css#L981-L1415>) | admin | own shell, own sidebar, own topbar, own theme toggle, own sign-out button |
| Brand nav | [BrandNav.tsx](<../../app/(main)/brand/_components/BrandNav.tsx>), `BrandNav.module.css`, `ChapterIndex.tsx` | `/brand*` | separate 3-link nav |
| Admin tabs `Tabs` | [components/admin/ui.tsx:351–427](<../../components/admin/ui.tsx#L351-L427>), [admin.css:1793–1845](<../../app/admin/admin.css#L1793-L1845>) | admin | role=tablist/tab, roving tabindex, arrow keys; 1 import (`users/[id]`) |
| Pagination | `Pagination` [components/admin/ui.tsx:161–197](<../../components/admin/ui.tsx#L161-L197>) | admin | Prev/Next with count text; StudioManagement re-implements the same Prev/Next buttons ([StudioManagement.tsx:319–324](<../../app/admin/StudioManagement.tsx#L319-L324>)) |
| Skip links | `.rs .skip` [site.css:277–300](<../../app/(main)/_site/site.css#L277-L300>); `.au-skip` [admin.css:964–979](<../../app/admin/admin.css#L964-L979>); docs `.skipLink` [DocsLayout.tsx:108–110](<../../app/(main)/docs/DocsLayout.tsx#L108-L110>) | all | three implementations of one affordance |
| Language switch | [LangSwitch.tsx:21–29](<../../app/(main)/components/LangSwitch.tsx#L21-L29>) | public chrome | `role="group"` with `aria-pressed` buttons, EN/KM |
| Theme controls | see §1.3 | all | four implementations across site/docs/admin |

### 2.8 Menus, popovers and disclosures

| Element | Source | Surface | Notes |
|---|---|---|---|
| `AccountMenu` | [AccountMenu.tsx:20–27, 55–96, 100–197](<../../app/(main)/components/AccountMenu.tsx#L100-L197>) | site header + docs via [DocsAccount.tsx:40](<../../app/(main)/docs/DocsAccount.tsx#L40>) | `role="menu"`/`menuitem`, route-change close, outside press, Escape returns focus, Arrow/Home/End; trigger `hbtn hbtn-white` |
| `BlueHomeNav` mobile drawer | [BlueHomeChrome.tsx:795–1122](<../../app/(main)/components/BlueHomeChrome.tsx#L795-L1122>), `role="dialog"` at [:905](<../../app/(main)/components/BlueHomeChrome.tsx#L905>) | public/console header | separate menu code from `AccountMenu` (account groups built locally [:795–1122](<../../app/(main)/components/BlueHomeChrome.tsx#L795-L1122>)) |
| Docs search combobox | [DocsSearch.tsx:50–73, 216–303](<../../app/(main)/docs/DocsSearch.tsx#L216-L303>) | docs | `aria-haspopup="dialog"`, combobox + listbox + `aria-activedescendant` |
| Disclosures | native `<details>`: homepage FAQ [HomeFaq.tsx:62](<../../app/(main)/_home/HomeFaq.tsx#L62>), live session [LiveSession.tsx:125](<../../app/(main)/_home/LiveSession.tsx#L125>), demo [HomeDemo.tsx:419](<../../app/(main)/_home/HomeDemo.tsx#L419>), changelog [ChangelogView.tsx:266](<../../app/(main)/changelog/ChangelogView.tsx#L266>), FAQ index [FaqIndex.tsx:97](<../../app/(main)/faq/FaqIndex.tsx#L97>), docs mobile nav/lesson [LessonWatch.tsx:19](<../../app/(main)/docs/LessonWatch.tsx#L19>) | public/docs | plus custom button+`aria-expanded` popovers in docs/models (e.g. `.exBtn[aria-expanded]` [models.module.css:176](<../../app/(main)/models/models.module.css#L176>)) |
| Admin overlays/popovers | [useOverlayDismiss.ts:1–42](<../../app/admin/(protected)/providers/_components/useOverlayDismiss.ts#L1-L41>) (wizard + model drawer); search dropdown in [ModelAssignmentsDrawer.tsx:450](<../../components/admin/ModelAssignmentsDrawer.tsx#L450>); remaining admin filters use native `<select>` (73 repo-wide) | admin | no admin `Menu` primitive; no `role="menu"` outside `AccountMenu`/docs |

### 2.9 Tables

| Primitive | Source | Surface | Notes |
|---|---|---|---|
| `DataTable` | [components/app/ui.tsx:185–227](<../../components/app/ui.tsx#L185-L227>) | console | rounded wrapper + hairline table; `head` array, `columnClass`, `className` (`rc-cards` for phone stacking); 3 consumer files (dashboard, referrals, apps) |
| Phone-stacked table `.rc-cards` | [console.css:732–790](<../../app/(app)/console.css#L732-L790>) | console | converts `td` into label/value rows under one breakpoint (used with `DataTable`) |
| Console ad-hoc tables | [UsagePanels.tsx:144–160](<../../components/usage/UsagePanels.tsx#L144-L160>) (sticky head, `TH` constant), [InvoiceDocument.tsx:306–320](<../../components/billing/InvoiceDocument.tsx#L306-L320>) | console | styled with Tailwind token utilities, not `DataTable` |
| Admin `TableScroll` | [components/admin/ui.tsx:139–158](<../../components/admin/ui.tsx#L139-L158>); CSS [admin.css:870–893](<../../app/admin/admin.css#L870-L893>) | admin | `stage` (graphite instrument) vs `paper` (registers/logs) |
| Admin raw tables | e.g. [AuditTable.tsx:42–56](<../../components/admin/AuditTable.tsx#L42-L56>) | admin | Tailwind classes like `text-slate-400`, `divide-white/5` that are only legible because of the admin remap layer ([admin.css:316–666](<../../app/admin/admin.css#L316-L666>)); 1,699 such legacy colour-class occurrences across 63 admin files |
| Legacy global table CSS | [globals.css:701–740](<../../app/globals.css#L701-L740>) | **all** | unlayered `table { margin-top; background: var(--surface-raised); border; border-radius; overflow:hidden }`, `th`, `td` rules; also `.table-scroll` wrapper [:814–822](<../../app/globals.css#L814-L822>) |
| Public models table | [models.module.css:54–56](<../../app/(main)/models/models.module.css#L54-L56>), markup [ModelCatalogTable.tsx:173–175](<../../app/(main)/models/ModelCatalogTable.tsx#L173-L175>) | `/models` | own `.tableScroll`/`.table` resetting margin/background/border/radius explicitly (57–60) |
| Plans comparison table | [PlansView.tsx:314](<../../app/(main)/plans/PlansView.tsx#L314) + `plans.module.css` | `/plans` | page-specific comparison table |

### 2.10 Feedback: toasts, banners, status, alerts

| Pattern | Source | Surface | Notes |
|---|---|---|---|
| **Toast system** | — | **none** | no toast provider/component exists in `app/` or `components/`; the only `toast` hits are comments ([referrals/page.tsx:103](<../../app/(app)/dashboard/referrals/page.tsx#L103>), [media/page.tsx:212](<../../app/admin/(protected)/media/page.tsx#L212>)) |
| Console inline banners | `role="status"` / `role="alert"` blocks; e.g. [BillingOverviewSection.tsx:195, 200](<../../app/(app)/dashboard/plan/BillingOverviewSection.tsx#L195-L200>), [credits/page.tsx:440–448](<../../app/(app)/dashboard/credits/page.tsx#L440-L448>), [settings/page.tsx:173](<../../app/(app)/dashboard/settings/page.tsx#L173>) | console | repeated raw utility strings: `rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)]` appears 11×, `--danger-line` referenced 25× across console files |
| Admin notices `au-notice` | [admin.css:2087–2108](<../../app/admin/admin.css#L2087-L2108>); used only in [StudioManagement.tsx:235, 241, 436](<../../app/admin/StudioManagement.tsx#L235>) | admin | tone classes `danger`, `warn`, `ok`; most other admin pages use bare `<p role="alert" className="text-rose-400">` (e.g. [AddProviderWizard.tsx:282](<../../app/admin/(protected)/providers/_components/AddProviderWizard.tsx#L282>)) |
| Admin string-classified message | [users/[id]/page.tsx:880](<../../app/admin/(protected)/users/[id]/page.tsx#L880>) | admin | `msg` colour chosen with `msg.startsWith('Error')` / `msg.includes('initiated')` |
| Public error/status copy | `PublicModelCatalog` alert [PublicModelCatalog.tsx:134](<../../app/(main)/components/PublicModelCatalog.tsx#L134>), `ModelsCatalogExperience` alert [:374–387](<../../app/(main)/models/ModelsCatalogExperience.tsx#L374-L387>), Plans loading/error [PlansView.tsx:1191, 1201](<../../app/(main)/plans/PlansView.tsx#L1191-L1201>), sign-in error [sign-in/page.tsx:157](<../../app/(main)/sign-in/page.tsx#L157>) | public | per-page classes (`pubAlert`, `state`, `errorLine`) |
| Announcement popup | [PopMessages.tsx](<../../components/pop/PopMessages.tsx>) | public + console | tone accents hardcoded hex ([:49–70](<../../components/pop/PopMessages.tsx#L49-L70>)) fed as `--pm-accent*` ([:292–294](<../../components/pop/PopMessages.tsx#L292-L294>)) |

### 2.11 Loading, empty, error and not-found states

| State | Source | Surface | Notes |
|---|---|---|---|
| `Skeleton` (app) | [components/app/ui.tsx:258–277](<../../components/app/ui.tsx#L258-L277>) | console | pulse block, `role="status" aria-label="Loading"` per bar |
| `Skeleton` / `CardSkeleton` (admin) | [components/admin/ui.tsx:205–228](<../../components/admin/ui.tsx#L205-L228>), CSS [admin.css:900–927](<../../app/admin/admin.css#L900-L927>) | admin | shimmer gradient, `aria-hidden="true"` |
| Route loading boundary | [app/(app)/loading.tsx](<../../app/(app)/loading.tsx>) | console | skeleton page shell; no `loading.tsx` in admin or main |
| Auth/session shells | `CustomerShell`: skeleton [:57–71](<../../components/app/CustomerShell.tsx#L57-L71>), Gate [:73–116](<../../components/app/CustomerShell.tsx#L73-L116>), gate flow [:180–197](<../../components/app/CustomerShell.tsx#L180-L197>); `.rc-gate*` [console.css:222–322](<../../app/(app)/console.css#L222-L322>) | console | signed-out/error gate with static preview |
| Admin gates | AdminShell loading/forbidden/error gates [AdminShell.tsx:278–337](<../../app/admin/AdminShell.tsx#L278-L337>); permission gate [RequirePermission.tsx:36–73](<../../components/admin/RequirePermission.tsx#L36-L68>); CSS `.au-gate*` [admin.css:1954–2018](<../../app/admin/admin.css#L1954-L2018>) | admin | full-screen gate cards |
| `EmptyState` (app) | [components/app/ui.tsx:231–254](<../../components/app/ui.tsx#L231-L254>) | console | title + description + action + trace dots; 5 console files use it (dashboard, referrals, apps, credits, ApiKeysManager) |
| `EmptyState` (admin) | [components/admin/ui.tsx:199–202](<../../components/admin/ui.tsx#L199-L202>), `.au-empty` [admin.css:1861–1866](<../../app/admin/admin.css#L1861-L1866>) | admin | children-only string; 38 admin files reference `EmptyState` |
| Hand-rolled empties/loading | [UsagePanels.tsx:140](<../../components/usage/UsagePanels.tsx#L140>) dashed empty block; [PlansView.tsx:1191, 1201](<../../app/(main)/plans/PlansView.tsx#L1191-L1201>); [ModelsCatalogExperience.tsx:42–66](<../../app/(main)/models/ModelsCatalogExperience.tsx#L42-L66>) `CatalogUnavailable`/`CatalogNote`; [PublicModelCatalog.tsx:134](<../../app/(main)/components/PublicModelCatalog.tsx#L134>); text-only loading [StudioManagement.tsx:237](<../../app/admin/StudioManagement.tsx#L237>), [invoices/[id]/page.tsx:119](<../../app/admin/(protected)/invoices/[id]/page.tsx#L119>), [team/[slug]/page.tsx:790](<../../app/(app)/dashboard/team/[slug]/page.tsx#L790>) | all | no single empty/loading contract |
| Error boundaries | [docs/error.tsx:1–14](<../../app/(main)/docs/error.tsx#L1-L14>) → [DocsStatePage.tsx:25–73](<../../app/(main)/docs/DocsStatePage.tsx#L25-L64>); [changelog/error.tsx:35–45](<../../app/(main)/changelog/error.tsx#L35-L45>); **no** `error.tsx`/`global-error.tsx` under `(app)` or `admin` | docs / changelog only | other trees rely on page-level error states |
| 404s | [NotFoundPanel.tsx](<../../app/(main)/components/NotFoundPanel.tsx>) used by [app/not-found.tsx](<../../app/not-found.tsx>) and [(main)/not-found.tsx](<../../app/(main)/not-found.tsx>); docs 404 [docs/[slug]/not-found.tsx:1–20](<../../app/(main)/docs/[slug]/not-found.tsx#L1-L20>) + `DocsNotFoundNotice`; model 404 [models/[modelCode]/not-found.tsx:9–27](<../../app/(main)/models/[modelCode]/not-found.tsx#L9-L27>) | public | four not-found presentations |
| Miniapp states | [page.tsx:100–198](<../../app/miniapp/page.tsx#L100-L198>), [miniapp.module.css:69–135](<../../app/miniapp/miniapp.module.css#L69-L135>) | miniapp | loading / not-in-telegram / error / ready state union |

### 2.12 Iconography

| Source | Coverage | Notes |
|---|---|---|
| `lucide-react` | **141 TSX files**: public `(main)` 59, admin 58, console `(app)` 9, shared `components` 15 | single icon family across all worlds; per-call `size` values range 12–22 (e.g. 12/13 AdminShell topbar [:480](<../../app/admin/AdminShell.tsx#L480>), 15–16 AccountMenu, 21 ConfirmSignOut [:152](<../../components/app/ConfirmSignOut.tsx#L152>), 22 gates) |
| Docs icon map | [docs/docIcons.ts:1–19](<../../app/(main)/docs/docIcons.ts#L1-L15>) | `ICONS: Record<DocIcon, LucideIcon>` shared by sidebar and search |
| Brand/provider marks | `public/brand/*.svg` (Fox + ~35 provider logos), `BrandMark` ([app/(main)/components/BrandMark.tsx](<../../app/(main)/components/BrandMark.tsx>)) | product logos in catalog cards |
| Inline hand-drawn SVGs | social links [SiteChrome.tsx:21–42](<../../app/(main)/components/SiteChrome.tsx#L21-L42>); `GitHubMark` [BlueHomeChrome.tsx:130–137](<../../app/(main)/components/BlueHomeChrome.tsx#L130-L137>); dialog close [components/app/ui.tsx:471–473](<../../components/app/ui.tsx#L471-L473>) | brand marks only; dialog close duplicates a Lucide-equivalent |
| Text glyphs used as icons | `↑`/`↓` in admin `StatCard` trend [components/admin/ui.tsx:61–67](<../../components/admin/ui.tsx#L61-L67>); `← Back to users` [users/[id]/page.tsx:733](<../../app/admin/(protected)/users/[id]/page.tsx#L733>); `✓` upload check [models/request/[modelCode]/page.tsx:918](<../../app/(app)/dashboard/models/request/[modelCode]/page.tsx#L918>); `→` arrows in console/admin copy (e.g. [plan/page.tsx:786](<../../app/(app)/dashboard/plan/page.tsx#L786>), [ModelEditor.tsx:578](<../../app/admin/(protected)/providers/_components/ModelEditor.tsx#L578>)); 63 TSX files contain one of `✓ ✔ ✕ ↑ ↓ → ×` | mixed with Lucide glyphs; no shared size/stroke scale |
| Icon buttons | `.au-icon-btn` (admin, [admin.css:1252–1268](<../../app/admin/admin.css#L1252-L1268>)) | no shared icon-button primitive in `components/app/ui.tsx`; console modal close and KHQR copy hand-roll theirs |

---

## 3. Ownership and reuse gaps (summary)

1. **Token ownership is split across 3 worlds + ≥10 local copies.** Canonical sources: `blue-aurora.css` (`--ba-*`), `globals.css` (`:root` Relay + legacy utility classes), `site.css` (`.rs`), `console.css` (`.rc`), `admin.css` (`.admin-root`). Copies in §1.1 must be kept in sync by hand; two copy headers already describe the wrong world (see 06 UI-02).
2. **Two shared UI modules divide cleanly by surface:** `components/app/ui.tsx` (console + shared billing/usage, 21 importing files) and `components/admin/ui.tsx` (admin, 50 importing files). Neither is used by the public `(main)` pages, which rely on global `.hbtn`/`.tag` + per-page CSS modules (models, docs, plans, product, concept, brand, auth).
3. **Primitives with weak adoption inside their own world:** `Field` (app) — 1 file (`team/new`); `EmptyState` (app) — 5 files; `DataTable` — 3 consumer files; admin `Tabs` — 1; admin `TableScroll` — 1 direct import plus `AuditTable`; admin `Field` — at least 5 of 50 importing files (single-line scan); `UsagePanels` re-implements `Surface`/`Stat`/`DataTable`. Most pages hand-roll equivalents with local utility strings.
4. **No toast/notification primitive.** Feedback is inline `role="status"`/`role="alert"` markup repeated per page, admin `au-notice` in one screen, and one string-prefix classification hack.
5. **Dialog stack is fragmented.** Two shared primitives (`Dialog`, `ConfirmDialog`), one shared portalled confirm (`SignOutDialog`), one bespoke popup shell, one admin dismiss hook, and ~18 files with inline `role="dialog"` overlays using 3 overlay class families + inline fixed shells.
6. **Charts are shared once, then forked in admin model-analytics** with two different hardcoded palettes.
7. **Iconography is Lucide-first (141 files)**, with brand SVGs isolated in `public/brand`, but text glyph arrows/checks remain in 63 files and there is no shared icon-button/size scale.
8. **Dead/legacy CSS remains:** [app/(main)/_home/home.css](<../../app/(main)/_home/home.css>) (1716 lines, `.rh` tokens) has no importer; [globals.css:701–740](<../../app/globals.css#L701-L740>) still ships unlayered global `table/th/td` styling to every surface.

## 4. Cross-references

- Prioritised inconsistency register with evidence, impact, suggested change and verification criteria: [06-UI-INCONSISTENCIES.md](./06-UI-INCONSISTENCIES.md).
- Page/route inventory: [04-PAGE-INVENTORY.md](./04-PAGE-INVENTORY.md).
- WCAG and runtime/browser findings: audit doc 07; target-state proposals: [08-RECOMMENDATIONS.md](./08-RECOMMENDATIONS.md).
