/* UNDERWORLD — noyau d'interface : rendu, navigation, modales, notifications, dispatcher */
(function (UW) {
  const U = UW.U, D = UW.D;
  const UI = (UW.UI = {});

  UI.st = { view: 'dashboard', speed: 1, paused: true, charts: [], modal: null, tab: {}, histRange: 90, notif: false, seenTop: null, dayFrac: 0, animCharts: true };
  const $ = (sel) => document.querySelector(sel);
  const ico = (n, c) => UW.Icons.svg(n, c);
  UI.ico = ico;
  UI.icon = ico;

  UI.NAV_GROUPS = [
    ['Empire', [['dashboard', 'Tableau de bord'], ['jobs', 'Petits boulots'], ['opportunities', 'Opportunités'], ['city', 'Ville'], ['business', 'Entreprises'], ['estate', 'Immobilier'], ['finance', 'Finance']]],
    ['Pouvoir', [['network', 'Réseau'], ['rivals', 'Rivaux'], ['influence', 'Influence']]],
    ['Ascension', [['character', 'Personnage'], ['goals', 'Ambitions'], ['missions', 'Missions'], ['upgrades', 'Améliorations'], ['achievements', 'Succès'], ['prestige', 'Héritage']]],
    ['Données', [['stats', 'Statistiques'], ['ranking', 'Classement'], ['journal', 'Journal'], ['system', 'Sauvegardes']]],
  ];
  UI.NAV = UI.NAV_GROUPS.flatMap((g) => g[1]);

  /* ---------- Helpers HTML ---------- */
  UI.btn = (label, act, args = [], cls = '', extra = '') =>
    `<button class="btn ${cls}" data-act="${act}" data-args='${U.esc(JSON.stringify(args))}' ${extra}>${label}</button>`;
  UI.bar = (v, max, color, label, cls = '') => `<div class="bar ${cls}" title="${U.esc(label || '')}"><i style="width:${U.clamp((v / (max || 1)) * 100, 0, 100)}%;--c:${color}"></i></div>`;
  UI.kpi = (label, value, sub = '', cls = '', icon = '') => `<div class="kpi ${cls}"><div class="kpi-l">${icon ? ico(icon) : ''}${label}</div><div class="kpi-v">${value}</div>${sub ? `<div class="kpi-s">${sub}</div>` : ''}</div>`;
  UI.chart = function (type, cfg, h = 220, cls = '') {
    const id = 'ch_' + Math.random().toString(36).slice(2, 8);
    UI.st.charts.push({ id, type, cfg });
    return `<div class="chart-wrap ${cls}" style="height:${h}px"><canvas id="${id}"></canvas></div>`;
  };
  UI.tabs = function (key, tabs, def) {
    const cur = UI.st.tab[key] || def || tabs[0][0];
    return { cur, html: `<div class="tabs">${tabs.map(([id, label, n]) => `<button class="tab ${id === cur ? 'on' : ''}" data-act="tab" data-args='${U.esc(JSON.stringify([key, id]))}'>${label}${n !== undefined ? `<em>${n}</em>` : ''}</button>`).join('')}</div>` };
  };
  UI.color = (v) => (v >= 0 ? 'pos' : 'neg');
  const stripEmoji = (s) => String(s).replace(/[\p{Extended_Pictographic}️‍]/gu, '').trim();
  UI.stripEmoji = stripEmoji;

  /* ---------- Notifications ---------- */
  const TOAST_ICO = { good: 'check', bad: 'alert', level: 'upgrades', achievement: 'achievements', info: 'info' };
  UI.toast = function (msg, type = 'info') {
    const root = $('#toasts');
    if (!root) return;
    const el = document.createElement('div');
    const dur = type === 'bad' ? 5200 : 3800;
    el.className = `toast t-${type}`;
    el.style.setProperty('--d', dur + 'ms');
    el.innerHTML = `<span class="t-ico">${ico(TOAST_ICO[type] || 'info')}</span><span>${stripEmoji(msg)}</span><span class="t-life"></span>`;
    root.appendChild(el);
    while (root.children.length > 5) root.firstChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 450); }, dur);
  };

  /* ---------- Modales ---------- */
  UI.modal = function (m) {
    UI.st.modal = m;
    UI.renderModal();
  };
  const modalIcon = (i) => (i && UW.Icons.P[i] ? i : 'info');
  UI.renderModal = function () {
    const m = UI.st.modal;
    const root = $('#modal-root');
    if (!root) return;
    if (!m) { root.innerHTML = ''; root.classList.remove('open'); return; }
    if (!m._id) m._id = Math.random().toString(36).slice(2);
    const same = root.dataset.mid === m._id;
    if (m.keep && same) return;
    const prevScroll = root.querySelector('.modal-b') ? root.querySelector('.modal-b').scrollTop : 0;
    UI.st.charts = UI.st.charts.filter((c) => !c.modal);
    const before = UI.st.charts.length;
    const body = typeof m.body === 'function' ? m.body() : m.body;
    UI.st.charts.slice(before).forEach((c) => (c.modal = true));
    const actions = typeof m.actions === 'function' ? m.actions() : m.actions || [];
    root.innerHTML = `<div class="modal-bg" ${m.locked ? '' : 'data-act="closeModal"'}></div>
      <div class="modal ${m.wide ? 'wide' : ''} ${m.cls || ''}" role="dialog" aria-modal="true" style="${same ? 'animation:none' : ''}">
        ${m.art ? `<div class="modal-media"><div class="art ${m.art}"></div></div>` : ''}
        <div class="modal-h"><span class="m-ico">${ico(modalIcon(m.icon))}</span><div class="grow">${m.eyebrow ? `<span class="eyebrow">${m.eyebrow}</span>` : ''}<h3>${m.title}</h3></div>${m.locked ? '' : `<button class="x" data-act="closeModal" aria-label="Fermer">${ico('x')}</button>`}</div>
        <div class="modal-b">${body}</div>
        ${actions.length ? `<div class="modal-f">${actions.map((a) => UI.btn(a.label, a.act, a.args || [], a.cls || '', a.disabled ? 'disabled' : '')).join('')}</div>` : ''}
      </div>`;
    root.dataset.mid = m._id;
    root.classList.add('open');
    if (same) root.querySelector('.modal-b').scrollTop = prevScroll;
    if (!same && m.onMount) m.onMount(root);
    UI.drawCharts();
  };
  UI.closeModal = function () {
    const m = UI.st.modal;
    UI.st.modal = null;
    UI.renderModal();
    if (m && m.onClose) m.onClose();
    UI.processQueue();
  };

  /* ---------- File d'événements ---------- */
  UI.queueEvent = (q) => UW.G && UW.G.queue.push(q);
  UI.processQueue = function () {
    const s = UW.G;
    if (!s || UI.st.modal || !s.queue.length) return;
    const q = s.queue[0];
    // événements réglés automatiquement : un simple message, pas de fenêtre ni de pause
    if (q.type === 'event') {
      const ci = UW.Events.autoChoice(s, q);
      if (ci >= 0) {
        const ev = UW.Events.get(q.id);
        const res = UW.Events.resolve(s, 0, ci);
        UW.Prog.checkAchievements(s);
        UI.toast(`<b>${ev.title}</b> · ${res}`, 'info');
        return UI.processQueue();
      }
    }
    if (s.settings.pauseOnEvent) UI.setPaused(true);
    if (q.type === 'event') return UW.Views.eventModal(s, 0);
    s.queue.shift();
    if (q.type === 'chapter') return UW.Views.chapterModal(s, q);
    if (q.type === 'victory') return UW.Views.victoryModal(s);
    UI.processQueue();
  };

  /* ---------- Rendu ---------- */
  UI.setPaused = function (p) { UI.st.paused = p; UI.renderTop(); };
  UI.focusBusy = () => { const a = document.activeElement; return a && ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName); };

  UI.render = function (fromTick) {
    const s = UW.G;
    if (!s) return;
    UI.renderTop();
    UI.renderNav();
    UI.renderTicker();
    if (!(fromTick && UI.focusBusy())) {
      const view = $('#view');
      const scroll = view.scrollTop;
      UI.st.charts = UI.st.charts.filter((c) => c.modal);
      UI.st.animCharts = !fromTick;
      const fn = UW.Views[UI.st.view] || UW.Views.dashboard;
      try {
        view.innerHTML = `<div class="view-in ${fromTick ? '' : 'anim'}">${fn(s)}</div>`;
      } catch (e) {
        console.error(e);
        view.innerHTML = `<div class="page"><div class="panel"><div class="panel-b"><h3>Erreur d'affichage</h3><pre>${U.esc(e.stack)}</pre></div></div></div>`;
      }
      view.scrollTop = scroll;
      UI.drawCharts(true);
    }
    if (UI.st.modal && UI.st.modal.live && !(fromTick && UI.focusBusy())) UI.renderModal();
    UI.processQueue();
  };
  UI.drawCharts = function (viewOnly) {
    const list = UI.st.charts.filter((c) => (viewOnly ? !c.modal : true));
    const anim = UI.st.animCharts;
    requestAnimationFrame(() => {
      for (const c of list) {
        const el = document.getElementById(c.id);
        if (!el || el.dataset.drawn) continue;
        el.dataset.drawn = 1;
        try { UW.Charts[c.type](el, Object.assign({ animate: anim }, c.cfg)); } catch (e) { console.error(e); }
      }
    });
  };

  UI.renderNav = function () {
    const s = UW.G;
    const badges = {
      missions: s.missions.offers.length && s.missions.side.length < 3 ? s.missions.offers.length : '',
      jobs: UW.Jobs.ensure(s).offers.filter((o) => !UW.Jobs.canStart(s, o)).length || '',
      opportunities: UW.Opps ? UW.Opps.ensure(s).active.length || '' : '',
      goals: UW.Goals ? UW.Goals.ensure(s).weekly.filter((c) => !c.done).length || '' : '',
      character: s.player.sp > 0 ? s.player.sp : '',
      prestige: s.prestigePts > 0 ? s.prestigePts : '',
    };
    $('#nav').innerHTML = UI.NAV_GROUPS.map(([g, items]) => `<div class="nav-g">${g}</div>` + items.map(([id, label]) => `<button class="nav-i ${UI.st.view === id ? 'on' : ''}" data-act="go" data-args='["${id}"]'>
      ${ico(id)}<span>${label}</span>${badges[id] ? `<em>${badges[id]}</em>` : ''}</button>`).join('')).join('');
    const p = s.player;
    const need = UW.Prog.xpNeeded(p.level);
    const frac = U.clamp(p.xp / need, 0, 1);
    const C = 2 * Math.PI * 18;
    $('#side-player').innerHTML = `<div class="side-player" data-act="go" data-args='["character"]'>
      <div class="sp-top"><div class="sp-lvl"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="18" fill="none" stroke="rgba(233,237,245,.08)" stroke-width="2.5"/><circle cx="21" cy="21" r="18" fill="none" stroke="#D6A84F" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/></svg><b>${p.level}</b></div>
      <div class="grow"><div class="sp-name">${U.esc(p.name)}</div><div class="sp-sub">${s.goals && s.goals.titles.length ? s.goals.titles[s.goals.titles.length - 1] : UI.title(s)}${s.ngPlus ? ` · NG+${s.ngPlus}` : ''}</div></div></div>
      <div class="sp-xp"><div class="row-sb"><span>XP</span><span>${U.num(p.xp)} / ${U.num(need)}</span></div>${UI.bar(p.xp, need, '#D6A84F', 'Expérience', 'glow')}</div>
    </div>`;
  };
  UI.title = function (s) {
    const nw = UW.Eco.netWorth(s);
    if (nw >= 1e8) return 'Empereur';
    if (nw >= 1e7) return 'Magnat';
    if (nw >= 1e6) return 'Parrain';
    if (nw >= 1e5) return 'Entrepreneur';
    if (nw >= 1e4) return 'Débrouillard';
    return 'Inconnu des rues';
  };

  UI.clock = () => { const t = (6 + UI.st.dayFrac * 24) % 24; const h = Math.floor(t); const m = Math.floor(((t - h) * 60) / 5) * 5; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
  UI.updateClock = () => { const el = document.getElementById('clock'); if (el) el.textContent = UI.clock(); };

  UI.unread = function (s) {
    if (!UI.st.seenTop) return 0;
    const i = s.log.indexOf(UI.st.seenTop);
    return i < 0 ? Math.min(s.log.length, 9) : i;
  };

  UI.renderTop = function () {
    const s = UW.G;
    if (!s) return;
    const p = s.player;
    const dt = U.date(s.day);
    const ph = D.PHASES[s.eco.phase];
    const today = s.hist.daily[s.hist.daily.length - 1];
    const dayNet = today ? today.inc - today.exp : 0;
    const maxE = UW.Mods.maxEnergy(s);
    const unread = UI.unread(s);
    const res = (cls, icon, label, value, bar) => `<div class="res ${cls}">${ico(icon)}<div><div class="res-l">${label}</div><div class="res-v">${value}</div>${bar || ''}</div></div>`;
    $('#topbar').innerHTML = `
      <div class="tb-date"><div class="tb-clock" id="clock">${UI.clock()}</div><div><div class="tb-day">${dt.weekday} ${dt.d} ${U.MONTHS[dt.m]} ${dt.y}</div><div class="tb-sub"><span class="phase-dot" style="color:${ph.color}"></span>${ph.name} · Jour ${s.day}</div></div></div>
      <div class="tb-res">
        ${res('cash', 'coins', 'Trésorerie', `<span class="${p.cash < 0 ? 'neg' : ''}">${U.money(p.cash)}</span>`)}
        ${res('', dayNet >= 0 ? 'trendUp' : 'trendDown', 'Revenu / jour', `<span class="${UI.color(dayNet)}">${U.signed(dayNet)}</span>`)}
        ${res('', 'star', 'Réputation', U.num1(p.rep), UI.bar(p.rep, 100, '#D6A84F'))}
        ${res('', 'influence', 'Influence', U.num1(p.inf), UI.bar(p.inf, 100, '#8154D8'))}
        ${res('opt2', 'flame', 'Chaleur', `<span class="${p.heat > 60 ? 'neg' : ''}">${U.num1(p.heat)}</span>`, UI.bar(p.heat, 100, p.heat > 60 ? '#F05D68' : '#E8792F'))}
        ${res('opt', 'bolt', 'Énergie', `${Math.floor(p.energy)}<span class="dim">/${maxE}</span>`, UI.bar(p.energy, maxE, '#389BFF'))}
      </div>
      <div class="tb-right">
        <div class="speed" role="group" aria-label="Vitesse du temps">
          <button class="sp-b ${UI.st.paused ? 'on' : ''}" data-act="pause" title="Pause (Espace)">${ico('pause')}</button>
          ${[1, 2, 4, 8].map((x) => `<button class="sp-b ${!UI.st.paused && UI.st.speed === x ? 'on' : ''}" data-act="speed" data-args="[${x}]" title="Vitesse ×${x}">×${x}</button>`).join('')}
          <button class="sp-b" data-act="nextDay" title="Jour suivant (N)">${ico('next')}</button>
        </div>
        <button class="icon-btn ${UW.Sound && UW.Sound.cfg.muted ? 'muted' : ''}" data-act="audioMute" title="${UW.Sound && UW.Sound.cfg.muted ? 'Réactiver le son' : 'Couper le son'}" aria-label="Son">${ico('music')}</button>
        <button class="icon-btn ${UI.st.notif ? 'on' : ''}" data-act="toggleNotif" title="Notifications">${ico('bell')}${unread ? `<span class="badge">${unread > 9 ? '9+' : unread}</span>` : ''}</button>
        <button class="icon-btn" data-act="go" data-args='["system"]' title="Paramètres">${ico('settings')}</button>
      </div>
      ${UI.st.notif ? UI.notifPanel(s) : ''}`;
  };
  const LOG_ICO = { good: 'check', bad: 'alert', story: 'missions', event: 'sparkle', info: 'info' };
  UI.feedItem = (l) => `<li class="lg-${l.type}">${ico(LOG_ICO[l.type] || 'info')}<div>${U.esc(stripEmoji(l.text))}<span class="t">${U.date(l.day).label}</span></div></li>`;
  UI.notifPanel = (s) => `<div class="notif-panel"><header><span class="eyebrow">Notifications</span>${UI.btn('Tout voir', 'go', ['journal'], 'xs ghost')}</header><ul class="feed">${s.log.slice(0, 14).map(UI.feedItem).join('')}</ul></div>`;

  UI.renderTicker = function () {
    const s = UW.G;
    const items = s.news.slice(0, 3).map((n) => `<span><b>J${n.day}</b>${U.esc(n.text)}</span>`).join('');
    const el = $('#ticker');
    const html = items || '<span><b>J1</b>Port-Sombre s\'éveille. Les affaires n\'attendent pas.</span>';
    if (el.dataset.h !== html) { el.innerHTML = `<div class="tk-label"><i></i>ACTUALITÉS</div><div class="tk-track"><div class="tk">${html}</div></div>`; el.dataset.h = html; el.dataset.act = 'news'; }
  };

  /* ---------- Dispatcher ---------- */
  UI.dispatch = function (el) {
    const name = el.dataset.act;
    let args = [];
    try { args = el.dataset.args ? JSON.parse(el.dataset.args) : []; } catch (e) { args = []; }
    const fn = UW.A[name];
    if (!fn) { console.warn('Action inconnue', name); return; }
    if (el.disabled) return;
    if (name !== 'toggleNotif' && UI.st.notif) { UI.st.notif = false; }
    const res = fn(...args, el);
    if (typeof res === 'string') UI.toast(res, 'bad');
    if (UW.G && UW.Goals && !(UI.st.modal && UI.st.modal.locked)) UW.Goals.daily(UW.G); // ambitions validées sans attendre la fin de journée
    if (res !== false) {
      UI.render();
      if (UI.st.modal) UI.renderModal();
    }
  };
  UI.bind = function () {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el) { if (UI.st.notif && !e.target.closest('.notif-panel')) { UI.st.notif = false; UI.renderTop(); } return; }
      if (el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
      e.preventDefault();
      UI.dispatch(el);
    });
    document.addEventListener('change', (e) => {
      const el = e.target.closest('[data-change]');
      if (!el) return;
      const fn = UW.A[el.dataset.change];
      let args = [];
      try { args = el.dataset.args ? JSON.parse(el.dataset.args) : []; } catch (x) { args = []; }
      const res = fn && fn(...args, el.type === 'checkbox' ? el.checked : el.value);
      if (typeof res === 'string') UI.toast(res, 'bad');
      el.blur();
      UI.render();
      if (UI.st.modal) UI.renderModal();
    });
    document.addEventListener('keydown', (e) => {
      if (!UW.G || UI.focusBusy()) return;
      if (UI.st.modal && UI.st.modal.locked) return; // mini-jeu ou événement en cours
      if (e.code === 'Space') { e.preventDefault(); UW.A.pause(); UI.renderTop(); }
      else if (e.key === 'n' || e.key === 'N') { UW.A.nextDay(); UI.render(); }
      else if (e.key === 'Escape') { if (UI.st.modal && !UI.st.modal.locked) UI.closeModal(); else if (UI.st.notif) { UI.st.notif = false; UI.renderTop(); } }
      else if (['1', '2', '3', '4'].includes(e.key)) { UW.A.speed([1, 2, 4, 8][+e.key - 1]); UI.renderTop(); }
    });
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => UW.G && UI.render(true), 200); });
  };
})(window.UW);
