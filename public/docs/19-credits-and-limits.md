# 19. Credits & limits

Credits are Rayu's metering currency for **hosted** model usage: every request you make
to a Rayu-hosted model is priced in credits, and your plan's allowance is spent down as
you use them. This page explains what credits are, which limits apply on top of them,
where those limits are enforced, and what happens when you hit any of them.

> TL;DR
> - Credits are only consumed by **Rayu-hosted** traffic. Bring-your-own-key (BYOK)
>   traffic goes straight to your provider and costs zero credits.
> - Your **plan allowance per billing period** is the money limit. On top of it, paid
>   plans have **pacing limits**: a weekly cap and a per-session (5-hour) cap. These
>   are enforced — they delay spending, they never reduce what the period grants.
> - Free plan: no hosted credits, but a **50-turns-per-day** cap.
> - Spending order is fixed: plan credits first, then your pay-as-you-go balance, and
>   the two balances **never merge**.
> - All numbers below are the seeded defaults. **Admins can change them at any time** —
>   check `/billing`, `/usage`, or rayucode.com for what applies to you right now.

---

## What a credit is

A credit is a fine-grained unit of model usage, not a request count. A request's cost
is computed from the model's **actual** token usage across four buckets (fresh input,
output, cache-read, cache-write), each priced separately:

```
credits = (input×rIn + output×rOut + cacheRead×rRead + cacheWrite×rWrite) ÷ 1,000,000
```

The full mechanics — per-1M rates, rounding precision, reserve/settle — are in
[20-how-token-credit-charge.md](./20-how-token-credit-charge.md). A trivial "hello"
turn costs a fraction of a credit; a long agentic turn can cost tens. Nothing is
rounded up to a whole credit per request.

## Where limits are enforced

| Traffic | Path | Credits? |
|---|---|---|
| Rayu-hosted models (`/login` + a plan) | Your CLI / Rayucode extension → **Rayu gateway (Rust)** → provider | Yes — reserved and settled by the gateway against your plan allowance and PAYG balance. |
| BYOK (your own provider API key, e.g. DeepSeek, OpenRouter, Anthropic direct) | Your CLI / extension → the provider directly | No — you pay your provider. Rayu plan limits do not apply and consume nothing. |

The gateway is the enforcement point for hosted traffic: it decides admission for every
request atomically (concurrency, turn caps, pacing windows, credit reserve) and settles
the final charge from real usage afterwards. The durable record of your balances lives
in the accounts database; the gateway's fast counters are admission control on top of
it. The CLI itself only *displays* entitlements — the server enforces them.

## The limits, one by one

### Plan allowance (per billing period)

Each paid plan grants `creditsPerPeriod` hosted credits. The allowance resets when your
billing period renews. Free has no hosted allowance at all — it is a BYOK plan.

### Pacing caps (weekly + per-5h session) — enforced

Paid plans pace spending so one afternoon cannot drain a month. Both caps meter the
**same credits** as your period allowance; they can only delay spending within the
period, never shrink it:

| Cap | How it works |
|---|---|
| **Weekly cap** (`creditsPerWeek`) | Billable usage within the current week, which resets **Monday 00:00 UTC**. |
| **Session cap** (per rolling window) | Billable usage within a rolling session window, by default **5 hours** (`sessionWindowMinutes = 300`). The allowance per window is a small percentage of the weekly cap (seed: 5%), so a window frees up again as its oldest spend ages out — no fixed reset clock. |

Both caps gate the **total** hold — plan credits **and** pay-as-you-go together. So
even with a funded PAYG balance, you can be refused until a window frees (with a clear
"try again after" time). That is deliberate: it is what makes the escape hatch below
meaningful.

**Escape hatch — "use all credits".** Your account has a pacing switch (stored as
`limit_mode`: `gated` by default, `full_credits` when you flip it from the dashboard).
Turning it on disables both pacing windows for your account: you may spend the entire
period allowance (and PAYG) at once. It never grants more than the plan already gave
you, and usage still counts against the windows in the background, so flipping the
switch back off does not buy a fresh window. Renewing or upgrading a plan clears the
weekly window immediately.

### Daily turn cap (Free plan)

Free is capped at **50 turns per UTC day** (`maxDailyTurns`), enforced per day with a
midnight-UTC reset. Paid plans have no daily turn cap by default — their bound is
credits. This cap applies to hosted usage; your BYOK requests are never hosted turns.

