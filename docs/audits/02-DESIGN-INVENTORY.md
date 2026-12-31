# 02 — Design Inventory (Phase 1)


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

**Repository:** `rayu-web` · **Commit:** `3e20b55` · **Audit date:** 2026-12-31

**Scope:** `app/`, `components/`, `public/brand/`, Tailwind/PostCSS config, root style wiring.

**Nature:** observed source declarations only. No recommendations or target rules are defined here.

## 1. Scope, sources, and method

### Scoped inputs

| Input | Count / size | Notes |
|---|---:|---|
| CSS under `app/`, `components/`, `public/brand/` | **51 files / 28,953 lines** | 49 `app`, 1 `components`, 1 `public/brand`; 41 CSS Modules + 10 global stylesheets. **50 active / 1 legacy**; **22,776 declarations** (20,646 active / 2,130 legacy). |
| TS/TSX under `app/`, `components/` | **338 files / 116,863 lines** | 300 `app`, 38 `components`; excludes `*.test.*` and `.d.ts`. 270 `.tsx` files (95,944 lines; 32,385 string parts) were scanned for Tailwind utilities. |
| TSX styling constructs | 375 `style=` attrs (357 object literals, 18 other); 780 inline style properties; 1,073 native control tags; 43 JSX `<svg>` elements | Controls: 686 `button`, 287 `input`, 73 `select`, 27 `textarea`. |
| `public/brand/` | **39 files** | `brand.css`, 6 font files (2 WOFF + 2 WOFF2 + 2 TTF), 31 SVG (30 provider logos + `Fox.svg`), 1 PNG (`aba-bank.png`). `brand.css` is included in the 51 CSS count. |
| Config / wiring | `tailwind.config.js` (15 lines), `postcss.config.js` (6), `app/layout.tsx` (68) | Tailwind **v3.4.19** (`package.json:51`), resolved through `tailwindcss/resolveConfig`. `tailwind.config.js:6-11` extends only `fontFamily`; screens/spacing/radii/colors are Tailwind defaults. |

The Next.js CSS guide at `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md` was read before extraction; the project uses the Tailwind v3 setup (`postcss.config.js:1-6`, `@tailwind` directives in `app/globals.css:19-21`).

### Method

- **CSS:** Python parser removed comments, parsed every declaration and at-rule with source line numbers, selector and enclosing `@media` context. Spacing/radius shorthands were split into atomic values; CSS shorthand `font` was kept as a declaration (not decomposed).
- **Tailwind:** TypeScript compiler AST extracted string literals from `.tsx` files; 20,340 occurrences matched the audited design-value utility classes (spacing, typography, color, radius, max-width, motion, duration/easing) across **639 distinct raw utilities**. Defaults were mapped from the resolved config (`screens` 640/768/1024/1280/1536 px; spacing unit 0.25rem; default radii/max widths/durations).
- **Inline CSS/TSX:** AST parsed 357 object-literal `style` attributes (including `as CSSProperties` assertions) into 780 properties; 18 other `style` attrs (pass-through/conditional expressions) were counted but not expanded.
- **Active vs legacy:** file-level status is *active* when imported, linked, or `composes`-referenced from the scoped app/components source or root layout. The only unreferenced CSS file is `app/(main)/_home/home.css` (1,716 lines, 2,130 declarations, 53 custom properties). `app/(main)/components/AuroraX.module.css` is **active** through CSS Module `composes` (`app/(main)/_home/BlueHero.module.css:56`, `app/(main)/product/product.module.css:394`, `app/(main)/download/download.module.css:74`). Explicit legacy alias blocks inside active files remain in active files (e.g. `app/globals.css:115-120,179-183`; `app/(app)/console.css:84-97`; `app/admin/admin.css:93-116`).
- **Normalization:** whitespace collapsed; hex colors lower-cased and shorthand hex expanded in the `normalized` field; simple `rem`→px computed in `normalized` (16px = 1rem) while raw declaration values stay in `value`; Tailwind rem values mapped to px via resolved config. No computed styles, cascade resolution, or theme evaluation.
- **Evidence index:** `docs/audits/evidence/design-values.csv` — **4,772 compact aggregated rows** from **36,453 index records**; columns `kind,category,property,value,normalized,unit,status,occurrences,file_count,example_file,example_line,example_context`. Atomic categories can overlap by design (a custom property yields a token row and its color literal row; shorthands yield multiple atoms; motion declarations yield declaration + duration/easing atoms).
- **Verification:** counts were checked with Python against the generated CSV/records; `git diff --check` was run after writing.

### Limitations

- Static declarations, not computed styles: cascade, inheritance, CSS variable resolution, media-query activation and `:has()` theme behavior are not evaluated.
- Tailwind counting uses string literals in TSX: 13 matches in `.ts/.js` strings were prose/docs data and excluded; strict utility matching excludes dynamic interpolated class fragments and layout-only utilities (flex/grid/display, etc.). A small number of prose strings in TSX could still match valid utility words.
- The 18 non-literal `style` attrs are not expanded; dynamic template values are not resolved. CSS Modules local class names are not resolved to rendered elements.
- Icon counts are imported/rendered JSX counts, not runtime visibility. `public/brand` provider logos are resolved dynamically through `lib/brandLogo.ts:13` (outside the audited style roots, checked for reference).
- `../../agent.md` referenced by repository instructions was absent at audit time; no missing brand guide was used as evidence.

