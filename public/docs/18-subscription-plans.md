# Subscription plans & what they include

This page explains how Rayu bills you, what each plan unlocks, and where to see
your live numbers. It covers both **individual plans** (one person, one
allowance) and **team plans** (one payment, many members, one shared pool).

Plans, prices, and rates can change over time — every number below is a current
default and an administrator can change it. Treat the tables here as a guide and
check your account (see
[Checking your plan & balance](#checking-your-plan--balance)) for what applies
to you today.

## Two ways to use Rayu

You can run Rayu in two modes, in either the [CLI](./02-quickstart.md) or the
[VS Code extension](./17-vscode-extension.md):

| | **Rayu account (hosted)** | **Bring your own key (BYOK)** |
|---|---|---|
| What it is | Sign in with a Rayu account (`/login`). Model requests go to a curated set of models hosted by Rayu. | You connect your own provider API keys (`/connect`). Requests go straight from your machine to the provider. |
| Billing | In **credits**, drawn from your plan's monthly allowance (plus an optional pay-as-you-go wallet). BYOK traffic is not metered by Rayu — you pay your provider. | Nothing to Rayu. |
| Works on | Any plan; hosted models start at **Basic**. | **Every plan, including Free** — Free is BYOK-first. |
| Extras | Daily-turn caps don't apply on paid plans; features like Telegram, Orchestrator mode, and image/video generation unlock with the plan. | The full tool set of the agent itself (files, shell, MCP, skills) is yours on every plan. |

You can switch between the two at any time with `/model` — nothing about your
account prevents you from using your own keys.

## Individual or team?

| | **Individual plan** | **Team plan** |
|---|---|---|
| Who buys it | You, for yourself | The team's owner (admin), for the whole team |
| What you get | Your own monthly credit allowance | One shared credit **pool** the whole team draws from |
| Members | n/a | Unlimited — the pool is the only limit |
| Per-person ceiling | n/a | Each member gets an even split by default; the admin can set anyone's quota |
| Renewal | Manual (see [expiry](#when-a-plan-ends)) | Manual, by the team admin |
| Where to buy | `/billing` or [rayucode.com/plans](https://rayucode.com/plans) | Your team's dashboard page |

You can hold **both** a personal plan and a team seat. See
[Who pays for a member's requests](#who-pays-for-a-members-requests) for which
one gets billed.

## Plan comparison

| Plan | Price | Credits per month | Daily turns | Pacing: weekly budget | Pacing: per 5-hour window | Top-ups |
|---|---|---|---|---|---|---|
| **Free** | $0 | none (BYOK only) | 50 turns/day | not applicable | not applicable | no |
| **Basic** | $3/mo | 15,000 | unlimited | 3,750 | 5% of the weekly budget | yes |
| **Pro** | $10/mo | 50,000 | unlimited | 12,500 | 5% of the weekly budget | yes |
| **Plus** | $20/mo | 115,000 | unlimited | 28,750 | 5% of the weekly budget | yes |
| **Max** | $50/mo | 300,000 | unlimited | 75,000 | 5% of the weekly budget | yes |
| **Enterprise** | coming soon — contact sales | negotiated | none | per contract | per contract | per contract |

How to read the pacing columns:

- Your monthly allowance is not usable all at once. Rayu also applies a
  **rolling weekly budget** and a **per-5-hour-session cap** (5% of the weekly
  budget — e.g. Pro releases at most ~625 credits per 5-hour window from a
  12,500 weekly budget). When a window is exhausted, requests wait until it
  frees; your credits are not lost.
- Free's limit is different in kind: a **50-turn-per-day cap** that applies to
  hosted turns (your BYOK requests never count toward it), and no hosted models
  at all.
- Concurrency (how many requests stream at once) and the session-window length
  (default 300 minutes) are service-wide settings, not per-plan numbers.

## Team plans

A team plan is **one payment for the whole team**. The price buys a shared pool
of credits, and every member draws from that pool — there is no per-seat charge
and no member limit.

### The tiers

| Plan | Price | Credits per period | Members | Top-ups |
|---|---|---|---|---|
| **Team** | $10/mo | 30,000 | unlimited | yes |
| **Team Plus** | $29/mo | 100,000 | unlimited | yes |
| **Team Max** | $79/mo | 400,000 | unlimited | yes |

These are the shipped defaults. Price, credit allowance, pacing, name,
description and feature list are all editable by an administrator, exactly like
the individual plans, so the live numbers on
[rayucode.com/plans](https://rayucode.com/plans) are the authoritative ones.

### How a team is funded

A team has one of two funding modes, and the difference matters:

| Mode | What pays | Typical cause |
|---|---|---|
| **Owner-funded** | The creator's **own personal** plan allowance + PAYG | A team that has not bought its own plan |
| **Team-funded** | The team's own **shared pool** | A team plan purchase, a team credit top-up, or an inherited personal plan |

- A newly created team starts **owner-funded**. Creating a team costs nothing
  and moves nothing: your personal plan and credits stay yours, and a team you
  have just made is a view over them. Your subscription is not cancelled.
- Buying a **team plan** switches the team to **team-funded** and seeds the pool
  from that plan. Your personal plan and PAYG are left exactly as they were —
  a team purchase never touches them.
- The team page always shows which mode is in force and what the team can spend
  right now.

### Features a team grants its members

A member's features are their **personal plan OR their team's plan** — whichever
grants more. Joining a team can only ever add a feature, never remove one.

Team tiers ship with **everything enabled**, the same set a Pro subscriber gets:
Telegram, Orchestrator mode, subagent model routing, image and video generation,
multiple API keys, OCR, audio, and **API access**.

- A **Free user on a team can create API keys**, even though Free alone cannot.
  The plan editor can turn any of these off per team tier, exactly like a
  personal plan.
- A key created this way bills the **team's credits**, and stops working if the
  seat ends (it falls back to the member's own plan — for a Free user, no hosted
  models). The key itself is not revoked, so rejoining restores it.
- A key can carry its own **per-key credit limit**; that limit applies to
  team-billed traffic too, so you can hand an integration a capped key.

### Who pays for a member's requests

Each member has their own setting, **"Who pays for my requests"**:

| Choice | What is billed | Default |
|---|---|---|
| **My team's credits** | The team's funding (the pool, or the owner's balance for an owner-funded team) | yes |
| **My own credits** | The member's **own** plan and PAYG, even while they hold a seat | no |

- **Every member sets their own** — including the team owner. No admin can change
  it for somebody else, because the person whose credits are being spent is the
  person who should choose.
- It applies to **every** product they use through Rayu, not only chat: image,
  video, audio, OCR and realtime sessions honour the same choice.
- A member on *"My own credits"* with no personal plan or PAYG is refused their
  own requests until they add credit; the dashboard warns before they switch.
- Team usage reports keep the distinction: a member's team-financed spend and
  their personally-billed spend are listed separately, and the roster marks
  anyone on personal billing as **own credits** — which is also why their team
  usage can legitimately read as zero.

The setting takes effect on the member's next request. There is a short cache in
the request path (about 30 seconds) that the dashboard refreshes immediately, so
if the very first request after switching still bills the old source, wait a
moment and retry.

### Members and quotas

- **Unlimited members.** There is deliberately no seat cap: the shared pool is
  the real limit, which is what makes "add whoever you need" safe.
- **Quotas split evenly by default.** When the pool is seeded, every active
  member receives `pool ÷ member count`. Someone who joins later gets a share of
  the same allowance, so existing members keep their quota and the newcomer is
  not locked out part-way through a period.
- **The admin can override any member's quota** from the members table. Raising
  a quota also raises that member's pacing ceiling (see below); lowering it clamps
  what they can still spend, without rewriting history.
- Removing a member zeroes their remaining quota but keeps their record, so the
  audit trail of who spent what survives. Re-admitting them restores a share.

### Pacing on a team

Team plans use the same two pacing windows as individual plans — a **rolling
weekly budget** and a **per-5-hour session window** (5% of the weekly budget) —
and they apply **per member**, not to the team as a whole.

- The team admin can turn pacing off for the whole team with the **No pacing**
  switch on the team page. Members cannot change it themselves.
- Pacing never changes what the team can spend; it only paces how fast. The pool
  remains the hard limit.
- An admin-assigned quota raises that member's pacing ceiling. Assigning credits
  never leaves a member blocked by a window sized for the plan's smaller default.

### Buying team credits

On top of the plan's allowance, a team can buy **pay-as-you-go credits** for its
own pool from the team page (card or QR), either for the whole team or earmarked
for one member. Team PAYG **never expires** — it is not reset by a renewal, and
it survives the plan ending.

- Team PAYG is available when the team has its own pool (team-funded). An
  owner-funded team has no pool to top up; add credit to your personal balance
  instead, which the team already spends.
- Spending order is the same as everywhere: the plan's allowance first, then the
  purchased credit.

### When a plan ends

**Team plans do not renew automatically.** Both payment rails are one-shot
payments, so when the purchased period ends:

1. The plan **expires**. The plan's remaining allowance and every member's
   remaining quota are cleared; those credits were backed by a period that no
   longer exists.
2. **Purchased team PAYG is kept.** It never expires, so a team holding purchased
   credit keeps spending that even after the plan ends.
3. The team **stops being funded by the plan**. Members fall back to their own
   billing, and the admin must **buy a plan again** to restore team credit.

This is intentional: it mirrors an individual plan falling back to Free. It is
also why an expired team cannot be renewed for free — a renewal only rolls an
*active* plan forward by a period; restarting needs a purchase.

If the admin **renews early**, unused plan credit is **carried forward**: the new
period's allowance plus whatever was left of the old one. Renewing does not throw
away credits you already paid for.

### Transferring a personal plan into a team

A team owner with an active individual plan can use **"Use your current plan with
this team"** on the team page. That transfers the remaining plan credits (with
their original expiry) and any PAYG into the team, and the personal subscription
stops. This is an explicit, one-time action — creating a team never does it for
you, and neither does buying a team plan.

### Deleting a team

The team owner can delete a team from its page. Deletion is a **soft delete**:
the team disappears from every dashboard, all seats are revoked, and join links
and pending invites stop working, but invoices and payment records are retained
for accounting.

- For a **team-funded** team, any credits left in the pool are returned to the
  owner as **permanent PAYG**.
- For an **owner-funded** team there is nothing to return — those credits were
  always the owner's.

### Joining a team

Teams are joined in one of two ways:

- **Shareable join link** — the admin creates a link from the team page and
  shares it. Anyone who opens it can *ask* to join; an admin approves. Holding
  the link grants no seat and no credits. Regenerating the link invalidates the
  previous one.
- **Google Workspace auto-join** — if the team was created with a company
  domain, anyone signing in with an account on that domain joins automatically.

One team per account in this version: you must leave your team before joining or
creating another.

## Feature access by plan

Rayu unlocks a number of features with your plan. Current defaults:

| Gated feature | What it is | Free | Basic | Pro | Plus | Max | Team tiers |
|---|---|---|---|---|---|---|---|
| Telegram bot | Drive sessions from Telegram | off | on | on | on | on | on |
| Orchestrator mode | Multi-agent delegation | off | on | on | on | on | on |
| Delegated-worker model override | Model choice for delegated background workers | off | on | on | on | on | on |
| Model per subagent | Route subagents to a different model/provider | off | on | on | on | on | on |
| Image generation | Native image tool | off* | on | on | on | on | on |
| Video generation | Native video tool | off* | on | on | on | on | on |
| Multiple API keys | Several keys per provider with failover | off | on | on | on | on | on |
| API access | Programmatic keys for hosted models (OpenAI- and Anthropic-compatible) | off | **off** | on | on | on | on |
| OCR (document scanning) | Scan documents with a hosted model | off | on | on | on | on | on |
| Audio (STT / TTS) | Speech-to-text and text-to-speech with a hosted model | off | on | on | on | on | on |

Notes:

- \* Image and video can also be paid for **from a funded pay-as-you-go
  balance** even when your plan does not grant them — so you can pay per use
  without subscribing, where top-ups are available. Every other gated feature
  needs the plan.
- Basic deliberately keeps **API access off** (every other feature is on with
  Basic).
- **Team tiers ship with every feature on**, like Pro and above.
- A member's *effective* entitlements follow the credits that are paying. On
  "My own credits" they use their **own** plan's feature set; on "My team's
  credits" they use the team's. A member with no personal plan who switches to
  personal billing gets the team features removed until they add credit.
- Enterprise (coming soon) turns all features on with negotiated limits.
- Gating is soft in the UI (a locked feature shows you an "upgrade required"
  note instead of disappearing) but enforced for anything that runs on Rayu's
  hosted models.

## Hosted models and example credit rates

With a Rayu account on **Basic, Pro, Plus, Max, or any team tier**, you get the
hosted model catalog — the models Rayu hosts for you, billed in credits. The Free
plan has no hosted models (BYOK only).

A team seat inherits the model catalog from whoever is paying for that member's
requests: the team's plan while they use team credits, their own plan while they
use personal credits.

Credit cost is computed per token bucket:
`credits = (input·rIn + output·rOut + cacheRead·rRead + cacheWrite·rWrite) / 1,000,000`
where each `r` is that model's credits-per-1M rate. See
[How token credits are charged](./20-how-token-credit-charge.md) for the full
mechanics.

Every model below is available on **Basic and above**. Rates are in credits per
1M tokens:

| Model (code) | Input | Output | Cache read | Cache write | Context |
|---|---|---|---|---|---|
| DeepSeek V4 Flash (`deepseek-v4-flash`) | 330 | 330 | 33 | 330 | 1M |
| DeepSeek V4 Pro (`deepseek-v4-pro`) | 1,000 | 1,000 | 100 | 1,000 | 1M |
| LongCat 2.0 (`longcat-2`) | 500 | 2,000 | 10 | 500 | 1M |
| GLM-5.2 (Ollama Cloud) (`glm-5.2`) | 2,500 | 2,500 | 250 | 2,500 | 1M |
| Kimi K2.7 Code (Ollama Cloud) (`kimi-k2.7`) | 2,500 | 2,500 | 250 | 2,500 | 256K |
| MiniMax M3 (Ollama Cloud) (`minimax-m3`) | 2,500 | 2,500 | 250 | 2,500 | 128K |
| Llama 4 (Ollama Cloud) (`llama-4`) | 1,000 | 1,000 | 100 | 1,000 | 128K |
| GPT-OSS 120B (Ollama Cloud) (`gpt-oss-120b`) | 750 | 750 | 75 | 750 | 128K |
| Qwen3.5 397B (Ollama Cloud) (`qwen3.5-397b`) | 750 | 750 | 75 | 750 | 256K |
| Qwen3.5 122B (Ollama Cloud) (`qwen3.5-122b`) | 750 | 750 | 75 | 750 | 256K |

A worked example: one Pro-plan turn on `deepseek-v4-pro` using 8,000 input +
2,000 output tokens with no caching costs
`(8,000·1,000 + 2,000·1,000) / 1M = 10 credits`. Cache hits are the big saver in
long sessions — on DeepSeek V4 Pro a cached input token costs a tenth of an
uncached one, and agentic loops hit cache for most of the prompt.

> **Note:** these are current default rates. Plans, prices, model availability,
> and every rate can change. For live values check `/billing` or `/usage` in the
> CLI/extension, or [rayucode.com/plans](https://rayucode.com/plans).

## Which providers exist per path

| Path | Providers |
|---|---|
| Hosted (Rayu account) | The curated catalog above — models hosted by Rayu. The exact set follows what Rayu offers at the time. |
| BYOK (`/connect`) | Any of the ~30 provider presets regardless of plan — Anthropic, OpenAI, NVIDIA, DeepSeek, Kimi, Gemini, Bedrock, Azure, Vertex, Copilot, Kiro, OpenRouter, Fireworks, Together, Cerebras, DeepInfra, HuggingFace, xAI, Groq, MiniMax, LongCat, local OpenAI-compatible servers, and custom endpoints. See [Providers](./03-providers.md). |

A single session can mix them: main agent on a hosted model, a subagent on your
own provider key (paid plans include per-subagent model routing).

## Top-ups and pay-as-you-go

Beyond your plan allowance, you can buy **pay-as-you-go (PAYG) credits**:

- In the terminal or the extension: `/topup [credits]` (alias `/buy-credits`) —
  shows the live price quote and a payment flow (card or QR).
- In the dashboard: [rayucode.com](https://rayucode.com) → billing.
- For a **team**: the team page has its own "Buy credits" panel. Team PAYG goes
  into the team's pool (optionally earmarked for one member) and never expires.
- Top-up availability and the credit-per-dollar rate can change; if purchasing
  is unavailable, `/topup` tells you. The minimum top-up is $1. Paid plans
  (Basic and up) include top-up spending.

Your personal PAYG and a team's PAYG are **separate balances**: personal top-ups
fund your own requests, team top-ups fund the team's pool. A member on "My own
credits" spends their personal PAYG; on "My team's credits" they spend the
pool.

How money is spent, per request:

1. **Plan credits first.** The current period's subscription allowance is drawn
   down to zero.
2. **Then your PAYG wallet.** Whatever the plan could not cover comes from your
   permanent top-up balance. (This split happens *within* a single request, so
   the last few credits of a period are never wasted.)
3. **Then refusal.** If neither balance covers the cost, the request is denied
   rather than silently over-billed — top up, wait for the window to free, or
   switch to BYOK.

Two important properties:

- **The two balances never merge.** Plan credits reset with your billing
  period; PAYG credits are permanent. They are tracked separately and drawn in
  the order above.
- **Pacing still applies.** The weekly and 5-hour windows gate the *rate* of
  hosted spending even when your balances are healthy; that is a pace, not a
  budget. See [Credits & limits](./19-credits-and-limits.md).

## Checking your plan & balance

| Command / page | What you see |
|---|---|
| `/login` (and `/logout`) | Sign in or out of the Rayu account that carries your plan. |
| `/billing` | Your current plan, and a link to upgrade on the web. |
| `/usage` | Plan allowance plus hosted-model usage: what you have spent and what is left. |
| `/topup` | Buy PAYG credits at the live rate. |
| `/stats` | Your local session usage statistics and activity. |
| `/insights` | A generated report analyzing your Rayu sessions. |
| Dashboard | [rayucode.com](https://rayucode.com) — plan, invoices, credit balance, and plan changes in the browser. |
| Team page | [rayucode.com/dashboard/team](https://rayucode.com/dashboard/team) — the shared pool and how much is left, the member roster with each person's quota, who pays for your requests, members' usage, buy/renew the team plan, buy team credits, the join link, and (for the owner) delete. |

Billing commands require a Rayu account sign-in. Upgrades and downgrades
(prorated) are handled on the dashboard; the plan change takes effect for the
CLI and extension automatically — no reinstall.

The CLI reports the **personal** side. A team member's pool balance and quota are
on the team page, because the pool belongs to the organisation rather than to
their account.

## Team quick reference

| Question | Answer |
|---|---|
| Does creating a team charge me? | No. It is free, and it moves no credits. |
| Does it cancel my personal plan? | No. Owner-funded teams simply spend your balance. |
| How many members can I add? | Unlimited — the pool is the limit. |
| Do team plans auto-renew? | No. When the period ends the plan expires and the admin buys again. |
| Do I lose credits when it ends? | Plan credits yes; purchased team PAYG no, it never expires. |
| Do I lose credits when I renew early? | No — unused plan credit carries into the new period. |
| If I have my own plan and a team seat, who pays? | Your choice, per member, on the team page. Default is the team. |
| Can my admin choose that for me? | No. It is self-service, like your own plan. |
| What happens to team credits if the team is deleted? | A team-funded pool is returned to the owner as permanent PAYG. |
| Can a person buy a team plan for themselves? | No — team plans are bought for a team from its dashboard. |

## See also

- [Credits & limits](./19-credits-and-limits.md) — pacing windows, concurrency,
  shortfall handling in detail
- [How token credits are charged](./20-how-token-credit-charge.md) — the exact
  billing formula and precision
- [VS Code Extension](./17-vscode-extension.md) — the same account on the
  editor side
- [API Keys & Credentials](./15-api-keys.md) — programmatic access for hosted
  models
