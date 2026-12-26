import type { ComputedRef } from 'vue'
import type { AsyncData, NuxtError } from '#app'
import type { ApiProduct, Product } from '~/types/dummyjson'
import { stripReviewerEmails } from '~/utils/reviews'

export interface UseCompareProductsOptions {
  /**
   * `select` projection to shrink the payload (e.g. the bar only needs
   * `id,title,thumbnail`). Omit to fetch the full product, which the
   * comparison table needs (dimensions, warranty, shipping…).
   */
  select?: string
}

/** What one parallel load of the selection resolved to. */
interface CompareFetchResult {
  /** Loaded products, in the order the ids were given. */
  products: Product[]
  /** Ids DummyJSON answered 404 for: they do not exist. */
  notFound: number[]
}

type CompareAsyncData = AsyncData<CompareFetchResult | undefined, NuxtError<unknown> | undefined>

export interface UseCompareProductsReturn {
  products: ComputedRef<Product[] | undefined>
  notFound: ComputedRef<number[]>
  pending: CompareAsyncData['pending']
  error: CompareAsyncData['error']
  refresh: CompareAsyncData['refresh']
  /** Resolves once the first load is done; `await` it to use the result during SSR. */
  ready: Promise<void>
}

/** True when a `$fetch` rejection is an HTTP 404 (the product does not exist). */
function isNotFound(reason: unknown): boolean {
  if (typeof reason !== 'object' || reason === null) return false
  const { statusCode, status } = reason as { statusCode?: unknown; status?: unknown }
  return statusCode === 404 || status === 404
}

/**
 * Resolve a list of comparator ids into products (F6).
 *
 * Strategy (same as recently-viewed): DummyJSON has no "fetch many by ids"
 * endpoint, so we issue one request per id in parallel through
 * `Promise.allSettled`. A failed id is dropped — the other products still
 * render — and the fulfilled results keep the input order, which is the order
 * the URL / cookie listed them. A 404 is reported in `notFound` so the page
 * can remove that id from the URL; any other failure (network, 5xx) is not,
 * because the product may well exist.
 *
 * The `useAsyncData` key is reactive (a function of the ids + the projection):
 * SSR and client hydrate the same key with no flash, and changing the
 * selection triggers a fresh fetch.
 */
export function useCompareProducts(
  ids: () => number[],
  options: UseCompareProductsOptions = {}
): UseCompareProductsReturn {
  const { select } = options

  const asyncData = useAsyncData<CompareFetchResult>(
    () => `compare:${select ?? 'full'}:${ids().join(',')}`,
    async () => {
      const list = ids()
      if (list.length === 0) return { products: [], notFound: [] }

      const results = await Promise.allSettled(
        list.map((id) =>
          $fetch<ApiProduct>(`https://dummyjson.com/products/${id}`, {
            query: select ? { select } : undefined
          })
        )
      )

      const products: Product[] = []
      const notFound: number[] = []
      results.forEach((result, index) => {
        const id = list[index]
        if (result.status === 'fulfilled') products.push(stripReviewerEmails(result.value))
        else if (id !== undefined && isNotFound(result.reason)) notFound.push(id)
      })
      return { products, notFound }
    }
  )

  const { data, pending, error, refresh } = asyncData

  return {
    products: computed<Product[] | undefined>(() => data.value?.products),
    notFound: computed<number[]>(() => data.value?.notFound ?? []),
    pending,
    error,
    refresh,
    ready: Promise.resolve(asyncData).then(() => undefined)
  }
}
