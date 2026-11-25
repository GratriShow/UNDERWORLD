/* UNDERWORLD — entreprises */
(function (UW) {
  const U = UW.U, D = UW.D;
  const B = (UW.Biz = {});

  B.T = (b) => D.BTYPES[b.type];
  B.recStaff = (b) => Math.ceil(B.T(b).staff * (1 + 0.15 * (b.level - 1)));
  B.maxStaff = (b) => B.recStaff(b) * 2;
  B.dist = (s, id) => s.districts.find((d) => d.id === id);
  B.manager = (s, b) => (b.managerId ? s.npcs.find((n) => n.id === b.managerId) : null);
  B.host = (s, b) => (b.hostId ? s.properties.find((p) => p.id === b.hostId) : null);
  /** Coût d'ouverture : +12 % par entreprise du même type déjà possédée (saturation de la marque). */
  B.openCost = (s, type) => D.BTYPES[type].cost * s.eco.pi * (1 - UW.Mods.get(s, 'buy')) * Math.pow(1.12, s.businesses.filter((b) => b.type === type).length);
  /** Complexité d'empire : chaque entreprise au-delà de 5 alourdit les charges fixes de toutes (+1,5 %). */
  B.complexity = (s) => 1 + 0.015 * Math.max(0, s.businesses.length - 5) * (1 - Math.min(0.5, UW.Mods.get(s, 'cost_fixed')));
  B.upgradeCost = (s, b) => B.T(b).cost * s.eco.pi * 0.6 * Math.pow(1.6, b.level - 1);

  B.competition = function (s, b) {
    let rivals = 0;
    for (const r of s.rivals) if (r.alive) rivals += r.presence[b.district] || 0;
    if (UW.World) rivals += UW.World.indep(s, b.district) * 0.5;
    const dup = s.businesses.filter((x) => x !== b && x.type === b.type && x.district === b.district).length;
    // cannibalisation : vos autres affaires de la même catégorie dans le quartier se partagent la clientèle
    const cat = D.BTYPES[b.type].cat;
    const sameCat = s.businesses.filter((x) => x !== b && x.type !== b.type && x.district === b.district && D.BTYPES[x.type].cat === cat).length;
    return Math.max(0.62, 1 / (1 + 0.03 * rivals)) * Math.pow(0.88, dup) * Math.pow(0.95, sameCat);
  };

  B.managerPower = function (s, b) {
    const m = B.manager(s, b);
    if (!m) return 0;
    return UW.Mods.npcPower(m) * (m.role === 'gerant' ? 1 : 0.5) * (1 + s.player.skills.leadership * 0.1);
  };

  /** Calcule revenus et charges d'une journée (sans aléa si preview). */
  B.compute = function (s, b, noise = false) {
    const T = B.T(b);
    const d = B.dist(s, b.district);
    const dd = D.DISTRICTS.find((x) => x.id === b.district);
    const pol = D.PRICE_POLICIES[b.price];
    const mk = D.MARKETING[b.marketing];
    const rec = B.recStaff(b);
    const ratio = b.staff / rec;
    const staffF = b.staff === 0 ? (T.staff <= 1 ? 0.55 : 0.2) : ratio <= 1 ? 0.3 + 0.7 * ratio : 1 + 0.2 * (1 - 1 / ratio);
    const priceF = b.price === 'premium' && b.quality < 55 ? 1.04 : pol.rev;
    const mp = B.managerPower(s, b);
    const ctrl = UW.Rivals.control(s, b.district).player > 0.5 ? 1.1 : 1;
    const f = {
      niveau: 1 + 0.15 * (b.level - 1),
      demande: dd.demand[T.cat],
      prospérité: d.prosperity,
      économie: s.eco.demand,
      prix: priceF,
      effectif: staffF,
      qualité: 0.75 + b.quality / 200,
      marketing: mk.mult,
      concurrence: B.competition(s, b),
      gérant: 1 + 0.025 * mp,
      contrôle: ctrl,
      bonus: UW.Mods.revMult(s, T.cat),
      événements: 1,
    };
    // modificateurs propres à l'entreprise
    let bm = 1;
    for (const m of b.mods || []) bm *= m.mult;
    f['événements'] = UW.Eco.demandMod(s, T.cat, b.district) * bm;
    let rev = T.rev * Math.pow(s.eco.pi, 0.95);
    for (const k in f) rev *= f[k];
    if (noise) rev *= U.rfloat(0.9, 1.1);
    const landF = 0.6 + 0.4 * dd.land * d.prosperity;
    let fixed = T.fixed * (1 + 0.1 * (b.level - 1)) * s.eco.pi * landF * (b.hostId ? 0.65 : 1) * (1 - UW.Mods.get(s, 'cost_fixed')) * (1 - 0.012 * mp) * B.complexity(s);
    const staffCost = b.staff * T.wage * s.eco.pi * (1 - UW.Mods.get(s, 'wage'));
    const mkt = T.rev * s.eco.pi * mk.pct * (1 + 0.15 * (b.level - 1));
    if (b.closed > 0) { rev = 0; fixed *= 0.5; }
    const costs = fixed + staffCost + mkt;
    return { rev, fixed, staffCost, mkt, costs, net: rev - costs, f };
  };

  /** Surcharge de direction : au-delà de 8 affaires, celles sans gérant se dégradent (−1 qualité cible par affaire, max −25). */
  B.overload = (s, b) => (b.managerId ? 0 : Math.min(25, Math.max(0, s.businesses.length - 8)));
  B.qualityTarget = function (s, b) {
    const ratio = b.staff / B.recStaff(b);
    return U.clamp(35 + b.level * 5 + D.MARKETING[b.marketing].q + D.PRICE_POLICIES[b.price].q + B.managerPower(s, b) * 1.5 +
      (ratio >= 1 ? 8 : -18 * (1 - ratio)) - B.overload(s, b), 5, 100);
  };

  B.daily = function (s) {
    let heat = 0, repDelta = 0, xp = 0;
    for (const b of s.businesses) {
      const c = B.compute(s, b, true);
      UW.Eco.earn(s, c.rev, 'biz');
      UW.Eco.pay(s, c.fixed + c.mkt, 'bizcost');
      UW.Eco.pay(s, c.staffCost, 'staff');
      s.stats.bizRevenue += c.rev;
      b.lastRev = c.rev;
      b.lastCost = c.costs;
      b.totalProfit += c.net;
      b.hist.push(Math.round(c.net));
      if (b.hist.length > 60) b.hist.shift();
      b.quality = U.lerp(b.quality, B.qualityTarget(s, b), 0.04);
      if (b.closed > 0) b.closed--;
      if (b.mods && b.mods.length) { for (const m of b.mods) m.days--; b.mods = b.mods.filter((m) => m.days > 0); }
      const T = B.T(b);
      if (T.heat) heat += T.heat > 0 ? T.heat * (1 + 0.1 * (b.level - 1)) : T.heat * (1 + 0.15 * (b.level - 1));
      repDelta += D.PRICE_POLICIES[b.price].rep + (b.quality > 80 ? 0.01 : b.quality < 30 ? -0.01 : 0);
      if (c.net > 0) xp += Math.log10(1 + c.net) * 0.3;
    }
    if (heat) UW.Prog.addHeat(s, heat);
    if (repDelta) UW.Prog.addRep(s, repDelta);
    if (xp) UW.Prog.addXP(s, xp, true);
  };

  B.avgNet = (b) => (b.hist.length ? U.sum(b.hist) / b.hist.length : 0);
  B.value = (s, b) => Math.max(0, 0.5 * b.invested + 60 * Math.max(0, B.avgNet(b)));
  B.dailyRevenueEstimate = (s) => U.sum(s.businesses, (b) => b.lastRev || 0);

  B.canOpen = function (s, type, district) {
    const T = D.BTYPES[type];
    const dd = D.DISTRICTS.find((x) => x.id === district);
    if (!T || !dd) return 'Choix invalide.';
    if (s.player.level < T.lvl) return `Niveau ${T.lvl} requis.`;
    if (T.inf && s.player.inf < T.inf) return `Influence ${T.inf} requise (licence).`;
    if (!UW.Rivals.isUnlocked(s, dd)) return `Quartier verrouillé (niveau ${dd.lvl}, réputation ${dd.rep}).`;
    if (s.player.cash < B.openCost(s, type)) return 'Fonds insuffisants.';
    return null;
  };

  B.open = function (s, type, district, name) {
    const err = B.canOpen(s, type, district);
    if (err) return err;
    const T = D.BTYPES[type];
    const cost = B.openCost(s, type);
    UW.Eco.invest(s, cost);
    const b = {
      id: U.uid('biz'), type, district, name: name || `${T.name} ${D.DISTRICTS.find((x) => x.id === district).name}`,
      level: 1, staff: T.staff, price: 'normal', marketing: 0, quality: 50, managerId: null, hostId: null,
      invested: cost, openedDay: s.day, totalProfit: 0, hist: [], lastRev: 0, lastCost: 0, closed: 0, mods: [],
    };
    s.businesses.push(b);
    // héberger automatiquement dans un local libre du quartier
    const free = s.properties.find((p) => D.PTYPES[p.type].hosts && p.district === district && !p.hostBiz && !p.rented);
    if (free) { free.hostBiz = b.id; b.hostId = free.id; }
    s.stats.bizOpened++;
    UW.Prog.addXP(s, 30 + Math.sqrt(cost) * 0.8);
    UW.Prog.addRep(s, 0.5 + Math.log10(cost) * 0.2);
    UW.State.log(s, `Ouverture : ${b.name} (${U.money(cost)}).`, 'good');
    return null;
  };

  B.upgrade = function (s, b) {
    if (b.level >= 10) return 'Niveau maximum atteint.';
    const cost = B.upgradeCost(s, b);
    if (!UW.Eco.invest(s, cost)) return 'Fonds insuffisants.';
    const oldRec = B.recStaff(b);
    b.level++;
    b.invested += cost;
    // embauche automatique pour suivre l'effectif conseillé si l'entreprise était bien staffée
    if (b.staff >= oldRec) {
      const add = B.recStaff(b) - b.staff;
      if (add > 0) { UW.Eco.pay(s, add * B.T(b).wage * s.eco.pi * 3, 'staff'); b.staff += add; }
    }
    s.stats.bizUpgrades++;
    UW.Prog.addXP(s, 15 + Math.sqrt(cost) * 0.5);
    UW.State.log(s, `${b.name} passe au niveau ${b.level}.`, 'good');
    return null;
  };

  B.setStaff = function (s, b, n) {
    n = U.clamp(Math.round(n), 0, B.maxStaff(b));
    const T = B.T(b);
    const delta = n - b.staff;
    if (delta === 0) return null;
    const unit = T.wage * s.eco.pi;
    const cost = delta > 0 ? delta * unit * 3 : -delta * unit * 5; // recrutement / indemnités
    if (cost > s.player.cash) return `Il faut ${U.money(cost)} (${delta > 0 ? 'frais de recrutement' : 'indemnités'}).`;
    UW.Eco.pay(s, cost, 'staff');
    b.staff = n;
    if (delta < 0 && -delta >= 3) UW.Prog.addRep(s, -0.3 * Math.min(10, -delta));
    return null;
  };

  B.setPrice = (s, b, p) => { if (D.PRICE_POLICIES[p]) b.price = p; return null; };
  B.setMarketing = (s, b, m) => { if (D.MARKETING[m]) b.marketing = +m; return null; };
  B.rename = (s, b, name) => { name = String(name || '').trim().slice(0, 40); if (!name) return 'Nom vide.'; b.name = name; return null; };

  B.assignManager = function (s, b, npcId) {
    const prev = B.manager(s, b);
    if (prev) prev.assignedTo = null;
    b.managerId = null;
    if (!npcId) return null;
    const n = s.npcs.find((x) => x.id === npcId);
    if (!n || !n.hired) return 'PNJ indisponible.';
    if (n.assignedTo) { const ob = s.businesses.find((x) => x.id === n.assignedTo); if (ob) ob.managerId = null; }
    n.assignedTo = b.id;
    b.managerId = n.id;
    return null;
  };

  B.remove = function (s, b) {
    const m = B.manager(s, b);
    if (m) m.assignedTo = null;
    const h = B.host(s, b);
    if (h) h.hostBiz = null;
    s.businesses = s.businesses.filter((x) => x !== b);
  };
  B.sellPrice = (s, b) => B.value(s, b) * (1 + UW.Mods.get(s, 'sell'));
  B.sell = function (s, b) {
    const p = B.sellPrice(s, b);
    B.remove(s, b);
    UW.Eco.capitalIn(s, p);
    UW.State.log(s, `Vente de ${b.name} pour ${U.money(p)}.`, 'info');
    return null;
  };
})(window.UW);
