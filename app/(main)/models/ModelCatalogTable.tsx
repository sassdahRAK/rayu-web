'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { Code2 } from 'lucide-react'
import type { PublicHostedModel } from '@/lib/publicModels'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import BrandMark from '../components/BrandMark'
import ModelApiExample, { ModelIdCopy } from '../components/ModelApiExample'
import s from './models.module.css'

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

function ctxLabel(ctx: number | null): string {
  if (!ctx) return '—'
  if (ctx >= 1_000_000) return `${+(ctx / 1_000_000).toFixed(1)}M`
  return `${Math.round(ctx / 1000)}K`
}

/**
 * The public model catalog table. A client component because each row can
 * expand an in-place API example; the catalog itself is fetched on the server.
 */
export default function ModelCatalogTable({
  models,
  minBlended,
}: {
  models: PublicHostedModel[]
  minBlended: number | null
}) {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className={s.wrap}>
      <table className={s.table}>
        <thead>
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Context</th>
            <th scope="col">Capabilities</th>
            <th scope="col" className={s.n}>Input</th>
            <th scope="col" className={s.n}>Output</th>
            <th scope="col" className={s.n}>Cache read</th>
          </tr>
        </thead>
        <tbody>
          {models.map((model, k) => {
            const best =
              minBlended !== null &&
              model.creditChargePer1M.input + model.creditChargePer1M.output === minBlended &&
              models.length > 1
            const caps = [
              model.capabilities.reasoning && 'Reasoning',
              model.capabilities.image && 'Vision',
              model.capabilities.tools && 'Tools',
            ].filter(Boolean) as string[]
            const r = model.creditChargePer1M
            const open = openId === model.id
            const panelId = `api-example-${k}-${model.id.replace(/[^A-Za-z0-9_-]/g, '-')}-row`
            return (
              <Fragment key={model.id}>
                <tr className={best ? s.best : undefined}>
                  <td className={s.first}>
                    <span className={s.name}>
                      <BrandMark of={model.id} />
                      <Link href={`/models/${encodeURIComponent(model.id)}`}>{model.name}</Link>
                      <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
                      {best && <span className="tag g">Cheapest</span>}
                    </span>
                    <code className={s.id}><ModelIdCopy id={model.id} /></code>
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className={s.exBtn}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpenId(open ? null : model.id)}
                      >
                        <Code2 aria-hidden="true" size={14} />
                        API example
                      </button>
                    </div>
                  </td>
                  <td data-label="Context"><span className={s.ctx}>{ctxLabel(model.contextWindow)}</span></td>
                  <td data-label="Capabilities" className={s.wide}>
                    <span className={s.caps}>{caps.length ? caps.map((c) => <span className="tag" key={c}>{c}</span>) : <span className="small">Text</span>}</span>
                  </td>
                  <td data-label="Input / 1M" className={s.n}><span className={`${s.num} ${s.in}`}>{fmt(r.input)}</span></td>
                  <td data-label="Output / 1M" className={s.n}><span className={`${s.num} ${s.out}`}>{fmt(r.output)}</span></td>
                  <td data-label="Cache / 1M" className={s.n}><span className={s.num}>{fmt(r.cacheRead)}</span></td>
                </tr>
                {open && (
                  <tr className={s.exRow} id={panelId}>
                    <td colSpan={6}>
                      <ModelApiExample modelId={model.id} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
