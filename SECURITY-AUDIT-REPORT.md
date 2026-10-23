# Security & Bug Audit — `rayu-web`

**Date:** 2026-10-20
**Scope:** `/home/rayu/rayu/rayu-web` — Next.js 16 App Router, React 19, next-auth v5 beta.
Public marketing site, admin panel, and the OAuth bridges for Rayu CLI / VS Code / Studio.
**Method:** source review + **live runtime reproduction** against a locally-started production build, plus cross-checks against the sibling `rayu-backend` (NestJS) that backs it.
**No source files were modified.** The only artifact added is this report.

---

## Executive summary

The core auth and money logic is sound: the backend enforces authorization server-side (`RayuAuthGuard` + `RolesGuard` + `@Roles('admin','superadmin')`), prices are server-derived (the client never sends an amount), team invites are email-bound, and the device-code handoff (32 random bytes, SHA-256 at rest, 5-min TTL, atomic single-use consume, client+state binding) is well built. There is **no exploitable XSS, no IDOR, and no price tampering**.

However, **three findings are real and I reproduced two of them against a running server**:

| # | Severity | Finding | Status |
|---|---|---|---|
| **S-1** | **High** | Admin panel reachable on the public domain via a forged request header | **Reproduced live** (404 → 200) |
| **S-2** | **High** | Same control defeated via `X-Forwarded-Host` (no host allowlist) | **Reproduced live** (404 → 200) |
| **S-3** | **Medium** | Open redirect via backslash-prefixed `?next=` | **Reproduced** against Next.js router internals |
| B-1 | Medium | Stripe card checkout silently disabled for all email/password customers | Confirmed by code trace |
| B-2 | Medium | `usd()` rounds every admin money figure to whole dollars | Confirmed by code trace |
| B-3 | Medium | `useRayuToken` can clobber a fresh session with a stale one (no race guard) | Confirmed by code trace |
| B-4a | Medium | Billing page's initial load writes state after unmount (no `AbortController`) | Confirmed by code trace |
| B-4b | Medium | Team page re-requests the billing-transfer preview on every `team` identity change | Confirmed by code trace |
| B-7a | Medium | Admin password step has no rate limit or lockout | Confirmed by code trace |
| S-4 | Low | No security headers (CSP / Referrer-Policy / X-Frame-Options) site-wide | Confirmed by curl |
| B-4 | Low | Stray `}` in the committed billing page (dead JSX branch) | Confirmed in `HEAD` |
| B-5 | Low | `ApiKeysManager` per-key usage fetch can reject unhandled | Confirmed by code trace |
| B-6 | Low | Plan price rendered with `.toFixed(0)` (loses cents) | Confirmed by code trace |
| B-7 | Low | Demo terminal loop continues after unmount | Confirmed by code trace |
| B-7b | Low | Referral code can be dropped between the sign-up page and the dashboard hook | Confirmed by code trace |
| B-7c | Low | The two layout-level JSON-LD blocks skip the `<` escape | Confirmed by code trace |
| B-8 | Low | No `viewport` export → no `themeColor` on a dark site | Confirmed by grep |

**No Critical findings.** Nothing lets an unauthenticated attacker read or write protected *data* — S-1/S-2 expose the admin *UI and login form*, not admin data.

---

## Security findings

### S-1 · HIGH · The admin panel's "hide on the public domain" control is defeated by a forged request header

**Files:** `proxy.ts:10`, `proxy.ts:41-43` (the marker), `proxy.ts:55` (the bypass), `proxy.ts:71` (the control it defeats)

```ts
// proxy.ts:10 — the marker the server sets on its OWN rewrite
const ADMIN_REWRITE_HEADER = 'x-rayu-admin-rewrite'

// proxy.ts:41-43
const res = NextResponse.rewrite(url, {
  request: { headers: new Headers({ [ADMIN_REWRITE_HEADER]: '1' }) },
})

// proxy.ts:55 — reads the marker from the INBOUND request, nothing strips it
if (req.headers.get(ADMIN_REWRITE_HEADER)) {
  return NextResponse.next()
}

// proxy.ts:71 — the control that is supposed to hide the admin panel
if (!isLocalDev && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
  return NextResponse.rewrite(new URL('/404', req.url))
}
```

The marker exists to tell the *second* middleware pass that this request is the server's own admin rewrite. But the check reads it from the inbound request, and **no upstream proxy in this repo strips it** — there is no nginx/Caddy/Cloudflare config in `rayu-web` at all (verified).

**Reproduced live.** Started a production build (`next start -p 3111`) and requested the admin routes with `Host: rayucode.com`:

```
GET /admin/users     -H "Host: rayucode.com"                                 → 404
GET /admin/users     -H "Host: rayucode.com" -H "X-Rayu-Admin-Rewrite: 1"    → 200
GET /admin/sign-in   -H "Host: rayucode.com"                                 → 404
GET /admin/sign-in   -H "Host: rayucode.com" -H "X-Rayu-Admin-Rewrite: 1"    → 200
```

