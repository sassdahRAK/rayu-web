import React from 'react'
import {
  Keyboard,
  MessageSquareText,
  SlidersHorizontal,
  SquareTerminal,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import type { LessonKind } from './lessons'
import s from './docs.module.css'

export const KIND_LABEL: Record<LessonKind, string> = {
  terminal: 'Terminal',
  prompt: 'Prompt',
  keys: 'Keys',
  flow: 'Flow',
  settings: 'Settings',
}

export const KIND_ICON: Record<LessonKind, LucideIcon> = {
  terminal: SquareTerminal,
  prompt: MessageSquareText,
  keys: Keyboard,
  flow: Workflow,
  settings: SlidersHorizontal,
}

/** Renders the `inline code` spans marked with backticks in the lesson briefs. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) =>
        part.length > 2 && part.startsWith('`') && part.endsWith('`')
          ? <code key={i} className={s.briefCode}>{part.slice(1, -1)}</code>
          : <React.Fragment key={i}>{part}</React.Fragment>,
      )}
    </>
  )
}

function normalizeKey(key: string): string {
  return key.replace(/^Return$/i, 'Enter').replace(/^Escape$/i, 'Esc')
}

/** Splits a key chord (`Shift+Tab`) or a key-plus-note (`Esc on empty prompt`). */
export function parseKeyInput(input: string): { keys: string[]; note?: string } {
  const raw = input.trim()
  if (!raw) return { keys: ['Enter'] }
  if (raw.includes('+')) {
    return { keys: raw.split('+').map((part) => normalizeKey(part.trim())).filter(Boolean) }
  }
  const match = /^(Esc|Escape|Enter|Return|Tab|Shift|Ctrl|Alt|Cmd|Space)\b\s*(.+)$/.exec(raw)
  if (match) return { keys: [normalizeKey(match[1])], note: match[2] }
  return { keys: [raw] }
}

/**
 * `cd <dir>` followed by a bare command is the next thing to run, not a
 * result — same distinction the local lesson player makes.
 */
export function isFollowUpCommand(input: string, output: string): boolean {
  const i = input.trim()
  const o = output.trim()
  if (!/^cd(\s|$)/.test(i)) return false
  if (!o || o.length > 24) return false
  return /^[a-z][a-zA-Z0-9_./~-]*(\s+[-\w./~=:@]+){0,3}$/.test(o)
}
