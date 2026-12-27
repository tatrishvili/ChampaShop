import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Ref } from 'vue'
import type { ApiCart } from '../types/dummyjson'
import type {
  CartItem,
  PaymentMethod,
  PlacedOrder,
  ShippingDetails,
  ShippingDraft
} from '../types/checkout'
import { EMPTY_SHIPPING_DRAFT, toCartsAddBody } from '../utils/checkout'

export interface CheckoutStore {
  /** What the "Coordonnées" form holds, kept while moving between steps. */
  draft: Ref<ShippingDraft>
  /** True once the form was prefilled from /auth/me (done once only). */
  prefilled: Ref<boolean>
  /** Validated details: set when step 3 is submitted, required by step 4. */
  shipping: Ref<ShippingDetails | null>
  payment: Ref<PaymentMethod | null>
  /** Set by step 4 once POST /carts/add succeeded, read by step 5. */
  order: Ref<PlacedOrder | null>
  prefill: (values: ShippingDraft) => void
  confirmShipping: (details: ShippingDetails) => void
  placeOrder: (input: PlaceOrderInput) => Promise<PlacedOrder>
}

export interface PlaceOrderInput {
  userId: number
  items: CartItem[]
  totalCents: number
  payment: PaymentMethod
  shipping: ShippingDetails
}

/**
 * Checkout funnel state (F9).
 *
 * Every step reads and writes this store instead of keeping its own copy, so
 * the "Retour" links and the browser Back button find the values the user
 * typed. It lives in memory: a full reload starts the form again, prefilled
 * from /auth/me.
 */
export const useCheckoutStore = defineStore('checkout', (): CheckoutStore => {
  const draft = ref<ShippingDraft>({ ...EMPTY_SHIPPING_DRAFT })
  const prefilled = ref<boolean>(false)
  const shipping = ref<ShippingDetails | null>(null)
  const payment = ref<PaymentMethod | null>(null)
  const order = ref<PlacedOrder | null>(null)

  function prefill(values: ShippingDraft): void {
    if (prefilled.value) return
    draft.value = { ...values }
    prefilled.value = true
  }

  function confirmShipping(details: ShippingDetails): void {
    shipping.value = { ...details }
  }

  /**
   * Send the order with POST /carts/add (DummyJSON simulates it: nothing is
   * stored). The returned cart id is the order number. The funnel is reset so
   * a new order starts from the cart again, the order itself is kept for the
   * confirmation step.
   */
  async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
    const cart = await $fetch<ApiCart>('https://dummyjson.com/carts/add', {
      method: 'POST',
      body: toCartsAddBody(input.userId, input.items)
    })
    const placed: PlacedOrder = {
      id: cart.id,
      totalCents: input.totalCents,
      itemCount: input.items.reduce((sum, item) => sum + item.quantity, 0),
      payment: input.payment,
      shipping: { ...input.shipping }
    }
    order.value = placed
    shipping.value = null
    payment.value = null
    return placed
  }

  return { draft, prefilled, shipping, payment, order, prefill, confirmShipping, placeOrder }
})
