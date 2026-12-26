import { describe, expect, it } from 'vitest'
import { countAddedFromAccount, describeMerge, mergeCarts } from '../../app/utils/merge-carts'
import type { CartItem } from '../../app/types/checkout'

const A = 1
const B = 2
const C = 3
const plenty: Record<number, number> = { [A]: 99, [B]: 99, [C]: 99 }

describe('mergeCarts', () => {
  it('reproduces the brief example: A×2 + B×1 (guest) and A×3 + C×1 (account)', () => {
    const guest: CartItem[] = [
      { productId: A, quantity: 2 },
      { productId: B, quantity: 1 }
    ]
    const account: CartItem[] = [
      { productId: A, quantity: 3 },
      { productId: C, quantity: 1 }
    ]

    expect(mergeCarts(guest, account, plenty)).toEqual([
      { productId: A, quantity: 3 },
      { productId: B, quantity: 1 },
      { productId: C, quantity: 1 }
    ])
  })

  it('keeps the larger quantity, never the sum, whichever side has it', () => {
    const merged = mergeCarts(
      [{ productId: A, quantity: 5 }],
      [{ productId: A, quantity: 2 }],
      plenty
    )
    expect(merged).toEqual([{ productId: A, quantity: 5 }])
  })

  it('caps a shared product at its stock', () => {
    const merged = mergeCarts(
      [{ productId: A, quantity: 2 }],
      [{ productId: A, quantity: 8 }],
      { [A]: 4 }
    )
    expect(merged).toEqual([{ productId: A, quantity: 4 }])
  })

  it('caps a product present on one side only', () => {
    expect(mergeCarts([], [{ productId: C, quantity: 10 }], { [C]: 3 })).toEqual([
      { productId: C, quantity: 3 }
    ])
    expect(mergeCarts([{ productId: B, quantity: 10 }], [], { [B]: 3 })).toEqual([
      { productId: B, quantity: 3 }
    ])
  })

  it('drops a product that is out of stock', () => {
    expect(mergeCarts([{ productId: A, quantity: 1 }], [{ productId: B, quantity: 2 }], { [A]: 0, [B]: 5 })).toEqual([
      { productId: B, quantity: 2 }
    ])
  })

  it('keeps a product without a cap when its stock is unknown', () => {
    expect(mergeCarts([], [{ productId: C, quantity: 7 }], {})).toEqual([{ productId: C, quantity: 7 }])
    expect(mergeCarts([], [{ productId: C, quantity: 7 }], { [C]: Number.NaN })).toEqual([
      { productId: C, quantity: 7 }
    ])
  })

  it('rounds a fractional stock down and treats a negative stock as 0', () => {
    expect(mergeCarts([{ productId: A, quantity: 9 }], [], { [A]: 2.7 })).toEqual([{ productId: A, quantity: 2 }])
    expect(mergeCarts([{ productId: A, quantity: 9 }], [], { [A]: -1 })).toEqual([])
  })

  it('lists the guest lines first, then the account-only lines', () => {
    const merged = mergeCarts(
      [
        { productId: C, quantity: 1 },
        { productId: A, quantity: 1 }
      ],
      [
        { productId: B, quantity: 1 },
        { productId: A, quantity: 2 }
      ],
      plenty
    )
    expect(merged.map((item) => item.productId)).toEqual([C, A, B])
  })

  it('returns the other cart when one side is empty, and [] when both are', () => {
    const cart: CartItem[] = [{ productId: A, quantity: 2 }]
    expect(mergeCarts(cart, [], plenty)).toEqual(cart)
    expect(mergeCarts([], cart, plenty)).toEqual(cart)
    expect(mergeCarts([], [], plenty)).toEqual([])
  })

  it('adds up a product listed twice on the same side before comparing', () => {
    const merged = mergeCarts(
      [
        { productId: A, quantity: 1 },
        { productId: A, quantity: 2 }
      ],
      [{ productId: A, quantity: 2 }],
      plenty
    )
    expect(merged).toEqual([{ productId: A, quantity: 3 }])
  })

  it('ignores invalid lines (id or quantity not a positive integer)', () => {
    const merged = mergeCarts(
      [
        { productId: 0, quantity: 1 },
        { productId: -4, quantity: 1 },
        { productId: 1.5, quantity: 1 },
        { productId: A, quantity: 0 },
        { productId: B, quantity: -2 },
        { productId: C, quantity: 1.5 }
      ],
      [{ productId: B, quantity: 1 }],
      plenty
    )
    expect(merged).toEqual([{ productId: B, quantity: 1 }])
  })

  it('does not mutate its inputs', () => {
    const guest: CartItem[] = [{ productId: A, quantity: 2 }]
    const account: CartItem[] = [{ productId: A, quantity: 9 }]
    const stock = { [A]: 4 }
    const snapshot = JSON.stringify([guest, account, stock])

    mergeCarts(guest, account, stock)

    expect(JSON.stringify([guest, account, stock])).toBe(snapshot)
  })
})

describe('describeMerge / countAddedFromAccount', () => {
  const guest: CartItem[] = [
    { productId: A, quantity: 2 },
    { productId: B, quantity: 1 }
  ]

  it('counts the units the account added (brief example: 2 articles)', () => {
    const merged: CartItem[] = [
      { productId: A, quantity: 3 },
      { productId: B, quantity: 1 },
      { productId: C, quantity: 1 }
    ]
    expect(countAddedFromAccount(guest, merged)).toBe(2)
    expect(describeMerge(guest, merged)).toBe(
      '2 articles de votre compte ont été ajoutés à votre panier.'
    )
  })

  it('uses the singular for one article', () => {
    const merged: CartItem[] = [...guest, { productId: C, quantity: 1 }]
    expect(describeMerge(guest, merged)).toBe('1 article de votre compte a été ajouté à votre panier.')
  })

  it('returns an empty message when the account added nothing', () => {
    expect(describeMerge(guest, guest)).toBe('')
    expect(describeMerge([], [])).toBe('')
  })

  it('does not count units removed by the stock cap as added', () => {
    const merged: CartItem[] = [{ productId: A, quantity: 1 }]
    expect(countAddedFromAccount(guest, merged)).toBe(0)
  })
})