The 200 body is the real admin page: `<title>Rayu Admin | Rayu</title>`, containing "Control Room" — the admin login form.

**Impact (scoped honestly):**
- The admin **UI and its login form** are served on `rayucode.com`, defeating the stated intent at `proxy.ts:70` (*"Never expose the admin panel on the public production domain."*). Admin credentials can now be phished from the main domain.
- **No admin data leaks.** `app/admin/AdminProvider.tsx:117-124` validates the stored token against the backend's `/me`, and the backend admin controller is guarded by `RayuAuthGuard, RolesGuard` + `@Roles('admin','superadmin')` (`rayu-backend/src/admin/admin.module.ts:1471-1472`); `RolesGuard` (`src/auth/roles.guard.ts:26-33`) fails closed on an unknown role. An attacker without a valid admin token gets an empty shell and a redirect to sign-in.
- **No `X-Robots-Tag` on the public domain.** That header is only set on the admin-domain branch (`proxy.ts:44,49`). I confirmed via `curl -I` that the forged-header response carries **no** `X-Robots-Tag` and **no** security headers at all — so the admin URLs on the public domain are crawlable.

**Fix.** Make the marker unforgeable — bind it to a server-only secret rather than a constant:

```ts
// module scope
const ADMIN_REWRITE_SECRET = process.env.ADMIN_REWRITE_SECRET ?? crypto.randomUUID()

// proxy.ts:41-43
request: { headers: new Headers({ [ADMIN_REWRITE_HEADER]: ADMIN_REWRITE_SECRET }) },

// proxy.ts:55
if (req.headers.get(ADMIN_REWRITE_HEADER) === ADMIN_REWRITE_SECRET) {
  return NextResponse.next()
}
```

Better still: move the public-domain `/admin` block **above** the marker check and have the marker carry the rewritten path so the second pass can verify it.

---

### S-2 · HIGH · `X-Forwarded-Host` is trusted with no allowlist, defeating the same control from the other direction

**File:** `proxy.ts:27-29`

```ts
const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || ''
const hostname = rawHost.split(':')[0].toLowerCase()
const isAdminDomain = hostname.startsWith('admin.')
```

`X-Forwarded-Host` is client-controllable. Presenting `admin.rayucode.com` routes the request into the admin branch, which rewrites it into `/admin/*` — serving the admin UI from the public domain, with no header forgery needed.

**Reproduced live**, same server:

```
GET /admin/users  -H "Host: rayucode.com" -H "X-Forwarded-Host: admin.rayucode.com"  → 200
GET /admin/users  -H "Host: rayucode.com" -H "X-Forwarded-Host: evil.com"            → 404
```

Note the second line: a non-`admin.` host is correctly *not* treated as admin. The bug is specifically that an **unauthenticated client can choose to be routed as the admin host**.

**Production impact is deployment-dependent and I could not fully confirm it** — no proxy config exists in this repo. If Cloudflare (or any upstream) **overwrites** `X-Forwarded-Host`, this is not exploitable in production. If it **appends or passes through** client-supplied values, it is exploitable today. **Verify your Cloudflare/origin configuration** — this is the deciding factor and it is outside this repo.

**Fix.** Validate the host against an explicit allowlist and treat anything unknown as the public domain:

```ts
const ALLOWED_HOSTS = new Set(['rayucode.com', 'www.rayucode.com', 'admin.rayucode.com'])
const hostname = rawHost.split(':')[0].toLowerCase()
const isAdminDomain = ALLOWED_HOSTS.has(hostname) && hostname.startsWith('admin.')
```

Prefer reading `x-forwarded-host` **only** when it is in the allowlist — never let an unknown value select a privileged branch.

---

### S-3 · MEDIUM · Open redirect: backslash-prefixed `?next=` escapes the origin check

**File:** `app/(main)/sign-in/page.tsx:72-78`

```ts
const getRedirectTarget = (defaultTarget: string) => {
  const next = search.get('next')
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next
  }
  return defaultTarget
}
```

The guard rejects `//evil.com` but not `/\evil.com`. Per the WHATWG URL spec, a backslash is a path separator equivalent to `/`, so `new URL('/\\evil.com', origin)` resolves to **`https://evil.com/`** — a different origin.

I traced the exact Next.js 16 code path this lands in:

1. `app-router-instance.js:185` — `const url = new URL(addBasePath(href), location.href)`
2. `app-router-instance.js:194` — `isExternalUrl: isExternalURL(url)` → `url.origin !== window.location.origin` → **true**
3. `router-reducer/reducers/navigate-reducer.js:10-11` — `if (isExternalUrl) return completeHardNavigation(...)`
4. `segment-cache/navigation.js:318` — `mpaNavigation: true` → `app-router.js:219` → **`location.assign(canonicalUrl)`**