## 2. Value-frequency overview

Index-record totals (CSS declarations/atoms, Tailwind design-utility occurrences from TSX strings, and inline style properties). CSS column shows `active/legacy` in parentheses.

| Category | CSS records (active / legacy) | CSS distinct values | Tailwind occurrences | Tailwind distinct | Inline occurrences | Total index records |
|---|---:|---:|---:|---:|---:|---:|
| Spacing | 5,095 (4,591 / 504) | 159 normalized (169 raw) | 6,366 | 26 | 161 (32 distinct) | **11,622** |
| Typography | 4,185 (3,877 / 308) | per property; see §3 | 5,891 | 69 | 178 (27 distinct) | **10,254** |
| Color | 2,453 (2,346 / 107) | 495 canonical (496 raw) | 6,486 | 182 | 28 (15 distinct) | **8,967** |
| Radius | 831 (742 / 89) | 27 | 1,128 | 13 | 14 (5 distinct) | **1,973** |
| Max width | 272 (250 / 22) | 90 | 97 | 31 | 5 (5 distinct) | **374** |
| Motion declarations | 463 (405 / 58) | 249 | 356 | 10 | 2 | **821** |
| Motion durations | 686 (609 / 77) | 48 | 16 | 3 | 2 | **704** |
| Motion easings | 176 (172 / 4) | 15 | 0 | 0 | 2 | **178** |
| Token definitions | 1,424 (1,371 / 53) | 483 token names | — | — | 8 | **1,432** |
| Breakpoints (width features) | 124 (120 / 4) | 40 px widths | sm 244 · md 73 · lg 62 · xl 16 · 2xl 0* | 5 default screens | 2 `matchMedia` | **126** |
| Container breakpoints | 2 (1 / 1) | 1 | — | — | — | **2** |
| **Total** | **15,585** | — | **20,340** | — | **400** | **36,453** |

\*Responsive-prefix counts are token occurrences across TSX strings (all matched utility tokens, not limited to the design-value subset). Icons/controls are separate inventories in §7–§8. 4,698 of 20,340 Tailwind design occurrences (**23.1%**) contain bracket arbitrary syntax.

## 3. Typography (Latin + Khmer)

### Source faces and role assignment

- Canonical `@font-face` declarations exist only in `public/brand/brand.css` (4 blocks; comment in `app/globals.css:30` forbids redeclaration):
  - `Rayu Custom Color` — WOFF + TTF fallback, weight 400, `font-display: swap`, Latin `unicode-range` — `public/brand/brand.css:5-15`.
  - `Rayu Khmer` — WOFF + TTF fallback, weight 400, Khmer range `U+1780-17DD, U+17E0-17E9, U+17F0-17F9, U+200B-200D, U+25CC` — `public/brand/brand.css:17-26`.
  - `Kantumruy Pro` Latin/Khmer — variable `font-weight: 100 700`, WOFF2, split unicode ranges — `public/brand/brand.css:28-49`.
- Role stacks: `--rayu-heading` = Rayu Custom Color → Rayu Khmer → Kantumruy Pro → system (`public/brand/brand.css:53-55`); `--rayu-body` = Kantumruy Pro → system (`:57-58`). Default `:where(html, body)` uses body; headings use heading with `font-synthesis-weight: none` (`:62-70`); form controls use body (`:72-74`); Khmer passages reset letter-spacing/transform (`:76-80`).
- Root layout links the stylesheet (`app/layout.tsx:61`) and imports global token sheets (`:3-4`). `app/globals.css:45-51` maps `--font-display/--font-sans/--font-serif/--font-brand/--font-brand-khmer/--font-khmer` onto those roles; `--font-mono` is a system mono stack (`:47`). Tailwind `fontFamily` maps `display`/`sans`/`mono` (`tailwind.config.js:6-11`).

### CSS declarations and frequent/outlier values

| Property | Declarations (active / legacy) | Distinct values | Most frequent (count) | Evidence |
|---|---:|---:|---|---|
| `font-size` | 939 (890 / 49) | 146 raw (143 normalized px) | 14px 111 · 13px 91 · 12.5px 78 · 12px 72 · 13.5px 67 · 15px 62 · 14.5px 51 · 11.5px 41 · 17px 37 · 16px 34 | `app/(app)/console.css:247`, `app/(main)/_auth/auth.module.css:245` |
| `line-height` | 662 (634 / 28) | 39 | 1.5 84 · 1.4 63 · 1.6 58 · 1.55 55 · 1 49 · 1.3 49 · 1.45 41 · 1.2 34 | `app/(main)/_auth/auth.module.css:57` |
| `font-weight` | 423 (417 / 6) | 5 | 600 159 · 500 144 · 400 117 · `100 700` 2 · 700 1 | `app/(app)/console.css:248` |
| `letter-spacing` | 534 (490 / 44) | 55 | `0` 193 · `-0.01em` 28 · `-.01em` 27 · `-.015em` 22 · `0.02em` 16 · `-0.02em` 16 | `app/(main)/_auth/auth.module.css:213` |
| `font-family` | 383 (373 / 10) | 33 | `var(--rayu-heading)` 94 · `var(--rayu-body)` 52 · `var(--pm-mono)` 38 · `var(--b-mono)` 33 · `var(--mono)` 26 · `var(--sans)` 24 | `app/(app)/console.css:206`, `app/(main)/_auth/auth.module.css:55` |
| `font` shorthand | 414 (314 / 100) | 226 | `inherit` 11 · `500 14px/1 var(--sans)` 10 · `500 10.5px/1 var(--mono)` 9 · `500 12px/1 var(--mono)` 8 | `app/(main)/_site/site.css:378` (not decomposed into size/line-height counts) |
| `text-transform` | 107 (100 / 7) | 2 | `uppercase` 83 · `none` 24 | — |

