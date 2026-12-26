import { expect, test, type Page } from '@playwright/test'

/**
 * Checkout funnel (F9): guest → sign-in → cart merge → order.
 *
 * Products of the DummyJSON catalogue: A and B are added as a guest, the
 * account cart (mocked with page.route() so that the test is deterministic)
 * holds A × 3 and C × 1, so the merged cart must be A × 3, B × 1, C × 1.
 */
const PRODUCT_A = 'Essence Mascara Lash Princess' // id 1
const PRODUCT_B = 'Eyeshadow Palette with Mirror' // id 2
const PRODUCT_C = 'Powder Canister' // id 3

const accountCartLine = (id: number, title: string, quantity: number) => ({
  id,
  title,
  price: 10,
  quantity,
  total: 10 * quantity,
  discountPercentage: 0,
  discountedTotal: 10 * quantity,
  thumbnail: ''
})

/** Mock GET /carts/user/{id}: the merge runs in the browser, after sign-in. */
async function mockAccountCart(
  page: Page,
  products: ReturnType<typeof accountCartLine>[]
): Promise<void> {
  await page.route('https://dummyjson.com/carts/user/*', (route) =>
    route.fulfill({
      json: {
        carts: products.length
          ? [
              {
                id: 1,
                products,
                total: 0,
                discountedTotal: 0,
                userId: 1,
                totalProducts: products.length,
                totalQuantity: 0
              }
            ]
          : [],
        total: products.length ? 1 : 0,
        skip: 0,
        limit: 30
      }
    })
  )
}

/** Wait until Nuxt has hydrated the page (event handlers attached). */
async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
}

/** As a guest: catalogue → product page → quantity → "Ajouter au panier". */
async function addFromCatalogue(page: Page, name: string, quantity: number): Promise<void> {
  await page.goto('/products')
  await settle(page)
  await page.getByRole('link', { name }).first().click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await settle(page)
  await page.getByLabel('Quantité', { exact: true }).fill(String(quantity))
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Ajouté au panier' })).toBeVisible()
}

async function signIn(page: Page, password = 'emilyspass'): Promise<void> {
  await page.getByLabel('Identifiant').fill('emilys')
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}

