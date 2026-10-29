# 20. How tokens are charged

This page is the exact math behind a credit charge on **Rayu-hosted** models: how the
four token buckets are counted, what each bucket costs, how precision and rounding
work, and how a request goes from an up-front estimate to a final settled charge.

> TL;DR
> - You are charged from the model's **actual reported usage**, never an estimate —
>   the estimate is only a temporary hold.
> - Each model has four **absolute per-1M-credit rates** (credits per 1,000,000 tokens
>   in each bucket). The old "weight"-style numbers people remember (0.33, 1.0, 2.5)
>   are these same rates divided by 1,000; the stored figure is the absolute one.
> - Cache reads are heavily discounted; a failed request costs 0.
> - Sub-credit precision means a tiny request is charged tiny, not zero and not
>   rounded up.

---

## The formula

Every hosted response reports per-bucket token usage. Each bucket is priced
independently:

```
credits = ( input      × rIn        )
        + ( output     × rOut        )
        + ( cacheRead  × rRead       )
        + ( cacheWrite × rWrite      )  ÷ 1,000,000
```

where each `r…` is that model's **credits per 1,000,000 tokens** for that bucket — an
absolute price, not a multiplier. Four buckets because real providers price them
differently:

| Bucket | What it is |
|---|---|
| **input** | Fresh prompt tokens (cache miss). |
| **output** | Completion tokens the model generated. |
| **cacheRead** | Prompt tokens served from the provider's prompt cache. |
| **cacheWrite** | Prompt tokens written into the cache when a prefix is created. |

## Sample rates (seeded defaults)

These are the actual stored values for a few seeded hosted models, in **credits per
1M tokens**:

| Model (id) | rIn | rOut | rRead | rWrite |
|---|---:|---:|---:|---:|
| DeepSeek V4 Flash (`deepseek-v4-flash`) | 330 | 330 | 33 | 330 |
| DeepSeek V4 Pro (`deepseek-v4-pro`) — the reference tier | 1,000 | 1,000 | 100 | 1,000 |
| LongCat 2.0 (`longcat-2`) | 500 | 2,000 | 10 | 500 |
| GLM-5.2 (`glm-5.2`) | 2,500 | 2,500 | 250 | 2,500 |

Reading the table: on DeepSeek V4 Flash, 1,000,000 output tokens cost 330 credits; on
GLM-5.2 the same million cost 2,500. LongCat costs 4× more for output than input
because its provider does. Cache reads are ~10% of the input rate everywhere here.

Every seeded hosted model is available on the paid plans (Basic and above). **All
rates are admin-editable in the live catalog** — this table is the seed default, not a
price list. For current per-model rates and what plans include, see
[18-subscription-plans.md](./18-subscription-plans.md).

## Cache reads are cheap — on purpose

In an agentic session the CLI resends the whole growing conversation on every turn,
because chat APIs are stateless. Providers with prompt caching (DeepSeek's caching is
on by default) then serve all but the newest increment from their own cache and charge
only a small fraction — typically 2–8% — of the full input price. Rayu mirrors that:
cache-hit tokens are billed at the `rRead` rate, about a tenth of `rIn`. When a model
has no cache-read rate configured at all, the gateway applies a default 10%-of-input
discount.

Without this, a long tool-use session would burn a plan's monthly allowance at several
times the provider's actual cost to Rayu.

## Precision: micro-credits and rounding

Credits are stored and computed as integers of **micro-credits**:

```
1 credit = 1,000,000 µcredits
```

Conversions round **half-up** (ties away from zero). Two consequences you can rely on:

- A small request is charged its true tiny amount — it is never floored to free, and
  never rounded up to a whole credit. A 28-token "hi" on DeepSeek V4 Flash costs
  `20×330 + 8×330 = 9,240` weighted tokens ÷ 1,000,000 ≈ **0.0092 credits**.
- A plan balance reproduced exactly is possible: every ledger row is an integer
  µcredit amount, so totals match bit-for-bit.

(There is also an internal "billable tokens" representation the gateway's fast counters
use — a credit rate divided by an admin-set baseline. The baseline cancels out of the
final charge, so the per-1M formula above is the complete story regardless of it.)

## Lifecycle: reserve an estimate, settle the truth

The real token split is unknown until the model responds, so every hosted request goes
through two steps:

| Step | When | What happens |
|---|---|---|
| **Reserve** | Before the request proceeds | The gateway holds a rough estimate (prompt size + expected output) against your plan allowance and PAYG balance. This is what lets pacing and caps make an atomic yes/no decision. |
| **Settle** | After the response completes | The hold is reconciled to the **actual** per-bucket usage reported by the provider; the difference (estimate − actual) is adjusted back, positive or negative. Streaming and non-streaming both settle from the parsed usage block. |

So the estimate is only a temporary hold, never the bill. Retried requests are settled
once against real usage — no double-counting.

## Worked example

A typical agentic turn on **DeepSeek V4 Pro** (rates 1,000 / 1,000 / 100 / 1,000):

| Bucket | Tokens | Rate (credits/1M) | Weighted tokens |
|---|---:|---:|---:|
| Fresh input | 20,000 | 1,000 | 20,000,000 |
| Cache read | 80,000 | 100 | 8,000,000 |
| Output | 2,000 | 1,000 | 2,000,000 |
| **Total** | 102,000 | | 30,000,000 |

```
credits = 30,000,000 ÷ 1,000,000 = 30 credits
```

Note how the 80k cache-read tokens — nearly the whole prompt — contribute only a
quarter of the charge. On the same turn with Flash (330 / 330 / 33 / 330) the cost
would be 9.9 credits.

## What is not charged

- **Failed or errored requests** — settlement uses actual usage, so a turn that never
  completes settles to 0. A request refused up front (limit, disabled model, no
  entitlement) is never reserved, so it costs nothing and burns no daily turn.
- **BYOK traffic** — going straight to your own provider bypasses Rayu billing
  entirely; you pay your provider, not us.
- **The difference between estimate and actual** is never kept — reserve/settle
  reconciliation adjusts in both directions.

---

## Related docs

- [19-credits-and-limits.md](./19-credits-and-limits.md) — allowances, pacing, and where limits are enforced.
- [18-subscription-plans.md](./18-subscription-plans.md) — current plans and the live hosted-model catalog.
