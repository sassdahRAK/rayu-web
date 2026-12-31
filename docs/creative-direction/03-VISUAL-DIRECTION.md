# 03 — Visual Direction

**Status:** DRAFT — creative direction not chosen; A, B and C are under evaluation.
**Date:** 2026-12-31 · **Phase:** 2.6–2.7 creative-direction set
**Authority:** [../README.md](../README.md) · **Set:** [01](01-DESIGN-PHILOSOPHY.md) · [02](02-BRAND-PERSONALITY.md) · [04](04-ANTI-AI-SLOP.md) · [05](05-CREATIVE-FREEDOM.md) · [06](06-DESIGN-QUALITY-STANDARDS.md) · [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md)
**Sources:** [07-DESIGN-REFERENCES.md](07-DESIGN-REFERENCES.md) · **Behaviour:** [../product/USER-JOURNEYS.md](../product/USER-JOURNEYS.md) and [../product/FUNCTIONAL-REQUIREMENTS.md](../product/FUNCTIONAL-REQUIREMENTS.md) — journeys win over visuals
**Local preview:** http://127.0.0.1:3219/directions (when the preview server is running)

**Reference only, not binding:** [../design-system/PROPOSAL.md](../design-system/PROPOSAL.md), [../audits/08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md), [../audits/07-ACCESSIBILITY-AUDIT.md](../audits/07-ACCESSIBILITY-AUDIT.md). Their token values are draft inputs. Nothing here approves a token, layout or final visual and no site code is changed by this document.

## 1. Decisions, guardrails and freedom

### Confirmed owner decisions (2026-12-31)

1. The brand is **RayuCode**, one word, capital R and C.
2. **Blue Aurora is retained**, refined rather than replaced: **dark is the default**, light is a supported theme; **white-label action buttons use a darker, accessible blue**. The candidate hex `#005BD4` is a draft example, not approved.
3. **Preserve current features and user journeys — not the existing composition.** A direction may replace sections, layouts, imagery and CSS wholesale.

**Current owner instruction:** future agents are free to substantially improve AI-generated design and must not treat the current UI or visuals as the target.

**Established project rule (not a new owner decision):** English and Khmer brand typography is protected. Faces already registered in [public/brand/brand.css](../../public/brand/brand.css) are the starting point — Latin headings **Rayu Custom Color**, Khmer headings **Rayu Khmer**, body/UI **Kantumruy Pro** (Latin + Khmer); Khmer is first-class; do not add fonts. Exact scales, weights and leading remain draft.

**Not yet chosen:** no direction, token value or layout is selected. A, B and C are evaluated side by side.

### What every direction must preserve

- **Features and journeys.** [../product/USER-JOURNEYS.md](../product/USER-JOURNEYS.md) is the behaviour contract. Public pages keep the current routes, navigation, account/auth entry, downloads (CLI, VS Code, Desktop, Studio), models/plans/FAQ value and footer links. Docs keep installation, quickstart, CLI reference, search (including Khmer), sidebar, table of contents, copy page, copyable commands, previous/next and Khmer titles. Dashboard keeps Overview (plan, credit meter/history, pacing), API keys, Usage, Credits, Plan/Billing, Referrals, Apps, Team, Settings, account and theme/language access.
- **The core evaluation journey:** *evaluate the CLI → read the installation docs → inspect an example usage scenario*, then find the corresponding dashboard surface. Details differ visually by direction; the task must be possible in every direction without hunting.
- **Accessibility baseline:** WCAG 2.2 AA is a gate per [../README.md](../README.md) and [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md) (see [07-DESIGN-REFERENCES.md](07-DESIGN-REFERENCES.md)). Every direction must support dark and light, 320 px reflow, 200% text, visible focus not hidden by sticky chrome, WCAG 24×24 CSS px minimum targets with 44 px touch targets where [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md) requires, reduced motion, semantic landmarks/headings, non-colour status and input labels/errors. WCAG conformance needs manual checks; a mock-up is not a conformance claim.
- **Bilingual quality:** no uppercase or letter-spacing on Khmer; taller Khmer leading; no synthesized bold on the display faces; Khmer never below the agreed readable floor; English and Khmer share one system rather than one being an afterthought.
- **Blue means action:** action, links and focus use the single blue accent; status uses icon + text; no colour-only signals.
- **Truth over decoration:** claims, numbers, commands, screenshots and diagrams must match shipped product behaviour. No invented benchmarks, logos, testimonials or fake terminal output.
- **No new dependencies or fonts** in this phase. Brand fonts are self-hosted; motion is optional and respectably disabled.

