/* UNDERWORLD — mini-jeux des petits boulots.
   Chaque jeu reçoit (stage, ctx, done) et appelle done(résultat mesuré). Aucun résultat n'est simulé sans interaction. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const MG = (UW.MG = {});
  const ico = (n, c) => UW.Icons.svg(n, c);
  const G = (MG.games = {});

  /* ---------- Outils communs ---------- */
  function makeCtx(s, o) {
    const st = UW.Jobs.st(s, o.job);
    const ctx = {
      s, o, diff: o.diff, lvl: st.level, rep: st.rep,
      aid: UW.Jobs.aid(st.level) * (1 + s.player.skills.rue * 0.01),
      _t: [], _l: [], _raf: [], alive: true,
    };
    const tw = UW.Jobs.twist(o), v = UW.Jobs.variant(o);
    ctx.variant = v;
    ctx.vol = (tw && tw.vol) || 1;
    ctx.events = (tw && tw.events) || 1;
    ctx.flags = Object.assign({}, v.flags || {}, (tw && tw.flags) || {});
    ctx.aid *= (tw && tw.aid) || 1;
    ctx.n = (x) => Math.max(1, Math.round(x * ctx.vol));
    ctx.after = (fn, ms) => { const id = setTimeout(() => ctx.alive && fn(), ms); ctx._t.push(id); return id; };
    ctx.every = (fn, ms) => { const id = setInterval(() => ctx.alive && fn(), ms); ctx._t.push(id); return id; };
    ctx.loop = (fn) => { let last = performance.now(); const tick = (now) => { if (!ctx.alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (fn(dt) !== false) ctx._raf.push(requestAnimationFrame(tick)); }; ctx._raf.push(requestAnimationFrame(tick)); };
    ctx.on = (el, ev, fn) => { el.addEventListener(ev, fn); ctx._l.push([el, ev, fn]); };
    ctx.cleanup = () => { ctx.alive = false; ctx._t.forEach((i) => { clearTimeout(i); clearInterval(i); }); ctx._raf.forEach(cancelAnimationFrame); ctx._l.forEach(([el, ev, fn]) => el.removeEventListener(ev, fn)); };
    return ctx;
  }
  const bar = (frac, color = '#389BFF') => `<div class="bar lg"><i style="width:${U.clamp(frac * 100, 0, 100)}%;--c:${color}"></i></div>`;
  const pill = (t, c) => `<span class="chip" style="--c:${c || '#8993A5'}">${t}</span>`;
  const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`);
  MG.fmtMin = fmtMin;
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  /** Chronomètre visuel générique. */
  function timer(ctx, el, total, onEnd, color) {
    const t = { left: total, total, stopped: false };
    ctx.loop((dt) => {
      if (t.stopped) return false;
      t.left -= dt;
      const f = Math.max(0, t.left / t.total);
      el.innerHTML = `<div class="mg-clock ${f < 0.25 ? 'warn' : ''}">${ico('clock')}<b class="num">${Math.max(0, t.left).toFixed(1)} s</b></div>${bar(f, f < 0.25 ? '#F05D68' : color || '#389BFF')}`;
      if (t.left <= 0) { t.stopped = true; onEnd(); return false; }
    });
    return t;
  }
  /** Barre de précision : un curseur va et vient, il faut cliquer dans la zone. */
  function precision(ctx, host, opts, cb) {
    const zone = U.clamp(opts.zone, 0.08, 0.5);
    const zStart = U.rfloat(0.1, 0.9 - zone);
    host.innerHTML = `<div class="prec"><div class="prec-track"><div class="prec-zone" style="left:${zStart * 100}%;width:${zone * 100}%"></div><div class="prec-cursor"></div></div>
      <button class="btn primary lg mg-go">${ico(opts.icon || 'check')}${opts.label || 'Valider'} <span class="kbd">Espace</span></button></div>`;
    const cur = host.querySelector('.prec-cursor');
    let x = 0, dir = 1, done = false;
    const speed = opts.speed;
    const fire = () => {
      if (done) return;
      done = true;
      const hit = x >= zStart && x <= zStart + zone;
      const center = 1 - Math.abs(x - (zStart + zone / 2)) / (zone / 2);
      host.querySelector('.prec').classList.add(hit ? 'ok' : 'ko');
      ctx.after(() => cb(hit, U.clamp(center, 0, 1)), 450);
    };
    ctx.on(host.querySelector('.mg-go'), 'click', fire);
    ctx.on(document, 'keydown', (e) => { if (e.code === 'Space' && !done) { e.preventDefault(); fire(); } });
    ctx.loop((dt) => { if (done) return false; x += dir * speed * dt; if (x >= 1) { x = 1; dir = -1; } if (x <= 0) { x = 0; dir = 1; } cur.style.left = x * 100 + '%'; });
  }

  /* =====================================================================
     LIVREUR — itinéraires, imprévus, dépose de précision
     ===================================================================== */
  const DELIVERY_EVENTS = [
    { t: 'Contrôle routier', d: 'Deux agents vous font signe de vous arrêter.', a: [['Présenter vos papiers', { min: 6 }], ['Faire demi-tour discrètement', { min: 10 }]] },
    { t: 'Pneu crevé', d: 'Votre roue arrière vient de rendre l\'âme.', a: [['Réparer sur place', { min: 12 }], ['Finir à pied', { min: 18, fragile: 0.3 }]] },
    { t: 'Rue barrée', d: 'Des travaux bloquent la rue.', a: [['Contourner le pâté de maisons', { min: 8 }], ['Passer quand même', { gamble: [0.5, { min: 0 }, { min: 14, fine: 12 }] }]] },
    { t: 'Chien agressif', d: 'Un molosse garde l\'entrée de l\'immeuble.', a: [['Attendre le propriétaire', { min: 6 }], ['Foncer jusqu\'à la porte', { fragile: 0.45 }]] },
    { t: 'Client absent', d: 'Personne ne répond à l\'interphone.', a: [['Appeler le client', { min: 7 }], ['Laisser au voisin', { sat: -0.35 }]] },
    { t: 'Averse soudaine', d: 'Il pleut des cordes, le carton se ramollit.', a: [['S\'abriter quelques minutes', { min: 8 }], ['Continuer sous la pluie', { fragile: 0.25, sat: -0.15 }]] },
  ];
  G.livreur = function (stage, ctx, done) {
    const n = ctx.n(2 + ctx.diff);
    const results = [];
    let i = 0, totalMin = 0;
    const next = () => {
      if (i >= n) {
        const score = avg(results.map((r) => r.q));
        return done({ score, speed: avg(results.map((r) => r.sp)), tip: score, errors: results.filter((r) => r.broken || r.onTime < 1).length, damage: results.filter((r) => r.broken).length * 14 * ctx.diff + (results.fine || 0), minutes: totalMin + 10,
          metrics: { Ponctualité: avg(results.map((r) => r.onTime)), 'État des colis': 1 - results.filter((r) => r.broken).length / n, Satisfaction: avg(results.map((r) => r.sat)) },
          notes: [`${results.filter((r) => r.onTime >= 1).length}/${n} colis à l'heure`, `${results.filter((r) => r.broken).length} colis abîmé(s)`] });
      }
      const d = U.pick(D.DISTRICTS);
      const dist = U.rint(2, 9);
      const fragile = Math.random() < 0.25 + 0.12 * ctx.diff;
      const deadline = Math.round((dist * 4.1 + 5) * ctx.aid - (ctx.diff - 1) * 2);
      const traffic = U.pick([['fluide', 0.2], ['chargé', 1.4], ['saturé', 2.6]]);
      const hint = Math.random() < 0.75 ? traffic[0] : U.pick(['fluide', 'chargé', 'saturé']);
      const routes = [
        { k: 'Grands axes', icon: 'map', est: dist * 4, v: 2, risk: 0.12, note: 'Équilibré' },
        { k: 'Ruelles', icon: 'shades', est: dist * 3, v: 4, risk: 0.32, note: 'Rapide mais risqué' },
        { k: 'Périphérique', icon: 'car', est: dist * 2.4, v: 1, risk: 0.06, note: `Trafic annoncé : ${hint}`, traffic: traffic[1] * dist },
      ];
      const pkg = { q: 1, sat: 1, broken: false, onTime: 1, sp: 0 };
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#389BFF">${ico('pkg')}</span><div><span class="eyebrow">Colis ${i + 1} / ${n}</span><h3>${d.name} · ${dist} km</h3>
          <div class="chips">${pill(`À livrer en ${deadline} min`, '#389BFF')}${fragile ? pill('Fragile', '#E8792F') : ''}</div></div></div>
        <p class="muted sm">Choisissez votre itinéraire. Les estimations sont indicatives.</p>
        <div class="mg-opts">${routes.map((r, k) => `<button class="mg-opt" data-k="${k}">${ico(r.icon)}<b>${r.k}</b><small>≈ ${Math.round(r.est)} min${r.traffic !== undefined ? ' + trafic' : ` ± ${r.v}`}</small><small>${r.note}</small><span class="risk" style="--r:${r.risk}">Risque ${Math.round(r.risk * 100)} %</span></button>`).join('')}</div></div>`;
      stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => go(routes[+b.dataset.k])));
      const go = (r) => {
        let elapsed = r.est + U.rfloat(-r.v, r.v) + (r.traffic || 0);
        stage.innerHTML = `<div class="mg-step center"><div class="ride"><span class="ride-ico">${ico('bike')}</span></div><p class="muted">En route vers ${d.name} par ${r.k.toLowerCase()}…</p></div>`;
        ctx.after(() => {
          if (Math.random() < r.risk * (1 + 0.25 * (ctx.diff - 1)) * ctx.events) {
            const ev = U.pick(DELIVERY_EVENTS);
            stage.innerHTML = `<div class="mg-step"><div class="mg-alert">${ico('alert')}<div><b>${ev.t}</b><span>${ev.d}</span></div></div>
              <div class="mg-opts two">${ev.a.map(([label], k) => `<button class="mg-opt" data-k="${k}"><b>${label}</b></button>`).join('')}</div></div>`;
            stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => {
              let eff = ev.a[+b.dataset.k][1];
              if (eff.gamble) eff = Math.random() < eff.gamble[0] ? eff.gamble[1] : eff.gamble[2];
              elapsed += eff.min || 0;
              if (eff.sat) pkg.sat = U.clamp(pkg.sat + eff.sat, 0, 1);
              if (eff.fine) results.fine = (results.fine || 0) + eff.fine;
              if (eff.fragile && fragile && Math.random() < eff.fragile) pkg.broken = true;
              arrive(elapsed);
            }));
          } else arrive(elapsed);
        }, 900);
      };
      const arrive = (elapsed) => {
        const finish = () => {
          pkg.onTime = elapsed <= deadline ? 1 : U.clamp(1 - ((elapsed - deadline) / deadline) * 1.6, 0, 1);
          pkg.sp = U.clamp((deadline - elapsed) / deadline + 0.25, 0, 1);
          pkg.q = Math.min(pkg.onTime, pkg.broken ? 0.3 : 1) * (0.55 + 0.45 * pkg.sat);
          results.push(pkg);
          totalMin += elapsed;
          stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ${pkg.q >= 0.7 ? 'ok' : 'ko'}">${ico(pkg.q >= 0.7 ? 'check' : 'alert')}</div>
            <h3>${pkg.broken ? 'Colis abîmé' : pkg.onTime >= 1 ? 'Livré à l\'heure' : 'Livré en retard'}</h3><p class="muted num">${Math.round(elapsed)} min / ${deadline} min</p></div>`;
          i++;
          ctx.after(next, 1100);
        };
        if (fragile && !pkg.broken) {
          stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#E8792F">${ico('pkg')}</span><div><span class="eyebrow">Colis fragile</span><h3>Déposez-le délicatement</h3><p class="muted sm" style="margin:0">Cliquez quand le curseur est dans la zone verte.</p></div></div><div class="mg-prec"></div></div>`;
          precision(ctx, stage.querySelector('.mg-prec'), { zone: (0.24 - ctx.diff * 0.035) * ctx.aid, speed: 0.85 + ctx.diff * 0.35, label: 'Déposer', icon: 'pkg' }, (hit) => { if (!hit) pkg.broken = true; finish(); });
        } else finish();
      };
    };
    next();
  };

  /* =====================================================================
     CHAUFFEUR — lire le client, route, ambiance, réflexes
     ===================================================================== */
  const PASSENGERS = [
    { k: 'Cadre pressé', line: '« J\'ai une réunion dans vingt minutes. Ne me faites pas rater ça. »', route: 0, amb: 2 },
    { k: 'Touriste', line: '« C\'est ma première fois à Port-Sombre ! Il paraît que les quais sont magnifiques. »', route: 1, amb: 1 },
    { k: 'Fêtard', line: '« Ce soir on s\'amuse ! T\'as pas un peu de son ? »', route: 0, amb: 0 },
    { k: 'Jeune maman', line: '« Doucement s\'il vous plaît, le petit vient de s\'endormir. »', route: 2, amb: 2 },
    { k: 'Retraité bavard', line: '« Vous savez, de mon temps, ce quartier était tout autre chose… »', route: 2, amb: 1 },
    { k: 'Personnalité', line: '« Discrétion absolue, je vous prie. Prenez votre temps. »', route: 2, amb: 2 },
  ];
  const HAZARDS = [
    { t: 'Un piéton traverse !', a: 0 }, { t: 'Feu rouge devant vous', a: 0 }, { t: 'Nid-de-poule à droite', a: 1 },
    { t: 'Un scooter déboîte à gauche', a: 2 }, { t: 'Voie dégagée, vous êtes en retard', a: 3 }, { t: 'Camion arrêté sur votre voie', a: 1 },
  ];
  const CTRL = [['Freiner', 'ArrowDown', 'trendDown'], ['Gauche', 'ArrowLeft', 'arrow'], ['Droite', 'ArrowRight', 'arrow'], ['Accélérer', 'ArrowUp', 'trendUp']];
  G.chauffeur = function (stage, ctx, done) {
    const n = ctx.n(2 + (ctx.diff >= 2 ? 1 : 0) + (ctx.diff >= 3 ? 1 : 0));
    const rides = [];
    let i = 0, totalMin = 0;
    const next = () => {
      if (i >= n) {
        const score = avg(rides.map((r) => (r.stars - 1) / 4));
        return done({ score, speed: avg(rides.map((r) => r.react)), tip: score, minutes: totalMin + 8, stars: avg(rides.map((r) => r.stars)), errors: rides.reduce((a, r) => a + r.bad, 0),
          metrics: { 'Note moyenne': avg(rides.map((r) => r.stars)) / 5, 'Lecture des clients': avg(rides.map((r) => (r.rm + r.am) / 2)), Conduite: avg(rides.map((r) => r.drive)) },
          notes: rides.map((r, k) => `Course ${k + 1} : ${'★'.repeat(Math.round(r.stars))}${'☆'.repeat(5 - Math.round(r.stars))}`) });
      }
      const p = ctx.o.special === 'vip' ? PASSENGERS[5] : U.pick(PASSENGERS);
      const d = U.pick(D.DISTRICTS);
      const ride = { rm: 0, am: 0, drive: 0, react: 0, stars: 1, bad: 0 };
      const routes = [['Voie rapide', U.rint(12, 16)], ['Route des quais', U.rint(22, 28)], ['Itinéraire calme', U.rint(16, 21)]];
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#D6A84F">${ico('character')}</span><div><span class="eyebrow">Course ${i + 1} / ${n} · ${p.k}</span><h3>Direction ${d.name}</h3><p class="quote">${p.line}</p></div></div>
        <span class="eyebrow">1 · Itinéraire</span><div class="mg-opts">${routes.map(([k, m], j) => `<button class="mg-opt" data-k="${j}">${ico(['bolt', 'camera', 'shield'][j])}<b>${k}</b><small>≈ ${m} min</small></button>`).join('')}</div></div>`;
      stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => {
        const j = +b.dataset.k;
        ride.rm = j === p.route ? 1 : (p.route === 2 && j === 0) || (p.route === 0 && j === 2) ? 0.4 : 0.2;
        totalMin += routes[j][1];
        stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#D6A84F">${ico('music')}</span><div><span class="eyebrow">2 · Ambiance</span><h3>Comment installer votre client ?</h3><p class="quote">${p.line}</p></div></div>
          <div class="mg-opts">${[['Mettre de la musique', 'music'], ['Engager la conversation', 'chat'], ['Rouler en silence', 'eye']].map(([k, ic], a) => `<button class="mg-opt" data-k="${a}">${ico(ic)}<b>${k}</b></button>`).join('')}</div></div>`;
        stage.querySelectorAll('.mg-opt').forEach((b2) => ctx.on(b2, 'click', () => { ride.am = +b2.dataset.k === p.amb ? 1 : 0.2; drive(); }));
      }));
      const drive = () => {
        const count = Math.round((3 + ctx.diff) * ctx.events ** 0.5);
        const windowS = (1.9 - 0.22 * ctx.diff) * ctx.aid;
        let h = 0, good = 0;
        const reacts = [];
        stage.innerHTML = `<div class="mg-step"><span class="eyebrow">3 · Conduite — réagissez vite (flèches du clavier ou boutons)</span>
          <div class="road"><div class="road-lines"></div><div class="hazard"></div></div><div class="mg-t"></div>
          <div class="mg-opts four">${CTRL.map(([k, , ic], c) => `<button class="mg-opt ctl" data-c="${c}">${ico(ic, c === 1 ? 'flip' : '')}<b>${k}</b></button>`).join('')}</div></div>`;
        const hz = stage.querySelector('.hazard'), tEl = stage.querySelector('.mg-t');
        let cur = null, t0 = 0, tm = null;
        const answer = (c) => {
          if (!cur) return;
          const ok = c === cur.a;
          const rt = (performance.now() - t0) / 1000;
          if (ok) { good++; reacts.push(U.clamp(1 - rt / windowS, 0, 1)); } else { reacts.push(0); ride.bad++; }
          hz.className = 'hazard ' + (ok ? 'ok' : 'ko');
          hz.innerHTML = ok ? `${ico('check')} Bien joué` : `${ico('alert')} ${c === -1 ? 'Trop tard !' : 'Mauvaise réaction !'}`;
          cur = null;
          if (tm) tm.stopped = true;
          ctx.after(spawn, 650);
        };
        const spawn = () => {
          if (h >= count) {
            ride.drive = good / count;
            ride.react = avg(reacts);
            ride.stars = 1 + 4 * (0.25 * ride.rm + 0.2 * ride.am + 0.55 * ride.drive);
            rides.push(ride);
            stage.innerHTML = `<div class="mg-step center"><div class="stars">${[1, 2, 3, 4, 5].map((k) => `<span class="${k <= Math.round(ride.stars) ? 'on' : ''}">${ico('star')}</span>`).join('')}</div>
              <h3>${ride.stars >= 4 ? 'Client ravi' : ride.stars >= 3 ? 'Client satisfait' : 'Client mécontent'}</h3><p class="muted">Note : ${U.num1(ride.stars)} / 5</p></div>`;
            i++;
            return ctx.after(next, 1300);
          }
          h++;
          cur = U.pick(HAZARDS);
          t0 = performance.now();
          hz.className = 'hazard live';
          hz.innerHTML = `${ico('alert')} ${cur.t}`;
          tm = timer(ctx, tEl, windowS, () => answer(-1), '#D6A84F');
        };
        stage.querySelectorAll('.ctl').forEach((b) => ctx.on(b, 'click', () => answer(+b.dataset.c)));
        ctx.on(document, 'keydown', (e) => { const c = CTRL.findIndex((x) => x[1] === e.key); if (c >= 0) { e.preventDefault(); answer(c); } });
        ctx.after(spawn, 700);
      };
    };
    next();
  };

  /* =====================================================================
     MANUTENTIONNAIRE — rangement chronométré
     ===================================================================== */
  const CATS = [['Électronique', 'cpu', '#389BFF'], ['Alimentaire', 'basket', '#36C98F'], ['Textile', 'shirt', '#c77dff']];
  G.manutention = function (stage, ctx, done) {
    const rows = ['A', 'B', 'C'], cols = [1, 2, 3, 4];
    const target = ctx.n(10 + 4 * ctx.diff);
    const total = (36 + 5 * ctx.diff) * ctx.aid * (0.7 + 0.3 * ctx.vol);
    let slots = rows.flatMap((r) => cols.map((c) => r + c));
    if (ctx.diff >= 2) slots = U.shuffle(slots);
    const crates = Array.from({ length: target }, () => U.pick(rows) + U.pick(cols));
    let k = 0, ok = 0, err = 0, over = false;
    const label = (code) => {
      if (ctx.diff < 3) return `<b class="num">${code}</b>`;
      const cat = CATS[rows.indexOf(code[0])];
      return `<span style="color:${cat[2]}">${ico(cat[1])}</span><b>${cat[0]}</b><b class="num">n°${code[1]}</b>`;
    };
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Placez chaque caisse sur son emplacement</span><span class="num" id="wh-c"></span></div><div class="mg-t"></div>
      ${ctx.diff >= 3 ? `<div class="chips">${CATS.map((c, j) => pill(`${c[0]} → rangée ${rows[j]}`, c[2])).join('')}</div>` : ''}
      <div class="wh"><div class="wh-queue"></div><div class="wh-grid">${slots.map((c) => `<button class="wh-slot" data-c="${c}"><span>${c}</span></button>`).join('')}</div></div></div>`;
    const q = stage.querySelector('.wh-queue'), cnt = stage.querySelector('#wh-c');
    const draw = () => {
      q.innerHTML = crates.slice(k, k + 3).map((c, j) => `<div class="crate ${j === 0 ? 'cur' : ''}">${ico('pkg')}${label(c)}</div>`).join('') || '<div class="crate">Terminé</div>';
      cnt.innerHTML = `${k} / ${target} · <span class="pos">${ok} ✓</span> <span class="neg">${err} ✗</span>`;
    };
    const end = () => {
      if (over) return; over = true; tm.stopped = true;
      const completion = k / target, accuracy = ok / Math.max(1, ok + err);
      done({ score: completion * 0.6 + accuracy * 0.4 * completion, speed: k >= target ? tm.left / total : 0, tip: accuracy, damage: err * 2, errors: err,
        metrics: { Complétion: completion, Précision: accuracy, Rapidité: k >= target ? tm.left / total : 0 }, notes: [`${k}/${target} caisses rangées`, `${err} erreur(s) de placement`] });
    };
    const tm = timer(ctx, stage.querySelector('.mg-t'), total, end, '#90a4ae');
    stage.querySelectorAll('.wh-slot').forEach((b) => ctx.on(b, 'click', () => {
      if (over) return;
      const good = b.dataset.c === crates[k];
      b.classList.remove('ok', 'ko'); void b.offsetWidth; b.classList.add(good ? 'ok' : 'ko');
      if (good) { ok++; k++; } else { err++; tm.left -= 2; }
      draw();
      if (k >= target) end();
    }));
    draw();
  };

  /* =====================================================================
     SERVEUR — mémoire, priorités, impatience
     ===================================================================== */
  const DISHES = [['cafe', 'Café', 'cup'], ['cocktail', 'Cocktail', 'cocktail'], ['plat', 'Plat du jour', 'cloche'], ['pain', 'Corbeille de pain', 'basket'], ['gateau', 'Gâteau', 'star'], ['eau', 'Eau gazeuse', 'sparkle']];
  const dishOf = (id) => DISHES.find((d) => d[0] === id);
  const MODS = { cafe: ['serré', 'allongé'], cocktail: ['sans glace', 'double'], plat: ['saignant', 'bien cuit'], gateau: ['sans sucre'], eau: ['citron'] };
  G.serveur = function (stage, ctx, done) {
    const rounds = 1 + (ctx.diff >= 2 ? 1 : 0);
    const nTables = Math.min(6, ctx.n(2 + ctx.diff));
    const modChance = ctx.diff === 1 ? 0.2 : ctx.diff === 2 ? 0.45 : 0.7;
    let round = 0, combo = 0, maxCombo = 0, errors = 0;
    const all = [];
    const label = (it) => `${dishOf(it.d)[1]}${it.m ? ` · <em>${it.m}</em>` : ''}`;
    const playRound = () => {
      if (round >= rounds) {
        const score = avg(all.map((t) => t.q));
        return done({ score, speed: avg(all.filter((t) => t.served).map((t) => t.left)), tip: Math.min(1, score * (0.75 + 0.08 * maxCombo)), combo: maxCombo, errors, minutes: UW.Jobs.estMinutes(ctx.o),
          metrics: { 'Commandes exactes': all.filter((t) => t.q >= 1).length / all.length, 'Clients servis': all.filter((t) => t.served).length / all.length, Patience: avg(all.map((t) => t.left || 0)), 'Meilleur combo': Math.min(1, maxCombo / all.length) },
          notes: [`${all.filter((t) => t.q >= 1).length}/${all.length} tables parfaites`, `Combo max ×${maxCombo}`, `${all.filter((t) => !t.served).length} client(s) parti(s)`] });
      }
      const tables = Array.from({ length: nTables }, (_, j) => {
        const items = 1 + (ctx.diff >= 2 ? 1 : 0) + (Math.random() < 0.3 * ctx.diff ? 1 : 0);
        const order = Array.from({ length: Math.min(3, items) }, () => { const d = U.pick(DISHES)[0]; const mods = MODS[d] || []; return { d, m: mods.length && Math.random() < modChance ? U.pick(mods) : '' }; });
        return { n: j + 1, order, impatient: Math.random() < 0.3 + 0.1 * ctx.diff, served: false, q: 0, left: 0 };
      });
      all.push(...tables);
      const memo = (2.4 + tables.reduce((a, t) => a + t.order.length + t.order.filter((o) => o.m).length * 0.6, 0) * 0.55) * ctx.aid;
      stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Service ${round + 1} / ${rounds} · Mémorisez les commandes et leurs options</span></div><div class="mg-t"></div>
        <div class="tables">${tables.map((t) => `<div class="tbl-card ${t.impatient ? 'imp' : ''}"><div class="row-sb"><b>Table ${t.n}</b>${t.impatient ? pill('Pressé', '#F05D68') : ''}</div><div class="order">${t.order.map((o) => `<span class="dish">${ico(dishOf(o.d)[2])}<small>${label(o)}</small></span>`).join('')}</div></div>`).join('')}</div></div>`;
      timer(ctx, stage.querySelector('.mg-t'), memo, () => service(tables), '#c77dff');
    };
    const service = (tables) => {
      let sel = null, tray = [];
      tables.forEach((t) => { t.pat = (t.impatient ? 13 : 22) * ctx.aid - ctx.diff; t.max = t.pat; });
      stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Table → plats → options (cliquez un plat du plateau pour changer son option) → Servir</span><span class="combo">Combo ×<b>0</b></span></div>
        <div class="tables svc"></div>
        <div class="tray-wrap"><div class="tray"></div><div class="row" style="gap:8px"><button class="btn sm ghost mg-clear">Vider</button><button class="btn primary mg-serve">${ico('check')}Servir</button></div></div>
        <div class="menu">${DISHES.map((d) => `<button class="mg-opt dish-btn" data-d="${d[0]}">${ico(d[2])}<b>${d[1]}</b></button>`).join('')}</div></div>`;
      const tEl = stage.querySelector('.svc'), trayEl = stage.querySelector('.tray'), cEl = stage.querySelector('.combo b');
      const draw = () => {
        tEl.innerHTML = tables.map((t, j) => `<button class="tbl-card ${t.impatient ? 'imp' : ''} ${sel === j ? 'sel' : ''} ${t.served || t.pat <= 0 ? 'off' : ''}" data-t="${j}">
          <div class="row-sb"><b>Table ${t.n}</b>${t.served ? pill(t.q >= 1 ? 'Parfait' : 'Erreur', t.q >= 1 ? '#36C98F' : '#E8792F') : t.pat <= 0 ? pill('Partie', '#F05D68') : `<small class="muted">${t.order.length} plat(s)</small>`}</div>
          ${bar(Math.max(0, t.pat) / t.max, t.pat / t.max < 0.3 ? '#F05D68' : '#c77dff')}</button>`).join('');
        trayEl.innerHTML = tray.length ? tray.map((it, j) => `<span class="dish clickable" data-r="${j}" title="Cliquer pour changer l'option">${ico(dishOf(it.d)[2])}<small>${label(it)}</small></span>`).join('') + `<button class="btn xs ghost tray-pop">${ico('minus')}</button>`
          : `<span class="muted sm">${sel === null ? 'Sélectionnez une table' : `Plateau de la table ${tables[sel].n}`}</span>`;
        cEl.textContent = combo;
        cEl.parentElement.classList.toggle('hot', combo >= 3);
      };
      let finished = false;
      const finishIfDone = () => { if (tables.every((t) => t.served || t.pat <= 0)) { round++; ctx.after(playRound, 700); return true; } return false; };
      ctx.on(tEl, 'click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; const t = tables[+b.dataset.t]; if (t.served || t.pat <= 0) return; sel = +b.dataset.t; tray = []; draw(); });
      stage.querySelectorAll('.dish-btn').forEach((b) => ctx.on(b, 'click', () => { if (sel === null || tray.length >= 3) return; tray.push({ d: b.dataset.d, m: '' }); draw(); }));
      ctx.on(trayEl, 'click', (e) => {
        if (e.target.closest('.tray-pop')) { tray.pop(); return draw(); }
        const d = e.target.closest('[data-r]'); if (!d) return;
        const it = tray[+d.dataset.r]; const mods = ['', ...(MODS[it.d] || [])];
        it.m = mods[(mods.indexOf(it.m) + 1) % mods.length]; draw();
      });
      ctx.on(stage.querySelector('.mg-clear'), 'click', () => { tray = []; draw(); });
      ctx.on(stage.querySelector('.mg-serve'), 'click', () => {
        if (sel === null || !tray.length) return;
        const t = tables[sel];
        const need = t.order.map((o) => o.d + '|' + o.m);
        let match = 0, near = 0;
        tray.forEach((it) => { const k = it.d + '|' + it.m; const ix = need.indexOf(k); if (ix >= 0) { match++; need.splice(ix, 1); } else if (need.some((n) => n.startsWith(it.d + '|'))) near++; });
        const extra = tray.length - match - near;
        const perfect = match === t.order.length && tray.length === t.order.length;
        t.q = perfect ? 1 : U.clamp((match + near * 0.5) / t.order.length * 0.6 - extra * 0.1, 0, 1);
        if (perfect) { combo++; maxCombo = Math.max(maxCombo, combo); } else { combo = 0; errors++; }
        t.served = true; t.left = Math.max(0, t.pat / t.max);
        sel = null; tray = [];
        draw();
        if (!finished && finishIfDone()) finished = true;
      });
      ctx.loop((dt) => {
        if (finished) return false;
        let changed = false;
        tables.forEach((t) => { if (!t.served && t.pat > 0) { t.pat -= dt; if (t.pat <= 0) { t.q = 0; combo = 0; errors++; changed = true; if (sel !== null && tables[sel] === t) { sel = null; tray = []; } } } });
        tEl.querySelectorAll('[data-t]').forEach((el) => { const t = tables[+el.dataset.t]; const f = el.querySelector('.bar i'); if (f && !t.served) { f.style.width = U.clamp((t.pat / t.max) * 100, 0, 100) + '%'; f.style.setProperty('--c', t.pat / t.max < 0.3 ? '#F05D68' : '#c77dff'); } });
        if (changed) { draw(); if (finishIfDone()) { finished = true; return false; } }
      });
      draw();
    };
    playRound();
  };

  /* =====================================================================
     OUVRIER — pose de briques (précision et rythme)
     ===================================================================== */
  G.ouvrier = function (stage, ctx, done) {
    const target = ctx.n(8 + 2 * ctx.diff);
    const W = 320, H = 22;
    let width = Math.min(150, 118 * ctx.aid);
    const rowsDone = [];
    let prev = { x: (W - width) / 2, w: width };
    let x = 0, dir = 1, row = 0, over = false, perfects = 0;
    const t0 = performance.now();
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Posez chaque rang aligné sur le précédent · Espace ou bouton</span><span class="num" id="br-c"></span></div>
      <div class="site"><div class="site-in"><div class="brick base" style="left:${prev.x}px;width:${prev.w}px;bottom:0"></div></div></div>
      <div class="center" style="margin-top:12px"><button class="btn primary lg mg-go">${ico('wrench')}Poser la brique <span class="kbd">Espace</span></button></div></div>`;
    const inner = stage.querySelector('.site-in'), cnt = stage.querySelector('#br-c');
    let moving = document.createElement('div');
    const spawn = () => {
      moving = document.createElement('div');
      moving.className = 'brick live';
      moving.style.width = prev.w + 'px';
      moving.style.bottom = (row + 1) * H + 'px';
      inner.appendChild(moving);
      x = Math.random() < 0.5 ? 0 : W - prev.w; dir = x === 0 ? 1 : -1;
      inner.style.transform = `translateY(${Math.max(0, (row - 5) * H)}px)`;
      cnt.textContent = `Rang ${row + 1} / ${target}`;
    };
    const end = (collapsed) => {
      if (over) return; over = true;
      const prec = avg(rowsDone);
      const completion = rowsDone.length / target;
      done({ precision: prec, errors: rowsDone.filter((x) => x < 0.75).length + (collapsed ? 3 : 0), score: collapsed ? prec * completion * 0.6 : prec * 0.75 + completion * 0.25, speed: completion * 0.5 + (perfects / Math.max(1, rowsDone.length)) * 0.5, tip: prec,
        damage: collapsed ? 18 * ctx.diff : 0, fail: collapsed && completion < 0.5, minutes: UW.Jobs.estMinutes(ctx.o) * (0.7 + 0.3 * completion),
        metrics: { Alignement: prec, Avancement: completion, 'Poses parfaites': perfects / Math.max(1, rowsDone.length) },
        notes: [collapsed ? 'Le mur s\'est effondré !' : `${rowsDone.length} rangs posés`, `${perfects} pose(s) parfaite(s)`, `${Math.round((performance.now() - t0) / 1000)} s de travail`] });
    };
    const drop = () => {
      if (over) return;
      const l = Math.max(x, prev.x), r = Math.min(x + prev.w, prev.x + prev.w);
      let ov = r - l;
      if (Math.abs(x - prev.x) <= 4) { ov = prev.w; perfects++; moving.classList.add('perfect'); moving.style.left = prev.x + 'px'; x = prev.x; }
      if (ov <= 6) { moving.classList.add('fall'); return ctx.after(() => end(true), 700); }
      rowsDone.push(ov / prev.w);
      moving.classList.remove('live');
      moving.style.left = Math.max(x, prev.x) + 'px';
      moving.style.width = ov + 'px';
      prev = { x: Math.max(x, prev.x), w: ov };
      row++;
      if (row >= target) return ctx.after(() => end(false), 500);
      spawn();
    };
    ctx.on(stage.querySelector('.mg-go'), 'click', drop);
    ctx.on(document, 'keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); drop(); } });
    spawn();
    ctx.loop((dt) => {
      if (over) return false;
      if (!moving.classList.contains('live')) return;
      const sp = 150 + 32 * ctx.diff + 11 * row;
      x += dir * sp * dt;
      if (x + prev.w >= W) { x = W - prev.w; dir = -1; }
      if (x <= 0) { x = 0; dir = 1; }
      moving.style.left = x + 'px';
    });
  };

  /* =====================================================================
     NETTOYEUR — bon outil, bonne salissure
     ===================================================================== */
  const DIRT = { poussiere: ['Poussière', 0, 1, '#a8956b'], tache: ['Tache', 1, 2, '#6b8fa8'], graffiti: ['Graffiti', 2, 2, '#b26bd1'] };
  const TOOLS = [['Balai', 'wind'], ['Éponge', 'sparkle'], ['Solvant', 'flame']];
  G.nettoyeur = function (stage, ctx, done) {
    const cells = 24;
    const totalT = (25 + 4 * ctx.diff) * ctx.aid;
    const spots = {};
    let tool = 0, cleaned = 0, errors = 0, spawned = 0, over = false;
    const add = () => {
      const free = Array.from({ length: cells }, (_, i) => i).filter((i) => !spots[i]);
      if (!free.length) return;
      const i = U.pick(free);
      const type = U.pick(ctx.diff >= 2 ? Object.keys(DIRT) : ['poussiere', 'poussiere', 'tache', 'graffiti']);
      spots[i] = { type, hp: DIRT[type][2] };
      spawned++;
    };
    for (let k = 0; k < ctx.n(7 + 3 * ctx.diff); k++) add();
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Choisissez l'outil (1, 2, 3) puis cliquez sur les salissures</span><span class="num" id="cl-c"></span></div><div class="mg-t"></div>
      <div class="tools">${TOOLS.map(([n, ic], k) => `<button class="mg-opt tool" data-k="${k}">${ico(ic)}<b>${n}</b><span class="kbd">${k + 1}</span><small>${Object.values(DIRT).filter((d) => d[1] === k).map((d) => d[0]).join(', ')}</small></button>`).join('')}</div>
      <div class="floor"></div></div>`;
    const floor = stage.querySelector('.floor'), cnt = stage.querySelector('#cl-c');
    const draw = () => {
      floor.innerHTML = Array.from({ length: cells }, (_, i) => { const sp = spots[i]; return `<button class="tile ${sp ? 'dirty ' + sp.type : ''}" data-i="${i}">${sp ? `<span class="spot" style="--d:${DIRT[sp.type][3]};--hp:${sp.hp}"></span><small>${DIRT[sp.type][0]}</small>` : ''}</button>`; }).join('');
      stage.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', +b.dataset.k === tool));
      cnt.innerHTML = `<span class="pos">${cleaned} nettoyé(s)</span> · <span class="neg">${errors} erreur(s)</span>`;
    };
    const end = () => {
      if (over) return; over = true; tm.stopped = true;
      const completion = cleaned / spawned, accuracy = cleaned / Math.max(1, cleaned + errors);
      done({ score: completion * 0.7 + accuracy * 0.3 * completion, speed: Object.keys(spots).length ? 0 : tm.left / totalT, tip: accuracy, damage: errors, errors,
        metrics: { Propreté: completion, 'Bon outil': accuracy, Rapidité: Object.keys(spots).length ? 0 : tm.left / totalT }, notes: [`${cleaned}/${spawned} salissures éliminées`, `${errors} mauvais outil(s)`] });
    };
    const tm = timer(ctx, stage.querySelector('.mg-t'), totalT, end, '#36C98F');
    stage.querySelectorAll('.tool').forEach((b) => ctx.on(b, 'click', () => { tool = +b.dataset.k; draw(); }));
    ctx.on(document, 'keydown', (e) => { if (['1', '2', '3'].includes(e.key)) { tool = +e.key - 1; draw(); } });
    ctx.on(floor, 'click', (e) => {
      const b = e.target.closest('[data-i]'); if (!b || over) return;
      const i = +b.dataset.i, sp = spots[i]; if (!sp) return;
      if (DIRT[sp.type][1] === tool) { sp.hp--; if (sp.hp <= 0) { delete spots[i]; cleaned++; } }
      else { errors++; sp.hp = Math.min(3, sp.hp + 1); tm.left -= 1; }
      draw();
      if (!Object.keys(spots).length && (ctx.diff < 3 || tm.left < totalT * 0.25)) end();
    });
    if (ctx.diff >= 3) ctx.every(() => { if (!over && tm.left > totalT * 0.25) { add(); draw(); } }, 4500);
    draw();
  };

  /* =====================================================================
     VENDEUR — cerner le client, produit, argument, vente additionnelle
     ===================================================================== */
  const PROFILES = [
    { k: 'econome', line: '« Je ne veux pas me ruiner, il me faut juste quelque chose qui marche. »', tier: 0, arg: 0, up: 0.2 },
    { k: 'exigeant', line: '« Je veux ce qui se fait de mieux. Le prix n\'est pas un sujet. »', tier: 2, arg: 1, up: 0.75 },
    { k: 'prudent', line: '« La dernière fois, c\'est tombé en panne au bout d\'un mois… »', tier: 1, arg: 2, up: 0.35 },
    { k: 'presse', line: '« J\'ai cinq minutes. Vous avez quelque chose d\'intéressant en ce moment ? »', tier: 1, arg: 3, up: 0.6 },
    { k: 'cadeau', line: '« C\'est pour l\'anniversaire de ma femme, je veux qu\'elle soit impressionnée. »', tier: 2, arg: 1, up: 0.7 },
    { k: 'etudiant', line: '« Je suis étudiant… vous avez des réductions ? »', tier: 0, arg: 3, up: 0.15 },
  ];
  const PRODUCTS = ['Casque audio', 'Smartphone', 'Montre connectée', 'Baskets', 'Sac de voyage'];
  const TIERS = [['Essentiel', 1, 2], ['Confort', 2.2, 4], ['Prestige', 4.5, 8]];
  const ARGS = [['Le prix', 'cash'], ['La qualité', 'star'], ['La garantie', 'shield'], ['La promotion du jour', 'gift']];
  G.vendeur = function (stage, ctx, done) {
    const customers = ctx.n(4 + ctx.diff), target = ctx.n(2 + ctx.diff);
    let c = 0, sales = 0, commission = 0, upsells = 0;
    const fits = [];
    const next = () => {
      if (c >= customers) {
        const score = Math.min(1, sales / target) * 0.75 + avg(fits) * 0.25;
        return done({ score, speed: Math.min(1, sales / customers), tip: 0, commission, upsells, errors: customers - sales, minutes: UW.Jobs.estMinutes(ctx.o),
          metrics: { Objectif: Math.min(1, sales / target), 'Lecture client': avg(fits), 'Ventes additionnelles': upsells / Math.max(1, sales) },
          notes: [`${sales} vente(s) sur un objectif de ${target}`, `${upsells} vente(s) additionnelle(s)`] });
      }
      const p = U.pick(PROFILES), prod = U.pick(PRODUCTS);
      const price = Math.round(U.rfloat(40, 70) / 5) * 5;
      let pick = null, timerObj;
      stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Client ${c + 1} / ${customers} · Objectif ${sales}/${target}</span><span class="num gold">${U.money(commission * ctx.s.eco.pi)} de commissions</span></div><div class="mg-t"></div>
        <div class="mg-brief"><span class="mg-ico" style="--c:#4cc9f0">${ico('character')}</span><div><span class="eyebrow">Rayon ${prod}</span><p class="quote">${p.line}</p></div></div>
        <span class="eyebrow">1 · Quel modèle proposer ?</span><div class="mg-opts">${TIERS.map(([n, m], t) => `<button class="mg-opt tier" data-t="${t}">${ico(['basket', 'sparkle', 'crown'][t])}<b>${prod} ${n}</b><small class="num">${U.money(price * m)}</small></button>`).join('')}</div>
        <span class="eyebrow">2 · Quel argument mettre en avant ?</span><div class="mg-opts four">${ARGS.map(([n, ic], a) => `<button class="mg-opt arg" data-a="${a}" disabled>${ico(ic)}<b>${n}</b></button>`).join('')}</div></div>`;
      timerObj = timer(ctx, stage.querySelector('.mg-t'), (13 - ctx.diff) * ctx.aid, () => resolve(null, null), '#4cc9f0');
      stage.querySelectorAll('.tier').forEach((b) => ctx.on(b, 'click', () => { pick = +b.dataset.t; stage.querySelectorAll('.tier').forEach((x) => x.classList.toggle('on', x === b)); stage.querySelectorAll('.arg').forEach((x) => (x.disabled = false)); }));
      stage.querySelectorAll('.arg').forEach((b) => ctx.on(b, 'click', () => resolve(pick, +b.dataset.a)));
      const resolve = (t, a) => {
        if (timerObj.stopped && t !== null) return;
        timerObj.stopped = true;
        c++;
        if (t === null) { fits.push(0); stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ko">${ico('clock')}</div><h3>Le client est reparti</h3><p class="muted">Trop d'hésitation.</p></div>`; return ctx.after(next, 1100); }
        const tf = t === p.tier ? 1 : Math.abs(t - p.tier) === 1 ? 0.4 : 0;
        const af = a === p.arg ? 1 : 0;
        fits.push(tf * 0.6 + af * 0.4);
        const prob = U.clamp(0.12 + 0.45 * tf + 0.33 * af + ctx.rep * 0.0015, 0.05, 0.95);
        const sold = Math.random() < prob;
        if (!sold) { stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ko">${ico('x')}</div><h3>Pas de vente</h3><p class="muted">« Je vais réfléchir… »</p></div>`; return ctx.after(next, 1200); }
        sales++;
        commission += TIERS[t][2] * ctx.diff;
        stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ok">${ico('check')}</div><h3>Vendu ! ${U.money(TIERS[t][2] * ctx.diff * ctx.s.eco.pi)} de commission</h3><p class="muted">Tenter une vente additionnelle ?</p>
          <div class="row" style="justify-content:center;gap:8px"><button class="btn mg-no">Encaisser</button><button class="btn blue mg-up">${ico('gift')}Proposer l'étui premium</button></div></div>`;
        ctx.on(stage.querySelector('.mg-no'), 'click', () => next());
        ctx.on(stage.querySelector('.mg-up'), 'click', () => {
          const okUp = Math.random() < p.up;
          if (okUp) { upsells++; commission += 3 * ctx.diff; } else fits[fits.length - 1] *= 0.8;
          stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ${okUp ? 'ok' : 'ko'}">${ico(okUp ? 'check' : 'x')}</div><h3>${okUp ? 'Vente additionnelle réussie !' : 'Le client refuse, un peu agacé.'}</h3></div>`;
          ctx.after(next, 1000);
        });
      };
    };
    next();
  };

  /* =====================================================================
     COURSIER — navigation sous chrono
     ===================================================================== */
  G.coursier = function (stage, ctx, done) {
    const Wd = 9, Ht = 6;
    const fog = !!ctx.flags.fog, relais = !!ctx.flags.relais;
    const target = ctx.n(2 + (ctx.diff >= 2 ? 1 : 0) + (ctx.diff >= 3 ? 1 : 0));
    const totalT = (target * (12 - ctx.diff) * (relais ? 1.7 : 1) + 6) * ctx.aid * (fog ? 1.15 : 1);
    let pos = [0, 0], blocked = new Set(), jams = [], delivered = 0, over = false, stun = 0, moves = 0, jamHits = 0;
    let tasks = []; // {p:[x,y], type:'pick'|'drop', id}
    let bag = 0;
    const key = (p) => p[0] + ',' + p[1];
    const free = (p) => !blocked.has(key(p)) && key(p) !== key(pos) && !tasks.some((t) => key(t.p) === key(p));
    const randFree = (minD) => { let p, g = 0; do { p = [U.rint(0, Wd - 1), U.rint(0, Ht - 1)]; g++; } while ((!free(p) || Math.abs(p[0] - pos[0]) + Math.abs(p[1] - pos[1]) < minD) && g < 200); return p; };
    const reachable = (from, to) => { const seen = new Set([key(from)]); const q = [from]; while (q.length) { const [x, y] = q.shift(); if (key([x, y]) === key(to)) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + dx, y + dy]; if (n[0] < 0 || n[1] < 0 || n[0] >= Wd || n[1] >= Ht || blocked.has(key(n)) || seen.has(key(n))) continue; seen.add(key(n)); q.push(n); } } return false; };
    const newMap = () => {
      blocked = new Set();
      for (let k = 0; k < 7 + ctx.diff * 2; k++) { const b = [U.rint(0, Wd - 1), U.rint(0, Ht - 1)]; if (key(b) !== key(pos)) blocked.add(key(b)); }
      tasks = [];
      if (relais) {
        // deux plis en parallèle : on récupère chacun avant de le livrer
        for (let k = 0; k < Math.min(2, target - delivered); k++) { const id = delivered + k; tasks.push({ p: randFree(3), type: 'pick', id }); tasks.push({ p: randFree(5), type: 'drop', id, locked: true }); }
      } else tasks.push({ p: randFree(6), type: 'drop', id: delivered });
      if (tasks.some((t) => !reachable(pos, t.p))) return newMap();
      jams = Array.from({ length: 2 + ctx.diff }, () => [U.rint(0, Wd - 1), U.rint(0, Ht - 1)]).filter((j) => !blocked.has(key(j)) && !tasks.some((t) => key(t.p) === key(j)));
    };
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">${relais ? 'Récupérez chaque pli puis livrez-le' : 'Rejoignez la destination'}${fog ? ' · de nuit, visibilité réduite' : ''} · flèches, ZQSD ou clic</span><span class="num" id="cr-c"></span></div><div class="mg-t"></div>
      <div class="cgrid ${fog ? 'fog' : ''}" style="--w:${Wd}"></div>
      <div class="chips">${pill('Vous', '#F05D68')}${relais ? pill('Pli à récupérer', '#389BFF') : ''}${pill('Destination', '#D6A84F')}${pill('Bouchon : vous ralentit', '#E8792F')}${pill('Chantier', '#5B6476')}</div></div>`;
    const grid = stage.querySelector('.cgrid'), cnt = stage.querySelector('#cr-c');
    const draw = () => {
      let h = '';
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
        const k = x + ',' + y;
        const dist = Math.abs(x - pos[0]) + Math.abs(y - pos[1]);
        const seen = !fog || dist <= 2;
        const task = tasks.find((t) => key(t.p) === k);
        let c = k === key(pos) ? 'me' : task ? (task.type === 'pick' ? 'pick' : task.locked ? 'dest locked' : 'dest') : blocked.has(k) ? 'block' : jams.some((j) => key(j) === k) ? 'jam' : '';
        if (!seen && !task && c !== 'me') c = 'dark';
        const adj = dist === 1;
        h += `<button class="cell ${c} ${adj && c !== 'block' ? 'adj' : ''}" data-x="${x}" data-y="${y}">${c === 'me' ? ico('backpack') : c === 'pick' ? ico('pkg') : c.startsWith('dest') ? ico('pin') : c === 'block' ? ico('lock') : c === 'jam' ? ico('car') : ''}</button>`;
      }
      grid.innerHTML = h;
      cnt.textContent = `Plis livrés ${delivered} / ${target}${relais ? ` · sac ${bag}/2` : ''}`;
    };
    const end = () => {
      if (over) return; over = true; tm.stopped = true;
      const completion = delivered / target;
      done({ score: completion, speed: delivered >= target ? tm.left / totalT : 0, tip: completion, fail: delivered === 0, errors: jamHits, minutes: 15 + delivered * (relais ? 26 : 18) + Math.min(moves, 60) * 0.5,
        metrics: { Livraisons: completion, Rapidité: delivered >= target ? tm.left / totalT : 0, Efficacité: U.clamp((delivered * (relais ? 14 : 8)) / Math.max(1, moves), 0, 1) }, notes: [`${delivered}/${target} plis livrés`, `${moves} déplacements`, `${jamHits} bouchon(s) subi(s)`] });
    };
    const move = (dx, dy) => {
      if (over || stun > 0) return;
      const n = [pos[0] + dx, pos[1] + dy];
      if (n[0] < 0 || n[1] < 0 || n[0] >= Wd || n[1] >= Ht || blocked.has(key(n))) return;
      pos = n; moves++;
      if (jams.some((j) => key(j) === key(pos))) { stun = 0.9; jamHits++; grid.classList.add('stuck'); }
      const t = tasks.find((x) => key(x.p) === key(pos));
      if (t && t.type === 'pick') { tasks = tasks.filter((x) => x !== t); bag++; tasks.forEach((x) => { if (x.id === t.id) x.locked = false; }); }
      else if (t && t.type === 'drop' && !t.locked) {
        tasks = tasks.filter((x) => x !== t); delivered++; bag = Math.max(0, bag - 1);
        if (delivered >= target) { draw(); return end(); }
        if (!tasks.length) newMap();
      }
      draw();
    };
    const tm = timer(ctx, stage.querySelector('.mg-t'), totalT, end, '#F05D68');
    ctx.on(grid, 'click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const dx = +b.dataset.x - pos[0], dy = +b.dataset.y - pos[1]; if (Math.abs(dx) + Math.abs(dy) === 1) move(dx, dy); });
    ctx.on(document, 'keydown', (e) => {
      const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], z: [0, -1], s: [0, 1], q: [-1, 0], d: [1, 0], w: [0, -1], a: [-1, 0] }[e.key];
      if (m) { e.preventDefault(); move(...m); }
    });
    ctx.loop((dt) => { if (over) return false; if (stun > 0) { stun -= dt; if (stun <= 0) grid.classList.remove('stuck'); } });
    ctx.every(() => {
      if (over) return;
      jams = jams.map((j) => { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [j[0] + dx, j[1] + dy]).filter((n) => n[0] >= 0 && n[1] >= 0 && n[0] < Wd && n[1] < Ht && !blocked.has(key(n)) && !tasks.some((t) => key(t.p) === key(n))); return opts.length ? U.pick(opts) : j; });
      draw();
    }, Math.max(700, 1400 - ctx.diff * 200));
    newMap();
    draw();
  };

  /* =====================================================================
     LANCEMENT, ABANDON, RÉSULTATS
     ===================================================================== */
  MG.play = function (s, offerId) {
    const o = UW.Jobs.begin(s, offerId);
    if (typeof o === 'string') return o;
    const def = UW.Jobs.DEF[o.job];
    const ctx = makeCtx(s, o);
    let finished = false;
    const finish = (res) => {
      if (finished) return;
      finished = true;
      ctx.cleanup();
      const report = UW.Jobs.complete(s, o, res);
      const days = UW.Main.advanceMinutes(report.minutes);
      report.daysPassed = days;
      const hour = (6 + UW.UI.st.dayFrac * 24) % 24;
      if (hour < 5 && !res.abandon) s.stats.nightJobs = (s.stats.nightJobs || 0) + 1;
      UW.UI.st.modal = null;
      MG.results(s, report); // affiché d'abord : les événements en attente passeront après
      UW.UI.render();
    };
    const sp = o.special ? UW.Jobs.SPECIAL[o.special] : null;
    UW.UI.modal({
      title: o.title, eyebrow: `${def.name} · ${UW.Jobs.DIFF[o.diff].name}${sp ? ' · ' + sp.name : ''} · ${o.client}`, icon: def.icon, locked: true, keep: true, wide: true, cls: 'minigame',
      art: MG.art(o.job),
      body: `<div class="mg"><div class="mg-head"><div class="chips">${pill(`Salaire ${U.money(UW.Jobs.salary(s, o))}`, '#D6A84F')}${pill(`−${o.energySpent} énergie`, '#389BFF')}${pill(def.game, def.color)}</div>
        <button class="btn sm ghost mg-quit">${ico('x')}Abandonner</button></div><div class="mg-stage"></div></div>`,
      onMount: (root) => {
        const stage = root.querySelector('.mg-stage');
        const quit = root.querySelector('.mg-quit');
        let armed = false;
        ctx.on(quit, 'click', () => {
          if (!armed) { armed = true; quit.classList.add('danger'); quit.innerHTML = `${ico('alert')}Confirmer l'abandon (pénalité)`; ctx.after(() => { armed = false; quit.classList.remove('danger'); quit.innerHTML = `${ico('x')}Abandonner`; }, 2500); return; }
          finish({ abandon: true, score: 0, minutes: UW.Jobs.estMinutes(o) * 0.4, notes: ['Mission abandonnée'] });
        });
        try { G[ctx.variant.game || o.job](stage, ctx, finish); } catch (e) { console.error(e); finish({ abandon: true, score: 0, notes: ['Erreur du mini-jeu'] }); }
      },
    });
    return null;
  };

  // outils partagés avec les autres modules de mini-jeux
  MG.h = { timer, precision, pill, bar, avg, fmtMin, DELIVERY_EVENTS };
  MG.makeCtx = makeCtx;

  MG.art = (job) => UW.Art.cls('job-' + job, { w: 1000, h: 300, accent: UW.Jobs.DEF[job].color, warm: 0.55, density: 0.75, water: job === 'livreur' || job === 'coursier' });

  MG.results = function (s, r) {
    const def = UW.Jobs.DEF[r.job];
    const gradeColor = { S: '#D6A84F', A: '#36C98F', B: '#389BFF', C: '#8993A5', D: '#E8792F', E: '#F05D68', '—': '#F05D68' }[r.grade];
    const lvUp = r.lvlAfter > r.lvlBefore;
    const fromXp = lvUp ? 0 : Math.max(0, r.xpNow - r.jobXp);
    UW.UI.modal({
      title: r.abandon ? 'Mission abandonnée' : r.fail ? 'Mission ratée' : 'Mission accomplie', eyebrow: `${def.name} · ${r.title}`, icon: def.icon, cls: 'results ' + (r.fail ? '' : 'story'), art: MG.art(r.job), keep: true,
      body: `<div class="res">
        <div class="res-grade" style="--g:${gradeColor}"><span>${r.grade}</span><small>${Math.round(r.score * 100)} %</small></div>
        <div class="res-metrics">${Object.entries(r.metrics).map(([k, v]) => `<div class="meter"><div class="row-sb"><span>${k}</span><b>${Math.round(v * 100)} %</b></div><div class="bar lg"><i data-w="${U.clamp(v * 100, 0, 100)}" style="width:0;--c:${v >= 0.7 ? '#36C98F' : v >= 0.45 ? '#D6A84F' : '#F05D68'}"></i></div></div>`).join('')}
          ${r.notes.length ? `<div class="chips" style="margin-top:4px">${r.notes.map((n) => pill(n)).join('')}</div>` : ''}</div>
      </div>
      <div class="ledger">
        <span class="eyebrow">Récompenses</span>
        ${r.lines.map(([k, v]) => `<div class="lrow"><span>${k}</span><b class="num ${v >= 0 ? 'pos' : 'neg'}" data-count="${v}">0 €</b></div>`).join('')}
        <div class="lrow tot"><span>Total gagné</span><b class="num ${r.total >= 0 ? 'gold' : 'neg'}" data-count="${r.total}">0 €</b></div>
        <div class="lrow"><span>Énergie utilisée</span><b class="num">−${r.energy}</b></div>
        <div class="lrow"><span>Temps écoulé</span><b class="num">${fmtMin(r.minutes)}${r.daysPassed ? ` · ${r.daysPassed} jour(s) passé(s)` : ''}</b></div>
        <div class="lrow"><span>Expérience</span><b class="num blue">+${r.jobXp} ${def.name.toLowerCase()} · +${r.playerXp} personnage</b></div>
        <div class="lrow"><span>Réputation du métier</span><b class="num ${r.repDelta >= 0 ? 'pos' : 'neg'}">${r.repDelta >= 0 ? '+' : ''}${r.repDelta} → ${r.rep}</b></div>
      </div>
      <div class="xpline"><div class="row-sb"><span class="eyebrow">${def.name} · niveau ${r.lvlAfter}</span><span class="num sm muted">${r.xpNow} / ${r.xpNeed} XP</span></div>
        <div class="bar lg"><i data-w="${U.clamp((r.xpNow / r.xpNeed) * 100, 0, 100)}" style="width:${U.clamp((fromXp / r.xpNeed) * 100, 0, 100)}%;--c:#D6A84F"></i></div>
        ${lvUp ? `<div class="lvup">${ico('upgrades')}Niveau ${r.lvlAfter} atteint ! ${UW.Jobs.PERKS.filter(([l]) => l > r.lvlBefore && l <= r.lvlAfter).map(([, t]) => t).join(' · ') || 'Salaire +10 %'}</div>` : ''}</div>`,
      actions: [{ label: 'Retour aux missions', act: 'go', args: ['jobs'] }, { label: 'Continuer', act: 'closeModal', cls: 'primary' }],
      onMount: (root) => {
        root.querySelectorAll('[data-w]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.w + '%'; })));
        const els = [...root.querySelectorAll('[data-count]')];
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / 900);
          const e = 1 - Math.pow(1 - p, 3);
          els.forEach((el) => { const v = +el.dataset.count; el.textContent = (v >= 0 ? '+' : '−') + U.money(Math.abs(v * e)); });
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        // filet de sécurité si l'onglet est en arrière-plan (animations suspendues)
        setTimeout(() => { els.forEach((el) => { const v = +el.dataset.count; el.textContent = (v >= 0 ? '+' : '−') + U.money(Math.abs(v)); }); root.querySelectorAll('[data-w]').forEach((el) => (el.style.width = el.dataset.w + '%')); }, 1000);
      },
    });
  };
})(window.UW);
