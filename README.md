# UNDERWORLD – De zéro à empire

Jeu de gestion, stratégie et RPG en HTML/CSS/JavaScript pur, sans backend ni dépendance.

## Lancer le jeu

Ouvrez simplement `index.html` dans un navigateur, ou servez le dossier :

```bash
python3 -m http.server 8765
```

puis allez sur http://localhost:8765.

## Raccourcis

| Touche | Action |
|---|---|
| Espace | Pause / reprise |
| 1 – 4 | Vitesse ×1, ×2, ×4, ×8 |
| N | Jour suivant |
| Échap | Fermer la fenêtre |

## Contenu

- 10 quartiers dynamiques (prospérité, contrôle, demande par catégorie)
- 19 types d'entreprises, 10 niveaux, effectif, prix, marketing, gérants, locaux
- 10 types de biens : achat, location, rénovation, amélioration, résidence, hébergement
- Économie : cycles, inflation, taux, bourse (8 sociétés), prêts, impôts, découvert et saisies
- 60 niveaux, 8 compétences, 360 améliorations, 47 succès
- 30 PNJ générés (11 rôles, 9 traits), relation, loyauté, trahisons
- 6 organisations rivales autonomes (+ nouvelles qui émergent), sabotage, trêve, rachat, absorption
- 13 chapitres, 11 modèles de missions secondaires générées
- ~30 événements à choix
- Statistiques et graphiques interactifs, classement en direct, Panthéon
- Sauvegarde auto + 3 emplacements + export/import JSON, New Game + avec 8 héritages

Voir `GDD.md` pour le Game Design Document complet et l'architecture.

## Petits boulots

8 métiers jouables, chacun avec un vrai mini-jeu : livreur (itinéraires, imprévus, dépose de précision), chauffeur (lecture du client, ambiance, réflexes), manutentionnaire (rangement chronométré), serveur (mémoire des commandes, impatience), ouvrier (pose de briques), nettoyeur (bon outil, bonne salissure), vendeur (produit et argument), coursier (navigation sous chrono).

- Rémunération détaillée : salaire, bonus de performance, bonus rapidité, pourboires ou commissions, pénalités d'échec et dégâts.
- Chaque mission coûte de l'énergie et fait avancer l'horloge du jeu (les entreprises tournent pendant ce temps).
- Progression par métier (niveaux 1–10, paliers de difficulté, réduction d'énergie, pourboires d'habitués) et réputation par métier (clients VIP, contrats spéciaux).
- Offres renouvelées chaque jour, offres spéciales (urgent, VIP, soirée, exceptionnel, contrat) et primes temporaires.
- Les « combines » rapides d'origine restent disponibles dans l'onglet Combines.

## Rejouabilité et profondeur

Voir `PLAN-REJOUABILITE.md` pour l'analyse et le plan priorisé.

- **Contrats procéduraux** : chaque offre combine un type de mission (mécanique propre), une contrainte (pluie, nuit, heure de pointe, client exigeant, inspection, stagiaire) et un objectif secondaire récompensé.
- **17 mini-jeux** : tournée planifiée avec carte et carburant, conduite VIP au régulateur, chargement de camion (formes, rotation, consignes), rush au bar (recettes, combos), service en salle avec options de commande, dosage du béton, tri à la chaîne, négociation B2B, courses de nuit et relais pour le coursier, plus les mini-jeux d'origine.
- **Ville vivante** : saisons et calendrier d'événements, tendances de consommation, commerces indépendants qui ouvrent et ferment, grands projets urbains, rivaux qui changent de stratégie, PNJ avec ambitions, liens (amis, rivaux, famille) et arcs narratifs.
- **Ambitions** : 5 voies (Travailleur, Bâtisseur, Innovateur, Influent, Ombre) avec forces et faiblesses, objectifs court / moyen / long terme, défis hebdomadaires, titres exclusifs.
- **Opportunités rares** : liquidations, bâtiments historiques aux enchères, investisseurs, fusions, stars, krachs, galas, appels d'offres sous pli, start-ups ; enchères immobilières chaque lundi.
- **6 scénarios de départ** et **10 succès cachés**.

## Tutoriel
Un guide en 7 étapes accompagne les nouvelles parties : premier petit boulot, horloge, premier commerce, réseau, mission, ambitions. L'élément à utiliser est mis en évidence, la progression est sauvegardée, et la fin rapporte 300 € et 200 XP. On peut le fermer à tout moment et le relancer depuis Sauvegardes → Partie.

## Pression de fin de partie
Plus l'empire grossit, plus la ville se défend (`js/pressure.js`, détail sur la page Rivaux) :
- Notoriété de 0 à 100, calculée sur le patrimoine et le classement.
- Attaques rivales plus fréquentes. Un sabotage peut toucher jusqu'à 3 affaires, et une guerre des prix tout un quartier.
- Crises majeures dès 35 de notoriété, avec des montants proportionnels à la fortune : coalition, parquet financier, grève générale, raid financier.
- Impôt progressif par tranches mensuelles (22 / 28 / 34 %). L'influence et les comptables le réduisent au plus de moitié.
- Au-delà de 8 affaires, celles sans gérant perdent en qualité.
- Les affaires de même catégorie dans un même quartier se partagent la clientèle.

## Son
Effets et musiques libres de droits (CC0) téléchargés chez Kenney et sur OpenGameArt : voir `assets/audio/CREDITS.md`. Trois morceaux s'enchaînent en boucle, et la musique baisse pendant les mini-jeux. Les effets couvrent les clics, les notifications, les réussites et ratés en mini-jeu, les montées de niveau, les succès et les événements, avec des jingles au saxophone. Un bouton dans la barre du haut coupe le son. Les volumes et le changement de morceau se règlent dans Sauvegardes → Audio. Le moteur (`js/sound.js`) passe par des éléments `<audio>`, et fonctionne donc aussi en ouvrant `index.html` directement.

## Mise en ligne, SEO et publicité
Voir **[MISE-EN-LIGNE.md](MISE-EN-LIGNE.md)**. En résumé :
- `sh scripts/preparer-mise-en-ligne.sh https://votre-domaine.fr` crée une copie prête à publier dans `dist/`.
- SEO : balises et image de partage, données structurées, `guide.html`, sitemap, robots.txt et manifeste PWA.
- Publicité : configurée dans `js/ads-config.js`, désactivée par défaut. Prévu : AdSense avec bannières, pauses et énergie contre une vidéo, plus un bandeau de consentement RGPD.

## Direction artistique

- Palette « Nuit d'or » : noir profond, or (prestige), bleu électrique (données), violet (accent rare).
- Typographies : Outfit (titres), Inter (texte), JetBrains Mono (chiffres).
- Icônes vectorielles maison (`js/icons.js`), aucune emoji dans l'interface.
- Illustrations générées à la volée (`js/art.js`) : panoramas nocturnes par quartier, page et événement, portraits de PNJ, emblèmes des rivaux.
- Vraies photographies (Unsplash) pour l'accueil, l'écran titre, les quartiers, les métiers et plusieurs pages : voir `assets/img/CREDITS.md`. Pour en changer, renseignez `UW.Art.PHOTOS` (ex. `UW.Art.PHOTOS['d-docks'] = 'assets/docks.webp'`) avant le chargement de `views.js`. Clés : `hero-main`, `title-bg`, `d-<quartier>`, `p-<page>`, `e-<événement>`, `cat-<catégorie>`.

## Logo

`assets/logo.svg` (logo complet), `assets/logo-mark.svg` (écusson, utilisé comme icône d'onglet) et `assets/logo-word.svg` (logotype en tracés vectoriels).
