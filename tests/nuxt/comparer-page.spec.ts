import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import ComparerPage from '../../app/pages/comparer.vue'
import { makeProduct, notFoundHandler } from './fixtures'

const { navigateToMock } = vi.hoisted(() => ({
  navigateToMock: vi.fn()
}))
mockNuxtImport('navigateTo', () => navigateToMock)

// F6: ids that do not exist are ignored AND removed from the URL with a
// replace redirect; the existing products are still displayed.
describe('comparer page — unknown ids', () => {
  const unregister: Array<() => void> = []

  beforeEach(() => {
    navigateToMock.mockReset()
  })

  afterEach(() => {
    unregister.splice(0).forEach((fn) => fn())
  })

  it('drops a non-existent id from the URL and keeps the others', async () => {
    unregister.push(
      registerEndpoint('https://dummyjson.com/products/1', () => makeProduct({ id: 1 })),
      registerEndpoint('https://dummyjson.com/products/99999', notFoundHandler)
    )

    const wrapper = await mountSuspended(ComparerPage, { route: '/comparer?ids=99999,1' })

    expect(navigateToMock).toHaveBeenCalledWith(
      { path: '/comparer', query: { ids: '1' } },
      { replace: true }
    )
    expect(wrapper.text()).toContain('Essence Mascara Lash Princess')
  })

  it('does not redirect when every id exists', async () => {
    unregister.push(
      registerEndpoint('https://dummyjson.com/products/1', () => makeProduct({ id: 1 })),
      registerEndpoint('https://dummyjson.com/products/2', () =>
        makeProduct({ id: 2, title: 'Eyeshadow Palette with Mirror' })
      )
    )

    await mountSuspended(ComparerPage, { route: '/comparer?ids=1,2' })

    expect(navigateToMock).not.toHaveBeenCalled()
  })

  it('shows the weight with its unit', async () => {
    unregister.push(
      registerEndpoint('https://dummyjson.com/products/1', () => makeProduct({ id: 1, weight: 4 }))
    )

    const wrapper = await mountSuspended(ComparerPage, { route: '/comparer?ids=1' })

    expect(wrapper.text()).toContain('4 kg')
  })
})
