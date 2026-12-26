import { describe, expect, it } from 'vitest'
import type { ApiProduct, Review } from '../../app/types/dummyjson'
import {
  STAR_RATINGS,
  computeAverageRating,
  computeRatingDistribution,
  filterReviews,
  formatAverageRating,
  formatReviewDate,
  parseReviewRatings,
  parseReviewSort,
  sortReviews,
  stripReviewerEmails,
  toggleRating
} from '../../app/utils/reviews'
import fixture from '../fixtures/reviews.json'

function review(rating: number, date = '2025-01-01T10:00:00.000Z', comment = ''): Review {
  return { rating, date, comment, reviewerName: 'Test' }
}

function totalPercent(reviews: Review[]): number {
  const distribution = computeRatingDistribution(reviews)
  return STAR_RATINGS.reduce((sum, rating) => sum + distribution[rating].percent, 0)
}

describe('fixture', () => {
  it('has at least 50 reviews covering every rating', () => {
    expect(fixture.length).toBeGreaterThanOrEqual(50)
    expect(new Set(fixture.map((r) => r.rating))).toEqual(new Set([1, 2, 3, 4, 5]))
  })
})

describe('computeRatingDistribution', () => {
  it('counts each rating', () => {
    const distribution = computeRatingDistribution([review(5), review(5), review(4), review(1)])
    expect(distribution[5]).toEqual({ count: 2, percent: 50 })
    expect(distribution[4]).toEqual({ count: 1, percent: 25 })
    expect(distribution[3]).toEqual({ count: 0, percent: 0 })
    expect(distribution[1]).toEqual({ count: 1, percent: 25 })
  })

  it('gives the missing point to the higher rating on a tie (3 x 33.33 %)', () => {
    const distribution = computeRatingDistribution([review(5), review(4), review(3)])
    expect([5, 4, 3].map((r) => distribution[r as 3 | 4 | 5].percent)).toEqual([34, 33, 33])
  })

  it('gives the missing point to the largest remainder', () => {
    // 5 stars: 1/6 = 16.67 -> 17; 1 star: 5/6 = 83.33 -> 83
    const distribution = computeRatingDistribution([review(5), ...Array(5).fill(review(1))])
    expect(distribution[5].percent).toBe(17)
    expect(distribution[1].percent).toBe(83)
  })

  it('always totals 100 %', () => {
    for (let size = 1; size <= fixture.length; size++) {
      expect(totalPercent(fixture.slice(0, size))).toBe(100)
    }
  })

  it('returns zeros without reviews and ignores invalid ratings', () => {
    expect(totalPercent([])).toBe(0)
    expect(computeRatingDistribution([review(0), review(6), review(4.5), review(2)])[2]).toEqual({
      count: 1,
      percent: 100
    })
  })
})

describe('sortReviews', () => {
  const old4 = review(4, '2024-01-01T00:00:00.000Z')
  const new4 = review(4, '2025-01-01T00:00:00.000Z')
  const mid5 = review(5, '2024-06-01T00:00:00.000Z')
  const mid1 = review(1, '2024-07-01T00:00:00.000Z')
  const input = [old4, mid5, new4, mid1]

  it('sorts by date', () => {
    expect(sortReviews(input, 'date_desc')).toEqual([new4, mid1, mid5, old4])
    expect(sortReviews(input, 'date_asc')).toEqual([old4, mid5, mid1, new4])
  })

  it('sorts by rating, most recent first on a tie in both directions', () => {
    expect(sortReviews(input, 'note_desc')).toEqual([mid5, new4, old4, mid1])
    expect(sortReviews(input, 'note_asc')).toEqual([mid1, new4, old4, mid5])
  })

  it('does not modify the input array', () => {
    const copy = [...input]
    sortReviews(input, 'note_desc')
    expect(input).toEqual(copy)
  })

  it('puts invalid dates last in the default sort', () => {
    const broken = review(3, 'nope')
    expect(sortReviews([broken, old4], 'date_desc')).toEqual([old4, broken])
  })
})

describe('filterReviews', () => {
  it('keeps several ratings', () => {
    const result = filterReviews(fixture, [4, 5])
    expect(result).toHaveLength(fixture.filter((r) => r.rating >= 4).length)
    expect(result.every((r) => r.rating >= 4)).toBe(true)
  })

  it('returns everything without a selection, nothing without a match', () => {
    expect(filterReviews(fixture, [])).toEqual(fixture)
    expect(filterReviews([review(5)], [1])).toEqual([])
  })
})

describe('URL parameters', () => {
  it('parses the sort with a safe fallback', () => {
    expect(parseReviewSort('note_desc')).toBe('note_desc')
    for (const raw of ['toString', '', undefined, null, ['note_asc']]) {
      expect(parseReviewSort(raw)).toBe('date_desc')
    }
  })

  it('parses ratings: valid, unique, ascending', () => {
    expect(parseReviewRatings('5,4')).toEqual([4, 5])
    expect(parseReviewRatings('4,4,9,abc,,2.5,-1')).toEqual([4])
    expect(parseReviewRatings(undefined)).toEqual([])
    expect(parseReviewRatings(['4', '5'])).toEqual([])
  })

  it('toggles a rating', () => {
    expect(toggleRating([5], 4)).toEqual([4, 5])
    expect(toggleRating([4, 5], 4)).toEqual([5])
  })
})

describe('formatting', () => {
  it('formats dates in French', () => {
    expect(formatReviewDate('2025-03-12T09:41:02.053Z')).toBe('12 mars 2025')
    expect(formatReviewDate('nope')).toBe('')
  })

  it('formats the average with one decimal', () => {
    expect(formatAverageRating(computeAverageRating([review(4), review(4)]) ?? 0)).toBe('4,0')
    expect(formatAverageRating(computeAverageRating([review(5), review(4), review(4)]) ?? 0)).toBe('4,3')
    expect(computeAverageRating([])).toBeNull()
  })

  it('ignores invalid ratings in the average, like the histogram', () => {
    expect(computeAverageRating([review(5), review(3), review(0), review(7), review(3.5)])).toBe(4)
    expect(computeAverageRating([review(0), review(9)])).toBeNull()
  })
})

describe('stripReviewerEmails', () => {
  it('removes every e-mail and leaves the raw product untouched', () => {
    const raw = { id: 1, reviews: fixture } as ApiProduct
    const product = stripReviewerEmails(raw)
    expect(product.reviews).toHaveLength(fixture.length)
    expect(JSON.stringify(product)).not.toContain('@')
    expect(raw.reviews[0]).toHaveProperty('reviewerEmail')
  })

  it('accepts a product fetched without its reviews (?select=)', () => {
    expect(stripReviewerEmails({ id: 1 } as ApiProduct).reviews).toEqual([])
  })
})
