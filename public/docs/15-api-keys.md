# 15. API Keys & Credentials

Rayu can run in two modes, and each has its own credential:

| | **Rayu account (hosted)** | **Bring your own key (BYOK)** |
|---|---|---|
| What you sign in with | Google / email account (`/login` → browser device flow) | A provider API key (`/connect`) |
| Credential stored in | `~/.rayu/rayu-auth.json` (JWT + refresh token) | `~/.rayu/providers.json` |
| Where model traffic goes | Rayu's gateway (`gateway.rayucode.com`), then to the upstream provider | Directly to the provider's own API host |
| Billing | Plan credits + pay-as-you-go top-ups (`/billing`, `/usage`, `/topup`) | You pay the provider directly; Rayu charges nothing |
| Model list | Hosted catalog from your account | Whatever your key grants at that provider |

Both can be configured at once and switched between with `/model` (the
hosted login path and the `rayu` API-key provider are deliberately separate
providers so neither overwrites the other).

## The Rayu account token

`/login` opens a browser sign-in and stores the issued **JWT + refresh token**
in `~/.rayu/rayu-auth.json` (file mode `0600`, never logged). The CLI refreshes
it silently. `/logout` clears it.

Rayu account login is **on by default in published builds** (the build bakes
this in). To run without an account at all, set the opt-out:

```bash
USE_RAYU_OAUTH=false rayu   # no account login, no hosted provider UI
```

The endpoints the token talks to are baked into each release but overridable
for development or self-hosting:

| Variable | Default (published build) | Points at |
|----------|---------------------------|-----------|
| `RAYU_API_URL` | `https://api.rayucode.com/api` | rayu-backend (accounts, plans, entitlements) |
| `RAYU_GATEWAY_URL` | `https://gateway.rayucode.com` | rayu-gateway (hosted model traffic) |
| `RAYU_WEB_URL` | `https://rayucode.com` | sign-in pages, dashboard |
| `RAYU_STUDIO_URL` | `https://studio.rayucode.com` | Studio remote-control (Web Bridge) |

(From-source runs without a build-time config fall back to localhost instead.)

## Where BYOK keys live

- **Only in `~/.rayu/providers.json`** (created by `/connect` or by the env
  import below), always with file mode `0600` — readable only by your user.
- **Never in project files.** Don't paste keys into `RAYU.md`,
  `.rayu/settings.json`, or committed code. A `.env` you keep out of git is
  fine as a source for the import (below), but the working copy of the key
  ends up in `providers.json` anyway.
- You can hand-edit `providers.json` and restart Rayu, or point it elsewhere
  with `RAYU_AUTH_CONFIG_DIR` (separate auth/config profile).

## Environment variables: provider API keys

