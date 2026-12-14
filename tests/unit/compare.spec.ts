import { describe, expect, it } from 'vitest'
import {
  MAX_COMPARE,
  compareIdsToParam,
  compareSelectionsEqual,
  parseCompareIds,
  toggleCompare
} from '../../app/utils/compare'

describe('parseCompareIds', () => {
  it('keeps a clean number array in order', () => {
    expect(parseCompareIds([3, 17, 42])).toEqual([3, 17, 42])
  })

  it('parses a comma-separated URL string', () => {
    expect(parseCompareIds('3,17,42')).toEqual([3, 17, 42])
  })

  it('parses a JSON array string (hand-written cookie)', () => {
    expect(parseCompareIds('[3,17]')).toEqual([3, 17])
  })

  it('drops duplicates, first occurrence wins', () => {
    expect(parseCompareIds('3,3,17')).toEqual([3, 17])
  })

  it(`caps the list at ${MAX_COMPARE}`, () => {
    expect(parseCompareIds('1,2,3,4,5')).toEqual([1, 2, 3])
  })

  it('ignores non-numeric and non-positive entries', () => {
    expect(parseCompareIds('a,2,-1,0,3.5,17')).toEqual([2, 17])
  })

  it('returns [] for empty, null, broken JSON and non-id JSON', () => {
    expect(parseCompareIds('')).toEqual([])
    expect(parseCompareIds(null)).toEqual([])
    expect(parseCompareIds(undefined)).toEqual([])
    expect(parseCompareIds('[1,2')).toEqual([])
    expect(parseCompareIds('{"a":1}')).toEqual([])
    expect(parseCompareIds('true')).toEqual([])
  })

  it('honours a custom max', () => {
    expect(parseCompareIds('1,2,3,4', 2)).toEqual([1, 2])
  })
})

describe('compareIdsToParam', () => {
  it('joins ids into the canonical URL form', () => {
    expect(compareIdsToParam([3, 17, 42])).toBe('3,17,42')
    expect(compareIdsToParam([])).toBe('')
  })
})

describe('compareSelectionsEqual', () => {
  it('is order-insensitive', () => {
    expect(compareSelectionsEqual([3, 17], [17, 3])).toBe(true)
  })

  it('distinguishes different sets and lengths', () => {
    expect(compareSelectionsEqual([3, 17], [3, 18])).toBe(false)
    expect(compareSelectionsEqual([3], [3, 17])).toBe(false)
    expect(compareSelectionsEqual([], [])).toBe(true)
  })
})

describe('toggleCompare', () => {
  it('appends a new id at the end, keeping the order', () => {
    expect(toggleCompare([3, 17], 42)).toEqual({ ids: [3, 17, 42], rejected: false })
  })

  it('removes an id that is already selected', () => {
    expect(toggleCompare([3, 17, 42], 17)).toEqual({ ids: [3, 42], rejected: false })
  })

  it('starts from an empty list', () => {
    expect(toggleCompare([], 5)).toEqual({ ids: [5], rejected: false })
  })

  it(`rejects a ${MAX_COMPARE + 1}th product without changing the list`, () => {
    expect(toggleCompare([1, 2, 3], 4)).toEqual({ ids: [1, 2, 3], rejected: true })
  })

  it('still removes an id when the list is full', () => {
    expect(toggleCompare([1, 2, 3], 2)).toEqual({ ids: [1, 3], rejected: false })
  })

  it('honours a custom max', () => {
    expect(toggleCompare([1, 2], 3, 2)).toEqual({ ids: [1, 2], rejected: true })
    expect(toggleCompare([1], 2, 2)).toEqual({ ids: [1, 2], rejected: false })
  })

  it('cleans duplicates in the input ("5,5,5" style) before toggling', () => {
    expect(toggleCompare([5, 5, 5], 6)).toEqual({ ids: [5, 6], rejected: false })
    expect(toggleCompare([5, 5, 5], 5)).toEqual({ ids: [], rejected: false })
  })

  it('cleans an over-long input down to the maximum', () => {
    expect(toggleCompare([1, 2, 3, 4, 5], 9)).toEqual({ ids: [1, 2, 3], rejected: true })
  })

  it('ignores an invalid id and returns the cleaned list', () => {
    expect(toggleCompare([1, 2], Number.NaN)).toEqual({ ids: [1, 2], rejected: false })
    expect(toggleCompare([1, 2], 0)).toEqual({ ids: [1, 2], rejected: false })
    expect(toggleCompare([1, 2], -3)).toEqual({ ids: [1, 2], rejected: false })
    expect(toggleCompare([1, 2], 1.5)).toEqual({ ids: [1, 2], rejected: false })
  })

  it('drops invalid entries from the input list', () => {
    expect(toggleCompare([0, -1, 2.5, 7], 8)).toEqual({ ids: [7, 8], rejected: false })
  })

  it('does not mutate the input array', () => {
    const ids = [1, 2]
    toggleCompare(ids, 3)
    expect(ids).toEqual([1, 2])
  })
})
