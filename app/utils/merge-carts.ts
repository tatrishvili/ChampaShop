/**
 * Guest cart / account cart merge at sign-in (F9) — pure functions, no Vue,
 * no Pinia, no network.
 */
import type { CartItem } from '../types/checkout'

/**
 * One side of the merge as `productId -> quantity`, in first-seen order.
 * Invalid lines (id or quantity not a positive integer) are ignored, and a
 * product listed twice on the same side counts once with its quantities added.
 */
function toQuantities(items: CartItem[]): Map<number, number> {
  const quantities = new Map<number, number>()
  for (const { productId, quantity } of items) {
    if (!Number.isInteger(productId) || productId <= 0) continue
    if (!Number.isInteger(quantity) || quantity <= 0) continue
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity)
  }
  return quantities
}

/**
 * Merge the guest cart with the cart stored on the account.
 *
 * - A product on both sides keeps the larger of the two quantities (they are
 *   not added: the same wish expressed twice), capped at its stock.
 * - A product on one side only is kept as is, capped at its stock.
 * - A product whose stock is 0 is dropped. A product missing from `stockById`
 *   (its details could not be loaded) is kept without a cap.
 *
 * Order: the guest lines first, in their order, then the account-only lines.
 * The input arrays are left untouched.
 */
export function mergeCarts(
  guest: CartItem[],
  account: CartItem[],
  stockById: Record<number, number>
): CartItem[] {
  const guestQuantities = toQuantities(guest)
  const accountQuantities = toQuantities(account)
  const ids = [...new Set([...guestQuantities.keys(), ...accountQuantities.keys()])]

  const merged: CartItem[] = []
  for (const productId of ids) {
    let quantity = Math.max(guestQuantities.get(productId) ?? 0, accountQuantities.get(productId) ?? 0)
    const stock = stockById[productId]
    if (stock !== undefined && Number.isFinite(stock)) {
      quantity = Math.min(quantity, Math.max(0, Math.floor(stock)))
    }
    if (quantity > 0) merged.push({ productId, quantity })
  }
  return merged
}

/**
 * Number of units the account brought into the cart: for each merged line,
 * what it holds above what the guest cart already had.
 */
export function countAddedFromAccount(guest: CartItem[], merged: CartItem[]): number {
  const guestQuantities = toQuantities(guest)
  return merged.reduce(
    (sum, { productId, quantity }) =>
      sum + Math.max(0, quantity - (guestQuantities.get(productId) ?? 0)),
    0
  )
}

/**
 * Message announced after the merge, e.g. « 2 articles de votre compte ont été
 * ajoutés à votre panier. ». Empty when the account added nothing.
 */
export function describeMerge(guest: CartItem[], merged: CartItem[]): string {
  const added = countAddedFromAccount(guest, merged)
  if (added === 0) return ''
  if (added === 1) return '1 article de votre compte a été ajouté à votre panier.'
  return `${added} articles de votre compte ont été ajoutés à votre panier.`
}