Outliers/long tail: `font-size` has **94 values occurring once** (raw distinct 146), including sub-pixel and half-pixel steps (`12.5px`, `13.5px`, `14.5px`, `11.5px`) and non-px/clamp forms (`clamp(38px,5vw,60px)` ×3; `0.95rem` ×5; `0.78rem` ×4). `font` shorthand adds 414 declarations with 226 distinct values, parallel to the explicit `font-size`/`line-height` set. `letter-spacing` shows formatting variants (`-0.01em` 28 vs `-.01em` 27; `0.06em` 14 vs `.06em` 13). Other typography declarations: `white-space` 202 (6 distinct), `text-decoration` 106, `font-synthesis-weight: none` 41, `font-variant-numeric` 41, `text-underline-offset` 73, `overflow-wrap` 94.

### Tailwind and inline typography

- **Tailwind (5,891 occurrences):** `font-size` 2,610 across 29 normalized values — 12px 1,155 · 11px 428 · 10px 280 · 14px 247 · 13px 245 · 12.5px 63 · 16px 42; `font-family` 1,631 — `font-mono` 1,417, `font-sans` 214; `font-weight` 831 — 600 408, 500 247, 700 149, 400 27; `text-transform` 312; `letter-spacing` 265 (0.05em 120, 0.12em 40, 0.14em 29); `line-height` 236 (1.5 139, 1.45 38, 1.55 14). **1,630 occurrences use bracket arbitrary syntax** across 51 distinct typography classes (e.g. `text-[12px]` at `app/(app)/dashboard/ReferralInvitePrompt.tsx:109`; `tracking-[0.12em]` at `components/usage/UsagePanels.tsx:62`).
- **Inline (178 occurrences):** 46 of 49 `fontFamily` props are `'DM Mono, monospace'` (e.g. `components/admin/DeleteUserDialog.tsx:70`, `components/admin/LifecycleDialog.tsx:115`); remaining are 2 `MONO` identifiers and 1 ui-monospace stack. `font-size` has 89 props, many from rem strings (`0.8rem` → 12.8px ×18; `0.85rem` → 13.6px ×11; `0.78rem` → 12.48px ×11; `0.88rem` → 14.08px ×8; examples `app/admin/(protected)/users/[id]/page.tsx:1410`).

### Khmer typography

- **285 Khmer-specific declarations across 20 files / 112 selectors.** Selector mechanisms: `data-lang="km"` 121 declarations; `:lang(km)` 90; Khmer-named classes (`.khmerRow`, `.brand-khmer`, `.pKhmer` etc.) 58; `[lang="km"]` 16.
- Most frequent properties: `line-height` 87 (1.8 ×18, 1.7 ×15, 1.5 ×13, 1.4 ×10, 1.45 ×9), `letter-spacing` 64 (`0` ×55, `normal` ×9), `font-family` 26 (`var(--rayu-heading)` ×13, `var(--rayu-body)` ×4, `var(--khmer)` ×4), `font-size` 20, `text-transform` 12.
- Examples: `.page .title:lang(km)` sets heading face, line-height 1.4, letter-spacing 0 (`app/(main)/_auth/auth.module.css:211-213`); `:global(html[data-lang="km"]) .hero` bumps `--hero-title-size` to `clamp(44px, 4vw, 52px)` (`app/(main)/_home/BlueHero.module.css:528-530`); brand defaults reset `[lang="km"]` tracking/transform (`public/brand/brand.css:76-80`). Root layout keeps `<html lang="en">` with `data-lang` preference on `<html>` (`app/layout.tsx:22-26,59`), while Khmer copy/chrome carries `lang="km"` where rendered.

**Observed typography discrepancies:** brand.css declares 3 families, but active CSS references unloaded `JetBrains Mono` in 12 declarations across 7 files (`app/blue-aurora.css:46`, `app/(app)/console.css:35`, `app/admin/admin.css:30`, `app/(main)/product/product.module.css:14`, `app/miniapp/miniapp.module.css:23`, `app/(main)/_auth/auth.module.css:180`); legacy `home.css:50` also names Fira Code; 46 inline styles use unloaded `DM Mono`. None of those faces has an `@font-face` in the scoped CSS. Khmer overrides split between `data-lang`, `:lang(km)`, `[lang="km"]`, and class-name selectors.

## 4. Spacing and radii

### Spacing

