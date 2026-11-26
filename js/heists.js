/* UNDERWORLD — les coups : braquages planifiés (cible, équipe, approche, préparatifs) puis joués phase par phase.
   Butin indexé sur le patrimoine pour rester intéressant en fin de partie. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const X = (UW.Heists = {});

  X.TARGETS = [
    { id: 'bijouterie', name: 'Bijouterie Valmont', place: 'Centre-ville', lvl: 5, loot: 30000, diff: 30, heat: 14, color: '#D6A84F',
      desc: 'Une vitrine bien garnie et un système d\'alarme d\'un autre âge.' },
    { id: 'fourgon', name: 'Fourgon blindé', place: 'Rocade nord', lvl: 8, loot: 90000, diff: 45, heat: 20, color: '#389BFF',
      desc: 'La recette hebdomadaire de trois centres commerciaux, escortée par deux convoyeurs.' },
    { id: 'casino', name: 'Le Royal Palace', place: 'Front de mer', lvl: 12, loot: 320000, diff: 60, heat: 26, color: '#8154D8',
      desc: 'La salle des comptes du plus grand casino de la ville, la nuit de la finale de poker.' },
    { id: 'musee', name: 'Musée des Docks', place: 'Docks', lvl: 15, loot: 1000000, diff: 72, heat: 32, color: '#36C98F', art: true,
      desc: 'Une exposition temporaire… et « La Dame des Docks », une toile qu\'aucun collectionneur ne peut acheter.' },
    { id: 'banque', name: 'Banque centrale de Port-Sombre', place: 'Quartier des affaires', lvl: 20, loot: 3500000, diff: 86, heat: 40, color: '#F05D68',
      desc: 'Le coup d\'une vie : la salle des coffres, sous trois étages de béton.' },
  ];
  X.SLOTS = {
    brain: { name: 'Cerveau', roles: ['informateur', 'avocat', 'comptable', 'banquier'], icon: 'eye', skill: 'charisme' },
    tech: { name: 'Technicien', roles: ['hacker'], icon: 'terminal', skill: null },
    muscle: { name: 'Gros bras', roles: ['garde', 'flic'], icon: 'shield', skill: 'rue' },
    drive: { name: 'Chauffeur', roles: ['informateur', 'garde', 'recruteur'], icon: 'car', skill: 'rue' },
  };
  X.APPROACH = {
    discret: { name: 'Discrète', desc: 'Les techniciens brillent. Chaleur ×0,6.', bonus: { tech: 0.12, brain: 0.05 }, heat: 0.6, loot: 1 },
    rapide: { name: 'Éclair', desc: 'Le chauffeur est roi. Butin ×0,85.', bonus: { drive: 0.15 }, heat: 1, loot: 0.85 },
    force: { name: 'En force', desc: 'Les gros bras décident. Chaleur ×1,6.', bonus: { muscle: 0.15 }, heat: 1.6, loot: 1.1 },
  };
  X.PREP = {
    plans: { name: 'Plans du bâtiment', pct: 0.04, desc: '+8 % aux choix du cerveau', bonus: { brain: 0.08 } },
    gear: { name: 'Matériel professionnel', pct: 0.06, desc: '+8 % technique et force', bonus: { tech: 0.08, muscle: 0.08 } },
    inside: { name: 'Complice à l\'intérieur', pct: 0.1, desc: '+10 % à toutes les phases', bonus: { brain: 0.1, tech: 0.1, muscle: 0.1, drive: 0.1 } },
  };
  X.CUT = 0.06; // part de chaque membre de l'équipe
  X.COOLDOWN = 28;

  // phases : chaque choix s'appuie sur un rôle de l'équipe
  const PHASES = [
    { title: 'L\'entrée', text: 'Minuit passé. Les caméras balaient la façade, un vigile fait sa ronde.', choices: [
      { label: 'Couper les caméras', stat: 'tech', ok: 'Écrans noirs au poste de sécurité. Vous entrez comme des fantômes.', ko: 'Une caméra redémarre trop tôt : votre silhouette est enregistrée.' },
      { label: 'Bluffer le vigile', stat: 'brain', ok: 'Un faux badge, un sourire : il vous tient la porte.', ko: 'Le vigile hésite, puis décroche sa radio.' },
      { label: 'Neutraliser le vigile', stat: 'muscle', heat: 6, ok: 'Il ne se réveillera pas avant l\'aube.', ko: 'Il se débat et déclenche l\'alarme silencieuse.' },
    ] },
    { title: 'Le coffre', text: 'La porte blindée est devant vous. Le temps presse.', vault: true, choices: [
      { label: 'Craquer la serrure électronique', stat: 'tech', ok: 'Le code tombe en quatre minutes. Le coffre s\'ouvre en grand.', ko: 'Le système se verrouille : vous ne prenez que ce qui dépasse.' },
      { label: 'Découper au chalumeau', stat: 'muscle', heat: 4, ok: 'Le métal cède. Tout y passe.', ko: 'Trop long, trop bruyant : il faut partir avec une partie seulement.' },
      { label: 'Faire ouvrir le directeur', stat: 'brain', ok: 'Le directeur, persuadé, compose lui-même le code.', ko: 'Il fait exprès de se tromper : l\'ouverture n\'est que partielle.' },
    ] },
    { title: 'La fuite', text: 'Des sirènes, au loin. Il faut quitter le quartier.', escape: true, choices: [
      { label: 'Suivre l\'itinéraire prévu', stat: 'drive', ok: 'Ruelles, parking souterrain, changement de voiture : envolés.', ko: 'Une rue barrée. La poursuite s\'engage.' },
      { label: 'Se fondre dans la foule', stat: 'brain', ok: 'Vous sortez par la grande porte, au milieu des fêtards.', ko: 'Un témoin vous reconnaît et vous suit.' },
      { label: 'Forcer le barrage', stat: 'muscle', heat: 8, ok: 'Le barrage vole en éclats. Personne ne vous rattrape.', ko: 'Le choc immobilise la voiture. Il faut finir à pied.' },
    ] },
  ];
  const TWISTS = [
    { title: 'Imprévu : une patrouille', text: 'Une voiture de police s\'arrête juste devant l\'entrée.', choices: [
      { label: 'Attendre qu\'elle reparte', stat: 'brain', ok: 'Dix minutes interminables, puis elle repart.', ko: 'Les agents descendent pour un contrôle de routine.' },
      { label: 'Créer une diversion', stat: 'drive', ok: 'Une alarme de voiture deux rues plus loin : la patrouille file.', ko: 'La diversion attire encore plus d\'attention.' },
    ] },
    { title: 'Imprévu : le système change', text: 'Le protocole de sécurité a été mis à jour cette semaine.', choices: [
      { label: 'Improviser un contournement', stat: 'tech', ok: 'Une faille dans la mise à jour. Merci les prestataires.', ko: 'Une alerte part vers la société de surveillance.' },
      { label: 'Passer par les gaines techniques', stat: 'muscle', ok: 'Étroit, poussiéreux, mais efficace.', ko: 'Une grille cède dans un fracas métallique.' },
    ] },
    { title: 'Imprévu : un otage encombrant', text: 'Un employé faisait des heures supplémentaires.', choices: [
      { label: 'Le rassurer et l\'enfermer', stat: 'brain', ok: 'Il promet de ne rien dire. Il tiendra parole.', ko: 'Il s\'enfuit par une porte de service.' },
      { label: 'L\'attacher solidement', stat: 'muscle', heat: 5, ok: 'Il ne bougera pas.', ko: 'Il hurle. Tout l\'étage l\'entend.' },
    ] },
  ];

  X.ensure = function (s) {
    if (!s.heists) s.heists = { cd: {}, done: 0, loot: 0, clean: 0, fails: 0, history: [] };
    return s.heists;
  };
  X.loot = function (s, t) {
    const base = t.loot * s.eco.pi;
    return Math.round(base * Math.sqrt(Math.max(1, UW.Eco.netWorth(s) / (base * 30))) / 100) * 100;
  };
  X.available = function (s, t) {
    const h = X.ensure(s);
    if (s.player.level < t.lvl) return `Niveau ${t.lvl} requis.`;
    if (h.cd[t.id] && h.cd[t.id] > s.day) return `La cible se méfie encore : jour ${h.cd[t.id]}.`;
    if (s.player.heat >= 75) return 'Trop surveillé (chaleur ≥ 75).';
    return null;
  };
  X.crewPool = (s) => s.npcs.filter((n) => n.hired && !n.awayUntil && !n.assignedTo);

  /* ---------- Planification ---------- */
  let plan = null, run = null;
  X.plan = () => plan;
  X.open = function (s, id) {
    const t = X.TARGETS.find((x) => x.id === id);
    const err = t && X.available(s, t);
    if (!t || err) return err || 'Cible inconnue.';
    plan = { t: t.id, approach: 'discret', crew: { brain: null, tech: null, muscle: null, drive: null }, prep: {} };
    // équipe proposée : le meilleur profil pour chaque poste
    const used = new Set();
    for (const k of Object.keys(X.SLOTS)) {
      const best = X.crewPool(s).filter((n) => !used.has(n.id)).sort((a, b) => X.fit(b, k) - X.fit(a, k))[0];
      if (best && X.fit(best, k) >= 3) { plan.crew[k] = best.id; used.add(best.id); }
    }
    X.planModal(s);
    return null;
  };
  X.fit = (n, k) => n.skill * (X.SLOTS[k].roles.includes(n.role) ? 1.5 : 0.7) * (n.loyalty >= 25 ? 1 : 0.6);
  X.stat = function (s, k) {
    const id = (run || plan).crew[k];
    const n = id && s.npcs.find((x) => x.id === id);
    const sk = X.SLOTS[k].skill;
    return (n ? X.fit(n, k) : 0) + (sk ? s.player.skills[sk] * 0.5 : 0);
  };
  X.chance = function (s, p, k) {
    const t = X.TARGETS.find((x) => x.id === p.t);
    let c = 0.3 + X.stat(s, k) * 0.055 - t.diff / 250 + (X.APPROACH[p.approach].bonus[k] || 0);
    for (const pk in p.prep) if (p.prep[pk]) c += X.PREP[pk].bonus[k] || 0;
    return U.clamp(c, 0.08, 0.95);
  };
  X.prepCost = (s, p) => { const t = X.TARGETS.find((x) => x.id === p.t); return U.sum(Object.keys(p.prep).filter((k) => p.prep[k]), (k) => X.PREP[k].pct * X.loot(s, t)); };
  X.crewCount = (p) => Object.values(p.crew).filter(Boolean).length;

  X.setCrew = function (s, slot, id) {
    if (!plan) return null;
    for (const k in plan.crew) if (plan.crew[k] === id) plan.crew[k] = null;
    plan.crew[slot] = id || null;
    return null;
  };
  X.setApproach = (s, a) => { if (plan && X.APPROACH[a]) plan.approach = a; return null; };
  X.togglePrep = (s, k, v) => { if (plan && X.PREP[k]) plan.prep[k] = !!v; return null; };

  const pct = (c) => `${Math.round(c * 100)} %`;
  X.planModal = function (s) {
    const UI = UW.UI, ico = UI.ico, btn = UI.btn;
    UI.modal({
      title: X.TARGETS.find((x) => x.id === plan.t).name, eyebrow: 'Préparer le coup', icon: 'mask', wide: true, cls: 'heist-m',
      body: () => {
        const t = X.TARGETS.find((x) => x.id === plan.t);
        const loot = X.loot(s, t), pool = X.crewPool(s);
        const avg = U.sum(Object.keys(X.SLOTS), (k) => X.chance(s, plan, k)) / 4;
        const slot = (k) => {
          const S = X.SLOTS[k];
          return `<div class="hs-slot"><span class="hs-sl">${ico(S.icon)}<b>${S.name}</b><small class="muted">${S.roles.map((r) => D.ROLES[r].name).join(', ')}</small></span>
            <select data-change="heistCrew" data-args='["${k}"]'><option value="">— Personne —</option>${pool.map((n) => `<option value="${n.id}" ${plan.crew[k] === n.id ? 'selected' : ''}>${U.esc(n.name)} · ${D.ROLES[n.role].name} · comp. ${n.skill}${X.SLOTS[k].roles.includes(n.role) ? ' ★' : ''}</option>`).join('')}</select>
            <span class="hs-ch num">${pct(X.chance(s, plan, k))}</span></div>`;
        };
        return `<p class="muted" style="margin-top:0">${t.desc}</p>
          <div class="hs-sum"><div><small>Butin estimé</small><b class="num gold">${U.money(loot * X.APPROACH[plan.approach].loot)}</b></div><div><small>Part de l'équipe</small><b class="num">${pct(X.crewCount(plan) * X.CUT)}</b></div><div><small>Préparatifs</small><b class="num">${U.money(X.prepCost(s, plan))}</b></div><div><small>Réussite moyenne</small><b class="num">${pct(avg)}</b></div></div>
          <h4>Approche</h4><div class="hs-appr">${Object.entries(X.APPROACH).map(([k, a]) => `<button class="choice ${plan.approach === k ? 'on' : ''}" data-act="heistApproach" data-args='["${k}"]'><span><b>${a.name}</b><small>${a.desc}</small></span></button>`).join('')}</div>
          <h4>Équipe <small class="muted">(chance de réussite des choix de chaque poste ; ★ profil idéal ; chaque membre prend ${pct(X.CUT)} du butin)</small></h4>
          ${pool.length ? Object.keys(X.SLOTS).map(slot).join('') : `<p class="muted">Personne de libre dans votre réseau : les membres qui dirigent une entreprise ou sont absents ne peuvent pas participer. Vous pouvez tenter le coup seul, mais c'est risqué.</p>`}
          <h4>Préparatifs</h4><div class="hs-prep">${Object.entries(X.PREP).map(([k, p]) => `<label class="check"><input type="checkbox" ${plan.prep[k] ? 'checked' : ''} data-change="heistPrep" data-args='["${k}"]'> ${p.name} · <span class="num">${U.money(p.pct * loot)}</span> <small class="muted">${p.desc}</small></label>`).join('')}</div>`;
      },
      actions: () => [{ label: 'Annuler', act: 'closeModal' }, { label: `${UW.UI.ico('mask')}Lancer le coup`, act: 'heistStart', cls: 'primary', disabled: s.player.cash < X.prepCost(s, plan) }],
    });
  };

  /* ---------- Déroulé ---------- */
  X.start = function (s) {
    if (!plan) return null;
    const t = X.TARGETS.find((x) => x.id === plan.t);
    const err = X.available(s, t);
    if (err) return err;
    const cost = X.prepCost(s, plan);
    if (s.player.cash < cost) return 'Fonds insuffisants pour les préparatifs.';
    UW.Eco.pay(s, cost, 'other');
    const phases = PHASES.slice();
    if (Math.random() < 0.6) phases.splice(U.rint(1, 2), 0, U.pick(TWISTS));
    run = Object.assign(JSON.parse(JSON.stringify(plan)), { phases, i: 0, alert: 0, vault: 1, escaped: true, heat: 0, log: [] });
    plan = null;
    X.ensure(s).cd[t.id] = s.day + X.COOLDOWN;
    X.runModal(s);
    return null;
  };
  X.runModal = function (s) {
    const UI = UW.UI, ico = UI.ico;
    const t = X.TARGETS.find((x) => x.id === run.t);
    UI.modal({
      title: t.name, eyebrow: run.i < run.phases.length ? `Phase ${run.i + 1} / ${run.phases.length}` : 'Le coup est terminé', icon: 'mask', locked: true, wide: true, cls: 'heist-m',
      body: () => {
        const ph = run.phases[run.i];
        const alert = `<div class="hs-alert">${[0, 1, 2].map((i) => `<i class="${i < run.alert ? 'on' : ''}"></i>`).join('')}<span>Alerte ${run.alert} / 3</span></div>`;
        const log = run.log.map((l) => `<li class="${l.ok ? 'ok' : 'ko'}">${ico(l.ok ? 'check' : 'x')}<span><b>${l.title}</b> · ${l.text}</span></li>`).join('');
        if (!ph) return `${alert}<ul class="hs-log">${log}</ul>${run.result}`;
        return `${alert}${log ? `<ul class="hs-log">${log}</ul>` : ''}<h4>${ph.title}</h4><p class="ev-text">${ph.text}</p>
          <div class="choices">${ph.choices.map((c, ci) => `<button class="choice" data-act="heistChoose" data-args="[${ci}]"><span><b>${c.label}</b><small>${X.SLOTS[c.stat].name} · ${pct(X.chance(s, run, c.stat))} de réussite${c.heat ? ' · bruyant' : ''}</small></span>${ico('arrow')}</button>`).join('')}</div>`;
      },
      actions: () => (run.i >= run.phases.length ? [{ label: 'Continuer', act: 'heistClose', cls: 'primary' }] : []),
    });
  };
  X.choose = function (s, ci) {
    if (!run || run.i >= run.phases.length) return null;
    const ph = run.phases[run.i], c = ph.choices[ci];
    if (!c) return null;
    const ok = Math.random() < X.chance(s, run, c.stat);
    run.heat += c.heat || 0;
    if (!ok) run.alert++;
    if (ph.vault && !ok) run.vault = 0.4;
    if (ph.escape && !ok) run.escaped = false;
    run.log.push({ ok, title: ph.title, text: ok ? c.ok : c.ko });
    UW.Sound && UW.Sound.play(ok ? 'hit' : 'miss');
    run.i++;
    if (run.alert >= 3 || run.i >= run.phases.length) X.finish(s);
    UW.UI.renderModal();
    return null;
  };
  X.finish = function (s) {
    const h = X.ensure(s);
    const t = X.TARGETS.find((x) => x.id === run.t);
    const A = X.APPROACH[run.approach];
    const crew = Object.values(run.crew).filter(Boolean).map((id) => s.npcs.find((n) => n.id === id)).filter(Boolean);
    const busted = run.alert >= 3 || (!run.escaped && run.alert >= 2);
    run.i = run.phases.length;
    let html;
    if (busted) {
      const fine = X.loot(s, t) * 0.15;
      UW.Eco.pay(s, fine, 'fines');
      s.stats.finesPaid += fine;
      UW.Prog.addHeat(s, 30, true);
      const jailed = crew.length ? U.pick(crew) : null;
      if (jailed) { jailed.awayUntil = s.day + 40; jailed.loyalty = Math.max(0, jailed.loyalty - 15); }
      h.fails++;
      h.history.unshift({ d: s.day, t: t.id, ok: false, loot: 0 });
      UW.State.log(s, `Coup raté : ${t.name}. Amende ${U.money(fine)}${jailed ? `, ${jailed.name} en détention` : ''}.`, 'bad');
      html = `<div class="hs-res ko"><b>Le coup tourne mal.</b><p>La police vous cueille avant la fin. Amende et caution : <b class="num">${U.money(fine)}</b>. Chaleur +30.${jailed ? ` ${U.esc(jailed.name)} reste en détention 40 jours.` : ''}</p></div>`;
      UW.Sound && UW.Sound.play('fail');
    } else {
      let loot = X.loot(s, t) * A.loot * run.vault * (run.escaped ? 1 : 0.5);
      const cut = loot * X.CUT * crew.length;
      loot -= cut;
      UW.Eco.earn(s, loot, 'other');
      const heat = (t.heat * A.heat + run.heat) * (1 + run.alert * 0.35);
      UW.Prog.addHeat(s, heat);
      UW.Prog.addXP(s, 60 + t.lvl * 12);
      crew.forEach((n) => { n.loyalty = Math.min(100, n.loyalty + 6); n.relation = Math.min(100, n.relation + 5); });
      h.done++; h.loot += loot;
      if (!run.alert) h.clean++;
      h.history.unshift({ d: s.day, t: t.id, ok: true, loot });
      let extra = '';
      if (t.art && run.vault === 1 && UW.Collection && !UW.Collection.owns(s, 'dame')) { UW.Collection.give(s, 'dame'); extra = '<p><b>Et « La Dame des Docks » rejoint votre collection privée.</b></p>'; }
      UW.State.log(s, `Coup réussi : ${t.name}, ${U.money(loot)} net.`, 'good');
      html = `<div class="hs-res ok"><b>${run.alert ? 'Le coup est fait.' : 'Un travail d\'orfèvre.'}</b><p>Butin net : <b class="num gold">${U.money(loot)}</b>${cut ? ` (équipe : ${U.money(cut)})` : ''}. Chaleur +${Math.round(heat)}.${run.vault < 1 ? ' Le coffre n\'a été vidé qu\'en partie.' : ''}${!run.escaped ? ' La moitié du butin a été abandonnée pendant la fuite.' : ''}</p>${extra}</div>`;
      UW.Sound && UW.Sound.play('success');
    }
    if (h.history.length > 10) h.history.length = 10;
    run.result = html;
    UW.Prog.checkAchievements(s);
  };
  X.close = function () { run = null; UW.UI.closeModal(); return null; };

  /* ---------- Succès ---------- */
  D.ACHIEVEMENTS.push(
    { id: 'h_first', name: 'Premier coup', desc: 'Réussir un coup.', icon: '🎭', check: (s) => s.heists && s.heists.done >= 1, reward: { xp: 150 } },
    { id: 'h_clean', name: 'Sans une égratignure', desc: 'Réussir un coup sans la moindre alerte.', icon: '🎭', check: (s) => s.heists && s.heists.clean >= 1, reward: { xp: 250 } },
    { id: 'h_bank', name: 'Le casse du siècle', desc: 'Dévaliser la banque centrale.', icon: '🏦', check: (s) => s.heists && s.heists.history.some((x) => x.t === 'banque' && x.ok), reward: { xp: 1500, inf: 5 } },
  );

  /* ---------- Page ---------- */
  const UI = UW.UI, V = UW.Views;
  if (!UI || !V) return;
  UW.Icons.P.heists = UW.Icons.P.mask;
  const g = UI.NAV_GROUPS.find((x) => x[0] === 'Pouvoir');
  if (g && !g[1].some((x) => x[0] === 'heists')) { g[1].splice(2, 0, ['heists', 'Coups']); UI.NAV = UI.NAV_GROUPS.flatMap((x) => x[1]); }
  V.heists = function (s) {
    const h = X.ensure(s), ico = UI.ico, btn = UI.btn;
    const pool = X.crewPool(s);
    const cards = X.TARGETS.map((t) => {
      const err = X.available(s, t);
      const locked = s.player.level < t.lvl;
      return `<article class="panel hs-card ${locked ? 'locked' : ''}" style="--c:${t.color}"><div class="panel-b">
        <div class="hs-ch-h"><span class="hd-ico" style="--c:${t.color}">${ico(t.art ? 'star' : 'mask')}</span><div class="grow"><h4>${t.name}</h4><small class="muted">${t.place}</small></div><span class="chip" style="--c:${t.color}">Difficulté ${t.diff}</span></div>
        <p class="sm muted">${t.desc}</p>
        <div class="row-sb"><span class="sm">Butin estimé</span><b class="num gold">${locked ? '—' : U.money(X.loot(s, t))}</b></div>
        <div class="row-sb"><span class="sm">Chaleur</span><span class="num sm">+${t.heat}</span></div>
        ${err ? `<small class="warn">${ico('lock')}${err}</small>` : btn(`${ico('mask')}Préparer le coup`, 'heistOpen', [t.id], 'sm primary')}</div></article>`;
    }).join('');
    const hist = h.history.map((x) => { const t = X.TARGETS.find((y) => y.id === x.t); return `<li><span class="muted">${U.date(x.d).label}</span> ${t.name} · ${x.ok ? `<b class="pos num">+${U.money(x.loot)}</b>` : '<b class="neg">raté</b>'}</li>`; }).join('');
    return `<div class="page">
      <header class="page-hero"><div class="art ${UW.Art.page('heists', '#F05D68', 0.3)}"></div><div class="ph-in"><div><span class="eyebrow">Coups</span><h2 class="ph-title">Les grands coups</h2><p class="ph-sub">Choisissez une cible, montez une équipe avec votre réseau, préparez le terrain… puis jouez chaque phase. Chaque cible se méfie ${X.COOLDOWN} jours après votre passage.</p></div></div></header>
      <div class="kpis">${UI.kpi('Coups réussis', h.done, `${h.fails} raté${h.fails > 1 ? 's' : ''}`, '', 'mask')}${UI.kpi('Butin total', U.money(h.loot), '', 'gold', 'cash')}${UI.kpi('Équipe disponible', pool.length, 'membres libres du réseau', '', 'users')}${UI.kpi('Chaleur', Math.round(s.player.heat), s.player.heat >= 75 ? 'trop surveillé' : 'coups possibles sous 75', s.player.heat >= 60 ? 'neg' : '', 'flame')}</div>
      <div class="grid c3 hd-grid">${cards}</div>
      ${hist ? `<section class="panel"><div class="panel-h"><h3>Historique</h3></div><div class="panel-b"><ul class="office-log">${hist}</ul></div></section>` : ''}
    </div>`;
  };
})(window.UW);
