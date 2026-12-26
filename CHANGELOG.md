# Changelog

Toutes les évolutions notables de ChampaShop sont consignées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
versions selon [Semantic Versioning](https://semver.org/lang/fr/).

## [0.2.1] - 2026-12-26

### Corrigé
- Panier : la remise beauté et les messages du code promo s'affichaient en
  anglais, avec des montants au format « €9.99 ». Ils sont maintenant en
  français et formatés comme le reste du récapitulatif (« 9,99 € »). Tests de
  non-régression ajoutés (#31).

## [0.2.0] - 2026-12-14

### Ajouté
- **F6 — Comparateur de produits** (#12, #18) : bouton bascule « Comparer »
  (`aria-pressed`) sur les cartes et la fiche produit, 3 produits maximum avec
  annonce « Comparateur plein » (`aria-live`), barre « Comparer (n/3) »
  persistée dans le cookie `compare` et rendue côté serveur.
- Page `/comparer?ids=…` pilotée par l'URL (SSR) : proposition « Remplacer ma
  sélection par celle-ci », normalisation des identifiants invalides,
  dupliqués, inexistants ou au-delà de 3, chargement parallèle tolérant aux
  erreurs, bouton « Copier le lien » avec solution de repli.
- Tableau comparatif accessible (`<caption>`, en-têtes `scope`), meilleure
  valeur par ligne avec libellé texte, option « Afficher uniquement les
  différences », première colonne figée sur mobile.
- **F7 — Produits vus récemment** (#13, #17) : historique dans le cookie
  `recently_viewed` (10 maximum, sans doublon, 30 jours, `sameSite: lax`),
  affiché dès le HTML serveur sur l'accueil et la fiche produit, bouton
  « Effacer l'historique », cookie corrompu ignoré et réinitialisé.
- Fonctions pures testées dans `app/utils/` : `parseCompareIds`,
  `toggleCompare`, `pushRecentlyViewed`, `parseRecentlyViewedCookie` (#27).
- Styles globaux du site, v1 (#16).

### Modifié
- `/products/<id inexistant>` renvoie un statut HTTP 404 et affiche « Produit
  introuvable » (#27).
- Le poids affiche son unité dans le comparateur (#27).
- Types de retour explicites pour les composables `useCompareProducts` et
  `useRecentlyViewedProducts` (#27).

### Documentation
- Journaux d'usage de l'IA de la semaine 2 (`docs/ai-usage/`) (#22).

## [0.1.1] - 2026-12-09

### Corrigé
- Hotfix : la fiche produit affichait le texte de débogage « Badge: » devant la
  remise ; elle affiche désormais un badge visuel (#23, #24).
- Test de non-régression `tests/nuxt/product-page.spec.ts` et ajout de
  `happy-dom`, requis par le projet Vitest `nuxt` (#25).

## [0.1.0] - 2026-10-07

### Ajouté
- **F1** — Catalogue produits : liste, recherche, filtres, tri, fourchette de
  prix, états de chargement (#19, #6).
- **F2** — Store du panier (Pinia) persisté en cookie et page panier (#2, #4).
- **F3** — Fiche produit avec galerie, états de stock et SEO (#3, #5).
- **F4** — Moteur de promotions `computeCart` (remises, code promo, livraison),
  couvert par 8 scénarios d'acceptation (#20, #1).
- **F5** — Authentification DummyJSON : connexion, session persistée,
  protection des routes, rafraîchissement du token (#21, #7).
- Scaffold Nuxt 4, CI (lint, typecheck, tests, build) et template de PR.

[0.2.1]: https://github.com/tatrishvili/ChampaShop/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/tatrishvili/ChampaShop/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tatrishvili/ChampaShop/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tatrishvili/ChampaShop/releases/tag/v0.1.0