### Reference layers

**W3C WCAG 2.2** supplies requirements; published design systems and brands supply **practice**, not mandates; the numbered list above is **owner decision**. Everything numeric or compositional below is **draft**. [07-DESIGN-REFERENCES.md](07-DESIGN-REFERENCES.md) records the verified sources and this split.

## 2. The three directions at a glance

| | A — Precision Minimal | B — Product Editorial | C — RayuCode Native |
|---|---|---|---|
| **Thesis** | A precise, minimal terminal/workbench: the product is the interface. | An editorial product story: typography and narrative explain why the work feels better. | A native RayuCode identity: fox-inspired branching paths derived from how sessions, tools and subagents actually branch, with English and Khmer co-designed. |
| **Feels like** | Calibrated instrument, calm command deck, engineering honesty. | Well-made technical magazine, authored long-form product site, confident restraint. | A recognisable product world — path geometry carries real meaning and brand memory. |
| **Strongest on** | CLI evaluation, docs lookup, repeat dashboard work. | Homepage comprehension, trust building, conceptual docs. | Differentiation, explaining agent workflows, bilingual brand presence. |
| **Main trade-off** | Can feel cold or generic if copy and craft are merely “minimal”. | Slower scanning, more copy to maintain, risk of marketing fluff. | Highest execution risk: motif can become decoration, add accessibility cost and require original assets. |
| **Execution risk** | Low–medium | Medium | High |
| **Do not copy** | Existing Blue Aurora composition or any generic dark-SaaS hero. | Existing marketing sections or stock editorial clichés. | Current fox mascot/visual assets, neon “AI” gradients or decorative-only paths. |

A hybrid is allowed only with **one governing thesis**; mixing motifs from all three without a winner will be rejected in review. Record the chosen direction against [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md).

## 3. Comparable review scenario (all nine briefs)

Every brief is judged with the **same task, independent of layout**:

1. **Evaluate the CLI** from the homepage: explain what RayuCode is, confirm supported surfaces (CLI, VS Code, Desktop, Studio), find the install path/command and prerequisites, and reach the installation docs.
2. **Read the installation docs**: find the OS/provider-relevant steps, copy the exact command, identify prerequisites, and state the next step.
3. **Inspect an example usage scenario**: find a concrete end-to-end example, explain what input produces what result, check commands/limits, then locate the related usage, credit, API-key or example surface in the dashboard.

Record: task success, time/effort, wrong turns, reading order and heading outline, keyboard/screen-reader outcome, 320 px/200% behaviour, dark/light and English/Khmer quality. Layout preference alone is not a finding. Preview all three at http://127.0.0.1:3219/directions and use [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md) for the full checklist.

---

## 4. Direction A — Precision Minimal (terminal/workbench)

**Thesis:** reduce every surface to the shortest honest path between intent and action. Typography, rules and spacing do the work; the terminal is a first-class visual object, not a prop. Monospace is reserved for commands, keys and numbers — it never substitutes for the brand faces or Khmer text.

### A1 — Homepage

