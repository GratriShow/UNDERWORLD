/* UNDERWORLD — collection de luxe : voitures, art, montres, grands vins.
   Un marché hebdomadaire aux prix qui fluctuent, des pièces comptées dans le patrimoine,
   des bonus par série complète et des expositions mensuelles. */
(function (UW) {
  const U = UW.U, D = UW.D;
  const C = (UW.Collection = {});

  C.SETS = {
    cars: { name: 'Garage de légende', icon: 'car', color: '#F05D68', bonus: '+20 énergie max, +6 % de réputation gagnée' },
    art: { name: 'Mécène', icon: 'frame', color: '#8154D8', bonus: '+4 % de revenus d\'entreprise, +8 % d\'influence gagnée' },
    watches: { name: 'Discrétion d\'horloger', icon: 'watch', color: '#D6A84F', bonus: '−10 % de chaleur gagnée' },
    wine: { name: 'Cave de prestige', icon: 'wine', color: '#c2456b', bonus: '+6 de loyauté pour tout le réseau' },
  };
  C.ITEMS = [
    { id: 'roadster', set: 'cars', name: 'Roadster de 1958', price: 95000 },
    { id: 'coupe', set: 'cars', name: 'Coupé grand tourisme 1963', price: 180000 },
    { id: 'berline', set: 'cars', name: 'Berline présidentielle blindée', price: 260000 },
    { id: 'bolide', set: 'cars', name: 'Prototype des 24 heures', price: 520000 },
    { id: 'esquisse', set: 'art', name: 'Esquisse de maître', price: 60000 },
    { id: 'bronze', set: 'art', name: 'Bronze « Le Docker »', price: 210000 },
    { id: 'impression', set: 'art', name: 'Toile impressionniste, port au crépuscule', price: 380000 },
    { id: 'triptyque', set: 'art', name: 'Triptyque néon', price: 650000 },
    { id: 'dame', set: 'art', name: 'La Dame des Docks', price: 1400000, heist: true },
    { id: 'plongee', set: 'watches', name: 'Chronographe de plongée', price: 25000 },
    { id: 'complication', set: 'watches', name: 'Montre à grandes complications', price: 120000 },
    { id: 'tourbillon', set: 'watches', name: 'Tourbillon squelette', price: 300000 },
    { id: 'grandcru', set: 'wine', name: 'Caisse de grand cru', price: 15000 },
    { id: 'magnum', set: 'wine', name: 'Magnum centenaire', price: 45000 },
    { id: 'cave', set: 'wine', name: 'Cave d\'un château, 600 bouteilles', price: 150000 },
  ];
  const item = (id) => C.ITEMS.find((x) => x.id === id);

  C.ensure = function (s) {
    if (!s.collection) s.collection = { owned: {}, trend: { cars: 1, art: 1, watches: 1, wine: 1 }, market: [], week: -1, expo: -99, expos: 0 };
    return s.collection;
  };
  C.owns = (s, id) => !!C.ensure(s).owned[id];
  C.value = (s, id) => { const it = item(id); return it.price * s.eco.pi * C.ensure(s).trend[it.set]; };
  C.total = (s) => U.sum(Object.keys(C.ensure(s).owned), (id) => C.value(s, id));
  C.complete = (s, set) => C.ITEMS.filter((x) => x.set === set && !x.heist).every((x) => C.owns(s, x.id));
  C.unlocked = (s) => s.player.level >= 6;

  C.give = function (s, id) {
    C.ensure(s).owned[id] = { d: s.day };
    UW.Prog.addRep(s, 0.6);
    UW.Prog.checkAchievements(s);
  };

  /* ---------- Marché ---------- */
  C.refresh = function (s) {
    const c = C.ensure(s);
    const pool = C.ITEMS.filter((x) => !x.heist && !c.owned[x.id] && x.price * s.eco.pi < Math.max(60000, UW.Eco.netWorth(s)) * 0.6);
    c.market = U.shuffle ? U.shuffle(pool.slice()).slice(0, 3) : pool.sort(() => Math.random() - 0.5).slice(0, 3);
    c.market = c.market.map((x) => ({ id: x.id, f: +U.rfloat(0.82, 1.22).toFixed(2) }));
  };
  C.offerPrice = (s, o) => C.value(s, o.id) * o.f * (1 - UW.Mods.get(s, 'buy'));
  C.buy = function (s, id) {
    const c = C.ensure(s);
    const o = c.market.find((x) => x.id === id);
    if (!o || c.owned[id]) return 'Cette pièce n\'est plus en vente.';
    const p = C.offerPrice(s, o);
    if (!UW.Eco.invest(s, p)) return `Fonds insuffisants (${U.money(p)}).`;
    c.market = c.market.filter((x) => x !== o);
    C.give(s, id);
    UW.State.log(s, `Collection : acquisition de « ${item(id).name} » pour ${U.money(p)}.`, 'good');
    const set = item(id).set;
    if (C.complete(s, set)) UW.UI && UW.UI.toast(`Série complète : ${C.SETS[set].name} ! ${C.SETS[set].bonus}.`, 'good');
    return null;
  };
  C.sell = function (s, id) {
    const c = C.ensure(s);
    if (!c.owned[id]) return null;
    const v = C.value(s, id) * 0.9;
    delete c.owned[id];
    UW.Eco.capitalIn(s, v);
    UW.State.log(s, `Collection : « ${item(id).name} » vendue ${U.money(v)}.`, 'info');
    return null;
  };

  /* ---------- Exposition mensuelle ---------- */
  C.canExpo = (s) => { const c = C.ensure(s); return Object.keys(c.owned).length >= 4 && s.day - c.expo >= U.DPM; };
  C.expo = function (s) {
    const c = C.ensure(s);
    if (!C.canExpo(s)) return 'Il faut 4 pièces et un mois depuis la dernière exposition.';
    const n = Object.keys(c.owned).length;
    const fee = C.total(s) * 0.015;
    const rep = 1 + n * 0.4 + (c.owned.dame ? 3 : 0);
    UW.Eco.earn(s, fee, 'other');
    UW.Prog.addRep(s, rep);
    UW.Prog.addInf(s, n * 0.2);
    c.expo = s.day; c.expos++;
    // La Dame des Docks attire aussi la police
    if (c.owned.dame) UW.Prog.addHeat(s, 12);
    UW.State.log(s, `Exposition de votre collection : ${U.money(fee)} de billetterie, réputation +${U.num1(rep)}.`, 'good');
    return `Exposition : ${U.money(fee)} de billetterie, réputation +${U.num1(rep)}${c.owned.dame ? ' (et des regards insistants de la police sur une certaine toile)' : ''}.`;
  };

  /* ---------- Évolution des cotes ---------- */
  const baseMonthly = UW.Estate.monthlyValues;
  UW.Estate.monthlyValues = function (s) {
    baseMonthly(s);
    const c = C.ensure(s);
    for (const k in c.trend) c.trend[k] = U.clamp(c.trend[k] * (1 + U.gauss() * 0.06 + 0.004), 0.6, 1.8);
  };
  const baseDaily = UW.Estate.daily;
  UW.Estate.daily = function (s) {
    baseDaily(s);
    const c = C.ensure(s);
    const wk = Math.floor((s.day - 1) / 7);
    if (c.week !== wk) { c.week = wk; C.refresh(s); }
  };

  /* ---------- Patrimoine et bonus ---------- */
  const baseNW = UW.Eco.netWorth;
  UW.Eco.netWorth = (s) => baseNW(s) + (s.collection ? C.total(s) : 0);
  const baseGet = UW.Mods.get;
  UW.Mods.get = function (s, key) {
    let v = baseGet(s, key);
    if (!s.collection) return v;
    if (key === 'energy' && C.complete(s, 'cars')) v += 20;
    if (key === 'rep_gain' && C.complete(s, 'cars')) v += 0.06;
    if (key === 'rev_all' && C.complete(s, 'art')) v += 0.04 + (s.collection.owned.dame ? 0.02 : 0);
    if (key === 'influence_gain' && C.complete(s, 'art')) v += 0.08;
    if (key === 'heat_gain' && C.complete(s, 'watches')) v = Math.min(0.75, v + 0.1);
    if (key === 'loyalty' && C.complete(s, 'wine')) v += 6;
    return v;
  };

  D.ACHIEVEMENTS.push(
    { id: 'c_first', name: 'Amateur éclairé', desc: 'Acquérir une pièce de collection.', icon: '🖼️', check: (s) => s.collection && Object.keys(s.collection.owned).length >= 1, reward: { xp: 100 } },
    { id: 'c_set', name: 'Série complète', desc: 'Compléter une série de collection.', icon: '🖼️', check: (s) => s.collection && Object.keys(C.SETS).some((k) => C.complete(s, k)), reward: { rep: 3 } },
    { id: 'c_dame', name: 'La Dame des Docks', desc: 'Posséder la toile que personne ne peut acheter.', icon: '🖼️', check: (s) => s.collection && !!s.collection.owned.dame, reward: { inf: 3 } },
  );

  /* ---------- Icônes et page ---------- */
  const P = UW.Icons.P;
  P.frame = '<rect x="3" y="4" width="18" height="16" rx="1.5"/><rect x="6.5" y="7.5" width="11" height="9"/><path d="m6.5 14.5 3.5-3 3 2.5 2-1.5 2.5 2"/>';
  P.watch = '<circle cx="12" cy="12" r="6"/><path d="M12 9v3l2 1.5M9 6.5 9.6 3h4.8l.6 3.5M9 17.5l.6 3.5h4.8l.6-3.5"/>';
  P.wine = '<path d="M8 3h8l-.6 5.2A3.5 3.5 0 0 1 12 11.5a3.5 3.5 0 0 1-3.4-3.3zM12 11.5V20M8.5 20.5h7M8.4 6.5h7.2"/>';
  P.collection = P.frame;
  const UI = UW.UI, V = UW.Views;
  if (!UI || !V) return;
  const g = UI.NAV_GROUPS.find((x) => x[0] === 'Empire');
  if (g && !g[1].some((x) => x[0] === 'collection')) { g[1].splice(g[1].findIndex((x) => x[0] === 'finance'), 0, ['collection', 'Collection']); UI.NAV = UI.NAV_GROUPS.flatMap((x) => x[1]); }

  V.collection = function (s) {
    const c = C.ensure(s), ico = UI.ico, btn = UI.btn;
    if (!c.market.length && c.week < 0) { c.week = Math.floor((s.day - 1) / 7); C.refresh(s); }
    const owned = Object.keys(c.owned);
    const lockMsg = !C.unlocked(s) ? `<p class="warn">${ico('lock')} Les marchands d'art ne reçoivent qu'à partir du niveau 6.</p>` : '';
    const market = c.market.length ? c.market.map((o) => {
      const it = item(o.id), S = C.SETS[it.set], p = C.offerPrice(s, o);
      const deal = o.f < 0.95 ? `<span class="chip" style="--c:#36C98F">Bonne affaire −${Math.round((1 - o.f) * 100)} %</span>` : o.f > 1.1 ? `<span class="chip" style="--c:#F05D68">Surcoté +${Math.round((o.f - 1) * 100)} %</span>` : '';
      return `<article class="panel cl-item" style="--c:${S.color}"><div class="panel-b"><div class="hd-h"><span class="hd-ico" style="--c:${S.color}">${ico(S.icon)}</span><div class="grow"><h4>${it.name}</h4><small class="muted">${S.name}</small></div></div>
        <div class="row-sb"><span class="sm">Cote</span><span class="num sm">${U.money(C.value(s, it.id))}</span></div>${deal}
        ${btn(`Acheter · ${U.money(p)}`, 'colBuy', [it.id], 'sm primary', !C.unlocked(s) || s.player.cash < p ? 'disabled' : '')}</div></article>`;
    }).join('') : '<p class="muted">Plus rien d\'intéressant cette semaine. Nouvelles pièces lundi.</p>';
    const sets = Object.entries(C.SETS).map(([k, S]) => {
      const items = C.ITEMS.filter((x) => x.set === k);
      const done = C.complete(s, k);
      return `<section class="panel cl-set ${done ? 'done' : ''}" style="--c:${S.color}"><div class="panel-b">
        <div class="hd-h"><span class="hd-ico" style="--c:${S.color}">${ico(S.icon)}</span><div class="grow"><h4>${S.name}</h4><small class="${done ? 'pos' : 'muted'}">${done ? 'Série complète · ' : 'Série complète : '}${S.bonus}</small></div><span class="chip" style="--c:${S.color}">×${U.num1(c.trend[k])}</span></div>
        <ul class="cl-list">${items.map((it) => c.owned[it.id] ? `<li class="own">${ico('check')}<span class="grow">${it.name}</span><span class="num sm">${U.money(C.value(s, it.id))}</span>${btn('Vendre', 'colSell', [it.id], 'xs ghost', `title="Revente : ${U.money(C.value(s, it.id) * 0.9)}"`)}</li>`
          : `<li>${ico(it.heist ? 'mask' : 'lock')}<span class="grow muted">${it.heist ? 'Pièce introuvable sur le marché…' : it.name}</span></li>`).join('')}</ul></div></section>`;
    }).join('');
    return `<div class="page">
      <header class="page-hero"><div class="art ${UW.Art.page('collection', '#8154D8', 0.7)}"></div><div class="ph-in"><div><span class="eyebrow">Collection</span><h2 class="ph-title">Les belles choses</h2><p class="ph-sub">Voitures de légende, œuvres d'art, montres et grands crus. Les cotes évoluent chaque mois, les pièces comptent dans votre patrimoine, et chaque série complète donne un bonus permanent.</p></div>
      <div class="ph-side">${btn(`${ico('star')}Organiser une exposition`, 'colExpo', [], 'primary', C.canExpo(s) ? '' : 'disabled title="4 pièces et une fois par mois"')}</div></div></header>
      <div class="kpis">${UI.kpi('Pièces', `${owned.length} / ${C.ITEMS.length}`, '', '', 'collection')}${UI.kpi('Valeur', U.money(C.total(s)), 'comptée dans le patrimoine', 'gold', 'cash')}${UI.kpi('Séries complètes', Object.keys(C.SETS).filter((k) => C.complete(s, k)).length + ' / 4', '', '', 'star')}${UI.kpi('Expositions', c.expos, C.canExpo(s) ? 'prête' : '', '', 'users')}</div>
      ${lockMsg}<section class="panel"><div class="panel-h"><h3>Le marché de la semaine</h3></div><div class="panel-b"><div class="grid c3">${market}</div></div></section>
      <div class="grid c2">${sets}</div></div>`;
  };
})(window.UW);
