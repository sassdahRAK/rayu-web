# 15. API Keys & Credentials

Rayu reaches models in one of two ways, and each has its own credential:

| | **Rayu hosted** | **Bring your own key (BYOK)** |
|---|---|---|
| What you use | A Rayu account sign-in (`/login`) or a Rayu API key | A provider API key (`/connect`) |
| Where requests go | Rayu's hosted service, which forwards them to the model provider | Directly to the provider's own API host |
| Billing | Plan credits and pay-as-you-go top-ups (`/billing`, `/usage`, `/topup`) | You pay the provider directly; Rayu charges nothing |
| Model list | The hosted catalog available to your account or key | Whatever your key grants at that provider |

Both can be configured at once and switched between with `/model`.

## Creating and storing a Rayu API key

Create Rayu API keys on the dashboard's API-keys page. When you create one you
can give it a name and, where available, a spend cap, a model allowlist, and an
expiry date. API access is available on the **Pro, Plus, and Max** plans — it
is off on Free and Basic — see
[Subscription plans](./18-subscription-plans.md).

Store a key the way you would store a password:

- Keep it out of project files, `RAYU.md`, `.rayu/settings.json`, and anything
  you commit. Use a secret manager or an untracked `.env` for your own scripts.
- Rayu stores credentials in your user config directory (`~/.rayu`) with
  owner-only permissions; keys are never written to chat transcripts.
- Revoke a key immediately from the dashboard if you think it leaked, then
  create a replacement. Removing a provider from `/connect` also deletes its
  stored key.

## Entering keys in the CLI

- **Rayu account** — run `/login` and complete the browser sign-in. Hosted
  models then appear in `/model` with no key to manage.
- **Rayu API key** — choose the Rayu hosted option during first-run setup, or
  run `/connect` and pick the Rayu hosted provider. This suits headless and CI
  use where a browser is not available.
- **A provider key** — run `/connect`, choose the provider, and paste its key.
  Rayu fetches the provider's model list and opens the picker.

A Rayu sign-in and a Rayu API key are alternatives for the same hosted catalog;
use one or the other. See [Providers](./03-providers.md) for the full list of
providers and [Configuration](./05-configuration.md) for settings.

## Entering keys in the VS Code extension

The extension uses the same Rayu account and provider setup as the CLI.

- Use **RayuCode: Sign In** (or the panel's sign-in prompt) for hosted models.
- Use **Provider setup** in the sidebar, or `/connect` in the composer, to add a
  provider key.
- **RayuCode: Sign Out** forgets the account credential in the editor.

## Hosted vs BYOK billing

- **Hosted** requests are metered in credits. `/usage` shows consumption,
  `/billing` opens your plan, and limits are covered in
  [Credits & limits](./19-credits-and-limits.md).
- **BYOK** requests go straight from your machine to the provider with your key.
  The provider bills you directly and Rayu does not meter or charge the request.

## Programmatic API

Rayu API keys also work from your own code, CI, or any OpenAI- or
Anthropic-format SDK. Programmatic access is included with the Pro, Plus, and
Max plans. The public base URL is:

```text
https://api.rayucode.com
```

Authenticate with `Authorization: Bearer <your-rayu-api-key>`.

| Method | Path | Format | Description |
|--------|------|--------|-------------|
| POST | `/v1/chat/completions` | OpenAI | Chat completions (streaming and non-streaming) |
| POST | `/v1/messages` | Anthropic | Messages API |
| POST | `/v1/messages/count_tokens` | Anthropic | Token counting |
| GET | `/v1/models` | OpenAI list | Models available to your plan or key |

```bash
curl https://api.rayucode.com/v1/chat/completions \
  -H "Authorization: Bearer <your-rayu-api-key>" \
  -H "Content-Type: application/json" \
  -d '{"model": "deepseek-v4-flash",
       "messages": [{"role": "user", "content": "Hello!"}],
       "stream": true}'
```

A bad or revoked key returns `401`; a model outside your plan or key allowlist
returns `403`; a period limit or per-key rate limit returns `429` (retry after
`Retry-After`).

## Related

- [Configuration](./05-configuration.md) — config home and settings
- [Providers](./03-providers.md) — connecting any provider
- [Models](./04-models.md) — the model picker and catalog
- [Subscription plans](./18-subscription-plans.md) — hosted access and which plans include API access
