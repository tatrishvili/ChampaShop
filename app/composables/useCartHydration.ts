import type { InjectionKey, Ref } from 'vue'
import { useCartStore } from '../stores/cart'
import type { CartProductSnapshot, Product } from '../types/dummyjson'

export interface UseCartHydrationReturn {
  /** True when at least one product could not be loaded. */
  hydrateError: Ref<boolean>
  /** Load the details again (the "Réessayer" button). */
  refresh: () => Promise<void>
  /** Resolves once the first load is done: `await` it to render prices in SSR. */
  ready: Promise<void>
}

/** The checkout layout loads the cart once and shares it with its steps. */
export const CART_HYDRATION_KEY: InjectionKey<UseCartHydrationReturn> = Symbol('cart-hydration')

/**
 * Load the details (price, category, stock) of the products in the cart. The
 * cart cookie only keeps ids and quantities, so the cart page and every step of
 * the checkout call this before pricing anything. It loads again whenever the
 * number of lines changes (a product added or removed, a sign-in merge).
 */
export function useCartHydration(): UseCartHydrationReturn {
  const cart = useCartStore()
  const hydrateError = ref<boolean>(false)

  async function hydrate(): Promise<void> {
    hydrateError.value = false
    try {
      const snapshots: CartProductSnapshot[] = []
      for (const { productId } of cart.items) {
        const product = await $fetch<Product>(`https://dummyjson.com/products/${productId}`)
        snapshots.push({
          id: product.id,
          title: product.title,
          price: product.price,
          category: product.category,
          stock: product.stock,
          thumbnail: product.thumbnail
        })
      }
      cart.registerProducts(snapshots)
    } catch {
      hydrateError.value = true
    }
  }

  watch(
    () => cart.items.length,
    () => {
      void hydrate()
    }
  )

  return { hydrateError, refresh: hydrate, ready: hydrate() }
}