Verified by simulation of that exact chain:

```
"/\evil.com"   → resolved https://evil.com/   → HARD NAVIGATION -> location.assign("https://evil.com/")
"/\/evil.com"  → resolved https://evil.com/   → HARD NAVIGATION -> location.assign("https://evil.com/")
"//evil.com"   → resolved https://evil.com/   → HARD NAVIGATION (blocked today by the startsWith('//') check)
"/%09/evil.com"→ resolved https://rayucode.com/… → SPA route (safe)
```

**Exploit:** `https://rayucode.com/sign-in?next=/\evil.com` — the user signs in normally and is silently redirected off-site. Because the redirect happens *after* a successful Google OAuth on the legitimate origin, it carries good trust: a phishing page reached this way is indistinguishable from a normal post-login hop.

**Fix.** Normalize before checking, and prefer a parsed comparison over string prefixes:

```ts
const getRedirectTarget = (defaultTarget: string) => {
  const next = search.get('next')
  if (!next) return defaultTarget
  try {
    const u = new URL(next, window.location.origin)
    if (u.origin !== window.location.origin) return defaultTarget
    return u.pathname + u.search + u.hash
  } catch {
    return defaultTarget
  }
}
```

**Also affected — same pattern, same fix:** `app/(main)/sign-in/page.tsx:138` and `:146` route to `getRedirectTarget('/')` and `getRedirectTarget(fallback)`, so the admin-domain path (`admin.rayucode.com/sign-in?next=/\evil.com`) has the identical redirect-after-login exposure.

---

### S-4 · LOW · No security headers site-wide, and a 30-day refresh token sits in `localStorage`

**Files:** `next.config.mjs:11-23`, `lib/useRayuToken.ts:32,49`, `app/admin/AdminProvider.tsx:54,71`

`next.config.mjs` sets headers **only** for `/install.:ext(sh|ps1)`. I confirmed via `curl -I` that a normal page — and the admin page reached through the S-1 bypass — carries **no** `Content-Security-Policy`, `Referrer-Policy`, `X-Frame-Options`, or `X-Content-Type-Options`.

This compounds with the token storage: the Rayu **access token and 30-day refresh token** are stored in `localStorage` as plain JSON (`lib/useRayuToken.ts:49`; same pattern for the admin session at `app/admin/AdminProvider.tsx:71`). Any XSS on the origin exfiltrates a 30-day credential, and there is no CSP to blunt an injected script.

The missing `Referrer-Policy` is concrete: the team invite link carries its token in the path (`/dashboard/team/<slug>/invite/<token>`), and `app/(main)/dashboard/team/[slug]/page.tsx` renders the join URL into the DOM. Any outbound link on that page without `rel="noreferrer"` sends the full path — token included — to a third party via the `Referer` header.

**Fix.** Add a global `headers()` block: `Content-Security-Policy`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. Longer term, move the refresh token to an `HttpOnly` cookie — `localStorage` is readable by any injected script by definition.

---

## Bug findings

### B-1 · MEDIUM · Stripe card checkout is silently unavailable to every email/password customer

**Files:** `app/(main)/billing/page.tsx:115-116`, `app/(main)/dashboard/page.tsx:170-171`, `app/(main)/dashboard/team/[slug]/page.tsx:89-90`

```tsx
const stripeEnabled = useStripeEnabled(status === 'authenticated' ? token : null)
const stripeReturn = useStripeReturnPoll(status === 'authenticated' ? token : null)
```

`status` here is **NextAuth's** `useSession().status`, returned unchanged from `lib/useRayuToken.ts:190`. An email/password user holds a valid Rayu token but **no NextAuth cookie** — I confirmed in the backend that `POST /auth/login` (`src/auth/auth.controller.ts:171-177` → `auth.service.ts:238-255`) returns bare tokens and sets no cookie.

The codebase already documents this exact trap. `app/(main)/dashboard/page.tsx:294-297`:

> *"an email/password user has one but no NextAuth cookie, so NextAuth's `unauthenticated` status must NOT gate this page."*

Line 170 of that same file does exactly what the comment forbids. With `status === 'unauthenticated'`, `useStripeEnabled(null)` returns early (`lib/stripeCheckout.ts:166`), `enabled` stays `null` — falsy — so `{stripeEnabled && (` never renders the button.

**Impact:** card checkout silently disappears on all three money surfaces — plan purchase (`billing/page.tsx:872`), credit top-up (`dashboard/page.tsx:860`), team top-up (`team/[slug]/page.tsx:669,779`). No error is shown; the button simply does not exist. `useStripeReturnPoll` is gated identically, so the return-from-Stripe confirmation is dead too — **a card payment that succeeds would look unpaid**.

**Fix.** Gate on the Rayu token, not NextAuth status, at all four call sites:

```tsx
const stripeEnabled = useStripeEnabled(token)
const stripeReturn = useStripeReturnPoll(token)
```

