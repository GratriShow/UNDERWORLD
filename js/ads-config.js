/* UNDERWORLD — configuration publicitaire. C'est le SEUL fichier à modifier pour activer les pubs.
   Tant que provider vaut 'none', aucun script tiers n'est chargé et aucun emplacement n'apparaît.
   Mode d'emploi détaillé : MISE-EN-LIGNE.md */
window.UW_ADS = {
  // 'none' : pas de publicité · 'adsense' : Google AdSense (bannières + API « Ad Placement » pour jeux H5)
  provider: 'none',

  // Identifiant éditeur AdSense, ex. 'ca-pub-1234567890123456'
  client: '',

  // Identifiants des blocs d'annonces créés dans AdSense (laisser vide pour ne pas afficher l'emplacement)
  slots: {
    title: '',   // écran titre, sous la carte « Nouvelle partie »
    sidebar: '', // barre latérale, au-dessus de la fiche du joueur
    results: '', // fenêtre de résultats après un petit boulot
  },

  // Pubs « jeux H5 » d'AdSense (nécessite l'approbation H5 Games Ads)
  interstitial: false,      // pause publicitaire après un petit boulot…
  interstitialMinutes: 10,  // …au plus une toutes les N minutes de jeu réel
  rewarded: false,          // bouton « regarder une pub contre de l'énergie »
  rewardEnergy: 40,         // énergie offerte
  rewardPerDay: 2,          // nombre de récompenses par jour de jeu

  // 'own' : bandeau de consentement intégré · 'google' : CMP certifié de Google (« Confidentialité et messages »),
  // obligatoire pour diffuser AdSense dans l'Espace économique européen
  cmp: 'own',

  // true : annonces de test (data-adtest) pendant la mise au point
  test: false,
};
