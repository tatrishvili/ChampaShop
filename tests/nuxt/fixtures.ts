import { createError } from 'h3'
import type { Product } from '../../app/types/dummyjson'

/** A complete DummyJSON product, overridable per test. */
export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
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
    thumbnail: '',
    ...overrides
  }
}

/** Endpoint handler answering like DummyJSON for an unknown product. */
export function notFoundHandler(): never {
  throw createError({ statusCode: 404, statusMessage: 'Product not found' })
}
