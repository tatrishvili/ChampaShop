<template>
  <section v-if="order" class="step">
    <h1 ref="heading" class="step__title" tabindex="-1">Commande confirmée</h1>
    <p class="step__lead">
      Merci {{ order.shipping.fullName }}, votre commande a bien été enregistrée.
    </p>

    <dl class="step__details">
      <div class="step__detail">
        <dt>Numéro de commande</dt>
        <dd class="step__number">{{ order.id }}</dd>
      </div>
      <div class="step__detail">
        <dt>Montant</dt>
        <dd>{{ formatCents(order.totalCents) }}</dd>
      </div>
      <div class="step__detail">
        <dt>Articles</dt>
        <dd>{{ order.itemCount }}</dd>
      </div>
      <div class="step__detail">
        <dt>Paiement</dt>
        <dd>{{ paymentLabel(order.payment) }} (fictif)</dd>
      </div>
      <div class="step__detail">
        <dt>Livraison à</dt>
        <dd>
          {{ order.shipping.address }}, {{ order.shipping.postalCode }} {{ order.shipping.city }}
        </dd>
      </div>
    </dl>

    <p>Votre panier a été vidé.</p>
    <NuxtLink to="/products" class="btn">Continuer mes achats</NuxtLink>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCheckoutStep } from '../../composables/useCheckoutStep'
import { useCheckoutStore } from '../../stores/checkout'
import type { PlacedOrder } from '../../types/checkout'
import { paymentLabel } from '../../utils/checkout'
import { formatCents } from '../../utils/money'

// Step 5: the order number returned by POST /carts/add. The cart was emptied
// by step 4 once the order was accepted.
definePageMeta({
  middleware: [
    () => {
      if (!useCheckoutStore().order) return navigateTo('/commande', { replace: true })
    }
  ]
})

const checkout = useCheckoutStore()
const order = computed<PlacedOrder | null>(() => checkout.order)
const { heading } = useCheckoutStep('confirmation')
</script>

<style scoped>
.step__title {
  font-family: var(--font-display);
  margin: 0 0 0.75rem;
}
.step__lead {
  margin: 0 0 1.5rem;
  font-size: 1.05rem;
}

.step__details {
  display: grid;
  gap: 0.6rem;
  max-width: 560px;
  margin: 0 0 1.5rem;
  padding: 1.25rem 1.4rem;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}
.step__detail {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
}
.step__detail dt {
  font-weight: 600;
}
.step__detail dd {
  margin: 0;
}
.step__number {
  font-weight: 700;
  font-size: 1.1rem;
}
</style>
