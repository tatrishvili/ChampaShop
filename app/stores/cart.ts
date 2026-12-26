import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { CartProductSnapshot, UserCartsResponse } from '../types/dummyjson'
import type { CartItem } from '../types/checkout'
import { computeCart, type CartLine, type CartSummary } from '../utils/promotions'
import { eurosToCents } from '../utils/money'
import { describeMerge, mergeCarts } from '../utils/merge-carts'

interface PersistedItem {
  productId: number
  qty: number
}

interface PersistedCart {
  items: PersistedItem[]
  promoCode: string
}

export interface HydratedItem extends PersistedItem {
  snapshot: CartProductSnapshot | null
}

const COOKIE_KEY = 'champashop-cart'
const MAX_QTY_PER_LINE = 99
const API_URL = 'https://dummyjson.com'
/** What the cart needs to price a line and cap it: DummyJSON carts have neither. */
const SNAPSHOT_FIELDS = 'title,price,category,stock,thumbnail'

function stockMessage(stock: number, title: string): string {
  return `Seulement ${stock} en stock pour « ${title} » : quantité limitée.`
}

/**
 * Cart store (F3).
 * The cookie only stores `{ productId, qty }` + promo code so it stays
 * far below the 4 Ko limit. Product details (price/category/stock) are
 * hydrated at runtime via `registerProducts()` and never persisted.
 */
export const useCartStore = defineStore('cart', () => {
  const persisted = useCookie<PersistedCart>(COOKIE_KEY, {
    default: () => ({ items: [], promoCode: '' }),
    maxAge: 60 * 60 * 24 * 30,
    sameSite: 'lax'
  })

  const snapshots = ref<Record<number, CartProductSnapshot>>({})
  const lastError = ref<string | null>(null)
  /** Announced after a sign-in merge (F9), read by the live region in app.vue. */
  const mergeMessage = ref<string>('')

  function save(items: PersistedItem[], promoCode: string): void {
    persisted.value = { items, promoCode }
  }

  function registerProducts(products: CartProductSnapshot[]): void {
    for (const p of products) snapshots.value[p.id] = p
  }

  function clampQty(productId: number, wanted: number): number {
    const snapshot = snapshots.value[productId]
    const stock = snapshot?.stock ?? MAX_QTY_PER_LINE
    return Math.max(0, Math.min(wanted, stock, MAX_QTY_PER_LINE))
  }

  function add(product: CartProductSnapshot, qty = 1): void {
    lastError.value = null
    registerProducts([product])
    const items = [...persisted.value.items]
    const existing = items.find((i) => i.productId === product.id)
    const wanted = (existing?.qty ?? 0) + qty
    const allowed = clampQty(product.id, wanted)
    if (allowed < wanted) {
      lastError.value = stockMessage(product.stock, product.title)
    }
    if (existing) {
      existing.qty = allowed
    } else if (allowed > 0) {
      items.push({ productId: product.id, qty: allowed })
    }
    save(items.filter((i) => i.qty > 0), persisted.value.promoCode)
  }

  function remove(productId: number): void {
    lastError.value = null
    save(
      persisted.value.items.filter((i) => i.productId !== productId),
      persisted.value.promoCode
    )
  }

  function setQty(productId: number, qty: number): void {
    lastError.value = null
    if (qty <= 0) {
      remove(productId)
      return
    }
    const allowed = clampQty(productId, qty)
    if (allowed < qty) {
      const snapshot = snapshots.value[productId]
      lastError.value = snapshot
        ? stockMessage(snapshot.stock, snapshot.title)
        : `Quantité limitée à ${allowed}.`
    }
    save(
      persisted.value.items.map((i) =>
        i.productId === productId ? { ...i, qty: allowed } : i
      ),
      persisted.value.promoCode
    )
  }

  function applyPromo(code: string): void {
    lastError.value = null
    save(persisted.value.items, code)
  }

  function clear(): void {
    lastError.value = null
    snapshots.value = {}
    save([], '')
  }

  /**
   * Merge the guest cart with the account cart right after sign-in (F9).
   *
   * DummyJSON carts carry neither the category nor the stock, so the details
   * of every product are fetched first: the stock caps the merged quantities
   * and the category keeps the promotions engine right (beauty discount). A
   * product whose details fail to load is still merged, without a cap; the
   * cart page loads it again later.
   *
   * Throws when the account cart cannot be read: the guest cart is then left
   * untouched and the caller tells the user.
   */
  async function mergeWithAccount(userId: number): Promise<void> {
    mergeMessage.value = ''
    const response = await $fetch<UserCartsResponse>(`${API_URL}/carts/user/${userId}`)
    // A DummyJSON user has at most one cart in practice: use the first one.
    const account: CartItem[] = (response.carts[0]?.products ?? []).map((product) => ({
      productId: product.id,
      quantity: product.quantity
    }))
    const guest: CartItem[] = persisted.value.items.map((item) => ({
      productId: item.productId,
      quantity: item.qty
    }))

    const ids = [...new Set([...guest, ...account].map((item) => item.productId))]
    const missing = ids.filter((id) => snapshots.value[id] === undefined)
    const loaded = await Promise.allSettled(
      missing.map((id) =>
        $fetch<CartProductSnapshot>(`${API_URL}/products/${id}`, {
          query: { select: SNAPSHOT_FIELDS }
        })
      )
    )
    registerProducts(
      loaded.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
    )

    const stockById: Record<number, number> = {}
    for (const id of ids) {
      const snapshot = snapshots.value[id]
      if (snapshot) stockById[id] = Math.min(snapshot.stock, MAX_QTY_PER_LINE)
    }

    const merged = mergeCarts(guest, account, stockById)
    save(
      merged.map((item) => ({ productId: item.productId, qty: item.quantity })),
      persisted.value.promoCode
    )
    mergeMessage.value = describeMerge(guest, merged)
  }

  function setMergeMessage(message: string): void {
    mergeMessage.value = message
  }

  const items = computed<HydratedItem[]>(() =>
    persisted.value.items.map((i) => ({
      ...i,
      snapshot: snapshots.value[i.productId] ?? null
    }))
  )

  const lines = computed<CartLine[]>(() =>
    items.value
      .filter((i) => i.snapshot !== null && i.qty > 0)
      .map((i) => ({
        productId: i.productId,
        category: (i.snapshot as CartProductSnapshot).category.toLowerCase(),
        unitPriceCents: eurosToCents((i.snapshot as CartProductSnapshot).price),
        quantity: i.qty
      }))
  )

  const summary = computed<CartSummary>(() =>
    computeCart(lines.value, persisted.value.promoCode || undefined)
  )

  const count = computed<number>(() =>
    persisted.value.items.reduce((sum, i) => sum + i.qty, 0)
  )

  const isEmpty = computed<boolean>(() => persisted.value.items.length === 0)

  /** The cart as `{ productId, quantity }` lines (checkout, POST /carts/add). */
  const cartItems = computed<CartItem[]>(() =>
    persisted.value.items.map((item) => ({ productId: item.productId, quantity: item.qty }))
  )

  return {
    items,
    lines,
    summary,
    count,
    isEmpty,
    lastError,
    mergeMessage,
    cartItems,
    promoCode: computed(() => persisted.value.promoCode),
    registerProducts,
    add,
    remove,
    setQty,
    applyPromo,
    clear,
    mergeWithAccount,
    setMergeMessage
  }
})
