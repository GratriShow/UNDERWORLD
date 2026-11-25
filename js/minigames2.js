/* UNDERWORLD — variantes avancées des petits boulots + composant de négociation.
   Chaque variante a sa propre mécanique (planification, régulation, gestion d'espace, recettes, dosage, tri, marchandage). */
(function (UW) {
  const U = UW.U, D = UW.D, MG = UW.MG, G = MG.games;
  const ico = (n, c) => UW.Icons.svg(n, c);
  const { timer, precision, pill, bar, avg } = MG.h;

  /* =====================================================================
     LIVREUR — TOURNÉE PLANIFIÉE (carte, ordre des arrêts, carburant, priorités)
     ===================================================================== */
  const NODES = { hauteurs: [70, 60], bellerive: [190, 55], campus: [300, 55], neon: [410, 75], centre: [80, 150], vieuxport: [200, 150], marche: [300, 150], nord: [405, 165], docks: [100, 250], zi: [320, 250] };
  G.livreur_tournee = function (stage, ctx, done) {
    const depot = 'docks';
    const ids = U.shuffle(Object.keys(NODES).filter((k) => k !== depot));
    const nStops = Math.min(7, ctx.n(3 + ctx.diff));
    const stops = ids.slice(0, nStops).map((d) => ({ d, kind: U.weighted(['normal', 'prio', 'fragile'], (k) => ({ normal: 3, prio: 1 + ctx.diff * 0.5, fragile: 1 + ctx.diff * 0.4 }[k])) }));
    const station = U.pick(ids.filter((k) => !stops.some((x) => x.d === k)).concat(ids)).toString();
    const jam = new Set(U.shuffle(ids).slice(0, 1 + ctx.diff));
    const km = (a, b) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]) / 28;
    const legMin = (a, b) => km(a, b) * 3.2 * (jam.has(b) ? 1.9 : 1);
    // tournée de référence (plus proche voisin) pour calibrer carburant et délais
    let cur = depot, left = stops.map((x) => x.d), refKm = 0, refMin = 0;
    while (left.length) { left.sort((a, b) => km(cur, a) - km(cur, b)); const nx = left.shift(); refKm += km(cur, nx); refMin += legMin(cur, nx); cur = nx; }
    const fuelPerKm = 100 / (refKm * (1.12 + (ctx.aid - 1)) * (ctx.diff === 3 ? 0.97 : 1));
    stops.forEach((x) => { if (x.kind === 'prio') x.deadline = Math.round((legMin(depot, x.d) + refMin * 0.45) * ctx.aid * (1.25 - ctx.diff * 0.07)); });
    let route = [];
    const plan = () => {
      let t = 0, fuel = 100, at = depot, refills = 0;
      const legs = route.map((d) => {
        const k = km(at, d), m = legMin(at, d);
        t += m; fuel -= k * fuelPerKm;
        const stop = stops.find((x) => x.d === d);
        let note = '';
        if (d === station && !stop) { t += 15; fuel = 100; refills++; note = 'Plein d\'essence (+15 min)'; }
        if (stop && stop.kind === 'prio') note = t <= stop.deadline ? `Priorité OK (${Math.round(stop.deadline)} min)` : `RETARD : limite ${Math.round(stop.deadline)} min`;
        const leg = { d, k, m, t, fuel, stop, note, late: stop && stop.kind === 'prio' && t > stop.deadline, dry: fuel < 0 };
        at = d;
        return leg;
      });
      return { legs, t, fuel, refills };
    };
    const pt = (d) => NODES[d];
    const draw = (tm) => {
      const p = plan();
      const svgNodes = Object.keys(NODES).map((d) => {
        const [x, y] = pt(d); const stop = stops.find((s) => s.d === d); const inR = route.indexOf(d);
        const cls = d === depot ? 'depot' : stop ? 'stop ' + stop.kind : d === station ? 'station' : 'idle';
        return `<g class="tn ${cls} ${inR >= 0 ? 'done' : ''}" data-d="${d}"><circle cx="${x}" cy="${y}" r="${stop || d === station || d === depot ? 15 : 7}"/>
          ${inR >= 0 ? `<text x="${x}" y="${y + 4}" class="tn-n">${inR + 1}</text>` : ''}
          <text x="${x}" y="${y + 30}" class="tn-l">${D.DISTRICTS.find((z) => z.id === d).name}${d === station ? ' ⛽' : ''}</text>
          ${jam.has(d) ? `<circle cx="${x}" cy="${y}" r="20" class="tn-jam"/>` : ''}</g>`;
      }).join('');
      const path = [depot, ...route].map((d) => pt(d).join(',')).join(' ');
      stage.querySelector('.tmap').innerHTML = `<svg viewBox="0 0 480 290"><polyline points="${path}" class="troute"/>${svgNodes}</svg>`;
      const fuelEnd = Math.max(0, p.fuel);
      stage.querySelector('.tplan').innerHTML = `<div class="row-sb"><span class="eyebrow">Feuille de route</span><span class="num sm">${route.length}/${stops.length} arrêts</span></div>
        <div class="tlegs">${p.legs.length ? p.legs.map((l, i) => `<div class="tleg ${l.late || l.dry ? 'bad' : ''}"><b>${i + 1}. ${D.DISTRICTS.find((z) => z.id === l.d).name}</b><small class="num">${U.num1(l.k)} km · ${Math.round(l.m)} min · cumul ${Math.round(l.t)} min · réservoir ${Math.max(0, Math.round(l.fuel))} %</small>${l.dry ? '<small class="neg">Panne sèche !</small>' : l.note ? `<small class="${l.late ? 'neg' : 'pos'}">${l.note}</small>` : ''}</div>`).join('') : '<p class="muted sm">Cliquez sur les arrêts dans l\'ordre de votre choix.</p>'}</div>
        <div class="meter"><div class="row-sb"><span>Carburant à l'arrivée</span><b>${Math.round(fuelEnd)} %</b></div>${bar(fuelEnd / 100, fuelEnd < 15 ? '#F05D68' : '#36C98F')}</div>`;
    };
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Planifiez la tournée · départ des Docks</span><span class="chips">${pill('Prioritaire : délai', '#F05D68')}${pill('Fragile : dépose délicate', '#E8792F')}${pill('Embouteillé : ×1,9 temps', '#8154D8')}${pill('Station : plein', '#36C98F')}</span></div>
      <div class="mg-t"></div>
      <div class="tour"><div class="tmap"></div><div class="tplan"></div></div>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn sm ghost t-undo">${ico('minus')}Retirer le dernier</button><button class="btn sm ghost t-clear">Effacer</button><button class="btn primary t-go">${ico('truck')}Partir en tournée</button></div></div>`;
    let planning = true;
    const tm = timer(ctx, stage.querySelector('.mg-t'), (30 + nStops * 4) * ctx.aid, () => { if (planning) go(); }, '#389BFF');
    ctx.on(stage.querySelector('.tmap'), 'click', (e) => {
      const g = e.target.closest('[data-d]'); if (!g || !planning) return;
      const d = g.dataset.d;
      if (d === depot) return;
      const isStop = stops.some((x) => x.d === d);
      if (isStop && route.includes(d)) return;
      if (!isStop && d !== station) return;
      if (d === station && route[route.length - 1] === station) return;
      route.push(d); draw();
    });
    ctx.on(stage.querySelector('.t-undo'), 'click', () => { route.pop(); draw(); });
    ctx.on(stage.querySelector('.t-clear'), 'click', () => { route = []; draw(); });
    ctx.on(stage.querySelector('.t-go'), 'click', () => { if (route.some((d) => stops.some((x) => x.d === d))) go(); });
    draw();

    const go = () => {
      planning = false; tm.stopped = true;
      const p = plan();
      let i = 0, extra = 0, fuelCost = 0, broken = 0, delivered = 0, lateP = 0, stranded = false;
      const results = [];
      const step = () => {
        if (i >= p.legs.length || stranded) return finish();
        const l = p.legs[i];
        if (l.dry) { stranded = true; fuelCost += 25; return show(`<div class="mg-verdict ko">${ico('alert')}</div><h3>Panne sèche</h3><p class="muted">La dépanneuse vous ramène (25 € à vos frais). Les arrêts restants sont perdus.</p>`, finish, 1800); }
        if (l.d === station && !l.stop) fuelCost += 9;
        const arrive = () => {
          if (!l.stop) { i++; return step(); }
          const late = l.stop.kind === 'prio' && l.t + extra > l.stop.deadline;
          const fin = (ok) => { if (!ok) broken++; delivered++; if (late) lateP++; results.push({ ok, late }); i++; step(); };
          if (l.stop.kind === 'fragile') {
            stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#E8792F">${ico('pkg')}</span><div><span class="eyebrow">Arrêt ${i + 1} · ${D.DISTRICTS.find((z) => z.id === l.d).name}</span><h3>Colis fragile : dépose délicate</h3></div></div><div class="mg-prec"></div></div>`;
            precision(ctx, stage.querySelector('.mg-prec'), { zone: (0.24 - ctx.diff * 0.035) * ctx.aid, speed: 0.85 + ctx.diff * 0.35, label: 'Déposer', icon: 'pkg' }, (hit) => fin(hit));
          } else show(`<div class="mg-verdict ${late ? 'ko' : 'ok'}">${ico(late ? 'clock' : 'check')}</div><h3>${D.DISTRICTS.find((z) => z.id === l.d).name}</h3><p class="muted">${late ? 'Colis prioritaire livré en retard' : 'Colis livré'}</p>`, () => fin(true), 700);
        };
        // trajet + imprévu éventuel
        stage.innerHTML = `<div class="mg-step center"><div class="ride"><span class="ride-ico">${ico('truck')}</span></div><p class="muted">Vers ${D.DISTRICTS.find((z) => z.id === l.d).name} · ${U.num1(l.k)} km</p></div>`;
        ctx.after(() => {
          if (Math.random() < 0.16 * ctx.events * (jam.has(l.d) ? 1.6 : 1)) {
            const ev = U.pick(MG.h.DELIVERY_EVENTS);
            stage.innerHTML = `<div class="mg-step"><div class="mg-alert">${ico('alert')}<div><b>${ev.t}</b><span>${ev.d}</span></div></div><div class="mg-opts two">${ev.a.map(([label], k) => `<button class="mg-opt" data-k="${k}"><b>${label}</b></button>`).join('')}</div></div>`;
            stage.querySelectorAll('.mg-opt').forEach((b) => ctx.on(b, 'click', () => {
              let eff = ev.a[+b.dataset.k][1];
              if (eff.gamble) eff = Math.random() < eff.gamble[0] ? eff.gamble[1] : eff.gamble[2];
              extra += eff.min || 0; fuelCost += eff.fine || 0;
              if (eff.fragile && l.stop && l.stop.kind === 'fragile' && Math.random() < eff.fragile) { broken++; delivered++; results.push({ ok: false }); i++; return step(); }
              arrive();
            }));
          } else arrive();
        }, 650);
      };
      const show = (html, next, ms) => { stage.innerHTML = `<div class="mg-step center">${html}</div>`; ctx.after(next, ms); };
      const finish = () => {
        const total = stops.length;
        const prios = stops.filter((x) => x.kind === 'prio').length;
        const fragiles = stops.filter((x) => x.kind === 'fragile').length;
        const actualKm = p.legs.filter((l, k) => !stranded || k < i).reduce((a, l) => a + l.k, 0);
        const eff = U.clamp(refKm / Math.max(0.1, actualKm), 0, 1);
        const delivFrac = delivered / total;
        const prioFrac = prios ? (prios - lateP - (total - delivered > 0 ? stops.filter((x) => x.kind === 'prio' && !route.slice(0, i).includes(x.d)).length : 0)) / prios : 1;
        const fragFrac = fragiles ? U.clamp((fragiles - broken) / fragiles, 0, 1) : 1;
        const score = delivFrac * 0.5 + U.clamp(prioFrac, 0, 1) * 0.25 + fragFrac * 0.15 + eff * 0.1;
        const timeUsed = p.t + extra;
        const fuelLeft = stranded ? 0 : U.clamp(p.legs.length ? p.legs[p.legs.length - 1].fuel / 100 : 1, 0, 1);
        done({ score: delivFrac === 0 ? 0 : score, speed: U.clamp(1.4 - timeUsed / (refMin * 1.1), 0, 1), tip: score, fuelLeft, prioOk: lateP === 0 && prioFrac >= 1,
          errors: lateP + broken + (total - delivered), damage: fuelCost + broken * 12 * ctx.diff, minutes: timeUsed + 15, fail: delivered === 0,
          metrics: { Livraisons: delivFrac, 'Priorités à l\'heure': U.clamp(prioFrac, 0, 1), 'Colis intacts': fragFrac, 'Itinéraire optimal': eff },
          notes: [`${delivered}/${total} arrêts`, `${U.num1(actualKm)} km (référence ${U.num1(refKm)})`, `Carburant restant ${Math.round(fuelLeft * 100)} %`, stranded ? 'Panne sèche' : `${broken} colis abîmé(s)`] });
      };
      step();
    };
  };

  /* =====================================================================
     CHAUFFEUR — CONDUITE VIP AU RÉGULATEUR (limites, radars, confort)
     ===================================================================== */
  G.chauffeur_vip = function (stage, ctx, done) {
    const nSeg = ctx.n(6 + ctx.diff * 2);
    const LIMITS = [30, 50, 50, 70, 90, 110];
    const segs = Array.from({ length: nSeg }, (_, i) => ({ lim: i === 0 ? 50 : U.pick(LIMITS), len: U.rfloat(0.6, 1.2), radar: Math.random() < 0.2 + ctx.diff * 0.08, hazard: Math.random() < 0.18 + ctx.diff * 0.07 ? U.rfloat(0.3, 0.8) : null }));
    const totalLen = U.sum(segs, (x) => x.len);
    const SCALE = 1 / 400; // km parcourus par (km/h · s) : un segment dure quelques secondes
    const ideal = U.sum(segs, (x) => x.len / x.lim) / SCALE; // secondes à vitesse limite
    const limitT = ideal * 1.3 * ctx.aid;
    let speed = 0, dist = 0, comfort = 100, flashes = 0, hazardsBad = 0, hazardsOk = 0, t = 0, up = false, down = false, over = false, segI = 0, segPos = 0;
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Maintenez ↑ pour accélérer, ↓ pour freiner. Respectez la limite, freinez avant les dangers, en douceur.</span><span class="num" id="vip-t"></span></div>
      <div class="vip">
        <div class="gauge"><div class="g-speed num">0</div><small>km/h</small><div class="g-sign"><b>50</b></div><div class="g-next"></div></div>
        <div class="vip-road"><div class="vr-track"></div><div class="vr-car">${ico('car')}</div><div class="vr-alert"></div></div>
        <div class="vip-side">
          <div class="meter"><div class="row-sb"><span>Confort du passager</span><b id="vip-c">100 %</b></div><div class="bar lg"><i id="vip-cb" style="width:100%;--c:#36C98F"></i></div></div>
          <div class="meter"><div class="row-sb"><span>Trajet</span><b id="vip-d">0 %</b></div><div class="bar lg"><i id="vip-db" style="width:0;--c:#D6A84F"></i></div></div>
          <div class="meter"><div class="row-sb"><span>Temps</span><b id="vip-tt"></b></div><div class="bar lg"><i id="vip-tb" style="width:100%;--c:#389BFF"></i></div></div>
          <div class="chips" id="vip-flags"></div>
        </div>
      </div>
      <div class="row" style="justify-content:center;gap:10px"><button class="btn lg hold" data-h="down">${ico('trendDown')}Freiner <span class="kbd">↓</span></button><button class="btn lg primary hold" data-h="up">${ico('trendUp')}Accélérer <span class="kbd">↑</span></button></div></div>`;
    const $ = (q) => stage.querySelector(q);
    stage.querySelectorAll('.hold').forEach((b) => {
      const k = b.dataset.h;
      ctx.on(b, 'pointerdown', () => { if (k === 'up') up = true; else down = true; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => ctx.on(b, ev, () => { if (k === 'up') up = false; else down = false; }));
    });
    ctx.on(document, 'keydown', (e) => { if (e.key === 'ArrowUp') { up = true; e.preventDefault(); } if (e.key === 'ArrowDown') { down = true; e.preventDefault(); } });
    ctx.on(document, 'keyup', (e) => { if (e.key === 'ArrowUp') up = false; if (e.key === 'ArrowDown') down = false; });
    let hazardShown = false, hazardDone = new Set();
    const end = () => {
      if (over) return; over = true;
      const arrived = dist >= totalLen;
      const onTime = arrived && t <= limitT;
      const c = comfort / 100;
      const score = arrived ? U.clamp(c * 0.5 + (onTime ? 0.3 : 0.3 * U.clamp(1 - (t - limitT) / limitT, 0, 1)) + U.clamp(1 - flashes * 0.25, 0, 1) * 0.2, 0, 1) : (dist / totalLen) * 0.4;
      done({ score, speed: arrived ? U.clamp(1 - t / limitT + 0.3, 0, 1) : 0, tip: c, comfort: c, flashes, errors: flashes + hazardsBad, damage: flashes * 30, fail: !arrived && dist / totalLen < 0.5, minutes: 30 + t * 1.2,
        metrics: { 'Confort': c, 'Ponctualité': onTime ? 1 : arrived ? U.clamp(1 - (t - limitT) / limitT, 0, 1) : 0, 'Code de la route': U.clamp(1 - flashes * 0.25, 0, 1), 'Dangers anticipés': hazardsOk + hazardsBad ? hazardsOk / (hazardsOk + hazardsBad) : 1 },
        notes: [`${flashes} flash(s) radar`, `${hazardsOk}/${hazardsOk + hazardsBad} dangers bien anticipés`, arrived ? `Arrivée en ${Math.round(t)} s (objectif ${Math.round(limitT)} s)` : 'Trajet non terminé'] });
    };
    ctx.loop((dt) => {
      if (over) return false;
      t += dt;
      const seg = segs[segI];
      const prev = speed;
      if (up) speed += 22 * dt; else if (down) speed -= 38 * dt; else speed -= 5 * dt;
      speed = U.clamp(speed, 0, 140);
      const acc = (speed - prev) / dt;
      if (Math.abs(acc) > 30) comfort -= 9 * dt; else if (Math.abs(acc) > 18) comfort -= 3 * dt;
      if (speed > seg.lim + 8) comfort -= 4 * dt;
      if (speed > seg.lim + 5 && seg.radar && !seg.flashed) { seg.flashed = true; flashes++; $('#vip-flags').insertAdjacentHTML('beforeend', pill(`Flashé à ${Math.round(speed)} km/h`, '#F05D68')); }
      comfort = U.clamp(comfort + (Math.abs(acc) < 6 && speed <= seg.lim + 3 ? 1.2 * dt : 0), 0, 100);
      dist += speed * SCALE * dt;
      segPos += speed * SCALE * dt;
      // danger
      const al = $('.vr-alert');
      if (seg.hazard !== null && !hazardDone.has(segI)) {
        const at = seg.hazard * seg.len;
        if (segPos > at - 0.25 && !hazardShown) { hazardShown = true; al.className = 'vr-alert live'; al.innerHTML = `${ico('alert')} ${U.pick(['Piéton', 'Travaux', 'Animal', 'Livreur arrêté'])} ! Passez sous 25 km/h`; }
        if (segPos >= at) { hazardDone.add(segI); hazardShown = false; if (speed > 25) { hazardsBad++; comfort -= 22; al.className = 'vr-alert ko'; al.innerHTML = `${ico('x')} Freinage d'urgence !`; } else { hazardsOk++; al.className = 'vr-alert ok'; al.innerHTML = `${ico('check')} Bien anticipé`; } ctx.after(() => { if (!hazardShown) al.className = 'vr-alert'; }, 900); }
      }
      if (segPos >= seg.len) { segPos -= seg.len; segI++; if (segI >= segs.length) { dist = totalLen; return end(); } }
      const nseg = segs[Math.min(segI, segs.length - 1)];
      $('.g-speed').textContent = Math.round(speed);
      $('.g-speed').className = 'g-speed num ' + (speed > nseg.lim + 5 ? 'neg' : speed >= nseg.lim - 12 ? 'pos' : '');
      $('.g-sign b').textContent = nseg.lim;
      const nx = segs[segI + 1];
      $('.g-next').innerHTML = nx ? `Ensuite : ${nx.lim} km/h${nx.radar ? ` ${ico('camera')}` : ''}` : 'Arrivée';
      $('.vr-track').style.backgroundPositionY = (dist * 4000) % 80 + 'px';
      $('.vr-car').classList.toggle('radar', !!nseg.radar);
      $('#vip-c').textContent = Math.round(comfort) + ' %';
      $('#vip-cb').style.width = comfort + '%'; $('#vip-cb').style.setProperty('--c', comfort > 70 ? '#36C98F' : comfort > 40 ? '#D6A84F' : '#F05D68');
      $('#vip-d').textContent = Math.round((dist / totalLen) * 100) + ' %'; $('#vip-db').style.width = (dist / totalLen) * 100 + '%';
      $('#vip-tt').textContent = `${Math.max(0, Math.round(limitT - t))} s`; $('#vip-tb').style.width = U.clamp((1 - t / limitT) * 100, 0, 100) + '%';
      $('#vip-t').textContent = nseg.radar ? 'Zone radar' : '';
      if (t > limitT * 1.6) return end();
    });
  };

  /* =====================================================================
     MANUTENTIONNAIRE — CHARGEMENT DE CAMION (formes, rotation, contraintes)
     ===================================================================== */
  const SHAPES = [[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [1, 3], [3, 2]];
  G.manutention_chargement = function (stage, ctx, done) {
    const W = 8, H = 4, DOOR = W - 2;
    const cap = W * H;
    const goal = cap * (0.78 + ctx.diff * 0.06) * Math.min(1.15, ctx.vol);
    const items = [];
    let area = 0;
    while (area < goal) {
      const sh = U.weighted(SHAPES, (x) => (x[0] * x[1] >= 4 ? 0.5 + ctx.diff * 0.4 : 1.5));
      if (area + sh[0] * sh[1] > cap * 0.97) break;
      const tag = Math.random() < 0.18 + ctx.diff * 0.07 ? U.pick(['urgent', 'lourd']) : null;
      items.push({ w: sh[0], h: sh[1], tag, id: items.length });
      area += sh[0] * sh[1];
    }
    const grid = Array.from({ length: H }, () => Array(W).fill(null));
    const placed = [];
    let queue = items.slice(), rot = false, hover = null, violations = 0, dropped = 0, over = false;
    const cur = () => queue[0];
    const dims = (it) => (rot ? [it.h, it.w] : [it.w, it.h]);
    const fits = (x, y, it) => { const [w, h] = dims(it); if (x + w > W || y + h > H) return false; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j][i] !== null) return false; return true; };
    const rule = (x, y, it) => { const [w, h] = dims(it); if (it.tag === 'urgent') return x + w - 1 >= DOOR; if (it.tag === 'lourd') return y + h === H; return true; };
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Placez chaque colis (clic) · R pour pivoter · les urgents près des portes, les lourds au sol</span><span class="num" id="pk-c"></span></div><div class="mg-t"></div>
      <div class="pack"><div class="pk-queue"></div><div class="pk-truck"><div class="pk-grid" style="--w:${W};--h:${H}"></div><div class="pk-door">Portes</div></div></div>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn sm pk-rot">${ico('upgrades')}Pivoter <span class="kbd">R</span></button><button class="btn sm ghost pk-skip">Mettre de côté</button><button class="btn sm ghost pk-undo">Défaire</button><button class="btn sm danger pk-drop">Laisser sur le quai</button></div></div>`;
    const gEl = stage.querySelector('.pk-grid'), qEl = stage.querySelector('.pk-queue'), cEl = stage.querySelector('#pk-c');
    const shapeHtml = (it, w, h) => `<span class="pk-shape" style="--w:${w};--h:${h}">${Array.from({ length: w * h }, () => '<i></i>').join('')}</span>`;
    const draw = () => {
      let html = '';
      const it = cur();
      const [w, h] = it ? dims(it) : [0, 0];
      const okHere = it && hover && fits(hover[0], hover[1], it);
      const ruleHere = it && hover && rule(hover[0], hover[1], it);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const cell = grid[y][x];
        const inPrev = it && hover && x >= hover[0] && x < hover[0] + w && y >= hover[1] && y < hover[1] + h;
        const p = cell !== null ? placed.find((q) => q.id === cell) : null;
        html += `<div class="pk-cell ${x >= DOOR ? 'door' : ''} ${p ? 'full t-' + (p.tag || 'n') + (p.bad ? ' bad' : '') : ''} ${inPrev ? (okHere ? (ruleHere ? 'prev ok' : 'prev warn') : 'prev ko') : ''}" data-x="${x}" data-y="${y}"></div>`;
      }
      gEl.innerHTML = html;
      qEl.innerHTML = queue.slice(0, 4).map((q, k) => { const [qw, qh] = k === 0 ? dims(q) : [q.w, q.h]; return `<div class="pk-item ${k === 0 ? 'cur' : ''}">${shapeHtml(q, qw, qh)}<small>${qw}×${qh}${q.tag ? ` · <b class="${q.tag === 'urgent' ? 'neg' : 'gold'}">${q.tag}</b>` : ''}</small></div>`; }).join('') || '<div class="pk-item">Quai vide</div>';
      const fill = U.sum(placed, (q) => q.w * q.h) / cap;
      cEl.innerHTML = `Remplissage ${Math.round(fill * 100)} % · ${placed.length}/${items.length} colis${violations ? ` · <span class="neg">${violations} mal placé(s)</span>` : ''}`;
    };
    const end = () => {
      if (over) return; over = true; tm.stopped = true;
      const fill = U.sum(placed, (q) => q.w * q.h) / cap;
      const placedFrac = placed.length / items.length;
      const rules = placed.length ? 1 - violations / placed.length : 0;
      done({ score: placedFrac * 0.5 + U.clamp(fill / 0.9, 0, 1) * 0.3 + rules * 0.2 * placedFrac, speed: queue.length ? 0 : tm.left / tm.total, tip: rules, fill, errors: violations + dropped, damage: dropped * 4,
        metrics: { 'Colis chargés': placedFrac, Remplissage: fill, 'Consignes respectées': rules }, notes: [`${placed.length}/${items.length} colis chargés`, `Remplissage ${Math.round(fill * 100)} %`, `${violations} consigne(s) non respectée(s)`, `${dropped} laissé(s) sur le quai`] });
    };
    const tm = timer(ctx, stage.querySelector('.mg-t'), (40 + items.length * 2.5) * ctx.aid, end, '#90a4ae');
    ctx.on(gEl, 'mousemove', (e) => { const c = e.target.closest('[data-x]'); if (!c) return; const h2 = [+c.dataset.x, +c.dataset.y]; if (!hover || h2[0] !== hover[0] || h2[1] !== hover[1]) { hover = h2; draw(); } });
    ctx.on(gEl, 'mouseleave', () => { hover = null; draw(); });
    ctx.on(gEl, 'click', (e) => {
      const c = e.target.closest('[data-x]'); const it = cur(); if (!c || !it || over) return;
      const x = +c.dataset.x, y = +c.dataset.y;
      if (!fits(x, y, it)) return;
      const [w, h] = dims(it);
      const bad = !rule(x, y, it);
      if (bad) violations++;
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = it.id;
      placed.push(Object.assign({}, it, { x, y, pw: w, ph: h, bad }));
      queue.shift(); rot = false; draw();
      if (!queue.length) end();
    });
    const rotate = () => { rot = !rot; draw(); };
    ctx.on(stage.querySelector('.pk-rot'), 'click', rotate);
    ctx.on(document, 'keydown', (e) => { if (e.key === 'r' || e.key === 'R') rotate(); });
    ctx.on(stage.querySelector('.pk-skip'), 'click', () => { if (queue.length > 1) { queue.push(queue.shift()); rot = false; draw(); } });
    ctx.on(stage.querySelector('.pk-undo'), 'click', () => {
      const p = placed.pop(); if (!p) return;
      for (let j = p.y; j < p.y + p.ph; j++) for (let i = p.x; i < p.x + p.pw; i++) grid[j][i] = null;
      if (p.bad) violations--;
      queue.unshift(items.find((q) => q.id === p.id)); tm.left -= 2; draw();
    });
    ctx.on(stage.querySelector('.pk-drop'), 'click', () => { if (!cur()) return; queue.shift(); dropped++; draw(); if (!queue.length) end(); });
    draw();
  };

  /* =====================================================================
     SERVEUR — RUSH AU BAR (recettes, livre de recettes, combos)
     ===================================================================== */
  const INGR = [['Rhum', 'cocktail', '#c77dff'], ['Vodka', 'sparkle', '#4cc9f0'], ['Citron', 'star', '#ffd166'], ['Menthe', 'wind', '#36C98F'], ['Sirop', 'gift', '#f4a261'], ['Tonic', 'cup', '#90a4ae']];
  const CNAMES = ['Mojito Sombre', 'Néon Mule', 'Docks Spritz', 'Brume du Port', 'Velours Noir', 'Comète', 'Dernier Métro', 'Orage d\'Été'];
  G.serveur_bar = function (stage, ctx, done) {
    const nRec = Math.min(6, 3 + ctx.diff);
    const len = ctx.diff >= 3 ? 4 : 3;
    const recipes = U.shuffle(CNAMES).slice(0, nRec).map((name) => ({ name, seq: Array.from({ length: len }, () => U.rint(0, INGR.length - 1)) }));
    const total = ctx.n(5 + 3 * ctx.diff);
    let served = 0, ok = 0, errors = 0, combo = 0, maxCombo = 0, spawned = 0, over = false, peeks = 0;
    const queue = [];
    let sel = 0, shaker = [];
    const book = () => recipes.map((r) => `<div class="recipe"><b>${r.name}</b><span>${r.seq.map((k) => `<i style="--c:${INGR[k][2]}">${ico(INGR[k][1])}${INGR[k][0]}</i>`).join('')}</span></div>`).join('');
    const memo = (3 + nRec * 1.6) * ctx.aid;
    stage.innerHTML = `<div class="mg-step"><span class="eyebrow">Mémorisez la carte des cocktails (l'ordre des ingrédients compte)</span><div class="mg-t"></div><div class="recipes">${book()}</div></div>`;
    timer(ctx, stage.querySelector('.mg-t'), memo, () => start(), '#c77dff');
    const start = () => {
      stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Choisissez un client, composez dans l'ordre, servez</span><span class="combo">Combo ×<b>0</b></span></div>
        <div class="bar-q"></div>
        <div class="shaker"><div class="sh-seq"></div><div class="row" style="gap:6px"><button class="btn sm ghost sh-book">${ico('journal')}Carte (3 s, coûte de la patience)</button><button class="btn sm ghost sh-clear">Vider</button><button class="btn primary sh-serve">${ico('check')}Servir</button></div></div>
        <div class="menu">${INGR.map((g, k) => `<button class="mg-opt ingr" data-k="${k}" style="--c:${g[2]}">${ico(g[1])}<b>${g[0]}</b><span class="kbd">${k + 1}</span></button>`).join('')}</div>
        <div class="peek"></div></div>`;
      const qEl = stage.querySelector('.bar-q'), sEl = stage.querySelector('.sh-seq'), cEl = stage.querySelector('.combo b'), pEl = stage.querySelector('.peek');
      const spawn = () => { if (spawned >= total || queue.length >= 3) return; spawned++; queue.push({ r: U.pick(recipes), pat: (16 + 3 * len) * ctx.aid - ctx.diff * 2, max: (16 + 3 * len) * ctx.aid - ctx.diff * 2 }); draw(); };
      const draw = () => {
        if (sel >= queue.length) sel = 0;
        qEl.innerHTML = queue.length ? queue.map((c, k) => `<button class="tbl-card ${k === sel ? 'sel' : ''}" data-c="${k}"><div class="row-sb"><b>${c.r.name}</b></div>${bar(c.pat / c.max, c.pat / c.max < 0.3 ? '#F05D68' : '#c77dff')}</button>`).join('') : '<span class="muted sm">Personne au comptoir…</span>';
        sEl.innerHTML = shaker.length ? shaker.map((k) => `<i style="--c:${INGR[k][2]}">${ico(INGR[k][1])}${INGR[k][0]}</i>`).join('') : '<span class="muted sm">Shaker vide</span>';
        cEl.textContent = combo; cEl.parentElement.classList.toggle('hot', combo >= 3);
      };
      const serve = () => {
        const c = queue[sel]; if (!c || !shaker.length) return;
        const good = shaker.length === c.r.seq.length && shaker.every((k, i) => k === c.r.seq[i]);
        served++; if (good) { ok++; combo++; maxCombo = Math.max(maxCombo, combo); } else { errors++; combo = 0; }
        c.left = c.pat / c.max; queue.splice(sel, 1); shaker = []; draw();
        if (served >= total) end(); else ctx.after(spawn, 400);
      };
      ctx.on(qEl, 'click', (e) => { const b = e.target.closest('[data-c]'); if (b) { sel = +b.dataset.c; draw(); } });
      stage.querySelectorAll('.ingr').forEach((b) => ctx.on(b, 'click', () => { if (shaker.length < 5) { shaker.push(+b.dataset.k); draw(); } }));
      ctx.on(document, 'keydown', (e) => { const k = +e.key - 1; if (k >= 0 && k < INGR.length) { if (shaker.length < 5) { shaker.push(k); draw(); } } if (e.key === 'Enter') serve(); });
      ctx.on(stage.querySelector('.sh-clear'), 'click', () => { shaker = []; draw(); });
      ctx.on(stage.querySelector('.sh-serve'), 'click', serve);
      ctx.on(stage.querySelector('.sh-book'), 'click', () => { peeks++; queue.forEach((c) => (c.pat -= 3)); combo = 0; pEl.innerHTML = `<div class="recipes small">${book()}</div>`; ctx.after(() => (pEl.innerHTML = ''), 3000); draw(); });
      ctx.every(spawn, Math.max(1600, 3600 - ctx.diff * 600));
      spawn(); spawn();
      ctx.loop((dt) => {
        if (over) return false;
        let gone = false;
        queue.forEach((c) => (c.pat -= dt));
        for (let k = queue.length - 1; k >= 0; k--) if (queue[k].pat <= 0) { queue.splice(k, 1); served++; errors++; combo = 0; gone = true; }
        qEl.querySelectorAll('[data-c]').forEach((el) => { const c = queue[+el.dataset.c]; const f = el.querySelector('.bar i'); if (c && f) { f.style.width = U.clamp((c.pat / c.max) * 100, 0, 100) + '%'; } });
        if (gone) { draw(); if (served >= total) end(); }
      });
    };
    const end = () => {
      if (over) return; over = true;
      const acc = ok / Math.max(1, total);
      done({ score: acc, speed: acc * 0.6 + Math.min(1, maxCombo / 6) * 0.4, tip: Math.min(1, acc * (0.75 + 0.06 * maxCombo)), combo: maxCombo, errors, minutes: UW.Jobs.estMinutes(ctx.o),
        metrics: { 'Cocktails réussis': acc, 'Meilleur combo': Math.min(1, maxCombo / total), 'Mémoire (sans carte)': U.clamp(1 - peeks * 0.2, 0, 1) }, notes: [`${ok}/${total} cocktails parfaits`, `Combo max ×${maxCombo}`, `${peeks} coup(s) d'œil à la carte`] });
    };
  };

  /* =====================================================================
     OUVRIER — DOSAGE DU BÉTON (lecture de fiche, proportions)
     ===================================================================== */
  G.ouvrier_beton = function (stage, ctx, done) {
    const batches = ctx.n(3 + ctx.diff);
    const precs = [];
    let b = 0;
    const next = () => {
      if (b >= batches) {
        const p = avg(precs);
        return done({ score: U.clamp((p - 0.4) / 0.6, 0, 1), precision: p, speed: p, tip: p, errors: precs.filter((x) => x < 0.85).length, damage: precs.filter((x) => x < 0.6).length * 8 * ctx.diff, minutes: UW.Jobs.estMinutes(ctx.o),
          metrics: { 'Précision du dosage': p, 'Gâchées conformes': precs.filter((x) => x >= 0.85).length / batches }, notes: precs.map((x, i) => `Gâchée ${i + 1} : ${Math.round(x * 100)} %`) });
      }
      const ratio = U.pick([[1, 2, 0.5], [1, 3, 0.6], [1, 2.5, 0.5], [2, 5, 1], [1, 1.5, 0.4]]);
      const vol = U.pick([6, 7, 8, 9, 10, 12]);
      const hot = ctx.diff >= 2 && Math.random() < 0.45;
      const sum = ratio[0] + ratio[1] + ratio[2];
      const target = [vol * ratio[0] / sum, vol * ratio[1] / sum, vol * ratio[2] / sum * (hot ? 1.1 : 1)];
      const vals = [0, 0, 0];
      const names = [['Ciment', '#8993A5'], ['Sable', '#D6A84F'], ['Eau', '#389BFF']];
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:#E8792F">${ico('receipt')}</span><div><span class="eyebrow">Gâchée ${b + 1} / ${batches} · fiche technique</span>
          <h3>${vol} seaux au total · dosage ${ratio.map((x) => U.num1(x)).join(' : ')}</h3><p class="sm muted" style="margin:0">Ciment : sable : eau${hot ? ' · <b class="neg">canicule : ajoutez 10 % d\'eau</b>' : ''}</p></div></div>
        <div class="mg-t"></div>
        <div class="dose">${names.map(([n, c], k) => `<label class="dose-row"><span>${n}</span><input type="range" min="0" max="${Math.ceil(vol)}" step="0.1" value="0" data-k="${k}" style="accent-color:${c}"><b class="num" id="dv${k}">0,0</b></label>`).join('')}</div>
        <div class="row" style="justify-content:flex-end"><button class="btn primary d-go">${ico('check')}Couler la gâchée</button></div></div>`;
      stage.querySelectorAll('input[type=range]').forEach((r) => ctx.on(r, 'input', () => { vals[+r.dataset.k] = +r.value; stage.querySelector('#dv' + r.dataset.k).textContent = U.num1(+r.value); }));
      let doneB = false;
      const pour = () => {
        if (doneB) return; doneB = true; tm.stopped = true;
        const errs = vals.map((v, k) => Math.abs(v - target[k]) / Math.max(0.3, target[k]));
        const p = U.clamp(1 - avg(errs), 0, 1);
        precs.push(p); b++;
        stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ${p >= 0.85 ? 'ok' : 'ko'}">${ico(p >= 0.85 ? 'check' : 'alert')}</div><h3>${p >= 0.95 ? 'Béton parfait' : p >= 0.85 ? 'Conforme' : p >= 0.6 ? 'Médiocre' : 'Gâchée perdue'}</h3>
          <p class="muted num">Attendu ${target.map((x) => U.num1(x)).join(' / ')} · versé ${vals.map((x) => U.num1(x)).join(' / ')}</p></div>`;
        ctx.after(next, 1500);
      };
      ctx.on(stage.querySelector('.d-go'), 'click', pour);
      const tm = timer(ctx, stage.querySelector('.mg-t'), (17 - ctx.diff * 2) * ctx.aid, pour, '#E8792F');
    };
    next();
  };

  /* =====================================================================
     NETTOYEUR — TRI APRÈS LA FÊTE (tapis roulant, objets perdus)
     ===================================================================== */
  const BINS = [['Verre', 'cocktail', '#36C98F'], ['Plastique', 'cup', '#389BFF'], ['Déchets', 'receipt', '#8993A5'], ['Objets trouvés', 'key', '#D6A84F']];
  const TRASH = [['Bouteille', 0], ['Verre à pied', 0], ['Gobelet', 1], ['Bouteille d\'eau', 1], ['Paille', 1], ['Serviette', 2], ['Mégots', 2], ['Restes', 2], ['Portefeuille', 3], ['Téléphone', 3], ['Clés', 3]];
  G.nettoyeur_tri = function (stage, ctx, done) {
    const total = ctx.n(12 + 6 * ctx.diff);
    let spawned = 0, ok = 0, errors = 0, missed = 0, lost = 0, lostOk = 0, over = false;
    const belt = [];
    stage.innerHTML = `<div class="mg-step"><div class="row-sb"><span class="eyebrow">Triez l'objet dans la zone de tri (encadrée) · touches 1 à 4</span><span class="num" id="tr-c"></span></div>
      <div class="belt"><div class="belt-zone"></div><div class="belt-items"></div></div>
      <div class="mg-opts four">${BINS.map(([n, ic, c], k) => `<button class="mg-opt bin" data-k="${k}" style="--c:${c}">${ico(ic)}<b>${n}</b><span class="kbd">${k + 1}</span></button>`).join('')}</div></div>`;
    const bEl = stage.querySelector('.belt-items'), cEl = stage.querySelector('#tr-c');
    const W = 100, ZONE = [70, 92];
    const draw = () => {
      bEl.innerHTML = belt.map((it) => `<span class="bitem ${it.x >= ZONE[0] && it.x <= ZONE[1] ? 'in' : ''} ${it.t[1] === 3 ? 'lost' : ''}" style="left:${it.x}%">${ico(BINS[it.t[1]][1])}<small>${it.t[0]}</small></span>`).join('');
      cEl.innerHTML = `<span class="pos">${ok} ✓</span> · <span class="neg">${errors} ✗</span> · ${missed} raté(s) · ${spawned}/${total}`;
    };
    const sort = (k) => {
      if (over) return;
      const it = belt.filter((x) => x.x >= ZONE[0] - 4 && x.x <= ZONE[1]).sort((a, b) => b.x - a.x)[0];
      if (!it) return;
      belt.splice(belt.indexOf(it), 1);
      if (it.t[1] === k) { ok++; if (k === 3) lostOk++; } else errors++;
      draw(); check();
    };
    const check = () => { if (spawned >= total && !belt.length) end(); };
    stage.querySelectorAll('.bin').forEach((b) => ctx.on(b, 'click', () => sort(+b.dataset.k)));
    ctx.on(document, 'keydown', (e) => { const k = +e.key - 1; if (k >= 0 && k < 4) sort(k); });
    let acc = 0;
    ctx.loop((dt) => {
      if (over) return false;
      const speed = (11 + ctx.diff * 3 + (spawned / total) * 8) / ctx.aid;
      acc += dt;
      if (acc > Math.max(0.75, 1.9 - ctx.diff * 0.3) / ctx.aid * 1.1 && spawned < total) { acc = 0; spawned++; const t = Math.random() < 0.09 ? TRASH[U.rint(8, 10)] : TRASH[U.rint(0, 7)]; if (t[1] === 3) lost++; belt.push({ t, x: -6 }); }
      belt.forEach((it) => (it.x += speed * dt));
      for (let i = belt.length - 1; i >= 0; i--) if (belt[i].x > W) { missed++; belt.splice(i, 1); }
      draw(); check();
    });
    const end = () => {
      if (over) return; over = true;
      const acc2 = ok / Math.max(1, total);
      done({ score: acc2, speed: U.clamp(1 - missed / total, 0, 1), tip: acc2, errors: errors + missed, lostOk: lost > 0 ? lostOk === lost : true, damage: (lost - lostOk) * 10,
        minutes: UW.Jobs.estMinutes(ctx.o), metrics: { 'Tri correct': acc2, 'Rien d\'oublié': U.clamp(1 - missed / total, 0, 1), 'Objets rendus': lost ? lostOk / lost : 1 },
        notes: [`${ok}/${total} bien triés`, `${missed} passé(s) sans tri`, lost ? `${lostOk}/${lost} objets perdus rendus` : 'Aucun objet perdu'] });
    };
    draw();
  };

  /* =====================================================================
     COMPOSANT — NÉGOCIATION (réutilisé par le vendeur B2B et les opportunités)
     cfg : { role:'sell'|'buy', item, list, reserve, patience, persona, interests[], who:{name,color,id}, rep, charisma }
     ===================================================================== */
  const PERSONAS = {
    dur: { name: 'Négociateur dur', step: 0.28, pat: -1, bluff: 0, hint: 'Il ne cède que par petites touches.' },
    presse: { name: 'Pressé', step: 0.55, pat: -2, bluff: 0.05, hint: 'Il veut conclure vite, quitte à céder.' },
    joueur: { name: 'Joueur', step: 0.4, pat: 0, bluff: 0.2, hint: 'Il adore le bluff… dans les deux sens.' },
    prudent: { name: 'Prudent', step: 0.35, pat: 1, bluff: -0.1, hint: 'Il veut des garanties avant tout.' },
  };
  const ARGS = { delais: ['Délais garantis', 'clock'], qualite: ['Qualité supérieure', 'star'], volume: ['Remise sur volume', 'pkg'], service: ['Service après-vente', 'shield'], image: ['Image de marque', 'crown'] };
  MG.PERSONAS = PERSONAS;
  MG.negotiate = function (stage, ctx, cfg, cb) {
    const P = PERSONAS[cfg.persona] || PERSONAS.dur;
    const sell = cfg.role === 'sell';
    let reserve = cfg.reserve; // plafond de l'acheteur (vente) ou plancher du vendeur (achat)
    let counter = sell ? reserve * 0.8 : cfg.list;
    let patience = U.clamp((cfg.patience || 5) + P.pat, 2, 8);
    const maxPat = patience;
    let rounds = 0, finished = false, usedArgs = new Set();
    const log = [];
    const lo = sell ? 0.6 : 0.4, hi = sell ? 1.25 : 1.1;
    let offer = Math.round(cfg.list * (sell ? 1 : 0.7));
    const fmt = (v) => U.money(v);
    const render = () => {
      stage.innerHTML = `<div class="mg-step"><div class="mg-brief"><span class="mg-ico" style="--c:${cfg.who.color || '#389BFF'}">${ico('handshake')}</span><div><span class="eyebrow">${sell ? 'Vous vendez' : 'Vous achetez'} · ${cfg.item}</span>
          <h3>${U.esc(cfg.who.name)} <span class="chip" style="--c:#8993A5">${P.name}</span></h3><p class="sm muted" style="margin:0">${P.hint} Centres d'intérêt : ${cfg.interests.map((k) => ARGS[k][0].toLowerCase()).join(', ')}.</p></div></div>
        <div class="nego">
          <div class="nego-l"><div class="meter"><div class="row-sb"><span>Patience</span><b>${patience} / ${maxPat}</b></div>${bar(patience / maxPat, patience <= 2 ? '#F05D68' : '#389BFF')}</div>
            <div class="nego-log">${log.map((l) => `<div class="nl ${l.who}"><small>${l.who === 'me' ? 'Vous' : U.esc(cfg.who.name.split(' ')[0])}</small><b class="num">${l.txt}</b></div>`).join('') || '<p class="muted sm">Faites une première proposition.</p>'}</div></div>
          <div class="nego-r">
            <div class="row-sb"><span class="eyebrow">Prix de référence ${fmt(cfg.list)}</span><b class="num gold" id="ng-v">${fmt(offer)}</b></div>
            <input type="range" id="ng-r" min="${Math.round(cfg.list * lo)}" max="${Math.round(cfg.list * hi)}" step="${Math.max(1, Math.round(cfg.list / 200))}" value="${offer}">
            <div class="mg-opts">${Object.keys(ARGS).filter((k) => !usedArgs.has(k)).slice(0, 3).map((k) => `<button class="mg-opt ng-arg" data-a="${k}">${ico(ARGS[k][1])}<b>${ARGS[k][0]}</b><small>Argument</small></button>`).join('')}</div>
            <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary ng-offer">${ico('handshake')}Proposer ${fmt(offer)}</button><button class="btn ng-take">Accepter ${fmt(counter)}</button><button class="btn blue ng-bluff">${ico('mask')}Bluffer</button><button class="btn ghost ng-leave">Rompre</button></div>
          </div></div></div>`;
      const r = stage.querySelector('#ng-r');
      ctx.on(r, 'input', () => { offer = +r.value; stage.querySelector('#ng-v').textContent = fmt(offer); stage.querySelector('.ng-offer').innerHTML = `${ico('handshake')}Proposer ${fmt(offer)}`; });
      ctx.on(stage.querySelector('.ng-offer'), 'click', () => propose(offer));
      ctx.on(stage.querySelector('.ng-take'), 'click', () => close(true, counter));
      ctx.on(stage.querySelector('.ng-leave'), 'click', () => close(false, 0));
      ctx.on(stage.querySelector('.ng-bluff'), 'click', () => {
        const p = 0.35 + (cfg.charisma || 0) * 0.04 + P.bluff;
        if (Math.random() < p) { reserve *= sell ? 1.08 : 0.93; counter = sell ? counter + (reserve - counter) * 0.3 : counter - (counter - reserve) * 0.3; log.push({ who: 'them', txt: 'Bon… je peux faire un effort.' }); }
        else { patience -= 2; log.push({ who: 'them', txt: 'Ne me prenez pas pour un idiot.' }); }
        rounds++; if (patience <= 0) return close(false, 0); render();
      });
      stage.querySelectorAll('.ng-arg').forEach((b) => ctx.on(b, 'click', () => {
        const k = b.dataset.a; usedArgs.add(k);
        if (cfg.interests.includes(k)) { reserve *= sell ? 1.05 : 0.95; patience = Math.min(maxPat, patience + 1); log.push({ who: 'them', txt: `${ARGS[k][0]} ? Intéressant.` }); }
        else { patience -= 1; log.push({ who: 'them', txt: 'Ça ne m\'intéresse pas.' }); }
        if (patience <= 0) return close(false, 0); render();
      }));
    };
    const propose = (v) => {
      rounds++;
      log.push({ who: 'me', txt: fmt(v) });
      const accept = sell ? v <= reserve || v <= counter * 1.02 : v >= reserve || v >= counter * 0.98;
      if (accept) return close(true, v);
      patience--;
      if (patience <= 0) { log.push({ who: 'them', txt: 'On en reste là.' }); return close(false, 0); }
      counter = sell ? counter + (reserve - counter) * P.step : counter - (counter - reserve) * P.step;
      log.push({ who: 'them', txt: `Je propose ${fmt(counter)}` });
      render();
    };
    const close = (deal, price) => {
      if (finished) return; finished = true;
      const ratio = deal ? (sell ? price / cfg.reserve : cfg.reserve / price) : 0;
      stage.innerHTML = `<div class="mg-step center"><div class="mg-verdict ${deal ? 'ok' : 'ko'}">${ico(deal ? 'handshake' : 'x')}</div><h3>${deal ? `Accord à ${fmt(price)}` : 'Pas d\'accord'}</h3><p class="muted">${deal ? (ratio >= 0.95 ? 'Vous avez tiré le maximum.' : ratio >= 0.85 ? 'Bonne affaire.' : 'Vous avez laissé de l\'argent sur la table.') : 'La négociation a échoué.'}</p></div>`;
      ctx.after(() => cb({ deal, price, ratio, rounds }), 1300);
    };
    render();
  };

  /* =====================================================================
     VENDEUR — NÉGOCIATION B2B
     ===================================================================== */
  G.vendeur_b2b = function (stage, ctx, done) {
    const deals = ctx.diff >= 2 ? 2 : 1;
    const res = [];
    let k = 0;
    const next = () => {
      if (k >= deals) {
        const ok = res.filter((r) => r.deal);
        const margin = ok.length ? avg(ok.map((r) => r.ratio)) : 0;
        const score = (ok.length / deals) * U.clamp((margin - 0.7) / 0.3, 0, 1);
        return done({ score, speed: ok.length / deals, tip: 0, margin, commission: U.sum(ok, (r) => r.price) * 0.008 / ctx.s.eco.pi, errors: deals - ok.length, minutes: UW.Jobs.estMinutes(ctx.o),
          metrics: { 'Contrats signés': ok.length / deals, 'Marge obtenue': U.clamp((margin - 0.7) / 0.3, 0, 1) }, notes: res.map((r, i) => (r.deal ? `Contrat ${i + 1} : ${U.money(r.price)} (${Math.round(r.ratio * 100)} % du plafond)` : `Contrat ${i + 1} : perdu`)) });
      }
      const list = Math.round(U.rfloat(2500, 7000) * ctx.diff * ctx.s.eco.pi / 50) * 50;
      const cfg = { role: 'sell', item: U.pick(['Lot de 40 ordinateurs', 'Contrat de maintenance annuel', 'Équipement de cuisine pro', 'Flotte de scooters', 'Mobilier de bureaux']), list,
        reserve: list * U.rfloat(0.82, 1.08) * (1 + ctx.rep * 0.0008), patience: 6 - ctx.diff, persona: U.pick(Object.keys(PERSONAS)), interests: U.shuffle(Object.keys(ARGS)).slice(0, 2),
        who: { name: `${U.pick(D.FIRST)} ${U.pick(D.LAST)}`, color: U.pick(['#389BFF', '#D6A84F', '#c77dff', '#36C98F']) }, charisma: ctx.s.player.skills.charisme };
      MG.negotiate(stage, ctx, cfg, (r) => { res.push(r); k++; next(); });
    };
    next();
  };
})(window.UW);
