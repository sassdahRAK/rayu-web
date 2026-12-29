'use client'

import { Fragment, type ReactNode } from 'react'
import { useRelayLang } from './relayLang'

/**
 * Pick the Khmer or English copy for a public page. Client pages read the
 * shared EN/ខ្មែរ preference via `useRelayLang`; server components pass this
 * client boundary the two already-translated fragments without duplicating
 * markup or reaching into the DOM.
 */
export default function LocalText({ en, km }: { en: ReactNode; km: ReactNode }) {
  const [lang] = useRelayLang()
  return <Fragment>{lang === 'km' ? km : en}</Fragment>
}
