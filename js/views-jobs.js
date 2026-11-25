/* UNDERWORLD — écran des petits boulots (offres, métiers, historique, combines) */
(function (UW) {
  const U = UW.U, D = UW.D, J = UW.Jobs;
  const V = UW.Views, UI = UW.UI, Art = UW.Art;
  const ico = (n, c) => UW.Icons.svg(n, c);
  const chip = (t, color, icon) => `<span class="chip" style="${color ? `--c:${color}` : ''}">${icon ? ico(icon) : ''}${t}</span>`;
  const btn = (...a) => UI.btn(...a);
  const panel = (title, body, o = {}) => `<section class="panel ${o.cls || ''}">${title ? `<div class="panel-h"><h3>${title}</h3>${o.right || ''}</div>` : ''}<div class="panel-b">${body}</div></section>`;
  const empty = (t, icon = 'info') => `<div class="empty">${ico(icon)}<span>${t}</span></div>`;
  const dots = (n) => `<span class="diff">${[1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;

  const lockReason = (s, o) => {
    const st = J.st(s, o.job);
    if (st.level < o.minLvl) return `Niveau ${o.minLvl} requis`;
    if (st.rep < o.minRep) return `Réputation ${o.minRep} requise`;
    return null;
  };

  /** Carte d'offre de mission. */
  V.jobOffer = function (s, o) {
    const def = J.DEF[o.job];
    const sp = o.special ? J.SPECIAL[o.special] : null;
    const [lo, hi] = J.range(s, o);
    const lock = lockReason(s, o);
    const energy = J.energyCost(s, o);
    const prime = J.primeMult(s, o.job);
    return `<article class="mcard offer-card ${lock ? 'locked' : ''} ${sp ? 'special' : ''}" style="--c:${sp ? sp.color : def.color}">
      <div class="mc-media"><div class="art ${UW.MG.art(o.job)}"></div>
        <div class="mc-top"><div class="chips">${sp ? `<span class="chip solid" style="--c:${sp.color}">${ico(sp.icon)}${sp.name}</span>` : ''}${prime > 1 ? `<span class="chip solid" style="--c:#36C98F">${ico('trendUp')}Prime +${Math.round((prime - 1) * 100)} %</span>` : ''}</div><span class="lvl">${dots(o.diff)}</span></div>
        <div class="mc-bottom"><span class="mc-ico" style="--c:${def.color}">${ico(def.icon)}</span><div class="mc-title"><h4>${o.title}</h4><small>${def.name} · ${o.client}</small></div></div>
      </div>
      <div class="mc-body">
        <div class="pay"><span class="eyebrow">Rémunération</span><b class="num gold">${U.money(lo)} – ${U.money(hi)}</b></div>
        <div class="mstats"><div><label>Durée</label><b>≈ ${UW.MG.fmtMin(J.estMinutes(o))}</b></div><div><label>Énergie</label><b class="${s.player.energy < energy ? 'neg' : ''}">−${energy}</b></div><div><label>Difficulté</label><b>${J.DIFF[o.diff].name}</b></div></div>
        ${lock ? `<div class="alert" style="--a:var(--neg)">${ico('lock')}<span>${lock}</span></div>` : btn(`${ico('play')}Accepter la mission`, 'jobStart', [o.id], 'primary block', s.player.energy < energy ? `disabled title="Énergie insuffisante"` : '')}
      </div></article>`;
  };

  V.jobOffersCompact = function (s) {
    J.ensure(s);
    const list = s.jobs.offers.filter((o) => !lockReason(s, o)).sort((a, b) => J.range(s, b)[1] - J.range(s, a)[1]).slice(0, 4);
    if (!list.length) return empty('Plus d\'offres aujourd\'hui. Nouvelles missions demain.', 'clock');
    return `<div class="acts">${list.map((o) => {
      const def = J.DEF[o.job]; const [lo, hi] = J.range(s, o); const e = J.energyCost(s, o); const sp = o.special ? J.SPECIAL[o.special] : null;
      return `<div class="act"><span class="act-ico" style="color:${def.color}">${ico(def.icon)}</span><div><b>${o.title} ${sp ? chip(sp.name, sp.color) : ''}</b><small>${def.name} · ${J.DIFF[o.diff].name} · ≈ ${UW.MG.fmtMin(J.estMinutes(o))} · <span class="num gold">${U.money(lo)}–${U.money(hi)}</span></small></div>
        ${btn(`${ico('play')}−${e}`, 'jobStart', [o.id], 'sm primary', s.player.energy < e ? 'disabled title="Énergie insuffisante"' : '')}</div>`;
    }).join('')}</div>`;
  };

  V.jobSkills = function (s) {
    J.ensure(s);
    return `<div class="acts">${J.ORDER.map((id) => {
      const def = J.DEF[id], st = J.st(s, id);
      return `<div class="act"><span class="act-ico" style="color:${def.color}">${ico(def.icon)}</span><div><b>${def.name} <span class="mono sm muted">niv. ${st.level}</span></b>
        <div class="grid c2" style="gap:10px;margin-top:4px">${UI.bar(st.level >= J.MAX ? 1 : st.xp, st.level >= J.MAX ? 1 : J.need(st.level), '#D6A84F', 'XP')}${UI.bar(st.rep, 100, '#389BFF', 'Réputation')}</div></div><span class="mono sm muted">${st.done} ✓</span></div>`;
    }).join('')}</div>`;
  };

  V.jobs = function (s) {
    J.ensure(s);
    const jb = s.jobs;
    const t = UI.tabs('jobs', [['offers', 'Missions du jour', jb.offers.length], ['trades', 'Métiers', J.ORDER.length], ['history', 'Historique', jb.history.length], ['quick', 'Combines', D.HUSTLES.length]]);
    const maxE = UW.Mods.maxEnergy(s);
    const best = J.ORDER.map((id) => [id, J.st(s, id)]).sort((a, b) => b[1].level - a[1].level || b[1].xp - a[1].xp)[0];
    const prime = jb.prime && jb.prime.until >= s.day ? jb.prime : null;
    let body;
    if (t.cur === 'offers') {
      const groups = [['Offres spéciales', jb.offers.filter((o) => o.special)], ['Missions disponibles', jb.offers.filter((o) => !o.special && !lockReason(s, o))], ['Bientôt accessibles', jb.offers.filter((o) => !o.special && lockReason(s, o))]];
      body = jb.offers.length ? groups.filter(([, l]) => l.length).map(([g, l]) => `<div class="eyebrow" style="margin:6px 0 12px">${g}</div><div class="grid auto" style="margin-bottom:24px">${l.map((o) => V.jobOffer(s, o)).join('')}</div>`).join('')
        : empty('Vous avez écumé toutes les offres du jour. De nouvelles missions arrivent demain matin.', 'clock');
    } else if (t.cur === 'trades') {
      body = `<div class="grid auto">${J.ORDER.map((id) => {
        const def = J.DEF[id], st = J.st(s, id);
        const next = J.PERKS.find(([l]) => l > st.level);
        const rate = st.done + st.failed ? st.done / (st.done + st.failed) : 0;
        return `<article class="mcard" style="--c:${def.color}"><div class="mc-media tall"><div class="art ${UW.MG.art(id)}"></div>
          <div class="mc-top"><div class="chips">${chip(J.repLabel(st.rep), '#389BFF', 'star')}${prime && prime.job === id ? chip(`Prime +${Math.round((prime.mult - 1) * 100)} %`, '#36C98F', 'trendUp') : ''}</div><span class="lvl">Niv. ${st.level}</span></div>
          <div class="mc-bottom"><span class="mc-ico" style="--c:${def.color}">${ico(def.icon)}</span><div class="mc-title"><h4>${def.name}</h4><small>${def.game}</small></div></div></div>
          <div class="mc-body"><p class="sm muted" style="margin:0">${def.desc}</p>
            <div class="meter"><div class="row-sb"><span>Expérience</span><b>${st.level >= J.MAX ? 'Maximum' : `${st.xp} / ${J.need(st.level)}`}</b></div>${UI.bar(st.level >= J.MAX ? 1 : st.xp, st.level >= J.MAX ? 1 : J.need(st.level), '#D6A84F')}</div>
            <div class="meter"><div class="row-sb"><span>Réputation</span><b>${st.rep} / 100</b></div>${UI.bar(st.rep, 100, '#389BFF')}</div>
            <div class="mstats"><div><label>Missions</label><b>${st.done + st.failed}</b></div><div><label>Réussite</label><b>${Math.round(rate * 100)} %</b></div><div><label>Gains</label><b>${U.money(st.earned)}</b></div></div>
            <div class="dl"><span>Salaire de base</span><span>${U.money(def.pay * s.eco.pi * (1 + 0.1 * (st.level - 1)))}</span><span>Énergie</span><span>${def.energy}</span><span>Meilleure note</span><span>${st.best} %</span></div>
            ${next ? `<div class="alert" style="--a:var(--gold)">${ico('upgrades')}<span>Niveau ${next[0]} : ${next[1]}</span></div>` : `<div class="alert" style="--a:var(--pos)">${ico('crown')}<span>Maître du métier</span></div>`}
          </div></article>`;
      }).join('')}</div>`;
    } else if (t.cur === 'history') {
      body = jb.history.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jour</th><th>Métier</th><th>Mission</th><th>Difficulté</th><th class="r">Note</th><th class="r">Gains</th><th class="r">Énergie</th><th class="r">Durée</th></tr></thead><tbody>
        ${jb.history.map((h) => { const def = J.DEF[h.job]; return `<tr><td class="r" style="text-align:left">J${h.day}</td><td><div class="cell-t"><span style="color:${def.color}">${ico(def.icon)}</span>${def.name}</div></td><td>${h.title}${h.special ? ' ' + chip(J.SPECIAL[h.special].name, J.SPECIAL[h.special].color) : ''}</td><td>${dots(h.diff)}</td>
          <td class="r"><span class="grade g-${h.grade === '—' ? 'X' : h.grade}">${h.grade}</span> ${h.score} %</td><td class="r ${h.total >= 0 ? 'pos' : 'neg'}">${U.signed(h.total)}</td><td class="r">−${h.energy}</td><td class="r">${UW.MG.fmtMin(h.minutes)}</td></tr>`; }).join('')}</tbody></table></div>`
        : empty('Aucune mission terminée pour l\'instant.', 'journal');
    } else {
      body = `<p class="muted sm" style="margin:-6px 0 14px">Combines rapides : pas de mini-jeu, gain incertain, parfois risqué. Utiles pour finir une journée ou pour les activités de l'ombre.</p>${V.hustlePanel(s)}`;
    }
    return `<div class="page">
      <header class="page-hero"><div class="art ${Art.page('jobs', '#389BFF', 0.85)}"></div>
        <div class="ph-in"><div><span class="eyebrow">Premiers euros · ${U.date(s.day).label} · ${UI.clock()}</span><h2 class="ph-title">Petits boulots</h2><p class="ph-sub">Huit métiers, de vraies missions. Chaque mission fait avancer l'horloge et coûte de l'énergie ; votre talent fait la différence sur la paie.</p></div>
          <div class="ph-side"><div style="width:240px"><div class="meter"><div class="row-sb"><span>Énergie</span><b>${Math.floor(s.player.energy)} / ${maxE}</b></div>${UI.bar(s.player.energy, maxE, '#389BFF')}</div></div></div></div>
      </header>
      <div class="kpis">${UI.kpi('Missions aujourd\'hui', jb.today.count, `${U.signed(jb.today.earned)} gagnés`, '', 'business')}${UI.kpi('Gains totaux', U.money(jb.total), `${U.sum(J.ORDER, (id) => J.st(s, id).done)} missions réussies`, 'gold', 'coins')}
        ${UI.kpi('Meilleur métier', J.DEF[best[0]].name, `Niveau ${best[1].level} · ${J.repLabel(best[1].rep)}`, '', J.DEF[best[0]].icon)}${UI.kpi('Prime en cours', prime ? `+${Math.round((prime.mult - 1) * 100)} %` : '—', prime ? `${J.DEF[prime.job].name} · jusqu'au jour ${prime.until}` : 'aucune cette semaine', '', 'trendUp')}</div>
      ${t.html}${body}</div>`;
  };
})(window.UW);
