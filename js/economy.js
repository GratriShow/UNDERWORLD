/* UNDERWORLD — économie : grand livre, cycle, inflation, bourse, crédit, impôts */
(function (UW) {
  const U = UW.U, D = UW.D;
  const E = (UW.Eco = {});

  E.INC = { biz: 'Entreprises', rent: 'Loyers', hustle: 'Petits boulots', div: 'Dividendes', mission: 'Missions & succès', other: 'Autres' };
  E.EXP = { bizcost: 'Charges d\'exploitation', staff: 'Salaires employés', npc: 'Réseau (PNJ)', housing: 'Logement', upkeep: 'Entretien immobilier',
    interest: 'Intérêts & crédit', tax: 'Impôts', fines: 'Amendes & pots-de-vin', influence: 'Influence & mécénat', other: 'Autres' };

  const add = (obj, k, v) => (obj[k] = (obj[k] || 0) + v);

  E.earn = function (s, amt, cat = 'other') {
    if (!(amt > 0)) return;
    s.player.cash += amt;
    add(s.ledger.today.inc, cat, amt);
    add(s.ledger.month.inc, cat, amt);
    s.stats.totalEarned += amt;
  };
  /** Dépense d'exploitation (peut rendre le cash négatif). */
  E.pay = function (s, amt, cat = 'other') {
    if (!(amt > 0)) return;
    s.player.cash -= amt;
    add(s.ledger.today.exp, cat, amt);
    add(s.ledger.month.exp, cat, amt);
    s.stats.totalSpent += amt;
  };
  /** Investissement (hors compte de résultat). Retourne false si fonds insuffisants. */
  E.invest = function (s, amt, label = 'Investissement') {
    if (amt > s.player.cash + 1e-6) return false;
    s.player.cash -= amt;
    add(s.ledger.month, 'inv', amt);
    s.stats.totalSpent += amt;
    return true;
  };
  E.capitalIn = function (s, amt) {
    s.player.cash += amt;
    s.stats.totalEarned += amt;
  };
  E.sumObj = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  E.net = (period) => (period ? E.sumObj(period.inc) - E.sumObj(period.exp) : 0);

  /* ---------- Patrimoine ---------- */
  E.debt = (s) => U.sum(s.loans, (l) => l.remaining);
  E.stockValue = (s) => U.sum(s.stocks, (st) => st.shares * st.price);
  E.bizValue = (s) => U.sum(s.businesses, (b) => UW.Biz.value(s, b));
  E.estateValue = (s) => U.sum(s.properties, (p) => UW.Estate.value(s, p));
  E.netWorth = (s) => s.player.cash + E.bizValue(s) + E.estateValue(s) + E.stockValue(s) - E.debt(s);

  /* ---------- Modificateurs temporaires ---------- */
  E.demandMod = function (s, cat, districtId) {
    let m = 1;
    for (const md of s.eco.mods) if (md.cat === 'all' || md.cat === cat) m *= md.mult;
    if (districtId) {
      const d = s.districts.find((x) => x.id === districtId);
      for (const md of d.mods) if (md.cat === 'all' || md.cat === cat) m *= md.mult;
    }
    if (UW.World) m *= UW.World.demand(s, cat, districtId);
    return m;
  };
  E.addCityMod = (s, cat, mult, days, label) => s.eco.mods.push({ cat, mult, days, label });
  E.addDistrictMod = (s, did, cat, mult, days, label) => s.districts.find((d) => d.id === did).mods.push({ cat, mult, days, label });

  /* ---------- Tick quotidien ---------- */
  E.daily = function (s) {
    const e = s.eco;
    const ph = D.PHASES[e.phase];
    // Cycle
    e.phaseDays--;
    if (e.phaseDays <= 0) {
      const next = U.pick(ph.next);
      e.phase = next;
      e.phaseDays = next === 'boom' ? U.rint(50, 110) : next === 'recession' ? U.rint(55, 120) : U.rint(70, 170);
      const n = D.PHASES[next];
      UW.State.news(s, `Conjoncture : l'économie de Port-Sombre entre en phase « ${n.name} ».`);
      UW.State.log(s, `L'économie entre en phase ${n.name}.`, next === 'recession' ? 'bad' : 'good');
      UW.UI && UW.UI.toast(`Économie : ${n.name}`, next === 'recession' ? 'bad' : 'info');
    }
    const target = D.PHASES[e.phase].demand;
    e.demand = U.lerp(e.demand, target, 0.03);
    // Inflation
    e.pi *= 1 + e.infl / 100 / U.DPY;
    e.rate = U.clamp(e.infl + 1.5 + (e.phase === 'boom' ? 1 : 0) - (e.phase === 'recession' ? 0.8 : 0), 0.5, 15);
    // Marché
    const drift = D.PHASES[e.phase].drift;
    const mret = drift + 0.011 * U.gauss();
    e.mkt *= 1 + mret;
    e.re *= 1 + D.PHASES[e.phase].re + 0.002 * U.gauss();
    e.re = U.clamp(e.re, 0.55, 2.2);
    for (const st of s.stocks) {
      const def = D.STOCKS.find((d) => d.id === st.id);
      st.prev = st.price;
      const r = mret * def.beta + def.vol * U.gauss() * 0.8 + (e.infl / 100 / U.DPY);
      st.price = Math.max(1, st.price * (1 + r));
      st.hist.push(+st.price.toFixed(2));
      if (st.hist.length > 120) st.hist.shift();
    }
    // Modificateurs temporaires
    const tick = (arr) => { for (const m of arr) m.days--; return arr.filter((m) => m.days > 0); };
    e.mods = tick(e.mods);
    for (const d of s.districts) d.mods = tick(d.mods);
  };

  E.monthly = function (s) {
    const e = s.eco;
    // inflation : marche aléatoire tirée par le cycle
    const pull = e.phase === 'boom' ? 0.35 : e.phase === 'recession' ? -0.35 : 0.05;
    e.infl = U.clamp(e.infl + pull + U.gauss() * 0.35 + (2.2 - e.infl) * 0.08, 0, 9);
    // dividendes
    let divs = 0;
    for (const st of s.stocks) {
      const def = D.STOCKS.find((d) => d.id === st.id);
      if (st.shares > 0 && def.div > 0) divs += st.shares * st.price * def.div * (1 + UW.Mods.get(s, 'stock_div'));
    }
    if (divs > 0) { E.earn(s, divs, 'div'); UW.State.log(s, `Dividendes versés : ${U.money(divs)}.`, 'good'); }
    // impôts sur le bénéfice des entreprises du mois
    const m = s.ledger.month;
    const bizProfit = (m.inc.biz || 0) - (m.exp.bizcost || 0) - (m.exp.staff || 0);
    if (bizProfit > 0) {
      const rate = E.taxRate(s, bizProfit);
      const tax = bizProfit * rate;
      E.pay(s, tax, 'tax');
      s.stats.taxesPaid += tax;
      UW.State.log(s, `Impôt sur les sociétés : ${U.money(tax)} (${U.pct(rate)}).`, 'info');
    }
    // prêts
    for (const l of s.loans) {
      const interest = l.remaining * (l.rate / 100 / 12);
      const pay = Math.min(l.monthly, l.remaining + interest);
      const principal = pay - interest;
      E.pay(s, interest, 'interest');
      s.player.cash -= principal;
      s.stats.totalSpent += principal;
      l.remaining = Math.max(0, l.remaining - principal);
      l.paid++;
    }
    const before = s.loans.length;
    s.loans = s.loans.filter((l) => l.remaining > 0.5);
    if (s.loans.length < before) { s.stats.loansRepaid += before - s.loans.length; UW.State.log(s, 'Un prêt est intégralement remboursé.', 'good'); }
  };

  /** Impôt progressif par tranches mensuelles de bénéfice (indexées sur les prix). */
  E.TAX_BRACKETS = [[40000, 0.22], [200000, 0.28], [Infinity, 0.34]];
  E.lastBizProfit = (s) => { const m = s.ledger.lastMonth; return m ? (m.inc.biz || 0) - (m.exp.bizcost || 0) - (m.exp.staff || 0) : 0; };
  E.taxGross = function (s, profit) {
    let tax = 0, lo = 0;
    for (const [hi, r] of E.TAX_BRACKETS) {
      const top = hi * s.eco.pi;
      if (profit > lo) tax += (Math.min(profit, top) - lo) * r;
      lo = top;
    }
    return tax;
  };
  E.taxRate = function (s, profit) {
    if (profit === undefined) profit = E.lastBizProfit(s);
    const gross = profit > 0 ? E.taxGross(s, profit) / profit : 0.22;
    // influence et comptables réduisent l'impôt en proportion (au plus de moitié) : les tranches hautes restent lourdes
    return U.clamp(gross * (1 - Math.min(0.5, UW.Mods.get(s, 'tax') * 2)), 0.06, 0.34);
  };

  /* ---------- Crédit ---------- */
  E.loanRate = function (s) {
    const p = s.player;
    let r = s.eco.rate + 2.5 + Math.max(0, 30 - p.rep) / 12 + p.heat / 25;
    r *= 1 - UW.Mods.get(s, 'interest');
    r -= UW.Mods.role(s, 'banquier') * 0.25;
    return U.clamp(r, 0.8, 30);
  };
  E.creditLimit = function (s) {
    const nw = Math.max(0, E.netWorth(s) + E.debt(s));
    const lm = s.ledger.lastMonth ? Math.max(0, E.net(s.ledger.lastMonth)) : 0;
    const base = (nw * 0.55 + lm * 6) * (0.6 + s.player.rep / 100 * 0.6) * (1 + UW.Mods.get(s, 'credit'));
    return Math.max(0, Math.max(2000 * s.eco.pi, base) - E.debt(s));
  };
  E.monthlyPayment = (P, ratePct, n) => { const r = ratePct / 100 / 12; return r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n)); };
  E.takeLoan = function (s, amount, months) {
    amount = Math.floor(amount);
    if (amount <= 0) return 'Montant invalide.';
    if (amount > E.creditLimit(s) + 1) return 'Montant supérieur à votre plafond de crédit.';
    const rate = E.loanRate(s);
    const loan = { id: U.uid('loan'), principal: amount, remaining: amount, rate, months, monthly: E.monthlyPayment(amount, rate, months), paid: 0, day: s.day };
    s.loans.push(loan);
    E.capitalIn(s, amount);
    s.stats.loansTaken++;
    UW.State.log(s, `Prêt de ${U.money(amount)} sur ${months} mois à ${U.num2(rate)} %.`, 'info');
    return null;
  };
  E.repay = function (s, id, amount) {
    const l = s.loans.find((x) => x.id === id);
    if (!l) return 'Prêt introuvable.';
    amount = Math.min(amount, l.remaining);
    if (amount > s.player.cash) return 'Fonds insuffisants.';
    s.player.cash -= amount;
    l.remaining -= amount;
    if (l.remaining <= 0.5) {
      s.loans = s.loans.filter((x) => x !== l);
      s.stats.loansRepaid++;
      UW.State.log(s, `Prêt de ${U.money(l.principal)} soldé.`, 'good');
    } else {
      const left = Math.max(1, l.months - l.paid);
      l.monthly = E.monthlyPayment(l.remaining, l.rate, left);
    }
    return null;
  };

  /* ---------- Bourse ---------- */
  E.buyStock = function (s, id, qty) {
    const st = s.stocks.find((x) => x.id === id);
    qty = Math.floor(qty);
    if (!st || qty <= 0) return 'Quantité invalide.';
    const cost = qty * st.price * 1.005; // frais 0,5 %
    if (!E.invest(s, cost)) return 'Fonds insuffisants.';
    st.avg = (st.avg * st.shares + st.price * qty) / (st.shares + qty);
    st.shares += qty;
    return null;
  };
  E.sellStock = function (s, id, qty) {
    const st = s.stocks.find((x) => x.id === id);
    qty = Math.min(Math.floor(qty), st ? st.shares : 0);
    if (!st || qty <= 0) return 'Quantité invalide.';
    const proceeds = qty * st.price * 0.995;
    const gain = (st.price - st.avg) * qty;
    st.shares -= qty;
    if (st.shares === 0) st.avg = 0;
    E.capitalIn(s, proceeds);
    if (gain > 0) s.stats.stockGains += gain;
    return null;
  };

  /* ---------- Découvert ---------- */
  E.overdraft = function (s) {
    if (s.player.cash >= 0) { s.stats.daysNegative = 0; return; }
    const interest = -s.player.cash * (s.eco.rate + 9) / 100 / U.DPY;
    E.pay(s, interest, 'interest');
    s.stats.daysNegative++;
    if (s.stats.daysNegative === 7) {
      UW.UI && UW.UI.toast('Compte à découvert depuis 7 jours : la banque menace de saisir vos biens.', 'bad');
      UW.State.log(s, 'La banque vous adresse une mise en demeure (découvert).', 'bad');
    }
    if (s.stats.daysNegative >= 21) {
      E.seize(s);
      s.stats.daysNegative = 10;
    }
  };
  E.seize = function (s) {
    const assets = [
      ...s.properties.map((p) => ({ kind: 'p', o: p, v: UW.Estate.value(s, p) })),
      ...s.businesses.map((b) => ({ kind: 'b', o: b, v: UW.Biz.value(s, b) })),
    ].sort((a, b) => a.v - b.v);
    const stockVal = E.stockValue(s);
    if (stockVal > 0) {
      for (const st of s.stocks) if (st.shares) E.sellStock(s, st.id, st.shares);
      UW.State.log(s, 'Saisie : la banque a liquidé votre portefeuille d\'actions.', 'bad');
      return;
    }
    const a = assets[0];
    if (!a) { UW.Prog.addRep(s, -3); return; }
    if (a.kind === 'p') UW.Estate.removeProperty(s, a.o);
    else UW.Biz.remove(s, a.o);
    E.capitalIn(s, a.v * 0.65);
    UW.Prog.addRep(s, -4);
    UW.State.log(s, `Saisie bancaire : un actif a été vendu aux enchères pour ${U.money(a.v * 0.65)}.`, 'bad');
    UW.UI && UW.UI.toast('Saisie bancaire ! Un actif a été vendu aux enchères.', 'bad');
  };
})(window.UW);
