# 4. Models

Rayu can have several providers connected at once; this page is about choosing
which model answers — for the main session, for subagents, and for media
generation.

## Selecting a model: `/model`

In a session:

```
/model
```

Whenever the active provider is **anything other than first-party Anthropic**
(that includes the Rayu hosted provider and every OpenAI-compatible, Bedrock,
Vertex, … connection), this opens a **searchable picker**:

- **Type to filter** — matches against both the **model id** and the
  **provider** (e.g. `llama`, `deepseek`, or `nvidia deepseek` to narrow by
  both).
- **↑ / ↓** move, **Enter** selects, **Esc** cancels.
- The list aggregates models from **all connected providers** (the Rayu hosted
  catalog pinned at the top when you are signed in), so with many providers you
  can find a model fast instead of scrolling.

Selecting a model from another provider switches the active provider to match.
The choice persists across restarts.

Shortcuts:

```
/model deepseek-chat        # set directly without opening the picker
/model sonnet               # or an alias (below)
/model show                 # just print the current model and exit
```

```bash
rayu --model deepseek-chat  # or at launch
```

**Aliases.** For Claude-family models Rayu understands shorthand names:
`sonnet`, `opus`, `haiku`, `best`, `opusplan`, and the `opus[1m]` /
`sonnet[1m]` long-context variants. On hosted and other providers the picker
shows plain model ids instead.

## The hosted model catalog

When you are signed in, hosted models come from **Rayu's live catalog** — the
model list, display names, descriptions, capabilities and context windows are
all served by the backend and refreshed when you open `/model`, so a model the
admin adds or renames shows up without any CLI update. The authoritative list
is at <https://rayucode.com/models>; the catalog **may change at any time**.
Your plan determines which models you can use — see
[Subscription plans](./18-subscription-plans.md).

For orientation, the shipped seed catalog looks like this (defaults; admins
tune it live, so the picker and the website are what actually count):

| Model id | Label | Context | Thinking | Images |
|----------|-------|---------|----------|--------|
| `deepseek-v4-flash` | DeepSeek V4 Flash | 1M | yes | no |
| `deepseek-v4-pro` | DeepSeek V4 Pro | 1M | yes | no |
| `longcat-2` | LongCat 2.0 | 1M | yes | no |
| `glm-5.2` | GLM-5.2 (Ollama Cloud) | 1M | yes | no |
| `kimi-k2.7` | Kimi K2.7 Code (Ollama Cloud) | 256K | yes | no |
| `qwen3.5-397b` | Qwen3.5 397B (Ollama Cloud) | 256K | yes | no |
| `qwen3.5-122b` | Qwen3.5 122B (Ollama Cloud) | 256K | yes | no |
| `gpt-oss-120b` | GPT-OSS 120B (Ollama Cloud) | 128K | yes | no |
| `minimax-m3` | MiniMax M3 (Ollama Cloud) | 128K | yes | no |
| `llama-4` | Llama 4 (Ollama Cloud) | 128K | no | yes |

Credit rates per model live in [Subscription plans](./18-subscription-plans.md).

## BYOK catalogs

For OpenAI-compatible providers, Rayu fetches the catalog from
`GET {baseURL}/models` and caches it (per provider) in `providers.json` under
`fetchedModels`. It refreshes in the background at startup and after you enter
a key in `/connect`.

## Choose a chat model

Pick instruction/chat models. Non-chat models (base, code-completion,
embedding, OCR) will fail with `404` on the chat endpoint. Examples:

| Use | Avoid |
|-----|-------|
| `meta/llama-3.3-70b-instruct` | `google/codegemma-7b` |
| `deepseek-chat`, `deepseek-reasoner` | `*-embedding`, `bge-*` |
| `deepseek-ai/deepseek-v4-pro` | `*-ocr`, `deplot`, `*-parse` |
| `kimi-k2-*`, `qwen3-*-instruct` | `starcoder2-*`, `*-rerank`, `*-guard` |

Rayu skips non-chat ids when auto-picking a default model.

### Vision (image) models

Pasted images and images returned by tools are sent to the provider, so any
**vision-capable** model can see them (the hosted catalog publishes which ones
do; sending an image to a text-only model fails with a clear error). On BYOK
providers you can correct a model's image support per id in `providers.json`
(`modelSupportsImage`) or through `/connect` for a custom provider.

