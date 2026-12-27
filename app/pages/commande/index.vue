<template>
  <section class="step">
    <h1 ref="heading" class="step__title" tabindex="-1">Panier</h1>
    <p class="sr-only" role="status">{{ removedMessage }}</p>

    <div v-if="cart.isEmpty" class="step__empty">
      <p>Votre panier est vide.</p>
      <NuxtLink to="/products" class="btn">Découvrir le catalogue</NuxtLink>
    </div>

    <div v-else class="step__grid">
      <div>
        <p v-if="hydrateError" class="step__notice">
          Certains détails produits n'ont pas pu être chargés.
          <button type="button" class="step__retry" @click="refresh()">Réessayer</button>
        </p>
        <!-- Always rendered: a live region must exist before its text changes. -->
        <p class="step__live" :class="{ 'step__alert': cart.lastError }" aria-live="polite">
          {{ cart.lastError ?? '' }}
        </p>
        <ul class="step__lines">
          <CartLine v-for="item in cart.items" :key="item.productId" :item="item" @removed="onRemoved" />
        </ul>
      </div>

      <aside class="step__aside">
        <CartSummary :summary="cart.summary" />
        <NuxtLink to="/commande/coordonnees" class="btn btn--block">
          Continuer vers les coordonnées
        </NuxtLink>
        <NuxtLink to="/products" class="btn btn--ghost btn--block">Continuer mes achats</NuxtLink>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import CartLine from '../../components/cart/CartLine.vue'
import CartSummary from '../../components/cart/CartSummary.vue'
import { CART_HYDRATION_KEY, useCartHydration } from '../../composables/useCartHydration'
import { useCartRemoval } from '../../composables/useCartRemoval'
import { useCheckoutStep } from '../../composables/useCheckoutStep'
import { useCartStore } from '../../stores/cart'

// Step 1: the cart, priced by the promotions engine, quantities editable.
const cart = useCartStore()
const { heading } = useCheckoutStep('panier')
const { removedMessage, onRemoved } = useCartRemoval(heading)
const { hydrateError, refresh } = inject(CART_HYDRATION_KEY, () => useCartHydration(), true)
</script>

<style scoped>
.step__title {
  font-family: var(--font-display);
  margin: 0 0 1.5rem;
}

.step__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}
.step__empty p {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
}

.step__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 32px;
  align-items: start;
}

.step__lines {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step__aside {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.step__notice {
  margin: 0 0 1rem;
  padding: 0.85rem 1.1rem;
  border-radius: var(--radius-sm);
  background: #fbeede;
  color: #7a4512;
  font-size: 0.9rem;
}
.step__retry {
  margin-left: 0.5rem;
  padding: 0.3rem 0.8rem;
  border: 1px solid currentColor;
  border-radius: var(--radius-pill);
  background: transparent;
  color: inherit;
  font-weight: 600;
  cursor: pointer;
}

.step__live {
  margin: 0;
}
.step__alert {
  margin-bottom: 1rem;
  padding: 0.85rem 1.1rem;
  border-radius: var(--radius-sm);
  background: var(--color-error-soft);
  color: var(--color-error);
  font-weight: 600;
}

@media (max-width: 780px) {
  .step__grid {
    grid-template-columns: 1fr;
  }
}
</style>
