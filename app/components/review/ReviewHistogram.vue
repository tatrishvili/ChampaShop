<template>
  <div class="histogram">
    <!-- A single hand-written SVG. Its text equivalent is <title> + <desc>. -->
    <svg
      class="histogram__chart"
      :viewBox="`0 0 ${WIDTH} ${ROW_HEIGHT * STAR_RATINGS.length}`"
      role="img"
      :aria-labelledby="`${uid}-title`"
      :aria-describedby="`${uid}-desc`"
    >
      <title :id="`${uid}-title`">Répartition des avis par note</title>
      <desc :id="`${uid}-desc`">{{ description }}</desc>
      <g
        v-for="(row, index) in rows"
        :key="row.rating"
        :transform="`translate(0 ${index * ROW_HEIGHT})`"
      >
        <text class="histogram__text" x="10" :y="ROW_HEIGHT / 2">{{ row.rating }} ★</text>
        <rect
          class="histogram__track"
          :x="BAR_X"
          :y="BAR_Y"
          :width="BAR_WIDTH"
          :height="BAR_HEIGHT"
          rx="3"
        />
        <rect
          class="histogram__bar"
          :class="{ 'histogram__bar--dimmed': selected.length > 0 && !row.pressed }"
          :x="BAR_X"
          :y="BAR_Y"
          :width="(BAR_WIDTH * row.percent) / 100"
          :height="BAR_HEIGHT"
          rx="3"
        />
        <text class="histogram__text" :x="WIDTH - 10" :y="ROW_HEIGHT / 2" text-anchor="end">
          {{ row.value }}
        </text>
      </g>
    </svg>

    <!-- Real buttons laid over the chart, one per bar. -->
    <div class="histogram__buttons" role="group" aria-label="Filtrer les avis par note">
      <button
        v-for="row in rows"
        :key="row.rating"
        type="button"
        class="histogram__button"
        :aria-pressed="row.pressed"
        :aria-label="row.label"
        @click="emit('toggle', row.rating)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type { RatingDistribution, StarRating } from '../../types/dummyjson'
import { STAR_RATINGS, starsLabel } from '../../utils/reviews'

const props = defineProps<{
  distribution: RatingDistribution
  /** Ratings currently used as a filter. */
  selected: StarRating[]
}>()

const emit = defineEmits<{ toggle: [rating: StarRating] }>()

// viewBox units, not pixels: the chart scales with its container.
const WIDTH = 360
const ROW_HEIGHT = 34
const BAR_X = 48
const BAR_WIDTH = 210
const BAR_HEIGHT = 14
const BAR_Y = (ROW_HEIGHT - BAR_HEIGHT) / 2

const uid = useId()

const rows = computed(() =>
  STAR_RATINGS.map((rating) => {
    const { count, percent } = props.distribution[rating]
    return {
      rating,
      percent,
      pressed: props.selected.includes(rating),
      value: `${count} (${percent}\u00A0%)`,
      label: `${starsLabel(rating)} : ${count} avis, ${percent}\u00A0%`
    }
  })
)

const description = computed(() => rows.value.map((row) => row.label).join(' ; '))
</script>

<style scoped>
.histogram {
  position: relative;
  width: 100%;
}

.histogram__chart {
  display: block;
  width: 100%;
  height: auto;
}

/* currentColor follows the text color of the theme, and the rose bar keeps a
   contrast above 3:1 on both a white and a dark background. */
.histogram__text {
  fill: currentColor;
  font-size: 14px;
  font-weight: 500;
  dominant-baseline: central;
}
.histogram__track {
  fill: currentColor;
  opacity: 0.12;
}
.histogram__bar {
  fill: var(--color-primary);
  transition: opacity 0.15s ease;
}
.histogram__bar--dimmed {
  opacity: 0.35;
}

.histogram__buttons {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: repeat(5, 1fr);
}
.histogram__button {
  min-height: 0;
  padding: 0;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  cursor: pointer;
}
.histogram__button:hover {
  border-color: var(--rose-300);
}
.histogram__button[aria-pressed='true'] {
  border-color: currentColor;
}
.histogram__button:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 1px;
  border-radius: var(--radius-sm);
}
</style>
