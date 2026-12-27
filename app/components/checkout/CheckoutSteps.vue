<template>
  <nav class="steps" aria-label="Étapes de la commande">
    <ol class="steps__list">
      <li
        v-for="step in CHECKOUT_STEPS"
        :key="step.id"
        class="steps__item"
        :class="{
          'steps__item--current': step.number === current,
          'steps__item--done': step.number < current
        }"
        :aria-current="step.number === current ? 'step' : undefined"
      >
        <span class="steps__number" aria-hidden="true">{{ step.number }}</span>
        <span class="steps__label">
          {{ step.label }}
          <span v-if="step.number < current" class="sr-only">(terminée)</span>
        </span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { CHECKOUT_STEPS } from '../../utils/checkout'

defineProps<{
  /** Number of the current step, 1 to 5. */
  current: number
}>()
</script>

<style scoped>
.steps {
  margin-bottom: 1.75rem;
}

.steps__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: none;
}

.steps__item {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.steps__number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 2px solid var(--color-border);
  border-radius: 50%;
  font-weight: 700;
  font-size: 0.85rem;
}

.steps__item--done {
  color: var(--color-text);
}
.steps__item--done .steps__number {
  border-color: var(--color-primary-strong);
  color: var(--color-primary-strong);
}

.steps__item--current {
  color: var(--color-text);
  font-weight: 700;
}
.steps__item--current .steps__number {
  border-color: var(--color-primary-strong);
  background: var(--color-primary-strong);
  color: #fff;
}
</style>
