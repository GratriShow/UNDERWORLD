/* UNDERWORLD — illustrations générées : panoramas nocturnes, portraits, emblèmes.
   Les images sont dessinées une seule fois sur canvas, puis exposées en classes CSS (aucun poids dans le DOM).
   Pour utiliser de vraies photos, renseigner UW.Art.PHOTOS = { 'clé': 'assets/photo.jpg' }. */
(function (UW) {
  const A = (UW.Art = {});
  A.PHOTOS = {};
  const done = new Set();
  let sheet = null;

  const hash = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; };
  A.rng = (seed) => { let a = hash(String(seed)); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hex = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

  /** Dessine une ville nocturne cinématographique. */
  A.draw = function (key, o = {}) {
    const w = o.w || 1200, h = o.h || 420, k = w / 1600;
    const r = A.rng(key);
    const R = (a, b) => a + r() * (b - a);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    const accent = o.accent || '#389BFF';
    const warm = o.warm ?? 0.55;
    const water = o.water !== false;
    const hy = Math.round(h * (water ? 0.68 : 0.86));

    // ciel
    let g = c.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, '#03050a'); g.addColorStop(0.5, '#0a1222'); g.addColorStop(0.85, '#17243A'); g.addColorStop(1, '#2a2233');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sx = w * R(0.15, 0.85);
    g = c.createRadialGradient(sx, hy, 0, sx, hy, w * 0.65);
    g.addColorStop(0, `rgba(226,140,72,${0.75 * warm})`); g.addColorStop(0.3, `rgba(150,70,90,${0.3 * warm})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, hy);
    // nuages
    for (let i = 0; i < 7; i++) {
      const cx = R(0, w), cy = R(hy * 0.15, hy * 0.75), rx = R(160, 420) * k;
      g = c.createRadialGradient(cx, cy, 0, cx, cy, rx);
      const col = i % 3 === 0 ? 'rgba(129,84,216,0.07)' : i % 3 === 1 ? `rgba(214,140,80,${0.08 * warm})` : 'rgba(23,36,58,0.35)';
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.translate(cx, cy); c.scale(1, 0.28); c.translate(-cx, -cy); c.fillStyle = g; c.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); c.restore();
    }
    // étoiles
    for (let i = 0; i < 140 * k + 40; i++) { c.fillStyle = `rgba(233,237,245,${R(0.08, 0.6)})`; c.fillRect(R(0, w), R(0, hy * 0.5), R(0.6, 1.4), R(0.6, 1.4)); }
    // reliefs lointains
    c.fillStyle = '#0b1322';
    c.beginPath(); c.moveTo(0, hy);
    let y = hy - R(30, 70) * k;
    for (let x = 0; x <= w; x += 40 * k) { y = Math.min(hy - 8 * k, Math.max(hy - 120 * k, y + R(-18, 18) * k)); c.lineTo(x, y); }
    c.lineTo(w, hy); c.fill();

    const hz = c.createLinearGradient(0, hy - h * 0.25, 0, hy);
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, `rgba(214,140,90,${0.12 * warm})`);
    c.fillStyle = hz; c.fillRect(0, hy - h * 0.25, w, h * 0.25);
    // couches d'immeubles
    const layers = [
      { col: '#0f1a2c', sc: 0.5, hmin: 0.06, hmax: 0.26, lit: 0.22, wa: 0.35, fog: 'rgba(23,36,58,0.45)' },
      { col: '#0a111d', sc: 0.75, hmin: 0.05, hmax: (o.tall || 0.62), lit: 0.3, wa: 0.6, fog: 'rgba(23,36,58,0.18)', towers: true },
      { col: '#05080e', sc: 1, hmin: 0.03, hmax: 0.17, lit: 0.38, wa: 0.85, fog: null, neon: true },
    ];
    const density = o.density ?? 0.65;
    const winCols = ['#ffd49a', '#ffe7c2', '#bcd9ff', '#e9edf5'];
    for (const L of layers) {
      let x = -10;
      while (x < w) {
        const bw = R(22, 64) * k * L.sc * (1.3 - density * 0.5);
        const isTower = L.towers && r() < 0.16 * (0.5 + density);
        const bh = h * (isTower ? R(L.hmax * 0.65, L.hmax) : R(L.hmin, L.hmax * 0.55)) * (0.6 + density * 0.5);
        const top = hy - bh;
        c.fillStyle = L.col;
        c.fillRect(x, top, bw, bh + 1);
        // retraits et flèches
        if (isTower && r() < 0.6) { const tw = bw * R(0.4, 0.7); c.fillRect(x + (bw - tw) / 2, top - bh * 0.12, tw, bh * 0.12 + 1); }
        if (isTower && r() < 0.5) {
          const ax = x + bw / 2, ah = R(20, 60) * k;
          c.strokeStyle = L.col; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(ax, top - bh * 0.12); c.lineTo(ax, top - bh * 0.12 - ah); c.stroke();
          c.fillStyle = '#ff4d5e'; c.shadowColor = '#ff4d5e'; c.shadowBlur = 8; c.fillRect(ax - 1.5, top - bh * 0.12 - ah - 2, 3, 3); c.shadowBlur = 0;
        }
        // arête éclairée
        if (isTower) {
          const eg = c.createLinearGradient(0, top, 0, hy);
          eg.addColorStop(0, hex(accent, 0.55)); eg.addColorStop(1, hex(accent, 0));
          c.fillStyle = eg; c.fillRect(x + bw - 1.5 * k, top, 1.5 * k, bh);
          if (r() < 0.45) { c.fillStyle = hex(accent, 0.8); c.shadowColor = accent; c.shadowBlur = 10; c.fillRect(x + 2, top + 3 * k, bw - 4, 2 * k); c.shadowBlur = 0; }
        }
        // fenêtres
        const lit = L.lit * R(0.4, 1.6);
        const cw = Math.max(1.5, 3 * k * L.sc), gap = Math.max(1.5, 3 * k * L.sc);
        const tone = winCols[Math.floor(r() * winCols.length)];
        for (let wy = top + gap * 2; wy < hy - gap * 2; wy += cw + gap) {
          for (let wx = x + gap; wx < x + bw - cw; wx += cw + gap) {
            if (r() < lit) { c.fillStyle = hex(tone, L.wa * R(0.35, 1)); c.fillRect(wx, wy, cw, cw * 1.25); }
          }
        }
        // néons
        if (L.neon && r() < 0.12) {
          const nc = [accent, '#D6A84F', '#8154D8', '#F05D68'][Math.floor(r() * 4)];
          c.fillStyle = nc; c.shadowColor = nc; c.shadowBlur = 14;
          c.fillRect(x + bw * 0.15, top + R(6, 20) * k, bw * R(0.3, 0.7), 3 * k); c.shadowBlur = 0;
        }
        x += bw + R(0, 6) * k;
      }
      if (L.fog) { const fg = c.createLinearGradient(0, hy - h * 0.35, 0, hy); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, L.fog); c.fillStyle = fg; c.fillRect(0, 0, w, hy); }
    }
    // tour héroïque
    if (o.hero) {
      const tx = w * (o.heroX || 0.62), tw = 96 * k, th = h * 0.52;
      const tg = c.createLinearGradient(tx, 0, tx + tw, 0);
      tg.addColorStop(0, '#0c1422'); tg.addColorStop(0.5, '#1b2b45'); tg.addColorStop(1, '#070b13');
      c.fillStyle = tg;
      c.beginPath(); c.moveTo(tx, hy); c.lineTo(tx + tw * 0.12, hy - th); c.lineTo(tx + tw * 0.5, hy - th - 70 * k); c.lineTo(tx + tw * 0.88, hy - th); c.lineTo(tx + tw, hy); c.fill();
      c.strokeStyle = hex(accent, 0.45); c.lineWidth = 1.2 * k;
      c.beginPath(); c.moveTo(tx + tw * 0.88, hy - th); c.lineTo(tx + tw, hy); c.stroke();
      c.fillStyle = '#ff4d5e'; c.fillRect(tx + tw * 0.5 - 1.5, hy - th - 72 * k, 3, 3);
      for (let wy = hy - th + 10; wy < hy - 6; wy += 6 * k) for (let wx = tx + tw * 0.2; wx < tx + tw * 0.8; wx += 5 * k) if (r() < 0.4) { c.fillStyle = hex(r() < 0.6 ? '#ffe7c2' : '#bcd9ff', R(0.2, 0.65)); c.fillRect(wx, wy, 2.5 * k, 3 * k); }
    }
    // eau ou sol
    if (water) {
      g = c.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#0c1322'); g.addColorStop(1, '#03050a');
      c.fillStyle = g; c.fillRect(0, hy, w, h - hy);
      c.save(); c.globalAlpha = 0.3; c.translate(0, hy * 2); c.scale(1, -1);
      c.drawImage(cv, 0, hy - (h - hy), w, h - hy, 0, hy - (h - hy), w, h - hy); c.restore();
      for (let i = 0; i < 260 * k + 60; i++) {
        const ry = R(hy + 2, h), len = R(10, 80) * k;
        c.fillStyle = r() < 0.12 ? hex(r() < 0.5 ? '#ffd49a' : accent, R(0.15, 0.5)) : 'rgba(3,5,10,0.55)';
        c.fillRect(R(0, w), ry, len, R(0.8, 2));
      }
      c.fillStyle = hex(accent, 0.25); c.fillRect(0, hy, w, 1);
    } else {
      g = c.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#070a12'); g.addColorStop(1, '#020306');
      c.fillStyle = g; c.fillRect(0, hy, w, h - hy);
      for (let i = 0; i < 60; i++) { const bx = R(0, w), by = R(hy, h); const bg = c.createRadialGradient(bx, by, 0, bx, by, R(4, 14) * k); bg.addColorStop(0, hex(r() < 0.6 ? '#ffd49a' : accent, 0.35)); bg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = bg; c.fillRect(bx - 20, by - 20, 40, 40); }
    }
    // teinte d'ambiance + vignette
    if (o.tint) { c.fillStyle = hex(o.tint, 0.16); c.globalCompositeOperation = 'overlay'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; c.fillStyle = hex(o.tint, 0.08); c.fillRect(0, 0, w, h); }
    const vg = c.createRadialGradient(w / 2, h * 0.55, h * 0.3, w / 2, h * 0.55, w * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(3,4,8,0.65)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);
    return cv.toDataURL('image/jpeg', 0.86);
  };

  /** Retourne une classe CSS portant l'illustration (générée une fois). */
  A.cls = function (key, o) {
    const name = 'art-' + hash(key + JSON.stringify(o || {})).toString(36);
    if (done.has(name)) return name;
    if (!sheet) { const el = document.createElement('style'); el.id = 'art-sheet'; document.head.appendChild(el); sheet = el.sheet; }
    let url;
    try { url = A.PHOTOS[key] || A.draw(key, o); } catch (e) { url = ''; }
    sheet.insertRule(`.${name}{background-image:url("${url}")}`, sheet.cssRules.length);
    // une vraie photo n'a pas besoin de l'éclaircissement prévu pour les illustrations nocturnes
    if (A.PHOTOS[key]) sheet.insertRule(`.mc-media .${name}{filter:saturate(.9) brightness(.85)}`, sheet.cssRules.length);
    done.add(name);
    return name;
  };

  /* Préréglages */
  A.district = (d, size = 'm') => A.cls('d-' + d.id, { w: size === 'l' ? 1400 : 640, h: size === 'l' ? 440 : 300, accent: d.color === '#f1faee' ? '#D6A84F' : d.color, density: Math.min(1, 0.35 + d.land * 0.25), tall: 0.35 + d.land * 0.12, warm: 0.25 + (d.id.length % 4) * 0.15 });
  A.page = (key, accent = '#389BFF', warm = 0.5) => A.cls('p-' + key, { w: 1600, h: 380, accent, warm, density: 0.7, tall: 0.62 });
  A.hero = () => A.cls('hero-main', { w: 1800, h: 620, accent: '#389BFF', warm: 0.8, density: 0.85, tall: 0.6, hero: true, heroX: 0.64 });
  A.event = (id) => { const t = (UW.Icons.EVENT[id] || ['info', '#389BFF'])[1]; return A.cls('e-' + id, { w: 900, h: 300, accent: t, tint: t, warm: 0.35, density: 0.7 }); };

  /** Portrait stylisé (silhouette noire, lumière de contour). */
  A.portrait = function (n, size = 64) {
    const r = A.rng(n.id);
    const col = n.color || '#389BFF';
    const id = 'pt' + hash(n.id).toString(36);
    const hair = Math.floor(r() * 5);
    const suit = ['gerant', 'banquier', 'avocat', 'politicien', 'comptable'].includes(n.role);
    const glasses = n.traits && (n.traits.includes('violent') || n.role === 'informateur' || n.role === 'garde');
    const bokeh = Array.from({ length: 6 }, () => `<circle cx="${(r() * 100).toFixed(0)}" cy="${(r() * 60).toFixed(0)}" r="${(3 + r() * 8).toFixed(1)}" fill="${r() < 0.5 ? col : '#D6A84F'}" opacity="${(0.08 + r() * 0.18).toFixed(2)}"/>`).join('');
    const hairs = [
      '<path d="M34 42c0-12 7-19 16-19s16 6 16 18c-3-6-9-9-16-9s-13 3-16 10z" fill="#06080d"/>',
      '<path d="M33 48c-1-16 6-25 17-25s18 9 17 25c0 10 2 18 4 24H30c2-6 3-14 3-24z" fill="#06080d"/>',
      '<path d="M35 40c1-10 7-16 15-16s14 6 15 16c-4-4-9-6-15-6s-11 2-15 6z" fill="#06080d"/><circle cx="50" cy="22" r="6" fill="#06080d"/>',
      '',
      '<path d="M28 37h44c-2 3-6 4-10 4H38c-4 0-8-1-10-4z" fill="#05070b"/><path d="M37 37c0-9 5-15 13-15s13 6 13 15z" fill="#05070b"/><path d="M37 33h26" stroke="' + col + '" stroke-opacity=".5" stroke-width="1.2"/>',
    ];
    return `<svg class="portrait" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <defs><radialGradient id="${id}b" cx="75%" cy="20%" r="90%"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset=".55" stop-color="#17243A"/><stop offset="1" stop-color="#080B12"/></radialGradient>
      <filter id="${id}f"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
      <rect width="100" height="100" fill="url(#${id}b)"/><g filter="url(#${id}f)">${bokeh}</g>
      <path d="M12 100c3-18 17-27 38-27s35 9 38 27z" fill="#070a10"/>
      ${suit ? `<path d="M42 74l8 14 8-14M50 88v12" stroke="#1c2638" stroke-width="2" fill="none"/><path d="M47 76l3 6 3-6" fill="#D6A84F" opacity=".6"/>` : ''}
      <path d="M44 62h12v13H44z" fill="#080b12"/>
      <ellipse cx="50" cy="45" rx="15" ry="18.5" fill="#0b0f18"/>
      <path d="M62 34c4 6 4 16 0 22" stroke="${col}" stroke-width="1.6" fill="none" opacity=".85"/>
      <path d="M76 84c6 4 9 9 10 16" stroke="${col}" stroke-width="1.6" fill="none" opacity=".6"/>
      ${hairs[hair]}
      ${glasses ? `<path d="M38 45h10v4h-10zM52 45h10v4h-10z" fill="#020305"/><path d="M48 46h4" stroke="#020305" stroke-width="1.2"/><path d="M53 46h6" stroke="${col}" stroke-opacity=".7" stroke-width=".8"/>` : ''}
    </svg>`;
  };

  /** Emblème d'organisation. */
  A.emblem = function (name, color, size = 56) {
    const id = 'em' + hash(name).toString(36);
    const ini = name.replace(/^(Les?|La|Le|Groupe|Famille|Clan|Imperium|Holding|Cartel)\s+/i, '').split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
    return `<svg class="emblem" viewBox="0 0 64 72" width="${size}" height="${size * 1.12}" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="#080B12"/></linearGradient></defs>
      <path d="M32 2 60 12v22c0 18-12 30-28 36C16 64 4 52 4 34V12z" fill="url(#${id})" stroke="${color}" stroke-width="1.5"/>
      <path d="M32 8 54 16v18c0 14-9 24-22 29C19 58 10 48 10 34V16z" fill="none" stroke="${color}" stroke-opacity=".3"/>
      <text x="32" y="43" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="600" font-size="19" fill="#E9EDF5" letter-spacing="1">${ini}</text>
    </svg>`;
  };
})(window.UW);
