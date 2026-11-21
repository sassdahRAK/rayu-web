# edge-canary

## Symptom

The site loads as bare, unstyled HTML. The browser console shows:

```
GET https://rayucode.com/_next/static/chunks/5898-21fd2b7a2682f869.js  → 403
Refused to execute script from '…' because its MIME type ('text/html') is not executable
Uncaught ChunkLoadError: Loading chunk 5898 failed.
```

No JavaScript runs, so nothing hydrates: no styles, no icons, no fonts, no
og-image. Every page still returns **HTTP 200**, which is why normal health
checks stay green.

## Root cause

Cloudflare answers the request at the edge with a **Managed Challenge** before
it ever reaches the container:

```
HTTP/2 403
content-type: text/html; charset=UTF-8
cf-mitigated: challenge
server: cloudflare
```

The body is the `Just a moment...` interstitial. A browser cannot solve that
interstitial for a **subresource** request, so the chunk fails permanently, not
temporarily.

The exemption on the apex is scoped to a handful of paths and does not include
static assets. Measured against production:

| Path | Result |
| --- | --- |
| `/docs`, `/docs/*` | 200 |
| `/install`, `/install.sh`, `/install.ps1` | 200 |
| `/cli-update.json` | 200 |
| `/_next/static/*` | **403 challenge** |
| `/favicon.ico`, `/robots.txt`, `*.png` | **403 challenge** |
| `/`, `/pricing`, `/api/*` | **403 challenge** |

## Why it is not an application bug

The same container, on the same zone, serves the same file correctly:

```
GET https://admin.rayucode.com/_next/static/chunks/5898-21fd2b7a2682f869.js
→ 200, application/javascript, 18 035 bytes   ← byte-identical to the local .next build

GET https://rayucode.com/_next/static/chunks/5898-21fd2b7a2682f869.js
→ 403, text/html, 5 524 bytes                 ← challenge page
```

Same origin, same image, same bytes available — only the apex hostname is
challenged. That also proves the file is present in the deployed build; a
missing asset would be a 404 from the origin, not a challenge from the edge.

`proxy.ts` independently corroborates this: its matcher already excludes
`_next/static`, `favicon.ico`, `robots.txt` and `*.png` from the NextAuth
middleware. Those are exactly the paths that are failing. If the request had
reached Next.js, those paths would have been served without touching auth — the
challenge is proof the request stopped at the edge.

## Fix

The apex exemption must cover subresources. Do it at the edge, not in the app.

### Preferred: custom WAF skip rule

Security → WAF → Custom rules → Create rule.

- **Expression** — match static subresources only:

  ```
  (http.request.uri.path matches "^/_next/static/")
  or (http.request.uri.path matches "^/_next/image")
  or (http.request.uri.path matches "^/favicon\.ico$")
  or (http.request.uri.path matches "^/robots\.txt$")
  or (http.request.uri.path matches "^/sitemap\.xml$")
  or (http.request.uri.path matches "^/manifest\.json$")
  or (http.request.uri.path matches "^/.*\.(png|jpg|jpeg|gif|webp|avif|svg|ico)$")
  or (http.request.uri.path matches "^/.*\.(woff|woff2|ttf|otf|eot)$")
  or (http.request.uri.path matches "^/.*\.(css|js|map)$")
  ```

- **Action** — `Skip`, with only *Managed Challenge* selected. Leave WAF
  signature blocking, rate limiting and bot protection in force; this rule must
  not weaken anything except the interactive challenge on inert files.

### Automated

```bash
# report only; exits 1 when broken
CLOUDFLARE_API_TOKEN=… npm run edge:check

# install the skip rule and verify from the public internet
CLOUDFLARE_API_TOKEN=… npm run edge:fix
```

The token needs **Zone → WAF → Edit** (or **Zone → Page Rules → Edit** for the
legacy fallback). A read-only token fails with
`10000: Authentication error`, which is the current state of the local
`CLOUDFLARE_API_TOKEN` — it can list zones but cannot modify rules.

### After changing anything

```bash
npm run edge:check                     # apex must pass
CANARY_BASE_URL=https://admin.rayucode.com CANARY_PAGE=/ npm run edge:check
```

## Prevention

`scripts/check-edge-canary.mjs` (CI job `edge-canary`) fetches the live page,
extracts the chunk and stylesheet URLs the HTML actually references, and
asserts a real JavaScript / CSS content-type with a non-empty, non-challenge
body. It fails on the current production state and passes on
`admin.rayucode.com`, so it distinguishes an edge misconfiguration from a broken
deploy instead of just going red.

The lesson worth keeping: an HTTP 200 on the page proves nothing about whether
the page works. Check the subresources, and check the MIME type, because a
challenge page is served as `text/html` with a 403 and that is exactly what a
browser refuses to execute.
