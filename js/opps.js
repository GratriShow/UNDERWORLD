/* UNDERWORLD — opportunités rares et activités annexes (enchères, négociations, gala, appels d'offres, start-ups),
   scénarios de départ. Chaque activité a une mécanique interactive et des conséquences durables. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const O = (UW.Opps = {});
  const ico = (n, c) => UW.Icons.svg(n, c);
  const pill = (t, c) => `<span class="chip" style="--c:${c || '#8993A5'}">${t}</span>`;
  const bar = (f, c) => `<div class="bar lg"><i style="width:${U.clamp(f * 100, 0, 100)}%;--c:${c || '#389BFF'}"></i></div>`;
  const nw = (s) => UW.Eco.netWorth(s);
  const dname = (id) => D.DISTRICTS.find((d) => d.id === id).name;

  // bâtiment historique : type de bien unique, jamais proposé en annonce classique
  D.PTYPES.monument = { name: 'Bâtiment historique', icon: '🏛️', value: 2400000, rent: 30000, energy: 0, rep: 0.06, lvl: 99 };
  UW.Icons.PROP.monument = 'influence';

  /* ---------- Exécution d'une activité dans une fenêtre dédiée ---------- */
  function actx() {
    const c = { _t: [], _l: [], _raf: [], alive: true };
    c.after = (fn, ms) => { const id = setTimeout(() => c.alive && fn(), ms); c._t.push(id); return id; };
    c.every = (fn, ms) => { const id = setInterval(() => c.alive && fn(), ms); c._t.push(id); return id; };
    c.loop = (fn) => { let last = performance.now(); const tick = (now) => { if (!c.alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (fn(dt) !== false) c._raf.push(requestAnimationFrame(tick)); }; c._raf.push(requestAnimationFrame(tick)); };
    c.on = (el, ev, fn) => { el.addEventListener(ev, fn); c._l.push([el, ev, fn]); };
    c.cleanup = () => { c.alive = false; c._t.forEach((i) => { clearTimeout(i); clearInterval(i); }); c._raf.forEach(cancelAnimationFrame); c._l.forEach(([el, ev, fn]) => el.removeEventListener(ev, fn)); };
    return c;
  }
  O.run = function (opts, play) {
    const s = UW.G;
    const ctx = actx();
    let ended = false;
    const finish = (summary) => {
      if (ended) return; ended = true; ctx.cleanup();
      UW.UI.st.modal = null;
      UW.UI.modal({ title: summary.title, eyebrow: opts.eyebrow, icon: summary.icon || opts.icon, art: opts.art, cls: summary.good ? 'story' : '', keep: true,
        body: `<p class="ev-text">${summary.text}</p>${summary.lines ? `<div class="ledger">${summary.lines.map(([k, v]) => `<div class="lrow"><span>${k}</span><b class="num">${v}</b></div>`).join('')}</div>` : ''}`,
        actions: [{ label: 'Continuer', act: 'closeModal', cls: 'primary' }] });
      UW.Prog.checkAchievements(s);
      UW.UI.render();
    };
    UW.UI.modal({ title: opts.title, eyebrow: opts.eyebrow, icon: opts.icon, art: opts.art, locked: true, keep: true, wide: true, cls: 'minigame',
      body: `<div class="mg"><div class="mg-head"><div class="chips">${(opts.chips || []).join('')}</div>${opts.noQuit ? '' : `<button class="btn sm ghost op-quit">${ico('x')}Renoncer</button>`}</div><div class="mg-stage"></div></div>`,
      onMount: (root) => {
        const q = root.querySelector('.op-quit');
        if (q) ctx.on(q, 'click', () => finish({ title: 'Vous renoncez', text: 'L\'occasion vous file entre les doigts.', icon: 'x' }));
        try { play(root.querySelector('.mg-stage'), Object.assign(ctx, { s, rep: s.player.rep, aid: 1 + s.player.skills.negociation * 0.02 }), finish); } catch (e) { console.error(e); finish({ title: 'Imprévu', text: 'L\'activité a été annulée.' }); }
      } });
  };

  /* ---------- Enchères en temps réel ---------- */
  O.auction = function (stage, ctx, cfg, cb) {
    const s = ctx.s;
    let price = cfg.start, top = null, t = 6, over = false, lastBidAt = 0;
    const log = [];
    const bidders = cfg.bidders.map((b) => Object.assign({ out: false, next: U.rfloat(0.6, 2.2) }, b));
    const inc = () => Math.max(cfg.inc, Math.round(price * 0.04 / 50) * 50);
    const myMax = () => s.player.cash;
    stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#D6A84F">${ico('gavel')}</span><div><span class="eyebrow">Lot · ${cfg.item}</span><h3>Estimation : ${U.money(cfg.estimate[0])} – ${U.money(cfg.estimate[1])}</h3><p class="sm muted" style="margin:0">${cfg.desc || ''}</p></div></div>
      <div class="auc"><div class="auc-l"><div class="auc-price"><small>Enchère actuelle</small><b class="num gold" id="au-p">${U.money(price)}</b><small id="au-top">Mise à prix</small></div>
        <div class="auc-clock"><div class="bar lg"><i id="au-t" style="width:100%;--c:#D6A84F"></i></div><b id="au-call">Les enchères sont ouvertes</b></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn primary au-b" data-k="1">${ico('plus')}Enchérir +<span id="au-i1"></span></button><button class="btn au-b" data-k="3">+<span id="au-i3"></span></button><button class="btn ghost au-out">Se retirer</button></div>
        <small class="muted center">Votre trésorerie limite vos enchères : ${U.money(myMax())}</small></div>
        <div class="auc-r"><span class="eyebrow">Salle</span><div class="auc-b">${bidders.map((b, i) => `<div class="aub" data-i="${i}"><b>${U.esc(b.name)}</b><small>${b.style === 'agressif' ? 'Agressif' : b.style === 'sniper' ? 'Attend son heure' : 'Prudent'}${b.intel ? ` · plafond ≈ ${U.money(b.intel)}` : ''}</small></div>`).join('')}</div><div class="nego-log" id="au-log"></div></div></div></div>`;
    const $ = (q) => stage.querySelector(q);
    const paint = () => {
      $('#au-p').textContent = U.money(price);
      $('#au-top').textContent = top === null ? 'Mise à prix' : top === 'me' ? 'Vous menez' : `${bidders[top].name} mène`;
      $('#au-top').className = top === 'me' ? 'pos' : '';
      $('#au-i1').textContent = U.money(inc()); $('#au-i3').textContent = U.money(inc() * 3);
      stage.querySelectorAll('.aub').forEach((el) => { const b = bidders[+el.dataset.i]; el.classList.toggle('lead', top === +el.dataset.i); el.classList.toggle('out', b.out); });
      $('#au-log').innerHTML = log.slice(-6).map((l) => `<div class="nl ${l.me ? 'me' : 'them'}"><small>${l.who}</small><b class="num">${U.money(l.v)}</b></div>`).join('');
      stage.querySelectorAll('.au-b').forEach((b) => (b.disabled = top === 'me' || price + inc() * +b.dataset.k > myMax()));
    };
    const bid = (who, v) => { price = v; top = who; t = Math.max(t, 3.2); lastBidAt = t; log.push({ who: who === 'me' ? 'Vous' : bidders[who].name, v, me: who === 'me' }); paint(); };
    stage.querySelectorAll('.au-b').forEach((b) => ctx.on(b, 'click', () => { if (over || top === 'me') return; const v = price + inc() * +b.dataset.k; if (v <= myMax()) { bid('me', v); t = Math.max(t, 4); } }));
    ctx.on($('.au-out'), 'click', () => end(true));
    const end = (quit) => {
      if (over) return; over = true;
      const won = top === 'me' && !quit;
      if (won && lastBidAt < 1.2) s.stats.snipes = (s.stats.snipes || 0) + 1;
      $('#au-call').textContent = won ? `Adjugé, pour vous, à ${U.money(price)} !` : top === null ? 'Lot retiré, faute d\'enchères' : top === 'me' ? 'Vous vous êtes retiré' : `Adjugé à ${bidders[top].name}`;
      ctx.after(() => cb({ won, price }), 1300);
    };
    ctx.loop((dt) => {
      if (over) return false;
      t -= dt;
      $('#au-t').style.width = U.clamp((t / 6) * 100, 0, 100) + '%';
      $('#au-call').textContent = t > 3 ? (top === null ? 'Les enchères sont ouvertes' : 'Qui dit mieux ?') : t > 1.5 ? 'Une fois…' : t > 0 ? 'Deux fois…' : '';
      bidders.forEach((b, i) => {
        if (b.out || top === i) return;
        b.next -= dt;
        const nextPrice = price + inc();
        if (nextPrice > b.max) { b.out = true; paint(); return; }
        const want = b.style === 'sniper' ? t < 1.6 : b.style === 'agressif' ? b.next <= 0 : b.next <= 0 && Math.random() < 0.55;
        if (want) { bid(i, nextPrice + (b.style === 'agressif' && Math.random() < 0.3 ? inc() : 0)); b.next = U.rfloat(0.8, 2.6); }
      });
      if (t <= 0) end(false);
    });
    paint();
  };

  /* ---------- Gala mondain ---------- */
  const APPROACHES = [['affaires', 'Parler affaires', 'briefcase'], ['humour', 'Faire de l\'humour', 'sparkle'], ['flatterie', 'Flatter', 'star'], ['culture', 'Parler art et culture', 'feather']];
  const HINTS = { affaires: 'consulte nerveusement ses cours de bourse', humour: 'rit fort au bar, entouré d\'une petite cour', flatterie: 'ajuste sa cravate en guettant les regards', culture: 'commente à voix basse les tableaux exposés' };
  O.gala = function (stage, ctx, cb) {
    const s = ctx.s;
    const roles = ['politicien', 'banquier', 'avocat', 'politicien', 'gerant', 'informateur'];
    const guests = U.shuffle(roles).slice(0, 6).map((role) => {
      const pref = U.pick(Object.keys(HINTS));
      return { role, pref, name: `${U.pick(D.FIRST)} ${U.pick(D.LAST)}`, title: { politicien: 'Adjoint au maire', banquier: 'Directeur de banque', avocat: 'Avocat d\'affaires', gerant: 'Restaurateur étoilé', informateur: 'Chroniqueur mondain' }[role], talked: false };
    });
    const rival = U.pick(s.rivals.filter((r) => r.alive));
    if (rival) guests.push({ role: 'rival', pref: U.pick(Object.keys(HINTS)), name: rival.boss, title: `Patron de ${rival.name}`, rivalId: rival.id, talked: false });
    let moments = 4;
    const out = [];
    const render = () => {
      stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Choisissez avec qui parler et comment. Observez-les avant d'aborder.</span><span class="chip" style="--c:#D6A84F">${ico('clock')}${moments} conversation(s) restante(s)</span></div>
        <div class="guests">${guests.map((g, i) => `<button class="guest ${g.talked ? 'off' : ''}" data-g="${i}"><b>${U.esc(g.name)}</b><small>${g.title}</small><small class="muted">Il/elle ${HINTS[g.pref]}.</small></button>`).join('')}</div>
        <div class="nego-log">${out.map((o) => `<div class="nl ${o.ok ? 'me' : 'them'}"><small>${o.name}</small><b>${o.txt}</b></div>`).join('')}</div></div>`;
      stage.querySelectorAll('.guest').forEach((b) => ctx.on(b, 'click', () => { const g = guests[+b.dataset.g]; if (!g.talked) pick(g); }));
    };
    const pick = (g) => {
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#D6A84F">${ico('chat')}</span><div><span class="eyebrow">${g.title}</span><h3>${U.esc(g.name)}</h3><p class="quote">Il/elle ${HINTS[g.pref]}.</p></div></div>
        <div class="mg-opts four">${APPROACHES.map(([k, t, ic]) => `<button class="mg-opt" data-a="${k}">${ico(ic)}<b>${t}</b></button>`).join('')}</div></div>`;
      stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => talk(g, b.dataset.a)));
    };
    const talk = (g, a) => {
      g.talked = true; moments--;
      const ok = a === g.pref || Math.random() < 0.12 + s.player.skills.charisme * 0.03;
      if (g.role === 'rival') {
        const r = UW.Rivals.get(s, g.rivalId);
        r.relation = U.clamp(r.relation + (ok ? 20 : -8), -100, 100);
        out.push({ name: g.name, ok, txt: ok ? `Relation avec ${r.name} +20` : 'Échange glacial' });
      } else if (ok) {
        const n = UW.Npc.generateOne(s, { role: g.role, met: true });
        n.name = g.name; n.relation = U.rint(25, 40); n.skill = Math.max(n.skill, U.rint(5, 8)); n.wanted = Math.round(n.wanted * 1.3);
        if (g.role === 'politicien') UW.Prog.addInf(s, 2);
        if (g.role === 'informateur') UW.Prog.addRep(s, 3);
        out.push({ name: g.name, ok, txt: `Nouveau contact (${D.ROLES[g.role].name.toLowerCase()}, relation ${n.relation})${g.role === 'politicien' ? ' · +2 influence' : g.role === 'informateur' ? ' · +3 réputation' : ''}` });
      } else out.push({ name: g.name, ok, txt: 'Conversation polie, sans lendemain' });
      if (moments <= 0 || guests.every((x) => x.talked)) return ctx.after(() => cb(out), 400);
      render();
    };
    render();
  };

  /* ---------- Appel d'offres sous pli ---------- */
  O.tender = function (stage, ctx, o, cb) {
    const s = ctx.s;
    const cost = o.cost;
    const rivals = o.rivals;
    let bid = Math.round(cost * 1.25), premium = false, intel = null;
    const render = () => {
      const margin = bid - cost * (premium ? 1.15 : 1);
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#36C98F">${ico('influence')}</span><div><span class="eyebrow">${o.months} mois · ${rivals.length} concurrents</span><h3>${o.name}</h3>
          <p class="sm muted" style="margin:0">Coût d'exécution estimé : <b class="num">${U.money(cost)}</b> par mois${o.synergy ? ' (réduit grâce à vos entreprises du secteur)' : ''}. Le moins-disant l'emporte ; l'option qualité compte comme 10 % de rabais.</p></div></div>
        <div class="nego"><div class="nego-l">
          <div class="row-sb"><span class="eyebrow">Votre offre mensuelle</span><b class="num gold">${U.money(bid)}</b></div>
          <input type="range" id="td-r" min="${Math.round(cost * 0.8)}" max="${Math.round(cost * 1.9)}" step="${Math.max(10, Math.round(cost / 100))}" value="${bid}">
          <label class="check"><input type="checkbox" id="td-p" ${premium ? 'checked' : ''}> Engagement qualité (+15 % de coût, offre jugée 10 % moins chère)</label>
          <div class="dl"><span>Marge mensuelle</span><span class="${margin >= 0 ? 'pos' : 'neg'}">${U.signed(margin)}</span><span>Sur la durée</span><span class="${margin >= 0 ? 'pos' : 'neg'}">${U.signed(margin * o.months)}</span></div>
        </div><div class="nego-r"><span class="eyebrow">Renseignements</span>${intel ? `<p class="sm">Un concurrent devrait proposer environ <b class="num">${U.money(intel)}</b>.</p>` : `<p class="sm muted">Un fonctionnaire bavard peut vous souffler une offre concurrente.</p><button class="btn sm blue td-i">${ico('eye')}Se renseigner (${U.money(o.intelCost)})</button>`}
          <button class="btn primary td-go" style="margin-top:12px">${ico('mail')}Déposer le pli</button></div></div></div>`;
      const r = stage.querySelector('#td-r');
      ctx.on(r, 'input', () => { bid = +r.value; stage.querySelector('.nego-l b.gold').textContent = U.money(bid); const m = bid - cost * (premium ? 1.15 : 1); const dl = stage.querySelectorAll('.dl span'); dl[1].textContent = U.signed(m); dl[1].className = m >= 0 ? 'pos' : 'neg'; dl[3].textContent = U.signed(m * o.months); dl[3].className = m >= 0 ? 'pos' : 'neg'; });
      ctx.on(stage.querySelector('#td-p'), 'change', (e) => { premium = e.target.checked; render(); });
      const ib = stage.querySelector('.td-i');
      if (ib) ctx.on(ib, 'click', () => { if (s.player.cash < o.intelCost) return; UW.Eco.pay(s, o.intelCost, 'fines'); const x = U.pick(rivals); intel = Math.round(x.bid * U.rfloat(0.95, 1.05)); render(); });
      ctx.on(stage.querySelector('.td-go'), 'click', reveal);
    };
    const reveal = () => {
      const mine = bid * (premium ? 0.9 : 1);
      const all = [...rivals.map((r) => ({ name: r.name, v: r.bid * (r.premium ? 0.9 : 1), raw: r.bid })), { name: 'Vous', v: mine, raw: bid, me: true }].sort((a, b) => a.v - b.v);
      const won = all[0].me;
      stage.innerHTML = `<div class="mg-step"><span class="eyebrow">Ouverture des plis</span><div class="tbl-wrap"><table class="tbl">${all.map((x, i) => `<tr class="${x.me ? 'me' : ''}"><td>${i === 0 ? ico('crown') : ''} ${U.esc(x.name)}</td><td class="r">${U.money(x.raw)}</td></tr>`).join('')}</table></div>
        <h3 class="${won ? 'pos' : 'neg'}" style="margin-top:12px">${won ? 'Marché remporté !' : 'Marché perdu'}</h3></div>`;
      ctx.after(() => cb({ won, bid, premium }), 1600);
    };
    render();
  };

  /* ---------- Investissement en start-up ---------- */
  const STARTUPS = [['Qbit Health', 'Diagnostic médical par IA'], ['Dockchain', 'Traçabilité des conteneurs'], ['Néon Pay', 'Paiement sans contact pour les clubs'], ['Graines Urbaines', 'Fermes verticales sur les toits'], ['Rive Mobilité', 'Trottinettes partagées'], ['Atelier 3D', 'Impression 3D pour le bâtiment'], ['Murmure', 'Réseau social de quartier'], ['Batterie Sombre', 'Stockage d\'énergie domestique']];
  O.venture = function (stage, ctx, o, cb) {
    const s = ctx.s;
    let amount = Math.round(Math.min(s.player.cash * 0.15, o.cap) / 100) * 100;
    let sel = null;
    const render = () => {
      stage.innerHTML = `<div class="mg-step"><span class="eyebrow">Trois dossiers sur la table. Les signaux sont trompeurs : l'audit coûte cher mais dit la vérité.</span>
        <div class="mg-opts">${o.list.map((x, i) => `<button class="mg-opt ${sel === i ? 'on' : ''}" data-i="${i}">${ico('cpu')}<b>${x.name}</b><small>${x.pitch}</small>
          <small>Équipe ${'★'.repeat(x.sTeam)}${'☆'.repeat(5 - x.sTeam)} · Marché ${'★'.repeat(x.sMarket)}${'☆'.repeat(5 - x.sMarket)}</small>${x.audit !== undefined ? `<small class="${x.audit >= 0.6 ? 'pos' : x.audit >= 0.35 ? 'gold' : 'neg'}">Audit : solidité ${Math.round(x.audit * 100)} %</small>` : ''}</button>`).join('')}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap">${o.list.map((x, i) => (x.audit === undefined ? `<button class="btn sm blue vt-a" data-i="${i}">${ico('eye')}Auditer ${x.name} (${U.money(o.audit)})</button>` : '')).join('')}</div>
        <div class="row-sb"><span class="eyebrow">Montant investi</span><b class="num gold">${U.money(amount)}</b></div>
        <input type="range" id="vt-r" min="${Math.round(o.cap * 0.1)}" max="${Math.round(Math.min(s.player.cash, o.cap))}" step="100" value="${amount}">
        <div class="row" style="justify-content:flex-end"><button class="btn primary vt-go" ${sel === null ? 'disabled' : ''}>${ico('coins')}Investir</button></div></div>`;
      stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => { sel = +b.dataset.i; render(); }));
      stage.querySelectorAll('.vt-a').forEach((b) => ctx.on(b, 'click', () => { if (s.player.cash < o.audit) return; UW.Eco.pay(s, o.audit, 'other'); const x = o.list[+b.dataset.i]; x.audit = U.clamp(x.q + U.rfloat(-0.08, 0.08), 0, 1); render(); }));
      const r = stage.querySelector('#vt-r'); ctx.on(r, 'input', () => { amount = +r.value; stage.querySelector('.row-sb b.gold').textContent = U.money(amount); });
      ctx.on(stage.querySelector('.vt-go'), 'click', () => { if (sel === null || amount > s.player.cash) return; cb({ pick: o.list[sel], amount }); });
    };
    render();
  };

  /* ---------- Catalogue d'opportunités rares ---------- */
  const art = (key, c) => UW.Art.cls('opp-' + key, { w: 1000, h: 300, accent: c, warm: 0.6, density: 0.75 });
  const bizTypes = (s) => Object.keys(D.BTYPES).filter((t) => D.BTYPES[t].lvl <= s.player.level + 2 && !D.BTYPES[t].inf && D.BTYPES[t].cost * s.eco.pi <= Math.max(20000, nw(s)) * 1.5);
  O.DEFS = [
    { id: 'faillite', name: 'Entreprise en liquidation', icon: 'gavel', color: '#E8792F', weight: (s) => (s.player.level >= 3 && nw(s) > 8000 ? 1.2 : 0),
      make: (s) => { const t = U.pick(bizTypes(s)); const d = U.pick(UW.Rivals.unlockedDistricts(s)); const lvl = U.rint(2, 4); const value = D.BTYPES[t].cost * s.eco.pi * (1 + 0.6 * (lvl - 1)); return { type: t, district: d.id, level: lvl, value, list: Math.round(value * 0.72), floor: value * U.rfloat(0.42, 0.56) }; },
      summary: (s, o) => `${D.BTYPES[o.type].name} niveau ${o.level} à ${dname(o.district)}, équipé et rodé. Valeur estimée ${U.money(o.value)} ; le liquidateur en demande ${U.money(o.list)}.`,
      action: 'Négocier le rachat' },
    { id: 'monument', name: 'Bâtiment historique aux enchères', icon: 'influence', color: '#D6A84F', weight: (s) => (nw(s) > 250000 ? 0.7 : 0),
      make: (s) => { const d = U.pick(UW.Rivals.unlockedDistricts(s).filter((x) => x.land >= 0.8).concat(UW.Rivals.unlockedDistricts(s))); const value = D.PTYPES.monument.value * d.land * s.eco.pi; return { district: d.id, value, name: U.pick(['L\'ancienne Bourse', 'Le Théâtre Impérial', 'L\'Hôtel des Douanes', 'La Gare Belle Époque']) }; },
      summary: (s, o) => `${o.name}, joyau de ${dname(o.district)}. Unique : loyers élevés, prestige quotidien, et il ne sera plus jamais à vendre. Estimation ${U.money(o.value * 0.85)} – ${U.money(o.value * 1.15)}.`,
      action: 'Participer à l\'enchère' },
    { id: 'investisseur', name: 'Un investisseur cherche un partenaire', icon: 'briefcase', color: '#389BFF', weight: (s) => (s.businesses.length >= 3 && nw(s) > 60000 ? 0.9 : 0),
      make: (s) => { const cap = Math.round(UW.Eco.bizValue(s) * U.rfloat(0.12, 0.2) / 100) * 100; return { cap, reserve: cap * U.rfloat(0.95, 1.3), who: `${U.pick(D.FIRST)} ${U.pick(D.LAST)}`, persona: U.pick(['dur', 'joueur', 'prudent']) }; },
      summary: (s, o) => `${o.who} veut 20 % des bénéfices de vos entreprises pendant 12 mois. En échange : un apport en capital — à vous d'en fixer le montant (base ${U.money(o.cap)}).`,
      action: 'Négocier l\'apport' },
    { id: 'fusion', name: 'Proposition de fusion', icon: 'handshake', color: '#8154D8', weight: (s) => (s.rivals.some((r) => r.alive && UW.Rivals.count(r) <= 6 && UW.Rivals.netWorth(s, r) < nw(s) * 0.8) ? 0.8 : 0),
      make: (s) => { const r = U.pick(s.rivals.filter((r) => r.alive && UW.Rivals.count(r) <= 6 && UW.Rivals.netWorth(s, r) < nw(s) * 0.8)); if (!r) return null; const v = UW.Rivals.netWorth(s, r); return { rival: r.id, list: Math.round(v * 1.15), floor: v * U.rfloat(0.6, 0.85), persona: U.pick(['dur', 'presse', 'joueur']) }; },
      summary: (s, o) => { const r = UW.Rivals.get(s, o.rival); return `${r.boss} est prêt(e) à céder ${r.name} : ${UW.Rivals.count(r)} affaires, dont la moitié passeraient sous votre bannière. Prix demandé : ${U.money(o.list)}.`; },
      action: 'Négocier la fusion' },
    { id: 'celebrite', name: 'Une star cherche un lieu', icon: 'star', color: '#D6A84F', weight: (s) => (s.player.rep >= 15 && s.businesses.some((b) => ['food', 'nightlife', 'tourism', 'services'].includes(D.BTYPES[b.type].cat)) ? 0.9 : 0),
      make: () => ({ star: U.pick(['Léna Corsi', 'DJ Vortex', 'Marco Valli', 'Inès Arad']) }),
      summary: (s, o) => `${o.star} veut tourner son prochain clip dans l'un de vos établissements. Coup de projecteur garanti… si l'endroit est à la hauteur (qualité 60+ conseillée).`,
      action: 'Choisir un établissement' },
    { id: 'crise_immo', name: 'Krach immobilier local', icon: 'trendDown', color: '#F05D68', weight: (s) => (nw(s) > 30000 ? 0.8 : 0),
      make: (s) => ({ district: U.pick(UW.Rivals.unlockedDistricts(s)).id }),
      summary: (s, o) => `Panique à ${dname(o.district)} : des propriétaires bradent leurs biens jusqu'à −40 %. Fenêtre de quelques jours seulement.`,
      action: 'Voir les biens bradés' },
    { id: 'gala', name: 'Gala de la Fondation Aurore', icon: 'music', color: '#c77dff', weight: (s) => (s.player.rep >= 18 ? 1 : 0), make: () => ({}),
      summary: () => 'Le Tout-Port-Sombre sera là : élus, banquiers, patrons rivaux. Quatre conversations pour se faire des alliés.',
      action: 'Se rendre au gala' },
    { id: 'appel', name: 'Appel d\'offres municipal', icon: 'mail', color: '#36C98F', weight: (s) => (s.player.level >= 6 && s.businesses.length >= 3 ? 0.9 : 0),
      make: (s) => {
        const [name, cat] = U.pick([['Entretien des espaces verts', 'services'], ['Cantines scolaires', 'food'], ['Transport des seniors', 'logistics'], ['Informatique de la mairie', 'tech'], ['Sécurité des événements', 'services']]);
        const synergy = s.businesses.some((b) => D.BTYPES[b.type].cat === cat);
        const base = Math.round((6000 + s.player.level * 900) * s.eco.pi * U.rfloat(0.8, 1.3) / 10) * 10;
        const cost = Math.round(base * (synergy ? 0.8 : 1));
        const rivals = U.shuffle(s.rivals.filter((r) => r.alive)).slice(0, U.rint(2, 3)).map((r) => ({ name: r.name, bid: Math.round(base * U.rfloat(1.02, 1.45)), premium: Math.random() < 0.4 }));
        return { name, cat, cost, synergy, rivals, months: U.rint(5, 8), intelCost: Math.round(1500 * s.eco.pi) };
      },
      summary: (s, o) => `${o.name} : ${o.months} mois de contrat. Offres sous pli, le moins-disant l'emporte.${o.synergy ? ' Vos entreprises du secteur réduisent vos coûts.' : ''}`,
      action: 'Préparer le dossier' },
    { id: 'startup', name: 'Levée de fonds de start-ups', icon: 'cpu', color: '#4cc9f0', weight: (s) => (nw(s) > 40000 ? 0.8 : 0),
      make: (s) => ({ cap: Math.round(nw(s) * 0.2 / 100) * 100, audit: Math.round(2500 * s.eco.pi), list: U.shuffle(STARTUPS).slice(0, 3).map(([name, pitch]) => { const q = Math.random(); return { name, pitch, q, sTeam: U.clamp(Math.round(q * 5 + U.rint(-2, 2)), 1, 5), sMarket: U.clamp(Math.round(q * 5 + U.rint(-2, 2)), 1, 5) }; }) }),
      summary: () => 'Trois jeunes pousses cherchent des fonds. Une seule peut vous rapporter gros ; les autres peuvent tout perdre.',
      action: 'Étudier les dossiers' },
  ];
  O.def = (id) => O.DEFS.find((d) => d.id === id);

  /* ---------- État & rythme ---------- */
  O.ensure = function (s) {
    if (!s.opps) s.opps = { active: [], last: 0, partners: [], contracts: [], ventures: [], lots: [], lotsWeek: -1 };
    const wk = Math.floor((s.day - 1) / 7);
    if (s.opps.lotsWeek !== wk && s.player.level >= 3) O.makeLots(s);
    s.opps.active = s.opps.active.filter((o) => o.until >= s.day);
    s.opps.lots = s.opps.lots.filter((l) => l.until >= s.day);
    return s.opps;
  };
  O.spawn = function (s, forceId) {
    const ok = O.DEFS.filter((d) => !s.opps.active.some((a) => a.id === d.id) && (forceId ? d.id === forceId : d.weight(s) > 0));
    const d = forceId ? ok[0] : U.weighted(ok, (x) => x.weight(s));
    if (!d) return null;
    const data = d.make(s);
    if (!data) return null;
    const o = Object.assign({ id: d.id, uid: U.uid('opp'), day: s.day, until: s.day + U.rint(7, 14) }, data);
    s.opps.active.push(o);
    s.opps.last = s.day;
    UW.State.news(s, `Opportunité : ${d.name}.`);
    UW.State.log(s, `Opportunité rare : ${d.name} (jusqu'au jour ${o.until}).`, 'story');
    UW.UI && UW.UI.toast(`Opportunité rare : ${d.name}`, 'achievement');
    return o;
  };
  O.makeLots = function (s) {
    s.opps.lotsWeek = Math.floor((s.day - 1) / 7);
    const types = Object.keys(D.PTYPES).filter((t) => D.PTYPES[t].lvl <= s.player.level + 1);
    s.opps.lots = Array.from({ length: U.rint(1, 2) }, () => {
      const d = U.pick(UW.Rivals.unlockedDistricts(s));
      const l = { id: U.uid('lot'), type: U.pick(types), district: d.id, condition: U.rint(30, 85), upg: 0, priceF: 1, until: s.day + 6 };
      l.value = UW.Estate.value(s, l);
      return l;
    });
  };
  O.weekly = function (s) {
    O.ensure(s);
    if (s.opps.active.length < 2 && s.day - s.opps.last >= 12 && Math.random() < 0.32) O.spawn(s);
  };
  O.monthly = function (s) {
    O.ensure(s);
    const m = s.ledger.month;
    const profit = Math.max(0, (m.inc.biz || 0) - (m.exp.bizcost || 0) - (m.exp.staff || 0));
    for (const p of s.opps.partners.slice()) {
      if (p.until < s.day) { s.opps.partners = s.opps.partners.filter((x) => x !== p); UW.State.log(s, `Fin du partenariat avec ${p.name}.`, 'info'); continue; }
      const due = profit * p.share;
      if (due > 0) { UW.Eco.pay(s, due, 'other'); UW.State.log(s, `Part des bénéfices versée à ${p.name} : ${U.money(due)}.`, 'info'); }
    }
    for (const c of s.opps.contracts.slice()) {
      UW.Eco.earn(s, c.bid, 'other'); UW.Eco.pay(s, c.cost, 'bizcost');
      c.left--;
      UW.State.log(s, `Contrat « ${c.name} » : ${U.signed(c.bid - c.cost)} ce mois-ci.`, c.bid >= c.cost ? 'good' : 'bad');
      if (c.left <= 0) { s.opps.contracts = s.opps.contracts.filter((x) => x !== c); UW.Prog.addRep(s, c.premium ? 3 : 1); UW.State.log(s, `Contrat « ${c.name} » achevé.`, 'good'); }
    }
    for (const v of s.opps.ventures.slice()) {
      v.left--;
      if (v.left > 0) continue;
      const q = v.q;
      const mult = q > 0.8 ? U.rfloat(2.5, 5) : q > 0.55 ? U.rfloat(1.1, 2.2) : q > 0.3 ? U.rfloat(0.3, 0.9) : 0;
      const back = v.amount * mult;
      if (back > 0) UW.Eco.capitalIn(s, back);
      s.opps.ventures = s.opps.ventures.filter((x) => x !== v);
      UW.State.log(s, `Start-up ${v.name} : ${mult === 0 ? 'faillite, mise perdue' : `sortie à ×${U.num1(mult)} → ${U.money(back)}`}.`, mult >= 1 ? 'good' : 'bad');
      UW.UI && UW.UI.toast(`${v.name} : ${mult === 0 ? 'faillite' : '×' + U.num1(mult)}`, mult >= 1 ? 'good' : 'bad');
    }
  };
  /** Engagements en cours, pris en compte dans le patrimoine affiché des opportunités. */
  O.venturesValue = (s) => (s.opps ? U.sum(s.opps.ventures, (v) => v.amount) : 0);

  /* ---------- Lancement des opportunités ---------- */
  const done = (s, o) => { s.opps.active = s.opps.active.filter((x) => x !== o); s.stats.oppsDone = (s.stats.oppsDone || 0) + 1; };
  O.start = function (uid) {
    const s = UW.G; O.ensure(s);
    const o = s.opps.active.find((x) => x.uid === uid);
    if (!o) return 'Cette opportunité a expiré.';
    const d = O.def(o.id);
    const opts = { title: d.name, eyebrow: 'Opportunité rare', icon: d.icon, art: art(d.id, d.color) };
    if (o.id === 'faillite') return O.run(opts, (stage, ctx, fin) => UW.MG.negotiate(stage, ctx, { role: 'buy', item: `${D.BTYPES[o.type].name} niv. ${o.level}`, list: o.list, reserve: o.floor, patience: 5, persona: 'presse', interests: ['delais', 'volume'], who: { name: 'Le liquidateur judiciaire', color: '#E8792F' }, charisma: s.player.skills.charisme }, (r) => {
      s.stats.negotiations = (s.stats.negotiations || 0) + (r.deal ? 1 : 0);
      if (!r.deal) { done(s, o); return fin({ title: 'Rachat manqué', text: 'Le liquidateur cède l\'affaire à un autre repreneur.', icon: 'x' }); }
      if (s.player.cash < r.price) return fin({ title: 'Fonds insuffisants', text: 'Vous n\'avez pas les liquidités pour signer.', icon: 'alert' });
      UW.Eco.invest(s, r.price);
      const T = D.BTYPES[o.type];
      s.businesses.push({ id: U.uid('biz'), type: o.type, district: o.district, name: `${T.name} (repris)`, level: o.level, staff: Math.ceil(T.staff * (1 + 0.15 * (o.level - 1))), price: 'normal', marketing: 0, quality: 55, managerId: null, hostId: null, invested: r.price, openedDay: s.day, totalProfit: 0, hist: [], lastRev: 0, lastCost: 0, closed: 0, mods: [] });
      s.stats.bizOpened++; done(s, o);
      fin({ good: true, title: 'Affaire reprise', text: `Vous reprenez : ${T.name}, niveau ${o.level}, à ${dname(o.district)}.`, icon: 'business', lines: [['Prix payé', U.money(r.price)], ['Valeur estimée', U.money(o.value)], ['Économie', U.money(o.value - r.price)]] });
    }));
    if (o.id === 'monument') return O.run(opts, (stage, ctx, fin) => {
      const bidders = [U.pick(s.rivals.filter((r) => r.alive)) || { name: 'Collectionneur' }, { name: 'Fondation Aurore' }, { name: 'Un collectionneur étranger' }].map((b, i) => ({ name: b.name, max: o.value * U.rfloat(0.82, 1.22), style: ['agressif', 'prudent', 'sniper'][i] }));
      O.auction(stage, ctx, { item: o.name, estimate: [o.value * 0.85, o.value * 1.15], start: Math.round(o.value * 0.55 / 1000) * 1000, inc: Math.round(o.value * 0.02 / 1000) * 1000, bidders, desc: `${dname(o.district)} · bien unique` }, (r) => {
        done(s, o);
        if (!r.won) return fin({ title: 'Enchère perdue', text: 'Le bâtiment change de mains sans vous.', icon: 'x' });
        UW.Eco.invest(s, r.price);
        s.properties.push({ id: U.uid('prop'), type: 'monument', district: o.district, condition: 80, upg: 0, purchase: r.price, day: s.day, rented: false, tenant: false, rentPct: 1, hostBiz: null, income: 0, name: o.name });
        s.stats.auctionsWon = (s.stats.auctionsWon || 0) + 1; s.stats.propsBought++;
        UW.Prog.addRep(s, 5);
        fin({ good: true, title: 'Adjugé !', text: `${o.name} vous appartient. Votre prestige rayonne sur toute la ville.`, icon: 'influence', lines: [['Prix', U.money(r.price)], ['Réputation', '+5 et +0,06 par jour']] });
      });
    });
    if (o.id === 'investisseur') return O.run(opts, (stage, ctx, fin) => UW.MG.negotiate(stage, ctx, { role: 'sell', item: '20 % des bénéfices pendant 12 mois', list: o.cap, reserve: o.reserve, patience: 5, persona: o.persona, interests: ['image', 'qualite'], who: { name: o.who, color: '#389BFF' }, charisma: s.player.skills.charisme }, (r) => {
      s.stats.negotiations = (s.stats.negotiations || 0) + (r.deal ? 1 : 0); done(s, o);
      if (!r.deal) return fin({ title: 'Pas d\'accord', text: `${o.who} investira ailleurs.`, icon: 'x' });
      UW.Eco.capitalIn(s, r.price);
      s.opps.partners.push({ name: o.who, share: 0.2, until: s.day + 336, capital: r.price });
      fin({ good: true, title: 'Partenariat signé', text: `${o.who} apporte ${U.money(r.price)}. Chaque mois, 20 % des bénéfices de vos entreprises lui reviendront pendant un an.`, icon: 'handshake', lines: [['Apport', U.money(r.price)], ['Engagement', '20 % des bénéfices · 12 mois']] });
    }));
    if (o.id === 'fusion') return O.run(opts, (stage, ctx, fin) => {
      const r0 = UW.Rivals.get(s, o.rival);
      UW.MG.negotiate(stage, ctx, { role: 'buy', item: r0.name, list: o.list, reserve: o.floor, patience: 5, persona: o.persona, interests: ['image', 'service'], who: { name: r0.boss, color: r0.color }, charisma: s.player.skills.charisme }, (r) => {
        s.stats.negotiations = (s.stats.negotiations || 0) + (r.deal ? 1 : 0); done(s, o);
        if (!r.deal) { r0.relation = U.clamp(r0.relation - 10, -100, 100); return fin({ title: 'Fusion avortée', text: `${r0.boss} claque la porte. Votre relation se tend.`, icon: 'x' }); }
        if (s.player.cash < r.price) return fin({ title: 'Fonds insuffisants', text: 'Il vous manque des liquidités pour finaliser.', icon: 'alert' });
        UW.Eco.invest(s, r.price);
        let gained = 0;
        const types = Object.keys(D.BTYPES).filter((t) => D.BTYPES[t].lvl <= s.player.level && !D.BTYPES[t].inf);
        for (const did of Object.keys(r0.presence)) for (let k = 0; k < r0.presence[did]; k++) if (Math.random() < 0.5) {
          const target = UW.Rivals.bizValue(s, r0) / s.eco.pi;
          const type = types.reduce((best, t) => (Math.abs(Math.log(D.BTYPES[t].cost / target)) < Math.abs(Math.log(D.BTYPES[best].cost / target)) ? t : best), types[0]);
          const T = D.BTYPES[type];
          s.businesses.push({ id: U.uid('biz'), type, district: did, name: `${T.name} (ex-${r0.name})`, level: 1, staff: T.staff, price: 'normal', marketing: 0, quality: 55, managerId: null, hostId: null, invested: UW.Rivals.bizValue(s, r0) * 0.5, openedDay: s.day, totalProfit: 0, hist: [], lastRev: 0, lastCost: 0, closed: 0, mods: [] });
          gained++;
        }
        UW.Eco.capitalIn(s, Math.max(0, r0.cash) * 0.5);
        UW.Rivals.eliminate(s, r0, 'fusion avec votre empire');
        const n = UW.Npc.generateOne(s, { role: 'gerant', met: true }); n.name = r0.boss; n.skill = 8; n.relation = 45; n.ambition = 'pouvoir';
        s.stats.mergers = (s.stats.mergers || 0) + 1;
        fin({ good: true, title: 'Fusion réalisée', text: `${r0.name} rejoint votre empire. ${r0.boss} devient un contact de poids, prêt à diriger une de vos affaires.`, icon: 'crown', lines: [['Prix', U.money(r.price)], ['Entreprises intégrées', gained], ['Trésorerie récupérée', U.money(Math.max(0, r0.cash) * 0.5)]] });
      });
    });
    if (o.id === 'celebrite') return O.run(opts, (stage, ctx, fin) => {
      const list = s.businesses.filter((b) => ['food', 'nightlife', 'tourism', 'services'].includes(D.BTYPES[b.type].cat));
      stage.innerHTML = `<div class="mg-step"><span class="eyebrow">Quel établissement proposer à ${o.star} ?</span><div class="acts">${list.map((b) => `<button class="act op-b" data-b="${b.id}" style="text-align:left;cursor:pointer"><span class="act-ico">${ico(UW.Icons.BIZ[b.type])}</span><div><b>${U.esc(b.name)}</b><small>Qualité ${Math.round(b.quality)} · ${dname(b.district)}</small></div>${pill(b.quality >= 60 ? 'Sûr' : 'Risqué', b.quality >= 60 ? '#36C98F' : '#E8792F')}</button>`).join('')}</div></div>`;
      stage.querySelectorAll('.op-b').forEach((el) => ctx.on(el, 'click', () => {
        const b = s.businesses.find((x) => x.id === el.dataset.b); done(s, o);
        const ok = b.quality >= 60 || Math.random() < 0.45;
        if (ok) { b.mods.push({ mult: 1.45, days: 21, label: `Clip de ${o.star}` }); UW.Prog.addRep(s, 5); fin({ good: true, title: 'Le clip cartonne', text: `${b.name} devient l'adresse à la mode : +45 % de revenus pendant 3 semaines, réputation +5.`, icon: 'star' }); }
        else { b.mods.push({ mult: 0.85, days: 14, label: 'Bad buzz' }); UW.Prog.addRep(s, -5); fin({ title: 'Bad buzz', text: `${o.star} se moque du décor sur les réseaux. ${b.name} perd des clients (−15 % pendant 2 semaines), réputation −5.`, icon: 'alert' }); }
      }));
    });
    if (o.id === 'crise_immo') {
      const types = Object.keys(D.PTYPES).filter((t) => D.PTYPES[t].lvl <= s.player.level + 2);
      for (let k = 0; k < 3; k++) s.listings.push({ id: U.uid('lst'), type: U.pick(types), district: o.district, condition: U.rint(40, 85), upg: 0, priceF: U.rfloat(0.58, 0.7), day: s.day, bargain: true });
      done(s, o);
      UW.UI.st.view = 'estate'; UW.UI.st.tab.estate = 'market';
      UW.UI.toast(`3 biens bradés à ${dname(o.district)} dans les annonces.`, 'good');
      return null;
    }
    if (o.id === 'gala') return O.run(Object.assign(opts, { noQuit: true }), (stage, ctx, fin) => O.gala(stage, ctx, (out) => {
      done(s, o); s.stats.galas = (s.stats.galas || 0) + 1;
      fin({ good: out.some((x) => x.ok), title: 'Fin de soirée', text: `Vous rentrez avec ${out.filter((x) => x.ok).length} nouvelle(s) relation(s) précieuse(s).`, icon: 'music', lines: out.map((x) => [x.name, x.txt]) });
    }));
    if (o.id === 'appel') return O.run(opts, (stage, ctx, fin) => O.tender(stage, ctx, o, (r) => {
      done(s, o);
      if (!r.won) return fin({ title: 'Marché perdu', text: 'Un concurrent a été moins cher. La prochaine fois, peut-être.', icon: 'x' });
      s.opps.contracts.push({ name: o.name, bid: r.bid, cost: Math.round(o.cost * (r.premium ? 1.15 : 1)), left: o.months, premium: r.premium });
      s.stats.tendersWon = (s.stats.tendersWon || 0) + 1;
      fin({ good: true, title: 'Marché remporté', text: `${o.name} : ${o.months} mois de revenus garantis.`, icon: 'influence', lines: [['Facturé / mois', U.money(r.bid)], ['Coût / mois', U.money(o.cost * (r.premium ? 1.15 : 1))], ['Marge totale', U.signed((r.bid - o.cost * (r.premium ? 1.15 : 1)) * o.months)]] });
    }));
    if (o.id === 'startup') return O.run(opts, (stage, ctx, fin) => O.venture(stage, ctx, o, (r) => {
      done(s, o);
      UW.Eco.invest(s, r.amount);
      s.opps.ventures.push({ name: r.pick.name, amount: r.amount, q: r.pick.q, left: U.rint(2, 5) });
      fin({ good: true, title: 'Investissement réalisé', text: `Vous misez ${U.money(r.amount)} sur ${r.pick.name}. Verdict dans quelques mois.`, icon: 'cpu' });
    }));
    return null;
  };

  /** Enchère hebdomadaire d'un bien immobilier (activité régulière). */
  O.bidLot = function (id) {
    const s = UW.G; O.ensure(s);
    const l = s.opps.lots.find((x) => x.id === id);
    if (!l) return 'Lot expiré.';
    const T = D.PTYPES[l.type];
    return O.run({ title: `Enchères : ${T.name}`, eyebrow: `Vente du lundi · ${dname(l.district)}`, icon: 'gavel', art: UW.Art.district(D.DISTRICTS.find((d) => d.id === l.district), 'l') }, (stage, ctx, fin) => {
      const names = ['Marchand de biens', 'SCI Delmas', 'Investisseur pressé', 'Couple de retraités'];
      const bidders = U.shuffle(names).slice(0, U.rint(2, 3)).map((name) => ({ name, max: l.value * U.rfloat(0.72, 1.12), style: U.pick(['prudent', 'agressif', 'sniper']) }));
      O.auction(stage, ctx, { item: `${T.name}, état ${l.condition}/100`, estimate: [l.value * 0.8, l.value * 1.05], start: Math.round(l.value * 0.45 / 100) * 100, inc: Math.max(100, Math.round(l.value * 0.02 / 100) * 100), bidders }, (r) => {
        s.opps.lots = s.opps.lots.filter((x) => x !== l);
        if (!r.won) return fin({ title: 'Lot perdu', text: 'Un autre enchérisseur l\'emporte.', icon: 'x' });
        UW.Eco.invest(s, r.price);
        s.properties.push({ id: U.uid('prop'), type: l.type, district: l.district, condition: l.condition, upg: 0, purchase: r.price, day: s.day, rented: false, tenant: false, rentPct: 1, hostBiz: null, income: 0 });
        s.stats.auctionsWon = (s.stats.auctionsWon || 0) + 1; s.stats.propsBought++;
        fin({ good: true, title: 'Adjugé !', text: `${T.name} à ${dname(l.district)} pour ${U.money(r.price)} (valeur ${U.money(l.value)}).`, icon: 'gavel', lines: [['Prix', U.money(r.price)], ['Valeur', U.money(l.value)], ['Plus-value immédiate', U.signed(l.value - r.price)]] });
      });
    });
  };

  /* ---------- Scénarios de départ ---------- */
  UW.Scenarios = {
    LIST: [
      { id: 'classique', name: 'Les poches vides', icon: 'cash', desc: '500 €, un appartement loué, aucun réseau. Le départ de référence.', diff: 'Normal' },
      { id: 'heritier', name: 'L\'héritier endetté', icon: 'receipt', desc: '25 000 € d\'héritage… et 30 000 € de dettes de famille. Le Syndicat du Nord vous en veut.', diff: 'Délicat' },
      { id: 'taulard', name: 'Sorti de prison', icon: 'mask', desc: 'Débrouille 2, d\'anciens contacts dans la pègre, mais la police vous surveille déjà.', diff: 'Risqué' },
      { id: 'diplome', name: 'Le jeune diplômé', icon: 'feather', desc: 'Gestion 2 et Finance 1, un premier métier de vendeur avancé, mais seulement 200 €.', diff: 'Normal' },
      { id: 'chauffeur', name: 'Chauffeur de nuit', icon: 'car', desc: 'Dix ans au volant : chauffeur niveau 4, une clientèle fidèle et 1 500 € d\'économies.', diff: 'Facile' },
      { id: 'ruine', name: 'Tout perdu', icon: 'skull', desc: '0 €, 3 000 € de dettes à 14 %, à peine de quoi tenir debout. Pour ceux qui aiment les remontées impossibles.', diff: 'Extrême' },
    ],
    apply(s, id) {
      s.scenario = id;
      const p = s.player;
      if (id === 'heritier') { p.cash = 25000; s.loans.push({ id: U.uid('loan'), principal: 30000, remaining: 30000, rate: 9, months: 36, monthly: UW.Eco.monthlyPayment(30000, 9, 36), paid: 0, day: 1 }); const r = UW.Rivals.get(s, 'syndicat'); if (r) { r.relation = -60; r.aggression = Math.min(1, r.aggression + 0.3); } }
      if (id === 'taulard') { p.skills.rue = 2; p.heat = 35; s.npcs.filter((n) => ['informateur', 'garde', 'flic'].includes(n.role)).forEach((n) => { n.met = true; n.relation = 25; }); UW.Jobs.ensure(s).stats.coursier.level = 3; }
      if (id === 'diplome') { p.cash = 200; p.skills.gestion = 2; p.skills.finance = 1; p.rep = 5; UW.Jobs.ensure(s).stats.vendeur.level = 3; }
      if (id === 'chauffeur') { p.cash = 1500; const st = UW.Jobs.ensure(s).stats.chauffeur; st.level = 4; st.rep = 55; }
      if (id === 'ruine') { p.cash = 0; p.energy = 70; s.loans.push({ id: U.uid('loan'), principal: 3000, remaining: 3000, rate: 14, months: 12, monthly: UW.Eco.monthlyPayment(3000, 14, 12), paid: 0, day: 1 }); }
      if (UW.Jobs && s.jobs) UW.Jobs.refresh(s);
      UW.State.log(s, `Scénario : ${UW.Scenarios.LIST.find((x) => x.id === id).name}.`, 'story');
    },
  };
})(window.UW);
