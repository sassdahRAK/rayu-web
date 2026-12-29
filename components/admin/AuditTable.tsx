'use client'

import Link from 'next/link'
import { Fragment, useState } from 'react'
import {
  AUDIT_SENSITIVE_ACTIONS,
  type AuditEntry,
  type AuditParty,
} from '@/app/admin/types'
import { EmptyState, TableScroll, fmtDateTime } from './ui'
import {
  Code2,
  ShieldAlert,
  User,
  Globe,
  Terminal,
} from 'lucide-react'

export function AuditTable({
  items,
  showTarget = true,
}: {
  items: AuditEntry[]
  showTarget?: boolean
}) {
  const [open, setOpen] = useState<Set<number>>(new Set())

  function toggle(id: number) {
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (items.length === 0) {
    return <EmptyState>No admin audit events recorded.</EmptyState>
  }

  return (
    <TableScroll variant="paper">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-white/10 text-slate-400">
            <th className="py-3 px-4 w-44">Timestamp</th>
            <th className="py-3 px-4">Action</th>
            <th className="py-3 px-4">Operator</th>
            {showTarget && <th className="py-3 px-4">Target Entity</th>}
            <th className="py-3 px-4">Reason / Notes</th>
            <th className="py-3 px-4 text-right w-24">Payload</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {items.map((e) => {
            const expanded = open.has(e.id)
            const hasDiff = e.before != null || e.after != null
            const isSensitive = AUDIT_SENSITIVE_ACTIONS.has(e.action)

            return (
              <Fragment key={e.id}>
                <tr className="hover:bg-white/[0.02] transition-colors align-top">
                  <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                    {fmtDateTime(e.createdAt)}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-mono text-[11px] font-semibold border ${
                          isSensitive
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-white/5 text-slate-200 border-white/10'
                        }`}
                      >
                        {isSensitive && <ShieldAlert className="w-3 h-3 text-rose-400" aria-hidden="true" />}
                        <span>{e.action}</span>
                      </span>

                      {e.targetId && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                          {e.targetType}:{e.targetId}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <PartyCell party={e.actor} />
                  </td>

                  {showTarget && (
                    <td className="py-3 px-4">
                      {e.target ? (
                        <PartyCell party={e.target} link />
                      ) : (
                        <span className="text-slate-400 font-mono">—</span>
                      )}
                    </td>
                  )}

                  <td className="py-3 px-4 max-w-xs text-[var(--body)]">
                    {e.reason || <span className="text-slate-400">—</span>}
                  </td>

                  <td className="py-3 px-4 text-right">
                    {hasDiff && (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                          expanded
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        }`}
                        onClick={() => toggle(e.id)}
                      >
                        <Code2 className="w-3 h-3" aria-hidden="true" />
                        <span>{expanded ? 'Hide' : 'Diff'}</span>
                      </button>
                    )}
                  </td>
                </tr>

                {expanded && (
                  <tr>
                    <td
                      colSpan={showTarget ? 6 : 5}
                      className="p-0 border-b border-white/10"
                      style={{ background: 'var(--fill-1)' }}
                    >
                      <DiffPanel
                        before={e.before}
                        after={e.after}
                        ip={e.ip}
                        userAgent={e.userAgent}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </TableScroll>
  )
}

function PartyCell({ party, link }: { party: AuditParty; link?: boolean }) {
  const label = party.email ?? party.displayName ?? `#${party.id}`
  const body = (
    <div className="flex items-center gap-2 min-w-0">
      <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 flex-shrink-0 text-[10px] font-mono">
        <User className="w-3 h-3" aria-hidden="true" />
      </div>
      <span
        className={`truncate text-xs ${party.deleted ? 'line-through text-slate-400' : 'text-slate-200'}`}
        title={party.deleted ? 'Account deleted' : undefined}
      >
        {label}
      </span>
    </div>
  )

  if (link && !party.deleted) {
    return (
      <Link href={`/admin/users/${party.id}`} className="hover:text-emerald-400 transition-colors">
        {body}
      </Link>
    )
  }
  return body
}

function DiffPanel({
  before,
  after,
  ip,
  userAgent,
}: {
  before: unknown
  after: unknown
  ip: string | null
  userAgent: string | null
}) {
  return (
    <div className="p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <DiffSide label="Before Mutation" value={before} />
        <DiffSide label="After Mutation" value={after} />
      </div>
      <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 pt-2 border-t border-white/5 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Globe className="w-3 h-3 text-slate-500" aria-hidden="true" />
          <span>Origin IP: {ip ?? '—'}</span>
        </div>
        <span aria-hidden="true">·</span>
        <div className="flex items-center gap-1.5 truncate max-w-lg">
          <Terminal className="w-3 h-3 text-slate-500" aria-hidden="true" />
          <span className="truncate">{userAgent ?? 'Unknown user-agent'}</span>
        </div>
      </div>
    </div>
  )
}

function DiffSide({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="au-stage rounded-xl border border-white/10 overflow-hidden">
      <div className="py-1.5 px-3 bg-white/5 border-b border-white/10 text-[11px] font-mono uppercase text-slate-400 font-semibold tracking-wider">
        {label}
      </div>
      <pre className="p-3 text-xs font-mono text-slate-200 whitespace-pre-wrap break-all max-h-60 overflow-y-auto leading-relaxed m-0">
        {value == null ? <span className="text-slate-500 italic">null</span> : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  )
}
