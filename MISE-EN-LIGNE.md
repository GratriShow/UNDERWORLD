# Mettre UNDERWORLD en ligne

Le jeu est un site statique : pas de serveur à programmer ni de base de données. N'importe quel hébergeur de fichiers statiques convient. Des offres gratuites existent chez Netlify, Cloudflare Pages, GitHub Pages ou Vercel.

## 1. Préparer la copie à publier

```bash
sh scripts/preparer-mise-en-ligne.sh https://votre-domaine.fr
```

Le script crée un dossier `dist/` et y remplace `__SITE_URL__` par votre adresse : balise canonique, Open Graph, sitemap, robots.txt et données structurées. Il génère aussi `ads.txt` si un identifiant AdSense est renseigné. Il signale enfin les pages qui contiennent encore des champs `[à compléter]`. Les fichiers sources ne sont pas modifiés.

**Avant de publier, complétez :**
- `mentions-legales.html` : éditeur, contact et hébergeur. C'est obligatoire en France (loi LCEN).
- `confidentialite.html` : date, adresse de contact et régie publicitaire.

Ensuite, téléversez le **contenu** de `dist/` à la racine du site.

## 2. Référencement (SEO) : ce qui est en place

| Élément | Où |
|---|---|
| Titre et description optimisés, mots-clés | `index.html` |
| URL canonique, `hreflang` fr | toutes les pages |
| Open Graph et carte X/Twitter, avec l'image 1200×630 `assets/og-image.jpg` | toutes les pages |
| Données structurées `VideoGame` (gratuit, plateformes, genres) | `index.html` |
| Données structurées `FAQPage` | `guide.html` |
| Contenu lisible sans JavaScript (`<noscript>`) | `index.html` |
| Page de contenu indexable : guide complet du jeu | `guide.html` |
| `robots.txt` et `sitemap.xml` | racine |
| Favicon, icône Apple, manifeste PWA (jeu installable) | racine et `assets/icons/` |

**Après la mise en ligne :**
1. Ajoutez le site à [Google Search Console](https://search.google.com/search-console), puis soumettez `https://votre-domaine.fr/sitemap.xml`.
2. Faites de même dans Bing Webmaster Tools.
3. Testez le partage avec l'[outil de débogage de Facebook](https://developers.facebook.com/tools/debug/) et les données structurées avec le [test des résultats enrichis](https://search.google.com/test/rich-results).
4. Inscrivez le jeu sur des portails de jeux web (itch.io, CrazyGames, Poki…). Ils apportent du trafic et des liens entrants.

## 3. Publicité

Tout se règle dans **`js/ads-config.js`**. Par défaut, `provider: 'none'` : aucun script publicitaire n'est chargé et aucun emplacement ni bouton n'apparaît.

### Emplacements prévus
Ils ont été choisis pour ne jamais recharger une annonce pendant la partie, ni couvrir le jeu.

| Emplacement | Type | Réglage |
|---|---|---|
| Écran titre, sous la carte | bannière adaptative | `slots.title` |
| Barre latérale, au-dessus de la fiche du joueur | bannière | `slots.sidebar` |
| Fenêtre de résultats après un petit boulot | bannière | `slots.results` |
| Pause après un petit boulot, au plus toutes les N minutes | interstitiel H5 | `interstitial`, `interstitialMinutes` |
| Bouton « +40 énergie contre une pub », 2 fois par jour de jeu | vidéo récompensée H5 | `rewarded`, `rewardEnergy`, `rewardPerDay` |

### Activer AdSense
1. Mettez le site en ligne avec du contenu (le guide aide à la validation), puis créez un compte sur [AdSense](https://adsense.google.com).
2. Renseignez `provider: 'adsense'` et `client: 'ca-pub-…'`.
3. Créez trois blocs d'annonces « display » et copiez leurs identifiants dans `slots`.
4. Pour les pauses et les récompenses, demandez l'accès aux **annonces pour jeux H5** (*H5 Games Ads*), puis passez `interstitial` et `rewarded` à `true`. Vous pouvez utiliser `test: true` pendant les essais.
5. Relancez `scripts/preparer-mise-en-ligne.sh` : `ads.txt` sera créé.

### Consentement (RGPD)
- `cmp: 'own'` : le jeu affiche son propre bandeau Accepter / Refuser, avec deux boutons de même poids comme le demande la CNIL. Le choix est gardé 13 mois. En cas de refus, seules des annonces non personnalisées sont diffusées. Le lien « Gérer les cookies » de l'écran titre permet de changer d'avis.
- **Pour AdSense dans l'Union européenne, Google exige une plateforme de consentement certifiée (CMP).** Le plus simple est d'activer « Confidentialité et messages » dans AdSense, puis de passer `cmp: 'google'` : le bandeau intégré se désactive alors.

### Autres régies
Pour une autre régie (par exemple les SDK de portails comme CrazyGames ou Poki), ajoutez un `provider` dans `js/ads.js`. Les points d'accroche sont déjà isolés : `A.load`, `A.slot`, `A.maybeBreak` et `A.reward`.
