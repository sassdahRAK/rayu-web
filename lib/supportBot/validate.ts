/**
 * Request validation and client-IP extraction for the support chat route.
 * Plain TypeScript so it is reusable outside the Next.js request lifecycle.
 */

import { z } from 'zod'
import { forwardedClientIp } from '../server/requestProtection'
import type { ZodType } from 'zod'
import type { ChatMessage } from './prompt'

const MAX_MESSAGES = 12
const MAX_MESSAGE_CHARS = 2000
const MAX_TOTAL_CHARS = 8000

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(MAX_MESSAGE_CHARS),
})

/**
 * `{ messages }` with 1–12 user/assistant turns, each 1–2000 chars,
 * ≤ 8000 chars in total, and the last turn from the user.
 */
export const ChatRequestSchema: ZodType<{ messages: ChatMessage[] }> = z
  .object({
    messages: z.array(MessageSchema).min(1).max(MAX_MESSAGES),
  })
  .superRefine((value, ctx) => {
    const total = value.messages.reduce((sum, message) => sum + message.content.length, 0)
    if (total > MAX_TOTAL_CHARS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['messages'],
        message: `Conversation is longer than ${MAX_TOTAL_CHARS} characters.`,
      })
    }
    if (value.messages[value.messages.length - 1]?.role !== 'user') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['messages'],
        message: 'The last message must be from the user.',
      })
    }
  }) as ZodType<{ messages: ChatMessage[] }>

/** Trust the proxy-appended chain only; CF/real-IP headers alone are not identity. */
export function clientIp(headers: Headers): string { return forwardedClientIp(headers) }
