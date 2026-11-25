/* UNDERWORLD — petits boulots : métiers, offres dynamiques, rémunération, progression, réputation.
   Les mini-jeux (js/minigames.js) renvoient un résultat mesuré ; ce module calcule et applique les conséquences. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const J = (UW.Jobs = {});

  /* ---------- Métiers ---------- */
  // pay : salaire de base (€, indexé), energy : coût, minutes : durée de base, tips : part de pourboire, game : description du mini-jeu
  J.DEF = {
    livreur: { name: 'Livreur', icon: 'bike', color: '#389BFF', pay: 24, energy: 12, minutes: 90, tips: 0.25,
      desc: 'Colis à travers les quartiers. Choisissez vos itinéraires, gérez les imprévus, déposez les colis fragiles avec doigté.',
      game: 'Itinéraires, imprévus, dépose de précision' },
    chauffeur: { name: 'Chauffeur', icon: 'car', color: '#D6A84F', pay: 28, energy: 14, minutes: 100, tips: 0.55,
      desc: 'Des clients aux attentes différentes. Lisez-les, choisissez la route et l\'ambiance, réagissez aux dangers.',
      game: 'Lecture du client, route, réflexes de conduite' },
    manutention: { name: 'Manutentionnaire', icon: 'warehouse', color: '#90a4ae', pay: 25, energy: 16, minutes: 120, tips: 0.05,
      desc: 'Entrepôt des Docks. Rangez chaque caisse au bon emplacement, vite et sans erreur.',
      game: 'Rangement chronométré' },
    serveur: { name: 'Serveur', icon: 'cocktail', color: '#c77dff', pay: 20, energy: 12, minutes: 180, tips: 0.8,
      desc: 'Mémorisez les commandes de plusieurs tables, servez dans le bon ordre, calmez les impatients.',
      game: 'Mémoire et priorités' },
    ouvrier: { name: 'Ouvrier', icon: 'wrench', color: '#E8792F', pay: 32, energy: 18, minutes: 240, tips: 0.05,
      desc: 'Chantier en hauteur. Posez chaque rang de briques au millimètre : un mur de travers ne sera pas payé.',
      game: 'Précision et rythme' },
    nettoyeur: { name: 'Nettoyeur', icon: 'sparkle', color: '#36C98F', pay: 18, energy: 10, minutes: 90, tips: 0.15,
      desc: 'Bureaux, halls, façades. Le bon outil sur la bonne salissure, avant la fin du créneau.',
      game: 'Outils et rapidité' },
    vendeur: { name: 'Vendeur', icon: 'basket', color: '#4cc9f0', pay: 18, energy: 10, minutes: 180, tips: 0,
      desc: 'Boutique du Centre. Cernez chaque client, proposez le bon produit et le bon argument, tentez la vente additionnelle.',
      game: 'Lecture client et argumentaire' },
    coursier: { name: 'Coursier', icon: 'backpack', color: '#F05D68', pay: 25, energy: 12, minutes: 60, tips: 0.3,
      desc: 'Documents urgents. Traversez la ville à vélo en évitant les bouchons, montre en main.',
      game: 'Navigation sous chrono' },
  };
  J.ORDER = Object.keys(J.DEF);

  J.DIFF = {
    1: { name: 'Facile', mult: 1, lvl: 1 },
    2: { name: 'Confirmé', mult: 1.45, lvl: 3 },
    3: { name: 'Expert', mult: 2, lvl: 6 },
  };
  J.SPECIAL = {
    urgent: { name: 'Urgent', color: '#F05D68', icon: 'clock', mult: 1.6, xp: 1.3, jobs: ['livreur', 'coursier', 'chauffeur', 'manutention'] },
    vip: { name: 'Client VIP', color: '#D6A84F', icon: 'crown', mult: 1.4, tips: 2, rep: 40, xp: 1.4, jobs: ['chauffeur', 'serveur', 'vendeur'] },
    soiree: { name: 'Soirée privée', color: '#8154D8', icon: 'music', mult: 1.5, xp: 1.3, jobs: ['serveur', 'nettoyeur'] },
    exceptionnel: { name: 'Exceptionnel', color: '#E8792F', icon: 'star', mult: 1.8, lvl: 4, xp: 1.5, jobs: ['ouvrier', 'manutention', 'nettoyeur', 'livreur'] },
    contrat: { name: 'Contrat spécial', color: '#36C98F', icon: 'handshake', mult: 2.4, rep: 70, lvl: 5, xp: 2, jobs: J.ORDER },
  };
  /* ---------- Contrats procéduraux ----------
     Une offre = type de mission (mécanique propre) × contrainte × objectif secondaire. */
  J.VARIANTS = {
    livreur: [
      { id: 'express', name: 'Course express', game: 'livreur', lvl: 1, desc: 'Colis un par un : itinéraire, imprévus, dépose délicate.' },
      { id: 'tournee', name: 'Tournée planifiée', game: 'livreur_tournee', lvl: 1, mult: 1.15, min: 1.25, desc: 'Ordonnez vos arrêts sur la carte, gérez le carburant, les priorités et les colis fragiles.' },
    ],
    chauffeur: [
      { id: 'courses', name: 'Courses en ville', game: 'chauffeur', lvl: 1, desc: 'Plusieurs clients : lire leurs attentes, route, ambiance, réflexes.' },
      { id: 'vip', name: 'Conduite VIP', game: 'chauffeur_vip', lvl: 2, mult: 1.25, desc: 'Un long trajet au régulateur : limites de vitesse, radars, confort du passager.' },
    ],
    manutention: [
      { id: 'rangement', name: 'Rangement d\'entrepôt', game: 'manutention', lvl: 1, desc: 'Chaque caisse à son emplacement, sous chrono.' },
      { id: 'chargement', name: 'Chargement de camion', game: 'manutention_chargement', lvl: 1, mult: 1.1, desc: 'Formes, rotation, place limitée : faites tout tenir, urgences près des portes.' },
    ],
    serveur: [
      { id: 'salle', name: 'Service en salle', game: 'serveur', lvl: 1, desc: 'Tables simultanées, commandes avec options, combos de service parfait.' },
      { id: 'bar', name: 'Rush au bar', game: 'serveur_bar', lvl: 2, mult: 1.15, desc: 'Cocktails à la chaîne : recettes à retenir, file d\'attente, combos.' },
    ],
    ouvrier: [
      { id: 'mur', name: 'Maçonnerie', game: 'ouvrier', lvl: 1, desc: 'Monter un mur droit, rang après rang.' },
      { id: 'beton', name: 'Dosage du béton', game: 'ouvrier_beton', lvl: 1, mult: 1.05, desc: 'Lire la fiche technique et doser ciment, sable et eau avant que la toupie ne parte.' },
    ],
    nettoyeur: [
      { id: 'bureaux', name: 'Nettoyage de bureaux', game: 'nettoyeur', lvl: 1, desc: 'Le bon outil sur la bonne salissure.' },
      { id: 'tri', name: 'Tri après la fête', game: 'nettoyeur_tri', lvl: 1, desc: 'Le tapis accélère : verre, plastique, déchets… et objets perdus à rendre.' },
    ],
    vendeur: [
      { id: 'boutique', name: 'Vente en boutique', game: 'vendeur', lvl: 1, desc: 'Cerner chaque client, produit et argument, vente additionnelle.' },
      { id: 'b2b', name: 'Négociation B2B', game: 'vendeur_b2b', lvl: 2, mult: 1.3, desc: 'Un gros client professionnel : négociez le prix au plus juste sans le faire fuir.' },
    ],
    coursier: [
      { id: 'plis', name: 'Plis urgents', game: 'coursier', lvl: 1, desc: 'Traverser la ville montre en main.' },
      { id: 'relais', name: 'Relais de plis', game: 'coursier', lvl: 2, mult: 1.2, flags: { relais: true }, desc: 'Récupérer chaque pli avant de le livrer, deux à la fois maximum.' },
      { id: 'nuit', name: 'Course de nuit', game: 'coursier', lvl: 1, mult: 1.15, flags: { fog: true }, desc: 'Visibilité réduite : vous ne voyez que les rues autour de vous.' },
    ],
  };
  J.TWISTS = {
    pluie: { name: 'Sous la pluie', icon: 'wind', color: '#389BFF', mult: 1.15, aid: 0.88, events: 1.6, desc: 'Chronos plus courts, imprévus plus fréquents.', jobs: ['livreur', 'chauffeur', 'coursier', 'ouvrier'] },
    pointe: { name: 'Heure de pointe', icon: 'users', color: '#E8792F', mult: 1.25, vol: 1.3, desc: '+30 % de volume à traiter.', jobs: ['livreur', 'manutention', 'serveur', 'nettoyeur', 'vendeur', 'coursier'] },
    exigeant: { name: 'Client exigeant', icon: 'crown', color: '#D6A84F', mult: 1.1, tips: 1.6, perf: 0.7, desc: 'Pourboires ×1,6, mais bonus de performance seulement au-delà de 70 %.', jobs: ['chauffeur', 'serveur', 'vendeur', 'livreur'] },
    inspection: { name: 'Inspection surprise', icon: 'eye', color: '#8154D8', mult: 1, errx: 2, desc: 'Chaque dégât coûte double ; prime de 25 % si aucune erreur.', jobs: J.ORDER },
    stagiaire: { name: 'Avec un stagiaire', icon: 'idcard', color: '#36C98F', mult: 0.85, aid: 1.15, desc: 'Plus de marge de temps, mais salaire partagé.', jobs: J.ORDER },
    nuit: { name: 'De nuit', icon: 'eye', color: '#5d7fa8', mult: 1.2, flags: { fog: true, night: true }, desc: 'Majoration de nuit, visibilité réduite.', jobs: ['coursier', 'chauffeur', 'livreur'] },
  };
  J.OBJS = [
    { id: 'zero', text: 'Aucune erreur', test: (r) => (r.errors || 0) === 0 },
    { id: 'rapide', text: 'Rapidité d\'au moins 60 %', test: (r) => (r.speed || 0) >= 0.6 },
    { id: 'excellence', text: 'Note S (92 % ou plus)', test: (r) => (r.score || 0) >= 0.92 },
    { id: 'combo', text: 'Combo de service ×4', games: ['serveur', 'serveur_bar'], test: (r) => (r.combo || 0) >= 4 },
    { id: 'carburant', text: 'Finir avec 25 % de carburant', games: ['livreur_tournee'], test: (r) => (r.fuelLeft || 0) >= 0.25 },
    { id: 'priorites', text: 'Toutes les priorités à l\'heure', games: ['livreur_tournee'], test: (r) => r.prioOk === true },
    { id: 'remplissage', text: 'Remplir le camion à 85 %', games: ['manutention_chargement'], test: (r) => (r.fill || 0) >= 0.85 },
    { id: 'etoiles', text: 'Moyenne de 4,5 étoiles', games: ['chauffeur'], test: (r) => (r.stars || 0) >= 4.5 },
    { id: 'confort', text: 'Confort du passager ≥ 80 %', games: ['chauffeur_vip'], test: (r) => (r.comfort || 0) >= 0.8 },
    { id: 'radars', text: 'Aucun flash radar', games: ['chauffeur_vip'], test: (r) => (r.flashes || 0) === 0 },
    { id: 'precision', text: 'Précision moyenne de 90 %', games: ['ouvrier', 'ouvrier_beton'], test: (r) => (r.precision || 0) >= 0.9 },
    { id: 'objets', text: 'Rendre tous les objets perdus', games: ['nettoyeur_tri'], test: (r) => r.lostOk === true },
    { id: 'marge', text: 'Vendre à 90 % du plafond du client', games: ['vendeur_b2b'], test: (r) => (r.margin || 0) >= 0.9 },
    { id: 'upsell', text: 'Deux ventes additionnelles', games: ['vendeur'], test: (r) => (r.upsells || 0) >= 2 },
  ];
  J.variant = (o) => (J.VARIANTS[o.job] || []).find((v) => v.id === o.variant) || J.VARIANTS[o.job][0];
  J.twist = (o) => (o.twist ? J.TWISTS[o.twist] : null);
  J.obj = (o) => J.OBJS.find((x) => x.id === o.obj) || null;

  const TITLES = {
    livreur: ['Tournée de colis', 'Colis de quartier', 'Livraisons du midi', 'Tournée des commerces'],
    chauffeur: ['Courses en ville', 'Service de nuit', 'Navettes gare–centre', 'Tournée des clubs'],
    manutention: ['Arrivage de conteneurs', 'Inventaire express', 'Réception de palettes', 'Rangement de réserve'],
    serveur: ['Service du midi', 'Brasserie bondée', 'Terrasse du Vieux Port', 'Rush du dîner'],
    ouvrier: ['Mur de clôture', 'Façade d\'immeuble', 'Extension de garage', 'Mur porteur'],
    nettoyeur: ['Bureaux du Centre', 'Hall d\'immeuble', 'Après-soirée', 'Cage d\'escalier'],
    vendeur: ['Boutique high-tech', 'Magasin de sport', 'Grand magasin', 'Boutique de luxe'],
    coursier: ['Plis juridiques', 'Documents bancaires', 'Contrat à signer', 'Dossier médical'],
  };
  const SPECIAL_TITLES = {
    urgent: 'Livraison urgente', vip: 'Client VIP', soiree: 'Soirée privée', exceptionnel: 'Mission exceptionnelle', contrat: 'Contrat spécial',
  };
  const CLIENTS = ['Restaurant Le Diplomate', 'Cabinet Marchetti', 'Hôtel Aurore', 'Clinique Belle-Rive', 'Galeries Sombre', 'Club Néon', 'Bureau Nova', 'Studio Campus', 'Famille Lefèvre', 'Brasserie du Port'];

  /* ---------- État ---------- */
  J.ensure = function (s) {
    if (!s.jobs) s.jobs = { stats: {}, offers: [], offersDay: 0, history: [], prime: null, total: 0, today: { day: 0, count: 0, earned: 0 } };
    for (const id of J.ORDER) if (!s.jobs.stats[id]) s.jobs.stats[id] = { level: 1, xp: 0, rep: 20, done: 0, failed: 0, earned: 0, best: 0 };
    if (s.jobs.today.day !== s.day) s.jobs.today = { day: s.day, count: 0, earned: 0 };
    if (s.jobs.offersDay !== s.day) J.refresh(s);
    return s.jobs;
  };
  J.st = (s, id) => J.ensure(s).stats[id];
  /** Mission interrompue (fermeture de l'onglet, rechargement) : l'offre et l'énergie sont restituées. */
  J.recover = function (s) {
    const o = s.jobs && s.jobs.active;
    if (!o) return;
    s.player.energy = Math.min(UW.Mods.maxEnergy(s), s.player.energy + (o.energySpent || 0));
    delete o.energySpent;
    if (o.day === s.day) s.jobs.offers.unshift(o);
    s.jobs.active = null;
  };
  J.need = (l) => Math.round(80 * Math.pow(l, 1.45));
  J.MAX = 10;
  J.repLabel = (r) => (r >= 85 ? 'Légende' : r >= 70 ? 'Réputé' : r >= 40 ? 'Fiable' : r >= 20 ? 'Inconnu' : 'Douteux');
  J.PERKS = [[2, '+10 % de salaire par niveau'], [3, 'Missions « Confirmé »'], [4, 'Missions exceptionnelles'], [5, '−1 énergie par mission, contrats spéciaux'],
    [6, 'Missions « Expert »'], [8, '+20 % de pourboires (habitués)'], [10, '−2 énergie par mission : maître du métier']];
  J.aid = (lvl) => 1 + 0.04 * (lvl - 1); // marge supplémentaire dans les mini-jeux

  J.primeMult = (s, job) => { const p = s.jobs && s.jobs.prime; return p && p.job === job && p.until >= s.day ? p.mult : 1; };

  /* ---------- Offres ---------- */
  J.makeOffer = function (s, job, diff, special) {
    const def = J.DEF[job];
    const sp = special ? J.SPECIAL[special] : null;
    const o = {
      id: U.uid('job'), job, diff, special: special || null, day: s.day,
      title: sp ? `${SPECIAL_TITLES[special]} · ${def.name.toLowerCase()}` : U.pick(TITLES[job]),
      client: U.pick(CLIENTS),
      minLvl: Math.max(J.DIFF[diff].lvl, sp && sp.lvl ? sp.lvl : 1), minRep: sp && sp.rep ? sp.rep : 0,
    };
    const lvl = s.jobs && s.jobs.stats[job] ? s.jobs.stats[job].level : 1;
    const vars = J.VARIANTS[job].filter((v) => v.lvl <= lvl + 1);
    const v = U.pick(vars);
    o.variant = v.id;
    if (v.lvl > o.minLvl) o.minLvl = v.lvl;
    if (!sp || sp.name !== 'Contrat spécial') o.title = sp ? `${SPECIAL_TITLES[special]} · ${v.name.toLowerCase()}` : v.name;
    if (Math.random() < 0.3 + diff * 0.12) {
      const tw = Object.keys(J.TWISTS).filter((k) => J.TWISTS[k].jobs.includes(job));
      if (tw.length) o.twist = U.pick(tw);
    }
    const objs = J.OBJS.filter((x) => !x.games || x.games.includes(v.game));
    const specific = objs.filter((x) => x.games);
    o.obj = (specific.length && Math.random() < 0.65 ? U.pick(specific) : U.pick(objs.filter((x) => !x.games))).id;
    const tw = J.twist(o);
    o.basePay = Math.round(def.pay * J.DIFF[diff].mult * (sp ? sp.mult : 1) * (v.mult || 1) * (tw ? tw.mult : 1) * U.rfloat(0.92, 1.1) * s.eco.pi);
    return o;
  };
  J.refresh = function (s) {
    const jb = s.jobs;
    jb.offersDay = s.day;
    const out = [];
    for (const job of J.ORDER) {
      const lvl = jb.stats[job] ? jb.stats[job].level : 1;
      const maxD = lvl >= 6 ? 3 : lvl >= 3 ? 2 : 1;
      out.push(J.makeOffer(s, job, maxD));
      // seconde offre : soit un niveau inférieur, soit un aperçu verrouillé du palier suivant
      out.push(J.makeOffer(s, job, maxD < 3 && Math.random() < 0.5 ? maxD + 1 : U.rint(1, maxD)));
    }
    // offres spéciales du jour
    const nSpecial = U.rint(2, 3);
    // au moins une offre spéciale réellement accessible, les autres servent d'objectif
    const reachable = (sp, job) => { const d = J.SPECIAL[sp], st = jb.stats[job]; return (!d.lvl || st.level >= d.lvl) && (!d.rep || st.rep >= d.rep); };
    const pairs = U.shuffle(Object.keys(J.SPECIAL).flatMap((sp) => J.SPECIAL[sp].jobs.map((job) => [sp, job])));
    const picks = [];
    const firstOk = pairs.find(([sp, job]) => reachable(sp, job));
    if (firstOk) picks.push(firstOk);
    for (const pr of pairs) { if (picks.length >= nSpecial) break; if (!picks.some((x) => x[0] === pr[0])) picks.push(pr); }
    for (const [sp, job] of picks) {
      const lvl = jb.stats[job] ? jb.stats[job].level : 1;
      out.push(J.makeOffer(s, job, U.clamp(lvl >= 6 ? 3 : lvl >= 3 ? 2 : 1, 1, 3), sp));
    }
    jb.offers = out;
    // prime temporaire sur un métier
    if ((!jb.prime || jb.prime.until < s.day) && Math.random() < 0.25) {
      const job = U.pick(J.ORDER);
      jb.prime = { job, mult: U.pick([1.25, 1.3, 1.4]), until: s.day + U.rint(3, 6) };
      UW.State.news(s, `Pénurie de main-d'œuvre : prime de ${Math.round((jb.prime.mult - 1) * 100)} % pour les ${J.DEF[job].name.toLowerCase()}s jusqu'au jour ${jb.prime.until}.`);
    }
  };

  J.energyCost = function (s, o) {
    const lvl = J.st(s, o.job).level;
    return Math.max(5, Math.round(J.DEF[o.job].energy * (1 + (o.diff - 1) * 0.2)) - (lvl >= 5 ? 1 : 0) - (lvl >= 10 ? 2 : 0));
  };
  J.salary = function (s, o) {
    const lvl = J.st(s, o.job).level;
    return o.basePay * (1 + 0.1 * (lvl - 1)) * (1 + UW.Mods.get(s, 'hustle')) * J.primeMult(s, o.job);
  };
  /** Fourchette affichée sur la carte : salaire seul → maximum théorique. */
  J.range = function (s, o) {
    const b = J.salary(s, o);
    const st = J.st(s, o.job);
    const tipMax = b * J.DEF[o.job].tips * (0.5 + st.rep / 100) * (1 + s.player.skills.charisme * 0.05) * (o.special === 'vip' ? 2 : 1) * (st.level >= 8 ? 1.2 : 1);
    const tw = J.twist(o);
    return [b, b * 1.75 + tipMax * (tw && tw.tips ? tw.tips : 1) + b * 0.35 + (o.job === 'vendeur' ? b * 0.8 : 0)];
  };
  J.estMinutes = (o) => Math.round(J.DEF[o.job].minutes * (0.8 + o.diff * 0.2) * (J.variant(o).min || 1));

  J.canStart = function (s, o) {
    if (!o) return 'Offre expirée.';
    const st = J.st(s, o.job);
    if (st.level < o.minLvl) return `Niveau ${o.minLvl} de ${J.DEF[o.job].name.toLowerCase()} requis.`;
    if (st.rep < o.minRep) return `Réputation ${o.minRep} requise dans ce métier.`;
    if (s.player.energy < J.energyCost(s, o)) return `Énergie insuffisante (${J.energyCost(s, o)}).`;
    return null;
  };

  /** Prélève l'énergie et réserve l'offre. Renvoie l'offre ou un message d'erreur. */
  J.begin = function (s, offerId) {
    J.ensure(s);
    const o = s.jobs.offers.find((x) => x.id === offerId);
    const err = J.canStart(s, o);
    if (err) return err;
    s.player.energy -= J.energyCost(s, o);
    o.energySpent = J.energyCost(s, o);
    s.jobs.offers = s.jobs.offers.filter((x) => x !== o);
    s.jobs.active = o;
    return o;
  };

  /* ---------- Résultat ---------- */
  /**
   * res : { score 0..1, speed 0..1, tip 0..1, damage €, commission €, minutes, fail, abandon, metrics:{label:valeur 0..1}, notes:[] }
   */
  J.complete = function (s, o, res) {
    const def = J.DEF[o.job];
    const st = J.st(s, o.job);
    const sp = o.special ? J.SPECIAL[o.special] : null;
    const pi = s.eco.pi;
    const score = U.clamp(res.score || 0, 0, 1);
    const speed = U.clamp(res.speed || 0, 0, 1);
    const fail = !!res.fail || !!res.abandon || score < 0.3;
    const b = J.salary(s, o);
    const lines = [];
    let salary, perf = 0, quick = 0, tip = 0, commission = 0, penalty = 0;
    if (res.abandon) salary = 0;
    else if (fail) salary = b * score;
    else salary = b;
    const tw = J.twist(o);
    const ob = J.obj(o);
    const objOk = !fail && ob ? !!ob.test(Object.assign({ score, speed }, res)) : false;
    let objBonus = 0, inspBonus = 0;
    if (!fail) {
      const pth = tw && tw.perf ? tw.perf : 0.5;
      perf = b * 0.5 * U.clamp((score - pth) / (1 - pth), 0, 1);
      quick = b * 0.25 * speed;
      tip = b * def.tips * U.clamp(res.tip ?? score, 0, 1) * (0.5 + st.rep / 100) * (1 + s.player.skills.charisme * 0.05) * (sp && sp.tips ? sp.tips : 1) * (st.level >= 8 ? 1.2 : 1);
      commission = (res.commission || 0) * pi * (1 + 0.1 * (st.level - 1));
      if (tw && tw.tips) tip *= tw.tips;
      if (objOk) objBonus = b * 0.35;
      if (tw && tw.errx && !(res.errors > 0)) inspBonus = b * 0.25;
    }
    if (tw && tw.errx) res.damage = (res.damage || 0) * tw.errx;
    if (fail) penalty += b * (res.abandon ? 0.15 : 0.2);
    penalty += (res.damage || 0) * pi;
    const r2 = (v) => Math.round(v);
    salary = r2(salary); perf = r2(perf); quick = r2(quick); tip = r2(tip); commission = r2(commission); penalty = r2(penalty); objBonus = r2(objBonus); inspBonus = r2(inspBonus);
    lines.push(['Salaire', salary]);
    if (perf) lines.push(['Bonus de performance', perf]);
    if (quick) lines.push(['Bonus rapidité', quick]);
    if (tip) lines.push(['Pourboires', tip]);
    if (commission) lines.push(['Commissions', commission]);
    if (objBonus) lines.push([`Objectif : ${ob.text}`, objBonus]);
    if (inspBonus) lines.push(['Prime d\'inspection (zéro erreur)', inspBonus]);
    if (penalty) lines.push([fail ? 'Pénalité d\'échec' + (res.damage ? ' et dégâts' : '') : 'Dégâts et retenues', -penalty]);
    const gross = salary + perf + quick + tip + commission + objBonus + inspBonus;
    const total = gross - penalty;
    if (gross > 0) UW.Eco.earn(s, gross, 'hustle');
    if (penalty > 0) UW.Eco.pay(s, penalty, 'other');

    // expérience et réputation
    const xpMult = sp ? sp.xp : 1;
    const jobXp = Math.round((res.abandon ? 0 : 22 * o.diff * (0.4 + score)) * xpMult * (objOk ? 1.4 : 1) * (UW.Goals ? 1 + UW.Goals.pathBonus(s, 'jobxp') : 1));
    const playerXp = Math.round((res.abandon ? 0 : 5 * o.diff * (0.5 + score)) * xpMult);
    let repDelta = res.abandon ? -6 : fail ? -7 : score >= 0.85 ? 4 : score >= 0.65 ? 2 : score >= 0.45 ? 0 : -3;
    if (sp && (o.special === 'vip' || o.special === 'contrat')) repDelta *= 2;
    const repBefore = st.rep;
    st.rep = U.clamp(st.rep + repDelta, 0, 100);
    const lvlBefore = st.level;
    st.xp += jobXp;
    while (st.level < J.MAX && st.xp >= J.need(st.level)) { st.xp -= J.need(st.level); st.level++; }
    if (st.level >= J.MAX) st.xp = Math.min(st.xp, J.need(J.MAX));
    UW.Prog.addXP(s, playerXp);
    if (fail) st.failed++; else st.done++;
    st.earned += total;
    st.best = Math.max(st.best, Math.round(score * 100));
    s.stats.hustles++;
    s.jobs.total += total;
    s.jobs.today.count++;
    s.jobs.today.earned += total;

    const minutes = Math.round(res.minutes || J.estMinutes(o) * (1.15 - 0.3 * speed));
    const grade = res.abandon ? '—' : fail ? 'E' : score >= 0.92 ? 'S' : score >= 0.8 ? 'A' : score >= 0.65 ? 'B' : score >= 0.45 ? 'C' : 'D';
    const report = {
      id: o.id, day: s.day, job: o.job, title: o.title, diff: o.diff, special: o.special, score, speed, grade, fail, abandon: !!res.abandon,
      lines, total, energy: o.energySpent || 0, minutes, jobXp, playerXp, repDelta: st.rep - repBefore, rep: st.rep,
      lvlBefore, lvlAfter: st.level, objText: ob ? ob.text : null, objOk, variantName: J.variant(o).name, twistName: tw ? tw.name : null, xpNow: st.xp, xpNeed: J.need(st.level), metrics: res.metrics || {}, notes: res.notes || [],
    };
    s.jobs.stats[o.job].objDone = (s.jobs.stats[o.job].objDone || 0) + (objOk ? 1 : 0);
    if (objOk) s.stats.jobObjectives = (s.stats.jobObjectives || 0) + 1;
    if (grade === 'S') s.stats.jobS = (s.stats.jobS || 0) + 1;
    if ((res.combo || 0) > (s.stats.bestCombo || 0)) { s.stats.bestCombo = res.combo; s.stats.bestComboDay = s.day; }
    if (o.variant === 'tournee' && grade === 'S' && !(res.errors > 0)) s.stats.perfectTours = (s.stats.perfectTours || 0) + 1;
    if (o.special) s.stats.jobSpecial = (s.stats.jobSpecial || 0) + 1;
    s.jobs.history.unshift({ day: s.day, job: o.job, variant: o.variant, twist: o.twist || null, objOk, title: o.title, diff: o.diff, special: o.special, grade, score: Math.round(score * 100), total, energy: report.energy, minutes, fail });
    if (s.jobs.history.length > 60) s.jobs.history.length = 60;
    s.jobs.active = null;
    if (st.level > lvlBefore) UW.State.log(s, `${def.name} : niveau ${st.level} atteint.`, 'good');
    UW.State.log(s, `${def.name} — ${o.title} : ${grade === '—' ? 'abandon' : 'note ' + grade}, ${U.signed(total)}.`, fail ? 'bad' : 'good');
    UW.Prog.checkAchievements(s);
    UW.Missions.checkMain(s);
    return report;
  };
})(window.UW);
