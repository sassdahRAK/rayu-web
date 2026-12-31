# 04 — Anti-AI-Slop

Status: **Draft**. Date: 2026-12-31. Companion to [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md) and [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md).

## What counts as slop

Slop is not "AI-made". It is any pattern used by default, without a job, that makes RayuCode interchangeable with every other AI product. The patterns below are **flags, not blanket bans**: each may stay when it serves a specific, stated purpose and passes the tests in this document.

## Flagged patterns

| Pattern | Why it reads generic | Prefer instead |
| --- | --- | --- |
| Blue-purple radial glow behind the hero | Default AI-startup backdrop; carries no meaning. | Deep surface with type hierarchy; a glow only if it marks a real focal element and stays subtle. |
| Gradient or animated-gradient text | Reduces legibility, breaks brand type, reads decorative. | Solid brand ink; emphasis via scale, weight or comma. |
| Glassmorphism everywhere | Blur cards on blur backgrounds flatten hierarchy and hurt contrast. | Solid raised surfaces with a clear border and contrast step. |
| Centered hero + three equal feature cards + CTA band | The unmodified template of AI landing pages. | Layout chosen from content order; asymmetry or editorial steps where they help scanning. |
| Eyebrow label above every section | Repetition becomes noise; often uppercase tracking. | Use an eyebrow only where it disambiguates; never in Khmer with tracking. |
| Generic icon-in-rounded-square grids | Filler icons substitute for explanation. | Real product UI, concrete examples or short task statements; icons only when they aid recognition. |
| Fake terminal / fake code / fake metrics | Erodes technical trust. | Real command output, real screenshots, sourced pricing/limits. |
| "10× faster" style claims, "built for the future" copy | Unverifiable and interchangeable. | Name the job, the platform, the next step. |
| Emoji as icons or headings | Inconsistent across platforms and tone-deaf in Khmer. | The project icon set, or no icon. |
| Purple/cyan neon "AI" palette | Conflicts with refined Blue Aurora. | Confirmed palette direction; blue as action, not decoration. |
| Decorative pills and badges on every item | Dilutes meaning of status labels. | Badges only for genuine state (new, beta, included). |
| Motion that plays on load, loops or ignores `prefers-reduced-motion` | Distracts and can cause harm. | Motion as feedback and navigation cue; honor reduced motion. |
| Carousel or tab-heavy feature walls | Hides content, breaks deep links and keyboard flow. | Visible content in reading order. |
| Stacked full-width cards with identical spacing rhythm | Monotone page; scannability without hierarchy. | Rhythm variation driven by content weight. |
| Generic testimonial/logo walls without substance | Social proof without evidence. | Named, verifiable proof or omit the section. |

## Anti-generic review tests

Apply on desktop and mobile, dark and light, English and Khmer:

1. **Swap test.** Replace the logo and product name with a competing AI coding tool. If the page still looks equally at home, it fails. Rewrite or recompose until the page depends on RayuCode's actual product, copy and audience.
2. **Five-second test.** A first-time developer can say what the product is, where it runs and what to do next within five seconds. If not, hierarchy or copy fails.
3. **Squint test.** Blur the screen. Is there a clear entry point, a secondary action and readable grouping? If everything has equal weight, layout fails.
4. **Grayscale test.** Remove colour mentally. Do hierarchy, affordance and state still read? If blue glow is doing the structural work, it fails.
5. **Removal test.** Delete any decorative element or section. If nothing is lost, it SHOULD be removed.
6. **Content-first test.** Hide all chrome. Is the page still useful and specific? Empty template language fails.
7. **State test.** Open empty, loading, error, disabled and zoomed (200%) views. Slop often ships only the happy state at 100%.
8. **Khmer test.** Render the page in Khmer at 320px and 390px. Check line-height, vowel stacking, no clipped glyphs, no uppercase or tracking, no sub-14px body text. Latin-only spacing assumptions fail.
9. **Keyboard test.** Tab through without a mouse. Focus must be visible, order logical, no traps; the skip link works.
10. **Evidence test.** Every numeric claim, price or quote is true and dated; every screenshot is of real RayuCode UI.

A failure on tests 1, 2, 8 or 9 MUST be fixed before review approval. Other failures SHOULD be recorded with a rationale if the pattern is intentionally kept.

## Allowed with justification

A flagged pattern MAY ship when the author can state, in one sentence, the user job it serves and why the simpler alternative is worse (for example, a subtle glow that marks the active plan, or a pill used for a real plan state). Record the justification in the review notes; without it, remove the pattern.