- **CSS:** 5,095 atomic declarations (4,591 active / 504 legacy), **159 normalized distinct** (169 raw); 73 values occur once. Units: `px` 3,644, `0` 1,177, other 210 (`rem` 58, `em` 4, `%` 1, `vh` 1, `auto`/functions/vars). Top values: `0`/`0px` 1,177 (23.1%), `8px` 409, `10px` 386, `12px` 382, `6px` 290, `16px` 283, `14px` 257, `18px` 188, `4px` 167, `20px` 162, `2px` 146, `24px` 118, `auto` 103, `5px` 87, `22px` 72. Evidence: `gap: 8px` (`app/(app)/console.css:241`), `gap: 10px` (`:275`), `padding-right: 12px` (`:466`). Property counts: `padding` 2,053, `gap` 1,119, `margin` 992, `margin-top` 484, `padding-top` 145. **1,862 occurrences (36.5%) are px values not divisible by 4** (43 distinct values; top 10px 386, 6px 290, 14px 257, 18px 188, 2px 146).
- **Tailwind:** 6,366 utility occurrences across 26 normalized values; only 2 bracket values. Top: 12px 1,315 · 8px 1,058 · 6px 705 · 10px 702 · 16px 693 · 4px 552 · 2px 395 · 0px 326 · 20px 179 · 24px 167 · 14px 164 · 32px 28 · auto 24. Top raw utilities: `px-3` 577, `gap-2` 422, `py-2.5` 364, `py-2` 307, `gap-1.5` 275, `m-0` 269, `px-4` 241, `mt-0.5` 231. Evidence: `px-3` (`app/(app)/dashboard/ReferralClaimPrompt.tsx:158`), `gap-3` (`UsageDashboardSection.tsx:106`).
- **Inline:** 161 occurrences, 32 distinct; top `marginTop: 0` → 0px ×21, `gap: 0.6rem` → 9.6px ×18, `gap: 24px` ×15, `gap: 16px` ×10, `margin: 0` ×9, `marginTop: 2px` ×7, `padding: '4px 12px'` ×5 (`app/admin/(protected)/users/[id]/page.tsx:1410`, `app/admin/(protected)/organizations/[id]/page.tsx:702`).

### Radii

- **CSS:** 831 atomic declarations (742 active / 89 legacy), **27 distinct**; 3 singletons. Top: `5px` 117, `999px` 85, `10px` 79, `8px` 74, `50%` 74, `0` 55, `12px` 44, `16px` 37, `9px` 32, `14px` 29, `4px` 25, `6px` 24, `var(--ba-radius, 6px)` 23, `2px` 22, `var(--ba-radius)` 21. Evidence: `border-radius: 5px` (`app/(main)/_auth/auth.module.css:741`), `999px` pill (`app/(app)/console.css:314`); legacy `home.css:159` also uses 999px.
- **Tailwind:** 1,128 occurrences, 13 normalized distinct; 168 arbitrary occurrences (14.9%). Raw top: `rounded-lg` 286, `rounded` 215, `rounded-xl` 206, `rounded-full` 133, `rounded-[10px]` 64, `rounded-md` 61, `rounded-[12px]` 48, `rounded-2xl` 42, `rounded-[14px]` 27, `rounded-sm` 17. Normalized top: 8px 297, 12px 254, 4px 216, 9999px 133, 6px 67, 10px 64, 16px 44, 14px 27, 2px 17, 9px 6; 7px/11px/3px one each. Evidence: `rounded-lg` (`app/(app)/dashboard/UsageDashboardSection.tsx:181`). Note CSS pills use `999px` while Tailwind pills use `9999px` (`rounded-full`).
- **Inline:** 14 occurrences, 5 distinct: `6px` ×8, `999px` ×2, `2px` ×2, `3px` ×1, `1px` ×1 (e.g. `app/admin/providerTest.tsx:257`).

## 5. Breakpoints and max widths

### Breakpoints

- CSS contains **175 `@media` queries**; width conditions yield **124 width features (120 active / 4 legacy)** across **40 distinct pixel values**: 345, 359, 360, 365, 380, 389, 420, 479, 480, 520, 560, 620, 639, 640, 680, 701, 720, 760, 767, 768, 820, 860, 900, 959, 960, 961, 980, 1000, 1020, 1023, 1024, 1040, 1080, 1100, 1101, 1139, 1180, 1240, 1241, 1279 px. 111 features are `max-width`, 13 `min-width`; **22 values occur once**.
- Top widths: **640px 31**, **900px 16**, **760px 7**, 480px 5, 720px 5, 639px / 959px / 960px / 1100px 4 each, 560px / 767px / 1023px / 1024px 3 each. Evidence: `app/(app)/console.css:731` (640px), `app/(main)/_home/sections.module.css:1087` (900px), `app/(app)/console.css:377` (`min-width: 1024px`). Legacy `home.css` contains 4 width features (900, 640, 520, 1100).
- Source spelling variants inflate counts: 640px = 23 spaced + 8 unspaced `@media (max-width:640px)`; 900px = 10 spaced + 6 unspaced; reduced-motion = 28 spaced + 6 unspaced. Near-duplicate thresholds coexist: 639/640, 767/768, 959/960/961, 1023/1024, 1100/1101, 1240/1241, 1279.
- Other media features: `prefers-reduced-motion` 38 queries (in 35 files; 34 reduce + 4 no-preference), `prefers-reduced-transparency` 7, `forced-colors` 3, `pointer:` 2, `hover:` 1; no `prefers-color-scheme` queries (theme is `data-theme` on `<html>`, `app/layout.tsx:15-26`). 2 container queries: `@container install (max-width: 549px)` active `app/(main)/_home/blue-home.css:332` and legacy `app/(main)/_home/home.css:292`.
- JS runtime width queries (2): `window.matchMedia('(max-width: 640px)')` at `app/(main)/components/SupportChatWidget.tsx:96`; `(max-width: 900px)` at `app/(main)/download/page.tsx:213`. JS reduced-motion checks occur in 11 TS/TSX files (e.g. `SiteChrome.tsx:82`, `RelayDemo.tsx:342`); Next Image `sizes` breakpoints were not counted as layout breakpoints.
- Tailwind responsive prefixes across TSX utilities: **sm 244, md 73, lg 62, xl 16, 2xl 0** (defaults sm 640, md 768, lg 1024, xl 1280, 2xl 1536; no config overrides; `tailwind.config.js:4-13`). Examples: `sm:p-5`, `lg:grid-cols-2`, `md:table-cell`, `xl:grid-cols-2` (`app/(app)/dashboard/UsageDashboardSection.tsx:106,190`; `app/(app)/dashboard/apps/page.tsx:91`; `app/(app)/dashboard/page.tsx:720`).

