/* UNDERWORLD — utilitaires */
window.UW = window.UW || {};
(function (UW) {
  const U = (UW.U = {});

  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.rint = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.rfloat = (a, b) => a + Math.random() * (b - a);
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.gauss = () => {
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  U.uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9);
  U.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.weighted = (items, wfn) => {
    const ws = items.map(wfn);
    const tot = ws.reduce((a, b) => a + b, 0);
    if (tot <= 0) return null;
    let r = Math.random() * tot;
    for (let i = 0; i < items.length; i++) {
      r -= ws[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  };
  U.sum = (arr, fn = (x) => x) => arr.reduce((a, x) => a + fn(x), 0);

  const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

  U.num = (n) => nf0.format(Math.round(n || 0));
  U.num1 = (n) => nf1.format(n || 0);
  U.num2 = (n) => nf2.format(n || 0);
  /** Montant compact : 1,2 M€ */
  U.money = (n, full) => {
    n = n || 0;
    const s = n < 0 ? '−' : '';
    const a = Math.abs(n);
    if (!full) {
      if (a >= 1e12) return s + nf1.format(a / 1e12) + ' T€';
      if (a >= 1e9) return s + nf1.format(a / 1e9) + ' Md€';
      if (a >= 1e6) return s + nf2.format(a / 1e6) + ' M€';
      if (a >= 1e5) return s + nf1.format(a / 1e3) + ' k€';
    }
    return s + nf0.format(Math.round(a)) + ' €';
  };
  U.signed = (n) => (n >= 0 ? '+' : '') + U.money(n).replace('−', '−');
  U.pct = (n, d = 1) => (n * 100).toFixed(d).replace('.', ',') + ' %';
  U.esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.attr = (o) => U.esc(JSON.stringify(o));

  // Calendrier : mois de 28 jours, années de 12 mois
  U.MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  U.DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  U.DPM = 28;
  U.DPY = 336;
  U.date = (day) => {
    const z = day - 1;
    const y = 2026 + Math.floor(z / U.DPY);
    const m = Math.floor((z % U.DPY) / U.DPM);
    const d = (z % U.DPM) + 1;
    const wd = z % 7;
    const week = Math.floor(z / 7) + 1;
    return { y, m, d, wd, week, label: `${d} ${U.MONTHS[m]} ${y}`, short: `${d}/${m + 1}/${String(y).slice(2)}`, weekday: U.DAYS[wd] };
  };
  U.isWeekStart = (day) => (day - 1) % 7 === 0;
  U.isMonthStart = (day) => (day - 1) % U.DPM === 0;

  U.deepClone = (o) => JSON.parse(JSON.stringify(o));
})(window.UW);
