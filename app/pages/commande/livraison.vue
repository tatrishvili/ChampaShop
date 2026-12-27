<template>
  <section class="step">
    <h1 ref="heading" class="step__title" tabindex="-1">Livraison et paiement</h1>

    <ErrorSummary ref="summary" :errors="errors" :field-id="paymentFieldId" />

    <div class="step__grid">
      <form class="step__form" novalidate @submit.prevent="onSubmit">
        <fieldset class="step__fieldset">
          <legend class="step__legend">Livraison</legend>
          <p class="step__line">
            <strong>Livraison standard</strong> :
            {{ cart.summary.shippingCents === 0 ? 'offerte' : formatCents(cart.summary.shippingCents) }}
          </p>
          <p v-if="checkout.shipping" class="step__address">
            {{ checkout.shipping.fullName }}<br>
            {{ checkout.shipping.address }}<br>
            {{ checkout.shipping.postalCode }} {{ checkout.shipping.city }}<br>
            {{ checkout.shipping.phone }}
          </p>
          <NuxtLink to="/commande/coordonnees" class="step__edit">Modifier les coordonnées</NuxtLink>
        </fieldset>

        <fieldset class="step__fieldset">
          <legend class="step__legend">
            Mode de paiement <span class="step__required">(obligatoire)</span>
          </legend>
          <p id="payment-note" class="step__note muted">
            Paiement fictif : aucune donnée bancaire ne vous sera demandée.
          </p>
          <div v-for="method in PAYMENT_METHODS" :key="method.value" class="step__radio">
            <input
              :id="paymentFieldId(method.value)"
              v-model="checkout.payment"
              type="radio"
              name="payment"
              :value="method.value"
              :aria-invalid="paymentError ? 'true' : undefined"
              :aria-describedby="paymentError ? 'payment-note payment-error' : 'payment-note'"
            >
            <label :for="paymentFieldId(method.value)">{{ method.label }}</label>
          </div>
          <p v-if="paymentError" id="payment-error" class="step__error">
            <span class="sr-only">Erreur : </span>{{ paymentError }}
          </p>
        </fieldset>

        <!-- Network failures are announced: the region is always in the DOM. -->
        <p class="step__live" :class="{ 'step__alert': submitError }" role="alert">
          {{ submitError }}
        </p>

        <div class="step__actions">
          <!-- aria-disabled, not disabled: a disabled button loses the focus. -->
          <button type="submit" class="btn" :aria-disabled="pending">
            {{ pending ? 'Envoi de la commande…' : 'Confirmer la commande' }}
          </button>
          <NuxtLink to="/commande/coordonnees" class="btn btn--ghost">Retour aux coordonnées</NuxtLink>
        </div>
      </form>

      <aside>
        <CartSummary :summary="cart.summary" />
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import CartSummary from '../../components/cart/CartSummary.vue'
import ErrorSummary from '../../components/checkout/ErrorSummary.vue'
import { useCheckoutStep } from '../../composables/useCheckoutStep'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { useCheckoutStore } from '../../stores/checkout'
import type { FieldError } from '../../types/checkout'
import { PAYMENT_METHODS, validatePayment } from '../../utils/checkout'
import { formatCents } from '../../utils/money'

// Step 4: standard delivery (price from the promotions engine) and a
// fictitious payment choice. Confirming sends POST /carts/add.
definePageMeta({
  middleware: [
    () => {
      if (useCartStore().isEmpty) return navigateTo('/commande', { replace: true })
      if (!useCheckoutStore().shipping) return navigateTo('/commande/coordonnees', { replace: true })
    }
  ]
})

const auth = useAuthStore()
const cart = useCartStore()
const checkout = useCheckoutStore()
const { heading } = useCheckoutStep('livraison')

const errors = ref<FieldError<'payment'>[]>([])
const summary = ref<InstanceType<typeof ErrorSummary> | null>(null)
const pending = ref<boolean>(false)
const submitError = ref<string>('')

// Choosing a method fixes the only possible error of this form.
watch(
  () => checkout.payment,
  () => {
    errors.value = []
  }
)

const paymentError = computed<string | undefined>(() => errors.value[0]?.message)

/** The summary link of the "payment" error goes to the first radio button. */
function paymentFieldId(field: string): string {
  return field === 'payment' ? `payment-${PAYMENT_METHODS[0]?.value ?? 'card'}` : `payment-${field}`
}

async function onSubmit(): Promise<void> {
  if (pending.value) return
  const result = validatePayment(checkout.payment)
  if (!result.success) {
    errors.value = result.errors
    await nextTick()
    summary.value?.focus()
    return
  }
  errors.value = []

  const user = auth.user
  const shipping = checkout.shipping
  if (!user || !shipping) {
    await navigateTo('/commande/coordonnees')
    return
  }

  pending.value = true
  submitError.value = ''
  try {
    await checkout.placeOrder({
      userId: user.id,
      items: cart.cartItems,
      totalCents: cart.summary.totalCents,
      payment: result.data,
      shipping
    })
    cart.clear()
    await navigateTo('/commande/confirmation')
  } catch {
    submitError.value =
      'La commande n’a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.'
  } finally {
    pending.value = false
  }
}
</script>

<style scoped>
.step__title {
  font-family: var(--font-display);
  margin: 0 0 1.5rem;
}

.step__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 32px;
  align-items: start;
}

.step__form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.step__fieldset {
  margin: 0;
  padding: 1.1rem 1.25rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
}
.step__legend {
  padding: 0 0.4rem;
  font-weight: 700;
}
.step__required {
  font-weight: 400;
  color: var(--color-text-muted);
}

.step__line,
.step__address,
.step__note {
  margin: 0 0 0.75rem;
}
.step__edit {
  font-weight: 600;
  text-decoration: underline;
}

.step__radio {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0;
}
.step__radio input {
  width: 1.15rem;
  height: 1.15rem;
  accent-color: var(--color-primary-strong);
}
.step__radio input:focus-visible {
  outline: 2px solid var(--color-primary-strong);
  outline-offset: 3px;
}
.step__radio label {
  font-weight: 500;
  cursor: pointer;
}

.step__error {
  margin: 0.5rem 0 0;
  font-weight: 600;
  color: var(--color-error);
}

.step__live {
  margin: 0;
}
.step__alert {
  padding: 0.85rem 1.1rem;
  border-radius: var(--radius-sm);
  background: var(--color-error-soft);
  color: var(--color-error);
  font-weight: 600;
}

.step__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

@media (max-width: 780px) {
  .step__grid {
    grid-template-columns: 1fr;
  }
}
</style>
