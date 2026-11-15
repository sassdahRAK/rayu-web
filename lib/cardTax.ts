/**
 * Admin-set card tax (Dodo/Visa rail only), in integer basis points.
 *
 * DISPLAY-ONLY mirror of the backend's `src/payments/card-tax.ts`: the server
 * computes and charges the same math at checkout, so these helpers exist to
 * show the buyer the exact Subtotal / Tax / Total before they pay. ABA KHQR
 * and Stripe are never taxed. 1000 bps = 10%; tax is computed on the
 * AFTER-PROMO subtotal and half-up rounded to whole cents.
 */
export function cardTaxCents(subtotalCents: number, bps: number): number {
  if (!bps || bps <= 0) return 0
  return Math.round((subtotalCents * bps) / 10000)
}

/** Basis points as a trimmed percent string: 1000 → "10", 755 → "7.55", 0 → "0". */
export function formatBpsPercent(bps: number): string {
  return String(parseFloat((bps / 100).toFixed(2)))
}