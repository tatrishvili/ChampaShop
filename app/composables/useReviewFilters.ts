import type { ComputedRef } from 'vue'
import type { ReviewSort, StarRating } from '~/types/dummyjson'
import {
  DEFAULT_REVIEW_SORT,
  parseReviewRatings,
  parseReviewSort,
  toggleRating
} from '~/utils/reviews'

interface ReviewView {
  sort: ReviewSort
  ratings: StarRating[]
}

export interface UseReviewFilters {
  sort: ComputedRef<ReviewSort>
  ratings: ComputedRef<StarRating[]>
  setSort: (value: string) => Promise<void>
  toggle: (rating: StarRating) => Promise<void>
  reset: () => Promise<void>
}

/**
 * Sort and filter of the reviews, with the URL as the single source of truth
 * (`?avis_tri=note_desc&avis_notes=4,5`): reload, shared links and SSR all give
 * the same view.
 *
 * No network call: the product's `useAsyncData` key only depends on the id, not
 * on the query. `replace` is used so that the Back button leaves the product
 * page instead of undoing the filters one by one.
 */
export function useReviewFilters(): UseReviewFilters {
  const route = useRoute()
  const router = useRouter()

  const sort = computed<ReviewSort>(() => parseReviewSort(route.query.avis_tri))
  const ratings = computed<StarRating[]>(() => parseReviewRatings(route.query.avis_notes))

  // A navigation takes a few milliseconds, and the URL only changes at the end.
  // A second click in between must start from the view requested by the first
  // one: reading the URL would silently drop it.
  let pending: ReviewView | null = null

  function current(): ReviewView {
    return pending ?? { sort: sort.value, ratings: ratings.value }
  }

  // Default values are left out (`undefined` removes the param) to keep the URL
  // short. The other params and the hash are preserved.
  async function update(changes: Partial<ReviewView>): Promise<void> {
    const next = { ...current(), ...changes }
    pending = next
    try {
      await router.replace({
        query: {
          ...route.query,
          avis_tri: next.sort === DEFAULT_REVIEW_SORT ? undefined : next.sort,
          avis_notes: next.ratings.length > 0 ? next.ratings.join(',') : undefined
        },
        hash: route.hash
      })
    } finally {
      // Unless a newer click has taken over, the URL is the truth again.
      if (pending === next) pending = null
    }
  }

  return {
    sort,
    ratings,
    setSort: (value) => update({ sort: parseReviewSort(value) }),
    toggle: (rating) => update({ ratings: toggleRating(current().ratings, rating) }),
    reset: async () => {
      if (current().ratings.length > 0) await update({ ratings: [] })
    }
  }
}
