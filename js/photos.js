/* UNDERWORLD — vraies photographies (Unsplash, voir assets/img/CREDITS.md).
   Chaque clé remplace l'illustration générée correspondante ; les autres restent procédurales. */
(function (UW) {
  const keys = ['hero-main', 'title-bg', 'p-city', 'p-finance', 'p-estate', 'p-rivals', 'p-opps',
    'd-docks', 'd-nord', 'd-marche', 'd-vieuxport', 'd-campus', 'd-zi', 'd-neon', 'd-centre', 'd-bellerive', 'd-hauteurs',
    'job-livreur', 'job-chauffeur', 'job-manutention', 'job-serveur', 'job-ouvrier', 'job-nettoyeur', 'job-vendeur', 'job-coursier'];
  keys.forEach((k) => (UW.Art.PHOTOS[k] = `assets/img/${k}.webp`));
})(window.UW);
