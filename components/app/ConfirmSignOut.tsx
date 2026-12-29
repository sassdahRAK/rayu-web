'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
import { useRelayLang } from '@/app/(main)/components/relayLang'

/**
 * "Are you sure you want to log out?" — the shared confirm gate for every
 * VOLUNTARY log-out in the product.
 *
 * WHY GREEN CANCEL AND RED LOG OUT: this is the user's explicit specification,
 * and it also happens to match the convention most people already read without
 * thinking — the safe action is the affirmative `--primary` button, the one that
 * ends the session is `--danger`. An earlier revision argued for amber on BOTH
 * buttons on the grounds that logging out is reversible; that argument still
 * holds, but the colour split is now deliberate product direction, so the code
 * follows it. The icon tile stays AMBER (`--warn`), which is what keeps the
 * dialog opening as a "pause and read" warning rather than as an error report.
 *
 * Why the labels are solid fills rather than tints: measured, `--danger` text on
 * `--danger-tint` over `--canvas-soft` is 4.00:1 in the light theme, under the
 * 4.5:1 floor for this size, so a tinted red button cannot carry its own label.
 * Solid `--danger` with `--on-danger` is 4.85:1 light and 6.52:1 dark. `--on-danger` is
 * a token rather than `#fff` because the dark theme's `--danger` is a light pink
 * where white text is only 3.0:1.
 *
 * WHY IT PORTALS (do not "simplify" this back into the tree): on the docs pages
 * `AccountMenu` renders inside the floating pill, and that pill has
 * `backdrop-filter`. A non-none `backdrop-filter` makes an element the
 * CONTAINING BLOCK for `position: fixed` descendants, so a `fixed inset-0`
 * overlay rendered inline would be sized to the 58px pill instead of the
 * viewport. `DocsSearch` portals for the same reason. Rendering into
 * `document.body` also keeps the dialog out of any ancestor with `overflow`
 * clipping or a stacking context.
 *
 * WHY NOT `components/app/ui.tsx → Dialog`: that primitive is a plain
 * `role="dialog"` with no focus trap, no Escape handling, no initial focus, no
 * `alertdialog` role and no focus restore. For a destructive-flavoured confirm
 * those are requirements, not polish, so this is a purpose-built alertdialog
 * that happens to reuse the same visual language.
 *
 * WHY THE ICON TILE IS NOT `className="grid"`: it was, and it was broken. This
 * app used to define a legacy global `.grid` (since deleted from globals.css) that
 * set `grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))`. Because
 * unlayered CSS beats @layer utilities, that rule overrode Tailwind's `grid`
 * utility on every element carrying it, and this 40px tile laid its 20px icon out
 * in a 280px column — 131px outside its own box, on top of the body text. The
 * wrapper below is a plain flex box, so it has no column template to lose.
 */

/**
 * The dialog itself. Split from the hook so it can be rendered by the caller
 * (and so the hook stays a pure state machine).
 */
function SignOutDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: () => void }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  const panel = useRef<HTMLDivElement>(null)
  const cancelBtn = useRef<HTMLButtonElement>(null)
  /** The element that had focus when the dialog opened, restored on close. */
  const opener = useRef<HTMLElement | null>(null)

  // Body scroll lock. Restores whatever was there before, so it composes with
  // other overlays (the docs search dialog does the same thing).
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  // Initial focus + focus restore + Escape + Tab trap. One effect so the
  // opener/focus lifecycle cannot get out of order across renders.
  useEffect(() => {
    if (!open) return
    opener.current = document.activeElement as HTMLElement | null
    // Focus CANCEL, not Sign out: the safe choice must be the default that a
    // keyboard user hits with Enter. This is the whole point of the dialog.
    cancelBtn.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Capture phase + stopPropagation: AccountMenu listens for Escape in the
        // BUBBLE phase and would otherwise close the menu underneath this
        // dialog on the same keypress, leaving an orphaned confirm on screen.
        // Capture runs first, and stopping propagation keeps it from reaching
        // the menu's handler at all.
        e.stopPropagation()
        e.preventDefault()
        onCancel()
        return
      }
      if (e.key !== 'Tab') return
      const focusables = panel.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusables?.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      // A trap that only wraps at the ends still lets focus escape to the
      // browser chrome mid-cycle, so also pull focus back if it is outside.
      const active = document.activeElement
      if (!panel.current?.contains(active)) { e.preventDefault(); first.focus(); return }
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus() }
    }

    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      // Restore focus to the trigger so keyboard/screen-reader users are not
      // dumped back at the top of the page.
      opener.current?.focus?.()
    }
  }, [open, onCancel])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      // The token scope for this portalled subtree. It lands in `document.body`,
      // outside `.rs`/`.rc`/`:root`'s themed wrappers, so the only palette it
      // could inherit is the legacy dark `:root` — in both themes. This attribute
      // is what the theme-keyed block in globals.css keys on; see the comment
      // above `[data-rayu-dialog]` there before changing it.
      data-rayu-dialog=""
      className="fixed inset-0 z-[300] flex items-center justify-center bg-[var(--overlay)] p-4"
      // Backdrop click cancels. mousedown (not click) so it cannot be triggered
      // by a drag that merely ends on the backdrop.
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-signout-title"
        aria-describedby="confirm-signout-body"
        className="w-full max-w-[420px] rounded-xl border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6"
      >
        <div className="flex items-start gap-4">
          {/* The warning tile: amber tint fill, amber line, amber glyph. Flex +
              place-content centring, NOT `grid` (see the docblock): the icon is
              centred by the flex box itself, so there is no column template that
              a global rule could take over. */}
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] border"
            style={{ background: 'var(--warn-tint)', borderColor: 'var(--warn-line)', color: 'var(--warn)' }}
          >
            <AlertTriangle size={21} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 pt-0.5">
            <h2
              id="confirm-signout-title"
              className={`text-[17px] font-semibold text-[var(--ink)] ${km ? 'leading-[1.5] tracking-normal' : 'leading-[1.35] tracking-[-0.01em]'}`}
              {...kmProps}
            >
              {km ? 'ចាកចេញមែនទេ?' : 'Log out?'}
            </h2>
            <p
              id="confirm-signout-body"
              className={`mt-2 text-[13.5px] text-[var(--body)] ${km ? 'leading-[1.8]' : 'leading-[1.6]'}`}
              {...kmProps}
            >
              {km
                ? 'តើអ្នកប្រាកដជាចង់ចាកចេញមែនទេ? អ្នកនឹងត្រូវចូលគណនីម្តងទៀតដើម្បីត្រឡប់មកផ្ទាំងគ្រប់គ្រងវិញ។'
                : 'Are you sure you want to log out? You’ll need to sign in again to get back to your console.'}
            </p>
          </div>
        </div>
        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          {/* Cancel first in the DOM (so it is the initial focus target and the
              Enter default), rendered ABOVE Log out on phones because
              `flex-col-reverse` puts it first in the stacked column. */}
          <button
            ref={cancelBtn}
            type="button"
            onClick={onCancel}
            className="h-10 rounded-[10px] px-4 text-[13.5px] font-semibold transition-opacity hover:opacity-90 sm:min-w-[92px]"
            style={{ background: 'var(--primary)', color: 'var(--on-primary-button)' }}
            {...kmProps}
          >
            {km ? 'បោះបង់' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-[10px] px-4 text-[13.5px] font-semibold transition-opacity hover:opacity-90 sm:min-w-[104px]"
            style={{ background: 'var(--danger)', color: 'var(--on-danger)' }}
            {...kmProps}
          >
            {km ? 'ចាកចេញ' : 'Log out'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/**
 * Gives a sign-out trigger a confirm step. Call sites stay one-liners:
 *
 *   const { requestSignOut, signOutDialog } = useConfirmSignOut(logout)
 *   <button onClick={requestSignOut}>Sign out</button>
 *   {signOutDialog}
 *
 * `onConfirm` is only ever invoked from the dialog's Sign out button, so the
 * real sign-out (same `signOutToLanding`/`logout`, same storage keys) is
 * unchanged — just gated.
 */
export function useConfirmSignOut(onConfirm: () => void | Promise<void>): {
  requestSignOut: () => void
  signOutDialog: ReactNode
} {
  const [open, setOpen] = useState(false)
  const action = useRef(onConfirm)
  action.current = onConfirm

  const requestSignOut = useCallback(() => setOpen(true), [])
  const cancel = useCallback(() => setOpen(false), [])
  const confirm = useCallback(() => {
    setOpen(false)
    // Fire and forget: the real handler navigates away via location.assign, so
    // awaiting it here would only delay the UI with no observable benefit.
    void action.current()
  }, [])

  const signOutDialog = <SignOutDialog open={open} onCancel={cancel} onConfirm={confirm} />
  return { requestSignOut, signOutDialog }
}
