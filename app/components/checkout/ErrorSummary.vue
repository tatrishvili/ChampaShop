<template>
  <div
    v-if="errors.length > 0"
    ref="root"
    class="error-summary"
    role="group"
    tabindex="-1"
    aria-labelledby="error-summary-title"
  >
    <div role="alert">
      <h2 id="error-summary-title" class="error-summary__title">
        {{ errors.length === 1 ? '1 erreur à corriger' : `${errors.length} erreurs à corriger` }}
      </h2>
      <ul class="error-summary__list">
        <li v-for="error in errors" :key="error.field">
          <a :href="`#${fieldId(error.field)}`" @click.prevent="focusField(error.field)">
            {{ error.message }}
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { FieldError } from '../../types/checkout'

const props = defineProps<{
  errors: FieldError[]
  /** Turns a field name into the `id` of its input. */
  fieldId: (field: string) => string
}>()

const root = ref<HTMLDivElement | null>(null)

/** Each error is a link: following it puts the focus in the field. */
function focusField(field: string): void {
  const input = document.getElementById(props.fieldId(field))
  input?.focus()
}

/** Called by the form after an invalid submit. */
function focus(): void {
  root.value?.focus()
}

defineExpose({ focus })
</script>

<style scoped>
.error-summary {
  margin-bottom: 1.5rem;
  padding: 1rem 1.25rem;
  border: 2px solid var(--color-error);
  border-radius: var(--radius-sm);
  background: var(--color-error-soft);
}
.error-summary:focus-visible,
.error-summary:focus {
  outline: 3px solid var(--color-error);
  outline-offset: 3px;
}

.error-summary__title {
  margin: 0 0 0.5rem;
  font-size: 1.05rem;
  color: var(--color-error);
}

.error-summary__list {
  margin: 0;
  padding-left: 1.25rem;
}
.error-summary__list a {
  color: var(--color-error);
  font-weight: 600;
  text-decoration: underline;
}
</style>
