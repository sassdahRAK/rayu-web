/**
 * One place that renders a model's API request example in the three languages
 * the docs and the model pages offer: Python (OpenAI SDK), Node.js (OpenAI SDK)
 * and cURL.
 *
 * Shared so the marketing pages and the docs cannot drift: both name the same
 * base URL, the same auth header and the same model id. It is pure and
 * client-safe, so a client component can import it.
 */

/** Public hosted-model gateway. Model traffic never goes to the accounts API. */
export const MODEL_API_BASE_URL = (
  process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL ?? 'https://gateway.rayucode.com'
).replace(/\/+$/, '')

export type SnippetLang = 'python' | 'node' | 'curl'

export interface ApiSnippet {
  lang: SnippetLang
  /** Tab label. */
  label: string
  code: string
}

const LABELS: Record<SnippetLang, string> = {
  python: 'Python',
  node: 'Node.js',
  curl: 'cURL',
}

/**
 * The model id is interpolated into a double-quoted JSON string and a Python /
 * TypeScript string literal. A catalog id is `[a-z0-9._-]`, so this only guards
 * against a future id gaining a quote or backslash.
 */
function safeId(modelId: string): string {
  return modelId.replace(/[^A-Za-z0-9._:-]/g, '')
}

/** The three request examples for one model, always in the same order. */
export function buildModelApiSnippets(modelId: string, baseUrl = MODEL_API_BASE_URL): ApiSnippet[] {
  const id = safeId(modelId)
  const base = baseUrl.replace(/\/+$/, '')

  return [
    {
      lang: 'python',
      label: LABELS.python,
      code: `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["RAYU_API_KEY"],
    base_url="${base}/v1",
)

response = client.chat.completions.create(
    model="${id}",
    messages=[{"role": "user", "content": "Hello!"}],
)
print(response.choices[0].message.content)`,
    },
    {
      lang: 'node',
      label: LABELS.node,
      code: `import OpenAI from "openai"

const client = new OpenAI({
  apiKey: process.env.RAYU_API_KEY,
  baseURL: "${base}/v1",
})

const response = await client.chat.completions.create({
  model: "${id}",
  messages: [{ role: "user", content: "Hello!" }],
})
console.log(response.choices[0]?.message?.content)`,
    },
    {
      lang: 'curl',
      label: LABELS.curl,
      code: `curl ${base}/v1/chat/completions \\
  -H "Authorization: Bearer $RAYU_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${id}","messages":[{"role":"user","content":"Hello!"}]}'`,
    },
  ]
}
