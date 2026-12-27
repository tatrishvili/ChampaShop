# Rapports Lighthouse — accessibilité

Exigence du sujet (semaine 3) : un score d'accessibilité **≥ 95** sur l'accueil, le catalogue, la fiche produit, le comparateur et chaque étape du tunnel de commande.

## Conditions de mesure

| Élément | Valeur |
|---|---|
| Date | 26/12/2026 |
| Outil | Lighthouse 12.8.2, Chrome 155 (sans interface), rapports en français |
| Appareil | **Mobile** (émulation et ralentissement simulé par défaut de Lighthouse) |
| Catégorie | Accessibilité |
| Site testé | **Build de production** : `npm run build`, puis `node .output/server/index.mjs` (port 3456), branche `feature/42-lighthouse-reports`, après les corrections ci-dessous |
| Compte | `emilys` / `emilyspass` pour les étapes 1, 3, 4 et 5 |
| Stockage | Non effacé entre les mesures (« Clear storage » décoché), sinon la session et le panier disparaissent |

## Résultats

| Page | URL | Mode | Score | Rapport |
|---|---|---|---|---|
| Accueil | `/` | Navigation | **100** | [accueil.html](accueil.html) |
| Catalogue | `/products` | Navigation | **100** | [catalogue.html](catalogue.html) |
| Fiche produit | `/products/1` | Navigation | **100** | [fiche-produit.html](fiche-produit.html) |
| Comparateur | `/comparer?ids=1,2,3` | Navigation | **100** | [comparateur.html](comparateur.html) |
| Étape 1 – Panier | `/commande` (connectée, panier non vide) | Navigation | **100** | [commande-1-panier.html](commande-1-panier.html) |
| Étape 2 – Connexion | `/connexion?redirect=/commande` (déconnectée) | Navigation | **100** | [commande-2-connexion.html](commande-2-connexion.html) |
| Étape 3 – Coordonnées | `/commande/coordonnees` | Navigation | **100** | [commande-3-coordonnees.html](commande-3-coordonnees.html) |
| Étape 4 – Livraison et paiement | `/commande/livraison` | Snapshot | **100** | [commande-4-livraison.html](commande-4-livraison.html) |
| Étape 5 – Confirmation | `/commande/confirmation` | Snapshot | **100** | [commande-5-confirmation.html](commande-5-confirmation.html) |

Les 9 pages ont **100**, au-dessus du seuil de 95.

### Pourquoi le mode Snapshot pour les étapes 4 et 5

Les données du tunnel (coordonnées validées, commande passée) sont gardées en mémoire, pas dans un cookie. Or le mode Navigation recharge la page : l'étape 4 renverrait alors vers les coordonnées, et l'étape 5 vers le panier, à cause des gardes de ces pages. Ces deux étapes ont donc été atteintes normalement (formulaire des coordonnées envoyé, puis paiement « Virement » confirmé), puis mesurées en mode **Snapshot**, qui analyse la page affichée sans la recharger.

## Problèmes trouvés et corrigés

Première mesure : 90 pour le catalogue, 96 ou 97 pour les autres pages. Tous les audits en échec ont été corrigés, puis les 9 rapports refaits.

### Contrastes des couleurs (`color-contrast`, toutes les pages)

Le texte de petite taille doit avoir un contraste d'au moins **4,5:1** avec son fond (WCAG AA). Les roses de la charte étaient trop clairs :

| Couleur avant | Où | Contraste avant | Couleur après | Contraste après |
|---|---|---|---|---|
| Texte blanc sur rose `#e85d8a` | Boutons, badges `-X %`, pastille du panier, page active de la pagination | 3,29:1 | Texte blanc sur `#b5335f` | 5,83:1 |
| Rose `#d6457a` sur blanc | Liens, bouton « Remplir », compteur du panier, bannière promo | 4,21:1 | `#96264c` (survol, texte fort) ou `#b5335f` | 7,84:1 ou 5,83:1 |
| Rose `#d6457a` sur rose pâle `#fde8ee` | Menu actif, nom du compte, bouton secondaire, badge de remise | 3,59:1 | `#96264c` | 6,70:1 |
| Vert `#2e9e6b` sur vert pâle `#e3f5ec` | « En stock » | 2,98:1 | `#1f7a50` | 4,68:1 |
| Texte blanc sur vert `#2e9e6b` | « Meilleur » du comparateur | 3,37:1 | Texte blanc sur `#1f7a50` | 5,31:1 |

La correction se fait dans les variables de `app/assets/css/main.css`, sans toucher aux composants : `--color-primary` passe à `--rose-700` (`#b5335f`), `--color-primary-strong` à un nouveau `--rose-800` (`#96264c`) et `--color-success` à `#1f7a50`. Les roses clairs (`--rose-500`, `--rose-600`) restent disponibles pour la décoration, pas pour du texte.

Deux dégradés avec du texte blanc, que Lighthouse ne sait pas mesurer, ont aussi été foncés (`--rose-700` vers `--rose-800`) : la bannière promo de l'accueil et le panneau de la page de connexion. Au point le plus clair, le contraste est de 4,73:1.

### Autres audits

| Audit | Page | Problème | Correction |
|---|---|---|---|
| `document-title` | Catalogue | La page n'avait pas de `<title>` : l'onglet et le lecteur d'écran n'annonçaient que l'adresse. | `useSeoMeta` avec « Catalogue — ChampaShop » (`app/pages/products/index.vue`). |
| `heading-order` | Catalogue | Les titres passaient du `<h1>` aux `<h3>` des cartes produit, sans `<h2>`. | Un `<h2 class="sr-only">Produits</h2>` invisible avant la grille. |
| `label-content-name-mismatch` | Pages connectées | Le lien du panier affichait « Panier », mais s'appelait « Voir le panier » pour les lecteurs d'écran : la commande vocale « cliquer sur Panier » ne marchait pas. | `aria-label` retiré : le nom vient du texte visible, avec « articles » ajouté pour les lecteurs d'écran (« Panier 3 articles »). Sur mobile, le mot « Panier » est masqué visuellement mais reste lu (`app/app.vue`). |
| `image-redundant-alt` | Pages connectées | L'avatar avait `alt="Emily"` juste à côté du prénom affiché : le lecteur d'écran lisait « Emily » deux fois. | `alt=""` : l'image est décorative (`app/app.vue`). |

## Refaire une mesure à la main

1. `npm run build`, puis `node .output/server/index.mjs`.
2. Chrome → F12 → onglet **Lighthouse** → Mode **Navigation**, Appareil **Mobile**, Catégorie **Accessibilité**.
3. Pour les étapes du tunnel : roue ⚙ → décocher **Clear storage** ; ajouter un produit au panier et se connecter avant de mesurer.
4. Étapes 4 et 5 : y aller par le formulaire, puis choisir le mode **Snapshot**.
5. Menu **⋮** du rapport → **Save as HTML**, enregistré sous le nom de la colonne « Rapport ».

Un score de 100 ne prouve pas qu'une page est accessible : Lighthouse ne détecte qu'une partie des problèmes. Le test au clavier et au lecteur d'écran fait l'objet de `docs/accessibilite.md` (rédigé par Ana).
