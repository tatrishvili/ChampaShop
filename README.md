# ChampaShop

Boutique de cosmétiques en ligne fictive : catalogue, fiche produit, avis, comparateur, panier avec promotions et tunnel de commande accessible.
Projet fil rouge en binôme, avec **Nuxt 4, Vue 3 et TypeScript strict**. Les données viennent de l'API publique [DummyJSON](https://dummyjson.com).

## Liens

| Ressource | Lien |
|---|---|
| Site déployé (branche `main`) | https://champa-shop.vercel.app |
| Rapports Lighthouse (accessibilité, mobile) | [docs/lighthouse/](docs/lighthouse/README.md) : 100 sur les 9 pages mesurées |
| Compte rendu d'accessibilité (clavier, lecteur d'écran) | [docs/accessibilite.md](docs/accessibilite.md) |
| Notes de version | [CHANGELOG.md](CHANGELOG.md) et [Releases](https://github.com/tatrishvili/ChampaShop/releases) |
| Usage de l'IA | [Ana](docs/ai-usage/ana.md), [Naomi](docs/ai-usage/naomi.md) |

**Compte de démonstration** (public, fourni par DummyJSON) : `emilys` / `emilyspass`. Les commandes sont simulées : rien n'est payé ni livré.

## Installation

Prérequis : **Node.js 24** (24.11 ou plus récent). Avec [nvm](https://github.com/nvm-sh/nvm), `nvm install` lit la version dans `.nvmrc`.

```bash
git clone https://github.com/tatrishvili/ChampaShop.git
cd ChampaShop
nvm install
npm ci
npm run dev
```

Le site tourne sur http://localhost:3000. Aucune variable d'environnement n'est nécessaire.

**`npm ci` et pas `npm install`** : `npm ci` installe exactement les versions de `package-lock.json`, donc tout le monde (et la CI) a le même environnement. Si un environnement se comporte différemment, vérifier `node -v`, puis relancer `npm ci`, qui réinstalle `node_modules` depuis zéro.

### Build de production

```bash
npm run build
node .output/server/index.mjs
```

### Versions principales

| Outil | Version |
|---|---|
| Nuxt / Vue | 4.5.2 / 3.5.43 |
| Pinia | 4.0.3 |
| Zod | 4.6.5 |
| Vitest | 5.0.1 |
| Playwright | 1.65.2 |

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | ESLint sur tout le projet (`any` interdit) |
| `npm run typecheck` | Vérification TypeScript stricte |
| `npm run test` | Tests Vitest, une seule exécution |
| `npm run test:watch` | Tests Vitest relancés à chaque modification |
| `npm run test:coverage` | Tests et couverture ; échoue sous 90 % sur `promotions.ts` |
| `npm run test:unit` / `npm run test:nuxt` | Un seul des deux projets Vitest |
| `npm run test:e2e` | Tests Playwright, à lancer après `npm run build` |

Avant le premier `npm run test:e2e`, installer le navigateur : `npx playwright install chromium`.

## Fonctionnalités

| | Fonctionnalité | Page |
|---|---|---|
| F1 | Catalogue : recherche, catégories, tri, prix min/max, pagination | `/products` |
| F2 | Fiche produit : galerie, stock, SEO, vraie erreur 404 | `/products/[id]` |
| F3 | Panier conservé dans un cookie | `/cart` |
| F4 | Moteur de promotions : remise beauté, code promo, plafond, livraison | `/cart`, `/commande` |
| F5 | Authentification, session conservée, page protégée | `/connexion`, `/account` |
| F6 | Comparateur, 3 produits maximum | `/comparer?ids=1,2,3` |
| F7 | Produits vus récemment | accueil et fiche produit |
| F8 | Avis clients : tri, filtres, histogramme SVG | `/products/[id]` |
| F9 | Tunnel de commande en 5 étapes, fusion du panier à la connexion | `/commande` |

## Architecture

```
app/
  pages/         routes ; commande.vue est le parent des étapes du tunnel
  components/    affichage (cart, checkout, compare, product, recently-viewed, review)
  composables/   chargement des données et état lié à l'URL
  stores/        état partagé Pinia (auth, cart, checkout, compare, recently-viewed)
  utils/         logique métier : fonctions pures, sans Vue ni Pinia
  types/         types de DummyJSON, de l'authentification et de la commande
  middleware/    protection des pages réservées aux utilisateurs connectés
  plugins/       restauration de la session, position de défilement
tests/
  unit/          fonctions pures et store (Vitest, environnement Node)
  nuxt/          pages et composants montés dans Nuxt (Vitest)
  e2e/           parcours de commande complet (Playwright)
  fixtures/      jeu d'avis pour les tests et la démonstration
docs/            choix détaillés, rapports Lighthouse, journaux d'usage de l'IA
```

Principe suivi partout : **les règles sont dans `utils/`, l'état dans `stores/`, l'affichage dans `components/` et `pages/`**. Un composant ne calcule jamais un prix ; il affiche le résultat de `computeCart`.

## Choix techniques

**Montants en centimes entiers.** `0.1 + 0.2` ne vaut pas `0.3` en JavaScript. Le moteur de promotions calcule en centimes, et la conversion en euros ne se fait qu'à l'affichage (`utils/money.ts`).

**Logique métier en fonctions pures.** `computeCart`, `mergeCarts`, `toggleCompare` ou `computeRatingDistribution` ne dépendent pas de Vue. On les teste sans navigateur ni serveur, et le panier et le tunnel utilisent le même calcul.

**L'URL comme source de vérité.** Les filtres du catalogue, la sélection du comparateur, le tri et les filtres des avis sont dans l'URL. Un lien partagé, un rechargement ou le bouton « Précédent » redonnent la même vue.

**Des cookies plutôt que `localStorage`.** Le serveur lit les cookies dès la première requête : panier, comparateur et session sont déjà corrects dans le HTML rendu, sans clignotement. Le cookie du panier ne garde que l'identifiant, la quantité et le code promo, pour rester loin de la limite de 4 Ko.

**Filtre de prix côté client.** DummyJSON n'a pas de filtre de prix. Quand un prix ou une recherche est actif, un seul appel récupère tous les produits concernés, puis on filtre et on pagine nous-mêmes. C'est adapté à un catalogue d'environ 200 produits, pas à des milliers. Détails : [docs/README.md](docs/README.md).

**Un seul rafraîchissement de jeton à la fois.** Si plusieurs requêtes reçoivent un 401 en même temps, elles attendent le même appel à `/auth/refresh`, puis sont rejouées une fois.

**E-mails des avis retirés au chargement (RGPD).** Nuxt copie les données de `useAsyncData` dans le HTML : masquer l'e-mail dans le template ne suffit pas. Il est supprimé avant d'entrer dans la page (`stripReviewerEmails`).

**Pourcentages de l'histogramme : méthode du plus fort reste.** Arrondir chaque note séparément peut donner 99 ou 101 %. On arrondit tout à l'entier inférieur, puis on distribue les points manquants aux plus grands restes. Le total fait toujours 100 %.

**Fusion du panier : la plus grande quantité, pas la somme.** Un même produit dans les deux paniers est sans doute le même souhait. On garde le maximum, plafonné au stock. DummyJSON ne donne ni stock ni catégorie dans ses paniers, donc on les recharge pour que les promotions restent justes.

**Validation avec Zod.** Un seul schéma donne les règles et les messages en français du formulaire de coordonnées, et il se teste sans monter de composant.

**Accessibilité du tunnel.** À chaque étape, le focus va sur le `<h1>` et le titre de l'onglet change. Une erreur de saisie ouvre un récapitulatif qui reçoit le focus, avec un lien vers chaque champ. Les étapes sont de vraies pages, donc le bouton « Précédent » fonctionne.

### Limites connues

- Les jetons de session sont dans des cookies lisibles par JavaScript, car le navigateur appelle DummyJSON directement. Une vraie boutique passerait par son propre serveur, avec des cookies `httpOnly`.
- Les coordonnées saisies dans le tunnel restent en mémoire : elles survivent au bouton « Retour », pas à un rechargement complet de la page.
- DummyJSON simule la création de commande : le numéro affiché n'est pas enregistré.

## Tests et intégration continue

À chaque Pull Request et à chaque merge dans `develop` ou `main`, GitHub Actions ([ci.yml](.github/workflows/ci.yml)) lance deux jobs :

- **build-and-test** : lint, typecheck, tests Vitest avec couverture, build ;
- **e2e** : Playwright sur le build de production. Il suit le parcours invité → connexion → fusion du panier → commande, avec les coordonnées remplies au clavier, et vérifie les messages d'erreur.

## Déploiement

Le site est hébergé sur [Vercel](https://vercel.com), relié au dépôt GitHub. Chaque merge dans `main` (release ou hotfix) met la production à jour. Vercel reconnaît Nuxt : aucune configuration ni variable d'environnement n'est nécessaire.

## Méthode de travail : GitFlow

| Branche | Créée depuis | Mergée dans |
|---|---|---|
| `main` | — | — (production) |
| `develop` | `main` | — (intégration) |
| `feature/<n°>-<desc>` | `develop` | `develop` |
| `release/vX.Y.Z` | `develop` | `main` et `develop` |
| `hotfix/<desc>` | `main` | `main` et `develop` |

1. Une issue assignée = une branche = une Pull Request vers `develop`, qui référence l'issue.
2. Commits au format [Conventional Commits](https://www.conventionalcommits.org/fr/).
3. CI verte et review approuvée de l'autre membre avant le merge.
4. « Create a merge commit », puis suppression de la branche.
5. Release : tag annoté sur `main` et GitHub Release avec les notes de version.

## Répartition des rôles

| Membre | Fonctionnalités | Transverse |
|---|---|---|
| **Ana** ([@tatrishvili](https://github.com/tatrishvili)) | Fiche produit (F2), panier (F3), promotions (F4), vus récemment (F7), tunnel de commande et fusion du panier (F9) | CI, tests Playwright, releases |
| **Naomi** ([@xX-Naomi-Xx](https://github.com/xX-Naomi-Xx)) | Catalogue (F1), authentification (F5), comparateur (F6), avis clients (F8) | Styles globaux, contrastes, rapports Lighthouse |

## Usage de l'IA

L'IA a été utilisée pendant le projet, comme le sujet l'autorise. Chaque membre note dans son journal ce qui a été demandé, gardé, modifié ou rejeté, et pourquoi : [Ana](docs/ai-usage/ana.md), [Naomi](docs/ai-usage/naomi.md).
