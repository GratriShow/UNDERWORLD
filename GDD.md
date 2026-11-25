# UNDERWORLD – De zéro à empire
## Game Design Document (v1.0)

---

## 1. Vision

Jeu de gestion / stratégie / RPG solo, jouable dans le navigateur, sans backend.
Le joueur arrive à **Port-Sombre**, une ville fictive de 10 quartiers, avec **500 €**, un appartement loué et aucun réseau.
Il doit bâtir, légalement ou non, l'empire le plus puissant de la ville face à six organisations rivales qui jouent leur propre partie.

**Piliers**

| Pilier | Traduction concrète |
|---|---|
| Croissance mesurable | Chaque décision modifie cash, flux mensuels, patrimoine et classement, visibles en graphiques. |
| Ville vivante | Économie cyclique, inflation, quartiers qui prospèrent ou déclinent, rivaux autonomes, événements. |
| Risque / récompense | Les activités louches rapportent plus mais font monter la *chaleur* (police). |
| Profondeur longue durée | 60 niveaux, 8 compétences, 300 améliorations, 13 chapitres, missions générées, New Game + à prestige. |

---

## 2. Boucle de jeu

```
Petits boulots (énergie) ──► cash ──► 1re entreprise ──► profits quotidiens
     ▲                                                  │
     │                                                  ▼
 Niveaux / compétences ◄── XP ◄── investissements : entreprises, immobilier, bourse, améliorations
                                                  │
                                                  ▼
            Réputation · Influence · Contrôle des quartiers · Rang au classement
```

- **Court terme (secondes)** : petits boulots, décisions d'événements, achats.
- **Moyen terme (semaines/mois de jeu)** : rentabiliser une entreprise, remplir une mission secondaire, rembourser un prêt.
- **Long terme (années de jeu)** : contrôler les quartiers, éliminer les rivaux, devenir n°1, prendre sa retraite (New Game +).

---

## 3. Temps

- 1 jour = 1 tick. Vitesses : pause, ×1 (2,4 s/jour), ×2, ×4, ×8, et « jour suivant ».
- Calendrier : semaines de 7 jours, mois de 28 jours (4 semaines), années de 12 mois (336 jours). Début : 1 janvier 2026.
- **Quotidien** : production des entreprises, loyers, salaires, énergie, chaleur, loyauté, bourse, événements.
- **Hebdomadaire** : nouvelles annonces immobilières, offres de missions, actions des rivaux, sauvegarde automatique.
- **Mensuel** : impôts, mensualités de prêts, dividendes, inflation, rapport mensuel, croissance des quartiers.

---

## 4. Économie

| Variable | Rôle |
|---|---|
| Cycle économique | Expansion → Boom → Récession → Reprise (60–180 jours chacun). Modifie la demande (0,82 à 1,18), la bourse et l'immobilier. |
| Inflation | Taux annuel en marche aléatoire (0 – 9 %). Fait grimper un *indice des prix* appliqué aux coûts, salaires, loyers et valeurs. Les revenus suivent avec retard (exposant 0,95) : l'inflation érode les marges. |
| Taux directeur | Inflation + 1,5 pt (+1 pt en boom). Détermine le coût des prêts. |
| Indice immobilier | Suit le cycle, applique sa valeur à tous les biens. |
| Bourse | 8 sociétés fictives, bêta et volatilité propres, dividendes mensuels. |
| Impôts | 22 % du bénéfice mensuel des entreprises, réduit par l'influence et le comptable (min. 8 %). |

**Flux enregistrés** (grand livre jour/mois) : revenus des entreprises, loyers, petits boulots, dividendes, missions, autres / charges d'exploitation, salaires du réseau, logement, entretien, prêts, impôts, amendes, autres.

---

## 5. Quartiers (10)