- **Intent:** a visitor should understand the offer and be able to start installing in one scan, without a decorative hero.
- **Must show:** RayuCode one-word wordmark; one concise value statement; copyable install command (or clear CLI/VS Code/Desktop/Studio selector); what the agent does (models, subagents, MCP, credits); proof from real product facts; links to installation docs, download, plans and account entry.
- **Composition and detail:** command-first composition; a real terminal/workbench panel or precise typographic hero rather than an abstract illustration; hairline separators, tabular numerals and restrained blue accents; FAQ/plans/model details progressively disclosed. Copy state must announce success; no essential meaning may depend on auto-typing motion.
- **Trade-offs:** fastest route for developers, but weaker emotional pull for non-CLI buyers; “minimal” can read as generic unless the copy, command panel and details are exceptional; dense chrome must not shrink targets or Khmer text.
- **Review task (shared scenario, home focus):** evaluate the CLI — find the install command, confirm platforms/prerequisites and reach install docs without detour; test copy, keyboard, 320 px, 200% text, Khmer and both themes. Note any point where minimalism hides a needed explanation.

### A2 — Documentation

- **Intent:** make installation and reference feel like using a well-made workbench: immediate, accurate, scannable.
- **Must show:** persistent sidebar and in-page TOC, search, OS/provider switches where relevant, copyable command blocks, copy-page and Khmer translation switching, installation prerequisites, step numbers, previous/next, and Khmer navigation/titles with correct leading.
- **Composition and detail:** manual-like typographic hierarchy, generous line-height for bilingual prose, tables that remain tables, code blocks that wrap or scroll without clipping, inline links/keys legible at 200%. Copy controls use real buttons with accessible names and status messages. Editorial asides stay secondary.
- **Trade-offs:** excellent lookup and low cognitive overhead; may feel utilitarian, and long conceptual explanations need side notes or diagrams rather than endless flat prose. Densifying must not drop targets below 24×24 or sacrifice Khmer readability.
- **Review task (shared scenario, docs focus):** read the install docs — locate the right OS path, prerequisites, exact command and next step; verify copy + announcement, heading outline, TOC jump, search, keyboard focus and 320 px/200% behaviour; confirm Khmer titles and steps do not collide vertically.

### A3 — Dashboard

- **Intent:** an operational console where a returning user reads state and takes the next action without ceremony.
- **Must show:** Overview with current status/cost/usage and one clear next action; navigation to API keys, Usage, Credits and Plan/Billing; key creation and revocation with plain labels and state; data tables/charts with text equivalents; consistent loading, empty, error and success states.
- **Composition and detail:** compact grid with strong alignment, tabular numerals, bounded panels, calm surfaces and one blue action per decision point. Rows are real semantic structures; focus order follows reading order; sticky bars never obscure focused controls. Charts include numbers or an accessible table.
- **Trade-offs:** high efficiency for repeat use and easy parity across themes; risks visual fatigue and cold onboarding, so help/context must stay one step away and empty states must teach. Dense rows must still meet target-size and text-zoom requirements.
- **Review task (shared scenario, dashboard focus):** inspect an example usage scenario — from Overview trace usage/credits to the relevant detail, locate API keys/example configuration and verify empty/loading/error clarity; return to docs without losing context. Check keyboard order, focus visibility, target sizes, chart text alternative and Khmer labels.

---

## 5. Direction B — Product Editorial

**Thesis:** use editorial craft — typographic hierarchy, pacing, real product artefacts and authored narrative — to make the product’s value legible. Editorial means disciplined reading order, not magazine pastiche or invented luxury.

### B1 — Homepage

- **Intent:** a first-time visitor, technical or not, should understand the problem RayuCode solves and why the product is credible before being asked to act.
- **Must show:** a clear narrative arc (workflow problem → product capability → real example → evidence/trust → pricing/next step); hero typography using Rayu Custom Color / Rayu Khmer with body face Kantumruy Pro; an annotated real usage scenario; install/download entry visible early; verified testimonials or product facts only.
- **Composition and detail:** asymmetric editorial rhythm: large display headings, lead paragraphs, captioned product artifacts (real CLI/dashboard captures or faithful diagrams), pull-out principles, deliberate section pacing; dark default feels like a night edition and light like a day edition, not an inversion. Keep a persistent path to install, docs and account.
- **Trade-offs:** strongest comprehension and brand warmth; slower scanning for a user who only wants the command, higher copy/maintenance burden, longer pages risk hiding the CTA and hurting performance. Every claim needs evidence; no stock-photo gloss or fake metrics.
- **Review task (shared scenario, home focus):** evaluate the CLI — find the install entry and docs link within the opening narrative, summarise what RayuCode does and verify the story leads to a real command; then continue the shared scenario. Check 200% text, Khmer line-height, focus order and that editorial imagery never replaces essential text.

