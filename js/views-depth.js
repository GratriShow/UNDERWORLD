/* UNDERWORLD — écrans Ambitions et Opportunités, et enrichissements d'affichage (contrats, PNJ, rivaux, monde). */
(function (UW) {
  const U = UW.U, D = UW.D;
  const V = UW.Views, UI = UW.UI, Art = UW.Art, Go = UW.Goals, O = UW.Opps, W = UW.World;
  const ico = (n, c) => UW.Icons.svg(n, c);
  const chip = (t, color, icon) => `<span class="chip" style="${color ? `--c:${color}` : ''}">${icon ? ico(icon) : ''}${t}</span>`;
  const btn = (...a) => UI.btn(...a);
  const panel = (title, body, o = {}) => `<section class="panel ${o.cls || ''}">${title ? `<div class="panel-h"><h3>${title}</h3>${o.right || ''}</div>` : ''}<div class="panel-b">${body}</div></section>`;
  const empty = (t, icon = 'info') => `<div class="empty">${ico(icon)}<span>${t}</span></div>`;
  const meter = (label, val, v, max, color) => `<div class="meter"><div class="row-sb"><span>${label}</span><b>${val}</b></div>${UI.bar(v, max, color)}</div>`;
  const reward = (r) => `<span class="reward">${ico('gift')}${UW.Prog.rewardText(r)}</span>`;
  const dname = (id) => D.DISTRICTS.find((d) => d.id === id).name;
  const hero = (key, eyebrow, title, sub, side = '', accent = '#389BFF', warm = 0.5) => `
    <header class="page-hero"><div class="art ${Art.page(key, accent, warm)}"></div>
      <div class="ph-in"><div><span class="eyebrow">${eyebrow}</span><h2 class="ph-title">${title}</h2>${sub ? `<p class="ph-sub">${sub}</p>` : ''}</div>${side ? `<div class="ph-side">${side}</div>` : ''}</div></header>`;

  UW.Icons.P.goals = UW.Icons.P.target;
  UW.Icons.P.opportunities = UW.Icons.P.sparkle;

  /* =================== AMBITIONS =================== */
  const TIER = { short: ['Court terme', '#389BFF'], medium: ['Moyen terme', '#D6A84F'], long: ['Long terme', '#8154D8'] };
  V.goalRow = function (s, id, tier) {
    const d = Go.def(id); const p = Go.progress(s, id);
    let txt = ''; try { txt = Math.round(p * 100) + ' %'; } catch (e) { txt = ''; }
    return `<div class="goal"><div class="row-sb"><b>${d.title}</b>${tier !== 'path' ? `<button class="btn xs ghost" data-act="goalReroll" data-args='${U.esc(JSON.stringify([tier, id]))}' title="Remplacer (1 fois par semaine)">${ico('upgrades')}</button>` : ''}</div>
      <small class="muted">${d.desc}</small>${UI.bar(p, 1, TIER[tier] ? TIER[tier][1] : '#36C98F')}<div class="row-sb sm"><span class="mono muted">${txt}</span>${reward(Go.reward(s, tier))}</div></div>`;
  };
  V.goals = function (s) {
    const g = Go.ensure(s);
    const path = g.path && Go.PATHS[g.path];
    const wkLeft = 7 - ((s.day - 1) % 7);
    let pathHtml;
    if (!path) {
      pathHtml = `<p class="muted" style="margin-top:0">${s.player.level < 3 ? `Au niveau 3, vous pourrez choisir une voie. Chacune transforme votre façon de jouer, avec ses forces et ses faiblesses.` : 'Choisissez la voie qui vous ressemble. Vous pourrez en changer plus tard, mais cela coûte cher.'}</p>
      <div class="grid auto">${Object.entries(Go.PATHS).map(([id, p]) => `<section class="panel path-card" style="--c:${p.color}"><div class="panel-b"><div class="row"><span class="mg-ico" style="--c:${p.color}">${ico(p.icon)}</span><div><h3>${p.name}</h3><small class="muted">${p.tagline}</small></div></div>
        <ul class="pc">${p.pros.map((x) => `<li class="pos">${ico('check')}${x}</li>`).join('')}${p.cons.map((x) => `<li class="neg">${ico('minus')}${x}</li>`).join('')}</ul>
        <small class="muted">Objectifs : ${p.chain.map((c) => Go.def(c).title).join(' → ')}</small>
        <div style="margin-top:10px">${btn(`${ico('check')}Choisir cette voie`, 'pathChoose', [id], 'sm primary block', s.player.level < 3 ? 'disabled' : '')}</div></div></section>`).join('')}</div>`;
    } else {
      const cd = Math.max(0, 56 - (s.day - g.pathDay));
      pathHtml = `<div class="row" style="align-items:flex-start;gap:16px;flex-wrap:wrap"><span class="mg-ico" style="--c:${path.color};width:56px;height:56px">${ico(path.icon)}</span><div class="grow"><h3>${path.name}</h3><small class="muted">${path.tagline}</small>
        <div class="chips" style="margin-top:8px">${path.pros.map((x) => chip(x, '#36C98F')).join('')}${path.cons.map((x) => chip(x, '#F05D68')).join('')}</div></div>
        ${btn(cd ? `Changement possible dans ${cd} j` : `Changer de voie (${U.money(Go.switchCost(s))})`, 'go', ['goals'], 'sm ghost', 'disabled')}</div>
        <div class="chain">${path.chain.map((id, i) => `<div class="chain-step ${i < g.pathStep ? 'done' : i === g.pathStep ? 'now' : ''}"><span class="chap-n">${i < g.pathStep ? ico('check') : i + 1}</span><div><b>${Go.def(id).title}</b><small class="muted">${Go.def(id).desc}</small>${i === g.pathStep ? UI.bar(Go.progress(s, id), 1, path.color) : ''}</div></div>`).join('')}</div>
        ${!cd ? `<div class="chips" style="margin-top:12px">${Object.keys(Go.PATHS).filter((k) => k !== g.path).map((k) => btn(`Passer à ${Go.PATHS[k].name}`, 'pathChoose', [k], 'xs')).join('')}</div>` : ''}`;
    }
    return `<div class="page">${hero('goals', `${s.stats.goalsDone || 0} ambition(s) accomplie(s)`, 'Ambitions', 'Choisissez votre voie, fixez vos objectifs, relevez les défis de la semaine. Votre empire ne ressemblera à aucun autre.', g.titles.length ? `<div class="chips">${g.titles.map((t) => chip(t, '#D6A84F', 'medal')).join('')}</div>` : '', '#8154D8', 0.6)}
      ${panel(path ? 'Votre voie' : 'Choisir une voie', pathHtml, { cls: path ? 'feature' : '' })}
      <div class="grid c3 mt">${Object.keys(TIER).map((tier) => panel(TIER[tier][0], g.active[tier].length ? g.active[tier].map((id) => V.goalRow(s, id, tier)).join('') : empty('Tout est accompli à ce niveau.', 'check'))).join('')}</div>
      <div class="mt">${panel(`Défis de la semaine · ${wkLeft} jour(s) restant(s)`, `<div class="grid c3" style="gap:12px">${g.weekly.map((c) => `<div class="goal ${c.done ? 'ok' : ''}"><div class="row-sb"><b>${c.title}</b>${c.done ? chip('Réussi', '#36C98F', 'check') : ''}</div>${UI.bar(c.p || 0, 1, c.done ? '#36C98F' : '#389BFF')}<div class="row-sb sm"><span class="mono muted">${Math.round((c.p || 0) * 100)} %</span>${reward(c.reward)}</div></div>`).join('')}</div>
        <p class="muted sm" style="margin-bottom:0">Défis réussis : ${s.stats.weeklyDone || 0}. Titres exclusifs à ${Go.TITLES.map(([n]) => n).join(', ')} défis.</p>`)}</div></div>`;
  };

  /* =================== OPPORTUNITÉS & VILLE =================== */
  V.opportunities = function (s) {
    const o = O.ensure(s); W.ensure(s);
    const season = W.SEASONS[W.seasonOf(s)];
    const cats = Object.keys(D.CATS);
    const t = UI.tabs('opps', [['rare', 'Opportunités', o.active.length], ['auctions', 'Enchères du lundi', o.lots.length], ['commit', 'Engagements', o.partners.length + o.contracts.length + o.ventures.length + ((s.world.partners || []).length)], ['city', 'La ville bouge']]);
    let body = '';
    if (t.cur === 'rare') {
      body = o.active.length ? `<div class="grid auto">${o.active.map((x) => { const d = O.def(x.id); return `<article class="mcard" style="--c:${d.color}"><div class="mc-media tall"><div class="art ${UW.Art.cls('opp-' + d.id, { w: 1000, h: 300, accent: d.color, warm: 0.6, density: 0.75 })}"></div>
        <div class="mc-top"><div class="chips"><span class="chip solid" style="--c:${d.color}">${ico('sparkle')}Rare</span></div><span class="chip solid" style="--c:${x.until - s.day <= 3 ? '#F05D68' : '#8993A5'}">${ico('clock')}${x.until - s.day} j</span></div>
        <div class="mc-bottom"><span class="mc-ico" style="--c:${d.color}">${ico(d.icon)}</span><div class="mc-title"><h4>${d.name}</h4></div></div></div>
        <div class="mc-body"><p class="sm" style="margin:0">${d.summary(s, x)}</p>${btn(`${ico('play')}${d.action}`, 'oppStart', [x.uid], 'primary block')}</div></article>`; }).join('')}</div>`
        : empty('Aucune opportunité rare en ce moment. Elles surgissent toutes les quelques semaines : restez à l\'affût.', 'sparkle');
    } else if (t.cur === 'auctions') {
      body = s.player.level < 3 ? empty('Les ventes aux enchères vous seront ouvertes au niveau 3.', 'lock') : o.lots.length ? `<div class="grid auto">${o.lots.map((l) => { const T = D.PTYPES[l.type]; return `<article class="mcard" style="--c:#D6A84F"><div class="mc-media"><div class="art ${Art.district(D.DISTRICTS.find((d) => d.id === l.district))}"></div><div class="mc-top"><div class="chips">${chip('Enchère', '#D6A84F', 'gavel')}</div><span class="chip solid">${ico('clock')}${l.until - s.day} j</span></div>
        <div class="mc-bottom"><span class="mc-ico">${ico(UW.Icons.PROP[l.type])}</span><div class="mc-title"><h4>${T.name}</h4><small>${dname(l.district)}</small></div></div></div>
        <div class="mc-body"><div class="dl"><span>Estimation</span><span>${U.money(l.value * 0.8)} – ${U.money(l.value * 1.05)}</span><span>Mise à prix</span><span>${U.money(l.value * 0.45)}</span><span>État</span><span>${l.condition}/100</span></div>${btn(`${ico('gavel')}Entrer dans la salle`, 'lotBid', [l.id], 'primary block')}</div></article>`; }).join('')}</div>`
        : empty('Plus de lots cette semaine. Nouvelle vente lundi.', 'clock');
    } else if (t.cur === 'commit') {
      const rows = [
        ...o.partners.map((p) => [`Partenariat · ${p.name}`, `${Math.round(p.share * 100)} % des bénéfices`, `jusqu'au jour ${p.until}`]),
        ...o.contracts.map((c) => [`Marché public · ${c.name}`, `${U.signed(c.bid - c.cost)} / mois`, `${c.left} mois restants`]),
        ...o.ventures.map((v) => [`Start-up · ${v.name}`, U.money(v.amount) + ' investis', `verdict dans ${v.left} mois`]),
        ...(s.world.partners || []).map((p) => [`Participation · ${p.name}`, U.money(p.invested) + ' investis', 'dividendes mensuels']),
      ];
      body = rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Engagement</th><th>Termes</th><th>Échéance</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>` : empty('Aucun engagement en cours.', 'handshake');
    } else {
      body = `<div class="grid c21"><div class="stack">
        ${panel(`Saison · ${season.name}`, `<div class="trends">${cats.map((c) => { const v = W.demand(s, c); return `<div class="trend"><span>${ico(UW.Icons.CAT[c])}${D.CATS[c].name}</span>${UI.bar(v, 1.5, v >= 1 ? '#36C98F' : '#F05D68')}<b class="num ${v >= 1 ? 'pos' : 'neg'}">${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)} %</b></div>`; }).join('')}</div><p class="muted sm" style="margin-bottom:0">Demande actuelle par secteur (tendances × saison), appliquée à toutes vos entreprises.</p>`)}
        ${panel('Fil de la ville', s.world.feed.length ? `<ul class="feed">${s.world.feed.slice(0, 14).map((f) => `<li>${ico(f.icon || 'newspaper')}<div>${U.esc(f.text)}<span class="t">${U.date(f.day).label}</span></div></li>`).join('')}</ul>` : empty('La ville est encore calme.', 'newspaper'))}</div>
        <div class="stack">${panel('Commerces indépendants', `<table class="tbl compact">${D.DISTRICTS.map((d) => `<tr><td>${d.name}</td><td style="width:45%">${UI.bar(s.world.indep[d.id] || 0, 18, '#8993A5')}</td><td class="r">${s.world.indep[d.id] || 0}</td></tr>`).join('')}</table><p class="muted sm" style="margin-bottom:0">Ils ouvrent et ferment selon la prospérité et la conjoncture. Plus ils sont nombreux, plus la concurrence est rude… mais plus le quartier vit.</p>`)}
        ${panel('Grands projets', s.world.projects.length ? s.world.projects.map((p) => `<div class="goal"><b>${p.name}</b><small class="muted">${dname(p.did)} · encore ${p.left} mois · ${D.CATS[p.cat].name} +12 % à l'arrivée</small></div>`).join('') : empty('Aucun chantier majeur.', 'factory'))}
        ${panel('Stratégies des rivaux', s.rivals.filter((r) => r.alive).map((r) => `<div class="row-sb sm" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><i class="dot" style="background:${r.color}"></i>${r.name}</span>${chip(W.STRATS[r.strategy] ? W.STRATS[r.strategy].name : '—', r.color)}</div>`).join(''))}</div></div>`;
    }
    return `<div class="page">${hero('opps', `${season.name} · ${U.date(s.day).label}`, 'Opportunités', 'Occasions rares, ventes aux enchères, engagements… et une ville qui change chaque semaine.', '', '#D6A84F', 0.8)}
      <div class="kpis">${UI.kpi('Opportunités actives', o.active.length, '', 'gold', 'sparkle')}${UI.kpi('Lots aux enchères', o.lots.length, 'renouvelés chaque lundi', '', 'gavel')}${UI.kpi('Engagements', o.partners.length + o.contracts.length + o.ventures.length, 'partenariats, marchés, start-ups', '', 'handshake')}${UI.kpi('Saison', season.name, '', '', season.icon)}</div>
      ${t.html}${body}</div>`;
  };

  /* =================== ENRICHISSEMENTS D'ÉCRANS EXISTANTS =================== */
  // Cartes de mission : type, contrainte, objectif secondaire
  const baseOffer = V.jobOffer;
  V.jobOffer = function (s, o) {
    let html = baseOffer(s, o);
    const v = UW.Jobs.variant(o), tw = UW.Jobs.twist(o), ob = UW.Jobs.obj(o);
    const extra = `<div class="contract"><b>${v.name}</b><small class="muted">${v.desc}</small>
      <div class="chips">${tw ? `<span class="chip" style="--c:${tw.color}" title="${U.esc(tw.desc)}">${ico(tw.icon)}${tw.name}</span>` : ''}${ob ? `<span class="chip" style="--c:#36C98F" title="Bonus de 25 % du salaire et +40 % d'XP">${ico('target')}${ob.text}</span>` : ''}</div>${tw ? `<small class="muted">${tw.desc}</small>` : ''}</div>`;
    return html.replace('<div class="pay">', extra + '<div class="pay">');
  };
  // Fiches PNJ : ambition, liens, histoire
  const baseNpc = V.npcCard;
  V.npcCard = function (s, n, inModal) {
    let html = baseNpc(s, n, inModal);
    W.ensure(s);
    const a = W.AMBITIONS[n.ambition];
    const links = W.linksOf(s, n.id).filter((l) => l.other.met || l.other.hired);
    const LT = { ami: ['Ami(e) de', '#36C98F'], rival: ['Rival(e) de', '#F05D68'], famille: ['Famille de', '#D6A84F'] };
    const extra = `<div class="npc-life">${a ? `<span class="chip" style="--c:#8154D8" title="${U.esc(a.desc)}">${ico('target')}${a.name}</span>` : ''}${n.ownBiz ? `<span class="chip" style="--c:#D6A84F">${ico('store')}${U.esc(n.ownBiz)}</span>` : ''}${n.awayUntil ? `<span class="chip" style="--c:#389BFF">${ico('home')}Absent jusqu'au jour ${n.awayUntil}</span>` : ''}
      ${links.map((l) => `<span class="chip" style="--c:${LT[l.type][1]}">${LT[l.type][0]} ${U.esc(l.other.name.split(' ')[0])}</span>`).join('')}</div>`;
    return html.replace('<p class="sm muted" style="margin:0">', extra + '<p class="sm muted" style="margin:0">');
  };
  // Rivaux : stratégie actuelle
  const baseRivals = V.rivals;
  V.rivals = function (s) {
    W.ensure(s);
    let html = baseRivals(s);
    s.rivals.forEach((r) => { if (r.alive && W.STRATS[r.strategy]) html = html.replace(`<small>${r.boss}</small>`, `<small>${r.boss} · <span style="color:${r.color}">${W.STRATS[r.strategy].name}</span>${r.fromNpc ? ' · ancien contact' : ''}${r.truce > 9000 ? ' · allié' : ''}</small>`); });
    return html;
  };
  // Succès cachés
  const baseAch = V.achievements;
  V.achievements = function (s) {
    let html = baseAch(s);
    D.ACHIEVEMENTS.filter((a) => a.hidden && !s.achievements[a.id]).forEach((a) => {
      html = html.replace(`<b>${a.name}</b><small>${a.desc}</small>`, '<b>Succès caché</b><small>Continuez à explorer Port-Sombre…</small>');
    });
    return html;
  };
  // Tableau de bord : ambitions du moment et opportunités
  const baseDash = V.dashboard;
  V.dashboard = function (s) {
    const g = Go.ensure(s); const o = O.ensure(s); W.ensure(s);
    const picks = [['short', g.active.short[0]], ['medium', g.active.medium[0]], ['long', g.active.long[0]]].filter(([, id]) => id);
    const weekly = g.weekly.filter((c) => !c.done).slice(0, 2);
    const amb = `<div class="mt">${panel('Ambitions du moment', `<div class="grid c3" style="gap:12px">${picks.map(([tier, id]) => `<div><span class="eyebrow" style="color:${TIER[tier][1]}">${TIER[tier][0]}</span>${V.goalRow(s, id, tier)}</div>`).join('')}</div>
      ${weekly.length ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><span class="eyebrow">Défis de la semaine</span>${weekly.map((c) => chip(`${c.title} · ${Math.round((c.p || 0) * 100)} %`, '#389BFF', 'target')).join('')}</div>` : ''}
      ${o.active.length ? `<div class="alert" style="--a:var(--gold);margin-top:12px" data-act="go" data-args='["opportunities"]'>${ico('sparkle')}<span>${o.active.length} opportunité(s) rare(s) : ${o.active.map((x) => O.def(x.id).name).join(', ')}</span>${ico('arrow', 'arr')}</div>` : ''}`, { right: btn('Toutes les ambitions', 'go', ['goals'], 'xs ghost') })}</div>`;
    const html = baseDash(s);
    const marker = '<div class="grid c21 mt">';
    const i = html.indexOf(marker);
    return i >= 0 ? html.slice(0, i) + amb + html.slice(i) : html + amb;
  };
  // Écran titre : choix du scénario
  const baseTitle = V.title;
  V.title = function () {
    const sel = (UI.st.form && UI.st.form.scenario) || 'classique';
    const html = baseTitle();
    const picker = `<div class="field" style="margin:4px 0 0"><span>Scénario de départ</span><div class="scen">${UW.Scenarios.LIST.map((x) => `<button class="pick ${x.id === sel ? 'on' : ''}" data-act="scenario" data-args='["${x.id}"]' title="${U.esc(x.desc)}">${ico(x.icon)}<div><b>${x.name}</b><small>${x.diff}</small></div></button>`).join('')}</div>
      <small class="muted">${UW.Scenarios.LIST.find((x) => x.id === sel).desc}</small></div>`;
    const anchor = '<label class="field" style="margin:4px 0 0"><span>Votre nom</span>';
    return html.replace(anchor, picker + anchor);
  };
})(window.UW);
