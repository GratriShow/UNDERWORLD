/* UNDERWORLD — démarrage et boucle de temps */
(function (UW) {
  const UI = UW.UI;
  const M = (UW.Main = {});
  const DAY_MS = 2400;
  let last = 0, acc = 0, timer = null;

  M.resetClock = () => { last = performance.now(); };
  M.resetDay = () => { acc = 0; UI.st.dayFrac = 0; };

  M.loop = function () {
    const now = performance.now();
    const dt = Math.min(1000, now - last);
    last = now;
    const s = UW.G;
    // en pause ou pendant un mini-jeu/événement, l'heure de la journée est conservée
    if (!s || UI.st.paused) return;
    if (UI.st.modal && UI.st.modal.locked) return;
    acc += dt * UI.st.speed;
    let steps = 0;
    while (acc >= DAY_MS && steps < 4) {
      acc -= DAY_MS;
      UW.Sim.step(s);
      steps++;
      if (s.queue.length && s.settings.pauseOnEvent) { acc = 0; break; }
    }
    if (steps) UI.render(true);
    // barre de progression de la journée
    const bar = document.getElementById('dayprog');
    if (bar) bar.style.width = (acc / DAY_MS) * 100 + '%';
    UI.st.dayFrac = acc / DAY_MS;
    UI.updateClock && UI.updateClock();
  };

  /** Fait avancer l'horloge du jeu (missions, actions longues). Renvoie le nombre de jours écoulés. */
  M.advanceMinutes = function (min) {
    const s = UW.G;
    if (!s || !(min > 0)) return 0;
    acc += (min / 1440) * DAY_MS;
    let days = 0;
    while (acc >= DAY_MS && days < 5) { acc -= DAY_MS; UW.Sim.step(s); days++; }
    UI.st.dayFrac = acc / DAY_MS;
    const bar = document.getElementById('dayprog');
    if (bar) bar.style.width = UI.st.dayFrac * 100 + '%';
    return days;
  };

  M.start = function (state) {
    UW.G = state;
    UW.Jobs.recover(state);
    UI.st.paused = true;
    UI.st.view = 'dashboard';
    UI.st.modal = null;
    UI.st.form = {};
    UI.st.seenTop = state.log[0] || null;
    M.resetDay();
    document.getElementById('title').classList.remove('open');
    document.getElementById('app').classList.add('ready');
    UI.renderModal();
    UI.render();
    M.resetClock();
    if (!timer) timer = setInterval(M.loop, 50);
  };

  M.showTitle = function () {
    UW.G = null;
    UI.st.paused = true;
    document.getElementById('app').classList.remove('ready');
    const t = document.getElementById('title');
    t.innerHTML = UW.Views.title();
    t.classList.add('open');
  };

  window.addEventListener('beforeunload', () => { if (UW.G && UW.G.settings.autosave) UW.State.save(UW.G, 'auto'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && UW.G && UW.G.settings.autosave) UW.State.save(UW.G, 'auto'); });

  document.addEventListener('DOMContentLoaded', () => {
    UI.bind();
    M.showTitle();
  });
})(window.UW);