### B2 — Documentation

- **Intent:** documentation reads as a confident, well-edited manual: approachable for newcomers, still fast for reference.
- **Must show:** chapter openers with meaningful titles and concise “what you will do” summaries; readable measure; numbered installation steps; captioned diagrams for workflows (subagents, permissions, MCP); callouts for prerequisites and pitfalls; unchanged search, sidebar, TOC, copyable commands and next/previous.
- **Composition and detail:** expressive typography for chapter/section headings, body faces for prose, generous spacing, pull quotes only where they clarify. Progressive disclosure keeps reference commands near the top; Khmer articles use taller leading and shorter measure; every diagram has a text description.
- **Trade-offs:** more readable and memorable than a flat manual, but narrative intros can delay lookup and chapter templates take more maintenance. Editorial layout must not push commands off-screen at 320 px or hide TOC/search on mobile.
- **Review task (shared scenario, docs focus):** read the install docs — find installation steps and prerequisites despite editorial framing, copy the command and continue; verify TOC/search, heading outline, diagram alternatives, Khmer typography at 200% and both themes.

### B3 — Dashboard

- **Intent:** make data feel understandable and cared-for without turning daily operations into a magazine.
- **Must show:** clear editorial page titles (personality in words, not decoration), a “what changed / what to do next” summary in plain language, charts paired with interpreted captions, readable account/usage narrative, and full access to API keys, Usage and Billing.
- **Composition and detail:** generous card spacing and typographic contrast on Overview; editorial framing only at the top; tables and key management remain compact and scannable; consistent vocabulary with docs/home; icons cannot be the only label; numbers use tabular figures and textual summaries.
- **Trade-offs:** warmer and more comprehensible for new or occasional users; risks wasting vertical space for daily operators and slowing scan speed. Captions must not replace raw values or filter controls; loading/empty/error states still need concrete actions.
- **Review task (shared scenario, dashboard focus):** use the dashboard to inspect the example scenario — follow a plain-language usage/cost summary to the exact underlying values and API-key/example surface; confirm narrative aids rather than hides controls. Verify keyboard flow, focus, text zoom, Khmer labels and both themes.

---

## 6. Direction C — RayuCode Native

**Thesis:** build an original identity from RayuCode’s actual mental model: one request starts a session, branches through reasoning, tools, subagents, providers and checkpoints, then converges on a result. Branching paths are a **structural grammar** grounded in real workflows; fox inspiration appears through original silhouette, path junctions and a warm intelligence — never by reusing the current mascot or copying existing visuals. English and Khmer are designed together from navigation to diagrams.

### C1 — Homepage

- **Intent:** show what working with RayuCode actually feels like through a real branching workflow, while keeping install and evaluation immediate.
- **Must show:** one grounded hero scenario (for example prompt → plan → parallel branches/tool approval → checkpoint → result) visualised as a branching path diagram or interactive walkthrough tied to real CLI behaviour; install command and CLI/VS Code/Desktop/Studio paths; bilingual English/Khmer brand typography; Blue Aurora dark default/light; navigation to docs, models, plans and account.
- **Composition and detail:** original path geometry — junctions, forks, returning lanes — drawn from the actual scenario, with labels at meaningful points and a static/plain-text equivalent. Fox-inspired character through original marks and a few authored moments, not repeated clichés. Motion is optional, reduced-motion safe and never the only carrier of meaning.
- **Trade-offs:** highest distinctiveness and strongest bilingual brand identity; also the highest risk — an unclear motif adds noise, slows install access, implies capabilities the product lacks, or becomes expensive illustration debt. Requires genuinely original assets and content modelling. If a branch does not map to real product state, delete it.
- **Review task (shared scenario, home focus):** evaluate the CLI — verify the hero scenario accurately depicts the documented workflow and does not obscure the install command/docs path; test diagram text alternative, reduced motion, 320 px, Khmer and both themes. If the diagram confuses the CLI evaluation, record it as a failure of the direction.

