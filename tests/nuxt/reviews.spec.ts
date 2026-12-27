import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ReviewSection from '../../app/components/review/ReviewSection.vue'
import fixture from '../fixtures/reviews.json'

const fourAndFive = fixture.filter((r) => r.rating >= 4).length

describe('ReviewSection', () => {
  it('applies the sort and the filter found in the URL', async () => {
    const wrapper = await mountSuspended(ReviewSection, {
      props: { reviews: fixture },
      route: '/products/1?avis_tri=note_asc&avis_notes=4,5'
    })

    const items = wrapper.findAll('.reviews__item')
    expect(items).toHaveLength(fourAndFive)
    expect(items[0]!.text()).toContain('4 étoiles')
    expect(wrapper.findAll('button[aria-pressed="true"]')).toHaveLength(2)
  })

  it('filters from the histogram buttons, updates the URL and resets', async () => {
    const wrapper = await mountSuspended(ReviewSection, {
      props: { reviews: fixture },
      route: '/products/1?other=x'
    })
    const { currentRoute } = useRouter()
    const button = (stars: string) => wrapper.find(`button[aria-label^="${stars}"]`)

    // The navigation is asynchronous: wait for the URL, not for a fixed delay.
    const expectQuery = (query: Record<string, string>) =>
      vi.waitFor(() => expect(currentRoute.value.query).toEqual(query))

    await button('5 étoiles').trigger('click')
    await expectQuery({ other: 'x', avis_notes: '5' })
    await button('4 étoiles').trigger('click')
    await expectQuery({ other: 'x', avis_notes: '4,5' })
    await nextTick()

    expect(button('4 étoiles').attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.reviews__item')).toHaveLength(fourAndFive)

    await wrapper.find('.reviews__reset').trigger('click')
    await expectQuery({ other: 'x' })
    await nextTick()
    expect(wrapper.findAll('.reviews__item')).toHaveLength(fixture.length)
  })

  it('keeps every change when the user clicks faster than the navigation', async () => {
    const wrapper = await mountSuspended(ReviewSection, {
      props: { reviews: fixture },
      route: '/products/1?fast=x'
    })
    const { currentRoute } = useRouter()

    // No wait in between: the URL has not changed yet at the second click.
    wrapper.find('button[aria-label^="5 étoiles"]').trigger('click')
    wrapper.find('button[aria-label^="4 étoiles"]').trigger('click')
    wrapper.find('select').setValue('note_asc')

    await vi.waitFor(() =>
      expect(currentRoute.value.query).toEqual({
        fast: 'x',
        avis_tri: 'note_asc',
        avis_notes: '4,5'
      })
    )
  })

  it('shows an explicit message when the filter matches nothing', async () => {
    const wrapper = await mountSuspended(ReviewSection, {
      props: { reviews: fixture.filter((r) => r.rating === 5) },
      route: '/products/1?avis_notes=1'
    })
    expect(wrapper.find('[role="status"]').text()).toBe(
      'Aucun avis ne correspond aux notes sélectionnées.'
    )
  })

  it('gives the chart a text equivalent', async () => {
    const wrapper = await mountSuspended(ReviewSection, {
      props: { reviews: fixture },
      route: '/products/1'
    })
    const svg = wrapper.find('svg[role="img"]')
    expect(svg.find('title').text()).toBe('Répartition des avis par note')
    expect(svg.find('desc').text()).toContain('5 étoiles : 23 avis, 41')
  })
})
