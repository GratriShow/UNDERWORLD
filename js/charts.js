/* UNDERWORLD — graphiques canvas interactifs (ligne, barres, anneau), animés à l'apparition */
(function (UW) {
  const C = (UW.Charts = {});
  const FONT = '11px "JetBrains Mono", ui-monospace, monospace';
  const GRID = 'rgba(233,237,245,0.05)';
  const AXIS = 'rgba(137,147,165,0.9)';
  const DUR = 700;
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  function setup(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(50, rect.width), h = Math.max(20, rect.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }
  /** Lance l'animation d'apparition puis remet la main au survol. */
  function animate(cfg, draw) {
    if (!cfg.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(null, 1);
    const t0 = performance.now();
    const step = (now) => { const p = Math.min(1, (now - t0) / DUR); draw(null, ease(p)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function tip(canvas) {
    let t = canvas.parentElement.querySelector('.chart-tip');
    if (!t) { t = document.createElement('div'); t.className = 'chart-tip'; canvas.parentElement.appendChild(t); }
    return t;
  }
  function niceTicks(min, max, n = 4) {
    if (min === max) max = min + 1;
    const span = max - min;
    const step0 = Math.pow(10, Math.floor(Math.log10(span / n)));
    const err = span / n / step0;
    const step = step0 * (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(v);
    return out;
  }
  const short = (v) => {
    const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(1) + ' Md';
    if (a >= 1e6) return (v / 1e6).toFixed(1) + ' M';
    if (a >= 1e3) return (v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + ' k';
    return (Math.round(v * 10) / 10).toString();
  };

  C.line = function (canvas, cfg) {
    const draw = (hover, prog = 1) => {
      const { ctx, w, h } = setup(canvas);
      const pad = { l: 54, r: 12, t: 12, b: 26 };
      const series = cfg.series.filter((s) => s.data.length);
      const n = Math.max(...series.map((s) => s.data.length), 2);
      let min = Infinity, max = -Infinity;
      series.forEach((s) => s.data.forEach((v) => { if (v < min) min = v; if (v > max) max = v; }));
      if (cfg.zero !== false) min = Math.min(min, 0);
      if (!isFinite(min)) { min = 0; max = 1; }
      const ticks = niceTicks(min, max);
      min = ticks[0]; max = ticks[ticks.length - 1];
      const X = (i) => pad.l + (i / (n - 1)) * (w - pad.l - pad.r);
      const Y = (v) => pad.t + (1 - (v - min) / (max - min || 1)) * (h - pad.t - pad.b);
      ctx.font = FONT;
      ctx.textBaseline = 'middle';
      ticks.forEach((t) => {
        ctx.strokeStyle = t === 0 ? 'rgba(233,237,245,0.14)' : GRID;
        ctx.setLineDash(t === 0 ? [] : [2, 4]);
        ctx.beginPath(); ctx.moveTo(pad.l, Y(t)); ctx.lineTo(w - pad.r, Y(t)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = AXIS; ctx.textAlign = 'right'; ctx.fillText(short(t), pad.l - 10, Y(t));
      });
      if (cfg.labels) {
        ctx.textAlign = 'center';
        const stepL = Math.max(1, Math.ceil(n / 6));
        for (let i = 0; i < n; i += stepL) { ctx.fillStyle = AXIS; ctx.fillText(cfg.labels[i] || '', X(i), h - 10); }
      }
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, pad.l + (w - pad.l - pad.r) * prog + 1, h); ctx.clip();
      series.forEach((s) => {
        const base = Y(Math.max(min, 0));
        if (cfg.area && series.length <= 2) {
          ctx.beginPath();
          s.data.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
          ctx.lineTo(X(s.data.length - 1), base); ctx.lineTo(X(0), base); ctx.closePath();
          const g = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
          g.addColorStop(0, s.color + '33'); g.addColorStop(1, s.color + '00');
          ctx.fillStyle = g; ctx.fill();
        }
        ctx.beginPath();
        s.data.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
        ctx.strokeStyle = s.color; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
      });
      ctx.restore();
      const t = tip(canvas);
      if (hover != null && hover >= 0 && hover < n) {
        ctx.strokeStyle = 'rgba(233,237,245,0.22)'; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(X(hover), pad.t); ctx.lineTo(X(hover), h - pad.b); ctx.stroke(); ctx.setLineDash([]);
        let html = `<b>${cfg.labels ? cfg.labels[hover] || '' : ''}</b>`;
        series.forEach((s) => {
          if (s.data[hover] === undefined) return;
          ctx.fillStyle = '#080B12'; ctx.strokeStyle = s.color; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(X(hover), Y(s.data[hover]), 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          html += `<div><i style="background:${s.color}"></i>${s.name} : ${(cfg.format || short)(s.data[hover])}</div>`;
        });
        t.innerHTML = html; t.style.opacity = 1;
        const x = X(hover);
        t.style.left = (x > w / 2 ? x - t.offsetWidth - 12 : x + 12) + 'px';
        t.style.top = pad.t + 'px';
      } else t.style.opacity = 0;
      canvas._X = { n, pad, w };
    };
    animate(cfg, draw);
    canvas.onmousemove = (e) => {
      if (!canvas._X) return;
      const r = canvas.getBoundingClientRect();
      const { n, pad, w } = canvas._X;
      const i = Math.round(((e.clientX - r.left - pad.l) / (w - pad.l - pad.r)) * (n - 1));
      draw(Math.max(0, Math.min(n - 1, i)));
    };
    canvas.onmouseleave = () => draw(null);
  };

  C.bars = function (canvas, cfg) {
    const draw = (hover, prog = 1) => {
      const { ctx, w, h } = setup(canvas);
      const items = cfg.items;
      const pad = { l: 4, r: 8, t: 8, b: 8 };
      const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
      const rowH = Math.min(26, (h - pad.t - pad.b) / Math.max(1, items.length));
      const labelW = Math.min(180, w * 0.38);
      ctx.textBaseline = 'middle';
      items.forEach((it, i) => {
        const y = pad.t + i * rowH;
        const bw = (Math.abs(it.value) / max) * (w - labelW - 96) * prog;
        if (i === hover) { ctx.fillStyle = 'rgba(56,155,255,0.06)'; ctx.fillRect(0, y, w, rowH); }
        ctx.font = '12px Inter, system-ui, sans-serif';
        ctx.fillStyle = 'rgba(233,237,245,0.8)'; ctx.textAlign = 'left';
        ctx.fillText(it.label.length > 24 ? it.label.slice(0, 23) + '…' : it.label, pad.l, y + rowH / 2);
        ctx.fillStyle = 'rgba(233,237,245,0.05)'; ctx.fillRect(labelW, y + rowH / 2 - 3, w - labelW - 96, 6);
        ctx.fillStyle = it.value < 0 ? '#F05D68' : it.color || '#D6A84F';
        ctx.fillRect(labelW, y + rowH / 2 - 3, Math.max(2, bw), 6);
        ctx.font = FONT; ctx.fillStyle = AXIS; ctx.fillText((cfg.format || short)(it.value), labelW + (w - labelW - 96) + 10, y + rowH / 2);
      });
      canvas._B = { rowH, pad };
    };
    animate(cfg, draw);
    canvas.onmousemove = (e) => { if (!canvas._B) return; const r = canvas.getBoundingClientRect(); const { rowH, pad } = canvas._B; draw(Math.floor((e.clientY - r.top - pad.t) / rowH)); };
    canvas.onmouseleave = () => draw(null);
  };

  C.donut = function (canvas, cfg) {
    const draw = (hover, prog = 1) => {
      const { ctx, w, h } = setup(canvas);
      const items = cfg.items.filter((i) => i.value > 0);
      const tot = items.reduce((a, b) => a + b.value, 0) || 1;
      const cx = Math.min(w, h) / 2, cy = h / 2, R = Math.min(w, h) / 2 - 8, r = R * 0.68;
      let a = -Math.PI / 2;
      items.forEach((it, i) => {
        const da = (it.value / tot) * Math.PI * 2 * prog;
        ctx.beginPath();
        ctx.arc(cx, cy, i === hover ? R + 3 : R, a + 0.012, a + da - 0.012);
        ctx.arc(cx, cy, r, a + da - 0.012, a + 0.012, true);
        ctx.closePath();
        ctx.fillStyle = it.color; ctx.globalAlpha = hover == null || i === hover ? 1 : 0.45; ctx.fill(); ctx.globalAlpha = 1;
        it._a = [a, a + da];
        a += da;
      });
      ctx.fillStyle = '#E9EDF5'; ctx.font = '500 14px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const center = hover != null && items[hover] ? items[hover] : null;
      ctx.fillText((cfg.format || short)(center ? center.value : tot), cx, cy - 7);
      ctx.font = '11px Inter, sans-serif'; ctx.fillStyle = AXIS;
      ctx.fillText(center ? `${center.label} · ${Math.round((center.value / tot) * 100)} %` : cfg.title || 'Total', cx, cy + 12);
      ctx.textAlign = 'left';
      const lx = cx * 2 + 18;
      items.slice(0, 9).forEach((it, i) => {
        const y = 16 + i * 20;
        ctx.fillStyle = it.color; ctx.fillRect(lx, y - 1.5, 10, 3);
        ctx.font = '12px Inter, sans-serif'; ctx.fillStyle = i === hover ? '#E9EDF5' : 'rgba(233,237,245,0.7)';
        ctx.fillText(it.label, lx + 18, y);
        ctx.font = FONT; ctx.fillStyle = AXIS; ctx.textAlign = 'right';
        ctx.fillText(Math.round((it.value / tot) * 100) + ' %', w - 6, y); ctx.textAlign = 'left';
      });
      canvas._D = { cx, cy, R, r, items };
    };
    animate(cfg, draw);
    canvas.onmousemove = (e) => {
      if (!canvas._D) return;
      const rc = canvas.getBoundingClientRect();
      const { cx, cy, R, r, items } = canvas._D;
      const x = e.clientX - rc.left - cx, y = e.clientY - rc.top - cy;
      const d = Math.hypot(x, y);
      if (d < r || d > R + 4) return draw(null);
      let ang = Math.atan2(y, x);
      if (ang < -Math.PI / 2) ang += Math.PI * 2;
      draw(items.findIndex((it) => ang >= it._a[0] && ang < it._a[1]));
    };
    canvas.onmouseleave = () => draw(null);
  };

  C.spark = function (canvas, cfg) {
    const { data, color } = cfg;
    const { ctx, w, h } = setup(canvas);
    if (!data || data.length < 2) return;
    const min = Math.min(...data), max = Math.max(...data);
    const P = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
    ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, color + '30'); g.addColorStop(1, color + '00');
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
  };
})(window.UW);
