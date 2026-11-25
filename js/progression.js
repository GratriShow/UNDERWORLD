/* UNDERWORLD — progression : XP, compétences, jauges, petits boulots, améliorations, succès, influence, héritage */
(function (UW) {
  const U = UW.U, D = UW.D;
  const P = (UW.Prog = {});
  const toast = (m, t) => UW.UI && UW.UI.toast(m, t);

  P.MAX_LEVEL = 60;
  P.xpNeeded = (l) => Math.floor(100 * Math.pow(l, 1.75));

  P.addXP = function (s, n, passive) {
    const p = s.player;
    if (p.level >= P.MAX_LEVEL) return;
    p.xp += n * (1 + UW.Mods.get(s, 'xp'));
    while (p.level < P.MAX_LEVEL && p.xp >= P.xpNeeded(p.level)) {
      p.xp -= P.xpNeeded(p.level);
      p.level++;
      const pts = 1 + (p.level % 5 === 0 ? 1 : 0);
      p.sp += pts;
      p.energy = UW.Mods.maxEnergy(s);
      UW.State.log(s, `Niveau ${p.level} atteint ! +${pts} point(s) de compétence.`, 'good');
      toast(`Niveau ${p.level} ! +${pts} point${pts > 1 ? 's' : ''} de compétence`, 'level');
      const unlockedB = Object.values(D.BTYPES).filter((t) => t.lvl === p.level).map((t) => t.name);
      const unlockedD = D.DISTRICTS.filter((d) => d.lvl === p.level).map((d) => d.name);
      if (unlockedB.length) UW.State.log(s, `Débloqué : ${unlockedB.join(', ')}.`, 'good');
      if (unlockedD.length) UW.State.log(s, `Nouveau quartier accessible (si réputation suffisante) : ${unlockedD.join(', ')}.`, 'good');
    }
  };
  P.addRep = function (s, n) {
    if (n > 0) n *= 1 + UW.Mods.get(s, 'rep_gain');
    s.player.rep = U.clamp(s.player.rep + n, 0, 100);
  };
  P.addHeat = function (s, n, raw) {
    if (n > 0 && !raw) n *= 1 - UW.Mods.get(s, 'heat_gain');
    s.player.heat = U.clamp(s.player.heat + n, 0, 100);
  };
  P.addInf = function (s, n) {
    if (n > 0) n *= 1 + UW.Mods.get(s, 'influence_gain');
    s.player.inf = U.clamp(s.player.inf + n, 0, 100);
  };
  P.useEnergy = function (s, n) {
    if (s.player.energy < n) return false;
    s.player.energy -= n;
    return true;
  };
  P.grant = function (s, r, cat = 'mission') {
    if (!r) return;
    if (r.cash) UW.Eco.earn(s, r.cash, cat);
    if (r.xp) P.addXP(s, r.xp);
    if (r.rep) P.addRep(s, r.rep);
    if (r.inf) P.addInf(s, r.inf);
  };
  P.rewardText = (r) => [r.cash ? U.money(r.cash) : '', r.xp ? `${U.num(r.xp)} XP` : '', r.rep ? `${r.rep > 0 ? '+' : ''}${U.num1(r.rep)} rép.` : '', r.inf ? `+${r.inf} infl.` : ''].filter(Boolean).join(' · ');

  P.daily = function (s) {
    const p = s.player;
    const max = UW.Mods.maxEnergy(s);
    p.energy = Math.min(max, p.energy + 30 + max * 0.12);
    const decay = 0.35 * (1 + UW.Mods.get(s, 'heat_decay'));
    P.addHeat(s, -decay, true);
    if (p.inf > 15) p.inf = Math.max(15, p.inf - 0.015);
    if (p.rep > 60) p.rep -= 0.008;
  };

  /* ---------- Petits boulots ---------- */
  P.hustleLock = function (s, h) {
    if (s.player.level < h.lvl) return `Niveau ${h.lvl}`;
    if (h.skill && s.player.skills[h.skill[0]] < h.skill[1]) return `${D.SKILLS[h.skill[0]].name} ${h.skill[1]}`;
    if (h.reqRep && s.player.rep < h.reqRep) return `Réputation ${h.reqRep}`;
    return null;
  };
  P.hustle = function (s, id) {
    const h = D.HUSTLES.find((x) => x.id === id);
    if (!h) return { err: 'Inconnu.' };
    const lock = P.hustleLock(s, h);
    if (lock) return { err: `Requis : ${lock}.` };
    const invest = (h.invest || 0) * s.eco.pi;
    if (invest && s.player.cash < invest) return { err: `Il faut ${U.money(invest)} à investir.` };
    if (!P.useEnergy(s, h.energy)) return { err: `Énergie insuffisante (${h.energy}).` };
    s.stats.hustles++;
    P.addXP(s, h.xp);
    if (h.risk && Math.random() < h.risk * (1 - UW.Mods.get(s, 'heat_gain'))) {
      const fine = (h.pay[1] * 1.5) * s.eco.pi * (1 - UW.Mods.get(s, 'fines'));
      UW.Eco.pay(s, fine, 'fines');
      s.stats.finesPaid += fine;
      P.addHeat(s, h.heat * 1.5);
      P.addRep(s, -2);
      return { bad: true, msg: `Arrêté ! Amende de ${U.money(fine)}.` };
    }
    if (invest) UW.Eco.pay(s, invest, 'other');
    const gain = U.rint(h.pay[0], h.pay[1]) * s.eco.pi * (1 + UW.Mods.get(s, 'hustle'));
    UW.Eco.earn(s, gain, 'hustle');
    if (h.heat) P.addHeat(s, h.heat);
    if (h.rep) P.addRep(s, h.rep);
    const net = gain - invest;
    return { msg: `${h.name} : ${net >= 0 ? '+' : ''}${U.money(net)}`, bad: net < 0 };
  };

  /* ---------- Compétences ---------- */
  P.skillUp = function (s, k) {
    const p = s.player;
    if (!D.SKILLS[k]) return 'Compétence inconnue.';
    if (p.sp < 1) return 'Aucun point disponible.';
    if (p.skills[k] >= 10) return 'Compétence au maximum.';
    p.sp--;
    p.skills[k]++;
    return null;
  };

  /* ---------- Améliorations ---------- */
  P.upgradeCost = (s, line, tier) => line.base * Math.pow(1.55, tier) * s.eco.pi;
  P.upgradeReq = (line, tier) => line.lvl + Math.floor(tier * 2.2);
  P.upgradeCount = (s) => Object.values(s.upgrades).reduce((a, b) => a + b, 0);
  P.buyUpgrade = function (s, id) {
    const line = D.UPGRADE_LINES.find((l) => l.id === id);
    if (!line) return 'Inconnue.';
    const t = s.upgrades[id] || 0;
    if (t >= D.UPGRADE_TIERS) return 'Ligne complète.';
    const req = P.upgradeReq(line, t);
    if (s.player.level < req) return `Niveau ${req} requis.`;
    const c = P.upgradeCost(s, line, t);
    if (!UW.Eco.invest(s, c)) return 'Fonds insuffisants.';
    s.upgrades[id] = t + 1;
    P.addXP(s, 5 + t * 4);
    return null;
  };

  /* ---------- Succès ---------- */
  P.checkAchievements = function (s) {
    for (const a of D.ACHIEVEMENTS) {
      if (s.achievements[a.id]) continue;
      let ok = false;
      try { ok = a.check(s); } catch (e) { ok = false; }
      if (ok) {
        s.achievements[a.id] = s.day;
        P.grant(s, a.reward, 'mission');
        UW.State.log(s, `Succès débloqué : ${a.name} (${P.rewardText(a.reward)}).`, 'good');
        toast(`🏆 Succès : ${a.name}`, 'achievement');
      }
    }
  };

  /* ---------- Influence & image ---------- */
  P.INFLUENCE = [
    { id: 'lobby', name: 'Lobbying municipal', icon: '🏛️', desc: 'Dîners, cadeaux, consultants. +2,5 influence.',
      cost: (s) => 3000 * s.eco.pi * Math.pow(1 + s.player.inf / 20, 1.5), lock: (s) => (s.player.level < 3 ? 'Niveau 3' : null),
      run: (s) => { P.addInf(s, 2.5); return 'Vos relations à la mairie se renforcent.'; } },
    { id: 'press', name: 'Campagne de presse', icon: '📰', desc: '+3 réputation.',
      cost: (s) => 2500 * s.eco.pi * (1 + s.player.rep / 25), lock: (s) => null,
      run: (s) => { P.addRep(s, 3); return 'Les journaux parlent de vous en bien.'; } },
    { id: 'bribe', name: 'Arroser la police', icon: '💵', desc: '−12 chaleur. 15 % de risque de scandale sans flic ni avocat.',
      cost: (s) => 1200 * s.eco.pi * (1 + s.player.heat / 20), lock: (s) => (s.player.heat < 5 ? 'Chaleur trop basse' : null),
      run: (s) => {
        P.addHeat(s, -12, true);
        const prot = UW.Mods.role(s, 'flic') + UW.Mods.role(s, 'avocat');
        if (!prot && Math.random() < 0.15) { P.addRep(s, -4); return 'L\'enveloppe a été repérée ! Réputation −4, mais la police se calme.'; }
        return 'Quelques dossiers s\'égarent.';
      }, cat: 'fines' },
    { id: 'clean', name: 'Effacer des dossiers', icon: '🗃️', desc: '−30 chaleur via des avocats d\'affaires.',
      cost: (s) => 20000 * s.eco.pi, lock: (s) => (s.player.inf < 25 ? 'Influence 25' : null),
      run: (s) => { P.addHeat(s, -30, true); return 'Votre casier redevient présentable.'; }, cat: 'fines' },
    { id: 'campaign', name: 'Financer une campagne électorale', icon: '🗳️', desc: '+6 influence, +1 réputation.',
      cost: (s) => 40000 * s.eco.pi * (1 + s.player.inf / 25), lock: (s) => (s.player.level < 12 ? 'Niveau 12' : null),
      run: (s) => { P.addInf(s, 6); P.addRep(s, 1); return 'Votre candidat vous doit une faveur.'; } },
    { id: 'urban', name: 'Plan de rénovation urbaine', icon: '🏗️', desc: '+0,08 prospérité dans le quartier le plus pauvre où vous êtes implanté.',
      cost: (s) => 60000 * s.eco.pi, lock: (s) => (s.player.inf < 30 ? 'Influence 30' : null),
      run: (s) => {
        const mine = new Set([...s.businesses.map((b) => b.district), ...s.properties.map((p) => p.district)]);
        const ds = s.districts.filter((d) => mine.has(d.id)).sort((a, b) => a.prosperity - b.prosperity);
        const d = ds[0] || s.districts[0];
        d.prosperity = Math.min(1.6, d.prosperity + 0.08);
        P.addRep(s, 2);
        return `${D.DISTRICTS.find((x) => x.id === d.id).name} se transforme.`;
      } },
  ];
  P.influenceAction = function (s, id) {
    const a = P.INFLUENCE.find((x) => x.id === id);
    if (!a) return { err: 'Inconnu.' };
    const lock = a.lock(s);
    if (lock) return { err: `Requis : ${lock}.` };
    const c = a.cost(s);
    if (s.player.cash < c) return { err: 'Fonds insuffisants.' };
    UW.Eco.pay(s, c, a.cat || 'influence');
    P.addXP(s, 10 + Math.sqrt(c) * 0.15);
    return { msg: a.run(s) };
  };
  P.donate = function (s, amount) {
    amount = Math.floor(amount);
    if (!(amount > 0)) return { err: 'Montant invalide.' };
    if (amount > s.player.cash) return { err: 'Fonds insuffisants.' };
    UW.Eco.pay(s, amount, 'influence');
    s.stats.donated += amount;
    const rep = 1.6 * Math.log10(1 + amount / (400 * s.eco.pi));
    P.addRep(s, rep);
    P.addXP(s, Math.sqrt(amount) * 0.2);
    return { msg: `Don de ${U.money(amount)} : +${U.num1(rep)} réputation.` };
  };

  /* ---------- Héritage ---------- */
  P.buyLegacy = function (s, id) {
    const perk = D.LEGACY.find((l) => l.id === id);
    if (!perk) return 'Inconnu.';
    const rank = s.legacy[id] || 0;
    if (rank >= perk.max) return 'Rang maximum.';
    const c = UW.State.legacyCost(perk, rank);
    if (s.prestigePts < c) return 'Points de prestige insuffisants.';
    s.prestigePts -= c;
    s.legacy[id] = rank + 1;
    // effets immédiats pour certains héritages
    if (id === 'l_skill') s.player.sp++;
    if (id === 'l_cash') UW.Eco.capitalIn(s, 1500);
    if (id === 'l_rep') P.addRep(s, 4);
    return null;
  };
})(window.UW);
