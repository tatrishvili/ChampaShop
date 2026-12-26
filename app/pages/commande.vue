<template>
  <div class="checkout container">
    <CheckoutSteps :current="current" />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import CheckoutSteps from '../components/checkout/CheckoutSteps.vue'
import { CART_HYDRATION_KEY, useCartHydration } from '../composables/useCartHydration'
import { findCheckoutStepByPath } from '../utils/checkout'

// Checkout funnel layout (F9). Signed-in only: a guest is sent to
// /connexion?redirect=/commande (step 2), which brings them back here. The
// middleware of this parent route also guards every step below it.
definePageMeta({
  middleware: 'auth'
})

const route = useRoute()
const current = computed<number>(() => findCheckoutStepByPath(route.path)?.number ?? 1)

// Product details (price, category, stock) are loaded once for all the steps.
const hydration = useCartHydration()
provide(CART_HYDRATION_KEY, hydration)
await hydration.ready
</script>

<style scoped>
.checkout {
  padding-block: 32px 48px;
}
</style>
