export interface ProductDimensions {
  width: number
  height: number
  depth: number
}

/** A customer review as used by the app: no e-mail address (GDPR). */
export interface Review {
  rating: number
  comment: string
  /** ISO 8601 date. */
  date: string
  reviewerName: string
}

/** A review as DummyJSON returns it. Never store or render it as is. */
export interface ApiReview extends Review {
  reviewerEmail: string
}

export type ReviewSort = 'date_desc' | 'date_asc' | 'note_desc' | 'note_asc'

export type StarRating = 1 | 2 | 3 | 4 | 5

export type RatingDistribution = Record<StarRating, { count: number; percent: number }>

export interface ProductMeta {
  createdAt: string
  updatedAt: string
  barcode: string
  qrCode: string
}

export interface Product {
  id: number
  title: string
  description: string
  category: string
  price: number
  discountPercentage: number
  rating: number
  stock: number
  tags: string[]
  brand: string
  sku: string
  weight: number
  dimensions: ProductDimensions
  warrantyInformation: string
  shippingInformation: string
  availabilityStatus: string
  reviews: Review[]
  returnPolicy: string
  minimumOrderQuantity: number
  meta: ProductMeta
  images: string[]
  thumbnail: string
}

export interface ProductsResponse {
  products: Product[]
  total: number
  skip: number
  limit: number
}

/** Raw API product: its reviews still carry the reviewers' e-mails. */
export interface ApiProduct extends Omit<Product, 'reviews'> {
  reviews: ApiReview[]
}

/** Raw API list response, see `ApiProduct`. */
export interface ApiProductsResponse extends Omit<ProductsResponse, 'products'> {
  products: ApiProduct[]
}

export interface ProductsCategory {
  slug: string
  name: string
  url: string
}

/** Minimal product data the cart needs to price a line. */
export interface CartProductSnapshot {
  id: number
  title: string
  price: number
  category: string
  stock: number
  thumbnail: string
}

/** Fields the recently-viewed cards render (fetched with `?select=`). */
export type RecentlyViewedProduct = Pick<
  Product,
  'id' | 'title' | 'price' | 'thumbnail' | 'rating' | 'stock' | 'discountPercentage'
>

/** One line of a DummyJSON cart (`GET /carts/user/{id}`, `POST /carts/add`). */
export interface ApiCartProduct {
  id: number
  title: string
  price: number
  quantity: number
  total: number
  discountPercentage: number
  discountedTotal: number
  thumbnail: string
}

/**
 * A DummyJSON cart. It carries no category and no stock: the cart store fetches
 * them separately so that the promotions engine and the stock cap stay right.
 */
export interface ApiCart {
  id: number
  products: ApiCartProduct[]
  total: number
  discountedTotal: number
  userId: number
  totalProducts: number
  totalQuantity: number
}

/** `GET /carts/user/{id}`. */
export interface UserCartsResponse {
  carts: ApiCart[]
  total: number
  skip: number
  limit: number
}

/** Body of `POST /carts/add`. */
export interface CartsAddBody {
  userId: number
  products: { id: number; quantity: number }[]
}