### Reasoning models

Models that emit hidden reasoning (DeepSeek's `reasoning_content`, MiniMax/GLM
native thinking, Qwen/`gpt-oss`, o-series) surface their thinking as a separate
block. Reasoning is spent from the same output budget, so give them room.
OpenAI `o1`/`o3`/`o4`/`gpt-5` are handled automatically
(`max_completion_tokens`, no `temperature`).

## Per-agent model routing

The main model answers you; Rayu also spawns **subagents** (background
workers, reviewers, the orchestrator's delegates). You can route them
elsewhere:

- **`/subagent_models [AGENT]`** — set the model for **all** spawned agents, or
  for one named agent (`/model_subagent` and `/subagent_model` remain aliases;
  `/subagent_models show` lists current choices, `/subagent_models default`
  resets). By default each agent uses its built-in model. This is a paid-plan
  feature — Free users get an upgrade notice.
- **`/webfetch_model`** — set the model that summarizes pages fetched with
  WebFetch (defaults to the active provider's model).

When you pick a subagent model from another provider, the selection **pins
that provider to the model**: subagents then talk directly to their provider
while your main session talks to its own — multiple providers in one session,
concurrently. You never type the prefix yourself; the picker encodes it, and
`/subagent_models show` displays it as `model · provider`.

## Media models

Image and video generation have their own model pickers, separate from the
chat model:

- **`/model_image_generation`** — the model for image generation/editing
  (default: NVIDIA; can point at Vertex Imagen or other registered models).
- **`/model_video_generation`** — the model for video generation (default:
  NVIDIA/fal, Vertex, or Rayu-hosted).

See [Image & Video Generation](./13-image-generation.md).

## Context windows

Each model's context window is **model-aware**, not a fixed 200k. Resolution
order for a BYOK OpenAI-compatible model:

1. **`RAYU_CONTEXT_TOKENS`** env var (overrides everything).
2. **Per-model config** override — `providers[].modelContextWindows["model-id"]`.
3. **Known-model table** — built-in defaults, e.g.:
   - Gemini 1.5/2/2.5/3.x, GPT-4.1, Nemotron Ultra, GLM-5.2, MiniMax-M3, Fugu → 1,000,000
   - Kimi K2.5/K2.6/Thinking, Qwen3-coder/next, Jamba, Step-3.7 → 256,000
   - Claude (any), MiniMax-M2.x, GLM-4.6/4.7/5 → 200,000
   - `deepseek-chat` / `deepseek-reasoner` / `deepseek-v3` / `kimi-k2` (K2 0711) / `moonshot` → 131,072
   - `llama-3.x`/`llama-4`, `nemotron`, `qwen2/3`, `gemma-2/3/4` → 131,072
   - `mistral`/`mixtral`/`ministral`/`codestral`/`devstral` → 131,072
   - `glm-4.5`, `gpt-oss`, `phi-3/4`, `command-r` → 131,072
   - `gpt-4o`, `gpt-5`, `o1`/`o3`/`o4` → 128,000
4. **Per-provider default** — `providers[].contextWindow`.
5. Otherwise falls back to 200,000 **and logs an `issue` diagnostic**
   (`rayu_context.unknown_model`) so you can see which models need a value.

Provider `/models` endpoints generally do **not** report context length, so the
table + overrides are the source of truth. **Hosted models are the exception:**
their windows come from Rayu's live catalog (the table above) and always win
over the built-in guesses.

The resolved window drives the on-screen context indicator, auto-compact
thresholds, and token budgeting — watch it with `/context`.

### Setting a context window explicitly

Per session (any model):

```bash
RAYU_CONTEXT_TOKENS=1000000 rayu
```

Per model, in `~/.rayu/providers.json` (under the relevant provider):

```json
{
  "id": "deepseek",
  "kind": "openai-compatible",
  "baseURL": "https://api.deepseek.com/v1",
  "modelContextWindows": { "deepseek-chat": 131072 }
}
```

Per provider default (applies to all that provider's models without a specific
value): add `"contextWindow": 200000` to the provider object.

Next: [Configuration →](./05-configuration.md)
