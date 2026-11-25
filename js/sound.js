/* UNDERWORLD — son : effets et musique d'ambiance entièrement synthétisés (Web Audio, aucun fichier).
   Réglages globaux (hors sauvegarde) dans localStorage « uw_audio ». */
(function (UW) {
  const S = (UW.Sound = {});
  const KEY = 'uw_audio';
  S.cfg = Object.assign({ sfx: 0.6, music: 0.35, muted: false, musicOn: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
  S.saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(S.cfg)); } catch (e) { /* stockage plein */ } };

  let ac = null, master, sfxBus, musicBus, verbS, verbM;
  const AC = window.AudioContext || window.webkitAudioContext;

  function impulse(sec) {
    const len = ac.sampleRate * sec, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    return buf;
  }
  function init() {
    if (ac || !AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.connect(master);
    // une réverbération par bus pour que le volume de chacun s'applique aussi à son écho
    const ir = impulse(2.8);
    const mkVerb = (bus) => { const c = ac.createConvolver(); c.buffer = ir; const w = ac.createGain(); w.gain.value = 0.32; c.connect(w); w.connect(bus); return c; };
    verbS = mkVerb(sfxBus); verbM = mkVerb(musicBus);
    S.apply();
  }
  S.apply = function () {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(S.cfg.muted ? 0 : 1, t, 0.05);
    sfxBus.gain.setTargetAtTime(S.cfg.sfx, t, 0.05);
    musicBus.gain.setTargetAtTime(S.cfg.musicOn ? S.cfg.music * (duck ? 0.45 : 1) : 0, t, 0.3);
  };
  S.unlock = function () {
    init();
    if (ac && ac.state === 'suspended') ac.resume();
    if (ac && S.cfg.musicOn && !music.on) music.start();
  };

  /* ---------- Briques de synthèse ---------- */
  function tone(freq, { t = 0, dur = 0.15, type = 'sine', vol = 0.3, slide = 0, attack = 0.005, bus = sfxBus, wet = 0, cutoff = 0 } = {}) {
    const at = ac.currentTime + t;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let out = g;
    if (cutoff) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; g.connect(f); out = f; }
    o.connect(g); out.connect(bus);
    if (wet) { const w = ac.createGain(); w.gain.value = wet; out.connect(w); w.connect(bus === musicBus ? verbM : verbS); }
    o.start(at); o.stop(at + dur + 0.05);
  }
  function noise({ t = 0, dur = 0.08, vol = 0.2, hp = 3000, bus = sfxBus } = {}) {
    const at = ac.currentTime + t;
    const len = Math.ceil(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f); f.connect(g); g.connect(bus); src.start(at);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // note MIDI → Hz

  /* ---------- Effets ---------- */
  const FX = {
    click: () => { tone(1800, { dur: 0.035, type: 'triangle', vol: 0.08 }); },
    tap: () => { tone(900, { dur: 0.05, type: 'triangle', vol: 0.1, slide: 0.7 }); },
    hit: () => { tone(N(79), { dur: 0.12, type: 'triangle', vol: 0.18 }); tone(N(84), { t: 0.06, dur: 0.18, type: 'triangle', vol: 0.16, wet: 0.3 }); },
    miss: () => { tone(220, { dur: 0.22, type: 'sawtooth', vol: 0.1, slide: 0.6, cutoff: 900 }); },
    coin: () => { tone(N(88), { dur: 0.08, type: 'square', vol: 0.07, cutoff: 4000 }); tone(N(93), { t: 0.07, dur: 0.22, type: 'square', vol: 0.07, cutoff: 4000, wet: 0.2 }); },
    good: () => { [72, 76, 79].forEach((m, i) => tone(N(m), { t: i * 0.07, dur: 0.3, type: 'triangle', vol: 0.14, wet: 0.35 })); },
    bad: () => { tone(N(45), { dur: 0.45, type: 'sawtooth', vol: 0.14, cutoff: 700 }); tone(N(46), { dur: 0.45, type: 'sawtooth', vol: 0.1, cutoff: 700 }); },
    info: () => { tone(N(81), { dur: 0.14, type: 'sine', vol: 0.1, wet: 0.3 }); },
    step: () => { tone(N(76), { dur: 0.12, type: 'triangle', vol: 0.13 }); tone(N(83), { t: 0.09, dur: 0.3, type: 'triangle', vol: 0.13, wet: 0.4 }); },
    level: () => { [69, 73, 76, 81, 85].forEach((m, i) => tone(N(m), { t: i * 0.08, dur: 0.5, type: 'triangle', vol: 0.13, wet: 0.45 })); },
    achievement: () => { [76, 79, 83, 88].forEach((m, i) => tone(N(m), { t: i * 0.1, dur: 0.7, type: 'sine', vol: 0.16, wet: 0.5 })); noise({ t: 0.3, dur: 0.5, vol: 0.04, hp: 8000 }); },
    event: () => { tone(N(57), { dur: 0.9, type: 'sawtooth', vol: 0.1, cutoff: 1100, wet: 0.5 }); tone(N(60), { t: 0.12, dur: 0.9, type: 'sawtooth', vol: 0.08, cutoff: 1100, wet: 0.5 }); tone(N(64), { t: 0.24, dur: 1, type: 'sawtooth', vol: 0.07, cutoff: 1300, wet: 0.5 }); },
    success: () => { [69, 72, 76, 81].forEach((m, i) => tone(N(m), { t: i * 0.09, dur: 0.6, type: 'triangle', vol: 0.15, wet: 0.45 })); tone(N(45), { dur: 0.8, type: 'sine', vol: 0.18 }); },
    fail: () => { [64, 60, 57].forEach((m, i) => tone(N(m), { t: i * 0.14, dur: 0.4, type: 'triangle', vol: 0.12, cutoff: 1800 })); },
  };
  S.play = function (name) {
    if (!ac || S.cfg.muted || !S.cfg.sfx || !FX[name]) return;
    try { FX[name](); } catch (e) { /* contexte audio indisponible */ }
  };

  /* ---------- Musique générative : nappe noire en la mineur, basse, charleston, arpèges ---------- */
  let duck = false;
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [52, 56, 59]]; // Am · F · C · E
  const SCALE = [69, 71, 72, 74, 76, 79, 81, 84];
  const music = { on: false, timer: null, next: 0, step: 0 };
  const BPM = 82, STEP = 60 / BPM / 2; // croches
  function schedule(step, at) {
    const bar = Math.floor(step / 8) % PROG.length, pos = step % 8, chord = PROG[bar];
    const rel = (x) => at - ac.currentTime + x;
    if (pos === 0) chord.forEach((m) => { tone(N(m), { t: rel(0), dur: STEP * 8.4, type: 'sawtooth', vol: 0.035, attack: 0.9, cutoff: 760, bus: musicBus, wet: 0.5 }); tone(N(m) * 1.004, { t: rel(0), dur: STEP * 8.4, type: 'sawtooth', vol: 0.03, attack: 1, cutoff: 700, bus: musicBus }); });
    if (pos === 0 || pos === 3 || pos === 6) tone(N(chord[0] - 12), { t: rel(0), dur: STEP * 1.6, type: 'triangle', vol: pos === 0 ? 0.2 : 0.13, bus: musicBus, cutoff: 500 });
    if (pos % 2 === 1) noise({ t: rel(0), dur: 0.04, vol: 0.022, hp: 7500, bus: musicBus });
    if (pos === 4) noise({ t: rel(0), dur: 0.16, vol: 0.03, hp: 1800, bus: musicBus });
    if (Math.random() < 0.22) tone(N(SCALE[Math.floor(Math.random() * SCALE.length)]), { t: rel(0), dur: 0.5, type: 'triangle', vol: 0.045, bus: musicBus, wet: 0.6, cutoff: 2600 });
  }
  music.start = function () {
    if (music.on || !ac) return;
    music.on = true;
    music.next = ac.currentTime + 0.1;
    music.timer = setInterval(() => {
      while (music.next < ac.currentTime + 0.25) { schedule(music.step++, music.next); music.next += STEP; }
    }, 90);
  };
  music.stop = function () { music.on = false; clearInterval(music.timer); };
  S.music = music;

  /* ---------- Réglages (appelés par les actions) ---------- */
  S.toggleMute = () => { S.cfg.muted = !S.cfg.muted; S.saveCfg(); S.unlock(); S.apply(); };
  S.setVol = (k, v) => { S.cfg[k] = Math.max(0, Math.min(1, +v)); S.saveCfg(); S.apply(); };
  S.setMusicOn = (on) => { S.cfg.musicOn = !!on; S.saveCfg(); S.unlock(); if (on && !music.on) music.start(); S.apply(); };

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
