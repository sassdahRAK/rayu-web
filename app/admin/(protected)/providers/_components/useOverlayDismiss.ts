'use client'

import { useEffect, useRef, type RefObject } from 'react'

/**
 * Shared dismiss behaviour for the admin overlays (the add-provider wizard and the
 * model drawer): Escape closes, the page behind cannot scroll, and focus moves
 * into the panel once when it opens.
 *
 * The close callback is kept in a ref and the listeners are registered once. An
 * effect keyed on `onClose` re-ran on every parent render — and because callers
 * pass an inline arrow, every keystroke in a field re-focused the panel and
 * pulled the caret out of the input being typed into.
 */
export function useOverlayDismiss(
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)

    // The body is the page's scroll container; stop it scrolling behind the panel.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [panelRef])
}