### Max widths

- **CSS:** 272 declarations (250 active / 22 legacy), **90 distinct**, 43 singleton values. Top: `100%` 19, `68ch` 18, `none` 15, `62ch` 12, `760px` 10, `1200px` 9, `720px` 9, `560px` 8, `58ch` 8, `60ch` 7, `640px` 6, `64ch` 6, `680px` 5; examples `app/(main)/_home/sections.module.css:95` (`68ch`), `app/(main)/_site/site.css:302` (`1200px`), `app/(main)/_home/BlueHero.module.css:306` (`100%`). `--ba-max: 1200px` is declared at `app/blue-aurora.css:36`.
- **Tailwind:** 97 occurrences, 31 distinct normalized values; **53 arbitrary bracket occurrences (54.6%)** over 24 distinct classes. Top: 672px 13 (`max-w-2xl`, `app/(app)/dashboard/referrals/page.tsx:396`), 220px 8 (`max-w-[220px]`), 448px 8 (`max-w-md`), 576px 6, 768px 5, 320px 5, 260px 5, 200px 5, 512px 4, 420px 3, 100% 3, 280px 3, 1024px 3 (`max-w-5xl`).
- **Inline:** 5 distinct values, one each: 880px, 720px, 760px, 200px, 220px (e.g. `app/admin/(protected)/media/page.tsx:914`).

## 6. Color tokens, literals, and overrides

### Active color foundations and scoped remaps

- **Relay (warm paper/graphite + violet)** in `app/globals.css`: light `--brand-purple`/`--primary: #6d4bd8` (`:56-57`), hover `#5f3fc6` (`:58`), strong/text `#6339bb` (`:59-60`), on-primary `#ffffff` (`:63`), canvas `#f7f7f4` (`:72`), raised `#ffffff` (`:75`), hairline `#e6e5e0` (`:82`), ink `#26251e` (`:88`), body `#5a5852` (`:90`), muted `#6f6c62` (`:91`), success `#0f7b4f` (`:100`), danger `#cf2d56` (`:101`), warn `#8a6a02` (`:105`), trace `#6d4bd8` (`:112`); dark overrides: primary `#895ef6` (`:127`), hover `#a582ff` (`:128`), strong/text `#bda2ff` (`:129-130`), on-primary `#10091e` (`:133`), canvas `#11110e` (`:141`), raised `#1b1b17` (`:144`), hairline `#2a2924` (`:150`), ink `#eceae3` (`:155`), body `#b4b0a5` (`:157`), muted `#8f8b80` (`:158`), success `#7fd1a8` (`:165`), danger `#f47b97` (`:166`), warn `#f0b64e` (`:170`), trace `#a582ff` (`:176`). Legacy aliases stay at `:115-120` and `:179-183`; portalled dialog overrides at `:194-219`.
- **Blue Aurora** in `app/blue-aurora.css`: dark-default palette 9 hexes (`:16-25`) — bg `#050B1C`, surface `#08112A`, raised `#0B1433`, line `#1B315A`, primary `#006EFF`, accent `#3B8BFF`, white `#FFFFFF`, body `#B9CFF0`, muted `#8FA8D8`; derived roles `:27-33`; layout tokens `:35-42` (`--ba-max: 1200px`, gutter `clamp(20px,3vw,32px)`, radius 6/8px, control-h 48px, header-h 72px, section-y `clamp(64px,9vw,112px)`); type tokens `:44-65`; motion `:68-72`. Light override scoped to `html[data-theme="light"]:has(.rs.rs-blue)` (`:83-103`): bg `#F4F8FF`, surface `#EAF2FF`, raised `#FFFFFF`, line `#C9DAF5`, primary `#006EFF`, accent `#3B8BFF`, white `#071A3A`, body/text `#27446F`, muted `#4F6A99`, link `color-mix(...)` `:98-100`.
- Both sheets are imported globally (`app/layout.tsx:3-4`). Blue routes are selected in `SiteChrome.tsx:66-69` (`home`, `download`, `product`, `dashboard`, `models`, `plans`); `blue-home.css` remaps `.rs.rs-blue` tokens (`--primary: var(--ba-accent)` `:32`, `--canvas: var(--ba-bg)` `:50`) and sets dark scheme at `:17-18,26-27` with a light override at `:99-111`. Scoped token blocks independently redeclare palettes: `.rs` hardcodes Blue hexes in `app/(main)/_site/site.css:31-104` and `[data-theme="dark"] .rs` from `:105` (not via `--ba-*`); `.rc` maps to `--ba-*` with fallbacks in `app/(app)/console.css:31-98` and dark `:100+`; `.admin-root` stays Relay warm/violet in `app/admin/admin.css:26-117` and dark `:119+`; `.page` mixes warm paper surfaces with Blue action fallbacks in `app/(main)/_auth/auth.module.css:14-43` (comment `:7-10`) and dark `:60-89`. Root `themeColor` is `#F4F8FF` / `#050B1C` (`app/layout.tsx:46-51`), matching Blue Aurora bg tokens rather than globals canvas values `#f7f7f4`/`#11110e`.
- **Token/override volume:** 1,424 custom-property declarations, **483 distinct names**, across **84 file+selector blocks**; **317 names are declared more than once**, up to 16× (`--primary`, `--hairline`, `--ink`, `--danger`, `--action`, `--on-action`). Top token blocks: `.admin-root` 81, `.rs` 75, `[data-theme="dark"] .rs` 68, `.page` (concept module) 62, `.admin-root .au-stage` 60, `:root` 58, `.rc` 54, `[data-theme="dark"]` 51, `html .rs.rs-blue` 49, `:root` Blue Aurora 45, `html[data-theme='light'] .rs.rs-blue` 25. 919 token declarations contain literal color values; 1,110 of 2,453 CSS color literals (**45.3%**) sit inside token declarations. Legacy `home.css` contributes 53 token declarations; active files still include explicit “legacy aliases” blocks (`globals.css:115-120`, `console.css:84-97`, `admin.css:93-116`).

