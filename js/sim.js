/* UNDERWORLD — orchestrateur de simulation */
(function (UW) {
  const U = UW.U;
  const Sim = (UW.Sim = {});

  Sim.snapshot = function (s) {
    const t = s.ledger.today;
    const snap = {
      d: s.day, cash: Math.round(s.player.cash), nw: Math.round(UW.Eco.netWorth(s)),
      inc: Math.round(UW.Eco.sumObj(t.inc)), exp: Math.round(UW.Eco.sumObj(t.exp)),
      rep: +s.player.rep.toFixed(1), heat: +s.player.heat.toFixed(1), inf: +s.player.inf.toFixed(1),
      mkt: Math.round(s.eco.mkt), infl: +s.eco.infl.toFixed(2), pi: +s.eco.pi.toFixed(4),
    };
    s.hist.daily.push(snap);
    if (s.hist.daily.length > 400) s.hist.daily.shift();
    if (snap.nw > s.stats.peakNW) s.stats.peakNW = snap.nw;
    return snap;
  };

  Sim.closeMonth = function (s) {
    UW.Eco.monthly(s);
    UW.Estate.monthlyValues(s);
    UW.Rivals.monthly(s);
    const m = s.ledger.month;
    const prevDate = U.date(s.day - 1);
    const report = {
      label: `${U.MONTHS[prevDate.m]} ${prevDate.y}`, day: s.day - 1,
      inc: Object.assign({}, m.inc), exp: Object.assign({}, m.exp), inv: m.inv || 0,
      net: UW.Eco.net(m), nw: Math.round(UW.Eco.netWorth(s)), cash: Math.round(s.player.cash),
    };
    s.ledger.lastMonth = { inc: report.inc, exp: report.exp };
    s.ledger.reports.unshift(report);
    if (s.ledger.reports.length > 120) s.ledger.reports.length = 120;
    s.hist.monthly.push({ d: s.day - 1, label: report.label, nw: report.nw, cash: report.cash, inc: Math.round(UW.Eco.sumObj(report.inc)), exp: Math.round(UW.Eco.sumObj(report.exp)), net: Math.round(report.net), rep: s.player.rep, inf: s.player.inf, heat: s.player.heat });
    s.ledger.month = { inc: {}, exp: {} };
    UW.State.log(s, `Rapport de ${report.label} : résultat ${U.signed(report.net)}, patrimoine ${U.money(report.nw)}.`, report.net >= 0 ? 'good' : 'bad');
    UW.UI && UW.UI.toast(`Rapport de ${report.label} : ${U.signed(report.net)}`, report.net >= 0 ? 'good' : 'bad');
  };

  /** Simule une journée complète. */
  Sim.step = function (s) {
    s.ledger.today = { inc: {}, exp: {} };
    UW.Eco.daily(s);
    UW.Biz.daily(s);
    UW.Estate.daily(s);
    UW.Npc.daily(s);
    UW.Rivals.daily(s);
    UW.Prog.daily(s);
    UW.Eco.overdraft(s);
    UW.Events.daily(s);
    UW.Missions.daily(s);
    if (UW.World) UW.World.daily(s);
    if (UW.Goals) UW.Goals.daily(s);
    UW.Prog.checkAchievements(s);
    Sim.snapshot(s);
    s.day++;
    if (U.isWeekStart(s.day)) {
      UW.Estate.refreshListings(s);
      UW.Missions.refreshOffers(s);
      UW.Rivals.weekly(s);
      UW.Npc.weekly(s);
      if (UW.World) UW.World.weekly(s);
      if (UW.Goals) UW.Goals.weekly(s);
      if (UW.Opps) UW.Opps.weekly(s);
      if (s.settings.autosave) UW.State.save(s, 'auto');
    }
    if (U.isMonthStart(s.day)) {
      if (UW.World) { UW.World.monthly(s); UW.World.monthlyPartners(s); }
      if (UW.Opps) UW.Opps.monthly(s);
      Sim.closeMonth(s);
    }
  };
})(window.UW);
