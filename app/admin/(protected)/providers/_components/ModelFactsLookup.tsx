'use client'

import { useState } from 'react'
import { useAdmin } from '../../../AdminProvider'
import { formatContextWindow } from '../../../contextWindow'
import { errorText, fetchModelFacts } from '../../../modelApi'
import {
  modelFactsText,
  primaryUpstreamId,
  withModelFacts,
  type ModelDraft,
  type ModelFacts,
} from '../../../modelRoutes'
import { InlineMsg } from './fields'

const SMALL_BUTTON =
  'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-50'

/**
 * Looks the model up on models.dev, so that nobody has to search for its limits.
 * It shows what it found first. Only the button after that fills in the form, and
 * nothing is saved before the admin saves the model.
 */
export function ModelFactsLookup({
  draft,
  onChange,
}: {
  draft: ModelDraft
  onChange: (draft: ModelDraft) => void
}) {
  const { apiFetch } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState<ModelFacts | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const names = [primaryUpstreamId(draft.routes), draft.code].map((name) => name.trim()).filter(Boolean)

  async function lookUp() {
    setBusy(true)
    setFound(null)
    setNote(null)
    try {
      const res = await fetchModelFacts(apiFetch, names)
      if (!res.ok) {
        setNote(await errorText(res))
        return
      }
      const { facts } = (await res.json()) as { facts: ModelFacts | null }
      setFound(facts)
      if (!facts) setNote('models.dev does not list this model. Type the numbers by hand.')
    } catch {
      setNote('models.dev cannot be reached right now. Type the numbers by hand.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-2 flex-wrap text-[11px]">
      <button
        type="button"
        className={SMALL_BUTTON}
        disabled={busy || names.length === 0}
        onClick={() => void lookUp()}
      >
        {busy ? 'Looking it up…' : 'Look up on models.dev'}
      </button>
      {found && (
        <>
          <span className="font-mono text-slate-400" role="status">
            {modelFactsText(found, formatContextWindow)}
          </span>
          <button
            type="button"
            className={SMALL_BUTTON}
            onClick={() => {
              onChange(withModelFacts(draft, found))
              setFound(null)
              setNote('Filled in. Save the model to keep it.')
            }}
          >
            Use these
          </button>
        </>
      )}
      <InlineMsg text={note ?? undefined} />
    </div>
  )
}
