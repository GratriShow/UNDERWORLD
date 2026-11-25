/* UNDERWORLD — rivaux autonomes, contrôle des quartiers, classement */
(function (UW) {
  const U = UW.U, D = UW.D;
  const Rv = (UW.Rivals = {});

  const NEW_NAMES = [
    ['Cartel Esperanza', 'Inés Varga'], ['Les Loups Gris', 'Anton Volkov'], ['Holding Sirius', 'Céleste Maréchal'], ['La Confrérie', 'Le Cardinal'],
    ['Clan Mbeki', 'Joseph Mbeki'], ['Orchid Ventures', 'May Lin'], ['Les Vautours', 'Sacha Ferrand'], ['Groupe Atlas', 'Bernard Vasseur'],
  ];

  Rv.isUnlocked = (s, dd) => s.player.level >= dd.lvl && s.player.rep >= dd.rep;
  Rv.unlockedDistricts = (s) => D.DISTRICTS.filter((d) => Rv.isUnlocked(s, d));

  Rv.diff = (s) => 1 + (s.ngPlus || 0) * 0.25;
  Rv.tierProfit = (r) => 140 * Math.pow(2.1, r.tier - 1);
  Rv.bizValue = (s, r) => Rv.tierProfit(r) * 90 * s.eco.pi;
  Rv.count = (r) => Object.values(r.presence).reduce((a, b) => a + b, 0);
  Rv.netWorth = (s, r) => (r.alive ? r.cash + Rv.count(r) * Rv.bizValue(s, r) : 0);
  Rv.get = (s, id) => s.rivals.find((r) => r.id === id);

  Rv.make = function (s, def) {
    const presence = {};
    D.DISTRICTS.forEach((d) => (presence[d.id] = 0));
    (def.home || []).forEach((h) => (presence[h] = U.rint(2, 5)));
    D.DISTRICTS.forEach((d) => { if (!def.home.includes(d.id) && Math.random() < 0.3) presence[d.id] += 1; });
    return {
      id: def.id, name: def.name, boss: def.boss, color: def.color, desc: def.desc,
      aggression: def.aggression, expansion: def.expansion, corruption: def.corruption, home: def.home,
      cash: def.cash * Rv.diff(s), tier: def.tier + (s.ngPlus >= 2 ? 1 : 0), rep: def.rep, relation: 0, alive: true, presence, truce: 0, intel: -999, hist: [],
    };
  };
  Rv.init = function (s) {
    s.rivals = D.RIVALS.map((d) => Rv.make(s, d));
  };

  /* ---------- Contrôle ---------- */
  Rv.playerWeight = function (s, did) {
    let w = 0;
    for (const b of s.businesses) if (b.district === did) w += Math.log10(Math.max(10, b.invested)) * (1 + 0.15 * (b.level - 1));
    for (const p of s.properties) if (p.district === did) w += Math.log10(Math.max(10, p.purchase)) * 0.35;
    return w;
  };
  Rv.control = function (s, did) {
    const pw = Rv.playerWeight(s, did);
    const rw = {};
    let tot = pw + 6;
    for (const r of s.rivals) {
      if (!r.alive) continue;
      const w = (r.presence[did] || 0) * (1.5 + r.tier * 0.9);
      rw[r.id] = w;
      tot += w;
    }
    const out = { player: pw / tot, independents: 6 / tot, rivals: {} };
    for (const id in rw) out.rivals[id] = rw[id] / tot;
    return out;
  };
  Rv.dominated = (s) => D.DISTRICTS.filter((d) => Rv.control(s, d.id).player > 0.5);

  Rv.leaderboard = function (s) {
    const list = s.rivals.filter((r) => r.alive).map((r) => ({ id: r.id, name: r.name, boss: r.boss, nw: Rv.netWorth(s, r), color: r.color, rival: r }));
    list.push({ id: 'player', name: `Empire ${s.player.name}`, boss: s.player.name, nw: UW.Eco.netWorth(s), color: '#e8b04a', isPlayer: true });
    return list.sort((a, b) => b.nw - a.nw);
  };
  Rv.rank = (s) => Rv.leaderboard(s).findIndex((e) => e.isPlayer) + 1;

  /* ---------- Simulation ---------- */
  Rv.daily = function (s) {
    for (const r of s.rivals) {
      if (!r.alive) continue;
      const income = Rv.count(r) * Rv.tierProfit(r) * s.eco.demand * s.eco.pi * U.rfloat(0.85, 1.15) * Rv.diff(s);
      r.cash += income * 0.42;
      const assets = Rv.count(r) * Rv.bizValue(s, r);
      if (r.cash > assets * 2.5) r.cash *= 0.994;
      if (s.eco.phase === 'recession') r.cash -= Rv.count(r) * Rv.tierProfit(r) * 0.08 * s.eco.pi;
      if (r.truce > 0) r.truce--;
    }
  };

  Rv.weekly = function (s) {
    const alive = s.rivals.filter((r) => r.alive);
    for (const r of alive) {
      const bv = Rv.bizValue(s, r);
      const sm = UW.World ? UW.World.stratMods(r) : { exp: 1, agg: 1, tier: 1 };
      // expansion
      if (r.cash > bv * 1.3 && Math.random() < r.expansion * 0.55 * sm.exp) {
        const cands = D.DISTRICTS.filter((d) => r.presence[d.id] < 10);
        const d = U.weighted(cands, (d) => (r.home.includes(d.id) ? 3 : 1) * (1.4 - Rv.control(s, d.id).player));
        if (d) {
          r.presence[d.id]++;
          r.cash -= bv * 1.1;
          if (Math.random() < 0.3) UW.State.news(s, `${r.name} ouvre une nouvelle affaire à ${d.name}.`);
        }
      }
      // montée en gamme
      if (r.tier < 8 && r.cash > Rv.count(r) * bv * 0.45 && Math.random() < 0.05 * r.expansion * Rv.diff(s) * sm.tier) {
        r.cash -= Rv.count(r) * bv * 0.4;
        r.tier++;
        UW.State.news(s, `${r.name} monte en gamme (rang ${r.tier}).`);
      }
      // attaques contre le joueur
      const overlap = s.businesses.some((b) => (r.presence[b.district] || 0) > 0);
      const pnw = UW.Eco.netWorth(s);
      if (r.truce <= 0 && s.businesses.length) {
        const p = r.aggression * 0.11 * sm.agg * (1 - r.relation / 120) * (overlap ? 1.4 : 0.5) * (pnw > 50000 ? 1 : 0.35) * (UW.Pressure ? UW.Pressure.attackMult(s) : 1);
        if (Math.random() < p) Rv.attackPlayer(s, r);
      }
      // guerres entre rivaux
      if (Math.random() < 0.07 * r.aggression) {
        const t = U.pick(alive.filter((x) => x !== r && x.alive));
        if (t) {
          const ds = Object.keys(t.presence).filter((k) => t.presence[k] > 0);
          if (ds.length) {
            const did = U.pick(ds);
            t.presence[did]--;
            t.cash -= Rv.bizValue(s, t) * 0.2;
            r.cash -= Rv.bizValue(s, r) * 0.1;
            UW.State.news(s, `Guerre de gangs : ${r.name} frappe ${t.name} à ${D.DISTRICTS.find((d) => d.id === did).name}.`);
          }
        }
      }
      r.relation = U.lerp(r.relation, 0, 0.05);
      // faillite / élimination
      if (r.cash < 0) {
        const ds = Object.keys(r.presence).filter((k) => r.presence[k] > 0);
        if (ds.length) { r.presence[U.pick(ds)]--; r.cash += bv * 0.6; }
      }
      if (Rv.count(r) === 0 && r.cash < bv) Rv.eliminate(s, r, 'faillite');
      r.hist.push(Math.round(Rv.netWorth(s, r)));
      if (r.hist.length > 104) r.hist.shift();
    }
  };

  Rv.monthly = function (s) {
    const alive = s.rivals.filter((r) => r.alive).length;
    if (alive < 5 && Math.random() < 0.18) {
      const used = new Set(s.rivals.map((r) => r.name));
      const opt = NEW_NAMES.filter(([n]) => !used.has(n));
      if (!opt.length) return;
      const [name, boss] = U.pick(opt);
      const home = U.shuffle(D.DISTRICTS.map((d) => d.id)).slice(0, 2);
      const def = { id: U.uid('rv'), name, boss, color: U.pick(['#ff006e', '#8338ec', '#06d6a0', '#ffbe0b', '#fb5607']), desc: 'Nouvelle organisation ambitieuse.',
        aggression: U.rfloat(0.3, 0.9), expansion: U.rfloat(0.4, 0.9), corruption: U.rfloat(0.2, 0.8), home, cash: 300000 * s.eco.pi * (1 + s.day / 1000), tier: U.rint(2, 4), rep: 30 };
      s.rivals.push(Rv.make(s, def));
      UW.State.news(s, `Une nouvelle organisation s'installe : ${name}, dirigée par ${boss}.`);
      UW.State.log(s, `Nouvel adversaire : ${name}.`, 'bad');
    }
  };

  Rv.eliminate = function (s, r, why) {
    r.alive = false;
    D.DISTRICTS.forEach((d) => (r.presence[d.id] = 0));
    UW.State.news(s, `${r.name} s'effondre (${why}). ${r.boss} quitte la ville.`);
    UW.State.log(s, `${r.name} est hors-jeu (${why}).`, 'good');
    UW.UI && UW.UI.toast(`${r.name} est tombé !`, 'good');
  };

  Rv.attackPlayer = function (s, r) {
    const defense = UW.Mods.get(s, 'defense') + UW.Mods.get(s, 'event_dmg') * 0.5;
    if (Math.random() < defense * 0.6) {
      UW.State.log(s, `Votre sécurité a déjoué une attaque de ${r.name}.`, 'good');
      UW.UI && UW.UI.toast(`Attaque de ${r.name} déjouée.`, 'good');
      return;
    }
    const targets = s.businesses.filter((b) => (r.presence[b.district] || 0) > 0);
    const b = U.pick(targets.length ? targets : s.businesses);
    const kind = U.weighted(['sabotage', 'pricewar', 'poach', 'smear', 'tip'], (k) => ({ sabotage: 3, pricewar: 2, poach: s.npcs.some((n) => n.hired && n.loyalty < 45) ? 2 : 0, smear: 1.5, tip: r.corruption * 2 }[k]));
    let msg = '';
    switch (kind) {
      case 'sabotage': {
        // plus votre empire est en vue, plus les opérations sont coordonnées (jusqu'à 3 cibles)
        const n = UW.Pressure ? UW.Pressure.sabotageTargets(s) : 1;
        const hit = [b, ...U.shuffle(s.businesses.filter((x) => x !== b)).slice(0, n - 1)];
        const days = U.rint(2, 5);
        for (const x of hit) { x.closed = Math.max(x.closed, days); x.quality = Math.max(5, x.quality - 15); }
        msg = hit.length > 1 ? `${r.name} frappe ${hit.length} de vos affaires en même temps (dont ${b.name}) : fermées ${days} jours.` : `${r.name} a saboté ${b.name} : fermé ${days} jours.`;
        break;
      }
      case 'pricewar': {
        // un empire installé subit la guerre des prix sur tout le quartier visé
        const big = UW.Pressure && UW.Pressure.level(s) >= 40;
        const hit = big ? s.businesses.filter((x) => x.district === b.district) : [b];
        for (const x of hit) { x.mods = x.mods || []; x.mods.push({ mult: 0.8, days: 21, label: `Guerre des prix (${r.name})` }); }
        msg = hit.length > 1 ? `${r.name} lance une guerre des prix dans tout le quartier ${D.DISTRICTS.find((d) => d.id === b.district).name} : ${hit.length} affaires à −20 % pendant 3 semaines.` : `${r.name} lance une guerre des prix contre ${b.name} : −20 % de revenus pendant 3 semaines.`;
        break;
      }
      case 'poach': {
        const n = U.pick(s.npcs.filter((n) => n.hired && n.loyalty < 45));
        n.rival = r.id; n.hired = false;
        if (n.assignedTo) { const ob = s.businesses.find((x) => x.id === n.assignedTo); if (ob) ob.managerId = null; n.assignedTo = null; }
        msg = `${r.name} a débauché ${UW.Npc.display(n)}.`;
        break;
      }
      case 'smear':
        UW.Prog.addRep(s, -3);
        msg = `${r.name} répand des rumeurs dans la presse. Réputation −3.`;
        break;
      case 'tip':
        UW.Prog.addHeat(s, 10);
        msg = `${r.name} a renseigné la police sur vos activités. Chaleur +10.`;
        break;
    }
    r.relation = U.clamp(r.relation - 10, -100, 100);
    UW.State.log(s, msg, 'bad');
    UW.UI && UW.UI.toast(msg, 'bad');
  };

  /* ---------- Actions du joueur ---------- */
  Rv.spyCost = (s, r) => 1500 * s.eco.pi * r.tier;
  Rv.sabotageCost = (s, r) => 1800 * s.eco.pi * r.tier;
  Rv.sabotageChance = (s, r) => U.clamp(0.38 + UW.Mods.get(s, 'sabotage') + (s.day - r.intel < 28 ? 0.12 : 0) - r.tier * 0.035, 0.05, 0.92);
  Rv.truceCost = (s, r) => Math.max(5000 * s.eco.pi, Rv.netWorth(s, r) * 0.015);
  Rv.buyoutCost = (s, r) => Rv.bizValue(s, r) * 1.6 * (1 - UW.Mods.get(s, 'buy')) * (r.relation < -30 ? 1.4 : 1);
  Rv.absorbCost = (s, r) => Rv.netWorth(s, r) * 1.1;
  Rv.canAbsorb = (s, r) => r.alive && Rv.count(r) <= 3 && UW.Eco.netWorth(s) > Rv.netWorth(s, r) * 3;

  Rv.spy = function (s, r) {
    const c = Rv.spyCost(s, r);
    if (s.player.cash < c) return 'Fonds insuffisants.';
    UW.Eco.pay(s, c, 'other');
    r.intel = s.day;
    UW.Prog.addXP(s, 20);
    UW.State.log(s, `Dossier compilé sur ${r.name} : trésorerie ${U.money(r.cash)}, ${Rv.count(r)} affaires.`, 'info');
    return null;
  };
  Rv.sabotage = function (s, r, did) {
    if (!(r.presence[did] > 0)) return 'Aucune affaire rivale dans ce quartier.';
    const c = Rv.sabotageCost(s, r);
    if (s.player.cash < c) return 'Fonds insuffisants.';
    if (!UW.Prog.useEnergy(s, 25)) return 'Énergie insuffisante (25).';
    UW.Eco.pay(s, c, 'other');
    const ok = Math.random() < Rv.sabotageChance(s, r);
    r.relation = U.clamp(r.relation - (ok ? 25 : 15), -100, 100);
    if (ok) {
      r.presence[did]--;
      r.cash -= Rv.bizValue(s, r) * 0.3;
      s.stats.sabotageWins++;
      UW.Prog.addHeat(s, 6);
      UW.Prog.addRep(s, -0.5);
      UW.Prog.addXP(s, 60 + r.tier * 20);
      UW.State.log(s, `Sabotage réussi contre ${r.name} à ${D.DISTRICTS.find((d) => d.id === did).name}.`, 'good');
      if (Rv.count(r) === 0 && r.cash < Rv.bizValue(s, r)) Rv.eliminate(s, r, 'sabotages');
      return { ok: true };
    }
    s.stats.sabotageFails++;
    UW.Prog.addHeat(s, 12);
    UW.Prog.addRep(s, -2);
    UW.State.log(s, `Sabotage raté contre ${r.name}. Vos hommes ont été repérés.`, 'bad');
    if (Math.random() < r.aggression * 0.5) Rv.attackPlayer(s, r);
    return { ok: false };
  };
  Rv.truce = function (s, r) {
    if (r.relation < -70) return `${r.boss} refuse de vous recevoir.`;
    const c = Rv.truceCost(s, r);
    if (s.player.cash < c) return 'Fonds insuffisants.';
    UW.Eco.pay(s, c, 'influence');
    r.relation = U.clamp(r.relation + 30, -100, 100);
    r.truce = 56;
    UW.State.log(s, `Trêve de 8 semaines conclue avec ${r.name}.`, 'good');
    return null;
  };
  Rv.buyout = function (s, r, did) {
    if (!(r.presence[did] > 0)) return 'Aucune affaire rivale dans ce quartier.';
    if (r.relation < -50) return `${r.boss} refuse de vous vendre quoi que ce soit.`;
    const dd = D.DISTRICTS.find((d) => d.id === did);
    if (!Rv.isUnlocked(s, dd)) return 'Quartier verrouillé pour vous.';
    const c = Rv.buyoutCost(s, r);
    if (!UW.Eco.invest(s, c)) return 'Fonds insuffisants.';
    r.presence[did]--;
    r.cash += c * 0.8;
    r.relation = U.clamp(r.relation - 5, -100, 100);
    // convertit en une entreprise de valeur comparable
    const types = Object.keys(D.BTYPES).filter((t) => D.BTYPES[t].lvl <= s.player.level && (!D.BTYPES[t].inf || s.player.inf >= D.BTYPES[t].inf));
    const target = c / s.eco.pi;
    const type = types.reduce((best, t) => (Math.abs(Math.log(D.BTYPES[t].cost / target)) < Math.abs(Math.log(D.BTYPES[best].cost / target)) ? t : best), types[0]);
    const T = D.BTYPES[type];
    s.businesses.push({ id: U.uid('biz'), type, district: did, name: `${T.name} (ex-${r.name})`, level: 1, staff: T.staff, price: 'normal', marketing: 0, quality: 55,
      managerId: null, hostId: null, invested: c, openedDay: s.day, totalProfit: 0, hist: [], lastRev: 0, lastCost: 0, closed: 0, mods: [] });
    s.stats.bizOpened++;
    UW.Prog.addXP(s, 80 + Math.sqrt(c) * 0.5);
    UW.State.log(s, `Rachat d'une affaire de ${r.name} à ${dd.name} → ${T.name}.`, 'good');
    if (Rv.count(r) === 0 && r.cash < Rv.bizValue(s, r)) Rv.eliminate(s, r, 'rachat');
    return null;
  };
  Rv.absorb = function (s, r) {
    if (!Rv.canAbsorb(s, r)) return 'Ce rival est encore trop puissant pour être absorbé.';
    const c = Rv.absorbCost(s, r);
    if (!UW.Eco.invest(s, c)) return 'Fonds insuffisants.';
    UW.Eco.capitalIn(s, Math.max(0, r.cash)); // vous récupérez leur trésorerie
    r.cash = 0;
    Rv.eliminate(s, r, 'absorbé par votre empire');
    UW.Prog.addRep(s, 6);
    UW.Prog.addInf(s, 6);
    UW.Prog.addXP(s, 2000);
    return null;
  };
})(window.UW);
