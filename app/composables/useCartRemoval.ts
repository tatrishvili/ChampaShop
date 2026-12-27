import type { Ref } from 'vue'

export interface UseCartRemovalReturn {
  /** Bind it to a `role="status"` region that is always in the page. */
  removedMessage: Ref<string>
  /** Call it when a cart line has just been removed. */
  onRemoved: (name: string) => Promise<void>
}

/**
 * After a cart line is removed, the button that had the focus no longer
 * exists: the browser would send the focus back to the top of the document.
 * Move it to the page heading instead, and announce what was removed.
 */
export function useCartRemoval(heading: Ref<HTMLElement | null>): UseCartRemovalReturn {
  const removedMessage = ref<string>('')

  async function onRemoved(name: string): Promise<void> {
    removedMessage.value = `« ${name} » retiré du panier.`
    await nextTick()
    heading.value?.focus()
  }

  return { removedMessage, onRemoved }
}