### C2 — Documentation

- **Intent:** let readers choose a path through real configuration/workflow branches without losing the safe linear route.
- **Must show:** path-aware entry (OS, provider, workflow, subagent/checkpoint scenario) that resolves to exact steps; technical diagrams built from the same branching grammar and derived from real docs; Khmer titles/navigation treated as equal; search, sidebar, TOC, copyable commands and previous/next intact.
- **Composition and detail:** use branch selectors or “choose your path” blocks where real choices exist, then collapse to numbered linear steps; diagrams carry captions, text alternatives and adjacent commands; path connectors never become decorative filigree behind prose. Fox-inspired accents stay secondary to reading.
- **Trade-offs:** makes multi-path setup easier to understand and visually coherent with home; branching navigation can disorient, duplicate content and drift from product changes. Every diagram needs maintenance, text equivalent and print/zoom resilience.
- **Review task (shared scenario, docs focus):** read the install docs — choose the branch matching the user’s OS/provider, reach exact steps, copy the command and next step; navigate back via search/TOC/previous-next without confusion. Check diagram alternatives, focus order, Khmer, 320 px and both themes.

### C3 — Dashboard

- **Intent:** make the product’s branching model visible where real session/usage data supports it, while keeping operational tasks fast.
- **Must show:** Overview with status/cost/next action; where real data exists, a restrained branch/tree or checkpoint view for sessions, subagents, providers or usage breakdown; otherwise path-progress indicators and a purposeful bilingual empty/onboarding state. API keys, Usage and Billing remain complete and unchanged in task.
- **Composition and detail:** paths encode real hierarchy/data, never decoration; tables remain primary or equivalent; labels in English and Khmer follow typography rules; fox-inspired brand presence lives in small authored moments (empty state, onboarding, wordmark) not repeated ornament. Charts/diagrams expose text summaries and keyboard-accessible data.
- **Trade-offs:** can explain complex usage and differentiate the dashboard; risks implying data that does not exist, adding visual noise for daily operators and creating chart accessibility/maintenance debt. Keep it out of high-frequency tables unless it improves a measured task.
- **Review task (shared scenario, dashboard focus):** inspect the example usage scenario — trace one summary value through any branch/diagram path to its exact detail, confirming text/table equivalence and that key/usage tasks remain direct. Check loading/empty/error, keyboard, focus, 200% text, Khmer and both themes.

---

## 7. Cross-direction decision aid

| Question | A | B | C |
|---|---|---|---|
| Fastest CLI evaluation and docs lookup | **Best** | Good | Good if diagrams stay out of steps |
| Broadest comprehension and trust on home | Good | **Best** | Good if scenario is real |
| Daily dashboard efficiency | **Best** | Good | Good only with data-backed restraint |
| Brand memorability | Moderate | Moderate–high | **Highest** |
| English + Khmer co-design | Needs explicit care | **Strong** | **Strong by intent** |
| Accessibility execution risk | Low–medium | Medium | **Highest** |
| Original asset/design effort | Low | Medium–high | **Highest** |

**Selection inputs:** the comparable review results, [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md), owner preference, and the trade-offs above. Do not pick a winner from a single hero screenshot. Directions remain **unchosen** until recorded by the owner.

## 8. Freedom to improve later

Once a direction is chosen, future agents may substantially replace composition, components, imagery, CSS and copy structure if the result better serves the agreed direction and journeys. They must not treat this document, the direction preview, current site screenshots or AI-generated drafts as pixel specs. They must preserve owner decisions, feature/journey coverage, bilingual quality, measured accessibility and product truth, and record material deviations in review notes.