### Concurrency

The gateway caps how many streams one account may hold at once — the default is **50
simultaneous streams** (`maxConcurrentStreams`). A request that would exceed the cap is
refused immediately and costs nothing; a leaked slot self-heals within 10 minutes.

### Plan pacing at a glance (seeded defaults)

| Plan | Price | Credits / period | Weekly cap | Per-5h session cap | Daily turns | Top-up |
|---|---|---:|---:|---:|---|---|
| Free | $0 | — | — | — | 50 | no |
| Basic | $3 | 15,000 | 3,750 | ≈ 188 | none | yes |
| Pro | $10 | 50,000 | 12,500 | ≈ 625 | none | yes |
| Plus | $20 | 115,000 | 28,750 | ≈ 1,438 | none | yes |
| Max | $50 | 300,000 | 75,000 | ≈ 3,750 | none | yes |
| Enterprise | contact | negotiated | — (not gated) | — | none | per contract |

Session caps are seeded as 5% of the weekly cap and the window length is a global
setting (5 hours); both are admin-tunable. **Every number in this table is a first-time
default, not a contract — admins can change plan prices, allowances, and pacing live.**

## How a request is paid for

One request's cost is split across your balances in a fixed order, and both balances
may fund the **same** request:

| Order | Balance | Notes |
|---|---|---|
| 1 | **Plan allowance** | The current period's `creditsPerPeriod`. Resets (unused portion does not roll over) at renewal. |
| 2 | **PAYG balance** | Purchased top-up credits. A separate, permanent wallet — it **never merges** with plan credits and is drawn only for whatever the plan allowance cannot cover. |
| 3 | **Shortfall** | If neither can cover the cost, the request is refused up front (no half-funded calls). A non-zero shortfall can only appear if a balance *shrank* mid-request (e.g. a concurrent refund); it is recorded in the ledger rather than absorbed, so it is always visible. |

If your plan has `topUpEnabled` false, or the top-up purchase rate is disabled by the
admin (it ships **off** by default: `creditsPerDollar = 0`), step 2 simply is not
available and the request stops at the plan allowance. The minimum top-up defaults to
$1 (`minTopupCents = 100`).

## What happens when you run out

Every refusal is a clear error with a recovery path, never a silent degradation:

| You hit | Reason code | What it means / what to do |
|---|---|---|
| Period allowance + PAYG exhausted | `period_limit` | Wait for renewal, buy a top-up (`/topup`, or the dashboard), or upgrade your plan. |
| Weekly pacing cap | `weekly_limit` | Wait for the reset (next Monday 00:00 UTC — a `Retry-After` is returned), or flip the "use all credits" switch on the dashboard. |
| Session pacing cap | `session_window_limit` | Wait it out: the response says when usage frees (within the rolling 5-hour window at most), or use the same switch. |
| Free daily cap | `daily_turn_limit` | 50 hosted turns per UTC day; it resets at midnight UTC, or move to a paid plan for unlimited turns. |
| 50 concurrent streams | `concurrency` | Close or wait for in-flight requests; the refusal costs nothing. |
| Refunded / suspended account | refused before reserve | Nothing is charged for a request the gateway refuses up front. |

A refusal never burns a daily turn and never spends credits — the reserve is atomic.
A request that starts but **fails upstream settles to its actual usage** (0 for a
total failure), so failed turns cost nothing.

## Where to see your numbers

| Surface | What it shows |
|---|---|
| `/billing` (CLI / extension) | Current plan, allowance, and balance. |
| `/usage` | Credits used this period and turns used today. |
| Dashboard (rayucode.com) | Credit and turn bars, the pacing windows, and the "use all credits" switch. |
| `/topup` | Buy PAYG credits when your plan allows it. |

## Everything here is admin-editable

Plan prices, credit allowances, pacing caps, the session window length, the daily turn
cap, concurrency, the top-up rate, and per-feature toggles all live in the accounts
database and are managed from the admin dashboard. The seed values quoted above are the
defaults a fresh deployment starts with; **what actually applies to you is whatever the
admin has configured** — `/billing`, `/usage`, and rayucode.com/plans read the live
values.

---

## Related docs

- [20-how-token-credit-charge.md](./20-how-token-credit-charge.md) — the exact charge math per model.
- [18-subscription-plans.md](./18-subscription-plans.md) — plan comparison and hosted model access.