### Literal colors and references

- CSS color literals: **2,453 occurrences** (2,346 active / 107 legacy), **495 canonical distinct** (496 raw spellings), 239 singleton occurrences; units hex 1,483, color functions 757, keywords 213. Top canonical values: `#ffffff` 231, `#3b8bff` 208, `transparent` 107, `#006eff` 78, `#b9cff0` 75, `#1b315a` 72, `inherit` 64, `#8fa8d8` 61, `#050b1c` 59, `currentcolor` 42, `#0b1433` 34, `#08112a` 31, `#26251e` 28, `#e6e5e0` 27, `#5a5852` 21, `#eceae3` 21, `#1b1b17` 18, `#7ec2ff` 17, `#eaf2ff` 16, `#7fd1a8` 16. Evidence: `#3b8bff` in `.rc` (`app/(app)/console.css:39`), `#6d4bd8` in `.admin-root` (`app/admin/admin.css:46`), `#6d4bd8` Relay primary (`app/globals.css:56`). Top literal properties: `background` 455, `color` 361, `box-shadow` 114, `border-color` 106, `border` 99.
- Variable usage: 438 distinct tokens referenced in CSS; top refs `--ink` 292, `--hairline` 230, `--muted` 203, `--ba-accent` 198, `--ba-line` 178, `--ba-white` 149, `--mono` 144, `--sans` 136, `--body` 129, `--rayu-heading` 113, `--rayu-body` 104. 14 referenced names have no static scoped CSS declaration or static inline key; some are set at runtime via style objects (`--spec-size` at `app/(main)/brand/_components/TypeTester.tsx:83`, `--rayu-step-progress` at `app/(main)/download/GuidedTerminal.tsx:393`, `--pm-accent*` at `components/pop/PopMessages.tsx:292-294`).
- Tailwind color utilities: **6,486 occurrences / 182 distinct normalized values** — 3,818 palette/keyword units, 2,265 arbitrary CSS-variable colors, 238 arbitrary hex, 163 color functions. Top: `white` 1,204, `var(--muted)` 355, `slate-400` 343, `var(--mute)` 330, `emerald-500` 254, `slate-200` 220, `var(--border)` 208, `slate-500` 190, `var(--hairline)` 182, `rose-500` 180, `slate-300` 173, `emerald-400` 145, `amber-500` 140, `emerald-300` 128, `var(--green)` 128, `var(--body)` 113, `black` 113, `var(--ink-strong)` 109. 2,840 occurrences (43.8%) use bracket syntax across 187 distinct color classes (e.g. `text-slate-400` `app/(main)/components/HeroTerminal.tsx:551`, `text-[var(--muted)]` `app/admin/(protected)/access-control/page.tsx:150`). `app/admin/admin.css:18-23` explicitly notes the legacy dark-only Tailwind palette classes re-pointed inside `.admin-root`.

## 7. Motion

