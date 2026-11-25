/* UNDERWORLD — PNJ, réseau, loyauté */
(function (UW) {
  const U = UW.U, D = UW.D;
  const N = (UW.Npc = {});

  const ROLE_WEIGHTS = { gerant: 6, comptable: 3, avocat: 2, garde: 3, informateur: 3, banquier: 2, politicien: 2, flic: 2, chef: 2, hacker: 2, recruteur: 2 };
  const COLORS = ['#e8b04a', '#4cc9f0', '#c77dff', '#80ed99', '#ff8a3d', '#ff5468', '#2a9d8f', '#e76f51', '#90a4ae', '#ffd166'];

  N.generateOne = function (s, opts = {}) {
    const roles = Object.keys(ROLE_WEIGHTS);
    const role = opts.role || U.weighted(roles, (r) => ROLE_WEIGHTS[r]);
    const tkeys = Object.keys(D.TRAITS);
    const traits = [U.pick(tkeys)];
    if (Math.random() < 0.55) { const t2 = U.pick(tkeys.filter((t) => t !== traits[0] && !(traits[0] === 'genie' && t === 'paresseux') && !(traits[0] === 'paresseux' && t === 'genie'))); traits.push(t2); }
    const skill = U.clamp(Math.round(1 + Math.pow(Math.random(), 1.6) * 9), 1, 10);
    const first = U.pick(D.FIRST), last = U.pick(D.LAST);
    const nick = Math.random() < 0.35 ? U.pick(D.NICK) : null;
    const n = {
      id: U.uid('npc'), name: `${first} ${last}`, nick, role, traits, skill,
      wanted: Math.round(D.ROLES[role].salary * (0.55 + skill * 0.13) * s.eco.pi / 10) * 10,
      salary: 0, relation: U.rint(-10, 20), loyalty: 50, hired: false, met: !!opts.met,
      district: U.pick(D.DISTRICTS.slice(0, 6)).id, assignedTo: null, color: U.pick(COLORS), lastTalk: -1, since: 0, rival: null,
    };
    s.npcs.push(n);
    return n;
  };

  N.generate = function (s, count) {
    N.generateOne(s, { role: 'gerant', met: true });
    N.generateOne(s, { role: 'informateur', met: true });
    N.generateOne(s, { role: 'garde', met: true });
    for (let i = 3; i < count; i++) N.generateOne(s);
  };

  N.display = (n) => (n.nick ? `${n.name} « ${n.nick} »` : n.name);
  N.recruitRep = (n) => Math.max(0, n.skill * 5 - 12);
  N.signing = (s, n) => n.wanted * 0.5;

  N.targetLoyalty = function (s, n) {
    const ratio = n.salary / Math.max(1, n.wanted);
    let t = 45 + (ratio - 1) * 80 * (n.traits.includes('avide') ? 1.8 : 1) + n.relation * 0.25 + UW.Mods.get(s, 'loyalty') + (s.player.rep - 30) * 0.1;
    if (n.traits.includes('loyal')) t += 15;
    return U.clamp(t, 0, 100);
  };

  N.meet = function (s) {
    const unmet = s.npcs.filter((n) => !n.met);
    if (!unmet.length) return 'Vous connaissez déjà tout le monde. De nouvelles têtes arriveront.';
    if (!UW.Prog.useEnergy(s, 15)) return 'Énergie insuffisante (15).';
    const n = U.pick(unmet);
    n.met = true;
    n.relation += 5;
    UW.Prog.addXP(s, 8);
    UW.State.log(s, `Nouvelle rencontre : ${N.display(n)}, ${D.ROLES[n.role].name.toLowerCase()}.`, 'info');
    return null;
  };
  N.talk = function (s, n) {
    if (n.lastTalk === s.day) return 'Vous avez déjà parlé à cette personne aujourd\'hui.';
    if (!UW.Prog.useEnergy(s, 10)) return 'Énergie insuffisante (10).';
    n.lastTalk = s.day;
    const g = U.rfloat(2, 5) + s.player.skills.charisme * 0.6;
    n.relation = U.clamp(n.relation + g, -100, 100);
    if (n.hired) n.loyalty = U.clamp(n.loyalty + 1.5, 0, 100);
    UW.Prog.addXP(s, 4);
    return null;
  };
  N.giftCost = (s, n) => Math.max(50, n.wanted * 0.3);
  N.gift = function (s, n) {
    const c = N.giftCost(s, n);
    if (s.player.cash < c) return 'Fonds insuffisants.';
    UW.Eco.pay(s, c, 'npc');
    n.relation = U.clamp(n.relation + 8 + (n.traits.includes('avide') ? 6 : 0), -100, 100);
    if (n.hired) n.loyalty = U.clamp(n.loyalty + 6, 0, 100);
    return null;
  };
  N.canRecruit = function (s, n) {
    if (n.hired) return 'Déjà dans le réseau.';
    if (n.rival) return 'Travaille pour une organisation rivale.';
    if (n.relation < 10) return 'Relation insuffisante (10 requis).';
    if (s.player.rep < N.recruitRep(n)) return `Réputation ${N.recruitRep(n)} requise.`;
    if (s.player.cash < N.signing(s, n)) return `Prime d'embauche : ${U.money(N.signing(s, n))}.`;
    return null;
  };
  N.recruit = function (s, n) {
    const err = N.canRecruit(s, n);
    if (err) return err;
    UW.Eco.pay(s, N.signing(s, n), 'npc');
    n.hired = true;
    n.salary = n.wanted;
    n.loyalty = U.clamp(50 + n.relation * 0.3, 20, 90);
    n.since = s.day;
    s.stats.recruits++;
    UW.Prog.addXP(s, 30 + n.skill * 8);
    UW.State.log(s, `${N.display(n)} rejoint votre réseau (${D.ROLES[n.role].name}).`, 'good');
    return null;
  };
  N.setSalary = function (s, n, amount) {
    amount = Math.max(0, Math.round(amount));
    if (amount > n.salary) n.relation = U.clamp(n.relation + Math.min(10, (amount - n.salary) / n.wanted * 20), -100, 100);
    if (amount < n.salary) n.relation = U.clamp(n.relation - Math.min(25, (n.salary - amount) / n.wanted * 40), -100, 100);
    n.salary = amount;
    return null;
  };
  N.fire = function (s, n) {
    if (!n.hired) return null;
    const sev = n.salary;
    UW.Eco.pay(s, sev, 'npc');
    if (n.assignedTo) { const b = s.businesses.find((x) => x.id === n.assignedTo); if (b) b.managerId = null; }
    n.hired = false;
    n.assignedTo = null;
    n.salary = 0;
    n.relation = U.clamp(n.relation - 30, -100, 100);
    UW.State.log(s, `${N.display(n)} a été congédié(e). Indemnités : ${U.money(sev)}.`, 'info');
    if (Math.random() < 0.3) N.defect(s, n);
    return null;
  };
  N.defect = function (s, n) {
    const r = U.pick(s.rivals.filter((r) => r.alive));
    if (!r) return;
    n.rival = r.id;
    n.hired = false;
    if (n.assignedTo) { const b = s.businesses.find((x) => x.id === n.assignedTo); if (b) b.managerId = null; }
    n.assignedTo = null;
    UW.State.log(s, `${N.display(n)} est passé(e) chez ${r.name}.`, 'bad');
    UW.UI && UW.UI.toast(`${N.display(n)} vous a trahi pour ${r.name} !`, 'bad');
  };

  N.daily = function (s) {
    let payroll = 0;
    for (const n of s.npcs) {
      if (!n.hired) { n.relation = U.lerp(n.relation, 0, 0.004); continue; }
      payroll += n.salary / U.DPM;
      n.loyalty = U.clamp(U.lerp(n.loyalty, N.targetLoyalty(s, n), 0.03) + U.gauss() * 0.3, 0, 100);
      if (n.salary >= n.wanted) n.relation = U.clamp(n.relation + 0.03, -100, 100);
      const pw = UW.Mods.npcPower(n);
      if (n.role === 'politicien' && !n.assignedTo) UW.Prog.addInf(s, 0.04 * pw);
      if (n.role === 'flic' && !n.assignedTo) UW.Prog.addHeat(s, -0.12 * pw, true);
      if (n.traits.includes('charismatique')) UW.Prog.addRep(s, 0.02);
      if (n.traits.includes('violent')) UW.Prog.addHeat(s, 0.1);
      if (n.traits.includes('bavard')) UW.Prog.addHeat(s, 0.08);
      // trahison
      if (n.loyalty < 25) {
        let p = 0.012 * (n.traits.includes('avide') ? 2 : 1) * (n.traits.includes('prudent') ? 0.4 : 1) * (n.traits.includes('loyal') ? 0.2 : 1);
        if (Math.random() < p) N.betray(s, n);
      }
    }
    if (payroll > 0) UW.Eco.pay(s, payroll, 'npc');
  };

  N.betray = function (s, n) {
    const b = n.assignedTo && s.businesses.find((x) => x.id === n.assignedTo);
    if (b && Math.random() < 0.6) {
      const stolen = Math.max(100, (b.lastRev || 0) * U.rfloat(2, 5));
      UW.Eco.pay(s, stolen, 'other');
      n.relation -= 20;
      UW.State.log(s, `${N.display(n)} a détourné ${U.money(stolen)} de la caisse de ${b.name}.`, 'bad');
      UW.UI && UW.UI.toast(`Détournement ! ${N.display(n)} a volé ${U.money(stolen)}.`, 'bad');
    } else if (Math.random() < 0.5) {
      UW.Prog.addHeat(s, 8);
      UW.State.log(s, `${N.display(n)} a parlé à la police. Chaleur +8.`, 'bad');
      UW.UI && UW.UI.toast(`Fuite : ${N.display(n)} a parlé aux flics.`, 'bad');
    } else N.defect(s, n);
  };

  N.weekly = function (s) {
    for (const n of s.npcs) {
      if (n.hired && n.traits.includes('ambitieux')) n.wanted = Math.round(n.wanted * 1.006);
      if (n.hired && Math.random() < (n.traits.includes('ambitieux') ? 0.05 : 0.02) && n.skill < 10) {
        n.skill++;
        n.wanted = Math.round(n.wanted * 1.1);
        UW.State.log(s, `${N.display(n)} progresse : compétence ${n.skill}. Il/elle espère désormais ${U.money(n.wanted)}/mois.`, 'info');
      }
      // inflation des attentes salariales
      n.wanted = Math.max(n.wanted, Math.round(D.ROLES[n.role].salary * (0.55 + n.skill * 0.13) * s.eco.pi / 10) * 10);
    }
    // nouvelles têtes en ville
    if (s.npcs.filter((n) => !n.met && !n.hired).length < 4 && Math.random() < 0.5) N.generateOne(s);
  };
})(window.UW);
