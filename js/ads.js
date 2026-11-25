/* UNDERWORLD — publicité : emplacements, pauses, récompenses et consentement.
   Les emplacements sont placés hors des zones redessinées à chaque tick (écran titre, barre latérale,
   fenêtre de résultats) pour ne pas recharger les annonces. Tout est inactif si provider = 'none'. */
(function (UW) {
  const U = UW.U, UI = UW.UI;
  const C = window.UW_ADS || { provider: 'none' };
  const A = (UW.Ads = {});
  const CONSENT_KEY = 'uw_consent';
  const CONSENT_DAYS = 395; // 13 mois (recommandation CNIL)

  A.enabled = () => C.provider === 'adsense' && /^ca-pub-\d{10,}$/.test(C.client || '');
  A.cfg = C;

  /* ---------- Consentement ---------- */
  A.consent = function () {
    try {
      const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      if (c && Date.now() - c.date < CONSENT_DAYS * 864e5) return c;
    } catch (e) { /* illisible */ }
    return null;
  };
  A.setConsent = function (ads) {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ ads: !!ads, date: Date.now() })); } catch (e) { /* plein */ }
    document.getElementById('consent') && document.getElementById('consent').remove();
    A.load();
  };
  A.askConsent = function () {
    if (document.getElementById('consent')) return;
    const el = document.createElement('div');
    el.id = 'consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Consentement aux cookies');
    el.innerHTML = `<p><b>Publicité et cookies.</b> UNDERWORLD est gratuit et financé par la publicité. Acceptez-vous des annonces personnalisées, qui utilisent des cookies ? Si vous refusez, des annonces non personnalisées sont affichées. <a href="confidentialite.html">En savoir plus</a></p>
      <div class="consent-b"><button type="button" class="btn sm" data-consent="0">Refuser</button><button type="button" class="btn sm" data-consent="1">Accepter</button></div>`;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-consent]'); if (b) A.setConsent(b.dataset.consent === '1'); });
    document.body.appendChild(el);
  };

  /* ---------- Chargement du script de la régie ---------- */
  let loaded = false;
  A.load = function () {
    if (!A.enabled() || loaded) return;
    const c = A.consent();
    if (C.cmp === 'own' && !c) return A.askConsent();
    loaded = true;
    window.adsbygoogle = window.adsbygoogle || [];
    if (C.cmp === 'own' && !c.ads) window.adsbygoogle.requestNonPersonalizedAds = 1;
    // API « Ad Placement » (jeux H5) : pauses et récompenses
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${C.client}`;
    if (C.test) s.dataset.adbreakTest = 'on';
    if (C.interstitial || C.rewarded) s.dataset.adFrequencyHint = `${Math.max(1, C.interstitialMinutes | 0)}m`;
    document.head.appendChild(s);
    window.adConfig({ preloadAdBreaks: 'on', sound: UW.Sound && UW.Sound.cfg.muted ? 'off' : 'on' });
    A.fill();
  };

  /* ---------- Emplacements ---------- */
  A.slot = function (name, cls = '') {
    if (!A.enabled() || !C.slots || !C.slots[name]) return '';
    return `<div class="ad-slot ${cls}" data-ad="${name}"><span class="ad-label">Publicité</span>
      <ins class="adsbygoogle" style="display:block" data-ad-client="${C.client}" data-ad-slot="${C.slots[name]}" data-ad-format="auto" data-full-width-responsive="true"${C.test ? ' data-adtest="on"' : ''}></ins></div>`;
  };
  /** Demande une annonce pour chaque emplacement pas encore rempli. */
  A.fill = function () {
    if (!loaded) return;
    document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status]):not([data-uw-pushed])').forEach((ins) => {
      ins.dataset.uwPushed = 1;
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* bloqueur */ }
    });
  };
  // barre latérale : élément fixe, jamais redessiné
  A.mountSidebar = function () {
    const host = document.getElementById('ad-side');
    const html = A.slot('sidebar', 'side');
    if (host && html && !host.dataset.done) { host.innerHTML = html; host.dataset.done = 1; A.fill(); }
  };

  /* ---------- Pauses publicitaires (après un petit boulot) ---------- */
  let lastBreak = Date.now();
  A.maybeBreak = function () {
    if (!loaded || !C.interstitial) return;
    if (Date.now() - lastBreak < C.interstitialMinutes * 60000) return;
    lastBreak = Date.now();
    const wasPaused = UI.st.paused;
    window.adBreak({
      type: 'next', name: 'apres-mission',
      beforeAd: () => { UI.setPaused(true); UW.Sound && UW.Sound.music.stop(); },
      afterAd: () => { if (!wasPaused) UI.setPaused(false); UW.Sound && UW.Sound.unlock(); },
    });
  };

  /* ---------- Récompenses : énergie contre une annonce ---------- */
  A.rewardLeft = function (s) {
    const r = (s.ads = s.ads || { day: 0, used: 0 });
    if (r.day !== s.day) { r.day = s.day; r.used = 0; }
    return Math.max(0, (C.rewardPerDay || 0) - r.used);
  };
  A.canReward = (s) => loaded && C.rewarded && A.rewardLeft(s) > 0;
  A.reward = function () {
    const s = UW.G;
    if (!s || !A.canReward(s)) return 'Aucune publicité disponible pour le moment.';
    let shown = false;
    window.adBreak({
      type: 'reward', name: 'energie',
      beforeReward: (showAdFn) => { shown = true; showAdFn(); },
      beforeAd: () => { UI.setPaused(true); UW.Sound && UW.Sound.music.stop(); },
      afterAd: () => { UW.Sound && UW.Sound.unlock(); },
      adViewed: () => {
        const max = UW.Mods.maxEnergy(s);
        s.player.energy = Math.min(max, s.player.energy + C.rewardEnergy);
        s.ads.used++;
        UI.toast(`Merci ! +${C.rewardEnergy} énergie.`, 'good');
        UI.render();
      },
      adDismissed: () => UI.toast('Publicité interrompue : pas de récompense.', 'info'),
      adBreakDone: (p) => { if (!shown || (p && p.breakStatus && !['viewed', 'dismissed'].includes(p.breakStatus))) UI.toast('Aucune publicité disponible pour le moment.', 'info'); },
    });
    return false;
  };

  /* ---------- Branchements ---------- */
  const V = UW.Views;
  if (V.title) {
    const b = V.title;
    V.title = function () { return b.apply(this, arguments).replace('<p class="title-foot">', A.slot('title', 'title') + '<p class="title-foot">'); };
  }
  if (V.jobs) {
    const b = V.jobs;
    V.jobs = function (s) {
      const html = b.apply(this, arguments);
      if (!A.canReward(s)) return html;
      const bar = `<div class="reward-bar"><span>${UI.ico('bolt')}Besoin d'énergie ? Regardez une courte publicité pour <b>+${C.rewardEnergy} énergie</b> <small class="muted">(${A.rewardLeft(s)} restante${A.rewardLeft(s) > 1 ? 's' : ''} aujourd'hui)</small></span>${UI.btn(`${UI.ico('play')}Regarder`, 'adReward', [], 'sm')}</div>`;
      return html.replace('<div class="tabs">', bar + '<div class="tabs">');
    };
  }
  if (UW.MG && UW.MG.results) {
    const b = UW.MG.results;
    UW.MG.results = function (s, r) {
      const out = b.apply(this, arguments);
      const m = UI.st.modal;
      // annonce intégrée à la fenêtre de résultats (fenêtre « keep » : elle n'est pas redessinée)
      const slot = A.slot('results', 'inline');
      if (m && slot) { const body = document.querySelector('#modal-root .modal-b'); if (body) { body.insertAdjacentHTML('beforeend', slot); A.fill(); } }
      if (m) { const prev = m.onClose; m.onClose = function () { if (prev) prev(); A.maybeBreak(); }; }
      return out;
    };
  }
  document.addEventListener('DOMContentLoaded', () => {
    A.load();
    A.mountSidebar();
    // écran titre : remplir l'emplacement après son affichage
    const t = document.getElementById('title');
    if (t) new MutationObserver(() => A.fill()).observe(t, { childList: true });
  });
})(window.UW);