- **CSS:** 463 motion declarations (405 active / 58 legacy; 249 distinct declaration values): `transition` 335, `animation` 86, `transition-delay` 8, `animation-delay` 8, `scroll-behavior` 6, `animation-duration` 5, `transition-duration` 5, `will-change` 1. Top declaration values include `none` 36, `none !important` 17, `0.01ms !important` 10, `color 0.15s` 10, `background-color 0.15s, color 0.15s` 8.
- **Duration atoms:** **686 occurrences / 48 distinct** (609 active / 77 legacy): `150ms` 397 (57.9%), `200ms` 98, `160ms` 24, `180ms` 17, `220ms` 15, `240ms` 12, `300ms` 11, `250ms` 11, `0.01ms` 10, `340ms` 9, `120ms` 9, `700ms` 6. **Easing atoms:** **176 / 15 distinct** (172 active / 4 legacy): `cubic-bezier(0.2, 0.7, 0.2, 1)` 78, `ease` 53, `linear` 14, `ease-in-out` 8, `cubic-bezier(0.16, 1, 0.3, 1)` 6; the same primary curve appears without spaces twice and fully compact once (81 total spellings). Evidence: `--rc-ease` `app/(app)/console.css:81`, transition `150ms` `:249`, `--a-ease` `app/(main)/_auth/auth.module.css:43`; Blue Aurora tokens `--ba-dur-micro: 150ms` etc. `app/blue-aurora.css:68-72`.
- **Keyframes:** **55 blocks / 47 distinct names**, 10 legacy. Most blocks: legacy `home.css` 10, `relay-stage.css` 8, `components/pop/popMessages.module.css` 8, `supportChat.module.css` 4, `docs.module.css` 4; example `@keyframes rt-draw` `app/(app)/console.css:593`.
- **Reduced motion:** 38 `@media` queries in 35 files (34 `reduce` + 4 `no-preference`), 7 `prefers-reduced-transparency`, 3 `forced-colors`; 10 CSS declarations use `0.01ms !important`. JS checks appear in 11 TS/TSX files (e.g. `SiteChrome.tsx:82`, `RelayDemo.tsx:342`, `DocsSearch.tsx:197`).
- **Tailwind / inline:** 356 utilities: `transition-colors` 256, `transition-all` 43, `animate-spin` 38, `transition-opacity` 5, `transition-transform` 4, arbitrary `animate-[...]` 5, `animate-pulse` 2, `transition` 2, `animate-ping` 1; durations 16 (`duration-200` 8, `duration-500` 7, `duration-300` 1); ease utilities 0. Examples `UsageDashboardSection.tsx:140,162`. Inline: 2 declarations `opacity 150ms cubic-bezier(.2,.7,.2,1)` (`components/Charts.tsx:137`). `framer-motion` is in `package.json:23` but has **0 imports** in the 338 scoped TS/TSX files.

## 8. Icons and controls

### Icons

- **Lucide:** 143 `lucide-react` import declarations, 898 imported name slots (163 unique), **956 JSX icon usages** (146 unique). Top used: `AlertTriangle` 55, `Check` 45, `X` 43, `ArrowRight` 42, `RefreshCw` 41, `Copy` 28, `Plus` 28, `Search` 28, `ExternalLink` 23, `ShieldCheck` 23, `Trash2` 23, `ShieldAlert` 20, `CheckCircle2` 20. Explicit `size` prop top: `14` 125, `16` 93, `13` 89, `12` 71, `15` 61, `18` 51, `11` 34, `24` 28, `20` 25; **330 of 956 usages omit `size`** (examples: `app/(app)/dashboard/ReferralInvitePrompt.tsx:63` size 14; `app/admin/(protected)/access-control/page.tsx:987` no size). `@heroicons/react` (`package.json:17`) has **0 imports** in scope.
- **Inline SVG:** 43 JSX `<svg>` elements in 23 files; `viewBox` top `0 0 24 24` 18, dynamic template 4, `0 0 12 12` 1, `0 0 14 14` 1; 25 of 43 omit explicit width/height (examples `app/(app)/dashboard/credits/page.tsx:570` 18×18; `app/(main)/_home/Glyph.tsx:11` uses `size`). **Brand assets:** 31 SVG (Fox + 30 provider marks) + 1 PNG + 6 font files in `public/brand`; `Fox.svg` is the layout icon (`app/layout.tsx:39`) and appears across chrome (`SiteChrome.tsx:153`), provider logos are dynamically mapped via `lib/brandLogo.ts:13` (`/brand/${file}.svg`), `aba-bank.png` is used in `PlanCheckoutModal.tsx:760`.

### Controls

