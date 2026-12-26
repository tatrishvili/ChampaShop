# Accessibilité : compte rendu de test

Lighthouse donne 100 sur les 9 pages ([rapports](lighthouse/README.md)), mais il ne détecte qu'une partie des problèmes. Ce document décrit le test au clavier du parcours d'achat, ce qu'il a révélé, et les corrections (issue #46).

## Conditions du test clavier

| Élément | Valeur |
|---|---|
| Date | 27/12/2026 |
| Navigateur | Chrome sous Windows |
| Site testé | Build de production, déployé en préversion sur Vercel (contenu de `develop`) |
| Compte | `emilys`, avec son vrai panier DummyJSON |
| Méthode | Touches Tab, Maj+Tab, Entrée et flèches uniquement. Le navigateur était piloté par un outil d'IA (voir [ana.md](ai-usage/ana.md)), qui relevait à chaque étape l'élément ayant le focus, son contour et les textes annoncés |

## Parcours réalisé au clavier

| Étape | Vérifié | Résultat |
|---|---|---|
| Accueil | Premier Tab sur « Aller au contenu », puis Entrée : le Tab suivant est dans le contenu | OK |
| Catalogue | Ordre : recherche, catégorie, tri, prix, puis chaque produit et son bouton « Comparer » | OK, sauf focus peu visible (n° 1) |
| Fiche produit | Quantité, « Ajouter au panier », « Comparer » | OK, sauf annonce de l'ajout (n° 6) |
| Panier | Quantité, suppression, code promo, « Passer commande » | Focus invisible sur la quantité (n° 2), focus perdu après suppression (n° 5) |
| 2. Connexion | Mauvais mot de passe, puis compte de démo | Erreur annoncée, mais n° 3, 4 et 7 |
| 1. Panier fusionné | « 12 articles de votre compte ont été ajoutés à votre panier. » annoncé, focus sur le titre | OK |
| 3. Coordonnées | Nom vide et code postal « 12 » : le récapitulatif « 2 erreurs à corriger » reçoit le focus, ses liens mènent aux champs, l'erreur est liée au champ | OK |
| 3 ↔ 4 | « Retour aux coordonnées » et bouton Précédent du navigateur : les données saisies sont gardées | OK |
| 4. Livraison et paiement | Envoi sans choix, puis « Virement » avec la flèche bas | OK, sauf message d'erreur qui restait après le choix (n° 8) |
| 5. Confirmation | Numéro de commande affiché, panier vidé, focus sur « Commande confirmée » | OK |

Aucun piège au clavier. Aux étapes 1, 3, 4 et 5, le focus arrive sur le `<h1>` et le titre de l'onglet change (« Étape 3 sur 5 – Coordonnées · ChampaShop »).

## Problèmes trouvés et corrigés

| N° | Problème | Correction |
|---|---|---|
| 1 | Champs du catalogue, de la fiche produit, du code promo et de la connexion : au focus, seul un halo rose très pâle apparaissait, bien en dessous du contraste 3:1 demandé. | Contour de 2 px `#b5335f`, contraste 5,8:1 sur blanc (`main.css`). |
| 2 | Quantité dans le panier : aucun indicateur de focus (`outline: none`). | Contour à l'intérieur du champ, car le bloc coupe ce qui dépasse (`CartLine.vue`). Même chose pour les boutons − et +. |
| 3 | Étape 2 : en venant du panier, le focus n'allait pas sur le titre « Connexion », contrairement aux autres étapes. | Focus sur le `<h1>` à l'arrivée (`connexion.vue`). |
| 4 | Après un mauvais mot de passe, le focus était perdu : le Tab suivant sautait à « Créer un compte ». Le bouton était désactivé pendant l'envoi, et un bouton désactivé perd le focus. | `aria-disabled` au lieu de `disabled`, ici et sur « Confirmer la commande ». Le double envoi reste bloqué dans le code. |
| 5 | Après « Supprimer », le focus revenait au début de la page et rien n'était annoncé. | Focus sur le titre de la page et annonce « … retiré du panier. » (`useCartRemoval.ts`). |
| 6 | « Ajouté au panier » était créé en même temps que son texte, ce que certains lecteurs d'écran n'annoncent pas. Un deuxième ajout ne changeait rien au message. | Zone `role="status"` toujours présente, et message avec la quantité. |
| 7 | Formulaire de connexion : champs obligatoires non signalés en texte, et erreur non liée aux champs. | « (obligatoire) » dans les libellés, `aria-invalid` et `aria-describedby`. |
| 8 | Paiement : l'erreur « Choisissez un mode de paiement » restait affichée après le choix. | Elle disparaît dès qu'un mode est choisi. |
| 9 | Récapitulatif d'erreurs : bloc nommé mais sans rôle, donc un nom que les lecteurs d'écran peuvent ignorer. | `role="group"` (`ErrorSummary.vue`). |

Les corrections 2, 3, 4, 5 et 7 sont vérifiées par un test Playwright (« the focus is never lost ») lancé à chaque Pull Request.

## Test au lecteur d'écran

**À faire : ce test n'a pas encore été réalisé.** Les textes ci-dessous sont ceux que le site fournit ; il reste à noter ce que le lecteur d'écran dit vraiment.

Lecteur d'écran et version : _à compléter_ · Navigateur : _à compléter_ · Date : _à compléter_

| Action | Texte attendu | Entendu |
|---|---|---|
| Ajouter un produit | « Ajouté au panier (quantité : 1) » | _à compléter_ |
| Ouvrir le panier | « Panier 1 article » sur le lien | _à compléter_ |
| Supprimer une ligne | « … retiré du panier », puis « Mon panier » | _à compléter_ |
| Arriver à l'étape 2 | « Connexion », titre de niveau 1 | _à compléter_ |
| Mauvais mot de passe | « Identifiant ou mot de passe incorrect… » | _à compléter_ |
| Se connecter | « … articles de votre compte ont été ajoutés à votre panier » | _à compléter_ |
| Vider « Nom complet » et envoyer | « 1 erreur à corriger », puis le lien « Indiquez votre nom » | _à compléter_ |
| Choisir le paiement | « Mode de paiement (obligatoire) », « Virement », bouton radio | _à compléter_ |
| Confirmer | « Commande confirmée », titre de niveau 1 | _à compléter_ |

## Limites connues

- « Mot de passe oublié ? » et « Créer un compte » sont des liens de démonstration : ils reçoivent le focus mais ne mènent nulle part.
- Le test a été fait dans un seul navigateur, sur ordinateur.
