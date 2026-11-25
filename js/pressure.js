/* UNDERWORLD — pression de la ville : plus l'empire grossit, plus il attire les coups.
   Notoriété 0–100 tirée du patrimoine et du classement. Elle durcit les rivaux,
   déclenche des crises majeures à l'échelle de votre fortune et s'affiche sur la page Rivaux. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const Pr = (UW.Pressure = {});
  const E = () => UW.Eco;

  Pr.ensure = (s) => (s.pressure = s.pressure || { coalitionUntil: 0, crises: 0, lastCrisis: 0 });

  /** 50 k€ → 0 · 500 k€ → 25 · 5 M€ → 50 · 50 M€ → 75 · 500 M€ → 100, +10 si n°1, +5 si n°2. */
  Pr.level = function (s) {
    const nw = Math.max(1, E().netWorth(s) / s.eco.pi);
    const rank = UW.Rivals.rank(s);
    return U.clamp(25 * Math.log10(nw / 50000) + (rank === 1 ? 10 : rank === 2 ? 5 : 0), 0, 100);
  };
  Pr.coalition = (s) => Pr.ensure(s).coalitionUntil > s.day;
  Pr.attackMult = (s) => (1 + Pr.level(s) / 50) * (Pr.coalition(s) ? 2 : 1);
  Pr.sabotageTargets = (s) => 1 + Math.floor(Pr.level(s) / 34);
  Pr.label = (l) => (l < 20 ? 'Discret' : l < 40 ? 'Remarqué' : l < 60 ? 'Dans le viseur' : l < 80 ? 'Cible prioritaire' : 'Ennemi public');

  /* ---------- Crises majeures (montants proportionnels au patrimoine) ---------- */
  const nwPct = (s, p) => Math.max(5000 * s.eco.pi, E().netWorth(s) * p);
  const fine = (s, a) => { a *= 1 - UW.Mods.get(s, 'fines'); E().pay(s, a, 'fines'); s.stats.finesPaid += a; return a; };
  const crisisWeight = (s) => { const l = Pr.level(s); const p = Pr.ensure(s); return l >= 35 && s.day - p.lastCrisis > 42 ? (l - 30) / 25 : 0; };
  const mark = (s) => { const p = Pr.ensure(s); p.crises++; p.lastCrisis = s.day; };

  Pr.CRISES = [
    {
      id: 'cr_coalition', title: 'Coalition contre vous', icon: 'rivals', color: '#F05D68', weight: crisisWeight,
      prep: (s) => { const r = s.rivals.filter((x) => x.alive).sort((a, b) => UW.Rivals.netWorth(s, b) - UW.Rivals.netWorth(s, a)).slice(0, 2); return r.length === 2 && { a: r[0].id, b: r[1].id, c: Math.round(nwPct(s, 0.03)) }; },
      text: (s, c) => { const n = (id) => s.rivals.find((r) => r.id === id).name; return `${n(c.a)} et ${n(c.b)} mettent leurs querelles de côté : votre domination les inquiète davantage que leur rivalité. Ils préparent une offensive commune.`; },
      choices: (s, c) => [
        { label: `Acheter un des deux (${U.money(c.c)})`, hint: 'La coalition ne se forme pas', disabled: s.player.cash < c.c, run: (s) => { mark(s); E().pay(s, c.c, 'other'); return 'Une valise bien remplie et l\'alliance se dissout avant d\'avoir commencé.'; } },
        { label: 'Leur imposer une trêve', hint: s.player.inf >= 20 ? 'Influence −20, trêve de 4 semaines avec les deux' : 'Influence 20 requise', disabled: s.player.inf < 20, run: (s) => { mark(s); s.player.inf -= 20; for (const id of [c.a, c.b]) { const r = s.rivals.find((x) => x.id === id); if (r) r.truce = Math.max(r.truce, 4); } return 'Vos appuis politiques calment le jeu. Pour un temps.'; } },
        { label: 'Encaisser', hint: 'Attaques rivales ×2 pendant 8 semaines', run: (s) => { mark(s); Pr.ensure(s).coalitionUntil = s.day + 56; return 'La guerre est déclarée. Renforcez votre sécurité.'; } },
      ],
    },
    {
      id: 'cr_parquet', title: 'Le parquet financier s\'en mêle', icon: 'receipt', color: '#F05D68', weight: crisisWeight,
      prep: (s) => ({ a: Math.round(nwPct(s, 0.04)), l: Math.round(nwPct(s, 0.012)) }),
      text: (s, c) => `Une information judiciaire vise vos montages. Le procureur réclame ${U.money(c.a)} d'amende et la presse s'en régale.`,
      choices: (s, c) => [
        { label: `Payer l'amende`, hint: 'Réputation −3', run: (s) => { mark(s); fine(s, c.a); UW.Prog.addRep(s, -3); return 'Le dossier est clos. Votre image en prend un coup.'; } },
        { label: `Avocats d'affaires (${U.money(c.l)})`, hint: UW.Mods.role(s, 'avocat') ? 'Avocat dans l\'équipe : 80 % de réussite' : '50 % de réussite, sinon amende ×1,3', disabled: s.player.cash < c.l, run: (s) => {
          mark(s); E().pay(s, c.l, 'other');
          if (Math.random() < (UW.Mods.role(s, 'avocat') ? 0.8 : 0.5)) return 'Vice de procédure : non-lieu.';
          fine(s, c.a * 1.3); UW.Prog.addRep(s, -5); return 'Le tribunal suit le parquet, et alourdit la note.'; } },
        { label: 'Faire jouer vos relations', hint: s.player.inf >= 35 ? 'Influence −30, chaleur +15' : 'Influence 35 requise', disabled: s.player.inf < 35, run: (s) => { mark(s); s.player.inf -= 30; UW.Prog.addHeat(s, 15); return 'Le dossier se perd entre deux bureaux.'; } },
      ],
    },
    {
      id: 'cr_greve', title: 'Grève dans tout le groupe', icon: 'users', color: '#E8792F', weight: (s) => (s.businesses.length >= 12 ? crisisWeight(s) : 0),
      prep: (s) => ({ a: Math.round(U.sum(s.businesses, (b) => b.staff * D.BTYPES[b.type].wage) * s.eco.pi * 20) }),
      text: (s, c) => `Vos ${U.num(U.sum(s.businesses, (b) => b.staff))} salariés se coordonnent : ils réclament une prime de ${U.money(c.a)}, sinon c'est l'arrêt de travail.`,
      choices: (s, c) => [
        { label: `Verser la prime`, hint: 'Qualité +5 partout', disabled: s.player.cash < c.a, run: (s) => { mark(s); E().pay(s, c.a, 'staff'); s.businesses.forEach((b) => (b.quality = Math.min(100, b.quality + 5))); return 'Les équipes reprennent, motivées.'; } },
        { label: 'Négocier', hint: 'Moitié de la prime, 1 affaire sur 3 fermée 4 jours', disabled: s.player.cash < c.a / 2, run: (s) => { mark(s); E().pay(s, c.a / 2, 'staff'); U.shuffle(s.businesses.slice()).slice(0, Math.ceil(s.businesses.length / 3)).forEach((b) => (b.closed = Math.max(b.closed, 4))); return 'Accord a minima après quelques jours de piquets.'; } },
        { label: 'Tenir bon', hint: 'Toutes les affaires fermées 6 jours, réputation −4', run: (s) => { mark(s); s.businesses.forEach((b) => (b.closed = Math.max(b.closed, 6))); UW.Prog.addRep(s, -4); return 'Six jours de rideaux baissés dans toute la ville.'; } },
      ],
    },
    {
      id: 'cr_opa', title: 'Raid sur votre groupe', icon: 'finance', color: '#8154D8', weight: (s) => (UW.Rivals.rank(s) <= 2 ? crisisWeight(s) : 0),
      prep: (s) => { const b = s.businesses.slice().sort((x, y) => (y.lastRev || 0) - (x.lastRev || 0))[0]; return b && { b: b.id, a: Math.round(nwPct(s, 0.025)) }; },
      text: (s, c) => `Un fonds discret rachète la dette de vos fournisseurs et menace de prendre le contrôle de ${s.businesses.find((b) => b.id === c.b).name}, votre affaire la plus rentable.`,
      choices: (s, c) => [
        { label: `Contre-attaquer (${U.money(c.a)})`, hint: 'Vous gardez tout', disabled: s.player.cash < c.a, run: (s) => { mark(s); E().pay(s, c.a, 'other'); return 'Vous rachetez les créances avant eux.'; } },
        { label: 'Laisser faire', hint: 'Cette affaire perd 2 niveaux', run: (s) => { mark(s); const b = s.businesses.find((x) => x.id === c.b); if (b) { b.level = Math.max(1, b.level - 2); b.staff = Math.min(b.staff, UW.Biz.maxStaff(b)); } return 'Le fonds démantèle une partie de l\'affaire avant de revendre.'; } },
      ],
    },
  ];
  Pr.CRISES.forEach((c) => { UW.Events.LIST.push(c); UW.Icons.EVENT[c.id] = [c.icon, c.color]; });

  /* ---------- Affichage : page Rivaux ---------- */
  const V = UW.Views;
  if (!V || !V.rivals) return;
  const baseRivals = V.rivals;
  V.rivals = function (s) {
    const html = baseRivals(s);
    const l = Pr.level(s);
    const ico = UW.UI.ico;
    const tax = UW.Eco.taxRate(s);
    const panel = `<div class="panel pressure"><div class="panel-b">
      <div class="row-sb"><div><span class="eyebrow">Pression de la ville</span><h3 style="margin:2px 0 0">${Pr.label(l)} <span class="muted num">${Math.round(l)}/100</span></h3></div>${Pr.coalition(s) ? `<span class="chip" style="--c:#F05D68">${ico('rivals')}Coalition active · ${Pr.ensure(s).coalitionUntil - s.day} j</span>` : ''}</div>
      ${UW.UI.bar(l, 100, l >= 60 ? '#F05D68' : l >= 35 ? '#E8792F' : '#D6A84F')}
      <div class="dl" style="margin-top:10px"><span>Attaques rivales</span><span>×${U.num2(Pr.attackMult(s))}</span><span>Affaires visées par sabotage</span><span>${Pr.sabotageTargets(s)}</span><span>Guerre des prix</span><span>${l >= 40 ? 'Tout le quartier' : 'Une affaire'}</span><span>Crises majeures</span><span>${l >= 35 ? 'Possibles' : 'Dès 35'}</span><span>Impôt effectif (dernier mois)</span><span>${U.pct(tax)}</span></div>
      <p class="muted sm" style="margin:10px 0 0">La pression monte avec votre patrimoine et votre classement. Sécurité, gérants, influence et trésorerie de réserve sont vos protections.</p>
    </div></div>`;
    return html.replace('<div class="kpis">', panel + '<div class="kpis">');
  };
})(window.UW);
