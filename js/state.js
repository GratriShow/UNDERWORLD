/* UNDERWORLD — état de partie, sauvegardes, New Game +, panthéon */
(function (UW) {
  const U = UW.U, D = UW.D;
  const S = (UW.State = {});
  const SLOTS = ['auto', '1', '2', '3'];
  const KEY = (slot) => 'uw_slot_' + slot;

  S.SLOTS = SLOTS;

  S.create = function (opts = {}) {
    const legacy = Object.assign({}, opts.legacy || {});
    const ngPlus = opts.ngPlus || 0;
    const skills = {};
    Object.keys(D.SKILLS).forEach((k) => (skills[k] = 0));
    const s = {
      version: D.VERSION,
      created: Date.now(),
      runId: U.uid('run'),
      day: 1,
      ngPlus,
      legacy,
      prestigePts: opts.prestigePts || 0,
      player: {
        name: opts.name || 'Inconnu',
        cash: 500 + (legacy.l_cash || 0) * 1500,
        level: 1,
        xp: 0,
        sp: (legacy.l_skill || 0),
        skills,
        energy: 100,
        rep: (legacy.l_rep || 0) * 4,
        inf: 0,
        heat: 0,
        home: null,
      },
      eco: { phase: 'expansion', phaseDays: U.rint(70, 120), demand: 1, infl: 2.0, pi: 1, rate: 3.5, mkt: 1000, re: 1, mods: [] },
      stocks: D.STOCKS.map((t) => ({ id: t.id, price: t.price * U.rfloat(0.9, 1.1), prev: t.price, hist: [], shares: 0, avg: 0 })),
      districts: D.DISTRICTS.map((d) => ({ id: d.id, prosperity: U.rfloat(0.85, 1.12), mods: [] })),
      businesses: [],
      properties: [],
      listings: [],
      loans: [],
      npcs: [],
      rivals: [],
      missions: { main: 0, side: [], offers: [], doneMain: [] },
      upgrades: {},
      achievements: {},
      stats: { hustles: 0, bizOpened: 0, bizUpgrades: 0, bizRevenue: 0, propsBought: 0, recruits: 0, sabotageWins: 0, sabotageFails: 0,
        sideDone: 0, sideFailed: 0, stockGains: 0, loansTaken: 0, loansRepaid: 0, donated: 0, events: 0, totalEarned: 0, totalSpent: 0,
        peakNW: 0, taxesPaid: 0, finesPaid: 0, daysNegative: 0 },
      ledger: { today: { inc: {}, exp: {} }, month: { inc: {}, exp: {} }, lastMonth: null, reports: [] },
      hist: { daily: [], monthly: [] },
      log: [],
      news: [],
      queue: [],
      flags: {},
      settings: { pauseOnEvent: true, autosave: true },
    };
    UW.Npc.generate(s, 30);
    UW.Rivals.init(s);
    UW.Estate.refreshListings(s);
    UW.Missions.refreshOffers(s);
    UW.Sim.snapshot(s);
    S.log(s, `Bienvenue à ${D.CITY}, ${s.player.name}. 500 € en poche, un appartement loué dans le Quartier Nord. Tout reste à construire.`, 'story');
    if (ngPlus) S.log(s, `New Game +${ngPlus} : les rivaux sont plus coriaces (+${ngPlus * 25} % de croissance).`, 'story');
    return s;
  };

  S.log = function (s, text, type = 'info') {
    s.log.unshift({ day: s.day, text, type });
    if (s.log.length > 400) s.log.length = 400;
  };
  S.news = function (s, text) {
    s.news.unshift({ day: s.day, text });
    if (s.news.length > 30) s.news.length = 30;
  };

  /* ---------- Sauvegardes ---------- */
  S.save = function (s, slot = 'auto') {
    try {
      s.savedAt = Date.now();
      s.slot = slot;
      localStorage.setItem(KEY(slot), JSON.stringify(s));
      localStorage.setItem('uw_last', slot);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };
  S.load = function (slot) {
    const raw = localStorage.getItem(KEY(slot));
    if (!raw) return null;
    try {
      return S.migrate(JSON.parse(raw));
    } catch (e) {
      console.error(e);
      return null;
    }
  };
  S.meta = function (slot) {
    const raw = localStorage.getItem(KEY(slot));
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      return { slot, name: s.player.name, day: s.day, level: s.player.level, nw: s.hist.daily.length ? s.hist.daily[s.hist.daily.length - 1].nw : s.player.cash, savedAt: s.savedAt, ngPlus: s.ngPlus };
    } catch (e) {
      return { slot, corrupt: true };
    }
  };
  S.remove = (slot) => localStorage.removeItem(KEY(slot));
  S.lastSlot = () => localStorage.getItem('uw_last');

  /** Complète les champs absents des anciennes sauvegardes. */
  S.migrate = function (s) {
    const fresh = S.blankShape();
    const fill = (target, src) => {
      for (const k in src) {
        if (target[k] === undefined) target[k] = U.deepClone(src[k]);
        else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && typeof target[k] === 'object') fill(target[k], src[k]);
      }
    };
    fill(s, fresh);
    s.version = D.VERSION;
    return s;
  };
  S.blankShape = () => ({
    flags: {}, settings: { pauseOnEvent: true, autosave: true }, queue: [], news: [], legacy: {}, prestigePts: 0, ngPlus: 0,
    stats: { hustles: 0, bizOpened: 0, bizUpgrades: 0, bizRevenue: 0, propsBought: 0, recruits: 0, sabotageWins: 0, sabotageFails: 0, sideDone: 0, sideFailed: 0,
      stockGains: 0, loansTaken: 0, loansRepaid: 0, donated: 0, events: 0, totalEarned: 0, totalSpent: 0, peakNW: 0, taxesPaid: 0, finesPaid: 0, daysNegative: 0 },
    eco: { mods: [] },
  });

  S.exportFile = function (s) {
    const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `underworld_${s.player.name.replace(/\W+/g, '_')}_jour${s.day}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  S.importText = function (text) {
    const s = JSON.parse(text);
    if (!s || !s.player || !s.eco || !Array.isArray(s.businesses)) throw new Error('Fichier de sauvegarde invalide');
    return S.migrate(s);
  };

  /* ---------- Panthéon (hors sauvegardes) ---------- */
  S.hof = function () {
    try { return JSON.parse(localStorage.getItem('uw_hof') || '[]'); } catch (e) { return []; }
  };
  S.addHof = function (entry) {
    const h = S.hof();
    h.push(entry);
    h.sort((a, b) => b.nw - a.nw);
    localStorage.setItem('uw_hof', JSON.stringify(h.slice(0, 50)));
  };

  /* ---------- New Game + ---------- */
  S.prestigeFor = (nw) => Math.max(0, Math.floor(Math.sqrt(Math.max(0, nw) / 10000)));
  S.canRetire = (s) => UW.Eco.netWorth(s) >= 1e6;
  S.retire = function (s) {
    const nw = UW.Eco.netWorth(s);
    const gained = S.prestigeFor(nw);
    S.addHof({ name: s.player.name, nw, day: s.day, level: s.player.level, ngPlus: s.ngPlus, date: Date.now(), chapter: s.missions.main });
    const ns = S.create({ name: s.player.name, legacy: s.legacy, ngPlus: s.ngPlus + 1, prestigePts: s.prestigePts + gained });
    ns.settings = s.settings;
    return { state: ns, gained };
  };
  S.legacyCost = (perk, rank) => perk.cost * (rank + 1);
})(window.UW);
