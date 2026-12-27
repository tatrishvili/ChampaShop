/**
 * Keep the scroll position when only the query changes on a URL with a hash.
 *
 * Nuxt already does so without a hash. With one (the "Aller au contenu" link
 * leaves `#main` in the URL), it scrolls back to the anchor on every query
 * change: sorting the reviews would send keyboard users to the top of the page.
 */
export default defineNuxtPlugin((nuxtApp) => {
  // Nuxt sets its own `scrollBehavior` in `app:created`, after the plugins have
  // run: overriding it any earlier than `app:mounted` would have no effect.
  nuxtApp.hook('app:mounted', () => {
    const { options } = useRouter()
    const defaultBehavior = options.scrollBehavior

    options.scrollBehavior = (to, from, savedPosition) => {
      const onlyQueryChanged =
        to.path === from.path && to.hash === from.hash && to.fullPath !== from.fullPath
      if (to.hash && onlyQueryChanged) return savedPosition ?? false
      return defaultBehavior?.(to, from, savedPosition)
    }
  })
})
