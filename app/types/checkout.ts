/** A cart line as the merge sees it: a product id and a quantity. */
export interface CartItem {
  productId: number
  quantity: number
}

/** The five steps of the checkout funnel (F9). */
export type CheckoutStepId = 'panier' | 'connexion' | 'coordonnees' | 'livraison' | 'confirmation'

export interface CheckoutStep {
  id: CheckoutStepId
  /** 1 to 5. */
  number: number
  label: string
  path: string
}

/** What the "Coordonnées" form holds while the user is typing (raw strings). */
export interface ShippingDraft {
  fullName: string
  address: string
  postalCode: string
  city: string
  phone: string
}

/** Validated shipping details (trimmed). Same shape as the draft. */
export type ShippingDetails = ShippingDraft

export type ShippingField = keyof ShippingDraft

/** Fictitious payment: no card number is ever asked for. */
export type PaymentMethod = 'card' | 'transfer'

/** One validation error, linked to the field it is about. */
export interface FieldError<Field extends string = string> {
  field: Field
  message: string
}

export type ValidationResult<Data, Field extends string = string> =
  | { success: true; data: Data }
  | { success: false; errors: FieldError<Field>[] }

/** The order shown on the confirmation step. */
export interface PlacedOrder {
  /** Cart id returned by `POST /carts/add`, shown as the order number. */
  id: number
  totalCents: number
  itemCount: number
  payment: PaymentMethod
  shipping: ShippingDetails
}
