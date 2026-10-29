# 13. Image & Video Generation

Rayu ships two built-in tools — **`GenerateImage`** and **`GenerateVideo`** —
that let the agent create images from a text prompt, edit existing images, and
generate short videos. The agent uses them automatically when it needs a visual
(for example, assets for a frontend it is building) or when you ask for one.

## Backends

| Backend | How to get it |
|---------|---------------|
| **Rayu-hosted** (default when signed in) | Run `/login`. Requests go through the Rayu gateway under your account — **no provider API key needed**. Image models bill per image, video per second of generated video. |
| **NVIDIA** (BYO) | Reuses the `nvidia` key from `~/.rayu/providers.json` or `NVIDIA_API_KEY` (`/connect` → NVIDIA). Free hosted image models (FLUX, Stable Diffusion) plus Cosmos/SVD video via NVCF. |
| **Google Vertex AI** (BYO) | A configured Gemini / Vertex AI provider (OAuth / ADC + `GOOGLE_CLOUD_PROJECT`). Imagen 4 for images, Veo for video. See [Providers](./03-providers.md). |
| **fal.ai** (BYO) | `FAL_KEY` — Kling video models. |

When you are signed in, hosted models are the default; when you also have a BYO
key configured, that backend is preferred unless you explicitly pick a hosted
model. The tools are hidden when neither is available — a signed-out user with
no key cannot generate media. Image/video generation is a **paid-plan feature**
with a soft gate: Free users still see the commands and get an upgrade notice
rather than a missing command.

## Commands you can use

```
/generate-image <prompt>            generate an image straight from the prompt
/image-editor <prompt>              edit an existing image (it asks for the path)
/image-video <prompt>               generate a short video
/model_image_generation             browse / pick the active image model
/model_video_generation             browse / pick the active video model
```

## How image generation works

1. The right backend is chosen automatically (hosted, or a BYO backend that has
   credentials).
2. The result is **saved to disk** (default `./generated-image-<timestamp>.<ext>`,
   always inside the working directory) so generated assets can be referenced
   from code.
3. The image is returned to the model **inline** so it can see what it made.
4. It is **displayed in your terminal** as truecolor half-block art (any
   24-bit/256-color terminal); otherwise the path is printed instead.

### Parameters

| Param | Description |
|-------|-------------|
| `prompt` (required) | Text description of the image, or the edit to make. |
| `output_path` | Where to save the image (inside the working directory). |
| `model` | Image model id (see below). |
| `width` / `height` | Dimensions (FLUX models). |
| `aspect_ratio` | e.g. `1:1`, `16:9` (Stable Diffusion models). |
| `steps`, `cfg_scale`, `seed`, `negative_prompt` | Sampling controls. |
| `input_image` | Path to an existing image to **edit** (or animate). Routed to an edit-capable model. |

### Image models

The model list is **not** baked into the CLI. It comes from the Rayu media-model
catalog at runtime (`GET /v1/models?media=all` on the gateway, backed by the
admin-managed `media_models` table), so a model added in the dashboard shows up
in `/model_image_generation` without a CLI update. Run
`/model_image_generation` to see exactly what your account can use.

When you are signed out (or `USE_RAYU_OAUTH=false`), the CLI falls back to a
frozen built-in list so BYOK generation keeps working offline:

| Model id | Use |
|----------|-----|
| `black-forest-labs/flux.1-schnell` | **Default** — fast text→image |
| `black-forest-labs/flux.1-dev` | Higher-quality text→image |
| `stabilityai/stable-diffusion-3.5-large` | High-quality, `aspect_ratio`/`negative_prompt` |
| `black-forest-labs/flux.1-kontext-dev` | Image **editing** (used automatically with `input_image`) |
| `imagen-4.0-generate-001` / `-fast-` / `-ultra-` | Vertex **Imagen 4** (when a Vertex provider is configured) |
| `imagen-3.0-capability-001` | Vertex image **editing** (`input_image` on the Vertex backend) |

## Video generation (`GenerateVideo`)

`GenerateVideo` creates a short video from a text prompt, or animates a
reference image (`input_image` — a local PNG/JPEG/WebP path or an `https://`
URL, on image2video-capable models only). Generation takes about 1–2 minutes;
the tool waits and polls automatically, then saves the MP4 inside the working
directory (default `./generated-video-<timestamp>.mp4`).

| Param | Description |
|-------|-------------|
| `prompt` (required) | What to generate or the motion to apply. |
| `input_image` | Reference image to animate (image-to-video models). |
| `output_path` | Where to save the MP4 (inside the working directory). |
| `model` | Video model id from the catalog (`/model_video_generation`). |
| `num_frames` / `fps` | Map to the generated duration (1–30 s). Hosted video bills by the **actual** duration. |
| `width` / `height` / `aspect_ratio` | Resolution / ratio tiers of the chosen model. |
| `seed`, `negative_prompt`, `cfg_scale`, `motion_bucket_id` | Sampling / motion controls where the model supports them. |

BYO video models in the offline fallback catalog:

| Model id | Use |
|----------|-----|
| `nvidia/cosmos-predict1-5b` | **Default (NVIDIA)** — text→video and image→video |
| `nvidia/cosmos3-nano` | Lightweight, faster text→video |
| `nvidia/cosmos-transfer1-7b` | Video style transfer |
| `nvidia/cosmos-1.0-7b-diffusion-text2world` | Legacy text2world |
| `stabilityai/stable-video-diffusion` | Image→video (SVD) |
| `fal-ai/kling-video/v2.1/standard/text-to-video` / `image-to-video` | Kling via fal.ai (`FAL_KEY`) |
| `veo-3.1-generate-001` / `veo-3.1-fast-generate-001` | **Vertex Veo 3.1** — text & image→video |

Hosted accounts get the Rayu catalog's video entries instead — again,
`/model_video_generation` is the live list for your account.

## Cost notes

- Hosted images bill **per image**; hosted video bills **per second** of
  generated video, and the result reports the actual billed duration.
- With BYO keys, the generation cost is whatever your NVIDIA / fal.ai / Vertex
  account charges — Rayu does not meter it.

Next: [Building Binaries →](./14-binaries.md)
