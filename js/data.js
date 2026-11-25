/* UNDERWORLD — contenu statique du jeu */
(function (UW) {
  const D = (UW.D = {});

  D.VERSION = 1;
  D.CITY = 'Port-Sombre';

  D.CATS = {
    food: { name: 'Alimentation', color: '#f4a261' },
    retail: { name: 'Commerce', color: '#4cc9f0' },
    services: { name: 'Services', color: '#80ed99' },
    nightlife: { name: 'Vie nocturne', color: '#c77dff' },
    logistics: { name: 'Logistique', color: '#90a4ae' },
    tech: { name: 'Tech', color: '#3a86ff' },
    tourism: { name: 'Tourisme', color: '#ffd166' },
    finance: { name: 'Finance', color: '#e8b04a' },
    shady: { name: 'Louche', color: '#ff5468' },
  };

  D.DISTRICTS = [
    { id: 'docks', name: 'Les Docks', land: 0.5, crime: 0.85, color: '#5c6b7a', lvl: 1, rep: 0,
      desc: 'Grues rouillées, conteneurs et trafics. Le terrain le moins cher de la ville.',
      demand: { food: 0.9, retail: 0.75, services: 1.0, nightlife: 0.8, logistics: 1.45, tech: 0.5, tourism: 0.4, finance: 0.4, shady: 1.45 } },
    { id: 'nord', name: 'Quartier Nord', land: 0.6, crime: 0.5, color: '#6d8b74', lvl: 1, rep: 0,
      desc: 'Barres d\'immeubles et petits commerces. Une clientèle fidèle mais modeste.',
      demand: { food: 1.25, retail: 1.2, services: 1.1, nightlife: 0.8, logistics: 0.8, tech: 0.6, tourism: 0.4, finance: 0.5, shady: 1.0 } },
    { id: 'marche', name: 'Marché Central', land: 0.8, crime: 0.4, color: '#b5838d', lvl: 2, rep: 0,
      desc: 'Halles couvertes, foule permanente, odeurs d\'épices. Le cœur commerçant populaire.',
      demand: { food: 1.4, retail: 1.35, services: 1.0, nightlife: 0.9, logistics: 0.9, tech: 0.7, tourism: 1.0, finance: 0.6, shady: 0.9 } },
    { id: 'vieuxport', name: 'Vieux Port', land: 1.0, crime: 0.45, color: '#457b9d', lvl: 4, rep: 0,
      desc: 'Quais pavés, voiliers et terrasses. Les touristes y dépensent sans compter.',
      demand: { food: 1.3, retail: 1.0, services: 0.9, nightlife: 1.2, logistics: 1.0, tech: 0.7, tourism: 1.45, finance: 0.7, shady: 1.1 } },
    { id: 'campus', name: 'Campus Saint-Clair', land: 0.9, crime: 0.25, color: '#2a9d8f', lvl: 5, rep: 0,
      desc: 'Universités, start-ups et cafés bondés d\'étudiants fauchés mais nombreux.',
      demand: { food: 1.2, retail: 1.0, services: 1.1, nightlife: 1.1, logistics: 0.5, tech: 1.45, tourism: 0.6, finance: 0.6, shady: 0.7 } },
    { id: 'zi', name: 'Zone Industrielle Est', land: 0.55, crime: 0.6, color: '#8d6e63', lvl: 6, rep: 0,
      desc: 'Hangars, usines et ronds-points. Idéal pour la logistique et les affaires discrètes.',
      demand: { food: 0.8, retail: 0.7, services: 1.2, nightlife: 0.5, logistics: 1.5, tech: 0.9, tourism: 0.3, finance: 0.5, shady: 1.2 } },
    { id: 'neon', name: 'Néon District', land: 1.3, crime: 0.7, color: '#9d4edd', lvl: 8, rep: 15,
      desc: 'Enseignes au néon, clubs, salles de jeu. La ville ne dort jamais ici.',
      demand: { food: 1.1, retail: 0.9, services: 0.8, nightlife: 1.65, logistics: 0.5, tech: 0.8, tourism: 1.2, finance: 0.7, shady: 1.3 } },
    { id: 'centre', name: 'Centre-Ville', land: 1.8, crime: 0.3, color: '#e9c46a', lvl: 10, rep: 25,
      desc: 'Sièges sociaux, boutiques de luxe, banques. L\'argent sérieux circule ici.',
      demand: { food: 1.2, retail: 1.4, services: 1.3, nightlife: 1.0, logistics: 0.6, tech: 1.2, tourism: 1.2, finance: 1.45, shady: 0.6 } },
    { id: 'bellerive', name: 'Belle-Rive', land: 2.2, crime: 0.15, color: '#e76f51', lvl: 13, rep: 40,
      desc: 'Villas en bord de fleuve, cliniques privées et clubs de golf.',
      demand: { food: 1.3, retail: 1.2, services: 1.45, nightlife: 0.8, logistics: 0.4, tech: 1.0, tourism: 1.1, finance: 1.2, shady: 0.4 } },
    { id: 'hauteurs', name: 'Les Hauteurs', land: 3.0, crime: 0.1, color: '#f1faee', lvl: 17, rep: 60,
      desc: 'Penthouses, hôtels cinq étoiles et banques privées. Le sommet de Port-Sombre.',
      demand: { food: 1.2, retail: 1.1, services: 1.3, nightlife: 1.0, logistics: 0.3, tech: 1.3, tourism: 1.5, finance: 1.65, shady: 0.3 } },
  ];

  // rev/fixed = €/jour de base, staff = effectif recommandé au niv.1, wage = salaire journalier par employé
  D.BTYPES = {
    stand: { name: 'Stand de rue', icon: '🌭', cat: 'food', cost: 800, rev: 110, fixed: 25, staff: 1, wage: 35, lvl: 1, desc: 'Sandwichs et boissons au coin d\'une rue. Faible risque, faibles marges.' },
    foodtruck: { name: 'Food truck', icon: '🚚', cat: 'food', cost: 2500, rev: 260, fixed: 60, staff: 2, wage: 40, lvl: 2, desc: 'Cuisine mobile qui suit la foule.' },
    laverie: { name: 'Laverie automatique', icon: '🧺', cat: 'services', cost: 6000, rev: 380, fixed: 120, staff: 2, wage: 45, lvl: 3, desc: 'Revenus réguliers, peu de personnel.' },
    tripot: { name: 'Tripot clandestin', icon: '🃏', cat: 'shady', cost: 15000, rev: 1100, fixed: 150, staff: 3, wage: 70, lvl: 4, heat: 0.55, desc: 'Arrière-salle de poker. Très rentable, attire la police.' },
    cafe: { name: 'Café', icon: '☕', cat: 'food', cost: 12000, rev: 650, fixed: 180, staff: 4, wage: 50, lvl: 4, desc: 'Terrasse, expressos, habitués.' },
    superette: { name: 'Supérette', icon: '🛒', cat: 'retail', cost: 22000, rev: 1000, fixed: 300, staff: 5, wage: 55, lvl: 5, desc: 'Ouverte tard, toujours utile.' },
    bar: { name: 'Bar', icon: '🍸', cat: 'nightlife', cost: 32000, rev: 1300, fixed: 350, staff: 6, wage: 60, lvl: 6, desc: 'Cocktails, happy hours et rumeurs de quartier.' },
    garage: { name: 'Garage automobile', icon: '🔧', cat: 'services', cost: 48000, rev: 1600, fixed: 450, staff: 6, wage: 75, lvl: 7, desc: 'Réparations, pièces détachées… et quelques plaques changées.' },
    gym: { name: 'Salle de sport', icon: '🏋️', cat: 'services', cost: 65000, rev: 1900, fixed: 600, staff: 6, wage: 60, lvl: 8, desc: 'Abonnements mensuels, revenus stables.' },
    contrebande: { name: 'Réseau de contrebande', icon: '📦', cat: 'shady', cost: 85000, rev: 5000, fixed: 800, staff: 8, wage: 110, lvl: 9, heat: 1.2, desc: 'Marchandises détaxées. Énorme marge, énorme risque.' },
    restaurant: { name: 'Restaurant gastronomique', icon: '🍽️', cat: 'food', cost: 120000, rev: 3200, fixed: 900, staff: 12, wage: 65, lvl: 10, desc: 'Réservations, critiques, prestige.' },
    ecran: { name: 'Société écran', icon: '🗂️', cat: 'finance', cost: 150000, rev: 1500, fixed: 500, staff: 3, wage: 100, lvl: 11, heat: -1.0, desc: 'Blanchit les flux : réduit la chaleur chaque jour.' },
    club: { name: 'Boîte de nuit', icon: '🪩', cat: 'nightlife', cost: 220000, rev: 5800, fixed: 1700, staff: 15, wage: 80, lvl: 12, heat: 0.15, desc: 'Files d\'attente, VIP, carré.' },
    transport: { name: 'Société de transport', icon: '🚛', cat: 'logistics', cost: 380000, rev: 8500, fixed: 3000, staff: 20, wage: 90, lvl: 14, desc: 'Flotte de camions, contrats B2B.' },
    tech: { name: 'Studio tech', icon: '💻', cat: 'tech', cost: 650000, rev: 14000, fixed: 3500, staff: 25, wage: 160, lvl: 16, desc: 'Applications, SaaS, data.' },
    hotel: { name: 'Hôtel', icon: '🏨', cat: 'tourism', cost: 1300000, rev: 26000, fixed: 9000, staff: 50, wage: 85, lvl: 18, desc: 'Chambres, spa, séminaires.' },
    clinique: { name: 'Clinique privée', icon: '🏥', cat: 'services', cost: 2800000, rev: 50000, fixed: 15000, staff: 60, wage: 200, lvl: 21, desc: 'Soins haut de gamme pour clientèle fortunée.' },
    casino: { name: 'Casino', icon: '🎰', cat: 'nightlife', cost: 7000000, rev: 120000, fixed: 40000, staff: 120, wage: 110, lvl: 25, inf: 50, heat: 0.2, desc: 'Licence requise (influence 50). La maison gagne toujours.' },
    banque: { name: 'Banque privée', icon: '🏦', cat: 'finance', cost: 16000000, rev: 250000, fixed: 80000, staff: 100, wage: 350, lvl: 30, inf: 70, desc: 'Agrément bancaire requis (influence 70).' },
  };

  D.PRICE_POLICIES = {
    low: { name: 'Discount', rev: 0.9, rep: 0.015, q: 4 },
    normal: { name: 'Normal', rev: 1.0, rep: 0, q: 0 },
    premium: { name: 'Premium', rev: 1.18, rep: -0.01, q: -6 },
  };
  D.MARKETING = [
    { name: 'Aucun', pct: 0, mult: 1, q: 0 },
    { name: 'Local', pct: 0.03, mult: 1.07, q: 3 },
    { name: 'Régional', pct: 0.07, mult: 1.15, q: 6 },
    { name: 'Massif', pct: 0.12, mult: 1.26, q: 10 },
  ];

  D.PTYPES = {
    chambre: { name: 'Chambre de bonne', icon: '🛏️', value: 18000, rent: 300, energy: 0, rep: 0, lvl: 1, home: true },
    studio: { name: 'Studio', icon: '🚪', value: 45000, rent: 720, energy: 5, rep: 0, lvl: 2, home: true },
    t3: { name: 'Appartement T3', icon: '🏢', value: 120000, rent: 1800, energy: 10, rep: 0.005, lvl: 4, home: true },
    local: { name: 'Local commercial', icon: '🏪', value: 150000, rent: 2300, lvl: 4, hosts: true },
    maison: { name: 'Maison de ville', icon: '🏠', value: 280000, rent: 4000, energy: 15, rep: 0.01, lvl: 7, home: true },
    entrepot: { name: 'Entrepôt', icon: '🏭', value: 320000, rent: 4600, lvl: 7, hosts: true },
    immeuble: { name: 'Immeuble de rapport', icon: '🏬', value: 1200000, rent: 18000, lvl: 12 },
    villa: { name: 'Villa de luxe', icon: '🏡', value: 3000000, rent: 34000, energy: 30, rep: 0.03, lvl: 16, home: true },
    penthouse: { name: 'Penthouse', icon: '🌆', value: 5200000, rent: 56000, energy: 40, rep: 0.05, lvl: 20, home: true },
    tour: { name: 'Tour de bureaux', icon: '🏙️', value: 9000000, rent: 130000, lvl: 24, hosts: true },
  };
  D.DEFAULT_HOME = { name: 'Appartement modeste (loué)', rentMonthly: 280, energy: 0 };

  D.SKILLS = {
    negociation: { name: 'Négociation', icon: '🤝', desc: '−2 % sur les achats, +1,5 % sur les ventes par point.' },
    gestion: { name: 'Gestion', icon: '📊', desc: '−1,5 % de charges fixes et +1 % de revenus d\'entreprise par point.' },
    charisme: { name: 'Charisme', icon: '✨', desc: '+6 % de gains de réputation, +3 de loyauté cible des PNJ par point.' },
    finance: { name: 'Finance', icon: '💹', desc: '−4 % d\'intérêts, +5 % de dividendes et +4 % de plafond de crédit par point.' },
    immobilier: { name: 'Immobilier', icon: '🏘️', desc: '+3 % de loyers et +1,5 % de valeur des biens par point.' },
    rue: { name: 'Débrouille', icon: '🗝️', desc: '+8 % de gains en petits boulots, −3 % de chaleur, +4 % de réussite en sabotage par point.' },
    leadership: { name: 'Leadership', icon: '🎖️', desc: '−1,5 % de salaires, +10 % d\'efficacité des gérants par point.' },
    influence: { name: 'Influence', icon: '🏛️', desc: '+7 % de gains d\'influence et −1 % d\'impôts par point.' },
  };

  D.HUSTLES = [
    { id: 'livraison', name: 'Livraisons à vélo', icon: '🚲', energy: 20, pay: [35, 60], xp: 6, lvl: 1, desc: 'Fatigant mais sans risque.' },
    { id: 'fripes', name: 'Revente de fripes', icon: '👕', energy: 25, invest: 120, pay: [70, 330], xp: 9, lvl: 1, desc: 'Investir 120 € (indexés) et espérer une bonne affaire.' },
    { id: 'videur', name: 'Videur de nuit', icon: '🕶️', energy: 30, pay: [85, 125], xp: 8, lvl: 2, rep: 0.2, desc: 'Se faire connaître dans la nuit.' },
    { id: 'coursier', name: 'Coursier pour la pègre', icon: '🎒', energy: 30, pay: [130, 210], xp: 14, lvl: 3, heat: 5, desc: 'Ne pose pas de questions. Chaleur +5.' },
    { id: 'voitures', name: 'Achat-revente de voitures', icon: '🚗', energy: 40, invest: 1500, pay: [900, 2900], xp: 20, lvl: 5, desc: 'Investir 1 500 € (indexés) pour une marge incertaine.' },
    { id: 'consulting', name: 'Mission de conseil', icon: '💼', energy: 40, pay: [500, 850], xp: 22, lvl: 8, skill: ['gestion', 3], desc: 'Nécessite Gestion 3.' },
    { id: 'casse', name: 'Casse d\'entrepôt', icon: '🧨', energy: 50, pay: [1600, 4200], xp: 30, lvl: 10, heat: 14, risk: 0.22, desc: '22 % de risque d\'arrestation (amende). Chaleur +14.' },
    { id: 'conference', name: 'Conférence privée', icon: '🎤', energy: 45, pay: [2600, 4200], xp: 35, lvl: 15, rep: 0.6, reqRep: 30, desc: 'Nécessite réputation 30.' },
  ];

  D.ROLES = {
    gerant: { name: 'Gérant', icon: '🧑‍💼', salary: 1800, desc: 'Peut diriger une entreprise : +revenus, −charges.' },
    comptable: { name: 'Comptable', icon: '🧮', salary: 2200, desc: '−1,5 % de charges et −1 % d\'impôts par point de compétence.' },
    avocat: { name: 'Avocat', icon: '⚖️', salary: 3200, desc: 'Réduit amendes (−6 %/pt) et accélère la baisse de chaleur.' },
    garde: { name: 'Garde du corps', icon: '🛡️', salary: 1600, desc: 'Réduit les dégâts des sabotages et vols (−6 %/pt).' },
    informateur: { name: 'Informateur', icon: '🕵️', salary: 1200, desc: '+4 %/pt de réussite des sabotages, baisse de chaleur.' },
    banquier: { name: 'Banquier', icon: '🏦', salary: 3000, desc: '−0,25 pt de taux d\'intérêt et +5 % de plafond de crédit par point.' },
    politicien: { name: 'Politicien', icon: '🏛️', salary: 3500, desc: '+0,04 influence/jour par point.' },
    flic: { name: 'Flic ripou', icon: '👮', salary: 1500, desc: 'Baisse de chaleur +0,12/jour par point.' },
    chef: { name: 'Chef cuisinier', icon: '👨‍🍳', salary: 2000, desc: '+2 % de revenus alimentation par point.' },
    hacker: { name: 'Hacker', icon: '👾', salary: 2600, desc: '+2 % revenus tech, +3 % réussite sabotage par point.' },
    recruteur: { name: 'Recruteur', icon: '📇', salary: 1700, desc: '−1 % des salaires d\'employés par point.' },
  };

  D.TRAITS = {
    loyal: { name: 'Loyal', desc: 'Loyauté cible +15, ne trahit presque jamais.', color: '#3ddc84' },
    ambitieux: { name: 'Ambitieux', desc: 'Progresse vite, réclame des augmentations.', color: '#ffd166' },
    avide: { name: 'Avide', desc: 'Très sensible au salaire, peut détourner.', color: '#ff8a3d' },
    prudent: { name: 'Prudent', desc: 'Moins de risques de trahison.', color: '#4cc9f0' },
    charismatique: { name: 'Charismatique', desc: '+0,02 réputation/jour quand il travaille pour vous.', color: '#c77dff' },
    violent: { name: 'Violent', desc: '+8 % sabotage, +0,1 chaleur/jour.', color: '#ff5468' },
    genie: { name: 'Génie', desc: 'Bonus de rôle +35 %.', color: '#e8b04a' },
    paresseux: { name: 'Paresseux', desc: 'Bonus de rôle −30 %.', color: '#90a4ae' },
    bavard: { name: 'Bavard', desc: 'Fuite d\'informations : +0,08 chaleur/jour.', color: '#b5838d' },
  };

  D.FIRST = ['Lucas', 'Inès', 'Karim', 'Sofia', 'Malik', 'Chloé', 'Yanis', 'Léa', 'Omar', 'Camille', 'Hugo', 'Nadia', 'Théo', 'Aïcha', 'Enzo', 'Mila', 'Bilal', 'Jade', 'Rayan', 'Zoé',
    'Mehdi', 'Clara', 'Samuel', 'Fatou', 'Victor', 'Lina', 'Moussa', 'Emma', 'Tariq', 'Manon', 'Dimitri', 'Yasmine', 'Antoine', 'Salomé', 'Ibrahim', 'Eva', 'Kenji', 'Rose', 'Adrien', 'Amira'];
  D.LAST = ['Benali', 'Rossi', 'Martin', 'Diallo', 'Lefèvre', 'Nguyen', 'Moreau', 'Haddad', 'Garcia', 'Petit', 'Kowalski', 'Mendes', 'Durand', 'Traoré', 'Fontaine', 'Okoye', 'Bernard',
    'Sato', 'Roux', 'Costa', 'Mercier', 'Barbier', 'Ivanov', 'Lambert', 'Chevalier', 'Gomez', 'Fabre', 'Rahmani', 'Blanc', 'Novak'];
  D.NICK = ['le Rat', 'la Pie', 'Deux-Doigts', 'le Prof', 'la Fouine', 'Silence', 'le Grec', 'Chicago', 'la Comtesse', 'Petit-Lu', 'le Notaire', 'Bouledogue', 'Vapeur', 'la Rouille'];

  D.RIVALS = [
    { id: 'moretti', name: 'Famille Moretti', boss: 'Don Aurelio Moretti', color: '#e63946', aggression: 0.7, expansion: 0.5, corruption: 0.8, home: ['vieuxport', 'neon', 'marche'], cash: 400000, tier: 3, rep: 55,
      desc: 'Vieille famille du port. Codes d\'honneur, restaurants et racket.' },
    { id: 'nova', name: 'Nova Capital', boss: 'Victoria Lang', color: '#4cc9f0', aggression: 0.3, expansion: 0.85, corruption: 0.2, home: ['centre', 'hauteurs', 'campus'], cash: 2000000, tier: 4, rep: 70,
      desc: 'Fonds d\'investissement agressif. Rachète tout ce qui rapporte.' },
    { id: 'serpents', name: 'Les Serpents Noirs', boss: '« Kobra » Diallo', color: '#2a9d8f', aggression: 0.9, expansion: 0.6, corruption: 0.6, home: ['docks', 'zi', 'neon'], cash: 120000, tier: 2, rep: 25,
      desc: 'Gang violent des Docks. Contrebande et intimidation.' },
    { id: 'delacroix', name: 'Groupe Delacroix', boss: 'Hélène Delacroix', color: '#e9c46a', aggression: 0.4, expansion: 0.5, corruption: 0.4, home: ['bellerive', 'centre', 'vieuxport'], cash: 1200000, tier: 4, rep: 65,
      desc: 'Dynastie hôtelière. Luxe, réseaux politiques et patience.' },
    { id: 'kraus', name: 'Imperium Kraus', boss: 'Viktor Kraus', color: '#9d4edd', aggression: 0.6, expansion: 0.7, corruption: 0.7, home: ['zi', 'docks', 'marche'], cash: 650000, tier: 3, rep: 40,
      desc: 'Empire logistique aux méthodes brutales.' },
    { id: 'syndicat', name: 'Le Syndicat du Nord', boss: 'Marco « le Boucher » Silva', color: '#f4a261', aggression: 0.5, expansion: 0.4, corruption: 0.5, home: ['nord', 'marche'], cash: 90000, tier: 1, rep: 20,
      desc: 'Petits caïds de quartier. Premiers adversaires sur votre route.' },
  ];

  D.STOCKS = [
    { id: 'PSB', name: 'Port-Sombre Banque', price: 120, beta: 1.2, vol: 0.017, div: 0.004 },
    { id: 'NEON', name: 'Néon Médias', price: 45, beta: 1.5, vol: 0.03, div: 0 },
    { id: 'DOCK', name: 'Docks Logistique', price: 80, beta: 1.0, vol: 0.015, div: 0.005 },
    { id: 'VOLT', name: 'Volt Énergie', price: 60, beta: 0.7, vol: 0.012, div: 0.006 },
    { id: 'PHAR', name: 'Pharmavie', price: 150, beta: 0.6, vol: 0.016, div: 0.003 },
    { id: 'QBIT', name: 'Qbit Systems', price: 30, beta: 1.8, vol: 0.04, div: 0 },
    { id: 'IMMO', name: 'Foncière Rive', price: 95, beta: 1.0, vol: 0.014, div: 0.005 },
    { id: 'LUXE', name: 'Maison Aurore', price: 210, beta: 1.3, vol: 0.021, div: 0.002 },
  ];

  D.PHASES = {
    expansion: { name: 'Expansion', demand: 1.05, drift: 0.0006, re: 0.0003, color: '#80ed99', next: ['boom', 'recession'] },
    boom: { name: 'Boom', demand: 1.18, drift: 0.0012, re: 0.0007, color: '#3ddc84', next: ['recession'] },
    recession: { name: 'Récession', demand: 0.82, drift: -0.0013, re: -0.0006, color: '#ff5468', next: ['recovery'] },
    recovery: { name: 'Reprise', demand: 0.95, drift: 0.0005, re: 0.0001, color: '#ffd166', next: ['expansion'] },
  };

  /* ---------- Améliorations : 18 lignes × 20 rangs = 360 ---------- */
  D.UPGRADE_TIERS = 20;
  D.UPGRADE_LINES = [
    { id: 'u_food', name: 'Cuisine de rue', icon: '🍜', lvl: 1, base: 350, effects: [['rev_food', 0.03]] },
    { id: 'u_hustle', name: 'Système D', icon: '🗝️', lvl: 1, base: 150, effects: [['hustle', 0.06], ['energy', 2]] },
    { id: 'u_train', name: 'Formation continue', icon: '🎓', lvl: 1, base: 400, effects: [['xp', 0.04]] },
    { id: 'u_retail', name: 'Merchandising', icon: '🛍️', lvl: 3, base: 600, effects: [['rev_retail', 0.03]] },
    { id: 'u_services', name: 'Excellence de service', icon: '🛎️', lvl: 3, base: 650, effects: [['rev_services', 0.03]] },
    { id: 'u_costs', name: 'Lean management', icon: '📉', lvl: 3, base: 700, effects: [['cost_fixed', 0.012]] },
    { id: 'u_shady', name: 'Réseaux souterrains', icon: '🕳️', lvl: 4, base: 900, effects: [['rev_shady', 0.04]] },
    { id: 'u_stealth', name: 'Discrétion', icon: '🌫️', lvl: 4, base: 900, effects: [['heat_gain', 0.02], ['heat_decay', 0.04]] },
    { id: 'u_hr', name: 'Ressources humaines', icon: '👥', lvl: 5, base: 800, effects: [['wage', 0.012], ['loyalty', 0.5]] },
    { id: 'u_estate', name: 'Gestion locative', icon: '🔑', lvl: 5, base: 1000, effects: [['rent', 0.025], ['value', 0.008]] },
    { id: 'u_night', name: 'Vie nocturne', icon: '🌃', lvl: 6, base: 1100, effects: [['rev_nightlife', 0.03]] },
    { id: 'u_bank', name: 'Relations bancaires', icon: '💳', lvl: 6, base: 1000, effects: [['interest', 0.02], ['credit', 0.04]] },
    { id: 'u_pr', name: 'Relations publiques', icon: '📣', lvl: 7, base: 1500, effects: [['rep_gain', 0.03], ['influence_gain', 0.03]] },
    { id: 'u_security', name: 'Sécurité', icon: '🔒', lvl: 7, base: 1200, effects: [['event_dmg', 0.025]] },
    { id: 'u_logistics', name: 'Flotte et logistique', icon: '🚛', lvl: 12, base: 6000, effects: [['rev_logistics', 0.03]] },
    { id: 'u_tech', name: 'Recherche & développement', icon: '🧪', lvl: 15, base: 12000, effects: [['rev_tech', 0.03]] },
    { id: 'u_tourism', name: 'Hospitalité', icon: '🛏️', lvl: 17, base: 20000, effects: [['rev_tourism', 0.03]] },
    { id: 'u_finance', name: 'Ingénierie financière', icon: '📈', lvl: 11, base: 9000, effects: [['rev_finance', 0.03], ['stock_div', 0.05]] },
  ];
  D.EFFECT_LABELS = {
    rev_food: ['revenus alimentation', '%'], rev_retail: ['revenus commerce', '%'], rev_services: ['revenus services', '%'],
    rev_nightlife: ['revenus vie nocturne', '%'], rev_logistics: ['revenus logistique', '%'], rev_tech: ['revenus tech', '%'],
    rev_tourism: ['revenus tourisme', '%'], rev_finance: ['revenus finance', '%'], rev_shady: ['revenus louches', '%'], rev_all: ['revenus entreprises', '%'],
    cost_fixed: ['charges fixes (réduction)', '%'], wage: ['salaires (réduction)', '%'], rent: ['loyers perçus', '%'], value: ['valeur immobilière', '%'],
    hustle: ['gains petits boulots', '%'], energy: ['énergie max', ''], xp: ['XP', '%'], interest: ['intérêts (réduction)', '%'], credit: ['plafond de crédit', '%'],
    heat_gain: ['chaleur reçue (réduction)', '%'], heat_decay: ['baisse de chaleur', '%'], rep_gain: ['gains de réputation', '%'], influence_gain: ['gains d\'influence', '%'],
    event_dmg: ['dégâts d\'événements (réduction)', '%'], stock_div: ['dividendes', '%'], loyalty: ['loyauté cible', ''],
  };

  /* ---------- Héritage (New Game +) ---------- */
  D.LEGACY = [
    { id: 'l_cash', name: 'Pécule caché', desc: '+1 500 € de départ par rang', max: 10, cost: 1 },
    { id: 'l_rev', name: 'Flair des affaires', desc: '+3 % de revenus d\'entreprise par rang', max: 10, cost: 2 },
    { id: 'l_xp', name: 'Mémoire de la rue', desc: '+6 % d\'XP par rang', max: 10, cost: 1 },
    { id: 'l_energy', name: 'Endurance', desc: '+10 énergie max par rang', max: 5, cost: 1 },
    { id: 'l_heat', name: 'Casier vierge', desc: '−6 % de chaleur reçue par rang', max: 8, cost: 1 },
    { id: 'l_rep', name: 'Nom connu', desc: '+4 réputation de départ par rang', max: 5, cost: 2 },
    { id: 'l_skill', name: 'Talent inné', desc: '+1 point de compétence de départ par rang', max: 5, cost: 3 },
    { id: 'l_interest', name: 'Banquier d\'honneur', desc: '−5 % d\'intérêts par rang', max: 6, cost: 1 },
  ];

  /* ---------- Chapitres principaux ---------- */
  const U = UW.U;
  D.MAIN = [
    { id: 'm1', title: 'Survivre', desc: 'Réunir 1 500 € en cash. Les petits boulots sont un début.',
      prog: (s) => s.player.cash / 1500, txt: (s) => `${U.money(s.player.cash)} / 1 500 €`, reward: { cash: 300, xp: 60 } },
    { id: 'm2', title: 'Premier business', desc: 'Ouvrir votre première entreprise.',
      prog: (s) => s.businesses.length, txt: (s) => `${s.businesses.length} / 1 entreprise`, reward: { cash: 500, xp: 120, rep: 2 } },
    { id: 'm3', title: 'Un nom dans la rue', desc: 'Recruter votre premier membre du réseau (onglet Réseau).',
      prog: (s) => s.npcs.filter((n) => n.hired).length, txt: (s) => `${s.npcs.filter((n) => n.hired).length} / 1 recrue`, reward: { cash: 800, xp: 150 } },
    { id: 'm4', title: 'Propriétaire', desc: 'Acheter votre premier bien immobilier.',
      prog: (s) => s.properties.length, txt: (s) => `${s.properties.length} / 1 bien`, reward: { cash: 2000, xp: 250, rep: 3 } },
    { id: 'm5', title: 'Machine à cash', desc: 'Réaliser un bénéfice net mensuel de 15 000 €.',
      prog: (s) => (s.ledger.lastMonth ? UW.Eco.net(s.ledger.lastMonth) : 0) / 15000,
      txt: (s) => `${U.money(s.ledger.lastMonth ? UW.Eco.net(s.ledger.lastMonth) : 0)} / 15 000 € (mois dernier)`, reward: { cash: 6000, xp: 500, rep: 4 } },
    { id: 'm6', title: 'Se faire un nom', desc: 'Atteindre 30 de réputation.',
      prog: (s) => s.player.rep / 30, txt: (s) => `${U.num1(s.player.rep)} / 30`, reward: { cash: 10000, xp: 700, inf: 5 } },
    { id: 'm7', title: 'Diversification', desc: 'Posséder 6 entreprises réparties dans au moins 3 quartiers.',
      prog: (s) => Math.min(s.businesses.length / 6, new Set(s.businesses.map((b) => b.district)).size / 3),
      txt: (s) => `${s.businesses.length}/6 entreprises · ${new Set(s.businesses.map((b) => b.district)).size}/3 quartiers`, reward: { cash: 25000, xp: 1200, rep: 5 } },
    { id: 'm8', title: 'Le premier million', desc: 'Atteindre 1 000 000 € de patrimoine net.',
      prog: (s) => UW.Eco.netWorth(s) / 1e6, txt: (s) => `${U.money(UW.Eco.netWorth(s))} / 1 M€`, reward: { cash: 50000, xp: 2500, rep: 6, inf: 5 } },
    { id: 'm9', title: 'Le bras long', desc: 'Atteindre 40 d\'influence.',
      prog: (s) => s.player.inf / 40, txt: (s) => `${U.num1(s.player.inf)} / 40`, reward: { cash: 150000, xp: 4000, rep: 5 } },
    { id: 'm10', title: 'Guerre des clans', desc: 'Entrer dans le top 3 du classement des empires.',
      prog: (s) => { const r = UW.Rivals.rank(s); return r <= 3 ? 1 : 3 / r; }, txt: (s) => `Rang actuel : ${UW.Rivals.rank(s)}`, reward: { cash: 400000, xp: 8000, rep: 8 } },
    { id: 'm11', title: 'Domination', desc: 'Contrôler plus de 50 % de 3 quartiers.',
      prog: (s) => UW.Rivals.dominated(s).length / 3, txt: (s) => `${UW.Rivals.dominated(s).length} / 3 quartiers`, reward: { cash: 1500000, xp: 15000, inf: 10 } },
    { id: 'm12', title: 'Magnat', desc: 'Atteindre 50 M€ de patrimoine net.',
      prog: (s) => UW.Eco.netWorth(s) / 5e7, txt: (s) => `${U.money(UW.Eco.netWorth(s))} / 50 M€`, reward: { cash: 5000000, xp: 30000, rep: 10 } },
    { id: 'm13', title: 'Empereur de Port-Sombre', desc: 'Être n°1 du classement avec 250 M€ de patrimoine.',
      prog: (s) => (UW.Rivals.rank(s) === 1 ? 1 : 0.5) * Math.min(1, UW.Eco.netWorth(s) / 2.5e8),
      txt: (s) => `Rang ${UW.Rivals.rank(s)} · ${U.money(UW.Eco.netWorth(s))} / 250 M€`, reward: { cash: 0, xp: 50000, rep: 20, inf: 20 } },
  ];

  /* ---------- Modèles de missions secondaires ---------- */
  D.SIDE = [
    { id: 'hustle', lvl: 1, gen: (s) => { const n = U.rint(3, 6); return { n, days: n * 2 + 4, title: `Coup de main`, desc: `Réaliser ${n} petits boulots.`, base: s.stats.hustles }; },
      check: (s, m) => s.stats.hustles - m.base >= m.n, prog: (s, m) => `${s.stats.hustles - m.base}/${m.n}`, reward: (s, m) => ({ cash: 60 * m.n * s.eco.pi, xp: 20 * m.n }) },
    { id: 'earn', lvl: 2, gen: (s) => { const daily = Math.max(150, UW.Biz.dailyRevenueEstimate(s)); const goal = Math.round(daily * U.rint(8, 14) / 100) * 100; return { goal, days: 21, title: 'Objectif de chiffre', desc: `Encaisser ${U.money(goal)} de chiffre d'affaires d'entreprises.`, base: s.stats.bizRevenue }; },
      check: (s, m) => s.stats.bizRevenue - m.base >= m.goal, prog: (s, m) => `${U.money(s.stats.bizRevenue - m.base)} / ${U.money(m.goal)}`, reward: (s, m) => ({ cash: m.goal * 0.15, xp: 80 + m.goal / 200 }) },
    { id: 'open_in', lvl: 2, gen: (s) => { const d = U.pick(UW.Rivals.unlockedDistricts(s)); return { d: d.id, days: 28, title: `Implantation : ${d.name}`, desc: `Ouvrir une nouvelle entreprise dans ${d.name}.`, base: s.businesses.filter((b) => b.district === d.id).length }; },
      check: (s, m) => s.businesses.filter((b) => b.district === m.d).length > m.base, prog: (s, m) => `${s.businesses.filter((b) => b.district === m.d).length}/${m.base + 1}`, reward: (s) => ({ cash: 1500 * s.eco.pi * (1 + s.player.level / 5), xp: 150, rep: 1 }) },
    { id: 'buy_prop', lvl: 3, gen: (s) => ({ days: 28, title: 'Investissement pierre', desc: 'Acheter un bien immobilier.', base: s.stats.propsBought }),
      check: (s, m) => s.stats.propsBought > m.base, prog: (s, m) => `${s.stats.propsBought - m.base}/1`, reward: (s) => ({ cash: 2500 * s.eco.pi * (1 + s.player.level / 5), xp: 200 }) },
    { id: 'rep', lvl: 3, gen: (s) => { const goal = Math.min(100, Math.floor(s.player.rep) + U.rint(3, 6)); return { goal, days: 35, title: 'Image publique', desc: `Atteindre ${goal} de réputation.` }; },
      check: (s, m) => s.player.rep >= m.goal, prog: (s, m) => `${U.num1(s.player.rep)}/${m.goal}`, reward: (s) => ({ cash: 2000 * (1 + s.player.level / 4), xp: 250, inf: 1 }) },
    { id: 'cool', lvl: 4, cond: (s) => s.player.heat > 25, gen: (s) => { const goal = Math.max(0, Math.floor(s.player.heat) - U.rint(12, 20)); return { goal, days: 28, title: 'Faire profil bas', desc: `Ramener la chaleur sous ${goal}.` }; },
      check: (s, m) => s.player.heat <= m.goal, prog: (s, m) => `${U.num1(s.player.heat)} → ${m.goal}`, reward: (s) => ({ cash: 3000 * (1 + s.player.level / 5), xp: 220, rep: 1 }) },
    { id: 'upgrade', lvl: 3, gen: (s) => ({ days: 21, title: 'Monter en gamme', desc: 'Faire monter de niveau une de vos entreprises.', base: s.stats.bizUpgrades }),
      check: (s, m) => s.stats.bizUpgrades > m.base, prog: (s, m) => `${s.stats.bizUpgrades - m.base}/1`, reward: (s) => ({ cash: 1800 * s.eco.pi * (1 + s.player.level / 5), xp: 180 }) },
    { id: 'sabotage', lvl: 6, gen: (s) => { const r = U.pick(s.rivals.filter((r) => r.alive)); return r ? { r: r.id, days: 28, title: `Affaiblir ${r.name}`, desc: `Réussir un sabotage contre ${r.name}.`, base: s.stats.sabotageWins } : null; },
      check: (s, m) => s.stats.sabotageWins > m.base, prog: (s, m) => `${s.stats.sabotageWins - m.base}/1`, reward: (s) => ({ cash: 6000 * (1 + s.player.level / 5), xp: 400, rep: -1 }) },
    { id: 'stocks', lvl: 5, gen: (s) => { const goal = Math.round(Math.max(2000, UW.Eco.netWorth(s) * 0.05) / 500) * 500; return { goal, days: 28, title: 'Portefeuille', desc: `Détenir ${U.money(goal)} d'actions.` }; },
      check: (s, m) => UW.Eco.stockValue(s) >= m.goal, prog: (s, m) => `${U.money(UW.Eco.stockValue(s))} / ${U.money(m.goal)}`, reward: (s, m) => ({ cash: m.goal * 0.08, xp: 250 }) },
    { id: 'recruit', lvl: 3, gen: (s) => ({ days: 28, title: 'Étoffer le réseau', desc: 'Recruter un nouveau membre du réseau.', base: s.stats.recruits }),
      check: (s, m) => s.stats.recruits > m.base, prog: (s, m) => `${s.stats.recruits - m.base}/1`, reward: (s) => ({ cash: 1500 * (1 + s.player.level / 5), xp: 200, rep: 1 }) },
    { id: 'charity', lvl: 4, gen: (s) => { const goal = Math.round(Math.max(1000, UW.Eco.netWorth(s) * 0.01) / 100) * 100; return { goal, days: 14, title: 'Œuvre de charité', desc: `Faire un don de ${U.money(goal)} (mécénat, onglet Influence).`, base: s.stats.donated }; },
      check: (s, m) => s.stats.donated - m.base >= m.goal, prog: (s, m) => `${U.money(s.stats.donated - m.base)} / ${U.money(m.goal)}`, reward: (s, m) => ({ cash: m.goal * 0.5, xp: 200, rep: 4 }) },
  ];

  /* ---------- Succès ---------- */
  const nw = (s) => UW.Eco.netWorth(s);
  D.ACHIEVEMENTS = [
    { id: 'a_hustle1', name: 'Premiers pas', desc: 'Faire un petit boulot.', icon: '👟', check: (s) => s.stats.hustles >= 1, reward: { xp: 20 } },
    { id: 'a_hustle50', name: 'Bourreau de travail', desc: '50 petits boulots.', icon: '💪', check: (s) => s.stats.hustles >= 50, reward: { cash: 1500 } },
    { id: 'a_hustle250', name: 'Infatigable', desc: '250 petits boulots.', icon: '🔋', check: (s) => s.stats.hustles >= 250, reward: { cash: 10000 } },
    { id: 'a_biz1', name: 'Entrepreneur', desc: 'Ouvrir une entreprise.', icon: '🏁', check: (s) => s.stats.bizOpened >= 1, reward: { xp: 50 } },
    { id: 'a_biz5', name: 'Chaîne', desc: 'Posséder 5 entreprises.', icon: '🔗', check: (s) => s.businesses.length >= 5, reward: { cash: 5000 } },
    { id: 'a_biz15', name: 'Conglomérat', desc: 'Posséder 15 entreprises.', icon: '🏢', check: (s) => s.businesses.length >= 15, reward: { cash: 60000 } },
    { id: 'a_biz30', name: 'Pieuvre', desc: 'Posséder 30 entreprises.', icon: '🐙', check: (s) => s.businesses.length >= 30, reward: { cash: 500000 } },
    { id: 'a_lvl10biz', name: 'Fleuron', desc: 'Amener une entreprise au niveau 10.', icon: '⭐', check: (s) => s.businesses.some((b) => b.level >= 10), reward: { xp: 2000 } },
    { id: 'a_allcats', name: 'Touche-à-tout', desc: 'Avoir une entreprise dans 6 catégories.', icon: '🎨', check: (s) => new Set(s.businesses.map((b) => D.BTYPES[b.type].cat)).size >= 6, reward: { cash: 40000 } },
    { id: 'a_shady', name: 'Côté obscur', desc: 'Ouvrir une activité louche.', icon: '🌑', check: (s) => s.businesses.some((b) => D.BTYPES[b.type].cat === 'shady'), reward: { xp: 150 } },
    { id: 'a_casino', name: 'La maison gagne', desc: 'Ouvrir un casino.', icon: '🎰', check: (s) => s.businesses.some((b) => b.type === 'casino'), reward: { inf: 5 } },
    { id: 'a_bank', name: 'Banquier', desc: 'Ouvrir une banque privée.', icon: '🏦', check: (s) => s.businesses.some((b) => b.type === 'banque'), reward: { inf: 8 } },
    { id: 'a_prop1', name: 'Clés en main', desc: 'Acheter un bien.', icon: '🔑', check: (s) => s.stats.propsBought >= 1, reward: { xp: 80 } },
    { id: 'a_prop10', name: 'Rentier', desc: 'Posséder 10 biens.', icon: '🏘️', check: (s) => s.properties.length >= 10, reward: { cash: 50000 } },
    { id: 'a_tower', name: 'Gratte-ciel', desc: 'Posséder une tour de bureaux.', icon: '🏙️', check: (s) => s.properties.some((p) => p.type === 'tour'), reward: { rep: 5 } },
    { id: 'a_home', name: 'Chez soi', desc: 'Habiter un bien que vous possédez.', icon: '🏠', check: (s) => !!s.player.home, reward: { xp: 100 } },
    { id: 'a_penthouse', name: 'Vue sur la ville', desc: 'Habiter un penthouse.', icon: '🌆', check: (s) => { const p = s.properties.find((p) => p.id === s.player.home); return p && p.type === 'penthouse'; }, reward: { rep: 5 } },
    { id: 'a_nw10k', name: 'Sorti de la galère', desc: '10 000 € de patrimoine.', icon: '💶', check: (s) => nw(s) >= 1e4, reward: { xp: 100 } },
    { id: 'a_nw100k', name: 'Six chiffres', desc: '100 000 € de patrimoine.', icon: '💰', check: (s) => nw(s) >= 1e5, reward: { xp: 500 } },
    { id: 'a_nw1m', name: 'Millionnaire', desc: '1 M€ de patrimoine.', icon: '💎', check: (s) => nw(s) >= 1e6, reward: { rep: 3 } },
    { id: 'a_nw10m', name: 'Multimillionnaire', desc: '10 M€ de patrimoine.', icon: '👑', check: (s) => nw(s) >= 1e7, reward: { rep: 5 } },
    { id: 'a_nw100m', name: 'Centimillionnaire', desc: '100 M€ de patrimoine.', icon: '🛳️', check: (s) => nw(s) >= 1e8, reward: { inf: 10 } },
    { id: 'a_nw1b', name: 'Milliardaire', desc: '1 Md€ de patrimoine.', icon: '🪙', check: (s) => nw(s) >= 1e9, reward: { inf: 15 } },
    { id: 'a_lvl5', name: 'Débrouillard', desc: 'Atteindre le niveau 5.', icon: '5️⃣', check: (s) => s.player.level >= 5, reward: { cash: 1000 } },
    { id: 'a_lvl15', name: 'Professionnel', desc: 'Atteindre le niveau 15.', icon: '🎯', check: (s) => s.player.level >= 15, reward: { cash: 30000 } },
    { id: 'a_lvl30', name: 'Légende', desc: 'Atteindre le niveau 30.', icon: '🏅', check: (s) => s.player.level >= 30, reward: { cash: 1000000 } },
    { id: 'a_skill10', name: 'Maître', desc: 'Une compétence au niveau 10.', icon: '🧠', check: (s) => Object.values(s.player.skills).some((v) => v >= 10), reward: { xp: 3000 } },
    { id: 'a_npc1', name: 'Bras droit', desc: 'Recruter un PNJ.', icon: '🤝', check: (s) => s.stats.recruits >= 1, reward: { xp: 60 } },
    { id: 'a_npc8', name: 'Organisation', desc: 'Avoir 8 PNJ dans le réseau.', icon: '🕸️', check: (s) => s.npcs.filter((n) => n.hired).length >= 8, reward: { cash: 40000 } },
    { id: 'a_loyal', name: 'À la vie, à la mort', desc: 'Un PNJ à 95 de loyauté.', icon: '❤️', check: (s) => s.npcs.some((n) => n.hired && n.loyalty >= 95), reward: { rep: 2 } },
    { id: 'a_rep50', name: 'Respecté', desc: '50 de réputation.', icon: '🎩', check: (s) => s.player.rep >= 50, reward: { inf: 3 } },
    { id: 'a_rep90', name: 'Icône', desc: '90 de réputation.', icon: '🌟', check: (s) => s.player.rep >= 90, reward: { inf: 10 } },
    { id: 'a_inf50', name: 'Éminence grise', desc: '50 d\'influence.', icon: '🏛️', check: (s) => s.player.inf >= 50, reward: { rep: 5 } },
    { id: 'a_heat90', name: 'Ennemi public', desc: 'Atteindre 90 de chaleur.', icon: '🚨', check: (s) => s.player.heat >= 90, reward: { xp: 300 } },
    { id: 'a_sabotage', name: 'Coup bas', desc: 'Réussir un sabotage.', icon: '🗡️', check: (s) => s.stats.sabotageWins >= 1, reward: { xp: 200 } },
    { id: 'a_kill', name: 'Fin de règne', desc: 'Faire tomber une organisation rivale.', icon: '☠️', check: (s) => s.rivals.some((r) => !r.alive), reward: { rep: 8, inf: 5 } },
    { id: 'a_top1', name: 'Numéro un', desc: 'Prendre la tête du classement.', icon: '🥇', check: (s) => UW.Rivals.rank(s) === 1, reward: { inf: 10 } },
    { id: 'a_dom1', name: 'Mon quartier', desc: 'Contrôler plus de 50 % d\'un quartier.', icon: '🚩', check: (s) => UW.Rivals.dominated(s).length >= 1, reward: { rep: 3 } },
    { id: 'a_side5', name: 'Homme de parole', desc: 'Réussir 5 missions secondaires.', icon: '📜', check: (s) => s.stats.sideDone >= 5, reward: { cash: 8000 } },
    { id: 'a_side25', name: 'Fiable', desc: 'Réussir 25 missions secondaires.', icon: '📚', check: (s) => s.stats.sideDone >= 25, reward: { cash: 150000 } },
    { id: 'a_stock', name: 'Trader', desc: 'Réaliser 10 000 € de plus-value boursière.', icon: '📈', check: (s) => s.stats.stockGains >= 10000, reward: { xp: 500 } },
    { id: 'a_loan', name: 'Effet de levier', desc: 'Contracter un prêt.', icon: '🏦', check: (s) => s.stats.loansTaken >= 1, reward: { xp: 60 } },
    { id: 'a_debtfree', name: 'Libre', desc: 'Rembourser intégralement un prêt.', icon: '🕊️', check: (s) => s.stats.loansRepaid >= 1, reward: { rep: 2 } },
    { id: 'a_upg50', name: 'Optimiseur', desc: 'Acheter 50 améliorations.', icon: '⚙️', check: (s) => UW.Prog.upgradeCount(s) >= 50, reward: { cash: 25000 } },
    { id: 'a_upg200', name: 'Perfectionniste', desc: 'Acheter 200 améliorations.', icon: '🛠️', check: (s) => UW.Prog.upgradeCount(s) >= 200, reward: { cash: 2000000 } },
    { id: 'a_year', name: 'Vétéran', desc: 'Survivre une année complète.', icon: '📅', check: (s) => s.day > 336, reward: { xp: 1000 } },
    { id: 'a_ngp', name: 'Éternel retour', desc: 'Commencer une New Game +.', icon: '♾️', check: (s) => s.ngPlus >= 1, reward: { cash: 5000 } },
  ];
})(window.UW);