test('guest → sign-in → cart merge → order, keyboard only in the form', async ({ page }) => {
  await mockAccountCart(page, [accountCartLine(1, PRODUCT_A, 3), accountCartLine(3, PRODUCT_C, 1)])

  // 1. Guest cart: A × 2 and B × 1, from the catalogue.
  await addFromCatalogue(page, PRODUCT_A, 2)
  await addFromCatalogue(page, PRODUCT_B, 1)

  // 2. The funnel requires an account.
  await page.goto('/commande')
  await expect(page).toHaveURL(/\/connexion\?redirect=(%2F|\/)commande$/)
  await expect(page).toHaveTitle('Étape 2 sur 5 – Connexion · ChampaShop')
  await settle(page)

  // 3. Sign in with the demo account: back to the funnel, step 1.
  await signIn(page)
  await expect(page).toHaveURL(/\/commande$/)
  const cartHeading = page.getByRole('heading', { level: 1, name: 'Panier' })
  await expect(cartHeading).toBeFocused()
  await expect(page).toHaveTitle('Étape 1 sur 5 – Panier · ChampaShop')

  // 4. Merged cart: A × 3 (larger quantity), B × 1 (guest only), C × 1 (account only).
  await expect(
    page.getByRole('status').filter({ hasText: '2 articles de votre compte ont été ajoutés à votre panier.' })
  ).toBeVisible()
  // By role + exact name: the − / + buttons ("Diminuer la quantité de …")
  // also contain the label text.
  const quantityOf = (name: string) =>
    page.getByRole('spinbutton', { name: `Quantité de ${name}`, exact: true })
  await expect(quantityOf(PRODUCT_A)).toHaveValue('3')
  await expect(quantityOf(PRODUCT_B)).toHaveValue('1')
  await expect(quantityOf(PRODUCT_C)).toHaveValue('1')
  await expect(
    page.getByRole('navigation', { name: 'Étapes de la commande' }).locator('[aria-current="step"]')
  ).toContainText('Panier')

  // 5. Shipping details with the keyboard only: Tab, typing, Enter.
  await page.getByRole('link', { name: 'Continuer vers les coordonnées' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Coordonnées' })).toBeFocused()
  await expect(page).toHaveTitle('Étape 3 sur 5 – Coordonnées · ChampaShop')

  const fields: [label: string, value: string][] = [
    ['Nom complet', 'Emily Johnson'],
    ['Adresse', '12 rue de la Cité'],
    ['Code postal', '10000'],
    ['Ville', 'Troyes'],
    ['Téléphone', '06 12 34 56 78']
  ]
  for (const [label, value] of fields) {
    await page.keyboard.press('Tab')
    await expect(page.getByLabel(label)).toBeFocused()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type(value)
  }
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { level: 1, name: 'Livraison et paiement' })).toBeFocused()
  await expect(page).toHaveTitle('Étape 4 sur 5 – Livraison et paiement · ChampaShop')

  // The data typed in step 3 survives the "Retour" link and comes back.
  await page.getByRole('link', { name: 'Retour aux coordonnées' }).click()
  await expect(page.getByLabel('Ville')).toHaveValue('Troyes')
  await page.getByRole('button', { name: 'Continuer vers la livraison' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Livraison et paiement' })).toBeFocused()

  // 6. Payment, confirmation, order number, empty cart.
  await page.getByLabel('Virement').check()
  await page.getByRole('button', { name: 'Confirmer la commande' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Commande confirmée' })).toBeFocused()
  await expect(page).toHaveTitle('Étape 5 sur 5 – Confirmation · ChampaShop')
  const orderNumber = page.locator('dt:has-text("Numéro de commande") + dd')
  await expect(orderNumber).toHaveText(/^\s*\d+\s*$/)

  await page.goto('/cart')
  await expect(page.getByText('Votre panier est vide.')).toBeVisible()
})

test('invalid credentials: the error is announced and the user stays on the page', async ({ page }) => {
  await page.goto('/connexion?redirect=/commande')
  await settle(page)

  await signIn(page, 'mauvais-mot-de-passe')

  await expect(
    page.getByRole('alert').filter({ hasText: 'Identifiant ou mot de passe incorrect' })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/connexion/)
})

test('the focus is never lost: removed line, step 2, failed sign-in', async ({ page }) => {
  await addFromCatalogue(page, PRODUCT_A, 1)
  await addFromCatalogue(page, PRODUCT_B, 1)
  const cartLink = page.getByRole('banner').getByRole('link', { name: /^Panier/ })
  // One readable sentence: NVDA used to read "Panier2articles".
  await expect(cartLink).toHaveAttribute('aria-label', 'Panier 2 articles')
  await cartLink.press('Enter')
  const cartHeading = page.getByRole('heading', { level: 1, name: 'Mon panier' })
  await expect(cartHeading).toBeVisible()

  // The quantity field shows its focus.
  const quantity = page.getByRole('spinbutton', { name: `Quantité de ${PRODUCT_B}`, exact: true })
  await quantity.focus()
  await expect(quantity).toHaveCSS('outline-style', 'solid')

  // Removing a line: announced, and the focus goes to the heading.
  await page.getByRole('button', { name: `Supprimer ${PRODUCT_A}` }).press('Enter')
  await expect(
    page.getByRole('status').filter({ hasText: `« ${PRODUCT_A} » retiré du panier.` })
  ).toBeAttached()
  await expect(cartHeading).toBeFocused()

  // Step 2, reached by a link: the focus goes to its heading, like every step.
  await page.getByRole('link', { name: 'Passer commande' }).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Connexion' })).toBeFocused()

  // A failed sign-in keeps the focus on the button and marks the fields.
  await signIn(page, 'mauvais-mot-de-passe')
  await expect(page.getByLabel('Identifiant')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Mot de passe')).toHaveAccessibleDescription(/incorrect/)
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeFocused()
})

test('invalid shipping details: focused error summary linked to the fields', async ({ page }) => {
  await mockAccountCart(page, [])
  await addFromCatalogue(page, PRODUCT_A, 1)

  await page.goto('/connexion?redirect=/commande')
  await settle(page)
  await signIn(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Panier' })).toBeFocused()

  await page.getByRole('link', { name: 'Continuer vers les coordonnées' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Coordonnées' })).toBeFocused()

  await page.getByLabel('Code postal').fill('123')
  await page.getByLabel('Ville').fill('')
  await page.getByRole('button', { name: 'Continuer vers la livraison' }).click()

  const summary = page.locator('.error-summary')
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('heading', { name: '2 erreurs à corriger' })).toBeVisible()

  const postalCode = page.getByLabel('Code postal')
  await expect(postalCode).toHaveAttribute('aria-invalid', 'true')
  await expect(postalCode).toHaveAccessibleDescription(/exactement 5 chiffres/)

  await summary.getByRole('link', { name: 'Indiquez votre ville.' }).click()
  await expect(page.getByLabel('Ville')).toBeFocused()
  await expect(page).toHaveURL(/\/commande\/coordonnees$/)
})
