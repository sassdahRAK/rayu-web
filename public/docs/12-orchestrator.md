# 12. Orchestrator mode

Orchestrator mode turns Rayu from "an agent that does the work" into "an agent that
**runs a team** that does the work". You give it one command; the main agent breaks the
task into pieces, hands every piece to a subagent, keeps track of what depends on
what, reviews the results, and integrates them into one finished answer.

The defining rule: **the orchestrator never implements anything itself.** It does not
edit files, write tests, or run build commands. Those all happen inside delegated
workers. The orchestrator's job is planning, delegation, coordination, review, and
integration.

Orchestrator mode works identically in the terminal CLI and in the Rayucode VS Code
extension — they are built from the same engine.

---

## Starting and stopping

| Command / key | What it does |
|---|---|
| `/orchestrator [task description]` | Enter Orchestrator mode and start orchestrating. With a task description, it begins on that task immediately; without one, it orchestrates the current task or plan already in the conversation. |
| `/normal` | Exit Orchestrator mode and return to the normal single-agent flow. |
| Shift+Tab | Cycle permission modes (see below) — selecting any other mode also leaves Orchestrator. |

While the mode is active, an indicator appears under the input. The mode is session
wide: it stays on until you run `/normal` or pick another mode.

> **Renamed feature.** Orchestrator mode is the successor of the old **Collaborator
> Swarm** (`/collaborator_swarm`, retired in v2.0.12 together with its five
> domain-specific collaborators — backend / frontend / mobile / security / deploy).
> Today the same delegation idea runs on a much simpler three-role agent set. The
> paid entitlement behind it is still internally named `collaborator_swarm`.

---

## The three agent roles

The orchestrator delegates to exactly three kinds of agent:

| Role | Runs as | Purpose |
|---|---|---|
| **`planner`** | Foreground | Research and a decision-complete plan for complex or ambiguous work. It plans only — it never implements. |
| **`Explore`** | Foreground | Read-only codebase discovery: find files, trace relationships, answer "where does X live". |
| **`general-purpose`** | Background (workers) | The implementation worker for **every** domain — frontend, backend, mobile, security, infrastructure, tests, review, fixes, linting. There is no per-domain specialist anymore. |

Because `general-purpose` handles all domains, parallelism comes from launching
**several named workers at once**, not from specialized tiers.

## How the work gets arranged

**Each worker gets a self-contained packet.** Workers cannot see your conversation, so
the orchestrator must put everything into the assignment: the objective, the exact
files the worker owns, the relevant contracts and interfaces, the constraints, and how
success will be verified.

**Ownership never overlaps.** Parallel implementation workers are each assigned a
non-overlapping set of files, so no two workers can clobber each other's edits.

**Independent work runs in parallel; dependent work runs sequentially.**

| Situation | What the orchestrator does |
|---|---|
| Several independent pieces | Launch multiple named `general-purpose` workers in one message, each in the background (`run_in_background: true`). |
| One piece needs another's output first (e.g. API contract before client code) | Keep the work sequential — start the dependent worker only when the prerequisite lands. |
| A worker finishes and needs follow-up | **Resume that named worker with `SendMessage`** instead of spawning a replacement — the existing worker already has all the files and findings in its context, which is usually the difference between a fast fix and a slow re-discovery. |
| A worker is going the wrong direction mid-flight | Stop it and re-point the same worker with corrected instructions. |

## The review-then-integrate loop

Delegation does not end when the code is written:

1. **Implement** — background workers make the changes, each within its own file
   ownership.
2. **Review independently** — the orchestrator delegates code review and
   test/build verification to **fresh** `general-purpose` agents. Fresh eyes matter:
   a verifier should not carry the implementing worker's assumptions.
3. **Route findings back** — every issue found in review goes back to the **owning**
   worker (via `SendMessage`, reusing its context), not to a random new agent.
4. **Repeat until clean** — review again after fixes. The loop ends only when review
   and verification come back clean.
5. **Integrate** — the orchestrator reports one integrated result to you: what
   changed, what was verified, what remains.

You see a single coherent outcome, not a pile of worker transcripts.

---

## Permission modes

Orchestrator is one of the five permission modes Rayu offers, and it is not just a
prompt — it is enforced behavior: the main agent runs with full-manage permission
semantics **while being restricted to coordination**, and the delegated workers get
full tool access so they can implement without pestering you for approvals.

Shift+Tab cycles through the modes in this order, in both the CLI and the Rayucode VS
Code extension:

| Order | Mode | Behavior |
|---|---|---|
| 1 | **Ask** (default) | Ask before running tools that change anything. |
| 2 | **Auto-edit** | Apply file edits without asking. Still asks for commands. |
| 3 | **Plan** | Read and analyse only. No edits, no commands. |
| 4 | **Full Manage** | Run all non-interactive tools without asking. |
| 5 | **Orchestrator** | Full access for delegated workers; the main agent only coordinates. |

The cycle wraps around, so Shift+Tab from Orchestrator returns to Ask.

---

## Availability

Orchestrator mode is a paid-plan feature. It is granted by the same entitlement that
used to unlock the Collaborator swarm, so any plan that included the swarm includes the
orchestrator (Free plan: off; Basic and above: on, subject to admin configuration).
See [18-subscription-plans.md](./18-subscription-plans.md) for the plan matrix.

---

## A worked example

You type:

```
/orchestrator add a password reset flow: users request an emailed link, open it, set a new password
```

What happens, step by step:

1. **Understand.** The orchestrator notes the open decisions (token storage, email
   sender, session invalidation) and asks you only for the high-impact ones.
2. **Research.** It launches an `Explore` pass over the auth module, and — for the
   ambiguous parts — the `planner` produces a decision-complete plan. You approve it.
3. **Decompose.** The plan becomes three worker packets with disjoint file ownership:
   - *worker `reset-api`* — owns the reset endpoints and token store (`src/auth/reset/*`), backend domain;
   - *worker `reset-email`* — owns mail templates and the sender service (`src/mail/*`);
   - *worker `reset-ui`* — owns the request/confirm pages (`app/reset/*`).
   All three are independent, so the orchestrator launches them **in one message, in
   the background**.
4. **Sequence the dependency.** The UI worker's form posts to the API contract, so the
   orchestrator holds the integration step until `reset-api` reports its final routes,
   then continues that same worker with a follow-up via `SendMessage` when a client
   mismatch appears.
5. **Review.** A fresh `general-purpose` reviewer audits the diff and runs the test
   suite and typecheck. It finds two issues: an expired-token edge case (owned by
   `reset-api`) and a template typo (owned by `reset-email`). Each finding is routed
   back to its owning worker — not re-implemented from scratch.
6. **Verify again.** After the fixes, a fresh verification worker re-runs the tests.
   Clean.
7. **Integrate.** You get one summary: what was built, where, what was verified, and
   how to try it. The session stays in Orchestrator mode for the next task; `/normal`
   switches you back to single-agent flow.

---

## Where to go next

- [07-slash-commands.md](./07-slash-commands.md) — the full command list, including `/orchestrator` and `/normal`.
- [17-vscode-extension.md](./17-vscode-extension.md) — the same modes, including Orchestrator, in the Rayucode panel.
- [18-subscription-plans.md](./18-subscription-plans.md) — which plans include the orchestrator.