Rayu auto-imports provider keys from these env vars at startup — the **first**
match wins per provider, and an imported key is written into
`providers.json` (0600) so it no longer has to be in your environment. If a
`.env` file exists in your **current working directory**, it is loaded for
this import too (`loadDotEnv` reads only the cwd's `.env`, nothing above it).

| Provider (preset id) | Env var(s) |
|----------------------|-----------|
| Anthropic (`anthropic`) | `ANTHROPIC_API_KEY` |
| Rayu hosted API key (`rayu`) | `RAYU_API_KEY` (`rayu_sk_live_…`) |
| OpenAI (`openai`) | `OPENAI_API_KEY` |
| Google Gemini (`gemini`) | `GEMINI_API_KEY`, `GOOGLE_API_KEY` |
| NVIDIA NIM (`nvidia`) | `NVIDIA_API_KEY` |
| DeepSeek (`deepseek`) | `DEEPSEEK_API_KEY` |
| Kimi / Moonshot (`kimi-moonshot`) | `KIMI_API_KEY`, `MOONSHOT_API_KEY` |
| Kimi for Code (`kimi-for-code`) | `KIMI_FOR_CODE_API_KEY` |
| GLM — Z.ai (`glm`) | `ZAI_API_KEY`, `ZHIPUAI_API_KEY`, `GLM_API_KEY` |
| MiniMax (`minimax`) | `MINIMAX_API_KEY` |
| LongCat (`longcat`) | `LONGCAT_API_KEY` |
| Sakana (`fugu`) | `SAKANA_API_KEY` |
| Doubleword (`doubleword`) | `DOUBLE_WORD_API_KEY`, `DOUBLEWORD_API_KEY` |
| OpenRouter (`openrouter`) | `OPENROUTER_API_KEY` |
| xAI / Grok (`xai`) | `XAI_API_KEY` |
| Groq (`groq`) | `GROQ_API_KEY` |
| Fireworks (`fireworks`) | `FIREWORKS_API_KEY` |
| Together AI (`togetherai`) | `TOGETHER_API_KEY`, `TOGETHERAI_API_KEY` |
| Cerebras (`cerebras`) | `CEREBRAS_API_KEY` |
| Baseten (`baseten`) | `BASETEN_API_KEY` |
| DeepInfra (`deepinfra`) | `DEEPINFRA_API_KEY` |
| Hugging Face (`huggingface`) | `HF_TOKEN`, `HUGGINGFACE_API_KEY`, `HUGGING_FACE_HUB_TOKEN` |
| AWS Bedrock (`bedrock`) | `AWS_BEARER_TOKEN_BEDROCK` (+ `AWS_REGION` / `AWS_DEFAULT_REGION`, default `us-east-1`) |
| Azure / Foundry (`azure`) | `ANTHROPIC_FOUNDRY_API_KEY`, `AZURE_OPENAI_API_KEY` |
| Kiro (`kiro`) | `KIRO_API_KEY` |
| Ollama Cloud (`ollama-cloud`) | `OLLAMA_CLOUD_API_KEY` |
| Local Ollama (`ollama`, `local`) | no key; `OLLAMA_HOST` sets the server address |

Sign-in-based providers (GitHub Copilot, Login-with-Gemini, Kiro OAuth) use
OAuth instead of an env key; their tokens are also stored under the `0600`
auth files in the config home. Full provider list and setup walkthrough:
[Providers](./03-providers.md).

Misc behavior knobs: `RAYU_MULTI_KEY_PROVIDERS` (comma-separated ids to
treat as multi-key pools) and `RAYU_EXTERNAL_AGENTS=false` (kill-switch for
the external-agent orchestrator, in builds that ship it).

## Security: what Rayu promises about your keys

- **A provider's key is only ever sent to that provider's own host.** The
  single routing table (`providerRegistry`) sends each credential only to the
  endpoint configured for that provider; base URLs can never quietly redirect
  it elsewhere (URL-rewriting fetches re-validate the final host and follow
  redirects with `redirect: 'error'`).
- **Provider-specific headers are gated.** First-party-only headers are sent
  exclusively to the genuine first-party host, never to compatible endpoints.
- **Model ids from remote catalogs are sanitized**, so a hostile catalog
  entry cannot spoof routing to a different provider.
- **Secrets never leave the config home in plaintext elsewhere:** keys are not
  written into logs, diagnostics, or transcripts; the `0600` file modes are
  set on every write, and a corrupted/missing base URL on the hosted row is
  repaired on load rather than trusted.
- **The hosted path keeps provider keys off your machine entirely** — see the
  next section.

Treat any key like a password: create it with a spend limit where the
provider supports one, and revoke immediately if you think it leaked (the
`/connect` wizard also lets you remove a provider, which deletes its key).

## How hosted vs BYOK traffic differs

**BYOK:** every request goes straight from your machine to the provider's API
with your key. Rayu holds the key locally; the provider bills you directly;
there is no Rayu-side metering.

**Hosted (account login or `RAYU_API_KEY`):** requests go to
`rayu-gateway-rust` at Rayu, which authenticates your JWT/API key, checks your
plan and credit balance, then calls the upstream provider using **Rayu's own
provider keys** — your request is metered and billed in credits
(`/usage` shows consumption; limits are covered in
[Credits & limits](./19-credits-and-limits.md)). Your own provider keys are
never involved, and the response streams back through the gateway.

## Using a Rayu hosted API key programmatically

Hosted API keys (`rayu_sk_live_…`) are also usable directly from your own
code, CI, or any OpenAI/Anthropic-format SDK. Create keys on the
dashboard's API-keys page; per-key caps, model allowlists, and expiry are set
there. API access is a paid-plan feature — check `/billing` or
[Subscription plans](./18-subscription-plans.md).

Base URL: `https://gateway.rayucode.com` (your CLI resolves the same host from
`RAYU_GATEWAY_URL`). Auth works as `Authorization: Bearer rayu_sk_live_…` or
`x-api-key: rayu_sk_live_…`.

| Method | Path | Format | Description |
|--------|------|--------|-------------|
| POST | `/v1/chat/completions` | OpenAI | Chat completions (stream + non-stream) |
| POST | `/v1/messages` (also under `/anthropic/`) | Anthropic | Messages API |
| POST | `/v1/messages/count_tokens` | Anthropic | Token counting (free) |
| GET | `/v1/models` | OpenAI list | Models available to your plan/key (`?media=image`/`video` for generation catalogs) |
| GET | `/v1/credits` | Rayu | Balance and usage |

```bash
curl https://gateway.rayucode.com/v1/chat/completions \
  -H "Authorization: Bearer rayu_sk_live_..." \
  -H "Content-Type: application/json" \
  -d '{"model": "deepseek-v4-flash",
       "messages": [{"role": "user", "content": "Hello!"}],
       "stream": true}'
```

Responses carry credit headers (`x-rayu-credits-used`,
`x-rayu-credits-remaining`, `x-rayu-topup-balance`). Expect `401` for a
bad/revoked key, `403` for a model outside your plan or key allowlist, and
`429` when a period limit or per-key rate limit is hit (retry after
`Retry-After`).

## Related

- [Configuration](./05-configuration.md) — config home, settings files
- [Providers](./03-providers.md) — connecting any provider
- [Models](./04-models.md) — the model picker and catalog
- [Diagnostics & privacy](./09-diagnostics-privacy.md) — what Rayu records locally
