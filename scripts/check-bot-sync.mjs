#!/usr/bin/env node
/**
 * CI gate: keep the "Ask Rayu" support bot in sync with the content it answers
 * from.
 *
 * The bot's knowledge is the docs corpus in `public/docs` plus the prompt and
 * canonical facts in `lib/supportBot`. When a PR changes the terms page, terms
 * constants, or the canonical pricing/model/config wiring, it usually needs a
 * matching bot change (prompt fact, retrieval test, or the policy doc). This
 * script fails the PR when that companion change is missing. Edits under
 * `public/docs` are exempt because they ARE the corpus.
 *
 * Escape hatch: add the `bot:skip` label when the change genuinely needs no bot
 * edit. The label is read from the PR event, so a label change must re-run CI
 * (ci.yml includes `labeled`/`unlabeled` trigger types).
 *
 * Inputs (env):
 *   BASE_REF   e.g. origin/main - the PR base, fetched with full history
 *              (defaults to origin/main for local `npm run bot:check`)
 *   PR_LABELS  JSON array of label names, e.g. ["bot:skip"]
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const BASE_REF = process.env.BASE_REF || 'origin/main'
const SKIP_LABEL = 'bot:skip'

/**
 * Paths whose change can invalidate the bot's answers.
 *
 * `public/docs/**` is deliberately NOT here: those files are the retrieval
 * corpus itself, so editing them already updates the bot. The gate exists for
 * the sources that feed the corpus/prompt indirectly (terms, pricing/model
 * wiring, public config).
 */
const BOT_RELEVANT = [
  { re: /^app\/\(main\)\/terms\//, why: 'terms page' },
  { re: /^lib\/terms\.ts$/, why: 'terms constants' },
  { re: /^lib\/plans\.ts$/, why: 'plan mapping/copy' },
  { re: /^lib\/publicModels\.ts$/, why: 'model catalog wiring' },
  { re: /^lib\/config\.ts$/, why: 'public URLs/config' },
]

/**
 * A change here counts as the companion bot update: either the prompt/facts/
 * tests, or the policy page that lives in the corpus.
 */
const COMPANION_RE = /^(lib\/supportBot\/|public\/docs\/21-policies\.md$)/

function fail(message) {
  console.error(`::error::${message}`)
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Support bot sync\n\n**Failed:** ${message}\n`)
  }
  process.exit(1)
}

function changedFiles() {
  try {
    const out = execFileSync('git', ['diff', '--name-only', `${BASE_REF}...HEAD`], {
      encoding: 'utf8',
    })
    return out.split('\n').map((line) => line.trim()).filter(Boolean)
  } catch (error) {
    fail(`Could not diff against ${BASE_REF}: ${error.message}`)
  }
}

function labels() {
  const raw = process.env.PR_LABELS
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

const files = changedFiles()
const relevant = files
  .map((file) => {
    const match = BOT_RELEVANT.find((entry) => entry.re.test(file))
    return match ? { file, why: match.why } : null
  })
  .filter(Boolean)
const companion = files.filter((file) => COMPANION_RE.test(file))

if (relevant.length === 0) {
  console.log('No bot-relevant files changed. Nothing to check.')
  process.exit(0)
}

if (companion.length > 0) {
  console.log(`Bot-relevant change with a companion supportBot update (${companion.join(', ')}).`)
  process.exit(0)
}

if (labels().includes(SKIP_LABEL)) {
  console.warn(
    `::warning::Bot-relevant files changed without a lib/supportBot update, but "${SKIP_LABEL}" is applied.`,
  )
  for (const { file, why } of relevant) console.warn(`  - ${file} (${why})`)
  process.exit(0)
}

const lines = [
  'Bot-relevant files changed, but nothing under lib/supportBot was updated.',
  '',
  'Review whether the support bot needs a prompt fact, retrieval test, or policy-doc update:',
  ...relevant.map(({ file, why }) => `  - ${file} (${why})`),
  '',
  `If no bot change is needed, add the "${SKIP_LABEL}" label to this PR.`,
]

for (const { file, why } of relevant) {
  console.error(`::error file=${file}::Bot-relevant change (${why}) needs a lib/supportBot update or the "${SKIP_LABEL}" label.`)
}
fail(lines.join('\n'))