| Quartier | Foncier | Criminalité | Spécialités | Déblocage |
|---|---|---|---|---|
| Les Docks | 0,5 | Très haute | Logistique, louche | Niv. 1 |
| Quartier Nord | 0,6 | Moyenne | Alimentation, commerce | Niv. 1 |
| Marché Central | 0,8 | Moyenne | Alimentation, commerce | Niv. 2 |
| Vieux Port | 1,0 | Moyenne | Tourisme, nuit | Niv. 4 |
| Campus Saint-Clair | 0,9 | Faible | Tech, alimentation | Niv. 5 |
| Zone Industrielle Est | 0,55 | Haute | Logistique, services | Niv. 6 |
| Néon District | 1,3 | Haute | Vie nocturne, louche | Niv. 8, rép. 15 |
| Centre-Ville | 1,8 | Faible | Finance, commerce | Niv. 10, rép. 25 |
| Belle-Rive | 2,2 | Très faible | Services, tourisme | Niv. 13, rép. 40 |
| Les Hauteurs | 3,0 | Minimale | Finance, tourisme | Niv. 17, rép. 60 |

Chaque quartier possède une **prospérité** dynamique (0,5 – 1,6) influencée par l'économie, les événements et vos investissements, et une **répartition du contrôle** entre vous, les rivaux et les indépendants. Contrôler plus de 50 % donne +10 % de revenus dans le quartier et compte pour les missions.

---

## 6. Entreprises (19 types)

Catégories : alimentation, commerce, services, vie nocturne, logistique, tech, tourisme, finance, louche.

**Revenu journalier** = base × niveau × demande du quartier × prospérité × demande économique × indice des prix^0,95 × politique de prix × effectif × qualité × marketing × concurrence × gérant × contrôle × améliorations × compétences × modificateurs d'événements × bruit.

**Charges journalières** = fixe × niveau × foncier × indice des prix × (−35 % si le local est à vous) + effectif × salaire + marketing.

Gestion par entreprise : niveau 1–10, effectif (0 à 2× recommandé), politique de prix (discount / normal / premium), budget marketing (4 paliers), gérant PNJ, renommage, vente. La qualité (0–100) converge vers une cible dépendant de tout ça. Les entreprises louches génèrent de la chaleur ; la société écran la réduit.

---

## 7. Immobilier (10 types)

Annonces renouvelées chaque semaine, prix = valeur × 0,82–1,15 (des affaires à saisir) − négociation.
Actions : acheter, mettre en location (loyer demandé 70–150 % du marché → probabilité de trouver un locataire), rénover (état +35), améliorer (5 niveaux, +10 % valeur et loyer), habiter (résidence : énergie max, réputation), vendre.
Les locaux commerciaux et entrepôts peuvent **héberger** une entreprise du même quartier (charges −35 %).
Valeur = base × foncier × prospérité × indice immobilier × indice des prix × état × niveau d'amélioration. Les locataires peuvent partir, l'état se dégrade.

---

## 8. Personnage

- Niveaux 1–60, XP via petits boulots, ouvertures, achats, missions, profits.
- 1 point de compétence par niveau (+1 bonus tous les 5 niveaux).
- 8 compétences (0–10) : Négociation, Gestion, Charisme, Finance, Immobilier, Débrouille, Leadership, Influence.
- Énergie (petits boulots, rencontres) régénérée chaque jour ; la résidence l'augmente.
- Réputation (0–100), Influence (0–100), Chaleur (0–100).

---

## 9. PNJ et réseau

30 PNJ générés : nom, rôle (11 rôles), 1–2 traits (8 traits), compétence 1–10, salaire souhaité, relation (−100..100), loyauté (0–100).
Actions : rencontrer (énergie), discuter, offrir un cadeau, recruter (selon relation et réputation), augmenter, assigner comme gérant, licencier.
La loyauté converge selon salaire/souhait, relation, charisme et traits. Sous 25 : risque de détournement, fuite d'information à la police, départ chez un rival.
Chaque rôle donne un bonus systémique (comptable : charges, avocat : amendes/chaleur, banquier : taux, politicien : influence, flic : chaleur, informateur : sabotage, hacker : tech, chef : alimentation, recruteur : salaires, garde du corps : défense, gérant : entreprise).

---

## 10. Rivaux

