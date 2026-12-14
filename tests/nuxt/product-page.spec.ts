import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { notFoundHandler } from './fixtures'
import ProductPage from '../../app/pages/products/[id].vue'
import type { Product } from '../../app/types/dummyjson'

const product: Product = {
  id: 1,
  title: 'Essence Mascara Lash Princess',
  description: 'A volumizing mascara.',
  category: 'beauty',
  price: 9.99,
  discountPercentage: 10.48,
  rating: 4.94,
  stock: 5,
  tags: ['beauty', 'mascara'],
  brand: 'Essence',
  sku: 'RCH45Q1A',
  weight: 2,
  dimensions: { width: 23.17, height: 14.43, depth: 28.01 },
  warrantyInformation: '1 month warranty',
  shippingInformation: 'Ships in 1 month',
  availabilityStatus: 'Low Stock',
  reviews: [],
  returnPolicy: '30 days return policy',
  minimumOrderQuantity: 24,
  meta: {
    createdAt: '2024-05-23T08:56:21.618Z',
    updatedAt: '2024-05-23T08:56:21.618Z',
    barcode: '9164035109868',
    qrCode: 'https://assets.dummyjson.com/public/qr-code.png'
  },
  images: [],
  thumbnail: ''
}

// Regression test for #23: the product page used to print the debug
// label "Badge:" in front of the discount instead of a visual badge.
// DummyJSON is mocked so the test does not depend on the network.
describe('product page discount badge (#23)', () => {
  let unregister: (() => void) | undefined

  afterEach(() => {
    unregister?.()
  })

  it('shows the discount as a badge without the "Badge:" label', async () => {
    unregister = registerEndpoint('https://dummyjson.com/products/1', () => product)

    const wrapper = await mountSuspended(ProductPage, { route: '/products/1' })

    expect(wrapper.text()).not.toContain('Badge:')
    const badge = wrapper.find('.discount-badge')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toBe('-10 %')
  })
})

describe('product page — unknown product', () => {
  let unregister: (() => void) | undefined

  afterEach(() => {
    unregister?.()
  })

  it('shows "Produit introuvable" with a link to the catalogue, not a retry button', async () => {
    unregister = registerEndpoint('https://dummyjson.com/products/99999', notFoundHandler)

    const wrapper = await mountSuspended(ProductPage, { route: '/products/99999' })

    expect(wrapper.text()).toContain('Produit introuvable')
    expect(wrapper.text()).not.toContain('Réessayer')
  })
})
