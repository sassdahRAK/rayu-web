# 01 — Design Philosophy

Status: **Draft** (principles interpreting owner decisions and established project brand rules). Date: 2026-12-31.
Authority: see [README](../README.md). Behaviour is defined in `docs/product/*`; when in conflict, journeys win.

## Core stance

RayuCode is a working coding agent, not a landing-page theme. The website's job is to make a capable product feel trustworthy, legible and fast to understand — in English and Khmer — and to get people to a working session with the least ceremony.

Confirmed constraints this philosophy serves: the name is **RayuCode**; the palette direction is a **refined Blue Aurora** with dark default, light support and an accessible darker blue for white-label actions; **features and journeys are preserved, current composition is not**. Existing project rules keep the English and Khmer brand faces and treat Khmer as first-class (not a new owner decision).

## Principles

1. **Clarity before decoration.** Every section answers a user question (what is this, can I trust it, what does it cost, how do I start). A visual device that does not help answer one SHOULD be removed.
2. **Evidence over vibes.** Contrast ratios, tap targets, line lengths, Khmer rendering and real states (empty, loading, error, disabled) MUST be measured, not assumed. "Looks clean" is not a finding.
3. **One accent, with a job.** Blue marks action, links and focus. It SHOULD NOT become wallpaper. Status colour is semantic, never decorative.
4. **Blue Aurora is a discipline, not a skin.** The refined Blue Aurora means deep, calm surfaces, controlled light and a darker accessible action blue — not glows, neon edges or gradient text. Exact tokens are Draft until the owner selects a direction.
5. **Khmer is a first-class script, not a translation layer.** Khmer headings, leading, size floors (no uppercase, no tracking, taller line-height, body ≥ 14px) MUST be designed with the layout, never patched in after.
6. **Preserve journeys, free the composition.** Routes, capabilities, roles and task flows are protected. Layout, hierarchy, components, navigation presentation, illustration and motion are open to substantial improvement — see [05-CREATIVE-FREEDOM.md](05-CREATIVE-FREEDOM.md).
7. **Accessible by construction.** WCAG 2.2 AA is a gate, not a score. Keyboard order, focus visibility, contrast, reduced motion, zoom and error identification are required before review.
8. **Craft shows in the ordinary.** Buttons at rest and pressed, form errors, empty dashboards, long docs tables and Khmer line breaks matter more than a hero flourish.
9. **AI output is a first draft.** Generated layouts are a starting point; agents MUST critique them against the anti-slop tests and SHOULD replace weak composition rather than inherit it. The current site is evidence, not the target.
10. **Respect the user's machine and attention.** No autoplay media, no intrusive overlays, no fake urgency, no invented metrics. Performance and restraint are part of the design.

## Decision test

Before shipping, ask in order:

1. Does it still satisfy the documented user journey and page requirements?
2. Does it pass the functional and accessibility gates?
3. Does it look and read like RayuCode specifically — not a generic AI startup?
4. Is it simpler, or at least more useful, than what it replaces?

If any answer is no, it is not ready.