6 organisations avec personnalité (agressivité, expansion, corruption), cash, présence par quartier, réputation, relation avec vous.
Chaque jour elles gagnent de l'argent selon l'économie ; chaque semaine elles s'étendent, s'attaquent entre elles ou vous attaquent (sabotage, guerre des prix, débauchage, campagne de presse).
Vous pouvez : espionner, saboter (chaleur, risque d'échec), proposer une trêve, racheter une de leurs affaires. Un rival sans affaires ni cash est éliminé. NG+ les rend plus forts.

---

## 11. Missions

- **13 chapitres principaux** de « Survivre » à « Empereur de Port-Sombre », chacun avec objectif mesuré et récompense.
- **Missions secondaires générées** (11 modèles) proposées chaque semaine par des PNJ, avec paramètres adaptés à votre puissance, échéance et récompenses (cash, XP, réputation, relation). Échec à l'échéance : perte de réputation et de relation.

---

## 12. Événements

~30 événements pondérés par l'état du jeu (chaleur, quartiers, rivaux, économie, PNJ). Beaucoup proposent des choix (payer, corrompre, ignorer…) avec des effets réels : amendes, fermeture temporaire, prospérité, réputation, cash, loyauté, chaleur, demande.

---

## 13. Progression

- **300 améliorations** : 15 lignes × 20 rangs, coût exponentiel, niveau requis.
- **Compétences**, **résidences**, **niveaux d'entreprise**, **déblocages de quartiers et de types**.
- **45 succès** avec récompenses.
- **New Game +** : à partir de 1 M€ de patrimoine, la retraite convertit le patrimoine en points de prestige (√(patrimoine/10 000)), dépensables dans 8 héritages permanents. Chaque NG+ renforce les rivaux.
- **Panthéon** : classement local des empires passés (localStorage, hors sauvegardes).

---

## 14. Statistiques

Historique quotidien (400 jours) et mensuel (illimité) : cash, patrimoine, revenus, dépenses, réputation, chaleur, influence, bourse, inflation.
Graphiques interactifs (survol) : patrimoine, flux, indicateurs, économie, répartition des revenus par entreprise, catégorie et quartier.

---

## 15. Sauvegarde

- Sauvegarde automatique chaque semaine de jeu et à la fermeture de l'onglet.
- 3 emplacements manuels + 1 automatique, export/import JSON.
- Versionnée (`version`) avec migration de base.

---

## 16. Architecture technique

```
index.html
css/style.css
js/util.js          utilitaires, formatage, calendrier, aléatoire
js/data.js          contenu statique : quartiers, types, rôles, missions, événements, succès, améliorations
js/state.js         création de partie, sauvegarde/chargement, NG+, panthéon
js/mods.js          calcul centralisé des bonus (améliorations, compétences, PNJ, héritage)
js/economy.js       cycle, inflation, bourse, prêts, grand livre
js/business.js      calcul et gestion des entreprises
js/realestate.js    annonces, biens, locations
js/npc.js           génération, loyauté, rôles
js/rivals.js        IA des rivaux, contrôle des quartiers
js/missions.js      chapitres et missions générées
js/events.js        événements aléatoires
js/progression.js   XP, niveaux, compétences, améliorations, succès, petits boulots
js/sim.js           orchestrateur jour/semaine/mois, historique
js/charts.js        graphiques canvas interactifs
js/ui.js            rendu, navigation, modales, notifications, dispatcher d'actions
js/views.js         écrans
js/main.js          démarrage, boucle de temps
```

Toutes les interactions passent par un **dispatcher unique** (`data-act`), ce qui garantit qu'aucun bouton n'est décoratif : chaque action est une fonction de `UW.A`.

---

## 17. Feuille de route

- **v1 (cette version)** : tous les systèmes ci-dessus jouables.
- v1.1 : carte animée des quartiers, guerres de territoire en temps réel.
- v1.2 : franchises multi-quartiers, filiales, introduction en bourse de votre empire.
- v1.3 : campagnes politiques (élection municipale), contrats publics.
