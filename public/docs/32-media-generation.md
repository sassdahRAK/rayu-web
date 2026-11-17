# 32. Image & video generation

Rayu can create and edit images and generate short videos on request. Both run
on Rayu-hosted media models through the Rayu gateway: no provider key is
involved, and usage is billed in Rayu credits. The same commands and tools work
in the terminal and in the [RayuCode VS Code extension](./17-vscode-extension.md).

To use them you need a Rayu credential — sign in with `/login`, or configure a
Rayu API key with `/connect`.

## Hosted media & credits

Image and video generation are **Rayu-hosted only**. A configured Anthropic,
OpenAI, Gemini, or other chat provider does not enable them; there is no
bring-your-own media backend to point at your own account.

| Media | Commands | Tool | Billing unit |
|---|---|---|---|
| Images (generate/edit) | `/generate-image`, `/image-editor` | `GenerateImage` | per generated image |
| Video | `/image-video` | `GenerateVideo` | per second of generated video |

Both features are paid-plan features, and both can also be paid for from a
funded pay-as-you-go balance. On a plan that does not grant them, the commands
stay visible and return an upgrade notice instead of disappearing. See
[Subscription plans](./18-subscription-plans.md) → "Feature access by plan".

Current prices are set per model on the server. Do not expect a rate in these
docs: see [Credits and limits](./19-credits-and-limits.md) and
[How token credit charge works](./20-how-token-credit-charge.md).

## Generate an image

Pass a prompt to `/generate-image` and Rayu generates the image for you:

```bash
/generate-image a watercolor fox reading a book under a streetlamp
```

The result is saved inside your working directory as
`./generated-image-<timestamp>.png` (the extension matches the format the model
returned) and is displayed inline when your terminal supports images. The agent
also sees the image and can use it in later work.

Run `/generate-image` with no prompt and Rayu asks what to create. You can also
just ask for an image in plain language — "draw a hero banner for this page" —
and the agent calls the `GenerateImage` tool itself.

## Edit an image

`/image-editor` applies a change to an existing image:

```bash
/image-editor turn the sky in ./assets/hero.png into a sunset
```

Editing requires an **edit-capable** hosted model. The result is a new file; the
input image is never modified. `input_image` accepts a local path or an
`https://` URL — plain `http://` is refused. If the remembered model can only
generate (not edit), Rayu refuses the request and tells you to pick an edit
model with `/model_image_generation`.

An edit is billed as one image, exactly like a fresh generation.

## Animate an image

`/image-video` generates a short clip from a prompt:

```bash
/image-video a paper boat drifting down a rainy street at dusk
```

Give it an image and it animates that instead (image-to-video):

```bash
/image-video animate ./assets/hero.png so the clouds drift slowly
```

A reference image only works with a model whose catalog entry advertises
image-to-video. Duration comes from `num_frames` and `fps`, clamped to the
model's published limit (or 2–30 seconds when its entry publishes none).

Hosted models are sold as **one resolution tier each** — for example separate
480P, 720P, and 1080P entries with different prices. To get another resolution,
pick that tier's model in `/model_video_generation`; `width` and `height` only
select the aspect ratio and do not upscale the tier.

Video generation is one blocking request that typically takes 1–2 minutes (the
client gives up after roughly 16 minutes). The MP4 is saved as
`./generated-video-<timestamp>.mp4`, and a first-frame preview is returned so
the agent can see the result.

## Choose media models

Both pickers read the **server-owned** Rayu media catalog, so models the admin
adds, renames, or reorders appear without a CLI update:

| Command | Sets the model for |
|---|---|
| `/model_image_generation` | `/generate-image` and `/image-editor` |
| `/model_video_generation` | `/image-video` |

Each picker offers **Default (auto)** plus the hosted models your account can
use, in the admin's order. Default is capability-aware: a generation uses a
generate model, an edit uses an edit model, text-to-video uses a text2video
model, and a reference image uses an image2video model. Your choice is
remembered across sessions. If that model is later removed or withdrawn from
your plan, Rayu falls back to a usable hosted default instead of failing.

Model ids and prices are server-owned. List them with the pickers rather than
guessing an id; an unknown id is rejected with the available list.

## Let the agent do it (tools)

The commands above are thin wrappers over two tools. The agent can call them
directly, and you can steer the call with ordinary language. `GenerateImage`
arguments:

| Argument | Meaning |
|---|---|
| `prompt` | Required. What to generate, or the edit to make. |
| `output_path` | Where to save the file, inside the working directory. |
| `model` | Catalog model id (see `/model_image_generation`). |
| `width`, `height`, `aspect_ratio` | Output size, e.g. `16:9`. |
| `steps`, `cfg_scale`, `seed`, `negative_prompt` | Sampling controls. |
| `input_image` | Local path or `https://` URL to edit. |

`GenerateVideo` takes `prompt`, `output_path`, `model`, `num_frames`, `fps`,
`width`, `height`, `aspect_ratio`, `seed`, `negative_prompt`, and `input_image`
(to animate a reference image). Defaults are
`./generated-image-<timestamp>.<ext>` and
`./generated-video-<timestamp>.mp4`; `output_path` must stay inside the working
directory. Hosted image models render at least 768×768 total pixels, so a
smaller or very wide request is scaled up while keeping its aspect ratio.

## Billing notes

- **Images** are billed per generated image; an edit counts as one.
- **Video** is billed per second of the video the gateway actually produced.
  That can differ from the requested duration, so the tool result reports the
  billed seconds rather than the frame maths.
- The gateway is the authoritative meter: it reserves and settles the charge.
  The locally shown counter is only an approximation and is not a billing
  record.
- A request that fails before the model produces output is not charged. A
  client-side timeout can still be billed if the render completed server-side,
  and the CLI warns you when that is possible. Check
  [Credits and limits](./19-credits-and-limits.md) for balances and history.

## See also

- [Credits and limits](./19-credits-and-limits.md) — balances, caps, and usage
- [How token credit charge works](./20-how-token-credit-charge.md) — how charges settle
- [Subscription plans](./18-subscription-plans.md) — which plans include media
- [Slash commands](./07-slash-commands.md) — the full command reference
- [Providers](./03-providers.md) — why provider keys do not enable media
- [VS Code extension](./17-vscode-extension.md) — the same engine in the editor
