/**
 * Checkout funnel (F9) — steps, form validation and request body. Pure
 * TypeScript (Zod only), no Vue, so everything here is unit-tested.
 */
import { z } from 'zod'
import type { AuthContact } from '../types/auth'
import type { CartsAddBody } from '../types/dummyjson'
import type {
  CartItem,
  CheckoutStep,
  CheckoutStepId,
  FieldError,
  PaymentMethod,
  ShippingDetails,
  ShippingDraft,
  ShippingField,
  ValidationResult
} from '../types/checkout'

export const CHECKOUT_STEPS: readonly CheckoutStep[] = [
  { id: 'panier', number: 1, label: 'Panier', path: '/commande' },
  { id: 'connexion', number: 2, label: 'Connexion', path: '/connexion' },
  { id: 'coordonnees', number: 3, label: 'Coordonnées', path: '/commande/coordonnees' },
  { id: 'livraison', number: 4, label: 'Livraison et paiement', path: '/commande/livraison' },
  { id: 'confirmation', number: 5, label: 'Confirmation', path: '/commande/confirmation' }
]

export function getCheckoutStep(id: CheckoutStepId): CheckoutStep {
  const step = CHECKOUT_STEPS.find((candidate) => candidate.id === id)
  if (!step) throw new Error(`Unknown checkout step: ${id}`)
  return step
}

/** The step a path belongs to, or `undefined` outside the funnel. */
export function findCheckoutStepByPath(path: string): CheckoutStep | undefined {
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path
  return CHECKOUT_STEPS.find((step) => step.path === normalized)
}

/** Page title of a step: « Étape 3 sur 5 – Coordonnées · ChampaShop ». */
export function stepDocumentTitle(step: CheckoutStep): string {
  return `Étape ${step.number} sur ${CHECKOUT_STEPS.length} – ${step.label} · ChampaShop`
}

/** Fields in the order they appear in the form (and in the error summary). */
export const SHIPPING_FIELDS: readonly ShippingField[] = [
  'fullName',
  'address',
  'postalCode',
  'city',
  'phone'
]

export const EMPTY_SHIPPING_DRAFT: Readonly<ShippingDraft> = {
  fullName: '',
  address: '',
  postalCode: '',
  city: '',
  phone: ''
}

/**
 * 10 to 15 digits, with optional spaces, dots, dashes, parentheses and a
 * leading "+". French numbers (06 12 34 56 78) and international ones
 * (+81 965-431-3024, the DummyJSON demo account) are both accepted.
 */
function isValidPhone(value: string): boolean {
  if (!/^\+?[\d\s.()-]+$/.test(value)) return false
  const digits = value.replace(/\D/g, '').length
  return digits >= 10 && digits <= 15
}

/**
 * "Coordonnées" form. Every field is trimmed first, so a value made of spaces
 * counts as empty. The first message of each field is the one shown.
 */
export const shippingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Indiquez votre nom.')
    .min(2, 'Le nom doit contenir au moins 2 caractères.'),
  address: z
    .string()
    .trim()
    .min(1, 'Indiquez votre adresse.')
    .min(5, 'L’adresse doit contenir au moins 5 caractères.'),
  postalCode: z
    .string()
    .trim()
    .min(1, 'Indiquez votre code postal.')
    .regex(/^\d{5}$/, 'Le code postal doit contenir exactement 5 chiffres.'),
  city: z.string().trim().min(1, 'Indiquez votre ville.'),
  phone: z
    .string()
    .trim()
    .min(1, 'Indiquez votre numéro de téléphone.')
    .refine(
      isValidPhone,
      'Le numéro de téléphone doit contenir de 10 à 15 chiffres (ex. : 06 12 34 56 78).'
    )
}) satisfies z.ZodType<ShippingDetails>

function isShippingField(value: unknown): value is ShippingField {
  return typeof value === 'string' && (SHIPPING_FIELDS as readonly string[]).includes(value)
}

/**
 * Validate the form. On failure: one error per field (the first one), in the
 * order of the form, ready for the error summary.
 */
export function validateShipping(
  draft: ShippingDraft
): ValidationResult<ShippingDetails, ShippingField> {
  const result = shippingSchema.safeParse(draft)
  if (result.success) return { success: true, data: result.data }

  const byField = new Map<ShippingField, string>()
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (isShippingField(field) && !byField.has(field)) byField.set(field, issue.message)
  }
  const errors: FieldError<ShippingField>[] = SHIPPING_FIELDS.flatMap((field) => {
    const message = byField.get(field)
    return message === undefined ? [] : [{ field, message }]
  })
  return { success: false, errors }
}

export const PAYMENT_METHODS: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'card', label: 'Carte' },
  { value: 'transfer', label: 'Virement' }
]

export const paymentSchema = z.enum(['card', 'transfer'], {
  error: 'Choisissez un mode de paiement.'
}) satisfies z.ZodType<PaymentMethod>

export function validatePayment(
  value: PaymentMethod | null
): ValidationResult<PaymentMethod, 'payment'> {
  const result = paymentSchema.safeParse(value)
  if (result.success) return { success: true, data: result.data }
  return {
    success: false,
    errors: [{ field: 'payment', message: result.error.issues[0]?.message ?? 'Choisissez un mode de paiement.' }]
  }
}

export function paymentLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find(({ value }) => value === method)?.label ?? method
}

/** Prefill the form from GET /auth/me. Missing values become empty strings. */
export function toShippingDraft(contact: Partial<AuthContact>): ShippingDraft {
  return {
    fullName: [contact.firstName, contact.lastName].filter(Boolean).join(' '),
    address: contact.address?.address ?? '',
    postalCode: contact.address?.postalCode ?? '',
    city: contact.address?.city ?? '',
    phone: contact.phone ?? ''
  }
}

/** Body of POST /carts/add for the current cart. */
export function toCartsAddBody(userId: number, items: CartItem[]): CartsAddBody {
  return {
    userId,
    products: items.map(({ productId, quantity }) => ({ id: productId, quantity }))
  }
}
