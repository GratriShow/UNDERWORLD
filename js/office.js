/* UNDERWORLD — secrétariat de direction : recrute, place et fidélise les gérants à votre place.
   Service payant (embauche puis salaire mensuel), en deux niveaux. Réglages et journal dans la page Réseau. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const O = (UW.Office = {});

  O.TIERS = [
    null,
    { name: 'Secrétaire de direction', hire: 3000, salary: 1900, perWeek: 1, maxSkill: 5,
      desc: 'Place les gérants libres de votre réseau et recrute un gérant par semaine pour les commerces qui n\'en ont pas.' },
    { name: 'Cabinet RH', hire: 15000, salary: 4800, perWeek: 3, maxSkill: 8, loyalty: true, upgrade: true,
      desc: 'Jusqu\'à 3 recrutements par semaine, profils plus qualifiés, augmentations pour éviter les trahisons et remplacement des gérants trop faibles.' },
  ];
  O.UNLOCK_BIZ = 2;
  O.FEE = 0.5; // honoraires de chasse : 50 % de la prime d'embauche en plus

  O.ensure = function (s) {
    if (!s.office) s.office = { tier: 0, on: true, rentable: true, budget: 0, week: 0, hires: 0, monthFees: 0, month: 0, log: [] };
    return s.office;
  };
  O.tier = (s) => O.TIERS[O.ensure(s).tier] || null;
  O.cost = (s, t) => Math.round(O.TIERS[t].hire * s.eco.pi / 10) * 10;
  O.salary = (s, t) => Math.round(O.TIERS[t].salary * s.eco.pi / 10) * 10;
  O.unlocked = (s) => s.businesses.length >= O.UNLOCK_BIZ || O.ensure(s).tier > 0;

  const note = (s, msg, type = 'info') => {
    const o = O.ensure(s);
    o.log.unshift({ d: s.day, msg });
    if (o.log.length > 12) o.log.length = 12;
    UW.State.log(s, `Secrétariat : ${msg}`, type);
  };

  /* ---------- Achat ---------- */
  O.hire = function (s, t) {
    const o = O.ensure(s);
    if (!O.unlocked(s)) return `Disponible à partir de ${O.UNLOCK_BIZ} entreprises.`;
    if (t !== o.tier + 1 || !O.TIERS[t]) return 'Niveau indisponible.';
    const c = O.cost(s, t);
    if (s.player.cash < c) return `Fonds insuffisants (${U.money(c)}).`;
    UW.Eco.pay(s, c, 'npc');
    o.tier = t;
    o.on = true;
    note(s, `${O.TIERS[t].name} en poste.`, 'good');
    return null;
  };
  O.dismiss = function (s) {
    const o = O.ensure(s);
    if (!o.tier) return null;
    note(s, `${O.TIERS[o.tier].name} congédié(e).`);
    o.tier = 0;
    return null;
  };

  /* ---------- Rentabilité estimée d'un gérant ---------- */
  /** Gain mensuel estimé d'un gérant de compétence donnée sur une entreprise (revenus +2,5 %/pt, charges −1,2 %/pt). */
  O.gain = function (s, b, skill) {
    const c = UW.Biz.compute(s, b);
    const mp = skill * (1 + s.player.skills.leadership * 0.1);
    let g = (c.rev * 0.025 * mp + c.fixed * 0.012 * mp) * U.DPM;
    if (UW.Biz.overload(s, b) > 0) g += c.rev * 0.15 * U.DPM; // évite la dégradation au-delà de 8 affaires
    return g;
  };
  const worth = (s, b, n) => !O.ensure(s).rentable || O.gain(s, b, n.skill) > n.wanted * 1.1;

  /* ---------- Candidats ---------- */
  const maxSkill = (s) => Math.min(O.tier(s).maxSkill, Math.floor((s.player.rep + 12) / 5));
  const signCost = (s, n) => UW.Npc.signing(s, n) * (1 + O.FEE);
  O.candidate = function (s, min = 1) {
    const cap = maxSkill(s);
    if (cap < min) return null;
    // d'abord un gérant connu du joueur, sinon le cabinet en trouve un nouveau
    const known = s.npcs.filter((n) => n.role === 'gerant' && !n.hired && !n.rival && n.skill >= min && n.skill <= cap).sort((a, b) => b.skill - a.skill)[0];
    if (known) return known;
    const n = UW.Npc.generateOne(s, { role: 'gerant', met: true });
    n.fresh = true; // retiré de la liste s'il n'est finalement pas engagé
    n.skill = U.rint(Math.max(min, cap - 3), cap); // un chasseur de têtes vise des profils proches du plafond
    n.wanted = Math.round(D.ROLES.gerant.salary * (0.55 + n.skill * 0.13) * s.eco.pi / 10) * 10;
    n.relation = Math.max(n.relation, 10);
    return n;
  };
  const budgetOk = (s, c) => {
    const o = O.ensure(s);
    if (o.budget > 0 && o.monthFees + c > o.budget * s.eco.pi) return false;
    // garde toujours deux mois de masse salariale en caisse
    const payroll = U.sum(s.npcs.filter((n) => n.hired), (n) => n.salary);
    return s.player.cash - c > payroll * 2;
  };
  const drop = (s, n) => { if (n && n.fresh && !n.hired) s.npcs = s.npcs.filter((x) => x !== n); };
  const recruit = function (s, n) {
    const c = signCost(s, n);
    if (!budgetOk(s, c)) { drop(s, n); return false; }
    delete n.fresh;
    UW.Eco.pay(s, c, 'npc');
    n.met = true;
    n.hired = true;
    n.salary = n.wanted;
    n.loyalty = U.clamp(50 + n.relation * 0.3, 35, 90);
    n.since = s.day;
    s.stats.recruits++;
    const o = O.ensure(s);
    o.hires++;
    o.monthFees += c;
    return true;
  };

  /* ---------- Travail quotidien ---------- */
  O.daily = function (s) {
    const o = O.ensure(s);
    const T = O.tier(s);
    if (!T) return;
    UW.Eco.pay(s, O.salary(s, o.tier) / U.DPM, 'npc');
    if (!o.on) return;
    const wk = Math.floor((s.day - 1) / 7);
    if (o.week !== wk) { o.week = wk; o.hires = 0; }
    const mo = Math.floor((s.day - 1) / U.DPM);
    if (o.month !== mo) { o.month = mo; o.monthFees = 0; }
    const done = [];

    // 1. placer les gérants libres, en commençant par les affaires les plus rentables
    const todo = () => s.businesses.filter((b) => !b.managerId).sort((a, b) => (b.lastRev || 0) - (a.lastRev || 0));
    for (const b of todo()) {
      const free = s.npcs.filter((n) => n.hired && n.role === 'gerant' && !n.assignedTo).sort((a, c) => c.skill - a.skill)[0];
      if (!free) break;
      UW.Biz.assignManager(s, b, free.id);
      done.push(`${UW.Npc.display(free)} prend la direction de ${b.name}`);
    }

    // 2. recruter pour les affaires restantes, dans la limite hebdomadaire
    for (const b of todo()) {
      if (o.hires >= T.perWeek) break;
      const n = O.candidate(s);
      if (!n) break;
      if (!worth(s, b, n)) { drop(s, n); continue; }
      if (!recruit(s, n)) break;
      UW.Biz.assignManager(s, b, n.id);
      done.push(`recrutement de ${UW.Npc.display(n)} (comp. ${n.skill}) pour ${b.name}`);
    }

    // 3. cabinet RH : fidéliser et remplacer les gérants trop faibles (une fois par semaine)
    if (T.loyalty && U.isWeekStart(s.day)) {
      for (const n of s.npcs.filter((x) => x.hired && x.assignedTo)) {
        if (n.loyalty < 45 && n.salary < n.wanted * 1.3) {
          UW.Npc.setSalary(s, n, Math.max(n.salary, n.wanted) * 1.1);
          done.push(`augmentation pour ${UW.Npc.display(n)} (loyauté ${Math.round(n.loyalty)})`);
        }
      }
      const cap = maxSkill(s);
      const weak = s.npcs.filter((n) => n.hired && n.role === 'gerant' && n.assignedTo && n.skill <= cap - 3).sort((a, b) => a.skill - b.skill)[0];
      if (weak && o.hires < T.perWeek) {
        const b = s.businesses.find((x) => x.id === weak.assignedTo);
        const n = O.candidate(s, weak.skill + 3);
        if (n && !(b && n.skill > weak.skill + 2 && worth(s, b, n))) drop(s, n);
        else if (n && recruit(s, n)) {
          UW.Biz.assignManager(s, b, n.id);
          // l'ancien gérant reprend une affaire sans direction, sinon il est remercié
          const spot = s.businesses.find((x) => !x.managerId);
          if (spot) UW.Biz.assignManager(s, spot, weak.id);
          else UW.Npc.fire(s, weak);
          done.push(`${UW.Npc.display(n)} (comp. ${n.skill}) remplace ${UW.Npc.display(weak)} à ${b.name}${spot ? `, qui part diriger ${spot.name}` : ', qui est remercié(e)'}`);
        }
      }
    }

    if (done.length) {
      done.forEach((d) => note(s, d.charAt(0).toUpperCase() + d.slice(1) + '.', 'good'));
      UW.UI && UW.UI.toast(`Secrétariat : ${done.length > 1 ? done.length + ' changements, voir Réseau' : done[0]}.`, 'good');
    }
  };

  // branché après la paie du réseau
  const baseDaily = UW.Npc.daily;
  UW.Npc.daily = function (s) { baseDaily(s); O.daily(s); };

  /* ---------- Interface : panneau dans la page Réseau ---------- */
  const V = UW.Views, UI = UW.UI;
  if (!V || !V.network) return;
  O.panel = function (s) {
    const o = O.ensure(s);
    const ico = UI.ico, btn = UI.btn;
    const without = s.businesses.filter((b) => !b.managerId).length;
    const head = `<div class="panel-h"><h3>${ico('idcard')}Secrétariat de direction</h3>${o.tier ? `<span class="chip" style="--c:#36C98F">${O.TIERS[o.tier].name}</span>` : ''}</div>`;
    if (!O.unlocked(s)) return `<section class="panel office">${head}<div class="panel-b"><p class="muted" style="margin:0">Disponible dès ${O.UNLOCK_BIZ} entreprises : un service qui recrute et gère vos gérants à votre place.</p></div></section>`;
    const next = O.TIERS[o.tier + 1];
    const buy = next ? `<div class="office-buy"><div><b>${next.name}</b><small class="muted">${next.desc}</small><small>Embauche <b class="num">${U.money(O.cost(s, o.tier + 1))}</b> · salaire <b class="num">${U.money(O.salary(s, o.tier + 1))}</b>/mois</small></div>${btn(`${ico('plus')}${next.upgrade ? 'Passer au cabinet' : 'Engager'}`, 'officeHire', [o.tier + 1], 'sm primary', s.player.cash < O.cost(s, o.tier + 1) ? 'disabled' : '')}</div>` : '';
    if (!o.tier) return `<section class="panel office">${head}<div class="panel-b"><p class="muted" style="margin-top:0">${without} entreprise${without > 1 ? 's' : ''} sans gérant. Confiez le recrutement à quelqu'un : chaque gérant engagé coûte sa prime d'embauche plus ${O.FEE * 100} % d'honoraires, puis son salaire.</p>${buy}</div></section>`;
    const T = O.tier(s);
    const sel = (act, cur, opts) => `<select data-change="${act}">${opts.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    return `<section class="panel office">${head}<div class="panel-b">
      <div class="office-grid">
        <label class="check"><input type="checkbox" ${o.on ? 'checked' : ''} data-change="officeSet" data-args='["on"]'> Recrutement et placement automatiques</label>
        <label class="check"><input type="checkbox" ${o.rentable ? 'checked' : ''} data-change="officeSet" data-args='["rentable"]'> Seulement si le gérant rapporte plus qu'il ne coûte</label>
        <label class="field"><span>Plafond d'honoraires par mois</span>${sel('officeBudget', o.budget, [[0, 'Sans plafond'], [5000, U.money(5000 * s.eco.pi)], [20000, U.money(20000 * s.eco.pi)], [80000, U.money(80000 * s.eco.pi)]])}</label>
      </div>
      <p class="muted sm">${without ? `${without} entreprise${without > 1 ? 's' : ''} sans gérant.` : 'Toutes vos entreprises ont un gérant.'} Cette semaine : ${o.hires}/${T.perWeek} recrutement${T.perWeek > 1 ? 's' : ''}. Ce mois-ci : <span class="num">${U.money(o.monthFees)}</span> d'honoraires. Compétence maximale des recrues : ${maxSkill(s)} (selon votre réputation).</p>
      ${o.log.length ? `<ul class="office-log">${o.log.slice(0, 5).map((l) => `<li><span class="muted">${U.date(l.d).label}</span> ${l.msg}</li>`).join('')}</ul>` : ''}
      ${buy}<div style="margin-top:10px">${btn('Congédier', 'officeDismiss', [], 'xs danger')}</div></div></section>`;
  };
  const baseNet = V.network;
  V.network = function (s) {
    return baseNet.apply(this, arguments).replace('<div class="kpis">', O.panel(s) + '<div class="kpis">');
  };
})(window.UW);
