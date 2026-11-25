/* UNDERWORLD — son : effets et musiques libres de droits (CC0), voir assets/audio/CREDITS.md.
   Lecture par éléments <audio> : fonctionne aussi en ouvrant index.html directement (file://).
   Réglages globaux (hors sauvegarde) dans localStorage « uw_audio ». */
(function (UW) {
  const S = (UW.Sound = {});
  const KEY = 'uw_audio';
  S.cfg = Object.assign({ sfx: 0.6, music: 0.35, muted: false, musicOn: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
  S.saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(S.cfg)); } catch (e) { /* stockage plein */ } };

  /* ---------- Effets : chaque son a un petit pool d'éléments pour pouvoir se chevaucher ---------- */
  // volume relatif propre à chaque fichier (les jingles sont plus forts que les clics)
  S.FX = { click: 0.35, tap: 0.45, hit: 0.6, miss: 0.6, coin: 0.7, good: 0.6, bad: 0.6, info: 0.45, step: 0.55, level: 0.7, achievement: 0.7, event: 0.65, success: 0.7, fail: 0.65 };
  const pools = {};
  const pool = (name) => pools[name] || (pools[name] = { i: 0, els: [0, 1, 2].map(() => { const a = new Audio(`assets/audio/sfx/${name}.mp3`); a.preload = 'auto'; return a; }) });
  let unlocked = false;
  S.play = function (name) {
    if (!unlocked || S.cfg.muted || !S.cfg.sfx || !(name in S.FX)) return;
    const p = pool(name);
    const a = p.els[p.i++ % p.els.length];
    try { a.currentTime = 0; a.volume = Math.min(1, S.cfg.sfx * S.FX[name]); const pr = a.play(); if (pr) pr.catch(() => {}); } catch (e) { /* lecture refusée */ }
  };

  /* ---------- Musique : playlist en boucle ---------- */
  S.PLAYLIST = ['lights-at-night', 'midnight-drive', 'electric-city'];
  let duck = false;
  const music = { on: false, el: null, idx: Math.floor(Math.random() * 3) };
  const musicVol = () => (S.cfg.muted || !S.cfg.musicOn ? 0 : S.cfg.music * (duck ? 0.4 : 1));
  music.start = function () {
    if (music.on) return;
    music.on = true;
    if (!music.el) {
      music.el = new Audio();
      music.el.preload = 'auto';
      music.el.addEventListener('ended', () => { music.idx = (music.idx + 1) % S.PLAYLIST.length; music.load(); });
      music.load();
    }
    music.el.volume = musicVol();
    const pr = music.el.play(); if (pr) pr.catch(() => { music.on = false; });
  };
  music.load = function () { music.el.src = `assets/audio/music/${S.PLAYLIST[music.idx]}.mp3`; if (music.on) { const pr = music.el.play(); if (pr) pr.catch(() => {}); } };
  music.stop = function () { music.on = false; if (music.el) music.el.pause(); };
  S.music = music;

  // fondu doux du volume de la musique
  let fade = null;
  S.apply = function () {
    if (!music.el) return;
    const target = musicVol();
    clearInterval(fade);
    fade = setInterval(() => {
      const v = music.el.volume, d = target - v;
      if (Math.abs(d) < 0.02) { music.el.volume = target; clearInterval(fade); if (!target && !S.cfg.musicOn) music.stop(); return; }
      music.el.volume = Math.max(0, Math.min(1, v + Math.sign(d) * 0.02));
    }, 30);
  };
  S.unlock = function () {
    unlocked = true;
    if (S.cfg.musicOn && !S.cfg.muted && !music.on) music.start();
  };

  /* ---------- Réglages (appelés par les actions) ---------- */
  S.toggleMute = () => { S.cfg.muted = !S.cfg.muted; S.saveCfg(); S.unlock(); S.apply(); };
  S.setVol = (k, v) => { S.cfg[k] = Math.max(0, Math.min(1, +v)); S.saveCfg(); S.apply(); };
  S.setMusicOn = (on) => { S.cfg.musicOn = !!on; S.saveCfg(); if (on) { S.unlock(); music.start(); } S.apply(); };
  S.nowPlaying = () => S.PLAYLIST[music.idx];
  S.nextTrack = () => { music.idx = (music.idx + 1) % S.PLAYLIST.length; if (music.el) music.load(); else S.unlock(); };

  /* ---------- Branchements sur l'interface ---------- */
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => S.unlock(), { capture: true }));
  const UI = UW.UI, V = UW.Views;
  const lockedOpen = () => UI.st.modal && UI.st.modal.locked;

  const baseDispatch = UI.dispatch;
  UI.dispatch = function (el) { if (!el.disabled) S.play('click'); return baseDispatch(el); };

  const TOAST = { good: 'good', bad: 'bad', level: 'level', achievement: 'achievement', info: 'info' };
  const baseToast = UI.toast;
  UI.toast = function (msg, type = 'info') { S.play(TOAST[type] || 'info'); return baseToast(msg, type); };

  // la musique se fait discrète pendant les mini-jeux et activités
  const baseRM = UI.renderModal;
  UI.renderModal = function () { baseRM(); const d = !!lockedOpen(); if (d !== duck) { duck = d; S.apply(); } };

  if (V.eventModal) { const b = V.eventModal; V.eventModal = function (...a) { S.play('event'); return b.apply(this, a); }; }
  if (V.chapterModal) { const b = V.chapterModal; V.chapterModal = function (...a) { S.play('achievement'); return b.apply(this, a); }; }
  if (UW.MG && UW.MG.results) {
    const b = UW.MG.results;
    UW.MG.results = function (s, r) { S.play(r.fail || r.abandon ? 'fail' : ['S', 'A'].includes(r.grade) ? 'success' : ['D', 'E'].includes(r.grade) ? 'fail' : 'good'); return b.apply(this, arguments); };
  }

  // mini-jeux : clic sur un élément jouable, et réussite / échec signalés par les classes d'état
  document.addEventListener('pointerdown', (e) => {
    if (!lockedOpen() || !e.target.closest('#modal-root')) return;
    if (e.target.closest('button, [role=button], .cell, .node, .tile, .card, .item, .chip, svg *')) S.play('tap');
  }, true);
  const OK = ['ok', 'perfect', 'done', 'win'], KO = ['ko', 'stuck', 'fall', 'danger', 'fail'];
  const obs = new MutationObserver((list) => {
    if (!lockedOpen()) return;
    for (const m of list) {
      if (m.type !== 'attributes' || m.attributeName !== 'class') continue;
      const before = new Set((m.oldValue || '').split(/\s+/));
      const now = m.target.classList;
      if (OK.some((c) => now.contains(c) && !before.has(c))) return S.play('hit');
      if (KO.some((c) => now.contains(c) && !before.has(c))) return S.play('miss');
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('modal-root');
    if (root) obs.observe(root, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
})(window.UW);
