import { describe, expect, it } from 'vitest'
import {
  CHECKOUT_STEPS,
  findCheckoutStepByPath,
  getCheckoutStep,
  paymentLabel,
  stepDocumentTitle,
  toCartsAddBody,
  toShippingDraft,
  validatePayment,
  validateShipping
} from '../../app/utils/checkout'
import type { ShippingDraft } from '../../app/types/checkout'

const valid: ShippingDraft = {
  fullName: 'Emily Johnson',
  address: '12 rue de la Cité',
  postalCode: '10000',
  city: 'Troyes',
  phone: '06 12 34 56 78'
}

describe('checkout steps', () => {
  it('has the 5 steps of the brief, numbered 1 to 5', () => {
    expect(CHECKOUT_STEPS.map((step) => `${step.number}. ${step.label}`)).toEqual([
      '1. Panier',
      '2. Connexion',
      '3. Coordonnées',
      '4. Livraison et paiement',
      '5. Confirmation'
    ])
  })

  it('builds the page title of a step', () => {
    expect(stepDocumentTitle(getCheckoutStep('coordonnees'))).toBe(
      'Étape 3 sur 5 – Coordonnées · ChampaShop'
    )
  })

  it('finds a step from its path, with or without a trailing slash', () => {
    expect(findCheckoutStepByPath('/commande')?.id).toBe('panier')
    expect(findCheckoutStepByPath('/commande/livraison/')?.id).toBe('livraison')
    expect(findCheckoutStepByPath('/products')).toBeUndefined()
  })
})

describe('validateShipping', () => {
  it('accepts a valid form and returns trimmed values', () => {
    const result = validateShipping({ ...valid, city: '  Troyes  ' })
    expect(result).toEqual({ success: true, data: valid })
  })

  it('accepts the international phone number of the demo account', () => {
    expect(validateShipping({ ...valid, phone: '+81 965-431-3024' }).success).toBe(true)
  })

  it('reports every empty field, in the order of the form, in French', () => {
    const result = validateShipping({ fullName: ' ', address: '', postalCode: '', city: '', phone: '' })
    expect(result).toEqual({
      success: false,
      errors: [
        { field: 'fullName', message: 'Indiquez votre nom.' },
        { field: 'address', message: 'Indiquez votre adresse.' },
        { field: 'postalCode', message: 'Indiquez votre code postal.' },
        { field: 'city', message: 'Indiquez votre ville.' },
        { field: 'phone', message: 'Indiquez votre numéro de téléphone.' }
      ]
    })
  })

  it.each(['1000', '100000', '1000A', '10 00'])('rejects the postal code "%s"', (postalCode) => {
    expect(validateShipping({ ...valid, postalCode })).toEqual({
      success: false,
      errors: [{ field: 'postalCode', message: 'Le code postal doit contenir exactement 5 chiffres.' }]
    })
  })

  it.each(['06 12 34', '06-12-34-56-78-90-12-34', 'appelez-moi', '06 12 34 56 7x'])(
    'rejects the phone number "%s"',
    (phone) => {
      const result = validateShipping({ ...valid, phone })
      expect(result.success).toBe(false)
      if (!result.success) expect(result.errors.map((error) => error.field)).toEqual(['phone'])
    }
  )

  it('rejects a name or an address that is too short', () => {
    const result = validateShipping({ ...valid, fullName: 'E', address: '12' })
    expect(result).toEqual({
      success: false,
      errors: [
        { field: 'fullName', message: 'Le nom doit contenir au moins 2 caractères.' },
        { field: 'address', message: 'L’adresse doit contenir au moins 5 caractères.' }
      ]
    })
  })
})

describe('validatePayment', () => {
  it('accepts « Carte » and « Virement »', () => {
    expect(validatePayment('card')).toEqual({ success: true, data: 'card' })
    expect(validatePayment('transfer')).toEqual({ success: true, data: 'transfer' })
  })

  it('asks for a choice when none was made', () => {
    expect(validatePayment(null)).toEqual({
      success: false,
      errors: [{ field: 'payment', message: 'Choisissez un mode de paiement.' }]
    })
  })

  it('labels the methods in French', () => {
    expect(paymentLabel('card')).toBe('Carte')
    expect(paymentLabel('transfer')).toBe('Virement')
  })
})

describe('toShippingDraft', () => {
  it('prefills the form from /auth/me', () => {
    expect(
      toShippingDraft({
        firstName: 'Emily',
        lastName: 'Johnson',
        phone: '+81 965-431-3024',
        address: { address: '626 Main Street', city: 'Phoenix', postalCode: '29112' }
      })
    ).toEqual({
      fullName: 'Emily Johnson',
      address: '626 Main Street',
      postalCode: '29112',
      city: 'Phoenix',
      phone: '+81 965-431-3024'
    })
  })

  it('leaves missing values empty', () => {
    expect(toShippingDraft({ firstName: 'Emily' })).toEqual({
      fullName: 'Emily',
      address: '',
      postalCode: '',
      city: '',
      phone: ''
    })
  })
})

describe('toCartsAddBody', () => {
  it('maps the cart to the POST /carts/add body', () => {
    expect(
      toCartsAddBody(1, [
        { productId: 1, quantity: 3 },
        { productId: 3, quantity: 1 }
      ])
    ).toEqual({
      userId: 1,
      products: [
        { id: 1, quantity: 3 },
        { id: 3, quantity: 1 }
      ]
    })
  })
})
