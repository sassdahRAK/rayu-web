/**
 * Provider and model-family logos, from Lobe Icons (MIT, @lobehub/icons-static-svg),
 * copied to public/brand. `mono` logos are single-colour marks drawn with
 * currentColor; they are rendered as a CSS mask so they follow the text colour
 * in both themes. The others keep their brand colours.
 */
export interface BrandLogo {
  src: string
  label: string
  mono: boolean
}

const B = (file: string, label: string, mono = false): BrandLogo => ({ src: `/brand/${file}.svg`, label, mono })

const OPENAI = B('openai', 'OpenAI', true)
const ANTHROPIC = B('anthropic', 'Anthropic', true)
const GEMINI = B('gemini-color', 'Google Gemini')
const DEEPSEEK = B('deepseek-color', 'DeepSeek')
const KIMI = B('kimi-color', 'Kimi', true)
const ZAI = B('zai', 'Z.ai', true)
const MINIMAX = B('minimax-color', 'MiniMax')
const QWEN = B('qwen-color', 'Qwen')
const META = B('meta-color', 'Meta')
const XAI = B('xai', 'xAI', true)
const LONGCAT = B('longcat-color', 'LongCat', true)

/** Exact provider ids used in the docs and the CLI. */
const BY_ID: Record<string, BrandLogo> = {
  openai: OPENAI,
  anthropic: ANTHROPIC,
  'claude-subscription': B('claude-color', 'Claude'),
  nvidia: B('nvidia-color', 'NVIDIA'),
  deepseek: DEEPSEEK,
  'kimi-moonshot': B('moonshot', 'Moonshot AI', true),
  'kimi-for-code': KIMI,
  glm: ZAI,
  minimax: MINIMAX,
  gemini: GEMINI,
  'gemini-login': B('google-color', 'Google'),
  'gemini-vertex': B('vertexai-color', 'Vertex AI'),
  ollama: B('ollama', 'Ollama', true),
  'ollama-cloud': B('ollama', 'Ollama', true),
  longcat: LONGCAT,
  fugu: B('sakana-color', 'Sakana AI'),
  openrouter: B('openrouter', 'OpenRouter', true),
  groq: B('groq', 'Groq', true),
  xai: XAI,
  huggingface: B('huggingface-color', 'Hugging Face'),
  fireworks: B('fireworks-color', 'Fireworks AI'),
  cerebras: B('cerebras-color', 'Cerebras', true),
  deepinfra: B('deepinfra-color', 'DeepInfra'),
  togetherai: B('together-color', 'Together AI'),
  bedrock: B('bedrock-color', 'Amazon Bedrock'),
  azure: B('azure-color', 'Azure OpenAI'),
  copilot: B('githubcopilot', 'GitHub Copilot', true),
  baseten: B('baseten', 'Baseten', true),
  kiro: B('kiro', 'Kiro', true),
}

/** Model families, matched against a model id or display name. Order matters: first match wins. */
const FAMILIES: [RegExp, BrandLogo][] = [
  [/\b(claude|opus|sonnet|haiku|fable)\b/i, ANTHROPIC],
  [/\b(gpt|o\d|codex|chatgpt)\b|gpt-oss/i, OPENAI],
  [/\b(gemini|gemma|imagen|veo)\b/i, GEMINI],
  [/deepseek/i, DEEPSEEK],
  [/\bkimi\b/i, KIMI],
  [/\bglm\b|zhipu|z\.ai/i, ZAI],
  [/minimax/i, MINIMAX],
  [/qwen/i, QWEN],
  [/llama|\bmeta\b|muse/i, META],
  [/grok/i, XAI],
  [/longcat/i, LONGCAT],
]

/** Logo for a provider id, a model id, or a model display name; null when unknown. */
export function brandLogo(key: string | null | undefined): BrandLogo | null {
  if (!key) return null
  const k = key.trim().toLowerCase()
  return BY_ID[k] ?? FAMILIES.find(([re]) => re.test(k))?.[1] ?? null
}
