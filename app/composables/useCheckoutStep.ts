import type { Ref } from 'vue'
import type { CheckoutStep, CheckoutStepId } from '../types/checkout'
import { getCheckoutStep, stepDocumentTitle } from '../utils/checkout'

export interface UseCheckoutStepReturn {
  step: CheckoutStep
  /** Bind it to the step's `<h1 tabindex="-1">` with `ref="heading"`. */
  heading: Ref<HTMLHeadingElement | null>
}

/**
 * Shared behaviour of a checkout step (F9):
 * - the page title becomes « Étape 3 sur 5 – Coordonnées · ChampaShop »;
 * - after a client-side navigation to the step, the focus moves to its `<h1>`,
 *   so keyboard and screen reader users start reading the new step.
 *
 * On the first load of the site the focus is left alone (it must start on the
 * "Aller au contenu" link). `isHydrating` is read in setup: by the time
 * `onMounted` runs, Nuxt has already set it back to false.
 */
export function useCheckoutStep(id: CheckoutStepId): UseCheckoutStepReturn {
  const step = getCheckoutStep(id)
  const heading = ref<HTMLHeadingElement | null>(null)
  const nuxtApp = useNuxtApp()
  const arrivedByNavigation = import.meta.client && !nuxtApp.isHydrating

  useHead({ title: stepDocumentTitle(step) })

  onMounted(() => {
    if (arrivedByNavigation) heading.value?.focus()
  })

  return { step, heading }
}
