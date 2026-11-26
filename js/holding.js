/* UNDERWORLD — holding et filiales de gestion.
   Chaque filiale a des employés salariés : leur nombre fixe combien de biens ou d'entreprises elle prend en charge.
   Les interventions sont discrètes : un historique dans la page Holding et un bilan par semaine. */
(function (UW) {
  const U = UW.U;
  const H = (UW.Holding = {});

  H.SUBS = {
    immo: {
      name: 'Gestion immobilière', icon: 'estate', color: '#36C98F', create: 8000, salary: 2200, per: 5, unit: 'bien', maxEmp: 20,
      desc: 'Rénove les biens usés (tarif professionnel −20 %), met en location les biens vides, ajuste les loyers et règle les litiges avec les locataires.',
      unlock: (s) => s.properties.length >= 2, lockTxt: 'Possédez au moins 2 biens immobiliers.',
    },
    exploit: {
      name: 'Services d\'exploitation', icon: 'wrench', color: '#389BFF', create: 12000, salary: 2400, per: 4, unit: 'entreprise', maxEmp: 20,
      desc: 'Maintient l\'effectif conseillé, agrandit les affaires rentables et gère incendies, grèves et pannes informatiques.',
      unlock: (s) => s.businesses.length >= 3, lockTxt: 'Possédez au moins 3 entreprises.',
    },
    fin: {
      name: 'Holding financière', icon: 'bank', color: '#D6A84F', create: 60000, salary: 5500, per: 0, unit: 'juriste', maxEmp: 4,
      desc: 'Optimisation fiscale : chaque juriste baisse votre taux d\'imposition de 1,5 point. Gère aussi les contrôles fiscaux.',
      unlock: (s) => UW.Eco.netWorth(s) >= 300000 * s.eco.pi, lockTxt: 'Atteignez 300 000 € de patrimoine.',
    },
  };
  H.DEFAULTS = {
    immo: { threshold: 60, rent: true, price: true },
    exploit: { staff: true, expand: false, payback: 180 },
    fin: {},
  };

  H.ensure = function (s) {
    if (!s.holding) s.holding = { subs: {}, acts: 0, log: [] };
    return s.holding;
  };
  H.sub = (s, k) => H.ensure(s).subs[k] || null;
  const P = (s, base) => Math.round(base * s.eco.pi / 10) * 10;
  H.createCost = (s, k) => P(s, H.SUBS[k].create);
  H.salary = (s, k) => P(s, H.SUBS[k].salary);
  H.capacity = (s, k) => { const f = H.sub(s, k); return f ? f.emp * H.SUBS[k].per : 0; };

  const note = (s, k, msg) => {
    const h = H.ensure(s);
    h.log.unshift({ d: s.day, k, msg });
    if (h.log.length > 20) h.log.length = 20;
    h.acts++;
  };

  /* ---------- Création et personnel ---------- */
  H.create = function (s, k) {
    const T = H.SUBS[k];
    if (!T || H.sub(s, k)) return 'Filiale indisponible.';
    if (!T.unlock(s)) return T.lockTxt;
    const c = H.createCost(s, k);
    if (s.player.cash < c) return `Fonds insuffisants (${U.money(c)}).`;
    UW.Eco.invest(s, c);
    H.ensure(s).subs[k] = Object.assign({ emp: 1, since: s.day }, JSON.parse(JSON.stringify(H.DEFAULTS[k])));
    UW.State.log(s, `Holding : création de la filiale ${T.name}.`, 'good');
    UW.Prog.addXP(s, 40);
    return null;
  };
  H.setEmp = function (s, k, delta) {
    const f = H.sub(s, k), T = H.SUBS[k];
    if (!f) return null;
    const n = U.clamp(f.emp + delta, 0, T.maxEmp);
    if (n === f.emp) return delta > 0 ? 'Effectif maximum atteint.' : null;
    // recrutement : un demi-salaire de frais ; départ : un salaire d'indemnités
    const cost = delta > 0 ? H.salary(s, k) * 0.5 : H.salary(s, k);
    if (s.player.cash < cost) return `Il faut ${U.money(cost)}.`;
    UW.Eco.pay(s, cost, 'staff');
    f.emp = n;
    return null;
  };
  H.close = function (s, k) {
    const f = H.sub(s, k);
    if (!f) return null;
    UW.Eco.pay(s, H.salary(s, k) * f.emp, 'staff');
    delete H.ensure(s).subs[k];
    UW.State.log(s, `Holding : la filiale ${H.SUBS[k].name} est dissoute.`, 'info');
    return null;
  };
  H.set = function (s, k, key, v) { const f = H.sub(s, k); if (f) f[key] = v; return null; };

  /* ---------- Périmètre couvert ---------- */
  H.covered = function (s, k) {
    const cap = H.capacity(s, k);
    if (!cap) return [];
    if (k === 'immo') return s.properties.slice().sort((a, b) => UW.Estate.value(s, b) - UW.Estate.value(s, a)).slice(0, cap);
    if (k === 'exploit') return s.businesses.slice().sort((a, b) => (b.lastRev || 0) - (a.lastRev || 0)).slice(0, cap);
    return [];
  };
  H.isCovered = (s, k, id) => H.covered(s, k).some((x) => x.id === id);

  // garde toujours un mois de charges en caisse avant de dépenser
  const reserve = (s) => Math.max(5000 * s.eco.pi, U.sum(s.businesses, (b) => b.lastCost || 0) * U.DPM);

  /* ---------- Travail quotidien ---------- */
  const R = () => UW.Estate, B = () => UW.Biz;
  H.daily = function (s) {
    const h = H.ensure(s);
    for (const k in h.subs) UW.Eco.pay(s, (H.salary(s, k) * h.subs[k].emp) / U.DPM, 'staff');

    const im = h.subs.immo;
    if (im && im.emp) {
      for (const p of H.covered(s, 'immo')) {
        const T = R().T(p);
        // rénovation au tarif professionnel
        if (p.condition < im.threshold) {
          const c = R().renovateCost(s, p) * 0.8;
          if (s.player.cash - c > reserve(s)) {
            UW.Eco.invest(s, c);
            p.condition = Math.min(100, p.condition + 35);
            note(s, 'immo', `Rénovation de ${T.name} (${U.money(c)}).`);
          }
        }
        // mise en location des biens vides
        if (im.rent && !p.rented && s.player.home !== p.id && !p.hostBiz) {
          p.rented = true; p.rentPct = 1; p.vacantSince = s.day;
          note(s, 'immo', `Mise en location au prix du marché : ${T.name}.`);
        }
        // ajustement des loyers : baisse si le bien reste vide, retour au prix du marché une fois loué
        if (im.price && p.rented) {
          if (!p.tenant) {
            p.vacantSince = p.vacantSince || s.day;
            if (s.day - p.vacantSince >= 21 && p.rentPct > 0.85) { p.rentPct = Math.max(0.85, +(p.rentPct - 0.05).toFixed(2)); p.vacantSince = s.day; note(s, 'immo', `Loyer de ${T.name} baissé à ${Math.round(p.rentPct * 100)} % du marché.`); }
          } else {
            p.vacantSince = 0;
            if (p.rentPct < 1 && s.day - (p.tenantSince || s.day) >= 120) { p.rentPct = 1; note(s, 'immo', `Loyer de ${T.name} revalorisé au prix du marché.`); }
          }
        }
      }
    }

    const ex = h.subs.exploit;
    if (ex && ex.emp) {
      const list = H.covered(s, 'exploit');
      for (const b of list) {
        // effectif conseillé
        if (ex.staff && b.staff < B().recStaff(b)) {
          const rec = B().recStaff(b);
          if (!B().setStaff(s, b, rec)) note(s, 'exploit', `${b.name} : effectif porté à ${rec}.`);
        }
      }
      // agrandissements rentables, une fois par semaine et un seul à la fois
      if (ex.expand && U.isWeekStart(s.day)) {
        let best = null;
        for (const b of list) {
          if (b.level >= 10 || b.closed > 0) continue;
          const now = B().compute(s, b).net;
          const nx = Object.assign({}, b, { level: b.level + 1, staff: Math.max(b.staff, Math.ceil(B().T(b).staff * (1 + 0.15 * b.level))) });
          const gain = B().compute(s, nx).net - now;
          const cost = B().upgradeCost(s, b);
          const pay = gain > 0 ? cost / gain : Infinity;
          if (pay <= ex.payback && (!best || pay < best.pay)) best = { b, pay, cost };
        }
        if (best && s.player.cash - best.cost > reserve(s) && !B().upgrade(s, best.b)) {
          note(s, 'exploit', `${best.b.name} agrandi au niveau ${best.b.level} (${U.money(best.cost)}, rentabilisé en ~${Math.round(best.pay)} jours).`);
        }
      }
    }

    // bilan hebdomadaire, sans fenêtre
    if (U.isWeekStart(s.day + 1) && h.acts) {
      UW.State.log(s, `Holding : ${h.acts} intervention${h.acts > 1 ? 's' : ''} de vos filiales cette semaine.`, 'info');
      UW.UI && UW.UI.toast(`Vos filiales : ${h.acts} intervention${h.acts > 1 ? 's' : ''} cette semaine. Détails dans Holding.`, 'info');
      h.acts = 0;
    }
  };

  // branché après l'immobilier dans la journée simulée
  const baseEstate = UW.Estate.daily;
  UW.Estate.daily = function (s) { baseEstate(s); H.daily(s); };

  /* ---------- Holding financière : baisse d'impôt ---------- */
  H.taxCut = (s) => { const f = H.sub(s, 'fin'); return f ? Math.min(4, f.emp) * 0.015 : 0; };
  const baseTax = UW.Eco.taxRate;
  UW.Eco.taxRate = function (s) { const r = baseTax.apply(this, arguments); const cut = H.taxCut(s); return cut ? Math.max(0.05, r - cut) : r; };

  /* ---------- Événements pris en charge par les filiales ---------- */
  const HANDLED = { tenant_damage: ['immo', 'p'], unpaid: ['immo', 'p'], fire: ['exploit', 'b'], strike: ['exploit', 'b'], cyber: ['exploit', 'b'], audit: ['fin', null] };
  if (UW.Events && UW.Events.autoChoice) {
    const baseAuto = UW.Events.autoChoice;
    UW.Events.autoChoice = function (s, q) {
      const r = baseAuto.apply(this, arguments);
      if (r >= 0) return r;
      const h = HANDLED[q.id];
      if (!h || !H.sub(s, h[0]) || !H.sub(s, h[0]).emp) return r;
      if (h[1] && !(q.ctx && H.isCovered(s, h[0], q.ctx[h[1]]))) return r;
      let ch;
      try { ch = UW.Events.get(q.id).choices(s, q.ctx); } catch (e) { return r; }
      const i = ch.findIndex((c) => !c.disabled);
      if (i >= 0) note(s, h[0], `${UW.Events.get(q.id).title} : réglé par la filiale (${UI_strip(ch[i].label)}).`);
      return i;
    };
  }
  const UI_strip = (t) => String(t).replace(/<[^>]+>/g, '');

  /* ---------- Page Holding ---------- */
  const UI = UW.UI, V = UW.Views;
  if (!UI || !V) return;
  UW.Icons.P.holding = UW.Icons.P.tower;
  const g = UI.NAV_GROUPS.find((x) => x[0] === 'Empire');
  if (g && !g[1].some((x) => x[0] === 'holding')) { g[1].splice(g[1].findIndex((x) => x[0] === 'finance'), 0, ['holding', 'Holding']); UI.NAV = UI.NAV_GROUPS.flatMap((x) => x[1]); }

  const ico = UI.ico, btn = UI.btn;
  const card = function (s, k) {
    const T = H.SUBS[k], f = H.sub(s, k);
    const head = `<div class="hd-h"><span class="hd-ico" style="--c:${T.color}">${ico(T.icon)}</span><div class="grow"><h4>${T.name}</h4><small class="muted">${T.desc}</small></div></div>`;
    if (!f) {
      const ok = T.unlock(s), c = H.createCost(s, k);
      return `<section class="panel hd ${ok ? '' : 'locked'}"><div class="panel-b">${head}
        <div class="hd-foot"><span class="sm">${ok ? `Création <b class="num">${U.money(c)}</b> · puis <b class="num">${U.money(H.salary(s, k))}</b>/mois par employé` : `${ico('lock')}${T.lockTxt}`}</span>
        ${ok ? btn(`${ico('plus')}Créer la filiale`, 'holdCreate', [k], 'sm primary', s.player.cash < c ? 'disabled' : '') : ''}</div></div></section>`;
    }
    const total = k === 'immo' ? s.properties.length : k === 'exploit' ? s.businesses.length : 0;
    const cap = H.capacity(s, k);
    const cover = T.per ? `<div class="hd-cover"><div class="row-sb sm"><span>Couverture</span><span class="num">${Math.min(cap, total)} / ${total} ${T.unit}${total > 1 ? 's' : ''}</span></div>${UI.bar(Math.min(cap, total), Math.max(1, total), T.color)}${cap < total ? `<small class="warn">${total - cap} ${T.unit}${total - cap > 1 ? 's' : ''} non couvert${total - cap > 1 ? 's' : ''} : embauchez ${Math.ceil((total - cap) / T.per)} employé${Math.ceil((total - cap) / T.per) > 1 ? 's' : ''}.</small>` : ''}</div>`
      : `<div class="hd-cover sm">Taux d'imposition : <b class="num">−${U.num1(H.taxCut(s) * 100)} points</b> (max. −6 avec 4 juristes)</div>`;
    const chk = (key, label) => `<label class="check"><input type="checkbox" ${f[key] ? 'checked' : ''} data-change="holdSet" data-args='["${k}","${key}"]'> ${label}</label>`;
    const sel = (key, label, opts) => `<label class="field"><span>${label}</span><select data-change="holdSetVal" data-args='["${k}","${key}"]'>${opts.map(([v, l]) => `<option value="${v}" ${String(f[key]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    const opts = k === 'immo' ? `${sel('threshold', 'Rénover sous', [[40, '40 % d\'état'], [60, '60 % d\'état'], [75, '75 % d\'état'], [0, 'Jamais']])}${chk('rent', 'Mettre en location les biens vides')}${chk('price', 'Ajuster les loyers automatiquement')}`
      : k === 'exploit' ? `${chk('staff', 'Maintenir l\'effectif conseillé')}${chk('expand', 'Agrandir les affaires rentables (une par semaine)')}${sel('payback', 'Si rentabilisé en moins de', [[90, '90 jours'], [180, '180 jours'], [365, '1 an']])}` : '';
    return `<section class="panel hd on"><div class="panel-b">${head}
      <div class="hd-emp"><span>${ico('users')}<b class="num">${f.emp}</b> ${k === 'fin' ? 'juriste' : 'employé'}${f.emp > 1 ? 's' : ''} · <span class="num">${U.money(H.salary(s, k) * f.emp)}</span>/mois</span>
        <span class="seg joined">${btn(ico('minus'), 'holdEmp', [k, -1], 'xs sq', f.emp ? '' : 'disabled title="Aucun employé"')}${btn(ico('plus'), 'holdEmp', [k, 1], 'xs sq', f.emp >= T.maxEmp ? 'disabled' : `title="Embaucher (${U.money(H.salary(s, k) * 0.5)} de frais)"`)}</span></div>
      ${cover}${opts ? `<div class="hd-opts">${opts}</div>` : ''}
      <div class="hd-foot">${btn('Dissoudre', 'holdClose', [k], 'xs danger')}</div></div></section>`;
  };
  V.holding = function (s) {
    const h = H.ensure(s);
    const n = Object.keys(h.subs).length;
    const payroll = U.sum(Object.keys(h.subs), (k) => H.salary(s, k) * h.subs[k].emp);
    const emp = U.sum(Object.values(h.subs), (f) => f.emp);
    const log = h.log.slice(0, 12);
    return `<div class="page">
      <header class="page-hero"><div class="art ${UW.Art.page('holding', '#D6A84F', 0.6)}"></div><div class="ph-in"><div><span class="eyebrow">Holding</span><h2 class="ph-title">Le groupe travaille pour vous</h2><p class="ph-sub">Des filiales de gestion avec leurs propres équipes : elles entretiennent votre parc immobilier, font tourner vos entreprises et optimisent vos impôts.</p></div></div></header>
      <div class="kpis">${UI.kpi('Filiales', `${n} / 3`, '', '', 'holding')}${UI.kpi('Employés', emp, 'dans le groupe', '', 'users')}${UI.kpi('Masse salariale', U.money(payroll), 'par mois', 'gold', 'cash')}${UI.kpi('Interventions', h.acts, 'cette semaine', '', 'wrench')}</div>
      <div class="grid c3 hd-grid">${Object.keys(H.SUBS).map((k) => card(s, k)).join('')}</div>
      <section class="panel"><div class="panel-h"><h3>Dernières interventions</h3></div><div class="panel-b">${log.length ? `<ul class="office-log">${log.map((l) => `<li><span class="muted">${U.date(l.d).label}</span><span class="hd-tag" style="--c:${H.SUBS[l.k].color}">${H.SUBS[l.k].name}</span> ${l.msg}</li>`).join('')}</ul>` : '<p class="muted" style="margin:0">Aucune intervention pour l\'instant.</p>'}</div></section>
    </div>`;
  };
})(window.UW);
