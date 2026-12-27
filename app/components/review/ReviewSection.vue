<template>
  <section class="reviews" aria-labelledby="reviews-title">
    <h2 id="reviews-title" class="reviews__title">Avis clients</h2>

    <p v-if="reviews.length === 0" class="reviews__empty">Aucun avis pour ce produit.</p>

    <div v-else class="reviews__layout">
      <div class="reviews__summary">
        <p class="reviews__average">
          <!-- null only if every rating is invalid: no average to show. -->
          <strong class="reviews__score">{{
            average === null ? '–' : formatAverageRating(average)
          }}</strong>
          / 5
          <span class="reviews__count">{{ reviews.length }} avis</span>
        </p>
        <ReviewHistogram :distribution="distribution" :selected="ratings" @toggle="toggle" />
        <p class="reviews__hint">Cliquez sur une ou plusieurs barres pour filtrer les avis.</p>
      </div>

      <div class="reviews__main">
        <div class="reviews__toolbar">
          <label class="reviews__sort">
            <span>Trier par</span>
            <!-- :selected on the options: HTML has no `value` on <select>, so
                 the server-rendered page would show the wrong option. -->
            <select @change="onSortChange">
              <option
                v-for="option in REVIEW_SORT_OPTIONS"
                :key="option.value"
                :value="option.value"
                :selected="option.value === sort"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
          <!-- Always rendered: removing it on click would lose keyboard focus. -->
          <button
            type="button"
            class="btn btn--ghost reviews__reset"
            :aria-disabled="ratings.length === 0"
            @click="reset"
          >
            Réinitialiser
          </button>
        </div>

        <p class="reviews__status" role="status">{{ status }}</p>

        <ul v-if="visibleReviews.length > 0" class="reviews__list">
          <li
            v-for="(review, index) in visibleReviews"
            :key="`${review.date}-${review.reviewerName}-${index}`"
            class="reviews__item card"
          >
            <p class="reviews__item-head">
              <span class="reviews__rating">
                <span aria-hidden="true">{{ review.rating }} ★</span>
                <span class="sr-only">{{ starsLabel(review.rating) }}</span>
              </span>
              <span class="reviews__author">{{ review.reviewerName }}</span>
              <time class="reviews__date" :datetime="review.date">
                {{ formatReviewDate(review.date) }}
              </time>
            </p>
            <p class="reviews__comment">{{ review.comment }}</p>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ReviewHistogram from './ReviewHistogram.vue'
import { useReviewFilters } from '../../composables/useReviewFilters'
import type { Review } from '../../types/dummyjson'
import {
  REVIEW_SORT_OPTIONS,
  computeAverageRating,
  computeRatingDistribution,
  filterReviews,
  formatAverageRating,
  formatReviewDate,
  sortReviews,
  starsLabel
} from '../../utils/reviews'

const props = defineProps<{ reviews: Review[] }>()

const { sort, ratings, setSort, toggle, reset } = useReviewFilters()

// The average and the histogram always describe all the reviews, not the
// filtered ones: they must not change while the user is filtering.
const average = computed(() => computeAverageRating(props.reviews))
const distribution = computed(() => computeRatingDistribution(props.reviews))

const visibleReviews = computed(() =>
  sortReviews(filterReviews(props.reviews, ratings.value), sort.value)
)

const status = computed(() =>
  visibleReviews.value.length === 0
    ? 'Aucun avis ne correspond aux notes sélectionnées.'
    : `${visibleReviews.value.length} avis sur ${props.reviews.length} affichés`
)

function onSortChange(event: Event): void {
  if (event.target instanceof HTMLSelectElement) setSort(event.target.value)
}
</script>

<style scoped>
.reviews {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--color-border-soft);
}
.reviews__title {
  font-family: var(--font-display);
  margin: 0 0 1.25rem;
}
.reviews__empty {
  color: var(--color-text-muted);
}

.reviews__layout {
  display: grid;
  grid-template-columns: minmax(0, 360px) minmax(0, 1fr);
  gap: 2.5rem;
  align-items: start;
}

.reviews__average {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
}
.reviews__score {
  font-size: 2.2rem;
  line-height: 1;
}
.reviews__count {
  margin-left: auto;
  color: var(--color-text-muted);
}
.reviews__hint {
  margin: 0.75rem 0 0;
  color: var(--color-text-muted);
  font-size: 0.85rem;
}

.reviews__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.reviews__sort {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
}
.reviews__reset {
  --btn-fg: var(--rose-700);
}
.reviews__status {
  margin: 1rem 0;
  color: var(--color-text-muted);
}

.reviews__list {
  display: grid;
  gap: 0.85rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.reviews__item {
  padding: 1rem 1.25rem;
}
.reviews__item-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.4rem;
}
.reviews__rating {
  color: var(--rose-700);
  font-weight: 600;
}
.reviews__author {
  font-weight: 600;
}
.reviews__date {
  margin-left: auto;
  color: var(--color-text-muted);
  font-size: 0.88rem;
}
.reviews__comment {
  margin: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 860px) {
  .reviews__layout {
    grid-template-columns: 1fr;
    gap: 1.75rem;
  }
}
</style>
