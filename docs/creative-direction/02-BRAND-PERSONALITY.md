# 02 — Brand Personality

Status: **Draft** (interprets owner-confirmed brand facts and established project brand rules). Date: 2026-12-31.
Authority: see [README](../README.md).

## Identity

- **Confirmed:** Name: **RayuCode** — one word, capital R, capital C. Never "Rayu Code", "RayuCode AI", "Rayu Code AI" or all caps.
- **Confirmed:** Visual direction: refined **Blue Aurora** — dark theme default, light theme supported, darker accessible blue for white-label primary actions.
- **Established project rule (not a new owner decision):** type uses the existing English display/body brand faces and Khmer brand faces registered in `public/brand/brand.css`; Khmer is first-class; do not add fonts.
- **Context from product docs:** a coding agent for the terminal, editor and web (CLI, VS Code extension, Studio); Rayu accounts, plans and dashboard support it.

## Personality

| Trait | Sounds like | Does not sound like |
| --- | --- | --- |
| **Precise** | Concrete verbs, real commands, exact limits. | Vague superlatives, vague "seamless". |
| **Calm** | Short sentences, generous spacing, quiet surfaces. | Hype, exclamation marks, urgency timers. |
| **Capable** | Shows the product working; lets proof carry the claim. | Unverifiable benchmarks, inflated numbers. |
| **Warm** | Plain language, helpful next step, respectful errors. | Cold jargon walls, robotic error dumps. |
| **Quietly confident** | States what RayuCode does and for whom. | Apologising for existing, or bragging. |
| **Human, technical** | Engineer-to-engineer tone. | Meme-speak, emoji decoration, fake hacker slang. |

## Voice rules

- MUST write **RayuCode** exactly. Sentence case for headings in both languages; never uppercase Khmer or apply letter-spacing to it.
- MUST lead with the user's job: what they get, where they run it, how to start.
- MUST keep buttons to a concrete verb ("Start free", "Open dashboard", "Copy command"); no "Learn more" as the only label on a primary button inside a card.
- SHOULD use numbers only when they are true and sourced (price, limits, release facts). Marketing copy MUST NOT contain invented counts ("10× faster", "10,000 developers").
- SHOULD write errors as what happened, why, and the next action; never blame the user.
- MUST NOT use urgency ("Hurry"), exclusivity bait ("Invite-only secrets"), or fake scarcity.
- MAY be playful in microcopy, but not at the cost of clarity or in payment/security contexts.

## Visual personality translation

- **Refined Blue Aurora**: deep navy-black surfaces, cool readable ink, measured blue light and a darker accessible action blue with white labels. Exact colour values remain Draft.
- **Calm density**: the marketing site SHOULD breathe; docs and dashboard MAY be denser because users are working. Density follows task, not fashion.
- **Typography-forward**: display headings carry hierarchy through scale and weight, not colour fills or underlines. Body text stays comfortable for long reading.
- **One accent, semantic status**: blue = action/link/focus; green/amber/red = state only, always paired with text or icon.
- **Product truth in imagery**: real UI, real terminal output, real docs. No abstract robot heads, neural-network stock art or fake code that would not run.

## Khmer identity

- Khmer is not a fallback: headings wrap and scale for Khmer first, line-height is visibly taller, body copy stays ≥14px, and no label relies on uppercase or tracking.
- Khmer copy MUST be written or reviewed by a Khmer reader; machine translation rendered in the brand face is not acceptance.

## Anti-personality

If a page could belong to any AI coding tool with the logo swapped, it has lost RayuCode's personality. The tests in [04-ANTI-AI-SLOP.md](04-ANTI-AI-SLOP.md) are the operational check.
