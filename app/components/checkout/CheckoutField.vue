<template>
  <div class="checkout-field">
    <label class="checkout-field__label" :for="id">
      {{ label }} <span class="checkout-field__required">(obligatoire)</span>
    </label>
    <p v-if="hint" :id="`${id}-hint`" class="checkout-field__hint">{{ hint }}</p>
    <input
      :id="id"
      class="checkout-field__input"
      :class="{ 'checkout-field__input--invalid': error }"
      :name="name"
      :type="type"
      :value="modelValue"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      required
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <p v-if="error" :id="`${id}-error`" class="checkout-field__error">
      <span class="sr-only">Erreur : </span>{{ error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type InputMode = 'text' | 'numeric' | 'tel'

const props = withDefaults(
  defineProps<{
    id: string
    name: string
    label: string
    modelValue: string
    autocomplete: string
    type?: 'text' | 'tel'
    inputmode?: InputMode
    hint?: string
    error?: string
  }>(),
  { type: 'text', inputmode: 'text', hint: undefined, error: undefined }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

/** The hint and the error message are both read with the field. */
const describedBy = computed<string | undefined>(() => {
  const ids = [props.hint ? `${props.id}-hint` : '', props.error ? `${props.id}-error` : '']
  const joined = ids.filter(Boolean).join(' ')
  return joined || undefined
})
</script>

<style scoped>
.checkout-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.checkout-field__label {
  font-weight: 600;
  font-size: 0.95rem;
}
.checkout-field__required {
  font-weight: 400;
  color: var(--color-text-muted);
}

.checkout-field__hint {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.checkout-field__input {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
/* Focus ring: 2px, dark rose on white, contrast well above 3:1. */
.checkout-field__input:focus {
  outline: 2px solid var(--color-primary-strong);
  outline-offset: 2px;
  border-color: var(--color-primary-strong);
  box-shadow: none;
}
.checkout-field__input--invalid {
  border: 2px solid var(--color-error);
}

.checkout-field__error {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--color-error);
}
</style>
