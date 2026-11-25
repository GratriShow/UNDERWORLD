/* UNDERWORLD — ville vivante : saisons, tendances de consommation, commerces indépendants, grands projets,
   stratégies changeantes des rivaux, vie des PNJ (ambitions, liens, arcs narratifs). */
(function (UW) {
  const U = UW.U, D = UW.D;
  const W = (UW.World = {});

  W.SEASONS = {
    hiver: { name: 'Hiver', icon: 'wind', mods: { nightlife: 0.95, tourism: 0.8, retail: 1.06, services: 1.05 } },
    printemps: { name: 'Printemps', icon: 'sparkle', mods: { food: 1.05, tourism: 1.05, retail: 1.02 } },
    ete: { name: 'Été', icon: 'star', mods: { tourism: 1.25, food: 1.1, nightlife: 1.1, tech: 0.95, services: 0.97 } },
    automne: { name: 'Automne', icon: 'receipt', mods: { tech: 1.08, services: 1.05, tourism: 0.93 } },
  };
  W.seasonOf = (s) => { const m = U.date(s.day).m; return m <= 1 || m === 11 ? 'hiver' : m <= 4 ? 'printemps' : m <= 7 ? 'ete' : 'automne'; };
  // événements saisonniers : mois (0–11), jour, effet
  W.CALENDAR = [
    { m: 0, d: 4, name: 'Soldes d\'hiver', cats: ['retail'], mult: 1.3, days: 14 },
    { m: 1, d: 14, name: 'Saint-Valentin', cats: ['food', 'nightlife'], mult: 1.25, days: 4 },
    { m: 3, d: 2, name: 'Salon de l\'immobilier', estate: true },
    { m: 5, d: 18, name: 'Festival d\'été du Vieux Port', cats: ['tourism', 'nightlife', 'food'], mult: 1.35, days: 10, district: 'vieuxport' },
    { m: 6, d: 14, name: 'Fête nationale', cats: ['nightlife', 'food'], mult: 1.3, days: 3 },
    { m: 8, d: 1, name: 'Rentrée universitaire', cats: ['tech', 'food', 'retail'], mult: 1.3, days: 14, district: 'campus' },
    { m: 9, d: 26, name: 'Nuit d\'Halloween', cats: ['nightlife'], mult: 1.35, days: 3 },
    { m: 10, d: 22, name: 'Black Friday', cats: ['retail'], mult: 1.5, days: 4 },
    { m: 11, d: 8, name: 'Fêtes de fin d\'année', cats: ['retail', 'food', 'services'], mult: 1.3, days: 18 },
  ];
  const SHOP_NAMES = ['Chez Lulu', 'Le Comptoir', 'Atelier 41', 'La Bonne Pâte', 'Pixel & Co', 'L\'Escale', 'Maison Orsini', 'Le Phare', 'Studio Néon', 'Café Zinc', 'Les Halles d\'Ana', 'Garage Rapido'];
  const PROJECTS = [
    ['Centre commercial', 'retail'], ['Stade municipal', 'nightlife'], ['Pôle universitaire', 'tech'], ['Hôpital régional', 'services'], ['Marina de plaisance', 'tourism'],
    ['Halle gourmande', 'food'], ['Plateforme logistique', 'logistics'], ['Quartier d\'affaires', 'finance'],
  ];
  W.STRATS = {
    expansion: { name: 'Expansion tous azimuts', exp: 1.7, agg: 0.8, tier: 1 },
    guerre: { name: 'Guerre ouverte', exp: 0.8, agg: 1.9, tier: 0.8 },
    consolidation: { name: 'Consolidation', exp: 0.5, agg: 0.5, tier: 1.5 },
    premium: { name: 'Montée en gamme', exp: 0.8, agg: 0.9, tier: 2.2 },
    opportuniste: { name: 'Opportunisme', exp: 1.2, agg: 1.2, tier: 1 },
  };
  W.AMBITIONS = {
    argent: { name: 'Faire fortune', desc: 'Sensible aux salaires, peut être tenté par une meilleure offre.' },
    pouvoir: { name: 'Avoir du pouvoir', desc: 'Veut diriger une affaire ; frustré s\'il reste simple exécutant.' },
    independance: { name: 'Être son propre patron', desc: 'Rêve d\'ouvrir sa propre affaire.' },
    reconnaissance: { name: 'Être reconnu', desc: 'Les cadeaux et discussions comptent double pour lui.' },
    famille: { name: 'Protéger sa famille', desc: 'Loyal si on respecte sa vie privée.' },
  };
  const feed = (s, text, icon = 'newspaper') => { const w = s.world; w.feed.unshift({ day: s.day, text, icon }); if (w.feed.length > 60) w.feed.length = 60; UW.State.news(s, text); };
  W.feedPush = feed;

  /* ---------- État ---------- */
  W.ensure = function (s) {
    if (!s.world) {
      s.world = { trends: {}, indep: {}, boost: {}, projects: [], feed: [], cal: {}, links: [], seasonSeen: {} };
      Object.keys(D.CATS).forEach((c) => (s.world.trends[c] = U.rfloat(0.92, 1.08)));
      D.DISTRICTS.forEach((d) => (s.world.indep[d.id] = Math.round(3 + (s.districts.find((x) => x.id === d.id).prosperity) * 5 + d.land * 2)));
    }
    const w = s.world;
    // PNJ : ambitions et liens
    s.npcs.forEach((n) => { if (!n.ambition) n.ambition = U.pick(Object.keys(W.AMBITIONS)); });
    if (!w.links.length && s.npcs.length > 6) {
      for (let k = 0; k < Math.round(s.npcs.length * 0.45); k++) {
        const [a, b] = U.shuffle(s.npcs).slice(0, 2);
        if (w.links.some((l) => (l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id))) continue;
        w.links.push({ a: a.id, b: b.id, type: U.weighted(['ami', 'rival', 'famille'], (t) => ({ ami: 4, rival: 3.5, famille: 2 }[t])) });
      }
    }
    s.rivals.forEach((r) => { if (!r.strategy) r.strategy = U.pick(Object.keys(W.STRATS)); });
    return w;
  };
  W.linksOf = (s, id) => (s.world ? s.world.links.filter((l) => l.a === id || l.b === id).map((l) => ({ type: l.type, other: s.npcs.find((n) => n.id === (l.a === id ? l.b : l.a)) })).filter((x) => x.other) : []);

  /* ---------- Effets sur l'économie (appelés par Eco.demandMod et Biz.competition) ---------- */
  W.demand = function (s, cat, did) {
    if (!s.world) return 1;
    let m = (s.world.trends[cat] || 1) * (W.SEASONS[W.seasonOf(s)].mods[cat] || 1);
    if (did && s.world.boost[did] && s.world.boost[did][cat]) m *= s.world.boost[did][cat];
    return m;
  };
  W.indep = (s, did) => (s.world ? s.world.indep[did] || 0 : 0);
  W.stratMods = (r) => W.STRATS[r.strategy] || { exp: 1, agg: 1, tier: 1 };

  /* ---------- Rythme ---------- */
  W.daily = function (s) {
    const w = W.ensure(s);
    if (s.player.cash < 0) s.flags.wasNegative = true;
    const dt = U.date(s.day);
    // calendrier saisonnier
    for (const ev of W.CALENDAR) {
      const key = `${dt.y}-${ev.m}-${ev.d}`;
      if (dt.m === ev.m && dt.d === ev.d && !w.cal[key]) {
        w.cal[key] = true;
        if (ev.estate) { UW.Estate.refreshListings(s, true); s.listings.forEach((l) => (l.priceF *= 0.9)); feed(s, `${ev.name} : les prix des annonces immobilières baissent de 10 % cette semaine.`, 'estate'); }
        else {
          ev.cats.forEach((c) => (ev.district ? UW.Eco.addDistrictMod(s, ev.district, c, ev.mult, ev.days, ev.name) : UW.Eco.addCityMod(s, c, ev.mult, ev.days, ev.name)));
          feed(s, `${ev.name} : ${ev.cats.map((c) => D.CATS[c].name.toLowerCase()).join(', ')} +${Math.round((ev.mult - 1) * 100)} % pendant ${ev.days} jours${ev.district ? ' à ' + D.DISTRICTS.find((x) => x.id === ev.district).name : ''}.`, 'sparkle');
        }
      }
    }
    const season = W.seasonOf(s);
    if (w.seasonSeen.last !== season) { w.seasonSeen.last = season; w.seasonSeen[season] = true; feed(s, `Changement de saison : ${W.SEASONS[season].name.toLowerCase()}. La demande évolue.`, W.SEASONS[season].icon); }
  };

  W.weekly = function (s) {
    const w = W.ensure(s);
    // commerces indépendants qui ouvrent et ferment
    for (const d of D.DISTRICTS) {
      const st = s.districts.find((x) => x.id === d.id);
      // équilibre : un quartier riche attire des commerces, la saturation en fait fermer
      const n = w.indep[d.id];
      const pOpen = 0.3 * st.prosperity * s.eco.demand * Math.max(0, 1 - n / (4 + st.prosperity * 6));
      const pClose = (0.04 + n * 0.015) * (1.5 - st.prosperity * 0.5) / s.eco.demand * (s.eco.phase === 'recession' ? 1.6 : 1);
      if (Math.random() < pOpen && w.indep[d.id] < 18) {
        w.indep[d.id]++; st.prosperity = Math.min(1.6, st.prosperity + 0.004);
        if (Math.random() < 0.35) feed(s, `Ouverture : « ${U.pick(SHOP_NAMES)} » s'installe à ${d.name}.`, 'store');
      }
      if (Math.random() < pClose && w.indep[d.id] > 1) {
        w.indep[d.id]--; st.prosperity = Math.max(0.5, st.prosperity - 0.004);
        if (Math.random() < 0.35) feed(s, `Fermeture : « ${U.pick(SHOP_NAMES)} » baisse le rideau à ${d.name}.`, 'lock');
      }
    }
    // vie des PNJ
    W.npcWeekly(s);
  };

  W.monthly = function (s) {
    const w = W.ensure(s);
    // tendances de consommation
    for (const c of Object.keys(D.CATS)) {
      const before = w.trends[c];
      w.trends[c] = U.clamp(before + U.gauss() * 0.05 + (1 - before) * 0.15, 0.75, 1.3);
      const ch = w.trends[c] - before;
      if (Math.abs(ch) > 0.06) feed(s, ch > 0 ? `Engouement : la demande en ${D.CATS[c].name.toLowerCase()} grimpe (${U.pct(w.trends[c] - 1, 0)} vs normale).` : `Désaffection : la demande en ${D.CATS[c].name.toLowerCase()} recule (${U.pct(w.trends[c] - 1, 0)}).`, ch > 0 ? 'trendUp' : 'trendDown');
    }
    // grands projets urbains
    w.projects.forEach((p) => {
      const st = s.districts.find((x) => x.id === p.did);
      st.prosperity = Math.min(1.6, st.prosperity + p.gain);
      p.left--;
      if (p.left <= 0) {
        w.boost[p.did] = w.boost[p.did] || {};
        w.boost[p.did][p.cat] = (w.boost[p.did][p.cat] || 1) * 1.12;
        feed(s, `Inauguration : ${p.name} à ${D.DISTRICTS.find((x) => x.id === p.did).name}. ${D.CATS[p.cat].name} +12 % durablement dans le quartier.`, 'city');
      }
    });
    w.projects = w.projects.filter((p) => p.left > 0);
    if (w.projects.length < 2 && Math.random() < 0.2) {
      const [name, cat] = U.pick(PROJECTS);
      const d = U.pick(D.DISTRICTS);
      w.projects.push({ name, cat, did: d.id, left: U.rint(2, 4), gain: U.rfloat(0.015, 0.03) });
      feed(s, `Grand projet : ${name} annoncé à ${d.name}. Le quartier va se transformer.`, 'factory');
    }
    // déclin d'un quartier négligé
    if (Math.random() < 0.12) {
      const d = s.districts.slice().sort((a, b) => a.prosperity - b.prosperity)[U.rint(0, 2)];
      d.prosperity = Math.max(0.5, d.prosperity - 0.05);
      feed(s, `${D.DISTRICTS.find((x) => x.id === d.id).name} décline : loyers impayés, vitrines vides.`, 'trendDown');
    }
    // rivaux qui changent de stratégie
    s.rivals.filter((r) => r.alive).forEach((r) => {
      if (Math.random() < 0.3) {
        const before = r.strategy;
        const player = UW.Rivals.netWorth ? UW.Eco.netWorth(s) : 0;
        const weights = { expansion: 1, guerre: player > UW.Rivals.netWorth(s, r) * 0.5 ? 1.8 : 0.6, consolidation: r.cash < 0 ? 3 : 0.8, premium: r.tier < 6 ? 1.2 : 0.4, opportuniste: s.eco.phase === 'recession' ? 2 : 0.8 };
        r.strategy = U.weighted(Object.keys(W.STRATS), (k) => (k === before ? 0 : weights[k]));
        feed(s, `${r.name} change de cap : « ${W.STRATS[r.strategy].name} ».`, 'rivals');
      }
    });
  };

  /* ---------- PNJ ---------- */
  W.npcWeekly = function (s) {
    const w = s.world;
    for (const n of s.npcs) {
      if (n.awayUntil && n.awayUntil <= s.day) { n.awayUntil = null; UW.State.log(s, `${UW.Npc.display(n)} est de retour.`, 'info'); }
      if (n.hired) {
        if (n.ambition === 'pouvoir' && !n.assignedTo) n.loyalty = Math.max(0, n.loyalty - 0.6);
        if (n.ambition === 'famille' && !n.awayUntil) n.loyalty = Math.min(100, n.loyalty + 0.3);
        continue;
      }
      if (n.rival || n.ownBiz) continue;
      // trajectoires indépendantes
      if (n.ambition === 'independance' && n.skill >= 5 && Math.random() < 0.025) {
        n.ownBiz = `${U.pick(['Bar', 'Atelier', 'Boutique', 'Agence'])} ${n.name.split(' ')[1]}`;
        w.indep[n.district] = (w.indep[n.district] || 0) + 1;
        feed(s, `${UW.Npc.display(n)} ouvre sa propre affaire : « ${n.ownBiz} » à ${D.DISTRICTS.find((d) => d.id === n.district).name}.`, 'store');
      } else if (Math.random() < 0.012 && n.relation < 5) {
        const r = U.pick(s.rivals.filter((x) => x.alive));
        if (r) { n.rival = r.id; if (n.met) feed(s, `${UW.Npc.display(n)} rejoint ${r.name}.`, 'rivals'); }
      } else if (Math.random() < 0.03 && n.skill < 10) n.skill++;
    }
    // liens entre membres de l'équipe
    for (const l of w.links) {
      const a = s.npcs.find((n) => n.id === l.a), b = s.npcs.find((n) => n.id === l.b);
      if (!a || !b || !a.hired || !b.hired) continue;
      if (l.type === 'rival') { a.loyalty = Math.max(0, a.loyalty - 2); b.loyalty = Math.max(0, b.loyalty - 2); }
      else { a.loyalty = Math.min(100, a.loyalty + 1); b.loyalty = Math.min(100, b.loyalty + 1); }
    }
  };

  /* ---------- Arcs narratifs des PNJ (s'ajoutent aux événements existants) ---------- */
  const npc = (s, id) => s.npcs.find((n) => n.id === id);
  const disp = (n) => UW.Npc.display(n);
  const E = () => UW.Eco;
  const ARCS = [
    {
      id: 'npc_projet', title: 'Un rêve d\'indépendance', icon: 'store', color: '#D6A84F',
      weight: (s) => (s.npcs.some((n) => n.met && !n.rival && !n.ownBiz && n.ambition === 'independance' && n.relation > 15) ? 0.5 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.met && !n.rival && !n.ownBiz && n.ambition === 'independance' && n.relation > 15)); return n && { n: n.id, a: Math.round((3000 + n.skill * 1200) * s.eco.pi / 100) * 100 }; },
      text: (s, c) => `${disp(npc(s, c.n))} veut ouvrir sa propre affaire et cherche un associé pour ${U.money(c.a)}. En échange : 30 % des bénéfices, chaque mois.`,
      choices: (s, c) => [
        { label: `Investir ${U.money(c.a)}`, hint: 'Rente mensuelle, mais l\'affaire peut couler', disabled: s.player.cash < c.a, run: (s) => {
          const n = npc(s, c.n); E().pay(s, c.a, 'other');
          n.ownBiz = `Affaire de ${n.name.split(' ')[0]}`; n.relation = Math.min(100, n.relation + 25);
          if (n.hired) { n.hired = false; n.salary = 0; if (n.assignedTo) { const b = s.businesses.find((x) => x.id === n.assignedTo); if (b) b.managerId = null; n.assignedTo = null; } }
          (s.world.partners = s.world.partners || []).push({ npc: n.id, name: n.ownBiz, invested: c.a, rate: U.rfloat(0.03, 0.09), risk: U.rfloat(0.03, 0.1), since: s.day });
          return `Vous êtes associé de « ${n.ownBiz} ». Les bénéfices tomberont chaque mois.`; } },
        { label: 'L\'encourager sans investir', run: (s) => { const n = npc(s, c.n); n.relation = Math.min(100, n.relation + 8); if (n.hired) { n.hired = false; n.salary = 0; n.assignedTo = null; s.businesses.forEach((b) => { if (b.managerId === n.id) b.managerId = null; }); } n.ownBiz = `Affaire de ${n.name.split(' ')[0]}`; return `${n.name} se lance seul(e). Il/elle s'en souviendra.`; } },
        { label: 'Le/la dissuader', hint: 'Relation −15', run: (s) => { const n = npc(s, c.n); n.relation -= 15; if (n.hired) n.loyalty = Math.max(0, n.loyalty - 10); return 'Le projet est abandonné… pour l\'instant.'; } },
      ],
    },
    {
      id: 'npc_dispute', title: 'Conflit dans l\'équipe', icon: 'fist', color: '#F05D68',
      weight: (s) => (W.hiredRivals(s).length ? 0.6 : 0),
      prep: (s) => { const l = U.pick(W.hiredRivals(s)); return l && { a: l.a, b: l.b }; },
      text: (s, c) => `${disp(npc(s, c.a))} et ${disp(npc(s, c.b))} se détestent depuis longtemps. Aujourd'hui, ils en viennent aux mains devant le personnel.`,
      choices: (s, c) => [
        { label: `Soutenir ${npc(s, c.a).name.split(' ')[0]}`, run: (s) => { const a = npc(s, c.a), b = npc(s, c.b); a.loyalty = Math.min(100, a.loyalty + 15); b.loyalty = Math.max(0, b.loyalty - 25); if (b.loyalty < 20 && Math.random() < 0.5) UW.Npc.defect(s, b); return `${a.name} vous est reconnaissant(e). ${b.name} rumine sa rancœur.`; } },
        { label: `Soutenir ${npc(s, c.b).name.split(' ')[0]}`, run: (s) => { const a = npc(s, c.a), b = npc(s, c.b); b.loyalty = Math.min(100, b.loyalty + 15); a.loyalty = Math.max(0, a.loyalty - 25); if (a.loyalty < 20 && Math.random() < 0.5) UW.Npc.defect(s, a); return `${b.name} vous est reconnaissant(e). ${a.name} rumine sa rancœur.`; } },
        { label: 'Organiser une médiation (20 énergie)', hint: `${Math.round(35 + s.player.skills.charisme * 6)} % de réconciliation`, disabled: s.player.energy < 20, run: (s) => {
          s.player.energy -= 20; const l = s.world.links.find((x) => (x.a === c.a && x.b === c.b) || (x.a === c.b && x.b === c.a));
          if (Math.random() < 0.35 + s.player.skills.charisme * 0.06) { if (l) l.type = 'ami'; return 'Contre toute attente, ils se serrent la main. Ils deviennent alliés.'; }
          [c.a, c.b].forEach((id) => { const n = npc(s, id); n.loyalty = Math.max(0, n.loyalty - 5); }); return 'La médiation tourne court. L\'ambiance reste tendue.'; } },
      ],
    },
    {
      id: 'npc_offre', title: 'Une offre alléchante', icon: 'briefcase', color: '#389BFF',
      weight: (s) => (s.npcs.some((n) => n.hired && n.ambition === 'argent' && n.loyalty < 65) ? 0.55 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.hired && n.ambition === 'argent' && n.loyalty < 65)); const r = U.pick(s.rivals.filter((x) => x.alive)); return n && r && { n: n.id, r: r.id }; },
      text: (s, c) => `${disp(npc(s, c.n))} vous avoue que ${UW.Rivals.get(s, c.r).name} lui propose le double de son salaire.`,
      choices: (s, c) => [
        { label: `Augmenter de 30 % (${U.money(npc(s, c.n).salary * 1.3)}/mois)`, run: (s) => { const n = npc(s, c.n); n.salary = Math.round(n.salary * 1.3); n.loyalty = Math.min(100, n.loyalty + 20); return `${n.name} reste, et vous en est reconnaissant(e).`; } },
        { label: 'Faire appel à sa loyauté', hint: `${Math.round(30 + npc(s, c.n).relation * 0.4 + s.player.skills.charisme * 5)} % de réussite`, run: (s) => { const n = npc(s, c.n); if (Math.random() * 100 < 30 + n.relation * 0.4 + s.player.skills.charisme * 5) { n.loyalty = Math.min(100, n.loyalty + 8); return 'Il/elle reste. Pour cette fois.'; } UW.Npc.defect(s, n); const r = UW.Rivals.get(s, c.r); r.cash += 20000 * s.eco.pi; return `${n.name} part chez ${r.name}, avec ses contacts.`; } },
        { label: 'Le/la laisser partir', run: (s) => { const n = npc(s, c.n); UW.Npc.defect(s, n); return 'Bon vent.'; } },
      ],
    },
    {
      id: 'npc_pouvoir', title: 'Soif de responsabilités', icon: 'medal', color: '#D6A84F',
      weight: (s) => (s.npcs.some((n) => n.hired && n.ambition === 'pouvoir' && !n.assignedTo) && s.businesses.some((b) => !b.managerId) ? 0.6 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.hired && n.ambition === 'pouvoir' && !n.assignedTo)); const b = s.businesses.filter((b) => !b.managerId).sort((a, b2) => b2.invested - a.invested)[0]; return n && b && { n: n.id, b: b.id }; },
      text: (s, c) => `${disp(npc(s, c.n))} réclame la direction de ${s.businesses.find((b) => b.id === c.b).name}. « Je vaux mieux que ça. »`,
      choices: (s, c) => [
        { label: 'Le/la nommer gérant(e)', run: (s) => { const n = npc(s, c.n); const b = s.businesses.find((x) => x.id === c.b); if (b) UW.Biz.assignManager(s, b, n.id); n.loyalty = Math.min(100, n.loyalty + 20); return `${n.name} prend la direction de l'affaire, gonflé(e) à bloc.`; } },
        { label: 'Refuser', hint: 'Loyauté −15', run: (s) => { const n = npc(s, c.n); n.loyalty = Math.max(0, n.loyalty - 15); return 'Il/elle encaisse, mais n\'oublie pas.'; } },
      ],
    },
    {
      id: 'npc_famille', title: 'Une urgence familiale', icon: 'home', color: '#36C98F',
      weight: (s) => (s.npcs.some((n) => n.hired && n.ambition === 'famille' && !n.awayUntil) ? 0.45 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.hired && n.ambition === 'famille' && !n.awayUntil)); return n && { n: n.id }; },
      text: (s, c) => `${disp(npc(s, c.n))} demande deux semaines de congé : un proche est hospitalisé.`,
      choices: (s, c) => [
        { label: 'Accorder le congé', hint: 'Absent 14 jours, loyauté +25', run: (s) => { const n = npc(s, c.n); n.awayUntil = s.day + 14; n.loyalty = Math.min(100, n.loyalty + 25); return `${n.name} part l'esprit tranquille. Vous avez gagné un fidèle.`; } },
        { label: 'Refuser', hint: 'Loyauté −20', run: (s) => { const n = npc(s, c.n); n.loyalty = Math.max(0, n.loyalty - 20); return 'Il/elle reste, le cœur ailleurs.'; } },
      ],
    },
    {
      id: 'npc_ascension', title: 'Une étoile monte', icon: 'crown', color: '#8154D8',
      weight: (s) => (s.npcs.some((n) => n.ownBiz && n.skill >= 7 && !n.founded) && s.rivals.filter((r) => r.alive).length < 7 ? 0.18 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.ownBiz && n.skill >= 7 && !n.founded)); return n && { n: n.id }; },
      text: (s, c) => { const n = npc(s, c.n); return `${disp(n)} a transformé « ${n.ownBiz} » en véritable groupe. ${n.relation >= 40 ? 'Il/elle vous propose une alliance.' : n.relation < 0 ? 'Il/elle n\'a pas oublié vos différends et compte vous écraser.' : 'Il/elle hésite entre l\'alliance et la rivalité.'}`; },
      choices: (s, c) => {
        const n = npc(s, c.n);
        const found = (ally) => {
          n.founded = true;
          const r = UW.Rivals.make(s, { id: U.uid('rv'), name: `Groupe ${n.name.split(' ')[1]}`, boss: n.name, color: n.color, desc: `Fondé par ${n.name}, ancien contact.`, aggression: ally ? 0.2 : 0.85, expansion: 0.7, corruption: 0.4, home: [n.district], cash: 400000 * s.eco.pi, tier: 3, rep: 40 });
          r.relation = ally ? 70 : -50; r.truce = ally ? 9999 : 0; r.fromNpc = n.id;
          s.rivals.push(r);
          s.stats.nemesis = (s.stats.nemesis || 0) + (ally ? 0 : 1);
          return r;
        };
        return [
          { label: n.relation >= 20 ? 'Sceller une alliance' : 'Tenter une alliance', hint: n.relation >= 20 ? 'Partenaire : +3 influence, pas d\'attaques' : `${Math.round(30 + n.relation)} % de réussite`, run: (s) => {
            if (n.relation >= 20 || Math.random() * 100 < 30 + n.relation) { found(true); UW.Prog.addInf(s, 3); return `Le Groupe ${n.name.split(' ')[1]} devient votre allié durable.`; }
            found(false); return `${n.name} refuse et se pose en rival redoutable.`; } },
          { label: 'Le laisser grandir seul', run: (s) => { found(n.relation >= 0 && Math.random() < 0.5); return 'Une nouvelle organisation entre dans la danse.'; } },
        ];
      },
    },
  ];
  W.hiredRivals = (s) => (s.world ? s.world.links.filter((l) => l.type === 'rival' && s.npcs.find((n) => n.id === l.a && n.hired) && s.npcs.find((n) => n.id === l.b && n.hired)) : []);
  W.ARCS = ARCS;
  // enregistre les arcs comme événements et leurs visuels
  ARCS.forEach((a) => { UW.Events.LIST.push(a); UW.Icons.EVENT[a.id] = [a.icon, a.color]; });

  /** Revenus et risques des participations dans les affaires de PNJ. */
  W.monthlyPartners = function (s) {
    const ps = (s.world && s.world.partners) || [];
    for (const p of ps.slice()) {
      const n = s.npcs.find((x) => x.id === p.npc);
      if (Math.random() < p.risk) {
        s.world.partners = s.world.partners.filter((x) => x !== p);
        feed(s, `« ${p.name} » fait faillite. Votre participation est perdue.`, 'trendDown');
        if (n) n.relation -= 5;
        continue;
      }
      const inc = p.invested * p.rate * s.eco.demand * U.rfloat(0.6, 1.4);
      E().earn(s, inc, 'other');
      UW.State.log(s, `Participation « ${p.name} » : ${U.money(inc)} de dividendes.`, 'good');
    }
  };
})(window.UW);
