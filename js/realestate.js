/* UNDERWORLD — immobilier */
(function (UW) {
  const U = UW.U, D = UW.D;
  const R = (UW.Estate = {});

  R.T = (p) => D.PTYPES[p.type];
  const dist = (s, id) => s.districts.find((d) => d.id === id);
  const ddef = (id) => D.DISTRICTS.find((d) => d.id === id);

  R.value = function (s, p) {
    const T = R.T(p);
    return T.value * ddef(p.district).land * dist(s, p.district).prosperity * s.eco.re * s.eco.pi *
      (0.55 + p.condition / 220) * (1 + 0.1 * (p.upg || 0)) * (1 + UW.Mods.get(s, 'value'));
  };
  /** Loyer de marché mensuel. */
  R.marketRent = function (s, p) {
    const T = R.T(p);
    return T.rent * ddef(p.district).land * dist(s, p.district).prosperity * Math.pow(s.eco.re, 0.4) * s.eco.pi *
      (0.5 + p.condition / 200) * (1 + 0.1 * (p.upg || 0)) * (1 + UW.Mods.get(s, 'rent'));
  };
  R.askedRent = (s, p) => R.marketRent(s, p) * (p.rentPct || 1);
  R.listingPrice = (s, l) => R.value(s, l) * l.priceF * (1 - UW.Mods.get(s, 'buy'));
  R.renovateCost = (s, p) => R.value(s, p) * 0.07;
  R.improveCost = (s, p) => R.value(s, p) * 0.12 * ((p.upg || 0) + 1);
  R.sellPrice = (s, p) => R.value(s, p) * 0.97 * (1 + UW.Mods.get(s, 'sell'));

  R.refreshListings = function (s, bargain) {
    const nw = Math.max(20000, UW.Eco.netWorth(s));
    const districts = UW.Rivals.unlockedDistricts(s);
    const types = Object.keys(D.PTYPES).filter((t) => D.PTYPES[t].lvl <= s.player.level + 2);
    const n = U.rint(8, 12);
    const out = [];
    for (let i = 0; i < n; i++) {
      const d = U.pick(districts);
      // privilégie les biens accessibles mais garde de l'ambition
      const affordable = types.filter((t) => D.PTYPES[t].value * d.land * s.eco.pi <= nw * 3);
      const t = U.pick(affordable.length && Math.random() < 0.8 ? affordable : types);
      out.push({ id: U.uid('lst'), type: t, district: d.id, condition: U.rint(30, 95), upg: 0, priceF: U.rfloat(0.82, 1.15), day: s.day });
    }
    if (bargain) out.push({ id: U.uid('lst'), type: U.pick(types), district: U.pick(districts).id, condition: U.rint(50, 90), upg: 0, priceF: 0.7, day: s.day, bargain: true });
    s.listings = out;
  };

  R.buy = function (s, lid) {
    const l = s.listings.find((x) => x.id === lid);
    if (!l) return 'Annonce expirée.';
    const price = R.listingPrice(s, l);
    if (!UW.Eco.invest(s, price)) return 'Fonds insuffisants.';
    const p = { id: U.uid('prop'), type: l.type, district: l.district, condition: l.condition, upg: 0, purchase: price, day: s.day,
      rented: false, tenant: false, rentPct: 1, hostBiz: null, income: 0 };
    s.properties.push(p);
    s.listings = s.listings.filter((x) => x !== l);
    s.stats.propsBought++;
    UW.Prog.addXP(s, 25 + Math.sqrt(price) * 0.35);
    UW.Prog.addRep(s, 0.3 + Math.log10(price) * 0.1);
    UW.State.log(s, `Achat : ${R.T(p).name} — ${ddef(p.district).name} pour ${U.money(price)}.`, 'good');
    return null;
  };

  R.removeProperty = function (s, p) {
    if (s.player.home === p.id) s.player.home = null;
    if (p.hostBiz) { const b = s.businesses.find((x) => x.id === p.hostBiz); if (b) b.hostId = null; }
    s.properties = s.properties.filter((x) => x !== p);
  };
  R.sell = function (s, p) {
    const v = R.sellPrice(s, p);
    R.removeProperty(s, p);
    UW.Eco.capitalIn(s, v);
    UW.State.log(s, `Vente : ${R.T(p).name} pour ${U.money(v)} (achat ${U.money(p.purchase)}).`, v >= p.purchase ? 'good' : 'info');
    return null;
  };

  R.setRent = function (s, p, pct) {
    if (s.player.home === p.id) return 'Vous habitez ce bien.';
    if (p.hostBiz) return 'Ce local héberge une de vos entreprises.';
    p.rented = true;
    p.rentPct = U.clamp(+pct || 1, 0.7, 1.5);
    return null;
  };
  R.stopRent = function (s, p) {
    if (p.tenant) UW.Prog.addRep(s, -0.5);
    p.rented = false;
    p.tenant = false;
    return null;
  };
  R.renovate = function (s, p) {
    if (p.condition >= 99) return 'Le bien est déjà en parfait état.';
    const c = R.renovateCost(s, p);
    if (!UW.Eco.invest(s, c)) return 'Fonds insuffisants.';
    p.condition = Math.min(100, p.condition + 35);
    UW.Prog.addXP(s, 10 + Math.sqrt(c) * 0.2);
    return null;
  };
  R.improve = function (s, p) {
    if ((p.upg || 0) >= 5) return 'Améliorations au maximum.';
    const c = R.improveCost(s, p);
    if (!UW.Eco.invest(s, c)) return 'Fonds insuffisants.';
    p.upg = (p.upg || 0) + 1;
    UW.Prog.addXP(s, 15 + Math.sqrt(c) * 0.25);
    return null;
  };
  R.moveIn = function (s, p) {
    if (!R.T(p).home) return 'Ce bien n\'est pas habitable.';
    if (p.rented) { if (p.tenant) UW.Prog.addRep(s, -1); p.rented = false; p.tenant = false; }
    s.player.home = p.id;
    UW.State.log(s, `Vous emménagez : ${R.T(p).name}, ${ddef(p.district).name}.`, 'good');
    return null;
  };
  R.moveOut = function (s) { s.player.home = null; return null; };
  R.host = function (s, p, bizId) {
    if (!R.T(p).hosts) return 'Ce bien ne peut pas accueillir d\'entreprise.';
    if (p.rented) return 'Le bien est en location.';
    if (p.hostBiz) { const ob = s.businesses.find((x) => x.id === p.hostBiz); if (ob) ob.hostId = null; p.hostBiz = null; }
    if (!bizId) return null;
    const b = s.businesses.find((x) => x.id === bizId);
    if (!b || b.district !== p.district) return 'L\'entreprise doit être dans le même quartier.';
    if (b.hostId) { const op = s.properties.find((x) => x.id === b.hostId); if (op) op.hostBiz = null; }
    p.hostBiz = b.id;
    b.hostId = p.id;
    return null;
  };

  R.daily = function (s) {
    for (const p of s.properties) {
      p.condition = Math.max(0, p.condition - (p.tenant ? 0.045 : 0.025));
      UW.Eco.pay(s, R.value(s, p) * 0.00005, 'upkeep');
      if (p.rented) {
        if (!p.tenant) {
          const chance = U.clamp(0.12 * Math.pow(1 / p.rentPct, 4) * (0.6 + p.condition / 250), 0.004, 0.6);
          if (Math.random() < chance) { p.tenant = true; p.tenantSince = s.day; }
        } else {
          const r = R.askedRent(s, p) / U.DPM;
          UW.Eco.earn(s, r, 'rent');
          p.income = (p.income || 0) + r;
          const leave = 0.002 * Math.pow(p.rentPct, 4) * (p.condition < 40 ? 2.5 : 1);
          if (Math.random() < leave) { p.tenant = false; UW.State.log(s, `Votre locataire quitte ${R.T(p).name} (${ddef(p.district).name}).`, 'info'); }
        }
      }
    }
    if (!s.player.home) UW.Eco.pay(s, D.DEFAULT_HOME.rentMonthly * s.eco.pi / U.DPM, 'housing');
    else {
      const h = s.properties.find((p) => p.id === s.player.home);
      if (h && R.T(h).rep) UW.Prog.addRep(s, R.T(h).rep);
    }
  };

  R.monthlyValues = function (s) {
    for (const d of s.districts) {
      // la prospérité dérive selon l'économie et revient vers 1
      const ph = s.eco.phase;
      const pull = ph === 'boom' ? 0.012 : ph === 'recession' ? -0.014 : ph === 'expansion' ? 0.005 : 0;
      // vos investissements dynamisent le quartier
      const mine = s.businesses.filter((b) => b.district === d.id).length + s.properties.filter((p) => p.district === d.id && p.condition > 60).length * 0.5;
      const invest = Math.min(0.02, mine * 0.002);
      d.prosperity = U.clamp(d.prosperity + pull + invest + (1.05 - d.prosperity) * 0.04 + U.gauss() * 0.015, 0.5, 1.6);
    }
  };
})(window.UW);
