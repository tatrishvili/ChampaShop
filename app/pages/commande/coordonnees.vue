<template>
  <section class="step">
    <h1 ref="heading" class="step__title" tabindex="-1">Coordonnées</h1>
    <p class="step__intro muted">Tous les champs sont obligatoires.</p>

    <ErrorSummary ref="summary" :errors="errors" :field-id="fieldId" />

    <form class="step__form" novalidate @submit.prevent="onSubmit">
      <CheckoutField
        :id="fieldId('fullName')"
        v-model="checkout.draft.fullName"
        name="name"
        label="Nom complet"
        autocomplete="name"
        :error="errorFor('fullName')"
      />
      <CheckoutField
        :id="fieldId('address')"
        v-model="checkout.draft.address"
        name="street-address"
        label="Adresse"
        autocomplete="street-address"
        :error="errorFor('address')"
      />
      <div class="step__row">
        <CheckoutField
          :id="fieldId('postalCode')"
          v-model="checkout.draft.postalCode"
          name="postal-code"
          label="Code postal"
          autocomplete="postal-code"
          inputmode="numeric"
          hint="5 chiffres, par exemple 10000."
          :error="errorFor('postalCode')"
        />
        <CheckoutField
          :id="fieldId('city')"
          v-model="checkout.draft.city"
          name="city"
          label="Ville"
          autocomplete="address-level2"
          :error="errorFor('city')"
        />
      </div>
      <CheckoutField
        :id="fieldId('phone')"
        v-model="checkout.draft.phone"
        name="tel"
        type="tel"
        label="Téléphone"
        autocomplete="tel"
        inputmode="tel"
        hint="Par exemple 06 12 34 56 78."
        :error="errorFor('phone')"
      />

      <div class="step__actions">
        <button type="submit" class="btn">Continuer vers la livraison</button>
        <NuxtLink to="/commande" class="btn btn--ghost">Retour au panier</NuxtLink>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import CheckoutField from '../../components/checkout/CheckoutField.vue'
import ErrorSummary from '../../components/checkout/ErrorSummary.vue'
import { useCheckoutStep } from '../../composables/useCheckoutStep'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { useCheckoutStore } from '../../stores/checkout'
import type { AuthContact } from '../../types/auth'
import type { FieldError, ShippingField } from '../../types/checkout'
import { toShippingDraft, validateShipping } from '../../utils/checkout'

// Step 3: shipping details, prefilled from /auth/me.
definePageMeta({
  // Nothing to deliver: back to the cart step.
  middleware: [
    () => {
      if (useCartStore().isEmpty) return navigateTo('/commande', { replace: true })
    }
  ]
})

const auth = useAuthStore()
const checkout = useCheckoutStore()
const { heading } = useCheckoutStep('coordonnees')

const errors = ref<FieldError<ShippingField>[]>([])
const summary = ref<InstanceType<typeof ErrorSummary> | null>(null)

function fieldId(field: string): string {
  return `checkout-${field}`
}

function errorFor(field: ShippingField): string | undefined {
  return errors.value.find((error) => error.field === field)?.message
}

// Prefill once. The values then live in the checkout store, so coming back to
// this step (Retour, browser Back) shows what the user typed, not /auth/me.
if (!checkout.prefilled) {
  try {
    const contact = await auth.apiFetch<AuthContact>('/auth/me')
    checkout.prefill(toShippingDraft(contact))
  } catch {
    // The form simply starts empty.
    checkout.prefill({ ...checkout.draft })
  }
}

async function onSubmit(): Promise<void> {
  const result = validateShipping(checkout.draft)
  if (!result.success) {
    errors.value = result.errors
    // Wait for the summary to render, then move the focus to it.
    await nextTick()
    summary.value?.focus()
    return
  }
  errors.value = []
  checkout.confirmShipping(result.data)
  await navigateTo('/commande/livraison')
}
</script>

<style scoped>
.step__title {
  font-family: var(--font-display);
  margin: 0 0 0.5rem;
}
.step__intro {
  margin: 0 0 1.5rem;
}

.step__form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  max-width: 560px;
}

.step__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 1rem;
}

.step__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

@media (max-width: 560px) {
  .step__row {
    grid-template-columns: 1fr;
  }
}
</style>