- **TSX native controls:** 1,073 elements: `button` 686 (static className 433 / dynamic 244 / none 9), `input` 287 (257 / 20 / 10), `select` 73 (68 / 3 / 2), `textarea` 27 (25 / 2 / 0). Static class strings on controls contain 4,589 token occurrences (304 distinct, including custom classes); top are `text-xs` 369, `w-full` 267, `font-mono` 265, `admin-input` 222, `items-center` 190, `inline-flex` 179, `transition-colors` 124, `py-1.5` 115, `text-sm` 108, `rounded-lg` 95, `px-3` 94, `btn-ghost` 92 (`components/app/ui.tsx`, `app/(app)/dashboard/UsageDashboardSection.tsx:178`, `app/(app)/dashboard/ReferralClaimPrompt.tsx:149`).
- **CSS control selectors:** 772 selectors / 3,373 declarations in 37 files (2,973 class-only + 400 element-selector declarations); key-property subset 2,180. Values: `min-height` 44px ×34, 48px ×13, 38px ×8, 40px ×7; `height` 44px ×15, 48px ×5; `border-radius` 5px 32, 10px 28, 999px 27, 8px 14, 9px 14, 7px 12; `padding` 0 12px ×14, 0 10px ×13, 0 14px ×11, 0 16px ×9; `font-size` 14px ×18, 13px ×12, 12px ×7; `font-weight` 500 ×39, 600 ×21, 400 ×2; `border` 1px solid var(--hairline) ×30, 0 ×27, 1px solid transparent ×20; `background` transparent ×43, var(--card) ×19; `color` var(--ink) ×46, var(--ba-white) ×25, var(--muted) ×25. Evidence: `.rc input` min-height 44px `app/(app)/console.css:403`; `.rs .hbtn` height 44px `app/(main)/_site/site.css:375`; `.hero .cta` radius 5px `app/(main)/_home/BlueHero.module.css:157`; `.aurora .copyBtn` padding 0 12px `app/(main)/_home/sections.module.css:655`.
- **Focus:** 264 `:focus-visible` declarations / 122 selectors / 35 files; `outline` 86 (2px solid var(--hc-focus) ×18, var(--focus) ×9, #7ec2ff ×7, var(--action) ×6, var(--ba-accent, #3b8bff) ×5), `outline-offset` 86 (2px ×69, 1px ×8, -2px ×5), `box-shadow: none` 1. Examples `app/(main)/components/BlueHomeChrome.module.css:356`, `app/(app)/console.css:391`.

## 9. Key discrepancies observed

1. **Two full color systems are globally loaded and partly duplicated.** `app/layout.tsx:3-4` imports `globals.css` (warm paper/graphite, violet `--primary #6d4bd8`) and `blue-aurora.css` (Blue Aurora, `--ba-primary #006EFF`, `--ba-accent #3B8BFF`, dark-default palette). `.rs` (site.css), `.rc` (console.css), `.page` (auth) and `.rs.rs-blue` (blue-home.css) redeclare/map token sets differently; admin remains warm paper/violet (`admin.css:26-117`). Root viewport `themeColor` uses Blue Aurora values (`app/layout.tsx:48-49`), not the global relay canvas defaults (`globals.css:72,141`).
2. **Token sprawl/redeclaration:** 1,424 custom-property declarations for 483 names across 84 file+selector blocks; 317 names declared >1 time (max 16×); 919 token definitions contain literal colors; 1,110 of 2,453 CSS color literals are inside token declarations. Scoped `.rs` hardcodes Blue hexes instead of referencing `--ba-*` (`site.css:31-104` vs `blue-aurora.css:16-25`).
3. **Font stack drift:** only 3 faces are shipped (`brand.css:5-49`), yet active CSS names unloaded `JetBrains Mono` in 12 declarations/7 files and 46 inline styles use `DM Mono, monospace` (`components/admin/DeleteUserDialog.tsx:70`); legacy `home.css:50` names Fira Code. Tailwind supplies `font-mono` 1,417 times; inline typography has 27 distinct normalized values including 46 DM Mono declarations.
4. **Breakpoints are much broader than Tailwind’s screens:** 40 distinct CSS widths vs 5 Tailwind defaults, 22 singletons; near-duplicate pairs (`639/640`, `767/768`, `959/960/961`, `1023/1024`, `1100/1101`, `1240/1241`); same widths/rules written with/without spaces; 2 JS `matchMedia` width queries match CSS widths at 640/900 (`SupportChatWidget.tsx:96`, `download/page.tsx:213`).
5. **Value-scale outliers:** CSS spacing has 159 normalized values; 36.5% of px spacing tokens are not multiples of 4 (`10px` 386, `6px` 290, `14px` 257); CSS font-size has 146 raw values (94 singletons); CSS radius has 27 values while Tailwind radius adds 13 normalized values with 168 arbitrary occurrences; max-width has 90 CSS values (43 singletons) and Tailwind 53 arbitrary occurrences (54.6%).
6. **Khmer overrides use four selector mechanisms:** `data-lang="km"` (121 declarations), `:lang(km)` (90), Khmer-named classes (58), `[lang="km"]` (16); brand-level reset is `:where([lang="km"])` (`brand.css:76-80`), while several modules key off `html[data-lang="km"]` (e.g. `BlueHero.module.css:528-532`).
7. **Legacy inventory:** `app/(main)/_home/home.css` is an unreferenced 1,716-line stylesheet with 2,130 declarations (including 53 custom properties) still in the tree; `AuroraX.module.css` is active only via `composes` (3 references). Dependency declarations `@heroicons/react` and `framer-motion` have zero imports in the scoped 338 files, while Lucide has 143 import files and 956 usages.
8. **Control recipes are spread across element selectors, class selectors, Tailwind, and inline styles:** 1,073 native control tags, 772 CSS control selectors (3,373 declarations), 4,589 static control class-token occurrences, 46 inline `DM Mono` styles; `:focus-visible` rules total 264 declarations with five different focus-color token names (`--hc-focus`, `--focus`, `--action`, `--ba-accent`, `#7ec2ff`).

## Evidence index

`docs/audits/evidence/design-values.csv` — 4,772 compact rows aggregated from 36,453 source records (`occurrences`, `file_count`, `example_file`, `example_line`, `example_context`), covering CSS declarations/atoms, token definitions, Tailwind utility occurrences, inline style values, and breakpoint features. Re-running the scratch extraction reproduces the counts in this file; `git diff --check` is clean and no source files were modified.