---

### B-2 · MEDIUM · `usd()` rounds every admin money value to whole dollars

**File:** `components/admin/ui.tsx:378-379`

```tsx
export const usd = (cents: number) =>
  `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
```

`maximumFractionDigits: 0` drops the cents. A $19.99 payment renders as **$20**; a $0.50 credit adjustment renders as **$0**. It has **53 call sites** across the admin panel, including revenue, margin, AI cost, average ticket, lifetime spend, and per-row payment amounts (`app/admin/(protected)/page.tsx:245-255`, `analytics/page.tsx:185-199`, `payments/page.tsx:275`, `users/page.tsx:452`, `organizations/[id]/page.tsx:385`).

The codebase already knows this is wrong — `app/admin/(protected)/invoices/page.tsx:49-55` adds a currency-aware `money(cents, currency)` helper with the comment: *"`usd()` from the admin helpers assumes dollars and rounds to whole units; an invoice register that did the same would misreport a non-USD row and hide cents."*

**Fix.** `maximumFractionDigits: 2` (and prefer the invoice page's `money()` helper for the register screens).

---

### B-3 · MEDIUM · `useRayuToken` can overwrite a fresh session with a stale one (no race guard)

**File:** `lib/useRayuToken.ts:118-165`

```tsx
useEffect(() => {
  void (async () => {
    const stored = readStoredSession()
    if (stored) {
      const fresh = await ensureFresh(stored)   // ← await: yields to the network
      if (fresh) { setToken(fresh.accessToken); setRayuSession(fresh); return }
    }
    if (status !== 'authenticated' || !session?.idToken) return
    const res = await fetch(apiUrl('/auth/oauth/google'), { ... })
    setToken(data.accessToken); setRayuSession(data)
  })()
}, [status, session, ensureFresh])
```

There is **no cancellation guard and no request-generation counter**. The effect re-runs whenever `status` or `session` changes identity, and each run starts a fresh async IIFE. The two branches can interleave:

1. Run A reads a stored session and `await`s `ensureFresh(stored)` (a network refresh).
2. `status` flips to `'authenticated'` → the effect re-runs → Run B completes the Google exchange and calls `setToken(data.accessToken)`.
3. Run A's refresh resolves → `setToken(fresh.accessToken)` — **overwriting the newer Google-issued token with the stale stored-session token.**

`refreshSession` also copies the *old* `user` object forward (`lib/useRayuToken.ts:79`), so `rayuSession.user` can end up describing the previous user.

**Impact:** on a browser holding a stale `rayu_session` that then signs in with Google, the app can end up authenticated as the previous user. That is a wrong-user / wrong-credential failure, not a cosmetic one.

**Fix.** Copy the pattern already used in `app/admin/StudioManagement.tsx:27-45`:

```tsx
const genRef = useRef(0)
useEffect(() => {
  const gen = ++genRef.current
  // before every setToken/setRayuSession:
  if (gen !== genRef.current) return
})
```

Apply the same guard to the proactive-refresh effect at `lib/useRayuToken.ts:169-188` (which can also double-fire a refresh, since the backend does not rotate refresh tokens on refresh).

---

### B-4a · MEDIUM · The billing page's initial load writes state after unmount and races the token

**File:** `app/(main)/billing/page.tsx:119-139`

```tsx
useEffect(() => {
  if (!token) return
  void (async () => {
    const [plansRes, historyRes] = await Promise.all([...])
    if (plansRes.ok) { setPlans(...) }
    if (historyRes.ok) { setHistory(...) }
    const entRes = await fetch(apiUrl('/me/entitlements'), { ... })
    if (entRes.ok) setMe(...)
  })()
}, [token])
```

There is **no `AbortController`** and **no cancelled flag** on this effect, even though the same page already has an `unmountedRef` for the invoice-chase chain (`app/(main)/billing/page.tsx:113,179,187,254-256`). Navigating away mid-flight therefore calls `setPlans` / `setHistory` / `setMe` on an unmounted component, and three requests are left in flight on every token change.

React 19 no longer warns on setState-after-unmount, so this fails silently. The sibling page `app/(main)/dashboard/page.tsx:208-210` has the same shape, and `app/(main)/plans/PlanCheckoutModal.tsx:114-124` shows the correct pattern (`AbortController` + cleanup).

**Fix:** add `const ac = new AbortController()` + `return () => ac.abort()`.

---

### B-4b · MEDIUM · The team page re-requests the billing-transfer preview on every `team` identity change

**File:** `app/(main)/dashboard/team/[slug]/page.tsx:139-149`

```tsx
useEffect(() => {
  ...
  void fetch(apiUrl(`/teams/${slug}/billing-transfer/preview`), { headers: authHeaders() })
    .then(async (res) => { ...; setTransferPreview((await res.json()) as BillingTransferPreview) })
    .catch(() => setTransferUnavailable(true))
}, [token, team, slug, authHeaders, transferUnavailable])
```

`team` is a **whole object** assigned by `load()` (`app/(main)/dashboard/team/[slug]/page.tsx:128` — `setTeam((await teamRes.json()) as TeamDetail)`), so it has a **new identity on every load**. `load` runs after every mutation (`await load()` at lines 166, 256) and after the Stripe return-poll, so this effect re-issues the preview request each time.

There is no `AbortController`, so an in-flight response can land after a newer one and overwrite `transferPreview` with a **stale plan/period snapshot**. `transferPreview` carries the `planTransferred` / `paygTransferred` credit figures shown to an org admin deciding whether to transfer billing — a stale number there is a money-adjacent display error.

**Fix:** depend on the primitive fields that actually matter (`team?.subscription?.status`, `team?.viewer.role`) rather than the `team` object, and add an `AbortController`.

---

### B-4 · LOW · Stray `}` in the committed billing page — a dead branch that hides the "pending poll" QR

**File:** `app/(main)/billing/page.tsx:699-700` (present in `HEAD`, commit `c3cae60`)

```jsx
      {/* QR state with pending poll */}
      }
      {khqr && pollStatus?.status === 'pending' && (
```

I parsed the file with the TypeScript compiler: **0 parse diagnostics** — the brace is swallowed as part of a `JsxExpression` whose `.expression` is `NONE`, so the file compiles and `tsc --noEmit` is clean (0 errors, verified). It is **not** a build break.

**What it actually does:** the preceding block `{khqr && !pollStatus?.status && (` opens at line 675 and is closed by the stray `}` at line 700. The intended `{khqr && pollStatus?.status === 'pending' && (` block at 701 is therefore parsed as a **sibling**, and the two are mutually exclusive on `pollStatus?.status` — so the visible behaviour happens to be correct today.

**Why it still matters:** the `}` at 700 silently *consumes* the `{khqr && !pollStatus?.status && (` condition. If someone edits the QR-state conditions, the stray brace will re-shape the render tree in a non-obvious way. It is a landmine in a money path.

**Fix.** Delete the stray `}` at line 700.

---

### B-5 · LOW · `ApiKeysManager` per-key usage fetch can reject unhandled; revoke ignores the response

**File:** `components/ApiKeysManager.tsx:90-97`, `:158-163`

```tsx
void Promise.all(keys.map(async (key) => {
  const res = await fetch(apiUrl(`/me/api-keys/${key.id}/usage?days=${usageDays}`), {...})
  return [key.id, res.ok ? await res.json() as KeyUsage : null] as const
})).then((rows) => { ... })
```

No `.catch()`. If any single per-key usage fetch rejects (network drop, non-JSON 200 body), the `Promise.all` rejects, the `.then` never runs, and the usage column silently keeps its previous value with no error surfaced. (Also an N+1 request pattern — N keys, N requests.)

Separately, `handleRevoke` (`:158-163`) `await`s the `DELETE` but never checks `res.ok` — a 403/500 still closes the modal and refreshes the list, showing the key as still present.

**Fix.** Add `.catch()`; check `res.ok` in `handleRevoke` and surface the error.

---

### B-6 · LOW · Plan price rendered with `.toFixed(0)`, losing cents

**Files:** `app/(main)/billing/page.tsx:774`, `lib/plans.ts:44`

```tsx
<span className="text-[0.85rem] opacity-70">${(p.priceCents / 100).toFixed(0)}/mo</span>
```

A $9.99 plan renders as **"$10/mo"** in the plan picker, while the checkout button and the KHQR amount show the true price. `lib/plans.ts:44` has the same pattern in `toPlanView` (currently unused — dead code).

Note that `lib/plans.ts:85-89` `formatPrice()` *is* correct (it keeps 2 decimals when needed), and `PlanCheckoutModal.tsx:88` correctly uses `.toFixed(2)`. Only the two sites above are wrong.

**Impact is display-only** — the charged amount is server-derived and correct.

---

### B-7a · MEDIUM · The admin password step has no rate limit or lockout

**File:** `rayu-backend/src/auth/auth.service.ts:349-377` (the `localAdminLogin` handler behind `POST /admin-login`)

```ts
const user = await this.users.findByEmail(email)
if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials')
const valid = await this.verifyPassword(password, user.passwordHash)
if (!valid) throw new UnauthorizedException('Invalid credentials')
```

There is no attempt counter, no lockout, and no IP throttle on the password check. A repo-wide search for `ThrottlerModule` / `ThrottlerGuard` / `@Throttle` in the backend returns **nothing** — the service has no global rate limiter.

This is a real gap because the second factor is only reached *after* the password succeeds: `twoFactor.startChallenge` (line 368) runs once the password verifies, so the 2FA's own protections do nothing to slow password guessing.

**What bounds the severity:** the second factor is well built once you get there. `admin-two-factor.service.ts` caps wrong guesses at `MAX_ATTEMPTS = 5` (line 23), rate-limits challenge creation to `RATE_LIMIT_MAX = 5` per 10 minutes per user (lines 25-26, to stop the service being used as a Telegram spam relay), stores only a salted SHA-256 hash of the 6-digit code, and compares with `timingSafeEqual` (imported line 1). The exposure is therefore specifically to **password** guessing against the admin email — and only bites in a deployment where 2FA delivery fails and the break-glass bypass (`TWO_FACTOR_BYPASS`, line 57) is in effect.

**Impact:** without 2FA, or with the break-glass bypass active, the admin password endpoint is brute-forceable without throttling. With 2FA healthy, an attacker can still make unlimited password guesses (the error message is uniform, so account existence does not leak) but cannot get past the second factor.

**Fix:** add a per-account and per-IP attempt counter with exponential backoff on `localAdminLogin` — the same in-memory-map pattern the 2FA service already uses — and a shared throttle on `/admin-login` and `/auth/login`.

---

### B-7b · LOW · The referral code can be dropped by a race between the sign-up page and the dashboard hook

**File:** `lib/useRayuToken.ts:141-160` vs `app/(main)/sign-up/page.tsx:120-146`

`useRayuToken` reads `REFERRAL_CODE_KEY` from localStorage and forwards it on the Google exchange, then removes the key. The sign-up page runs **its own** exchange against the same endpoint with the same body shape and also removes the key (`app/(main)/sign-up/page.tsx:141`).

**Correction to the earlier draft's claim:** `/sign-up` does **not** mount the `useRayuToken` hook (it imports only `RAYU_SESSION_KEY`, line 8) — so the two exchanges do not run *on the same page*. That removes the direct race.

The residual issue is narrower: a visitor who lands on `/sign-up` (the sign-up page's exchange consumes and clears the key) and is then redirected to a page that mounts `useRayuToken` (the dashboard) will find the key already gone, so the dashboard's Google exchange forwards **no** referral code. The comment at `lib/useRayuToken.ts:22-24` claims *"the sign-up page's own exchange never runs for that visitor"*, which is the assumption that breaks.

**Impact:** a referral code can be credited to nobody for a Google sign-up that passes through `/sign-up`. The charged amount is unaffected — this is attribution only.

**Fix:** keep the referral code until the exchange that actually used it has succeeded — e.g. clear it only after a confirmed 2xx, and have a single owner of the key.

---

### B-7c · LOW · The two layout-level JSON-LD blocks skip the `<` escape

**File:** `app/(main)/layout.tsx:65,74`

```tsx
const organizationJson = JSON.stringify(getOrganizationSchema())
// ...
<Script id="schema-org-organization" type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: organizationJson }} />
```

The model page gets this right — `app/(main)/models/[modelCode]/page.tsx:50` defines `safeJsonLd` (escaping `<` to `\u003c`) and uses it for both of its blocks. The two layout-level blocks do not.

**Impact: currently none.** Both schemas are static literals in `lib/structured-data.ts` and contain no `<`, so this is not exploitable today. It is one content change away from a JSON-LD injection — and because these are `type="application/ld+json"`, a `<` in the payload can break out of the script tag.

**Fix:** lift `safeJsonLd` into `lib/structured-data.ts` and use it for all four call sites.

---

### B-7 · LOW · The hero demo terminal keeps running after unmount

**File:** `app/(main)/components/HeroTerminal.tsx:134-194`

```tsx
const sleep = (ms: number) => new Promise<void>(r => { autoRef.current = setTimeout(r, ms) })
while (!userActiveRef.current) { await sleep(2200) ... }
```

The cleanup (`:196-198`) clears only the **most recent** timeout handle. `sleep()` reassigns `autoRef.current` on every call, so at unmount only the last timer is cancelled — the `while` loop continues and calls `setInput`/`setMessages` on an unmounted component. There is no `alive` flag, unlike the correctly-guarded `lib/stripeCheckout.ts:103` and `app/(main)/components/GithubStars.tsx:19`.

**Fix.** Add `let alive = true`, set it to `false` in the cleanup, and check it in the loop.

> The related claim that `handleSend` does not set `userActiveRef.current = true` is **not correct** — `handleKeyDown` (`:236`), the container's `onClick` (`:264`), `onChange` (`:423`) and `onFocus` (`:425`) all call `setUserActive(true)`, so the demo loop does stop when the user engages.

---

### B-8 · LOW · No `viewport` export, so the dark theme has no `themeColor`

**File:** `app/layout.tsx`

There is no `export const viewport` anywhere in the repo (verified by grep across `app/` and `components/`). Next.js falls back to a default viewport, so mobile browser chrome renders the light default against a dark page.

**Fix.** Add `export const viewport = { themeColor: [...] }` to the root layout.

---

## Verified clean

These were checked and are **not** issues — recorded so the next reviewer does not re-flag them.

- **No XSS.** All six `dangerouslySetInnerHTML` uses are safe: `app/layout.tsx:80` is a static theme bootstrap; `app/(main)/layout.tsx:74,79` are static `JSON.stringify`'d schema blobs; `app/(main)/page.tsx:130` is a static literal; `app/(main)/models/[modelCode]/page.tsx:53-54` uses `safeJsonLd` (line 50), which escapes `<` → `\u003c`. `react-markdown@10` is used **without** `rehype-raw` (so raw HTML is not parsed) and applies `defaultUrlTransform`, which blanks `javascript:` hrefs. `components/billing/InvoiceDocument.tsx` renders every invoice field as a JSX text child (React-escaped).
- **No price tampering.** The web app never sends an amount — only `{planCode, method, promoCode}`. The backend derives `amountCents` from the DB plan row (`rayu-backend/src/payments/payments.service.ts:662-697`) and whitelists `planCode` via `@IsIn(PLAN_CODES)`. Team top-ups are equally server-priced. Promo codes are validated server-side, including one-redemption-per-user.
- **No IDOR.** Team invite acceptance requires an authenticated session and an email match to the invited address (`rayu-backend/src/organizations/organizations.service.ts:505-525`); join links only create a *pending request* requiring admin approval. Invoice and payment-status reads are ownership-scoped server-side (`payments.service.ts:2057,3129,3181` → `ForbiddenException`).
- **Admin data is protected server-side.** `rayu-backend/src/admin/admin.module.ts:1471-1472` applies `@UseGuards(RayuAuthGuard, RolesGuard)` + `@Roles('admin','superadmin')`; `RolesGuard` (`src/auth/roles.guard.ts:26-33`) fails closed on a missing/unknown role. `localAdminLogin` also re-checks the role server-side (`auth.service.ts:364-366`) and the 2FA verify path re-checks it again (`:400-402`).
- **The client-side admin role check uses the server-returned role, not the localStorage copy.** `app/admin/AdminProvider.tsx:117-124` validates the token against `/me` and checks the role from that response; `isAdminRole` (`lib/adminSession.ts:12-14`) fails closed on anything but exactly `'admin'`/`'superadmin'`.
- **The device-code handoff is solid.** 32 bytes from `randomBytes`, only a SHA-256 digest persisted, 5-minute TTL, redemption by conditional delete so exactly one replica can claim it, and the code is bound to both the client surface (`cli`/`vscode`/`studio`) and the `state`.
- **The VS Code deep link is not an open redirect.** `lib/vscodeLogin.ts:32` hardcodes the extension id rather than taking it from the query — the comment explains exactly why. The CLI loopback target is constrained to `127.0.0.1`.
- **The Studio redirect is not an open redirect.** `lib/studioRedirect.ts:5-10` builds the target with a fixed origin and assigns only `.pathname`/`.search`; `app/api/studio-login/route.ts:35` validates `redirectUri` against an **exact-match** allowlist (`allowedRedirectUris()`, lines 11-17) and requires a 32-128 char alphanumeric `state`.
- **No server-side SSRF.** Every server-side `fetch` targets a fixed base URL from `lib/config.ts`; no user input is interpolated into a URL.
- **No command injection / no `eval`.** No `child_process`, `exec`, `execSync`, or `spawn` in `app/`, `components/`, `lib/`, or `scripts/`. The two `.exec(` hits are `RegExp.prototype.exec`.
- **No committed secret leak.** `.env` and `.env.local` contain live-looking values (`NEXTAUTH_SECRET`, a `GOCSPX-`-prefixed `GOOGLE_CLIENT_SECRET`) but **both are gitignored** (`.gitignore:7-8`, confirmed via `git check-ignore`), `.dockerignore` excludes them, and `git log --all -- .env` shows no history. Only `.env.example` is tracked. The risk is operational, not a repo leak: `.env` points at **production** endpoints, so local testing can silently hit real billing.
- **Tokens are never placed in a URL.** Every bearer token travels in an `Authorization` header; no `access_token=`/`?token=` appears in any query string.
- **The docs path-traversal candidate is not reachable.** `app/(main)/docs/getDocs.ts:50-56` joins a URL segment into a path, but `app/(main)/docs/[slug]/page.tsx:52-54` calls `notFound()` unless the slug is in the `getDocs()` allowlist, and `dynamicParams = false`.
- **`npx tsc --noEmit` is clean (0 errors)** and `eslint` reports no errors on the affected files. `npx jest` exists but was not run — these findings are code-path findings, not behavioural assertions.
- **The `useRayuToken` referral race is not present.** The prior draft claimed `/sign-up` and `useRayuToken` both race to consume the referral code. In fact **`app/(main)/sign-up/page.tsx` does not use the `useRayuToken` hook at all** — it imports only `RAYU_SESSION_KEY` (line 8) and runs its own exchange (`:120-146`). The hook is not mounted on that page, so there is no concurrent consumer.
- **The `app/(main)/sign-in/page.tsx` double-exchange is bounded.** Its effect depends on `search` (a `useSearchParams()` result, memoized on the underlying `searchParams` identity) and `referral`; the exchange fires again only if the preview resolves to a *valid* code, in which case forwarding the code is correct. This is a duplicate-request inefficiency, not a correctness bug.

---

## Corrections to the prior draft

An earlier `AUDIT-REPORT.md` (untracked, produced by a sub-agent that failed mid-run) was replaced by this document. Several of its claims did not survive verification and are **not** repeated as findings above:

| Prior claim | Verification result |
|---|---|
| "Stray `}` is a syntax error / breaks the build" | **Incorrect.** TypeScript parse diagnostics = 0; `tsc --noEmit` is clean. It is a dead branch, not a build break (reclassified as B-4, Low). |
| "Referral race between `/sign-up` and `useRayuToken`" | **Partly incorrect.** `/sign-up` never mounts the `useRayuToken` hook, so there is no concurrent consumer on one page. A narrower cross-page variant survives and is recorded as **B-7b**. |
| "`useRayuToken` race" (M-1) | **Correct in substance** — but for a *different* reason than stated. The prior draft implied the two branches race on every render; the real trigger is the effect re-running when `status`/`session` identity changes while an `await` is in flight. |
| "`handleSend` does not stop the demo loop" | **Incorrect.** `setUserActive(true)` is called from `handleKeyDown`, the container `onClick`, `onChange`, and `onFocus`. |
| "X-Forwarded-Host is unverified in production" | **Understated.** It reproduces locally against a production build; whether it reaches production depends on Cloudflare's header handling, which is the one thing this repo cannot tell you. |
| Severity ratings ("Stripe gate" as *High*) | Downgraded to Medium: it disables a payment *rail*, it does not corrupt money or leak data. |
| "No open redirect" | **Incorrect** — `?next=/\evil.com` escapes the `//` check (S-3). |

---

## Suggested priority

| # | Finding | Effort | Risk if fixed late |
|---|---|---|---|
| 1 | **S-1** forged admin-rewrite header | ~5 lines | Admin login form phishable from the main domain |
| 2 | **S-2** `X-Forwarded-Host` without allowlist | ~5 lines + infra check | Same, via a second vector; **verify Cloudflare config** |
| 3 | **S-3** open redirect via `?next=` | ~8 lines | Post-login redirect off-site; phishing credibility |
| 4 | **B-1** Stripe gate | 1 line × 4 sites | Card revenue unreachable for email/password users |
| 5 | **B-2** `usd()` rounding | 1 line | Admin revenue/margin figures misreported |
| 6 | **B-3** `useRayuToken` race | ~10 lines | Wrong-user session under a plausible flow |
| 7 | **B-7a** admin login rate limit | ~20 lines | Unthrottled admin password guessing |
| 8 | **S-4** security headers + token storage | ~15 lines | XSS blast radius; token leak via Referer |
| 9 | **B-4a**, **B-4b** unmount races | ~10 lines | Stale money-adjacent UI; wasted requests |
| 10 | **B-4**…**B-8**, **B-7b**, **B-7c** | small | Dead code, stale UI, silent failures, attribution loss |

**Total: 2 High, 7 Medium, 8 Low — 17 findings.** No Critical findings — nothing lets an unauthenticated attacker read or write protected *data*.

---

## Method note

Three review passes were run over the repo: a **security** pass (auth, session, middleware, API routes, server-side fetching), a **data-handling** pass (billing, API keys, teams, invoices, money formatting), and a **client-correctness** pass (React effects, races, forms, accessibility).

Findings were only written up after being **re-verified against the source or a running server**:

- **S-1, S-2** — reproduced live against a production build (`next start -p 3111`), with the server stopped afterward (PID 1223764; the other `next-server` processes on this box predate this audit and were left untouched).
- **S-3** — the URL parsing and Next.js navigation chain were traced through `node_modules/next/dist/esm/client/components/` and simulated exactly (`app-router-instance.js:185,194` → `navigate-reducer.js:10-11` → `navigation.js:318` → `app-router.js:219`).
- **B-1** — confirmed the backend sets no cookie for email/password login and that the hook's `status` is NextAuth's, not the Rayu session's.
- **B-3** — confirmed `useSession()`'s value is memoized on `[session, loading]`, so the effect genuinely re-runs on identity change with no cancellation in the hook.
- **B-4** — confirmed via the TypeScript AST that the stray brace parses as a `JsxExpression` with no expression, i.e. dead code, not a syntax error.
- **B-7** — corrected against `setUserActive` call sites rather than taken on faith.

Several initial hypotheses were **discarded** rather than reported: the docs path traversal, the Studio open redirect, the referral race, the `handleSend` demo-loop issue, and the "syntax error" classification.
