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
- ~30 événements à choix, espacés d'au moins 6 jours de jeu et 40 s de temps réel. Par défaut, ceux qui n'exigent aucune décision se règlent seuls et s'affichent en message discret. Le réglage se trouve dans Sauvegardes → Paramètres : fenêtre seulement s'il faut décider, seulement pour les crises, ou toujours.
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

## Secrétariat de direction
Le secrétariat se trouve dans la page Réseau et se débloque à partir de 2 entreprises (`js/office.js`). Il existe en deux niveaux payants, avec un coût d'embauche puis un salaire mensuel.

- La **secrétaire** place les gérants libres de votre réseau et recrute un gérant par semaine pour chaque affaire qui n'en a pas.
- Le **cabinet RH** recrute jusqu'à 3 gérants par semaine, avec des profils plus qualifiés. Il augmente les gérants dont la loyauté baisse et remplace ceux qui sont trop faibles.

Chaque recrue coûte sa prime d'embauche plus 50 % d'honoraires. Le niveau des recrues dépend de votre réputation. Réglages :
- recrutement seulement si le gérant rapporte plus qu'il ne coûte ;
- plafond d'honoraires mensuel.

Le service garde toujours en caisse deux mois de masse salariale.

## Holding et filiales
La page Holding (`js/holding.js`) regroupe trois filiales de gestion. Chacune se crée une fois, puis ses employés sont payés chaque mois. Le nombre d'employés fixe ce qu'elle prend en charge :

- **Gestion immobilière** : 5 biens par employé. Elle rénove sous un seuil d'état choisi, au tarif professionnel (−20 %). Elle met en location les biens vides et baisse le loyer d'un bien resté vide trois semaines. Elle règle aussi les dégâts de locataires et les loyers impayés.
- **Services d'exploitation** : 4 entreprises par employé. Elle maintient l'effectif conseillé et, en option, agrandit chaque semaine l'affaire dont l'agrandissement est le plus vite rentabilisé. Elle gère aussi les incendies, les grèves et les cyberattaques.
- **Holding financière** : chaque juriste, jusqu'à 4, baisse le taux d'imposition de 1,5 point. Elle traite aussi les contrôles fiscaux.

Les filiales ne dépensent jamais en dessous d'un mois de charges en caisse. Leurs interventions s'affichent dans un historique, avec un seul bilan par semaine.

## Coups
La page Coups (`js/heists.js`), dans le menu Pouvoir, propose cinq cibles débloquées entre le niveau 5 et le niveau 20 : bijouterie, fourgon blindé, casino, musée, banque centrale.

**Préparation.** On choisit :
- une approche : discrète, éclair ou en force ;
- une équipe parmi les membres libres du réseau, sur quatre postes : cerveau, technicien, gros bras, chauffeur. Chaque membre prend 6 % du butin ;
- des préparatifs payants : plans, matériel, complice.

**Déroulé.** Le coup se joue en 3 phases (entrée, coffre, fuite), avec parfois un imprévu en plus. Chaque choix a une chance de réussite qui dépend du membre de l'équipe concerné. Chaque échec ajoute une alerte.

**Issue.** À 3 alertes, c'est l'arrestation : amende, chaleur +30 et un membre de l'équipe en détention pendant 40 jours.

**Autres règles.**
- Le butin augmente avec votre patrimoine.
- Chaque cible se méfie pendant 28 jours après votre passage.
- Un coup n'est possible que si la chaleur est inférieure à 75.
- Le musée cache une toile unique pour la collection.

## Collection
La page Collection (`js/collection.js`) se débloque au niveau 6. Quatre séries : voitures, art, montres et grands vins.

- **Marché** : trois pièces sont proposées chaque semaine, à des prix plus ou moins avantageux.
- **Valeur** : les cotes évoluent chaque mois, et les pièces comptent dans le patrimoine. À la revente, une pièce rapporte 90 % de sa cote.
- **Séries complètes** : chacune donne un bonus permanent. Garage de légende : énergie et réputation. Mécène : revenus et influence. Discrétion d'horloger : moins de chaleur. Cave de prestige : loyauté.
- **Expositions** : une par mois, à partir de 4 pièces. Elles rapportent de la billetterie, de la réputation et de l'influence.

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
