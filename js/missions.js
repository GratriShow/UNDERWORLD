/* UNDERWORLD — missions principales et secondaires */
(function (UW) {
  const U = UW.U, D = UW.D;
  const Ms = (UW.Missions = {});
  const toast = (m, t) => UW.UI && UW.UI.toast(m, t);

  Ms.MAX_ACTIVE = 3;
  Ms.current = (s) => D.MAIN[s.missions.main] || null;
  Ms.tpl = (id) => D.SIDE.find((t) => t.id === id);

  Ms.checkMain = function (s) {
    let m = Ms.current(s);
    let guard = 0;
    while (m && guard++ < 3) {
      let p = 0;
      try { p = m.prog(s); } catch (e) { p = 0; }
      if (p < 1) return;
      UW.Prog.grant(s, m.reward, 'mission');
      s.missions.doneMain.push({ id: m.id, day: s.day });
      s.missions.main++;
      UW.State.log(s, `Chapitre accompli : « ${m.title} » (${UW.Prog.rewardText(m.reward)}).`, 'story');
      toast(`Chapitre accompli : ${m.title}`, 'achievement');
      if (s.missions.main >= D.MAIN.length) {
        s.flags.victory = s.day;
        UW.UI && UW.UI.queueEvent({ type: 'victory' });
        return;
      }
      const next = Ms.current(s);
      UW.UI && UW.UI.queueEvent({ type: 'chapter', done: m.id, next: next.id });
      m = next;
    }
  };

  Ms.makeOffer = function (s) {
    const tpls = D.SIDE.filter((t) => s.player.level >= t.lvl && (!t.cond || t.cond(s)));
    const t = U.pick(tpls);
    if (!t) return null;
    const g = t.gen(s);
    if (!g) return null;
    const givers = s.npcs.filter((n) => n.met && !n.rival);
    const giver = givers.length ? U.pick(givers) : null;
    const o = Object.assign({ id: U.uid('side'), tid: t.id, giver: giver ? giver.id : null, offered: s.day }, g);
    o.reward = t.reward(s, o);
    if (o.reward.cash) o.reward.cash = Math.round(o.reward.cash / 10) * 10;
    if (o.reward.xp) o.reward.xp = Math.round(o.reward.xp);
    return o;
  };
  Ms.refreshOffers = function (s) {
    const out = [];
    const used = new Set(s.missions.side.map((m) => m.tid));
    for (let i = 0; i < 12 && out.length < 3; i++) {
      const o = Ms.makeOffer(s);
      if (o && !used.has(o.tid)) { out.push(o); used.add(o.tid); }
    }
    s.missions.offers = out;
  };

  Ms.accept = function (s, id) {
    if (s.missions.side.length >= Ms.MAX_ACTIVE) return `Maximum ${Ms.MAX_ACTIVE} missions actives.`;
    const o = s.missions.offers.find((x) => x.id === id);
    if (!o) return 'Offre expirée.';
    // rebase des compteurs au moment de l'acceptation
    const fresh = Ms.tpl(o.tid).gen(s);
    if (fresh && fresh.base !== undefined) o.base = fresh.base;
    o.deadline = s.day + o.days;
    s.missions.side.push(o);
    s.missions.offers = s.missions.offers.filter((x) => x !== o);
    return null;
  };
  Ms.abandon = function (s, id) {
    const m = s.missions.side.find((x) => x.id === id);
    if (!m) return null;
    s.missions.side = s.missions.side.filter((x) => x !== m);
    UW.Prog.addRep(s, -1);
    const g = s.npcs.find((n) => n.id === m.giver);
    if (g) g.relation = U.clamp(g.relation - 6, -100, 100);
    s.stats.sideFailed++;
    return null;
  };

  Ms.daily = function (s) {
    for (const m of s.missions.side.slice()) {
      const t = Ms.tpl(m.tid);
      let ok = false;
      try { ok = t.check(s, m); } catch (e) { ok = false; }
      const g = s.npcs.find((n) => n.id === m.giver);
      if (ok) {
        UW.Prog.grant(s, m.reward, 'mission');
        if (g) g.relation = U.clamp(g.relation + 10, -100, 100);
        s.stats.sideDone++;
        s.missions.side = s.missions.side.filter((x) => x !== m);
        UW.State.log(s, `Mission réussie : ${m.title} (${UW.Prog.rewardText(m.reward)}).`, 'good');
        toast(`Mission réussie : ${m.title}`, 'good');
      } else if (s.day > m.deadline) {
        UW.Prog.addRep(s, -1.5);
        if (g) g.relation = U.clamp(g.relation - 8, -100, 100);
        s.stats.sideFailed++;
        s.missions.side = s.missions.side.filter((x) => x !== m);
        UW.State.log(s, `Mission échouée : ${m.title}.`, 'bad');
        toast(`Mission échouée : ${m.title}`, 'bad');
      }
    }
    Ms.checkMain(s);
  };
})(window.UW);
