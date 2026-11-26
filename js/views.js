/* UNDERWORLD — écrans et modales (présentation uniquement : la logique reste dans les systèmes) */
(function (UW) {
  const U = UW.U, D = UW.D;
  const V = (UW.Views = {});
  const UI = UW.UI, I = UW.Icons, Art = UW.Art;
  const ico = (n, c) => I.svg(n, c);
  const btn = (...a) => UI.btn(...a);
  const dd = (id) => D.DISTRICTS.find((d) => d.id === id);
  const cls = (v) => (v >= 0 ? 'pos' : 'neg');
  const chip = (t, color, icon) => `<span class="chip" style="${color ? `--c:${color}` : ''}">${icon ? ico(icon) : ''}${t}</span>`;
  const empty = (t, icon = 'info') => `<div class="empty">${ico(icon)}<span>${t}</span></div>`;
  const panel = (title, body, o = {}) => `<section class="panel ${o.cls || ''}">${title ? `<div class="panel-h"><h3>${title}</h3>${o.right || ''}</div>` : ''}<div class="panel-b">${body}</div></section>`;
  const meter = (label, val, v, max, color) => `<div class="meter"><div class="row-sb"><span>${label}</span><b>${val}</b></div>${UI.bar(v, max, color)}</div>`;
  const dColor = (d) => (d.color === '#f1faee' ? '#D6A84F' : d.color);
  const catArt = (cat) => Art.cls('cat-' + cat, { w: 640, h: 260, accent: D.CATS[cat].color, warm: 0.35, density: 0.6 });
  const frame = (n, size = 56) => `<div class="pt-frame" style="--c:${n.color}">${Art.portrait(n, size)}<span class="role">${ico(I.ROLE[n.role] || 'character')}</span></div>`;
  const reward = (r) => `<span class="reward">${ico('gift')}${UW.Prog.rewardText(r)}</span>`;
  const firstName = (n) => String(n).split(' ')[0];
  const me = (s) => ({ id: s.runId || 'me', color: '#D6A84F', role: 'gerant', traits: [] });

  /** En-tête de page cinématographique. */
  const hero = (key, eyebrow, title, sub, side = '', accent = '#389BFF', warm = 0.5) => `
    <header class="page-hero"><div class="art ${Art.page(key, accent, warm)}"></div>
      <div class="ph-in"><div><span class="eyebrow">${eyebrow}</span><h2 class="ph-title">${title}</h2>${sub ? `<p class="ph-sub">${sub}</p>` : ''}</div>${side ? `<div class="ph-side">${side}</div>` : ''}</div>
    </header>`;
  /** Carte média : illustration + contenu. */
  const mcard = (o) => `<article class="mcard ${o.act ? 'click' : ''} ${o.cls || ''}" ${o.act ? `data-act="${o.act}" data-args='${U.esc(JSON.stringify(o.args || []))}'` : ''} style="--c:${o.color || '#D6A84F'}">
      <div class="mc-media ${o.tall ? 'tall' : ''}"><div class="art ${o.art}"></div>
        <div class="mc-top"><div class="chips">${o.tl || ''}</div>${o.tr || ''}</div>
        <div class="mc-bottom">${o.icon ? `<span class="mc-ico">${ico(o.icon)}</span>` : ''}<div class="mc-title"><h4>${o.title}</h4>${o.sub ? `<small>${o.sub}</small>` : ''}</div></div>
      </div><div class="mc-body">${o.body || ''}</div></article>`;

  /* =================== TABLEAU DE BORD =================== */
  V.dashboard = function (s) {
    const p = s.player;
    const hist = s.hist.daily;
    const last = hist[hist.length - 1] || { inc: 0, exp: 0 };
    const monthNet = UW.Eco.net(s.ledger.month);
    const lb = UW.Rivals.leaderboard(s);
    const rank = UW.Rivals.rank(s);
    const nw = UW.Eco.netWorth(s);
    const m = UW.Missions.current(s);
    const ph = D.PHASES[s.eco.phase];
    const dt = U.date(s.day);

    const alerts = [];
    if (p.cash < 0) alerts.push(['--neg', 'alert', `Découvert depuis ${s.stats.daysNegative} j — saisie à 21 jours.`, 'finance']);
    if (p.heat > 60) alerts.push(['--neg', 'siren', `Chaleur ${Math.round(p.heat)} : descente de police possible.`, 'influence']);
    if (p.sp > 0) alerts.push(['--gold', 'medal', `${p.sp} point(s) de compétence à attribuer.`, 'character']);
    const closed = s.businesses.filter((b) => b.closed > 0);
    if (closed.length) alerts.push(['--heat', 'lock', `${closed.length} entreprise(s) fermée(s) temporairement.`, 'business']);
    const unstaffed = s.businesses.filter((b) => b.staff < UW.Biz.recStaff(b));
    if (unstaffed.length) alerts.push(['--heat', 'users', `${unstaffed.length} entreprise(s) en sous-effectif.`, 'business']);
    const lowLoy = s.npcs.filter((n) => n.hired && n.loyalty < 30);
    if (lowLoy.length) alerts.push(['--neg', 'mask', `${lowLoy.length} membre(s) du réseau au bord de la trahison.`, 'network']);
    if (s.missions.offers.length && s.missions.side.length < UW.Missions.MAX_ACTIVE) alerts.push(['--blue', 'missions', `${s.missions.offers.length} contrat(s) proposé(s) cette semaine.`, 'missions']);
    const vacant = s.properties.filter((pp) => !pp.rented && !pp.hostBiz && s.player.home !== pp.id);
    if (vacant.length) alerts.push(['--heat', 'key', `${vacant.length} bien(s) inoccupé(s) à louer.`, 'estate']);

    const range = hist.slice(-90);
    const mInc = s.ledger.month.inc, mExp = s.ledger.month.exp;
    const flowRows = [...Object.keys(UW.Eco.INC).filter((k) => mInc[k]).map((k) => `<tr><td>${UW.Eco.INC[k]}</td><td class="r pos">+${U.money(mInc[k])}</td></tr>`),
      ...Object.keys(UW.Eco.EXP).filter((k) => mExp[k]).map((k) => `<tr><td>${UW.Eco.EXP[k]}</td><td class="r neg">−${U.money(mExp[k])}</td></tr>`)].join('');
    const people = s.npcs.filter((n) => n.hired).sort((a, b) => b.skill - a.skill).slice(0, 4);
    const contacts = people.length ? people : s.npcs.filter((n) => n.met && !n.rival).slice(0, 4);
    const deals = s.listings.slice().sort((a, b) => UW.Estate.value(s, b) / UW.Estate.listingPrice(s, b) - UW.Estate.value(s, a) / UW.Estate.listingPrice(s, a)).slice(0, 3);
    const districts = UW.Rivals.unlockedDistricts(s).slice(0, 5);
    const mods = [...s.eco.mods.map((md) => `${md.label} · ${md.days} j`), ...s.districts.flatMap((d) => d.mods.map((md) => `${md.label} · ${dd(d.id).name} · ${md.days} j`))].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);

    const lead = !s.businesses.length
      ? `Vous avez <b>${U.money(p.cash)}</b> en poche et une ville entière à conquérir. Commencez par quelques petits boulots, puis ouvrez votre première affaire.`
      : `Votre empire pèse <b class="gold">${U.money(nw)}</b> — ${s.businesses.length} entreprise(s), ${s.properties.length} bien(s). Classé <b>n°${rank}</b> sur ${lb.length} organisations, en pleine phase <b style="color:${ph.color}">${ph.name.toLowerCase()}</b>.`;

    return `<div class="page">
    <section class="hero"><div class="art ${Art.hero()}"></div>
      <div class="hero-in">
        <div><span class="eyebrow">${D.CITY} · ${dt.weekday} ${dt.d} ${U.MONTHS[dt.m]} ${dt.y}</span>
          <h1>Bonsoir, <em>${U.esc(firstName(p.name))}</em>.</h1><p>${lead}</p>
          <div class="hero-cta">${s.businesses.length ? btn(`${ico('business')}Gérer mes affaires`, 'go', ['business'], 'primary lg') : btn(`${ico('plus')}Ouvrir ma première affaire`, 'newBizModal', [], 'primary lg')}${btn(`${ico('map')}Explorer la ville`, 'go', ['city'], 'lg')}</div>
        </div>
        <div class="hero-event">
          ${m ? `<span class="eyebrow">Chapitre ${s.missions.main + 1} / ${D.MAIN.length} · en cours</span><h3>${m.title}</h3><p class="sm muted">${m.desc}</p>
            ${meter(m.txt(s), Math.round(Math.min(1, m.prog(s)) * 100) + ' %', Math.min(1, m.prog(s)), 1, '#D6A84F')}<div style="margin-top:10px">${reward(m.reward)}</div>`
          : `<span class="eyebrow">Empire accompli</span><h3>Maître de ${D.CITY}</h3><p class="sm muted">Continuez à régner ou prenez votre retraite pour une New Game +.</p>`}
          ${mods.length ? `<hr style="margin:12px 0"><span class="eyebrow">Dans la ville</span><div class="chips" style="margin-top:8px">${mods.map((t) => chip(t, '#389BFF', 'sparkle')).join('')}</div>` : ''}
        </div>
      </div>
    </section>
    <div class="kpis">
      ${UI.kpi('Trésorerie', U.money(p.cash), `Dette ${U.money(UW.Eco.debt(s))}`, p.cash < 0 ? '' : 'gold', 'coins')}
      ${UI.kpi('Patrimoine net', U.money(nw), `Record ${U.money(s.stats.peakNW)}`, '', 'crown')}
      ${UI.kpi('Résultat d\'hier', `<span class="${cls(last.inc - last.exp)}">${U.signed(last.inc - last.exp)}</span>`, `${U.money(last.inc)} entrées · ${U.money(last.exp)} sorties`, '', 'trendUp')}
      ${UI.kpi('Mois en cours', `<span class="${cls(monthNet)}">${U.signed(monthNet)}</span>`, `Investi ${U.money(s.ledger.month.inv || 0)}`, '', 'receipt')}
      ${UI.kpi('Classement', `#${rank}<small> / ${lb.length}</small>`, rank === 1 ? 'Vous dominez la ville' : `Devant : ${lb[rank - 2] ? lb[rank - 2].name : '—'}`, '', 'ranking')}
      ${UI.kpi('Actifs', `${s.businesses.length}<small> ent. </small>${s.properties.length}<small> biens</small>`, `${s.npcs.filter((n) => n.hired).length} membres du réseau`, '', 'business')}
    </div>
    <div class="grid c21">
      ${panel('Performance financière · 90 jours', UI.chart('line', { labels: range.map((h) => U.date(h.d).short), series: [{ name: 'Patrimoine', color: '#D6A84F', data: range.map((h) => h.nw) }, { name: 'Trésorerie', color: '#389BFF', data: range.map((h) => h.cash) }], area: true, format: U.money }, 262), { right: btn('Statistiques', 'go', ['stats'], 'xs ghost') })}
      <div class="stack">
        ${panel('Alertes', alerts.length ? `<div class="alerts">${alerts.map(([c, i, t, go]) => `<div class="alert" style="--a:var(${c})" data-act="go" data-args='["${go}"]'>${ico(i)}<span>${t}</span>${ico('arrow', 'arr')}</div>`).join('')}</div>` : empty('Rien à signaler, patron.', 'check'))}
        ${panel('Conjoncture', `<div class="eco">
          <div><label>Phase</label><b style="color:${ph.color}">${ph.name}</b></div><div><label>Demande</label><b class="${cls(s.eco.demand - 1)}">${U.pct(s.eco.demand - 1)}</b></div><div><label>Inflation</label><b>${U.num2(s.eco.infl)} %</b></div>
          <div><label>Taux</label><b>${U.num2(s.eco.rate)} %</b></div><div><label>Bourse</label><b>${U.num(s.eco.mkt)}</b></div><div><label>Immobilier</label><b>${U.num2(s.eco.re)}</b></div></div>`)}
      </div>
    </div>
    <div class="grid c21 mt">
      ${panel('Petits boulots', V.jobOffersCompact(s), { right: btn('Toutes les missions', 'go', ['jobs'], 'xs ghost') })}
      ${panel('Missions', `${m ? `<div class="mission"><div class="row-sb"><h4>${m.title}</h4><span class="eyebrow">Chapitre ${s.missions.main + 1}</span></div><small class="muted">${m.desc}</small>${UI.bar(Math.min(1, m.prog(s)), 1, '#D6A84F', '', 'lg glow')}<div class="row-sb sm"><span class="mono muted">${m.txt(s)}</span>${reward(m.reward)}</div></div>` : ''}
        ${s.missions.side.slice(0, 2).map((x) => `<div class="mission"><div class="row-sb"><h4>${x.title}</h4><span class="mono sm ${x.deadline - s.day < 5 ? 'neg' : 'muted'}">${x.deadline - s.day} j</span></div><div class="row-sb sm"><span class="mono muted">${UW.Missions.tpl(x.tid).prog(s, x)}</span>${reward(x.reward)}</div></div>`).join('')}
        ${!s.missions.side.length && s.missions.offers.length ? `<div class="alert" style="--a:var(--blue);margin-top:8px" data-act="go" data-args='["missions"]'>${ico('missions')}<span>${s.missions.offers.length} contrat(s) disponible(s)</span>${ico('arrow', 'arr')}</div>` : ''}`, { right: btn('Tout voir', 'go', ['missions'], 'xs ghost') })}
    </div>
    <div class="mt">${panel('Quartiers accessibles', `<div class="grid auto-s">${districts.map((d) => V.districtCard(s, d, true)).join('')}</div>`, { right: btn('Carte de la ville', 'go', ['city'], 'xs ghost') })}</div>
    <div class="grid c2 mt">
      ${panel(people.length ? 'Personnages clés' : 'Vos contacts', contacts.length ? `<div class="grid c2" style="gap:14px">${contacts.map((n) => `<div class="row" style="cursor:pointer" data-act="${n.hired ? 'npcModal' : 'go'}" data-args='${n.hired ? `["${n.id}"]` : '["network"]'}'>${frame(n, 48)}<div class="grow"><b class="sm">${U.esc(n.name)}</b><div class="sm muted">${D.ROLES[n.role].name} · comp. ${n.skill}</div>${n.hired ? UI.bar(n.loyalty, 100, n.loyalty > 60 ? '#36C98F' : n.loyalty > 30 ? '#D6A84F' : '#F05D68', 'Loyauté') : ''}</div></div>`).join('')}</div>` : empty('Personne encore. Rencontrez du monde.', 'users'), { right: btn('Réseau', 'go', ['network'], 'xs ghost') })}
      ${panel('Opportunités immobilières', deals.length ? `<div class="grid c3" style="gap:10px">${deals.map((l) => { const T = D.PTYPES[l.type]; const price = UW.Estate.listingPrice(s, l); const v = UW.Estate.value(s, l); return mcard({ art: Art.district(dd(l.district)), icon: I.PROP[l.type], color: dColor(dd(l.district)), title: T.name, sub: dd(l.district).name, act: 'go', args: ['estate'], tl: v > price ? chip(`+${Math.round((v / price - 1) * 100)} %`, '#36C98F') : '', body: `<div class="row-sb"><span class="num gold">${U.money(price)}</span><span class="sm muted">${U.num1((UW.Estate.marketRent(s, l) * 12 / price) * 100)} %/an</span></div>` }); }).join('')}</div>` : empty('Aucune annonce cette semaine.', 'estate'), { right: btn('Annonces', 'go', ['estate'], 'xs ghost') })}
    </div>
    <div class="grid c21 mt">
      ${panel('Flux du mois', flowRows ? `<table class="tbl compact">${flowRows}<tr class="tot"><td>Résultat</td><td class="r ${cls(monthNet)}">${U.signed(monthNet)}</td></tr></table>` : empty('Aucun flux pour l\'instant.', 'receipt'))}
      ${panel('Derniers événements', `<ul class="feed">${s.log.slice(0, 6).map(UI.feedItem).join('')}</ul>`, { right: btn('Journal', 'go', ['journal'], 'xs ghost') })}
    </div></div>`;
  };

  V.hustlePanel = function (s) {
    return `<div class="jobs">${D.HUSTLES.map((h) => {
      const lock = UW.Prog.hustleLock(s, h);
      const pay = h.pay.map((x) => x * s.eco.pi * (1 + UW.Mods.get(s, 'hustle')));
      const can = !lock && s.player.energy >= h.energy;
      return `<button class="job" data-act="hustle" data-args='["${h.id}"]' ${can ? '' : 'disabled'} title="${U.esc(h.desc)}">
        <span class="job-ico">${ico(lock ? 'lock' : I.HUSTLE[h.id])}</span><span><b>${h.name}</b><small>${lock ? 'Requis : ' + lock : h.desc}</small></span>
        <span class="pay">${U.money(pay[0])}–${U.money(pay[1])}<small>${h.energy} én. · ${h.xp} XP${h.heat ? ` · +${h.heat} ch.` : ''}</small></span></button>`;
    }).join('')}</div>`;
  };
  V.hustleList = V.hustlePanel;

  /* =================== VILLE =================== */
  const POLY = {
    hauteurs: [[20, 20], [210, 14], [230, 120], [30, 135]], bellerive: [[214, 14], [450, 10], [440, 105], [234, 120]], campus: [[454, 10], [640, 16], [650, 118], [444, 106]],
    neon: [[644, 16], [820, 24], [815, 160], [654, 120]], centre: [[30, 139], [230, 124], [250, 248], [40, 254]], vieuxport: [[234, 124], [440, 110], [470, 238], [254, 250]],
    marche: [[444, 110], [650, 122], [640, 234], [474, 238]], nord: [[654, 124], [815, 164], [812, 258], [644, 238]],
    docks: [[30, 292], [330, 286], [320, 440], [24, 446]], zi: [[340, 286], [812, 292], [808, 440], [330, 440]],
  };
  V.cityMap = function (s) {
    const polys = D.DISTRICTS.map((d) => {
      const pts = POLY[d.id];
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      const st = s.districts.find((x) => x.id === d.id);
      const c = UW.Rivals.control(s, d.id);
      const unlocked = UW.Rivals.isUnlocked(s, d);
      const mine = s.businesses.filter((b) => b.district === d.id).length;
      const pp = pts.map((q) => q.join(',')).join(' ');
      return `<g class="dpoly ${unlocked ? '' : 'locked'} ${c.player > 0.5 ? 'dom' : ''}" data-act="districtModal" data-args='["${d.id}"]'>
        <polygon class="shape" points="${pp}" fill="${dColor(d)}" fill-opacity="${(0.1 + st.prosperity * 0.16).toFixed(2)}"/>
        <polygon points="${pp}" fill="url(#blocks)" pointer-events="none"/>
        <text class="lbl" x="${cx}" y="${cy - 6}" text-anchor="middle">${d.name.toUpperCase()}</text>
        <text class="lbl2" x="${cx}" y="${cy + 10}" text-anchor="middle">${unlocked ? `PROSP ${U.num2(st.prosperity)} · CTRL ${Math.round(c.player * 100)}%` : `NIV ${d.lvl} · RÉP ${d.rep}`}</text>
        <rect x="${cx - 30}" y="${cy + 18}" width="60" height="3" rx="1.5" fill="rgba(233,237,245,.12)"/><rect x="${cx - 30}" y="${cy + 18}" width="${(60 * c.player).toFixed(1)}" height="3" rx="1.5" fill="#D6A84F"/>
        ${mine ? `<g transform="translate(${cx + 40},${cy - 26})"><circle r="10" fill="#080B12" stroke="#D6A84F"/><text y="3.5" text-anchor="middle" class="lbl2" style="fill:#D6A84F;font-weight:600">${mine}</text></g>` : ''}
        ${unlocked ? '' : `<g transform="translate(${cx - 8},${cy - 44})" stroke="#8993A5" fill="none" stroke-width="1.4"><rect x="1" y="7" width="14" height="10" rx="1.5"/><path d="M4 7V5a4 4 0 0 1 8 0v2"/></g>`}
      </g>`;
    }).join('');
    return `<svg class="citymap" viewBox="0 0 840 460" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="blocks" width="14" height="14" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="9" height="9" fill="none" stroke="rgba(233,237,245,.05)"/></pattern>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(56,155,255,.06)"/></pattern>
        <linearGradient id="river" x1="0" x2="1"><stop offset="0" stop-color="#17243A"/><stop offset=".5" stop-color="#1d3354"/><stop offset="1" stop-color="#17243A"/></linearGradient>
      </defs>
      <rect width="840" height="460" fill="url(#grid)"/>
      <path d="M0 262 C 150 252, 260 276, 420 266 S 700 254, 840 272 L840 290 C 700 272, 560 288, 420 284 S 150 272, 0 286 Z" fill="url(#river)"/>
      <path d="M0 274 C 150 264, 260 288, 420 276 S 700 263, 840 281" fill="none" stroke="rgba(56,155,255,.35)" stroke-dasharray="2 6"/>
      <path d="M232 10 L 256 446 M 442 8 L 470 446 M 650 14 L 640 446 M 20 130 L 820 160" stroke="rgba(233,237,245,.05)" stroke-width="3" fill="none"/>
      ${polys}</svg>`;
  };
  V.city = function (s) {
    const un = UW.Rivals.unlockedDistricts(s);
    const avgP = U.sum(s.districts, (d) => d.prosperity) / s.districts.length;
    return `<div class="page">${hero('city', `${D.CITY} · 10 quartiers`, 'La ville', 'Chaque quartier a son économie, ses foules et ses maîtres. Implantez-vous, dominez, prospérez.', '', '#389BFF', 0.7)}
    <div class="kpis">${UI.kpi('Quartiers ouverts', `${un.length}<small> / 10</small>`, '', '', 'map')}${UI.kpi('Quartiers dominés', UW.Rivals.dominated(s).length, '+10 % de revenus sur place', 'gold', 'crown')}${UI.kpi('Prospérité moyenne', U.num2(avgP), D.PHASES[s.eco.phase].name, '', 'trendUp')}${UI.kpi('Implantations', s.businesses.length + s.properties.length, 'entreprises et biens', '', 'pin')}</div>
    <section class="panel map-panel"><div class="panel-h"><h3>Carte tactique</h3><span class="eyebrow">Cliquez sur un quartier</span></div><div class="panel-b">${V.cityMap(s)}</div>
      <div class="map-legend"><span><i style="background:#D6A84F"></i>Votre contrôle</span><span><i style="background:#389BFF"></i>Fleuve</span><span><i style="background:#8993A5"></i>Verrouillé</span></div></section>
    <div class="grid auto mt">${D.DISTRICTS.map((d) => V.districtCard(s, d)).join('')}</div></div>`;
  };
  V.controlBar = function (s, did) {
    const c = UW.Rivals.control(s, did);
    const segs = [`<span style="width:${c.player * 100}%;background:#D6A84F" title="Vous ${Math.round(c.player * 100)} %"></span>`];
    for (const id in c.rivals) { const r = UW.Rivals.get(s, id); segs.push(`<span style="width:${c.rivals[id] * 100}%;background:${r.color};opacity:.75" title="${U.esc(r.name)} ${Math.round(c.rivals[id] * 100)} %"></span>`); }
    segs.push(`<span style="width:${c.independents * 100}%;background:rgba(233,237,245,.12)" title="Indépendants"></span>`);
    return `<div class="stackbar">${segs.join('')}</div>`;
  };
  V.districtCard = function (s, d, compact) {
    const st = s.districts.find((x) => x.id === d.id);
    const unlocked = UW.Rivals.isUnlocked(s, d);
    const c = UW.Rivals.control(s, d.id);
    const top = Object.entries(d.demand).sort((a, b) => b[1] - a[1]).slice(0, compact ? 2 : 3);
    return mcard({
      art: Art.district(d), color: dColor(d), title: d.name, sub: unlocked ? `Foncier ×${U.num2(d.land)} · criminalité ${Math.round(d.crime * 100)} %` : `Niveau ${d.lvl} · réputation ${d.rep} requis`,
      icon: unlocked ? 'pin' : 'lock', act: 'districtModal', args: [d.id], cls: unlocked ? '' : 'locked', tall: !compact,
      tr: unlocked ? `<span class="chip solid" style="--c:${st.prosperity >= 1 ? '#36C98F' : '#F05D68'}">${ico(st.prosperity >= 1 ? 'trendUp' : 'trendDown')}${U.num2(st.prosperity)}</span>` : '',
      body: `${compact ? '' : `<p class="sm muted" style="margin:0">${d.desc}</p>`}
        <div class="chips">${top.map(([k, v]) => chip(`${D.CATS[k].name} ×${U.num2(v)}`, D.CATS[k].color, I.CAT[k])).join('')}</div>
        <div class="meter"><div class="row-sb"><span>Contrôle</span><b>${Math.round(c.player * 100)} %</b></div>${V.controlBar(s, d.id)}</div>
        ${st.mods.length && !compact ? `<div class="chips">${st.mods.map((x) => chip(`${x.label} · ${x.days} j`, '#36C98F', 'sparkle')).join('')}</div>` : ''}`,
    });
  };
  V.districtModal = function (s, id) {
    const d = dd(id);
    const st = s.districts.find((x) => x.id === id);
    const unlocked = UW.Rivals.isUnlocked(s, d);
    UI.modal({
      title: d.name, eyebrow: 'Quartier', icon: 'pin', wide: true, art: Art.district(d, 'l'),
      body: () => {
        const c = UW.Rivals.control(s, id);
        return `<p class="muted" style="margin-top:0">${d.desc}</p>
        <div class="kpis sm">${UI.kpi('Prospérité', U.num2(st.prosperity))}${UI.kpi('Foncier', '×' + U.num2(d.land))}${UI.kpi('Criminalité', Math.round(d.crime * 100) + ' %')}${UI.kpi('Votre contrôle', Math.round(c.player * 100) + ' %', c.player > 0.5 ? 'Dominé : +10 % revenus' : 'Dominer : > 50 %', 'gold')}</div>
        <div class="grid c2">
          <div><h4>Demande par catégorie</h4><table class="tbl compact">${Object.entries(d.demand).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td><div class="cell-t">${ico(I.CAT[k])}${D.CATS[k].name}</div></td><td style="width:90px">${UI.bar(v, 1.7, D.CATS[k].color)}</td><td class="r">×${U.num2(v * UW.Eco.demandMod(s, k, id))}</td></tr>`).join('')}</table></div>
          <div><h4>Rapport de force</h4>${V.controlBar(s, id)}<table class="tbl compact" style="margin-top:8px"><tr><td><i class="dot" style="background:#D6A84F"></i>Vous</td><td class="r gold">${U.pct(c.player)}</td></tr>
            ${Object.entries(c.rivals).filter(([, v]) => v > 0).map(([rid, v]) => { const r = UW.Rivals.get(s, rid); return `<tr><td><i class="dot" style="background:${r.color}"></i>${r.name} <span class="muted">· ${r.presence[id]} aff.</span></td><td class="r">${U.pct(v)}</td></tr>`; }).join('')}
            <tr><td><i class="dot" style="background:#5B6476"></i>Indépendants</td><td class="r">${U.pct(c.independents)}</td></tr></table>
            <h4>Vos actifs ici</h4>
            ${[...s.businesses.filter((b) => b.district === id).map((b) => `<button class="pick" data-act="bizModal" data-args='["${b.id}"]' style="width:100%;margin-bottom:5px">${ico(I.BIZ[b.type])}<div><b>${U.esc(b.name)}</b><small>Niveau ${b.level} · ${U.signed(UW.Biz.avgNet(b))}/j</small></div></button>`),
              ...s.properties.filter((p) => p.district === id).map((p) => `<button class="pick" data-act="propModal" data-args='["${p.id}"]' style="width:100%;margin-bottom:5px">${ico(I.PROP[p.type])}<div><b>${D.PTYPES[p.type].name}</b><small>${U.money(UW.Estate.value(s, p))}</small></div></button>`)].join('') || '<p class="muted sm">Aucun actif dans ce quartier.</p>'}
          </div></div>`;
      },
      actions: unlocked ? [{ label: `${ico('plus')}Ouvrir une entreprise ici`, act: 'newBizModal', args: [null, id], cls: 'primary' }] : [],
    });
  };

  /* =================== ENTREPRISES =================== */
  V.business = function (s) {
    const tot = s.businesses.reduce((a, b) => { const c = UW.Biz.compute(s, b); a.rev += c.rev; a.cost += c.costs; return a; }, { rev: 0, cost: 0 });
    const t = UI.tabs('biz', [['mine', 'Mes entreprises', s.businesses.length], ['catalog', 'Catalogue', Object.keys(D.BTYPES).length]]);
    const body = t.cur === 'mine'
      ? (s.businesses.length ? `<div class="grid auto">${s.businesses.map((b) => V.bizCard(s, b)).join('')}</div>` : empty(`Aucune entreprise. Un stand de rue coûte ${U.money(UW.Biz.openCost(s, 'stand'))} — les petits boulots vous y mèneront vite.`, 'business'))
      : V.catalog(s);
    return `<div class="page">${hero('business', 'Empire commercial', 'Entreprises', 'Créez, staffez, montez en gamme. Chaque affaire est un levier sur la ville.', btn(`${ico('plus')}Ouvrir une entreprise`, 'newBizModal', [], 'primary lg'), '#D6A84F', 0.6)}
      <div class="kpis">${UI.kpi('Chiffre d\'affaires / jour', U.money(tot.rev), '', 'gold', 'cash')}${UI.kpi('Charges / jour', U.money(tot.cost), `Complexité ×${U.num2(UW.Biz.complexity(s))}`, '', 'receipt')}${UI.kpi('Résultat / jour', `<span class="${cls(tot.rev - tot.cost)}">${U.signed(tot.rev - tot.cost)}</span>`, `Impôt mensuel ${U.pct(UW.Eco.taxRate(s))}`, '', 'trendUp')}${UI.kpi('Valeur des entreprises', U.money(UW.Eco.bizValue(s)), '', '', 'crown')}</div>
      ${t.html}${body}</div>`;
  };
  V.bizCard = function (s, b) {
    const T = D.BTYPES[b.type];
    const c = UW.Biz.compute(s, b);
    const rec = UW.Biz.recStaff(b);
    const mg = UW.Biz.manager(s, b);
    const d = dd(b.district);
    return mcard({
      art: Art.district(d), color: D.CATS[T.cat].color, icon: I.BIZ[b.type], title: U.esc(b.name), sub: `${T.name} · ${d.name}`, act: 'bizModal', args: [b.id],
      tl: `${chip(D.CATS[T.cat].name, D.CATS[T.cat].color)}${b.closed > 0 ? `<span class="closed">${ico('lock')}Fermé ${b.closed} j</span>` : ''}`, tr: `<span class="lvl" title="Niveau">N${b.level}</span>`,
      body: `<div class="mstats"><div><label>CA / jour</label><b>${U.money(c.rev)}</b></div><div><label>Charges</label><b>${U.money(c.costs)}</b></div><div><label>Net / jour</label><b class="${cls(c.net)}">${U.signed(c.net)}</b></div></div>
        ${s.businesses.length <= 40 ? UI.chart('spark', { data: b.hist.length > 1 ? b.hist : [0, 0], color: c.net >= 0 ? '#36C98F' : '#F05D68' }, 30) : ''}
        <div class="grid c2" style="gap:12px">${meter('Effectif', `${b.staff}/${rec}`, b.staff, rec, b.staff >= rec ? '#389BFF' : '#E8792F')}${meter('Qualité', Math.round(b.quality), b.quality, 100, b.quality > 65 ? '#36C98F' : b.quality > 40 ? '#D6A84F' : '#F05D68')}</div>
        <div class="row-sb sm muted"><span>${ico('briefcase')} ${mg ? U.esc(mg.name) : 'Sans gérant'}</span>${b.hostId ? chip('Local possédé', '#36C98F', 'key') : ''}</div>`,
    });
  };
  V.catalog = function (s) {
    return `<div class="grid auto">${Object.entries(D.BTYPES).map(([id, T]) => {
      const lock = s.player.level < T.lvl ? `Niveau ${T.lvl}` : T.inf && s.player.inf < T.inf ? `Influence ${T.inf}` : null;
      const margin = T.rev - T.fixed - T.staff * T.wage;
      return mcard({
        art: catArt(T.cat), color: D.CATS[T.cat].color, icon: lock ? 'lock' : I.BIZ[id], title: T.name, sub: D.CATS[T.cat].name, cls: lock ? 'locked' : '',
        tr: lock ? `<span class="chip solid" style="--c:#F05D68">${ico('lock')}${lock}</span>` : `<span class="lvl">${U.money(UW.Biz.openCost(s, id))}</span>`,
        body: `<p class="sm muted" style="margin:0">${T.desc}</p><div class="dl"><span>CA de base / jour</span><span>${U.money(T.rev * s.eco.pi)}</span><span>Marge de base / jour</span><span class="pos">${U.money(margin * s.eco.pi)}</span><span>Effectif conseillé</span><span>${T.staff}</span>${T.heat ? `<span>Chaleur / jour</span><span class="${T.heat > 0 ? 'neg' : 'pos'}">${T.heat > 0 ? '+' : ''}${T.heat}</span>` : ''}</div>
          ${lock ? '' : btn(`${ico('plus')}Ouvrir`, 'newBizModal', [id], 'sm block')}`,
      });
    }).join('')}</div>`;
  };

  V.newBizModal = function (s, type, district) {
    const f = (UI.st.form = UI.st.form || {});
    if (type) f.type = type;
    if (district) f.district = district;
    if (!f.type || !D.BTYPES[f.type]) f.type = 'stand';
    if (!f.district || !UW.Rivals.isUnlocked(s, dd(f.district))) f.district = UW.Rivals.unlockedDistricts(s)[0].id;
    UI.modal({
      title: 'Ouvrir une entreprise', eyebrow: 'Nouvelle affaire', icon: 'business', wide: true, live: true, art: Art.district(dd(f.district), 'l'),
      body: () => {
        const T = D.BTYPES[f.type];
        const tmp = { id: 'tmp', type: f.type, district: f.district, level: 1, staff: T.staff, price: 'normal', marketing: 0, quality: 50, managerId: null, hostId: null, invested: 0, hist: [], mods: [] };
        const est = UW.Biz.compute(s, tmp);
        const err = UW.Biz.canOpen(s, f.type, f.district);
        const host = s.properties.find((p) => D.PTYPES[p.type].hosts && p.district === f.district && !p.hostBiz && !p.rented);
        UI.st.modal.art = Art.district(dd(f.district), 'l');
        return `<h4>1 · Activité</h4><div class="pick-grid">${Object.entries(D.BTYPES).map(([id, t]) => {
          const lock = s.player.level < t.lvl || (t.inf && s.player.inf < t.inf);
          return `<button class="pick ${id === f.type ? 'on' : ''} ${lock ? 'locked' : ''}" data-act="form" data-args='["type","${id}"]'>${ico(lock ? 'lock' : I.BIZ[id])}<div><b>${t.name}</b><small>${lock ? `niv.${t.lvl}${t.inf ? ` · infl.${t.inf}` : ''}` : U.money(UW.Biz.openCost(s, id))}</small></div></button>`;
        }).join('')}</div>
        <h4>2 · Quartier</h4><div class="pick-grid">${D.DISTRICTS.map((d) => {
          const lock = !UW.Rivals.isUnlocked(s, d);
          const e2 = lock ? null : UW.Biz.compute(s, Object.assign({}, tmp, { district: d.id }));
          return `<button class="pick ${d.id === f.district ? 'on' : ''} ${lock ? 'locked' : ''}" data-act="form" data-args='["district","${d.id}"]'>${ico(lock ? 'lock' : 'pin')}<div><b>${d.name}</b><small>${lock ? `niv.${d.lvl} · rép.${d.rep}` : `×${U.num2(d.demand[T.cat])} · <span class="${cls(e2.net)}">${U.signed(e2.net)}/j</span>`}</small></div></button>`;
        }).join('')}</div>
        <div class="estimate"><div><label>CA estimé / jour</label><b>${U.money(est.rev)}</b></div><div><label>Charges / jour</label><b>${U.money(est.costs)}</b></div><div><label>Résultat / jour</label><b class="${cls(est.net)}">${U.signed(est.net)}</b></div><div><label>Retour sur invest.</label><b>${est.net > 0 ? Math.ceil(UW.Biz.openCost(s, f.type) / est.net) + ' j' : '—'}</b></div></div>
        ${host ? `<p class="pos sm">${ico('check')} Votre ${D.PTYPES[host.type].name.toLowerCase()} libre dans ce quartier hébergera l'entreprise (−35 % de charges fixes).</p>` : ''}
        ${err ? `<p class="neg sm">${ico('alert')} ${err}</p>` : ''}
        <label class="field"><span>Nom de l'enseigne (facultatif)</span><input id="bizName" maxlength="40" placeholder="${U.esc(T.name + ' ' + dd(f.district).name)}"></label>`;
      },
      actions: () => [{ label: 'Annuler', act: 'closeModal', cls: 'ghost' }, { label: `Ouvrir · ${U.money(UW.Biz.openCost(s, f.type))}`, act: 'openBiz', cls: 'primary', disabled: !!UW.Biz.canOpen(s, f.type, f.district) }],
    });
  };

  V.bizModal = function (s, id) {
    const b0 = s.businesses.find((x) => x.id === id);
    UI.modal({
      title: b0 ? U.esc(b0.name) : 'Entreprise', eyebrow: b0 ? `${D.BTYPES[b0.type].name} · ${dd(b0.district).name}` : '', icon: b0 ? I.BIZ[b0.type] : 'business', wide: true, live: true, art: b0 ? Art.district(dd(b0.district), 'l') : '',
      body: () => {
        const b = s.businesses.find((x) => x.id === id);
        if (!b) return empty('Cette entreprise n\'existe plus.', 'business');
        UI.st.modal.title = U.esc(b.name);
        const T = D.BTYPES[b.type];
        const c = UW.Biz.compute(s, b);
        const rec = UW.Biz.recStaff(b);
        const hired = s.npcs.filter((n) => n.hired && (!n.assignedTo || n.assignedTo === b.id));
        const up = UW.Biz.upgradeCost(s, b);
        const hostOptions = s.properties.filter((p) => D.PTYPES[p.type].hosts && p.district === b.district && !p.rented && (!p.hostBiz || p.hostBiz === b.id));
        return `${b.closed > 0 ? `<span class="closed">${ico('lock')}Fermé encore ${b.closed} jour(s)</span>` : ''}
        <div class="kpis sm">${UI.kpi('Niveau', `${b.level}<small> / 10</small>`, `Ouvert le ${U.date(b.openedDay).label}`, 'gold')}${UI.kpi('CA / jour', U.money(c.rev))}${UI.kpi('Charges / jour', U.money(c.costs), `fixes ${U.money(c.fixed)} · salaires ${U.money(c.staffCost)} · pub ${U.money(c.mkt)}`)}${UI.kpi('Net / jour', `<span class="${cls(c.net)}">${U.signed(c.net)}</span>`)}${UI.kpi('Valeur', U.money(UW.Biz.value(s, b)), `Profit cumulé ${U.money(b.totalProfit)}`)}</div>
        <div class="grid c2">
          <div>
            <div class="ctrl"><label>Montée en gamme <b>N${b.level} → N${Math.min(10, b.level + 1)}</b></label>${b.level < 10 ? btn(`${ico('upgrades')}Améliorer · ${U.money(up)}`, 'bizUpgrade', [b.id], 'primary', s.player.cash < up ? 'disabled' : '') : chip('Niveau maximum', '#D6A84F', 'star')}</div>
            <div class="ctrl"><label>Effectif <b>${b.staff} / conseillé ${rec} · max ${UW.Biz.maxStaff(b)}</b></label><div class="seg joined">${btn('−5', 'bizStaff', [b.id, -5], 'sm')}${btn('−1', 'bizStaff', [b.id, -1], 'sm')}${btn('Conseillé', 'bizStaff', [b.id, rec - b.staff], 'sm' + (b.staff === rec ? ' on' : ''))}${btn('+1', 'bizStaff', [b.id, 1], 'sm')}${btn('+5', 'bizStaff', [b.id, 5], 'sm')}</div></div>
            <div class="ctrl"><label>Politique de prix</label><div class="seg joined">${Object.entries(D.PRICE_POLICIES).map(([k, p]) => btn(p.name, 'bizPrice', [b.id, k], 'sm ' + (b.price === k ? 'on' : ''))).join('')}</div></div>
            <div class="ctrl"><label>Marketing</label><div class="seg joined">${D.MARKETING.map((mk, i) => btn(mk.name, 'bizMkt', [b.id, i], 'sm ' + (b.marketing === i ? 'on' : ''))).join('')}</div></div>
            <div class="ctrl"><label>Gérant</label><select data-change="bizManager" data-args='["${b.id}"]'><option value="">— Aucun —</option>${hired.map((n) => `<option value="${n.id}" ${b.managerId === n.id ? 'selected' : ''}>${U.esc(n.name)} · ${D.ROLES[n.role].name} · comp. ${n.skill}${n.role !== 'gerant' ? ' (½ efficacité)' : ''}</option>`).join('')}</select></div>
            ${hostOptions.length ? `<div class="ctrl"><label>Local</label><select data-change="bizHost" data-args='["${b.id}"]'><option value="">Location (charges pleines)</option>${hostOptions.map((p) => `<option value="${p.id}" ${b.hostId === p.id ? 'selected' : ''}>${D.PTYPES[p.type].name} possédé (−35 %)</option>`).join('')}</select></div>` : ''}
            <div class="ctrl"><label>Enseigne</label><div class="seg"><input id="renameBiz" value="${U.esc(b.name)}" maxlength="40">${btn('Renommer', 'bizRename', [b.id], 'sm')}</div></div>
          </div>
          <div>
            <h4 style="margin-top:12px">Multiplicateurs de revenus</h4>
            <table class="tbl compact">${Object.entries(c.f).map(([k, v]) => `<tr><td>${k[0].toUpperCase() + k.slice(1)}</td><td style="width:45%">${UI.bar(Math.min(v, 2), 2, v >= 1.001 ? '#36C98F' : v <= 0.999 ? '#F05D68' : '#8993A5')}</td><td class="r ${v >= 1.001 ? 'pos' : v <= 0.999 ? 'neg' : ''}">×${U.num2(v)}</td></tr>`).join('')}</table>
            <div class="row-sb sm muted" style="margin-top:10px"><span>Qualité ${Math.round(b.quality)} → cible ${Math.round(UW.Biz.qualityTarget(s, b))}</span>${T.heat ? `<span class="${T.heat > 0 ? 'neg' : 'pos'}">${ico('flame')} ${T.heat > 0 ? '+' : ''}${U.num2(T.heat * (1 + 0.1 * (b.level - 1)))}/j</span>` : ''}</div>
            ${(b.mods || []).length ? `<div class="chips" style="margin-top:8px">${b.mods.map((x) => chip(`${x.label} ×${U.num2(x.mult)} · ${x.days} j`, x.mult > 1 ? '#36C98F' : '#F05D68')).join('')}</div>` : ''}
          </div>
        </div>
        <h4>Résultat net quotidien · 60 jours</h4>${UI.chart('line', { labels: b.hist.map((_, i) => `J−${b.hist.length - i}`), series: [{ name: 'Net', color: '#36C98F', data: b.hist.length ? b.hist : [0] }], area: true, format: U.money }, 150)}`;
      },
      actions: () => { const b = s.businesses.find((x) => x.id === id); return b ? [{ label: `Vendre · ${U.money(UW.Biz.sellPrice(s, b))}`, act: 'bizSell', args: [id], cls: 'danger' }] : []; },
    });
  };

  /* =================== IMMOBILIER =================== */
  V.estate = function (s) {
    const t = UI.tabs('estate', [['mine', 'Mon patrimoine', s.properties.length], ['market', 'Annonces', s.listings.length]]);
    const rentM = U.sum(s.properties.filter((p) => p.rented && p.tenant), (p) => UW.Estate.askedRent(s, p));
    const occ = s.properties.filter((p) => p.rented);
    let body;
    if (t.cur === 'mine') {
      body = s.properties.length ? `<div class="tbl-wrap"><table class="tbl hover"><thead><tr><th>Bien</th><th>Quartier</th><th class="r">Valeur</th><th class="r">Plus-value</th><th>État</th><th>Statut</th><th class="r">Loyer / mois</th></tr></thead><tbody>
        ${s.properties.map((p) => {
          const T = D.PTYPES[p.type]; const v = UW.Estate.value(s, p);
          const status = s.player.home === p.id ? chip('Résidence', '#389BFF', 'home') : p.hostBiz ? chip('Héberge', '#8154D8', 'business') : p.rented ? (p.tenant ? chip('Loué', '#36C98F', 'check') : chip('Recherche', '#D6A84F', 'eye')) : chip('Vacant', '#F05D68', 'alert');
          return `<tr data-act="propModal" data-args='["${p.id}"]'><td><div class="cell-t">${ico(I.PROP[p.type])}<span>${T.name}${p.upg ? ` <span class="gold mono sm">+${p.upg}</span>` : ''}</span></div></td><td>${dd(p.district).name}</td><td class="r">${U.money(v)}</td><td class="r ${cls(v - p.purchase)}">${U.signed(v - p.purchase)}</td>
            <td style="width:110px">${UI.bar(p.condition, 100, p.condition > 60 ? '#36C98F' : p.condition > 35 ? '#D6A84F' : '#F05D68')}</td><td>${status}</td><td class="r">${p.rented && p.tenant ? U.money(UW.Estate.askedRent(s, p)) : '—'}</td></tr>`;
        }).join('')}</tbody></table></div>` : empty('Aucun bien. La pierre rapporte des loyers, prend de la valeur et peut héberger vos entreprises.', 'estate');
    } else {
      body = `<p class="muted sm" style="margin:-6px 0 16px">Nouvelles annonces chaque lundi. Les prix varient de −18 % à +15 % de la valeur réelle.</p>
      <div class="grid auto">${s.listings.map((l) => {
        const T = D.PTYPES[l.type]; const price = UW.Estate.listingPrice(s, l); const v = UW.Estate.value(s, l); const rent = UW.Estate.marketRent(s, l);
        const unlocked = s.player.level >= T.lvl;
        const d = dd(l.district);
        return mcard({
          art: Art.district(d), color: dColor(d), icon: I.PROP[l.type], title: T.name, sub: d.name,
          tl: l.bargain ? chip('Enchères −30 %', '#36C98F', 'gavel') : v > price ? chip(`Sous-évalué ${Math.round((v / price - 1) * 100)} %`, '#36C98F') : '',
          tr: `<span class="lvl">${U.money(price)}</span>`,
          body: `<div class="dl"><span>Valeur estimée</span><span class="${cls(v - price)}">${U.money(v)}</span><span>Loyer de marché</span><span>${U.money(rent)}/mois</span><span>Rendement brut</span><span>${U.num1((rent * 12 / price) * 100)} %/an</span><span>État</span><span>${l.condition}/100</span></div>
            <div class="chips">${T.hosts ? chip('Peut héberger une entreprise', '#8154D8', 'business') : ''}${T.home ? chip(`Habitable${T.energy ? ` · +${T.energy} én.` : ''}`, '#389BFF', 'home') : ''}</div>
            ${unlocked ? btn(`${ico('key')}Acheter · ${U.money(price)}`, 'buyListing', [l.id], 'primary block', s.player.cash < price ? 'disabled' : '') : chip(`Niveau ${T.lvl} requis`, '#F05D68', 'lock')}`,
        });
      }).join('')}</div>`;
    }
    const home = s.player.home && s.properties.find((p) => p.id === s.player.home);
    return `<div class="page">${hero('estate', 'Patrimoine', 'Immobilier', 'Achetez, louez, rénovez, habitez. Le béton ne dort jamais.', '', '#D6A84F', 0.75)}
      <div class="kpis">${UI.kpi('Valeur du parc', U.money(UW.Eco.estateValue(s)), '', 'gold', 'estate')}${UI.kpi('Loyers mensuels', U.money(rentM), '', '', 'key')}${UI.kpi('Occupation', `${occ.filter((p) => p.tenant).length}<small> / ${occ.length}</small>`, 'loués / en location', '', 'users')}${UI.kpi('Indice immobilier', U.num2(s.eco.re), D.PHASES[s.eco.phase].name, '', 'trendUp')}${UI.kpi('Résidence', home ? D.PTYPES[home.type].name : 'Appartement loué', home ? dd(home.district).name : `${U.money(D.DEFAULT_HOME.rentMonthly * s.eco.pi)}/mois`, '', 'home')}</div>
      ${t.html}${body}</div>`;
  };
  V.propModal = function (s, id) {
    const p0 = s.properties.find((x) => x.id === id);
    UI.modal({
      title: p0 ? D.PTYPES[p0.type].name : 'Bien', eyebrow: p0 ? `Immobilier · ${dd(p0.district).name}` : '', icon: p0 ? I.PROP[p0.type] : 'estate', wide: true, live: true, art: p0 ? Art.district(dd(p0.district), 'l') : '',
      body: () => {
        const p = s.properties.find((x) => x.id === id);
        if (!p) return empty('Ce bien n\'existe plus.', 'estate');
        const T = D.PTYPES[p.type];
        const v = UW.Estate.value(s, p);
        const mr = UW.Estate.marketRent(s, p);
        const isHome = s.player.home === p.id;
        const bizHere = s.businesses.filter((b) => b.district === p.district && (!b.hostId || b.hostId === p.id));
        return `<div class="kpis sm">${UI.kpi('Valeur', U.money(v), `Achat ${U.money(p.purchase)}`, 'gold')}${UI.kpi('Loyer de marché', U.money(mr), 'par mois')}${UI.kpi('État', Math.round(p.condition) + '/100')}${UI.kpi('Améliorations', `${p.upg || 0}<small> / 5</small>`)}${UI.kpi('Loyers perçus', U.money(p.income || 0))}</div>
        <div class="grid c2"><div>
          <div class="ctrl"><label>Location</label>
          ${isHome ? '<p class="muted sm" style="margin:0">Vous habitez ici.</p>' : p.hostBiz ? '<p class="muted sm" style="margin:0">Ce local héberge une de vos entreprises.</p>' : `
            <p class="sm" style="margin:0">${p.rented ? (p.tenant ? `Loué <b class="num">${U.money(UW.Estate.askedRent(s, p))}</b>/mois (${Math.round(p.rentPct * 100)} % du marché).` : `Recherche de locataire à ${Math.round(p.rentPct * 100)} % du marché.`) : 'Vacant.'}</p>
            <div class="seg joined">${[0.7, 0.85, 1, 1.15, 1.3, 1.5].map((x) => btn(`${Math.round(x * 100)} %`, 'propRent', [p.id, x], 'sm ' + (p.rented && p.rentPct === x ? 'on' : ''))).join('')}</div>
            <small class="muted">Plus le loyer est haut, plus il est difficile de trouver — et garder — un locataire.</small>
            ${p.rented ? btn('Retirer de la location', 'propStopRent', [p.id], 'ghost sm') : ''}`}</div>
          ${T.hosts ? `<div class="ctrl"><label>Héberger une entreprise</label><select data-change="propHost" data-args='["${p.id}"]' ${p.rented ? 'disabled' : ''}><option value="">— Aucune —</option>${bizHere.map((b) => `<option value="${b.id}" ${p.hostBiz === b.id ? 'selected' : ''}>${U.esc(b.name)}</option>`).join('')}</select></div>` : ''}
        </div><div>
          <div class="ctrl"><label>Rénovation <b>+35 d'état</b></label>${UI.bar(p.condition, 100, p.condition > 60 ? '#36C98F' : '#D6A84F')}<div>${btn(`${ico('wrench')}Rénover · ${U.money(UW.Estate.renovateCost(s, p))}`, 'propRenovate', [p.id], 'sm', p.condition >= 99 ? 'disabled' : '')}</div></div>
          <div class="ctrl"><label>Amélioration <b>+10 % valeur & loyer</b></label><div class="pips">${Array.from({ length: 5 }, (_, i) => `<i class="${i < (p.upg || 0) ? 'on' : ''}"></i>`).join('')}</div><div>${(p.upg || 0) < 5 ? btn(`${ico('upgrades')}Améliorer · ${U.money(UW.Estate.improveCost(s, p))}`, 'propImprove', [p.id], 'sm') : chip('Maximum', '#D6A84F', 'star')}</div></div>
          ${T.home ? `<div class="ctrl"><label>Résidence</label><small class="muted">${T.energy ? `+${T.energy} énergie max · ` : ''}${T.rep ? `+${T.rep} réputation/jour · ` : ''}économise le loyer de votre appartement.</small><div>${isHome ? btn('Déménager (retour en location)', 'propMoveOut', [], 'ghost sm') : btn(`${ico('home')}Emménager ici`, 'propMoveIn', [p.id], 'sm blue')}</div></div>` : ''}
        </div></div>`;
      },
      actions: () => { const p = s.properties.find((x) => x.id === id); return p ? [{ label: `Vendre · ${U.money(UW.Estate.sellPrice(s, p))}`, act: 'propSell', args: [id], cls: 'danger' }] : []; },
    });
  };

  /* =================== FINANCE =================== */
  V.finance = function (s) {
    const t = UI.tabs('fin', [['bank', 'Banque'], ['stocks', 'Marchés'], ['reports', 'Comptabilité']]);
    let body = '';
    const f = (UI.st.form = UI.st.form || {});
    if (t.cur === 'bank') {
      const lim = UW.Eco.creditLimit(s);
      const rate = UW.Eco.loanRate(s);
      const amt = Math.min(+f.loanAmt || Math.floor(lim / 2), Math.floor(lim));
      const months = +f.loanMonths || 24;
      body = `<div class="grid c12">${panel('Demande de crédit', `
        <p class="muted sm" style="margin-top:0">Plafond fondé sur votre patrimoine, vos bénéfices, votre réputation et votre chaleur. Mensualités prélevées le 1er du mois.</p>
        <label class="field"><span>Montant · max ${U.money(lim)}</span><input type="number" min="0" step="100" value="${Math.max(0, amt)}" data-change="form" data-args='["loanAmt"]'></label>
        <label class="field"><span>Durée</span><select data-change="form" data-args='["loanMonths"]'>${[6, 12, 24, 48, 96].map((mo) => `<option value="${mo}" ${mo === months ? 'selected' : ''}>${mo} mois</option>`).join('')}</select></label>
        <div class="estimate"><div><label>Taux</label><b>${U.num2(rate)} %</b></div><div><label>Mensualité</label><b>${U.money(UW.Eco.monthlyPayment(Math.max(0, amt), rate, months))}</b></div><div><label>Coût du crédit</label><b>${U.money(UW.Eco.monthlyPayment(Math.max(0, amt), rate, months) * months - amt)}</b></div></div>
        ${btn(`${ico('bank')}Emprunter ${U.money(Math.max(0, amt))}`, 'loanTake', [Math.max(0, amt), months], 'primary block', amt <= 0 ? 'disabled' : '')}`)}
        <div class="stack">${panel('Prêts en cours', s.loans.length ? `<table class="tbl"><thead><tr><th>Capital</th><th class="r">Restant</th><th class="r">Taux</th><th class="r">Mensualité</th><th class="r">Actions</th></tr></thead>${s.loans.map((l) => `<tr><td class="num">${U.money(l.principal)}</td><td class="r">${U.money(l.remaining)}</td><td class="r">${U.num2(l.rate)} %</td><td class="r">${U.money(l.monthly)}</td>
          <td class="r nowrap">${btn('−25 %', 'loanRepay', [l.id, l.remaining * 0.25], 'xs')}${btn('Solder', 'loanRepay', [l.id, l.remaining], 'xs', s.player.cash < l.remaining ? 'disabled' : '')}</td></tr>`).join('')}</table>` : empty('Aucun prêt. Le levier peut accélérer votre croissance… ou vous couler.', 'bank'))}
        ${panel('Découvert', `<p class="sm" style="margin:0">Sous zéro, votre trésorerie coûte <b class="num">${U.num2(s.eco.rate + 9)} %</b> d'intérêts annuels. Après 21 jours, la banque saisit un actif : vos actions d'abord, puis le bien le moins cher.</p>`)}</div></div>`;
    } else if (t.cur === 'stocks') {
      const mh = s.hist.daily.slice(-120);
      body = `${panel('Indice de Port-Sombre · 120 jours', UI.chart('line', { labels: mh.map((h) => U.date(h.d).short), series: [{ name: 'Indice', color: '#389BFF', data: mh.map((h) => h.mkt) }], area: true, zero: false }, 190), { right: `<span class="num ${cls(s.eco.mkt - (mh[0] ? mh[0].mkt : s.eco.mkt))}">${U.num(s.eco.mkt)}</span>` })}
      <div class="tbl-wrap mt"><table class="tbl"><thead><tr><th>Valeur</th><th class="r">Cours</th><th class="r">Var.</th><th>Tendance</th><th class="r">Div./mois</th><th class="r">Position</th><th class="r">P/L latent</th><th class="r">Ordres</th></tr></thead><tbody>
      ${s.stocks.map((st) => {
        const def = D.STOCKS.find((d) => d.id === st.id);
        const ch = st.price / st.prev - 1;
        const pl = (st.price - st.avg) * st.shares;
        const maxBuy = Math.floor(Math.max(0, s.player.cash) / (st.price * 1.005));
        return `<tr><td><span class="ticker">${st.id}</span><br><small class="muted">${def.name}</small></td><td class="r">${U.num2(st.price)}</td><td class="r ${cls(ch)}">${ch >= 0 ? '▲' : '▼'} ${U.num2(Math.abs(ch * 100))} %</td>
          <td style="width:120px">${UI.chart('spark', { data: st.hist.slice(-40), color: ch >= 0 ? '#36C98F' : '#F05D68' }, 26)}</td><td class="r">${def.div ? U.num1(def.div * 100) + ' %' : '—'}</td>
          <td class="r">${U.num(st.shares)}${st.shares ? `<br><small class="muted">PRU ${U.num2(st.avg)}</small>` : ''}</td><td class="r ${cls(pl)}">${st.shares ? U.signed(pl) : '—'}</td>
          <td class="r nowrap">${btn('+10', 'stockBuy', [st.id, 10], 'xs blue', maxBuy < 10 ? 'disabled' : '')}${btn('+100', 'stockBuy', [st.id, 100], 'xs blue', maxBuy < 100 ? 'disabled' : '')}${btn('Max', 'stockBuy', [st.id, maxBuy], 'xs blue', maxBuy < 1 ? 'disabled' : '')}
          ${btn('−10', 'stockSell', [st.id, 10], 'xs', st.shares < 10 ? 'disabled' : '')}${btn('Tout', 'stockSell', [st.id, st.shares], 'xs', !st.shares ? 'disabled' : '')}</td></tr>`;
      }).join('')}</tbody></table></div><p class="muted sm">Courtage 0,5 % à l'achat et à la vente · dividendes versés chaque mois.</p>`;
    } else {
      const reps = s.ledger.reports.slice(0, 12);
      const cur = s.ledger.month;
      const rows = (o, labels, sign) => Object.keys(labels).map((k) => `<tr><td>${labels[k]}</td>${[cur, ...reps].map((r) => `<td class="r">${(r[o] || {})[k] ? (sign < 0 ? '−' : '') + U.money(r[o][k]) : '<span class="dim">—</span>'}</td>`).join('')}</tr>`).join('');
      body = `<div class="tbl-wrap"><table class="tbl compact"><thead><tr><th></th><th class="r">En cours</th>${reps.map((r) => `<th class="r">${r.label}</th>`).join('')}</tr></thead>
        <tbody><tr class="sec"><td colspan="${reps.length + 2}">Revenus</td></tr>${rows('inc', UW.Eco.INC, 1)}<tr class="sec"><td colspan="${reps.length + 2}">Dépenses</td></tr>${rows('exp', UW.Eco.EXP, -1)}
        <tr class="tot"><td>Résultat</td>${[cur, ...reps].map((r) => { const n = UW.Eco.sumObj(r.inc) - UW.Eco.sumObj(r.exp); return `<td class="r ${cls(n)}">${U.signed(n)}</td>`; }).join('')}</tr>
        <tr><td>Investissements</td>${[cur, ...reps].map((r) => `<td class="r">${U.money(r.inv || 0)}</td>`).join('')}</tr></tbody></table></div>`;
    }
    return `<div class="page">${hero('finance', 'Terminal financier', 'Finance', 'Crédit, marchés et comptabilité. L\'argent travaille pour ceux qui savent le diriger.', '', '#389BFF', 0.3)}
      <div class="kpis">${UI.kpi('Dette', U.money(UW.Eco.debt(s)), '', '', 'bank')}${UI.kpi('Plafond de crédit', U.money(UW.Eco.creditLimit(s)), '', 'gold', 'cash')}${UI.kpi('Taux proposé', U.num2(UW.Eco.loanRate(s)) + ' %', `Directeur ${U.num2(s.eco.rate)} %`, '', 'trendUp')}${UI.kpi('Portefeuille', U.money(UW.Eco.stockValue(s)), `Plus-values ${U.money(s.stats.stockGains)}`, '', 'finance')}${UI.kpi('Impôt sur les sociétés', U.pct(UW.Eco.taxRate(s)), '', '', 'receipt')}</div>
      ${t.html}${body}</div>`;
  };

  /* =================== PERSONNAGE =================== */
  V.character = function (s) {
    const p = s.player;
    const home = p.home && s.properties.find((x) => x.id === p.home);
    const maxE = UW.Mods.maxEnergy(s);
    return `<div class="page">${hero('character', `Niveau ${p.level} · ${UI.title(s)}`, U.esc(p.name), `${U.num(p.xp)} / ${U.num(UW.Prog.xpNeeded(p.level))} XP vers le niveau ${p.level + 1}.`, p.sp > 0 ? chip(`${p.sp} point(s) à attribuer`, '#D6A84F', 'medal') : '', '#D6A84F', 0.6)}
    <div class="grid c21"><div class="stack">
      ${panel('Compétences', `<div class="skills">${Object.entries(D.SKILLS).map(([k, sk]) => `
        <div class="skill"><span class="skill-ico">${ico(I.SKILL[k])}</span><div><div class="row-sb"><b>${sk.name}</b><span class="mono sm gold">${p.skills[k]}/10</span></div><div class="pips" style="margin-top:6px">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.skills[k] ? 'on' : ''}"></i>`).join('')}</div><small>${sk.desc}</small></div>
        ${btn(ico('plus'), 'skillUp', [k], 'sm sq', p.sp < 1 || p.skills[k] >= 10 ? 'disabled' : '')}</div>`).join('')}</div>`, { right: `<span class="chip" style="--c:#D6A84F">${p.sp} pt${p.sp > 1 ? 's' : ''}</span>` })}
      ${panel('Métiers', V.jobSkills(s), { right: btn('Petits boulots', 'go', ['jobs'], 'xs ghost') })}
    </div><div class="stack">
      ${panel('Profil', `<div class="row" style="margin-bottom:16px"><div class="pt-frame" style="--c:#D6A84F">${Art.portrait(me(s), 72)}</div><div><h3>${U.esc(p.name)}</h3><span class="muted sm">${UI.title(s)}${s.ngPlus ? ` · NG+${s.ngPlus}` : ''}</span></div></div>
        <div class="stack" style="gap:12px">${meter('Énergie', `${Math.floor(p.energy)} / ${maxE}`, p.energy, maxE, '#389BFF')}${meter('Réputation', U.num1(p.rep), p.rep, 100, '#D6A84F')}${meter('Influence', U.num1(p.inf), p.inf, 100, '#8154D8')}${meter('Chaleur', U.num1(p.heat), p.heat, 100, p.heat > 60 ? '#F05D68' : '#E8792F')}</div>
        <hr><div class="dl"><span>Résidence</span><span>${home ? D.PTYPES[home.type].name : 'Appartement loué'}</span><span>Jours à ${D.CITY}</span><span>${s.day}</span><span>New Game +</span><span>${s.ngPlus}</span></div>`)}
      ${panel('Bonus actifs', `<div class="dl">${Object.keys(D.EFFECT_LABELS).map((k) => { const v = UW.Mods.get(s, k); if (!v) return ''; const [lab, unit] = D.EFFECT_LABELS[k]; return `<span>${lab[0].toUpperCase() + lab.slice(1)}</span><span class="pos">${unit === '%' ? '+' + U.num1(v * 100) + ' %' : '+' + U.num1(v)}</span>`; }).join('') || '<span class="muted">Aucun bonus pour l\'instant.</span><span></span>'}</div>`)}
    </div></div></div>`;
  };

  /* =================== RÉSEAU =================== */
  V.network = function (s) {
    const team = s.npcs.filter((n) => n.hired), cont = s.npcs.filter((n) => n.met && !n.hired && !n.rival), lost = s.npcs.filter((n) => n.rival);
    const t = UI.tabs('net', [['team', 'Mon réseau', team.length], ['contacts', 'Contacts', cont.length], ['lost', 'Chez les rivaux', lost.length]]);
    const list = t.cur === 'team' ? team : t.cur === 'contacts' ? cont : lost;
    const payroll = U.sum(team, (n) => n.salary);
    const roles = Object.keys(D.ROLES).map((r) => [r, UW.Mods.role(s, r)]).filter(([, v]) => v > 0);
    return `<div class="page">${hero('network', 'Hommes et femmes de l\'ombre', 'Réseau', 'Les bonnes personnes valent plus que l\'argent. Les mauvaises vous coûteront tout.', btn(`${ico('users')}Rencontrer quelqu'un · 15 énergie`, 'npcMeet', [], 'primary lg', s.player.energy < 15 ? 'disabled' : ''), '#8154D8', 0.4)}
    <div class="kpis">${UI.kpi('Membres', team.length, `${cont.length} contacts`, '', 'users')}${UI.kpi('Masse salariale', U.money(payroll), 'par mois', 'gold', 'cash')}${UI.kpi('Loyauté moyenne', team.length ? Math.round(U.sum(team, (n) => n.loyalty) / team.length) : '—', '', '', 'shield')}
      ${UI.kpi('Rôles actifs', roles.length, roles.length ? roles.slice(0, 3).map(([r]) => D.ROLES[r].name).join(' · ') : 'aucun bonus de rôle', '', 'network')}</div>
    ${t.html}${list.length ? `<div class="grid auto">${list.map((n) => V.npcCard(s, n)).join('')}</div>` : empty(t.cur === 'team' ? 'Personne pour l\'instant. Discutez avec vos contacts (relation 10), puis recrutez-les.' : 'Personne ici.', 'users')}</div>`;
  };
  V.npcCard = function (s, n, inModal) {
    const R = D.ROLES[n.role];
    const err = n.hired ? null : UW.Npc.canRecruit(s, n);
    const biz = n.assignedTo && s.businesses.find((b) => b.id === n.assignedTo);
    const rival = n.rival && UW.Rivals.get(s, n.rival);
    return `<section class="panel npc">
      <div class="npc-h">${frame(n, 62)}<div class="grow"><h4>${U.esc(UW.Npc.display(n))}</h4><small>${R.name} · compétence <span class="mono">${n.skill}/10</span></small><div class="chips" style="margin-top:6px">${n.traits.map((t) => `<span class="chip" style="--c:${D.TRAITS[t].color}" title="${U.esc(D.TRAITS[t].desc)}">${D.TRAITS[t].name}</span>`).join('')}</div></div></div>
      <p class="sm muted" style="margin:0">${R.desc}</p>
      ${meter('Relation', Math.round(n.relation), n.relation + 100, 200, n.relation >= 0 ? '#389BFF' : '#F05D68')}
      ${n.hired ? `${meter(`Loyauté → cible ${Math.round(UW.Npc.targetLoyalty(s, n))}`, Math.round(n.loyalty), n.loyalty, 100, n.loyalty > 60 ? '#36C98F' : n.loyalty > 30 ? '#D6A84F' : '#F05D68')}
        <div class="dl"><span>Salaire</span><span>${U.money(n.salary)}/mois</span><span>Souhaité</span><span class="${n.salary >= n.wanted ? 'pos' : 'neg'}">${U.money(n.wanted)}</span>${biz ? `<span>Affectation</span><span class="gold">${U.esc(biz.name)}</span>` : ''}</div>`
        : rival ? `<div class="alert" style="--a:var(--neg)">${ico('skull')}<span>Travaille pour ${rival.name}</span></div>` : `<div class="dl"><span>Salaire souhaité</span><span>${U.money(n.wanted)}/mois</span><span>Réputation requise</span><span>${UW.Npc.recruitRep(n)}</span></div>`}
      ${rival || inModal ? '' : `<div class="npc-actions">${btn(`${ico('chat')}Discuter`, 'npcTalk', [n.id], 'sm', n.lastTalk === s.day || s.player.energy < 10 ? 'disabled' : '')}${btn(`${ico('gift')}${U.money(UW.Npc.giftCost(s, n))}`, 'npcGift', [n.id], 'sm')}
        ${n.hired ? btn(`${ico('settings')}Gérer`, 'npcModal', [n.id], 'sm blue') : btn(`${ico('handshake')}Recruter`, 'npcRecruit', [n.id], 'sm primary', err ? `disabled title="${U.esc(err)}"` : '')}</div>`}
      ${!n.hired && err && !rival ? `<small class="muted">${ico('info')} ${err}</small>` : ''}
    </section>`;
  };
  V.npcModal = function (s, id) {
    const n0 = s.npcs.find((x) => x.id === id);
    UI.modal({
      title: n0 ? U.esc(n0.name) : 'Membre', eyebrow: n0 ? D.ROLES[n0.role].name : '', icon: n0 ? I.ROLE[n0.role] : 'users', live: true, wide: true,
      body: () => {
        const n = s.npcs.find((x) => x.id === id);
        if (!n || !n.hired) return empty('Cette personne ne fait plus partie du réseau.', 'users');
        return `<div class="grid c2"><div>${V.npcCard(s, n, true)}</div><div>
        <div class="ctrl"><label>Salaire mensuel</label><div class="seg">${[0.8, 0.9, 1, 1.1, 1.25, 1.5].map((x) => btn(`${Math.round(x * 100)} % · ${U.money(n.wanted * x)}`, 'npcSalary', [n.id, Math.round(n.wanted * x)], 'sm ' + (Math.abs(n.salary - n.wanted * x) < 2 ? 'on' : ''))).join('')}</div>
        <small class="muted">Au-dessus des attentes, la loyauté cible augmente${n.traits.includes('avide') ? ' (fortement : trait Avide)' : ''}.</small></div>
        <div class="ctrl"><label>Affectation</label><select data-change="npcAssign" data-args='["${n.id}"]'><option value="">Réseau (bonus de rôle global)</option>${s.businesses.map((b) => `<option value="${b.id}" ${n.assignedTo === b.id ? 'selected' : ''}>Gérer ${U.esc(b.name)}</option>`).join('')}</select>
        <small class="muted">Assigné à une entreprise, il/elle en devient le gérant (pleine efficacité pour le rôle Gérant, ½ sinon) et ne fournit plus son bonus global.</small></div>
        <div class="ctrl"><label>Relation</label><div class="seg">${btn(`${ico('chat')}Discuter · 10 én.`, 'npcTalk', [n.id], 'sm', n.lastTalk === s.day || s.player.energy < 10 ? 'disabled' : '')}${btn(`${ico('gift')}Cadeau · ${U.money(UW.Npc.giftCost(s, n))}`, 'npcGift', [n.id], 'sm')}</div></div>
        </div></div>`;
      },
      actions: [{ label: 'Congédier', act: 'npcFire', args: [id], cls: 'danger' }],
    });
  };

  /* =================== RIVAUX =================== */
  V.rivals = function (s) {
    const lb = UW.Rivals.leaderboard(s);
    const alive = s.rivals.filter((r) => r.alive);
    const maxLen = Math.max(...alive.map((r) => r.hist.length), 2);
    const top = lb.find((e) => !e.isPlayer);
    return `<div class="page">${hero('rivals', 'Guerre froide', 'Organisations rivales', 'Elles grandissent, s\'affrontent et vous attaquent. Espionnez, sabotez, négociez — ou absorbez-les.', '', '#F05D68', 0.35)}
      <div class="kpis">${UI.kpi('Rivaux actifs', alive.length, `${s.rivals.length - alive.length} éliminé(s)`, '', 'rivals')}${UI.kpi('Votre rang', `#${UW.Rivals.rank(s)}`, '', 'gold', 'ranking')}${UI.kpi('Sabotages réussis', s.stats.sabotageWins, `${s.stats.sabotageFails} échec(s)`, '', 'sword')}${UI.kpi('Plus grand rival', top ? U.money(top.nw) : '—', top ? top.name : '', '', 'crown')}</div>
      ${panel('Patrimoine des organisations · hebdomadaire', UI.chart('line', { labels: Array.from({ length: maxLen }, (_, i) => `S${i + 1}`), series: alive.map((r) => ({ name: r.name, color: r.color, data: r.hist })), format: U.money }, 230))}
      <div class="grid auto mt">${s.rivals.map((r) => {
        const nw = UW.Rivals.netWorth(s, r);
        const rank = lb.findIndex((e) => e.id === r.id) + 1;
        return mcard({
          art: Art.district(dd(r.home[0])), color: r.color, title: r.name, sub: r.boss, act: 'rivalModal', args: [r.id], cls: r.alive ? '' : 'locked',
          tl: r.truce > 0 ? chip(`Trêve ${r.truce} j`, '#36C98F', 'handshake') : '', tr: r.alive ? `<span class="lvl">#${rank}</span>` : chip('Éliminé', '#8993A5', 'skull'),
          body: `<div class="row">${Art.emblem(r.name, r.color, 40)}<p class="sm muted" style="margin:0">${r.desc}</p></div>
            ${r.alive ? `<div class="mstats"><div><label>Patrimoine</label><b>${U.money(nw)}</b></div><div><label>Affaires</label><b>${UW.Rivals.count(r)}</b></div><div><label>Rang</label><b>${r.tier}/8</b></div></div>
            ${meter('Relation', Math.round(r.relation), r.relation + 100, 200, r.relation >= 0 ? '#389BFF' : '#F05D68')}
            <div class="grid c2" style="gap:12px">${meter('Agressivité', Math.round(r.aggression * 100) + ' %', r.aggression, 1, '#F05D68')}${meter('Expansion', Math.round(r.expansion * 100) + ' %', r.expansion, 1, '#D6A84F')}</div>` : ''}`,
        });
      }).join('')}</div></div>`;
  };
  V.rivalModal = function (s, id) {
    const r0 = UW.Rivals.get(s, id);
    UI.modal({
      title: r0.name, eyebrow: r0.boss, icon: 'rivals', wide: true, live: true, art: Art.district(dd(r0.home[0]), 'l'),
      body: () => {
        const r = UW.Rivals.get(s, id);
        if (!r.alive) return `<p>Cette organisation a disparu.</p>`;
        const intel = s.day - r.intel < 28;
        return `<div class="rival-h">${Art.emblem(r.name, r.color, 52)}<p class="muted" style="margin:0">${r.desc}</p></div>
        <div class="kpis sm">${UI.kpi('Patrimoine', U.money(UW.Rivals.netWorth(s, r)))}${UI.kpi('Trésorerie', intel ? U.money(r.cash) : '???', intel ? 'renseignements à jour' : 'espionnez pour savoir')}${UI.kpi('Affaires', UW.Rivals.count(r), `Rang ${r.tier}/8`)}${UI.kpi('Relation', Math.round(r.relation), r.truce > 0 ? `Trêve ${r.truce} j` : '')}</div>
        <div class="seg">${btn(`${ico('eye')}Espionner · ${U.money(UW.Rivals.spyCost(s, r))}`, 'rivalSpy', [r.id], 'sm blue')}${btn(`${ico('handshake')}Trêve · ${U.money(UW.Rivals.truceCost(s, r))}`, 'rivalTruce', [r.id], 'sm')}
          ${UW.Rivals.canAbsorb(s, r) ? btn(`${ico('crown')}Absorber · ${U.money(UW.Rivals.absorbCost(s, r))}`, 'rivalAbsorb', [r.id], 'sm primary') : ''}</div>
        <p class="muted sm">Sabotage : ${U.money(UW.Rivals.sabotageCost(s, r))} + 25 énergie · réussite <b class="num">${Math.round(UW.Rivals.sabotageChance(s, r) * 100)} %</b> · génère de la chaleur. Rachat : ${U.money(UW.Rivals.buyoutCost(s, r))} (converti en entreprise à vous).</p>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quartier</th><th class="r">Affaires</th><th class="r">Leur contrôle</th><th class="r">Le vôtre</th><th class="r">Opérations</th></tr></thead>
        ${D.DISTRICTS.filter((d) => r.presence[d.id] > 0).map((d) => { const c = UW.Rivals.control(s, d.id); return `<tr><td>${d.name}${r.home.includes(d.id) ? ` ${chip('Fief', '#D6A84F')}` : ''}</td><td class="r">${r.presence[d.id]}</td><td class="r">${U.pct(c.rivals[r.id] || 0)}</td><td class="r gold">${U.pct(c.player)}</td>
          <td class="r nowrap">${btn(`${ico('sword')}Saboter`, 'rivalSabotage', [r.id, d.id], 'xs danger')}${btn(`${ico('cash')}Racheter`, 'rivalBuyout', [r.id, d.id], 'xs')}</td></tr>`; }).join('')}</table></div>`;
      },
    });
  };

  /* =================== INFLUENCE =================== */
  V.influence = function (s) {
    const f = (UI.st.form = UI.st.form || {});
    const don = +f.donation || Math.round(Math.max(500, UW.Eco.netWorth(s) * 0.01) / 100) * 100;
    return `<div class="page">${hero('influence', 'Pouvoir & image', 'Influence', 'Réputation, pouvoir politique et attention policière. Ce qui ne s\'achète pas se négocie.', '', '#8154D8', 0.55)}
    <div class="kpis">${UI.kpi('Réputation', U.num1(s.player.rep), 'quartiers, recrues, crédit', 'gold', 'star')}${UI.kpi('Influence', U.num1(s.player.inf), 'licences, impôts', '', 'influence')}${UI.kpi('Chaleur', `<span class="${s.player.heat > 45 ? 'neg' : ''}">${U.num1(s.player.heat)}</span>`, s.player.heat > 45 ? 'Descentes de police possibles' : 'Sous contrôle', '', 'flame')}${UI.kpi('Impôt sur les sociétés', U.pct(UW.Eco.taxRate(s)), 'réduit par influence & comptables', '', 'receipt')}${UI.kpi('Quartiers dominés', UW.Rivals.dominated(s).length, '', '', 'crown')}</div>
    <div class="grid c21"><div class="stack">${panel('Opérations', `<div class="acts">${UW.Prog.INFLUENCE.map((a) => {
      const lock = a.lock(s); const c = a.cost(s);
      return `<div class="act ${lock ? 'locked' : ''}"><span class="act-ico">${ico(lock ? 'lock' : I.INF[a.id])}</span><div><b>${a.name}</b><small>${a.desc}</small></div>${lock ? chip(lock, '#F05D68', 'lock') : btn(U.money(c), 'influence', [a.id], 'sm', s.player.cash < c ? 'disabled' : '')}</div>`;
    }).join('')}</div>`)}
      ${panel('Mécénat', `<p class="muted sm" style="margin-top:0">Les dons améliorent votre réputation (rendement décroissant). Total donné : <span class="num">${U.money(s.stats.donated)}</span>.</p>
        <div class="seg" style="display:flex"><input type="number" min="0" step="100" value="${don}" data-change="form" data-args='["donation"]' style="flex:1">${btn(`${ico('gift')}Faire un don`, 'donate', [don], 'primary', s.player.cash < don ? 'disabled' : '')}</div>`)}</div>
      <div class="stack">${panel('Jauges', `<div class="stack" style="gap:14px">${meter('Réputation', U.num1(s.player.rep), s.player.rep, 100, '#D6A84F')}${meter('Influence', U.num1(s.player.inf), s.player.inf, 100, '#8154D8')}${meter('Chaleur', U.num1(s.player.heat), s.player.heat, 100, s.player.heat > 60 ? '#F05D68' : '#E8792F')}</div>`)}
      ${panel('Règles du jeu', `<div class="acts">
        <div class="act"><span class="act-ico">${ico('flame')}</span><div><b>Chaleur</b><small>Monte avec les activités louches et les sabotages. Au-delà de 45, risque de descente. Baisse plus vite avec avocats, informateurs et flics.</small></div><span></span></div>
        <div class="act"><span class="act-ico">${ico('star')}</span><div><b>Réputation</b><small>Ouvre Néon (15), Centre (25), Belle-Rive (40), Les Hauteurs (60).</small></div><span></span></div>
        <div class="act"><span class="act-ico">${ico('influence')}</span><div><b>Influence</b><small>Casino (50), banque privée (70). Baisse lentement au-dessus de 15.</small></div><span></span></div></div>`)}</div></div></div>`;
  };

  /* =================== MISSIONS =================== */
  V.missions = function (s) {
    const cur = s.missions.main;
    return `<div class="page">${hero('missions', `Chapitre ${Math.min(cur + 1, D.MAIN.length)} sur ${D.MAIN.length}`, 'Missions', 'L\'histoire de votre ascension et les contrats de vos contacts.', '', '#D6A84F', 0.7)}
    <div class="grid c12"><div class="stack">${panel('Chapitres', `<div class="chapters">${D.MAIN.map((m, i) => {
      const done = i < cur, now = i === cur;
      return `<div class="chap ${done ? 'done' : now ? 'now' : 'future'}"><span class="chap-n">${done ? ico('check') : String(i + 1).padStart(2, '0')}</span><div class="chap-b">
        <b>${now || done ? m.title : 'Chapitre verrouillé'}</b>
        ${now ? `<small>${m.desc}</small>${UI.bar(Math.min(1, m.prog(s)), 1, '#D6A84F', '', 'lg glow')}<div class="row-sb"><span class="mono sm muted">${m.txt(s)}</span>${reward(m.reward)}</div>` : done ? `<small>${m.desc}</small>` : ''}</div></div>`;
    }).join('')}</div>`)}</div>
    <div class="stack">
      ${panel(`Contrats actifs · ${s.missions.side.length}/${UW.Missions.MAX_ACTIVE}`, s.missions.side.length ? s.missions.side.map((m) => {
        const t = UW.Missions.tpl(m.tid); const g = s.npcs.find((n) => n.id === m.giver); const left = m.deadline - s.day;
        return `<div class="mission"><div class="row-sb"><h4>${m.title}</h4><span class="chip" style="--c:${left < 5 ? '#F05D68' : '#389BFF'}">${ico('clock')}${left} j</span></div><small class="muted">${m.desc}</small>
          ${UI.bar(m.days - left, m.days, left < 5 ? '#F05D68' : '#389BFF')}
          <div class="row-sb sm"><span class="mono muted">Progression : ${t.prog(s, m)}</span>${reward(m.reward)}</div>
          <div class="row-sb">${g ? `<div class="row" style="gap:8px">${Art.portrait(g, 26)}<small class="muted">${U.esc(UW.Npc.display(g))}</small></div>` : '<span></span>'}${btn('Abandonner', 'missionAbandon', [m.id], 'xs ghost')}</div></div>`;
      }).join('') : empty('Aucun contrat en cours.', 'missions'))}
      ${panel('Propositions de la semaine', s.missions.offers.length ? s.missions.offers.map((m) => {
        const g = s.npcs.find((n) => n.id === m.giver);
        return `<div class="mission offer"><div class="row-sb"><h4>${m.title}</h4><span class="chip" style="--c:#8993A5">${ico('clock')}${m.days} j</span></div><small class="muted">${m.desc}</small>
          <div class="row-sb">${g ? `<div class="row" style="gap:8px">${Art.portrait(g, 26)}<small class="muted">${U.esc(UW.Npc.display(g))}</small></div>` : '<small class="muted">Commanditaire anonyme</small>'}${reward(m.reward)}</div>
          <div>${btn(`${ico('check')}Accepter le contrat`, 'missionAccept', [m.id], 'sm primary', s.missions.side.length >= UW.Missions.MAX_ACTIVE ? 'disabled' : '')}</div></div>`;
      }).join('') : empty('Revenez lundi prochain.', 'clock'))}
    </div></div></div>`;
  };

  /* =================== AMÉLIORATIONS =================== */
  V.upgrades = function (s) {
    const total = D.UPGRADE_LINES.length * D.UPGRADE_TIERS;
    const count = UW.Prog.upgradeCount(s);
    return `<div class="page">${hero('upgrades', `${count} / ${total} acquises`, 'Améliorations', 'Dix-huit lignes de recherche, vingt rangs chacune. Chaque rang compte.', `<div style="width:260px">${meter('Progression globale', Math.round((count / total) * 100) + ' %', count, total, '#D6A84F')}</div>`, '#389BFF', 0.4)}
    <div class="grid auto">${D.UPGRADE_LINES.map((l) => {
      const t = s.upgrades[l.id] || 0;
      const maxed = t >= D.UPGRADE_TIERS;
      const req = UW.Prog.upgradeReq(l, t);
      const c = maxed ? 0 : UW.Prog.upgradeCost(s, l, t);
      const eff = l.effects.map(([k, per]) => { const [lab, unit] = D.EFFECT_LABELS[k]; const fm = (x) => (unit === '%' ? U.num1(x * 100) + ' %' : U.num1(x)); return `${lab[0].toUpperCase() + lab.slice(1)} <b>+${fm(per * t)}</b>${maxed ? '' : ` <span class="dim">→ +${fm(per * (t + 1))}</span>`}`; }).join('<br>');
      return `<section class="panel upg ${s.player.level < l.lvl ? 'locked' : ''}"><div class="upg-h"><span class="upg-ico">${ico(I.UPG[l.id])}</span><div class="grow"><h4>${l.name}</h4><span class="mono sm muted">Rang ${t} / ${D.UPGRADE_TIERS}</span></div></div>
        <div class="pips sm">${Array.from({ length: D.UPGRADE_TIERS }, (_, i) => `<i class="${i < t ? 'on' : ''}"></i>`).join('')}</div>
        <div class="eff">${eff}</div>
        ${maxed ? chip('Ligne complète', '#36C98F', 'check') : s.player.level < req ? chip(`Niveau ${req} requis`, '#F05D68', 'lock') : btn(`${ico('upgrades')}Rang ${t + 1} · ${U.money(c)}`, 'upgradeBuy', [l.id], 'sm primary block', s.player.cash < c ? 'disabled' : '')}</section>`;
    }).join('')}</div></div>`;
  };

  /* =================== STATISTIQUES =================== */
  V.stats = function (s) {
    const r = UI.st.histRange;
    const monthly = r === 0;
    const h = monthly ? s.hist.monthly : s.hist.daily.slice(-r);
    const labels = h.map((x) => (monthly ? x.label : U.date(x.d).short));
    const byBiz = s.businesses.map((b) => ({ label: b.name, value: Math.round(UW.Biz.avgNet(b)), color: D.CATS[D.BTYPES[b.type].cat].color })).sort((a, b) => b.value - a.value).slice(0, 12);
    const catMap = {}, distMap = {};
    s.businesses.forEach((b) => { const c = D.BTYPES[b.type].cat; catMap[c] = (catMap[c] || 0) + (b.lastRev || 0); distMap[b.district] = (distMap[b.district] || 0) + (b.lastRev || 0); });
    const st = s.stats;
    const statRows = [['Jours joués', s.day], ['Total encaissé', U.money(st.totalEarned)], ['Total dépensé', U.money(st.totalSpent)], ['CA cumulé', U.money(st.bizRevenue)], ['Impôts payés', U.money(st.taxesPaid)], ['Amendes', U.money(st.finesPaid)],
      ['Petits boulots', st.hustles], ['Entreprises ouvertes', st.bizOpened], ['Niveaux achetés', st.bizUpgrades], ['Biens achetés', st.propsBought], ['Recrues', st.recruits], ['Sabotages (ok / raté)', `${st.sabotageWins} / ${st.sabotageFails}`],
      ['Missions (ok / échec)', `${st.sideDone} / ${st.sideFailed}`], ['Événements', st.events], ['Plus-values', U.money(st.stockGains)], ['Dons', U.money(st.donated)], ['Patrimoine record', U.money(st.peakNW)]];
    return `<div class="page">${hero('stats', 'Intelligence économique', 'Statistiques', 'Survolez les graphiques pour le détail de chaque jour.', `<div class="seg joined">${[[30, '30 j'], [90, '90 j'], [365, '1 an'], [0, 'Mensuel']].map(([v, l]) => btn(l, 'histRange', [v], 'sm ' + (r === v ? 'on' : ''))).join('')}</div>`, '#389BFF', 0.25)}
    <div class="grid c2">
      ${panel('Patrimoine & trésorerie', UI.chart('line', { labels, series: [{ name: 'Patrimoine', color: '#D6A84F', data: h.map((x) => x.nw) }, { name: 'Trésorerie', color: '#389BFF', data: h.map((x) => x.cash) }], area: true, format: U.money }))}
      ${panel(monthly ? 'Revenus & dépenses mensuels' : 'Revenus & dépenses quotidiens', UI.chart('line', { labels, series: [{ name: 'Revenus', color: '#36C98F', data: h.map((x) => x.inc) }, { name: 'Dépenses', color: '#F05D68', data: h.map((x) => x.exp) }], format: U.money }))}
      ${panel('Réputation · influence · chaleur', UI.chart('line', { labels, series: [{ name: 'Réputation', color: '#D6A84F', data: h.map((x) => x.rep) }, { name: 'Influence', color: '#8154D8', data: h.map((x) => x.inf) }, { name: 'Chaleur', color: '#E8792F', data: h.map((x) => x.heat) }] }))}
      ${panel('Bourse & inflation', monthly ? empty('Disponible en vue quotidienne.', 'stats') : UI.chart('line', { labels, series: [{ name: 'Indice boursier', color: '#389BFF', data: h.map((x) => x.mkt) }, { name: 'Inflation ×100', color: '#E8792F', data: h.map((x) => x.infl * 100) }], zero: false }))}
      ${panel('Résultat moyen par entreprise · €/jour', byBiz.length ? UI.chart('bars', { items: byBiz, format: U.money }, Math.max(120, byBiz.length * 26 + 16)) : empty('Aucune entreprise.', 'business'))}
      ${panel('CA par catégorie', Object.keys(catMap).length ? UI.chart('donut', { items: Object.entries(catMap).map(([k, v]) => ({ label: D.CATS[k].name, value: v, color: D.CATS[k].color })), format: U.money, title: 'CA / jour' }, 210) : empty('Aucune donnée.', 'stats'))}
      ${panel('CA par quartier', Object.keys(distMap).length ? UI.chart('donut', { items: Object.entries(distMap).map(([k, v]) => ({ label: dd(k).name, value: v, color: dColor(dd(k)) })), format: U.money, title: 'CA / jour' }, 210) : empty('Aucune donnée.', 'map'))}
      ${panel('Compteurs', `<div class="dl">${statRows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>`)}
    </div></div>`;
  };

  /* =================== SUCCÈS =================== */
  V.achievements = function (s) {
    const n = Object.keys(s.achievements).length;
    return `<div class="page">${hero('achievements', `${n} / ${D.ACHIEVEMENTS.length} débloqués`, 'Succès', 'Les marques de votre légende.', `<div style="width:260px">${meter('Collection', Math.round((n / D.ACHIEVEMENTS.length) * 100) + ' %', n, D.ACHIEVEMENTS.length, '#D6A84F')}</div>`, '#D6A84F', 0.8)}
    <div class="grid auto-s">${D.ACHIEVEMENTS.map((a) => {
      const got = s.achievements[a.id];
      return `<section class="panel ach ${got ? 'got' : ''}"><span class="ach-ico">${ico(got ? I.ach(a.id) : 'lock')}</span><div class="grow"><b>${a.name}</b><small>${a.desc}</small><span class="reward" style="margin-top:4px">${UW.Prog.rewardText(a.reward)}${got ? ` · J${got}` : ''}</span></div></section>`;
    }).join('')}</div></div>`;
  };

  /* =================== CLASSEMENT =================== */
  V.ranking = function (s) {
    const lb = UW.Rivals.leaderboard(s);
    const hof = UW.State.hof();
    return `<div class="page">${hero('ranking', 'Le pouvoir se mesure en euros', 'Classement des empires', `Vous êtes n°${UW.Rivals.rank(s)} sur ${lb.length}.`, '', '#D6A84F', 0.6)}
    <div class="grid c2">${panel('Classement en direct', `<div class="lb">${lb.map((e, i) => `<div class="lb-row ${e.isPlayer ? 'me' : ''}"><span class="lb-pos">${i + 1}</span>${e.isPlayer ? `<div class="pt-frame" style="--c:#D6A84F">${Art.portrait(me(s), 40)}</div>` : Art.emblem(e.name, e.color, 38)}<div class="grow"><b>${U.esc(e.name)}</b><small>${U.esc(e.boss)}</small></div><span class="lb-nw ${e.isPlayer ? 'gold' : ''}">${U.money(e.nw)}</span></div>`).join('')}</div>`)}
    <div class="stack">${panel('Rapport de force', UI.chart('bars', { items: lb.map((e) => ({ label: e.name, value: e.nw, color: e.color })), format: U.money }, lb.length * 26 + 16))}
    ${panel('Panthéon · parties terminées', hof.length ? `<div class="lb">${hof.map((h, i) => `<div class="lb-row"><span class="lb-pos">${i + 1}</span><span class="ach-ico" style="width:38px;height:38px">${ico('crown')}</span><div class="grow"><b>${U.esc(h.name)}${h.ngPlus ? ` <span class="chip" style="--c:#8154D8">NG+${h.ngPlus}</span>` : ''}</b><small>Niv. ${h.level} · ${h.day} jours · chapitre ${h.chapter}</small></div><span class="lb-nw">${U.money(h.nw)}</span></div>`).join('')}</div>` : empty('Prenez votre retraite (Héritage) pour inscrire votre nom ici.', 'crown'))}</div></div></div>`;
  };

  /* =================== HÉRITAGE / NG+ =================== */
  V.prestige = function (s) {
    const nw = UW.Eco.netWorth(s);
    const gain = UW.State.prestigeFor(nw);
    return `<div class="page">${hero('prestige', 'New Game +', 'Héritage', 'Transformez votre empire en légende, puis recommencez plus fort.', '', '#8154D8', 0.7)}
    <div class="kpis">${UI.kpi('Points de prestige', s.prestigePts, '', 'gold', 'prestige')}${UI.kpi('New Game +', s.ngPlus, `Rivaux +${s.ngPlus * 25} %`, '', 'rivals')}${UI.kpi('Prestige si retraite', `+${gain}`, '√(patrimoine / 10 000)', '', 'crown')}</div>
    <div class="grid c21">${panel('Héritages permanents', `<div class="acts">${D.LEGACY.map((l) => {
      const r = s.legacy[l.id] || 0; const c = UW.State.legacyCost(l, r);
      return `<div class="act"><span class="act-ico" style="color:var(--violet)">${ico('prestige')}</span><div><b>${l.name} <span class="mono sm muted">${r}/${l.max}</span></b><small>${l.desc}</small><div class="pips sm" style="margin-top:6px;max-width:200px">${Array.from({ length: l.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</div></div>${r >= l.max ? chip('Max', '#36C98F', 'check') : btn(`${c} pt${c > 1 ? 's' : ''}`, 'legacyBuy', [l.id], 'sm', s.prestigePts < c ? 'disabled' : '')}</div>`;
    }).join('')}</div>`)}
    ${panel('Prendre sa retraite', `<p style="margin-top:0">La retraite inscrit votre empire au Panthéon, vous rapporte <b class="gold">${gain} point(s) de prestige</b>, puis démarre une nouvelle partie (NG+${s.ngPlus + 1}) avec 500 € et vos héritages. Les rivaux seront plus puissants.</p>
      ${UW.State.canRetire(s) ? btn(`${ico('crown')}Prendre ma retraite…`, 'retire', [], 'primary block') : `<div class="alert" style="--a:var(--blue);margin-bottom:12px">${ico('lock')}<span>Disponible dès 1 M€ de patrimoine net (actuel : ${U.money(nw)}).</span></div>${UI.bar(nw, 1e6, '#D6A84F', '', 'lg')}`}`, { cls: 'feature' })}</div></div>`;
  };

  /* =================== JOURNAL =================== */
  V.journal = function (s) {
    const t = UI.tabs('log', [['all', 'Tout'], ['good', 'Positif'], ['bad', 'Négatif'], ['event', 'Événements'], ['story', 'Histoire'], ['news', 'Actualités']]);
    const head = hero('journal', 'Archives', 'Journal', `Les ${s.log.length} dernières entrées de votre ascension.`, '', '#8993A5', 0.3);
    if (t.cur === 'news') return `<div class="page">${head}${t.html}${panel('', s.news.length ? `<ul class="feed big">${s.news.map((n) => `<li>${ico('newspaper')}<div>${U.esc(n.text)}<span class="t">${U.date(n.day).label}</span></div></li>`).join('')}</ul>` : empty('Aucune actualité.', 'newspaper'))}</div>`;
    const list = s.log.filter((l) => t.cur === 'all' || l.type === t.cur);
    return `<div class="page">${head}${t.html}${panel('', list.length ? `<ul class="feed big">${list.map(UI.feedItem).join('')}</ul>` : empty('Rien dans cette catégorie.', 'journal'))}</div>`;
  };

  /* =================== SAUVEGARDES =================== */
  V.system = function (s) {
    return `<div class="page">${hero('system', 'Paramètres', 'Sauvegardes', 'Sauvegarde automatique chaque lundi et à la fermeture de l\'onglet.', '', '#8993A5', 0.2)}
    <div class="grid c2"><div class="stack">${panel('Emplacements', UW.State.SLOTS.map((sl) => {
      const m = UW.State.meta(sl);
      return `<div class="slot ${m && !m.corrupt ? 'filled' : ''}"><span class="slot-ico">${ico(sl === 'auto' ? 'clock' : 'system')}</span><div class="grow"><b>${sl === 'auto' ? 'Sauvegarde automatique' : 'Emplacement ' + sl}</b><br>${m ? (m.corrupt ? '<small class="neg">Corrompu</small>' : `<small class="muted">${U.esc(m.name)} · niv. ${m.level} · jour ${m.day} · <span class="num">${U.money(m.nw)}</span>${m.ngPlus ? ` · NG+${m.ngPlus}` : ''}<br>${new Date(m.savedAt).toLocaleString('fr-FR')}</small>`) : '<small class="muted">Vide</small>'}</div>
        <div class="seg">${sl !== 'auto' ? btn('Sauver', 'save', [sl], 'sm primary') : ''}${m && !m.corrupt ? btn('Charger', 'load', [sl], 'sm') : ''}${m ? btn(ico('x'), 'deleteSlot', [sl], 'sm sq danger', 'title="Supprimer"') : ''}</div></div>`;
    }).join(''))}
    ${panel('Fichiers', `<p class="muted sm" style="margin-top:0">Exportez votre partie pour la conserver hors du navigateur ou la transférer.</p><div class="seg">${btn(`${ico('arrow')}Exporter (.json)`, 'exportSave', [], 'sm')}<label class="btn sm file">${ico('folder')}Importer…<input type="file" accept=".json,application/json" data-change="importSave"></label></div>`)}</div>
    <div class="stack">${panel('Paramètres', `
      <label class="field"><span>Événements aléatoires</span><select data-change="eventMode">${[['minor', 'Fenêtre seulement s\'il faut décider'], ['auto', 'Fenêtre seulement pour les crises'], ['all', 'Toujours une fenêtre']].map(([v, l]) => `<option value="${v}" ${UW.Events.mode(s) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="muted sm" style="margin:4px 0 10px">Les événements réglés automatiquement s'affichent en message discret et restent dans le journal. En mode « crises », le premier choix proposé est appliqué.</p>
      <label class="check"><input type="checkbox" ${s.settings.pauseOnEvent ? 'checked' : ''} data-change="setting" data-args='["pauseOnEvent"]'> Mettre en pause lors d'un événement</label>
      <label class="check"><input type="checkbox" ${s.settings.autosave ? 'checked' : ''} data-change="setting" data-args='["autosave"]'> Sauvegarde automatique hebdomadaire</label>
      <h4>Raccourcis clavier</h4><div class="dl"><span>Pause / reprise</span><span>Espace</span><span>Vitesse ×1 à ×8</span><span>1 – 4</span><span>Jour suivant</span><span>N</span><span>Fermer une fenêtre</span><span>Échap</span></div>`)}
    ${panel('Audio', (() => { const c = UW.Sound.cfg; const rng = (k, label) => `<label class="field range"><span>${label} <b class="num">${Math.round(c[k] * 100)} %</b></span><input type="range" min="0" max="100" step="5" value="${Math.round(c[k] * 100)}" data-change="audioVol" data-args='["${k}"]'></label>`;
      return `<label class="check"><input type="checkbox" ${c.muted ? '' : 'checked'} data-change="audioMute"> Son activé</label>
      <label class="check"><input type="checkbox" ${c.musicOn ? 'checked' : ''} data-change="audioMusic"> Musique d'ambiance</label>${rng('sfx', 'Effets')}${rng('music', 'Musique')}
      <div class="row-sb sm"><span class="muted">Morceau : <b style="color:var(--txt)">${{ 'lights-at-night': 'Lights at Night', 'midnight-drive': 'Midnight Drive', 'electric-city': 'Electric City' }[UW.Sound.nowPlaying()]}</b></span>${btn(`${ico('next')}Suivant`, 'audioNext', [], 'xs')}</div>
      <p class="muted sm" style="margin:8px 0 0">Sons et musiques libres de droits (CC0) : Kenney, Tsorthan Grove, congusbongus. Voir assets/audio/CREDITS.md.</p>`; })())}
    ${panel('Partie', `<div class="seg">${btn('Relancer le tutoriel', 'tutoRestart', [], 'sm')}${btn('Retour à l\'écran titre', 'toTitle', [], 'sm')}${btn('Nouvelle partie', 'newGamePrompt', [], 'sm danger')}</div>`)}</div></div></div>`;
  };

  /* =================== MODALES SPÉCIALES =================== */
  V.eventModal = function (s, qi) {
    const q = s.queue[qi];
    const ev = UW.Events.get(q.id);
    let text = '', choices = [];
    try { text = ev.text(s, q.ctx); choices = ev.choices(s, q.ctx); } catch (e) {
      s.queue.splice(qi, 1);
      return UI.processQueue();
    }
    const [icon] = I.EVENT[ev.id] || ['alert'];
    UI.modal({
      title: ev.title, eyebrow: `Événement · ${U.date(s.day).label}`, icon, locked: true, cls: 'event', art: Art.event(ev.id),
      body: `<p class="ev-text">${text}</p><div class="choices">${choices.map((c, i) => `<button class="choice" data-act="eventChoice" data-args="[${qi},${i}]" ${c.disabled ? 'disabled' : ''}><span><b>${c.label}</b>${c.hint ? `<small>${c.hint}</small>` : ''}</span>${ico('arrow')}</button>`).join('')}</div>`,
    });
  };
  V.resultModal = function (title, text, icon = 'info') {
    let art = '', eyebrow = '';
    icon = String(icon);
    if (icon.startsWith('ev:')) { const id = icon.slice(3); art = Art.event(id); icon = (I.EVENT[id] || ['info'])[0]; eyebrow = 'Conséquences'; }
    else if (icon === 'welcome') { art = Art.hero(); icon = 'city'; eyebrow = 'Arrivée'; }
    else if (!I.P[icon]) icon = 'info';
    UI.modal({ title, icon, art, eyebrow, cls: art ? 'story' : '', body: `<p class="ev-text">${text}</p>`, actions: [{ label: 'Continuer', act: 'closeModal', cls: 'primary' }] });
  };
  V.chapterModal = function (s, q) {
    const done = D.MAIN.find((m) => m.id === q.done);
    const next = D.MAIN.find((m) => m.id === q.next);
    UI.modal({
      title: done.title, eyebrow: 'Chapitre accompli', icon: 'missions', cls: 'story', art: Art.page('missions', '#D6A84F', 0.7),
      body: `<p>${reward(done.reward)}</p><hr><span class="eyebrow">Chapitre suivant</span><h3 style="margin:6px 0">${next.title}</h3><p class="muted">${next.desc}</p>`,
      actions: [{ label: `En avant${ico('arrow')}`, act: 'closeModal', cls: 'primary' }],
    });
  };
  V.victoryModal = function (s) {
    UI.modal({
      title: `Empereur de ${D.CITY}`, eyebrow: `Jour ${s.day}`, icon: 'crown', cls: 'story', art: Art.hero(),
      body: `<p class="ev-text">Plus personne à ${D.CITY} ne prend une décision sans vous consulter. Les rivaux sont soumis ou ruinés.</p><p class="muted">Continuez à faire grandir votre empire, ou prenez votre retraite pour inscrire votre nom au Panthéon et démarrer une <b>New Game +</b>.</p>`,
      actions: [{ label: 'Voir l\'héritage', act: 'go', args: ['prestige'] }, { label: 'Continuer à régner', act: 'closeModal', cls: 'primary' }],
    });
  };

  /* =================== ÉCRAN TITRE =================== */
  V.LOGO = '<img class="logo-mark" src="assets/logo-mark.svg" alt="">';
  V.title = function () {
    const last = UW.State.lastSlot();
    const lastMeta = last && UW.State.meta(last);
    const slots = UW.State.SLOTS.map((sl) => [sl, UW.State.meta(sl)]).filter(([, m]) => m && !m.corrupt);
    return `<div class="title-bg"><div class="art ${Art.cls('title-bg', { w: 1920, h: 1080, accent: '#389BFF', warm: 0.85, density: 0.9, tall: 0.55, hero: true, heroX: 0.72 })}"></div></div>
    <div class="title-in">
      <img class="logo-lockup" src="assets/logo.svg" alt="UNDERWORLD — De zéro à empire">
      <div class="title-card">
        ${lastMeta && !lastMeta.corrupt ? `<button class="btn primary lg block" data-act="load" data-args='["${last}"]'>${ico('play')}Continuer · ${U.esc(lastMeta.name)}, jour ${lastMeta.day}</button>` : ''}
        <label class="field" style="margin:4px 0 0"><span>Votre nom</span><input id="newName" maxlength="24" placeholder="Ex. Alex Moreau"></label>
        <button class="btn ${lastMeta ? '' : 'primary'} lg block" data-act="newGame">${ico('plus')}Nouvelle partie</button>
        ${slots.length ? `<div class="title-slots"><span class="eyebrow">Charger une partie</span>${slots.map(([sl, m]) => `<button class="btn sm" data-act="load" data-args='["${sl}"]'><span>${sl === 'auto' ? 'Auto' : 'Slot ' + sl} · ${U.esc(m.name)}</span><span class="muted">J${m.day} · ${U.money(m.nw)}</span></button>`).join('')}</div>` : ''}
        <label class="btn sm ghost file">${ico('folder')}Importer une sauvegarde<input type="file" accept=".json,application/json" data-change="importSave"></label>
      </div>
      <p class="title-foot">500 €, un appartement loué, aucun réseau. ${D.CITY} vous attend.</p>
      <nav class="title-links" aria-label="Informations"><a href="guide.html">Guide du jeu</a><a href="confidentialite.html">Confidentialité</a><a href="mentions-legales.html">Mentions légales</a>${UW.Ads && UW.Ads.enabled() ? '<button type="button" data-act="adsConsent">Gérer les cookies</button>' : ''}</nav>
    </div>`;
  };
})(window.UW);
