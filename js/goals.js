/* UNDERWORLD — Ambitions : voies de progression, objectifs court / moyen / long terme, défis hebdomadaires,
   titres exclusifs et succès cachés. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const Go = (UW.Goals = {});
  const nw = (s) => UW.Eco.netWorth(s);
  const st = (s, k) => s.stats[k] || 0;

  /* ---------- Voies : chaque voie a ses forces, ses faiblesses et sa propre chaîne d'objectifs ---------- */
  Go.PATHS = {
    travailleur: { name: 'Le Travailleur', icon: 'briefcase', color: '#389BFF', tagline: 'Partir de rien, à la sueur du front.',
      bonus: { hustle: 0.2, jobxp: 0.3, energy: 15 }, malus: { rev_all: -0.04 }, pros: ['+20 % de gains de petits boulots', '+30 % d\'XP de métier', '+15 énergie max'], cons: ['−4 % de revenus d\'entreprise'],
      chain: ['jobs_lvl5', 'jobs_obj10', 'jobs_master', 'biz_first_from_jobs', 'jobs_legend'] },
    batisseur: { name: 'Le Bâtisseur', icon: 'estate', color: '#D6A84F', tagline: 'La pierre ne ment jamais.',
      bonus: { rent: 0.12, value: 0.06, buy: 0.04 }, malus: { rev_all: -0.05 }, pros: ['+12 % de loyers', '+6 % de valeur immobilière', '−4 % sur les achats'], cons: ['−5 % de revenus d\'entreprise'],
      chain: ['prop_3', 'prop_district', 'prop_10', 'prop_value', 'monument'] },
    innovateur: { name: 'L\'Innovateur', icon: 'cpu', color: '#4cc9f0', tagline: 'Le futur appartient à ceux qui le codent.',
      bonus: { rev_tech: 0.15, rev_services: 0.1, xp: 0.1 }, malus: { rent: -0.08 }, pros: ['+15 % revenus tech', '+10 % revenus services', '+10 % d\'XP'], cons: ['−8 % de loyers'],
      chain: ['cat_services', 'tech_first', 'tech_3', 'upg_60', 'tech_empire'] },
    influent: { name: 'L\'Influent', icon: 'influence', color: '#8154D8', tagline: 'Le pouvoir est une affaire de relations.',
      bonus: { influence_gain: 0.25, rep_gain: 0.15, loyalty: 8 }, malus: { cost_fixed: -0.05 }, pros: ['+25 % d\'influence', '+15 % de réputation', '+8 loyauté cible des PNJ'], cons: ['+5 % de charges fixes'],
      chain: ['team_3', 'gala_1', 'inf_30', 'team_loyal', 'inf_80'] },
    ombre: { name: 'L\'Ombre', icon: 'mask', color: '#F05D68', tagline: 'Là où la loi s\'arrête, les affaires commencent.',
      bonus: { rev_shady: 0.25, heat_gain: 0.15, sabotage: 0.1 }, malus: { rep_gain: -0.2 }, pros: ['+25 % revenus louches', '−15 % de chaleur reçue', '+10 % de réussite en sabotage'], cons: ['−20 % de gains de réputation'],
      chain: ['shady_1', 'sabotage_3', 'shady_3', 'kill_rival', 'shadow_king'] },
  };
  Go.pathBonus = function (s, key) {
    const p = s.goals && s.goals.path && Go.PATHS[s.goals.path];
    if (!p) return 0;
    return (p.bonus[key] || 0) + (p.malus[key] || 0);
  };

  /* ---------- Objectifs ---------- */
  const R = (tier, s) => ({ short: { cash: 500 * s.eco.pi, xp: 150 }, medium: { cash: 8000 * s.eco.pi, xp: 1500, rep: 2 }, long: { cash: 90000 * s.eco.pi, xp: 8000, inf: 3 }, path: { cash: 3000 * s.eco.pi, xp: 1000, rep: 1 } }[tier]);
  const count = (arr, f) => arr.filter(f).length;
  const maxJobLvl = (s) => (s.jobs ? Math.max(...Object.values(s.jobs.stats).map((x) => x.level)) : 1);
  const byDistrict = (arr) => { const m = {}; arr.forEach((x) => (m[x.district] = (m[x.district] || 0) + 1)); return m; };
  const catCount = (s) => { const m = {}; s.businesses.forEach((b) => { const c = D.BTYPES[b.type].cat; m[c] = (m[c] || 0) + 1; }); return m; };
  Go.DEFS = [
    // ——— court terme
    { id: 'cash_1k', tier: 'short', title: 'Premiers 1 000 €', desc: 'Avoir 1 000 € en poche.', prog: (s) => s.player.cash / 1000 },
    { id: 'home_own', tier: 'short', title: 'Un vrai chez-soi', desc: 'Habiter un bien qui vous appartient.', prog: (s) => (s.player.home ? 1 : 0), req: (s) => nw(s) > 15000 },
    { id: 'job_lvl3', tier: 'short', title: 'Monter en grade', desc: 'Atteindre le niveau 3 dans un métier.', prog: (s) => maxJobLvl(s) / 3 },
    { id: 'job_special', tier: 'short', title: 'Mission d\'exception', desc: 'Réussir une offre spéciale (urgent, VIP, soirée…).', prog: (s) => st(s, 'jobSpecial') },
    { id: 'job_obj3', tier: 'short', title: 'Le souci du détail', desc: 'Réussir 3 objectifs secondaires de mission.', prog: (s) => st(s, 'jobObjectives') / 3 },
    { id: 'job_S3', tier: 'short', title: 'Travail d\'orfèvre', desc: 'Obtenir 3 notes S en petit boulot.', prog: (s) => st(s, 'jobS') / 3 },
    { id: 'biz_2', tier: 'short', title: 'Deux affaires', desc: 'Posséder 2 entreprises.', prog: (s) => s.businesses.length / 2, req: (s) => s.businesses.length >= 1 },
    { id: 'recruit_1', tier: 'short', title: 'Premier lieutenant', desc: 'Recruter un membre du réseau.', prog: (s) => st(s, 'recruits') },
    { id: 'rep_15', tier: 'short', title: 'Un nom qui circule', desc: 'Atteindre 15 de réputation.', prog: (s) => s.player.rep / 15 },
    { id: 'auction_1', tier: 'short', title: 'Adjugé !', desc: 'Remporter une enchère.', prog: (s) => st(s, 'auctionsWon'), req: (s) => s.player.level >= 4 },
    { id: 'nego_1', tier: 'short', title: 'Dur en affaires', desc: 'Conclure une négociation.', prog: (s) => st(s, 'negotiations') },
    { id: 'weekly_1', tier: 'short', title: 'Relever le défi', desc: 'Réussir un défi hebdomadaire.', prog: (s) => st(s, 'weeklyDone') },
    { id: 'stocks_1k', tier: 'short', title: 'Boursicoteur', desc: 'Détenir 1 000 € d\'actions.', prog: (s) => UW.Eco.stockValue(s) / (1000 * s.eco.pi), req: (s) => nw(s) > 5000 },
    // ——— moyen terme
    { id: 'biz_5', tier: 'medium', title: 'Petit empire', desc: 'Posséder 5 entreprises.', prog: (s) => s.businesses.length / 5 },
    { id: 'prop_district', tier: 'medium', title: 'Propriétaire du coin', desc: 'Posséder 3 biens dans un même quartier.', prog: (s) => Math.max(0, ...Object.values(byDistrict(s.properties))) / 3 },
    { id: 'team_4', tier: 'medium', title: 'Une vraie équipe', desc: 'Avoir 4 membres dans le réseau.', prog: (s) => count(s.npcs, (n) => n.hired) / 4 },
    { id: 'rep_40', tier: 'medium', title: 'Notable', desc: 'Atteindre 40 de réputation.', prog: (s) => s.player.rep / 40 },
    { id: 'beat_2', tier: 'medium', title: 'Grimper l\'échelle', desc: 'Dépasser 2 organisations rivales au classement.', prog: (s) => (UW.Rivals.leaderboard(s).length - UW.Rivals.rank(s)) / 2 },
    { id: 'cats_3', tier: 'medium', title: 'Diversifié', desc: 'Être présent dans 3 secteurs d\'activité.', prog: (s) => Object.keys(catCount(s)).length / 3 },
    { id: 'month_20k', tier: 'medium', title: 'Mois en or', desc: 'Réaliser 20 000 € de bénéfice sur un mois.', prog: (s) => (s.ledger.lastMonth ? UW.Eco.net(s.ledger.lastMonth) : 0) / (20000 * s.eco.pi) },
    { id: 'job_lvl6', tier: 'medium', title: 'Expert du métier', desc: 'Atteindre le niveau 6 dans un métier.', prog: (s) => maxJobLvl(s) / 6 },
    { id: 'opps_2', tier: 'medium', title: 'Saisir sa chance', desc: 'Conclure 2 opportunités rares.', prog: (s) => st(s, 'oppsDone') / 2 },
    { id: 'tender_1', tier: 'medium', title: 'Marché public', desc: 'Remporter un appel d\'offres.', prog: (s) => st(s, 'tendersWon'), req: (s) => s.player.level >= 6 },
    { id: 'dom_1', tier: 'medium', title: 'Maître du quartier', desc: 'Contrôler plus de 50 % d\'un quartier.', prog: (s) => UW.Rivals.dominated(s).length },
    // ——— long terme
    { id: 'dom_3', tier: 'long', title: 'Seigneur de la ville', desc: 'Contrôler 3 quartiers.', prog: (s) => UW.Rivals.dominated(s).length / 3 },
    { id: 'estate_empire', tier: 'long', title: 'Empire immobilier', desc: '15 biens pour 5 M€ de valeur.', prog: (s) => Math.min(s.properties.length / 15, UW.Eco.estateValue(s) / (5e6 * s.eco.pi)) },
    { id: 'influent', tier: 'long', title: 'L\'homme de l\'ombre du maire', desc: 'Réputation et influence à 80.', prog: (s) => Math.min(s.player.rep, s.player.inf) / 80 },
    { id: 'sectors', tier: 'long', title: 'Conglomérat', desc: '4 entreprises dans 3 secteurs différents.', prog: (s) => Object.values(catCount(s)).filter((v) => v >= 4).length / 3 },
    { id: 'exclusive', tier: 'long', title: 'Le cercle fermé', desc: 'Conclure 5 opportunités rares.', prog: (s) => st(s, 'oppsDone') / 5 },
    { id: 'number_one', tier: 'long', title: 'Numéro un', desc: 'Prendre la tête du classement.', prog: (s) => (UW.Rivals.rank(s) === 1 ? 1 : 1 / UW.Rivals.rank(s)) },
    { id: 'masters', tier: 'long', title: 'Touche-à-tout de génie', desc: '3 métiers au niveau 10.', prog: (s) => (s.jobs ? Object.values(s.jobs.stats).filter((x) => x.level >= 10).length / 3 : 0) },
    { id: 'nw_100m', tier: 'long', title: 'Cent millions', desc: 'Atteindre 100 M€ de patrimoine.', prog: (s) => nw(s) / 1e8 },
    // ——— objectifs de voie (chaînes)
    { id: 'jobs_lvl5', tier: 'path', title: 'Ouvrier modèle', desc: 'Un métier au niveau 5.', prog: (s) => maxJobLvl(s) / 5 },
    { id: 'jobs_obj10', tier: 'path', title: 'Perfectionniste', desc: '10 objectifs secondaires réussis.', prog: (s) => st(s, 'jobObjectives') / 10 },
    { id: 'jobs_master', tier: 'path', title: 'Maître artisan', desc: 'Un métier au niveau 10.', prog: (s) => maxJobLvl(s) / 10 },
    { id: 'biz_first_from_jobs', tier: 'path', title: 'De l\'atelier au bureau', desc: '5 000 € gagnés en petits boulots et 3 entreprises.', prog: (s) => Math.min((s.jobs ? s.jobs.total : 0) / 5000, s.businesses.length / 3) },
    { id: 'jobs_legend', tier: 'path', title: 'Légende des rues', desc: '25 notes S.', prog: (s) => st(s, 'jobS') / 25 },
    { id: 'prop_3', tier: 'path', title: 'Premiers murs', desc: 'Posséder 3 biens.', prog: (s) => s.properties.length / 3 },
    { id: 'prop_10', tier: 'path', title: 'Rentier', desc: 'Posséder 10 biens.', prog: (s) => s.properties.length / 10 },
    { id: 'prop_value', tier: 'path', title: 'Patrimoine de pierre', desc: '2 M€ d\'immobilier.', prog: (s) => UW.Eco.estateValue(s) / (2e6 * s.eco.pi) },
    { id: 'monument', tier: 'path', title: 'Un monument à son nom', desc: 'Posséder un bâtiment historique.', prog: (s) => (s.properties.some((p) => p.type === 'monument') ? 1 : 0) },
    { id: 'cat_services', tier: 'path', title: 'Au service du client', desc: 'Posséder une entreprise de services.', prog: (s) => (s.businesses.some((b) => D.BTYPES[b.type].cat === 'services') ? 1 : 0) },
    { id: 'tech_first', tier: 'path', title: 'Start-up', desc: 'Ouvrir un studio tech.', prog: (s) => (s.businesses.some((b) => b.type === 'tech') ? 1 : 0) },
    { id: 'tech_3', tier: 'path', title: 'Pôle numérique', desc: '3 entreprises tech ou services.', prog: (s) => s.businesses.filter((b) => ['tech', 'services'].includes(D.BTYPES[b.type].cat)).length / 3 },
    { id: 'upg_60', tier: 'path', title: 'R&D intensive', desc: '60 améliorations.', prog: (s) => UW.Prog.upgradeCount(s) / 60 },
    { id: 'tech_empire', tier: 'path', title: 'Licorne', desc: '5 studios tech ou cliniques.', prog: (s) => s.businesses.filter((b) => ['tech', 'clinique'].includes(b.type)).length / 5 },
    { id: 'team_3', tier: 'path', title: 'Premier cercle', desc: '3 membres dans le réseau.', prog: (s) => count(s.npcs, (n) => n.hired) / 3 },
    { id: 'gala_1', tier: 'path', title: 'Mondanités', desc: 'Participer à un gala.', prog: (s) => st(s, 'galas') },
    { id: 'inf_30', tier: 'path', title: 'Oreille du conseil', desc: 'Influence 30.', prog: (s) => s.player.inf / 30 },
    { id: 'team_loyal', tier: 'path', title: 'Garde rapprochée', desc: '4 membres à 80 de loyauté.', prog: (s) => count(s.npcs, (n) => n.hired && n.loyalty >= 80) / 4 },
    { id: 'inf_80', tier: 'path', title: 'Faiseur de rois', desc: 'Influence 80.', prog: (s) => s.player.inf / 80 },
    { id: 'shady_1', tier: 'path', title: 'Arrière-boutique', desc: 'Ouvrir une activité louche.', prog: (s) => (s.businesses.some((b) => D.BTYPES[b.type].cat === 'shady') ? 1 : 0) },
    { id: 'sabotage_3', tier: 'path', title: 'Coups tordus', desc: '3 sabotages réussis.', prog: (s) => st(s, 'sabotageWins') / 3 },
    { id: 'shady_3', tier: 'path', title: 'Réseau parallèle', desc: '3 activités louches.', prog: (s) => s.businesses.filter((b) => D.BTYPES[b.type].cat === 'shady').length / 3 },
    { id: 'kill_rival', tier: 'path', title: 'Faire tomber un clan', desc: 'Éliminer une organisation rivale.', prog: (s) => (s.rivals.some((r) => !r.alive) ? 1 : 0) },
    { id: 'shadow_king', tier: 'path', title: 'Roi de l\'ombre', desc: '1 M€ de revenus louches cumulés… ou 5 activités louches.', prog: (s) => s.businesses.filter((b) => D.BTYPES[b.type].cat === 'shady').length / 5 },
  ];
  Go.def = (id) => Go.DEFS.find((d) => d.id === id);
  Go.SLOTS = { short: 3, medium: 3, long: 2 };
  Go.TITLES = [[3, 'Habitué des défis'], [10, 'Compétiteur'], [25, 'Champion de Port-Sombre'], [50, 'Légende vivante']];

  /* ---------- État ---------- */
  Go.ensure = function (s) {
    if (!s.goals) s.goals = { path: null, pathDay: 0, pathStep: 0, active: { short: [], medium: [], long: [] }, done: {}, rerollWeek: -1, weekly: [], weekKey: -1, titles: [], title: null };
    const g = s.goals;
    for (const tier of Object.keys(Go.SLOTS)) {
      g.active[tier] = g.active[tier].filter((id) => !g.done[id]);
      while (g.active[tier].length < Go.SLOTS[tier]) {
        const pool = Go.DEFS.filter((d) => d.tier === tier && !g.done[d.id] && !g.active[tier].includes(d.id) && (!d.req || d.req(s)));
        if (!pool.length) break;
        // préfère les objectifs déjà entamés : ils racontent votre partie
        const pick = U.weighted(pool, (d) => 0.4 + Math.min(1, Math.max(0, safeProg(s, d))) * 1.5);
        g.active[tier].push(pick.id);
      }
    }
    if (g.weekKey !== Math.floor((s.day - 1) / 7)) Go.newWeek(s);
    return g;
  };
  const safeProg = (s, d) => { try { return d.prog(s); } catch (e) { return 0; } };
  Go.progress = (s, id) => U.clamp(safeProg(s, Go.def(id)), 0, 1);
  Go.reward = (s, tier) => R(tier, s);

  Go.complete = function (s, id, tier) {
    const g = s.goals;
    g.done[id] = s.day;
    const r = R(tier, s);
    UW.Prog.grant(s, r, 'mission');
    s.stats.goalsDone = (s.stats.goalsDone || 0) + 1;
    const d = Go.def(id);
    UW.State.log(s, `Ambition accomplie : « ${d.title} » (${UW.Prog.rewardText(r)}).`, 'story');
    UW.UI && UW.UI.toast(`Ambition accomplie : ${d.title}`, 'achievement');
  };

  Go.daily = function (s) {
    const g = Go.ensure(s);
    for (const tier of Object.keys(Go.SLOTS)) for (const id of g.active[tier].slice()) if (Go.progress(s, id) >= 1) Go.complete(s, id, tier);
    // chaîne de la voie
    if (g.path) {
      const chain = Go.PATHS[g.path].chain;
      while (g.pathStep < chain.length && Go.progress(s, chain[g.pathStep]) >= 1) {
        const id = chain[g.pathStep];
        Go.complete(s, id, 'path');
        g.pathStep++;
        if (g.pathStep >= chain.length) {
          g.titles.push(`Voie accomplie : ${Go.PATHS[g.path].name}`);
          UW.Prog.grant(s, { cash: 50000 * s.eco.pi, inf: 5, rep: 5 }, 'mission');
          UW.UI && UW.UI.toast(`Voie accomplie : ${Go.PATHS[g.path].name} !`, 'achievement');
        }
      }
    }
    // défis hebdomadaires
    for (const c of g.weekly) {
      if (c.done) continue;
      const t = Go.WEEKLY.find((x) => x.id === c.tid);
      let p = 0; try { p = t.prog(s, c); } catch (e) { p = 0; }
      c.p = U.clamp(p, 0, 1);
      if (c.p >= 1) {
        c.done = true;
        UW.Prog.grant(s, c.reward, 'mission');
        s.stats.weeklyDone = (s.stats.weeklyDone || 0) + 1;
        UW.State.log(s, `Défi de la semaine réussi : ${c.title}.`, 'good');
        UW.UI && UW.UI.toast(`Défi réussi : ${c.title}`, 'achievement');
        for (const [n, title] of Go.TITLES) if (s.stats.weeklyDone === n && !g.titles.includes(title)) { g.titles.push(title); UW.UI && UW.UI.toast(`Titre exclusif débloqué : ${title}`, 'achievement'); }
      }
    }
  };
  Go.weekly = function (s) { Go.ensure(s); };

  Go.choosePath = function (s, id) {
    const g = Go.ensure(s);
    if (!Go.PATHS[id]) return 'Voie inconnue.';
    if (s.player.level < 3) return 'Choisir une voie demande le niveau 3.';
    if (g.path === id) return null;
    if (g.path) {
      if (s.day - g.pathDay < 56) return `Changement de voie possible dans ${56 - (s.day - g.pathDay)} jours.`;
      const cost = Go.switchCost(s);
      if (s.player.cash < cost) return `Changer de voie coûte ${U.money(cost)}.`;
      UW.Eco.pay(s, cost, 'other');
    }
    g.path = id; g.pathDay = s.day; g.pathStep = 0;
    UW.State.log(s, `Vous choisissez une voie : ${Go.PATHS[id].name}.`, 'story');
    return null;
  };
  Go.switchCost = (s) => Math.max(2000 * s.eco.pi, nw(s) * 0.08);

  Go.reroll = function (s, tier, id) {
    const g = Go.ensure(s);
    const wk = Math.floor((s.day - 1) / 7);
    if (g.rerollWeek === wk) return 'Un seul changement d\'objectif par semaine.';
    g.active[tier] = g.active[tier].filter((x) => x !== id);
    g.rerollWeek = wk;
    const pool = Go.DEFS.filter((d) => d.tier === tier && !g.done[d.id] && !g.active[tier].includes(d.id) && d.id !== id && (!d.req || d.req(s)));
    if (pool.length) g.active[tier].push(U.pick(pool).id);
    return null;
  };

  /* ---------- Défis hebdomadaires ---------- */
  const jobsThisWeek = (s, c) => (s.jobs ? s.jobs.history.filter((h) => h.day >= c.from) : []);
  Go.WEEKLY = [
    { id: 'w_jobs', title: (c) => `${c.n} missions notées A ou mieux`, gen: (s) => ({ n: U.rint(3, 6) }), prog: (s, c) => jobsThisWeek(s, c).filter((h) => h.grade === 'S' || h.grade === 'A').length / c.n },
    { id: 'w_obj', title: (c) => `${c.n} objectifs secondaires réussis`, gen: () => ({ n: U.rint(2, 4) }), prog: (s, c) => jobsThisWeek(s, c).filter((h) => h.objOk).length / c.n },
    { id: 'w_variety', title: (c) => `Travailler dans ${c.n} métiers différents`, gen: () => ({ n: U.rint(3, 4) }), prog: (s, c) => new Set(jobsThisWeek(s, c).filter((h) => !h.fail).map((h) => h.job)).size / c.n },
    { id: 'w_revenue', title: (c) => `Encaisser ${U.money(c.goal)} de chiffre d'affaires`, gen: (s) => ({ goal: Math.round(Math.max(800, UW.Biz.dailyRevenueEstimate(s) * 7 * 1.15) / 100) * 100, base: s.stats.bizRevenue }), req: (s) => s.businesses.length > 0, prog: (s, c) => (s.stats.bizRevenue - c.base) / c.goal },
    { id: 'w_cool', title: () => 'Finir la semaine sous 25 de chaleur', gen: () => ({}), req: (s) => s.player.heat > 15, prog: (s, c) => ((s.day - 1) % 7 === 6 && s.player.heat <= 25 ? 1 : 0) },
    { id: 'w_open', title: () => 'Ouvrir une entreprise dans un nouveau quartier', gen: (s) => ({ known: [...new Set(s.businesses.map((b) => b.district))] }), req: (s) => s.businesses.length > 0, prog: (s, c) => (s.businesses.some((b) => !c.known.includes(b.district)) ? 1 : 0) },
    { id: 'w_estate', title: () => 'Acheter un bien immobilier', gen: (s) => ({ base: s.stats.propsBought }), req: (s) => UW.Eco.netWorth(s) > 20000, prog: (s, c) => s.stats.propsBought - c.base },
    { id: 'w_auction', title: () => 'Remporter une enchère', gen: (s) => ({ base: st(s, 'auctionsWon') }), req: (s) => s.player.level >= 4, prog: (s, c) => st(s, 'auctionsWon') - c.base },
    { id: 'w_social', title: (c) => `Gagner ${c.n} points de relation au total`, gen: (s) => ({ n: 25, base: U.sum(s.npcs.filter((n) => n.met), (n) => Math.max(0, n.relation)) }), prog: (s, c) => (U.sum(s.npcs.filter((n) => n.met), (n) => Math.max(0, n.relation)) - c.base) / c.n },
    { id: 'w_combo', title: () => 'Réaliser un combo ×5 au service', gen: (s) => ({ base: st(s, 'bestCombo') }), prog: (s, c) => (st(s, 'bestCombo') >= 5 && st(s, 'bestComboDay') >= c.from ? 1 : 0) },
    { id: 'w_rival', title: () => 'Affaiblir un rival (sabotage ou rachat)', gen: (s) => ({ base: st(s, 'sabotageWins') + st(s, 'buyouts') }), req: (s) => s.player.level >= 6, prog: (s, c) => st(s, 'sabotageWins') + st(s, 'buyouts') - c.base },
  ];
  Go.newWeek = function (s) {
    const g = s.goals;
    g.weekKey = Math.floor((s.day - 1) / 7);
    const pool = U.shuffle(Go.WEEKLY.filter((t) => !t.req || t.req(s)));
    const scale = 1 + s.player.level / 6;
    g.weekly = pool.slice(0, 3).map((t, i) => {
      const c = Object.assign({ tid: t.id, from: s.day, until: s.day + (7 - ((s.day - 1) % 7)) - 1, done: false, p: 0 }, t.gen(s));
      c.title = t.title(c);
      c.reward = { cash: Math.round((250 + i * 150) * s.eco.pi * scale / 10) * 10, xp: Math.round(120 * scale) };
      return c;
    });
  };

  /* ---------- Succès cachés ---------- */
  const hidden = [
    { id: 'h_night', name: 'Oiseau de nuit', desc: 'Terminer une mission entre minuit et 5 h.', icon: '🌙', check: (s) => st(s, 'nightJobs') >= 1, reward: { xp: 300 } },
    { id: 'h_combo10', name: 'Chorégraphie', desc: 'Combo ×10 au service.', icon: '🍸', check: (s) => st(s, 'bestCombo') >= 10, reward: { cash: 2000 } },
    { id: 'h_tour', name: 'Tournée parfaite', desc: 'Tournée de livraison notée S sans aucune erreur.', icon: '🚚', check: (s) => st(s, 'perfectTours') >= 1, reward: { xp: 500 } },
    { id: 'h_snipe', name: 'Dernière seconde', desc: 'Remporter une enchère dans la dernière seconde.', icon: '🔨', check: (s) => st(s, 'snipes') >= 1, reward: { rep: 2 } },
    { id: 'h_nemesis', name: 'Créer son propre ennemi', desc: 'Un ancien contact fonde une organisation rivale.', icon: '🎭', check: (s) => st(s, 'nemesis') >= 1, reward: { inf: 2 } },
    { id: 'h_seasons', name: 'Quatre saisons', desc: 'Vivre les quatre saisons à Port-Sombre.', icon: '🍂', check: (s) => s.world && ['hiver', 'printemps', 'ete', 'automne'].every((k) => s.world.seasonSeen[k]), reward: { cash: 5000 } },
    { id: 'h_comeback', name: 'Le retour', desc: 'Passer d\'un découvert à 100 000 € de patrimoine.', icon: '🔥', check: (s) => s.flags.wasNegative && UW.Eco.netWorth(s) >= 1e5, reward: { rep: 3 } },
    { id: 'h_allvariants', name: 'Couteau suisse', desc: 'Jouer toutes les variantes de mission.', icon: '🧰', check: (s) => s.jobs && UW.Jobs && Object.entries(UW.Jobs.VARIANTS).every(([j, vs]) => vs.every((v) => s.jobs.history.some((h) => h.job === j && h.variant === v.id)) ), reward: { cash: 15000 } },
    { id: 'h_partner', name: 'Associé', desc: 'Investir dans l\'affaire d\'un PNJ.', icon: '🤝', check: (s) => s.world && (s.world.partners || []).length > 0, reward: { xp: 400 } },
    { id: 'h_merger', name: 'Fusion', desc: 'Absorber un rival par une fusion négociée.', icon: '🏢', check: (s) => st(s, 'mergers') >= 1, reward: { inf: 4 } },
  ];
  hidden.forEach((h) => D.ACHIEVEMENTS.push(Object.assign({ hidden: true }, h)));
})(window.UW);
