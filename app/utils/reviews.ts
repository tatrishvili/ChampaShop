/**
 * Customer reviews (F8) — pure functions, no Vue or Pinia.
 *
 * Covers the rating distribution, sorting, filtering, the URL format
 * (`?avis_tri=note_desc&avis_notes=4,5`) and French formatting.
 */
import type {
  ApiProduct,
  Product,
  RatingDistribution,
  Review,
  ReviewSort,
  StarRating
} from '../types/dummyjson'

/** Display order of the histogram, best rating first. */
export const STAR_RATINGS: readonly StarRating[] = [5, 4, 3, 2, 1]

export const DEFAULT_REVIEW_SORT: ReviewSort = 'date_desc'

export const REVIEW_SORT_OPTIONS: readonly { value: ReviewSort; label: string }[] = [
  { value: 'date_desc', label: 'Plus récents' },
  { value: 'date_asc', label: 'Plus anciens' },
  { value: 'note_desc', label: 'Meilleure note' },
  { value: 'note_asc', label: 'Moins bonne note' }
]

/**
 * Remove the reviewers' e-mails from a raw API product (GDPR). Must run inside
 * the `useAsyncData` handler: Nuxt serializes the handler's result into the
 * HTML, so hiding the field in the template is not enough.
 *
 * Fields are picked one by one, so a new personal field added by the API would
 * not leak either. `reviews` is missing when the request used `?select=`.
 */
export function stripReviewerEmails(product: ApiProduct): Product {
  const reviews = (product.reviews ?? []).map(({ rating, comment, date, reviewerName }) => ({
    rating,
    comment,
    date,
    reviewerName
  }))
  return { ...product, reviews }
}

function isStarRating(value: number): value is StarRating {
  return Number.isInteger(value) && value >= 1 && value <= 5
}

/**
 * Count and percentage of reviews for each rating.
 *
 * Rounding: largest remainder method. Rounding each percentage on its own can
 * total 99 or 101 (three ratings at 33.33 % give 99). Instead, every percentage
 * is rounded down, then the missing points go one by one to the ratings with
 * the largest remainders (on a tie, the higher rating first). The total is
 * always exactly 100, and each value is less than 1 point from the exact one.
 *
 * With no review at all, every percentage is 0. Ratings that are not integers
 * from 1 to 5 are ignored.
 */
export function computeRatingDistribution(reviews: Review[]): RatingDistribution {
  const distribution: RatingDistribution = {
    1: { count: 0, percent: 0 },
    2: { count: 0, percent: 0 },
    3: { count: 0, percent: 0 },
    4: { count: 0, percent: 0 },
    5: { count: 0, percent: 0 }
  }

  let total = 0
  for (const { rating } of reviews) {
    if (!isStarRating(rating)) continue
    distribution[rating].count++
    total++
  }
  if (total === 0) return distribution

  let missing = 100
  for (const rating of STAR_RATINGS) {
    const entry = distribution[rating]
    entry.percent = Math.floor((entry.count * 100) / total)
    missing -= entry.percent
  }

  // Integer remainders (no floating point error). The sort is stable, so ties
  // keep the STAR_RATINGS order.
  const remainder = (rating: StarRating): number => (distribution[rating].count * 100) % total
  const byRemainder = [...STAR_RATINGS].sort((a, b) => remainder(b) - remainder(a))
  for (const rating of byRemainder.slice(0, missing)) {
    distribution[rating].percent++
  }

  return distribution
}

/**
 * Mean rating, or `null` when there is no valid rating. Like the histogram,
 * it ignores ratings that are not integers from 1 to 5: otherwise a single
 * rating of 0 or 7 would make the average and the histogram disagree.
 */
export function computeAverageRating(reviews: Review[]): number | null {
  const ratings = reviews.map(({ rating }) => rating).filter(isStarRating)
  if (ratings.length === 0) return null
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
}

/** Timestamp of a review; an invalid date counts as the oldest. */
function timestamp(review: Review): number {
  return Date.parse(review.date) || 0
}

/**
 * Sorted copy of the reviews (the input array is left untouched). When two
 * ratings are equal, the most recent review comes first in both directions.
 */
export function sortReviews(reviews: Review[], sort: ReviewSort): Review[] {
  const newestFirst = (a: Review, b: Review): number => timestamp(b) - timestamp(a)

  const comparators: Record<ReviewSort, (a: Review, b: Review) => number> = {
    date_desc: newestFirst,
    date_asc: (a, b) => timestamp(a) - timestamp(b),
    note_desc: (a, b) => b.rating - a.rating || newestFirst(a, b),
    note_asc: (a, b) => a.rating - b.rating || newestFirst(a, b)
  }
  return [...reviews].sort(comparators[sort])
}

/** Reviews whose rating is selected. An empty selection means "no filter". */
export function filterReviews(reviews: Review[], ratings: number[]): Review[] {
  if (ratings.length === 0) return [...reviews]
  return reviews.filter((review) => ratings.includes(review.rating))
}

/** Read `avis_tri`; anything unknown falls back to the default sort. */
export function parseReviewSort(raw: unknown): ReviewSort {
  const option = REVIEW_SORT_OPTIONS.find(({ value }) => value === raw)
  return option?.value ?? DEFAULT_REVIEW_SORT
}

/** Read `avis_notes` ("4,5"): valid ratings only, unique, ascending. */
export function parseReviewRatings(raw: unknown): StarRating[] {
  if (typeof raw !== 'string') return []
  const ratings = raw.split(',').map(Number).filter(isStarRating)
  return [...new Set(ratings)].sort((a, b) => a - b)
}

/** Add the rating to the selection, or remove it if already there. */
export function toggleRating(ratings: StarRating[], rating: StarRating): StarRating[] {
  return ratings.includes(rating)
    ? ratings.filter((value) => value !== rating)
    : [...ratings, rating].sort((a, b) => a - b)
}

// The time zone is fixed so that the server and the browser always render the
// same day (otherwise: hydration mismatch around midnight).
const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Paris'
})

/** "12 mars 2025", or an empty string for an invalid date. */
export function formatReviewDate(date: string): string {
  const time = Date.parse(date)
  return Number.isNaN(time) ? '' : dateFormatter.format(time)
}

const averageFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
})

/** One decimal, French separator: "4,0". */
export function formatAverageRating(average: number): string {
  return averageFormatter.format(average)
}

/** "1 étoile", "4 étoiles". */
export function starsLabel(rating: number): string {
  return `${rating} étoile${rating > 1 ? 's' : ''}`
}
