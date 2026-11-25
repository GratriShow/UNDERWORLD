/* UNDERWORLD — tutoriel guidé des premières minutes (désactivable, sauvegardé dans la partie) */
(function (UW) {
  const U = UW.U, UI = UW.UI;
  const T = (UW.Tuto = {});

  const jobsDone = (s) => (s.jobs ? Object.values(s.jobs.stats).reduce((a, j) => a + j.done, 0) : 0);

  /* view : page où se trouve la cible ; sel : élément mis en évidence ; done : condition de validation */
  T.STEPS = [
    { title: 'Trouver du travail', text: 'Sans capital, on commence par les <b>petits boulots</b>. Ouvrez la page dédiée dans le menu.',
      view: 'jobs', sel: null, done: (s) => UI.st.view === 'jobs' || jobsDone(s) > 0 },
    { title: 'Première mission', text: 'Choisissez une offre et cliquez sur <b>Commencer</b>. Chaque métier est un mini-jeu : mieux vous jouez, mieux vous êtes payé.',
      view: 'jobs', sel: '[data-act="jobStart"]:not([disabled])', done: (s) => jobsDone(s) > 0 },
    { title: 'Faire tourner l\'horloge', text: 'Le temps est en pause. Lancez-le avec <b>×1</b> en haut à droite (ou la barre Espace). Votre énergie se recharge chaque nuit.',
      view: null, sel: '.speed [data-act="speed"]', done: (s) => s.day >= 2 },
    { title: 'Votre premier commerce', text: 'Un <b>stand de rue</b> coûte 800 € et rapporte chaque jour, même quand vous dormez. Il manque de l\'argent ? Enchaînez quelques missions.',
      view: 'business', sel: ['[data-act="newBizModal"][data-args=\'["stand"]\']', '[data-act="newBizModal"]'], done: (s) => s.businesses.length > 0 },
    { title: 'Se faire un réseau', text: 'Les contacts deviennent gérants, informateurs ou gardes. Allez dans <b>Réseau</b> et rencontrez quelqu\'un.',
      view: 'network', sel: '[data-act="npcMeet"]', done: (s) => s.npcs.filter((n) => n.met).length >= 4 },
    { title: 'Accepter un contrat', text: 'Les <b>missions</b> secondaires rapportent argent, XP et réputation. Acceptez-en une.',
      view: 'missions', sel: '[data-act="missionAccept"]:not([disabled])', done: (s) => s.missions.side.length > 0 || s.stats.sideDone > 0 },
    { title: 'Viser plus haut', text: 'Les <b>Ambitions</b> fixent vos objectifs à court, moyen et long terme. Au niveau 3, vous y choisirez une voie qui oriente toute la partie.',
      view: 'goals', sel: null, done: () => UI.st.view === 'goals' },
  ];
  T.REWARD = { cash: 300, xp: 200 };

  T.ensure = function (s) {
    if (!s.tuto) s.tuto = { step: 0, done: s.day > 3 || s.ngPlus > 0, off: false };
    return s.tuto;
  };
  T.active = (s) => { const t = T.ensure(s); return !t.done && !t.off; };

  /** Valide les étapes remplies (plusieurs d'un coup si le joueur a pris de l'avance). */
  T.check = function (s) {
    if (!T.active(s)) return;
    const t = s.tuto;
    let moved = false;
    while (t.step < T.STEPS.length && T.STEPS[t.step].done(s)) { t.step++; moved = true; }
    if (t.step >= T.STEPS.length) {
      t.done = true;
      UW.Prog.grant(s, T.REWARD, 'other');
      UI.toast(`Tutoriel terminé. Prime de départ : ${UW.Prog.rewardText(T.REWARD)}.`, 'good');
      UW.Sound && UW.Sound.play('achievement');
    } else if (moved) {
      UW.Sound && UW.Sound.play('step');
    }
  };

  T.skip = function (s) { T.ensure(s).off = true; };
  T.restart = function (s) { s.tuto = { step: 0, done: false, off: false }; };

  /* ---------- Affichage ---------- */
  let box;
  T.render = function () {
    const s = UW.G;
    if (!box) { box = document.createElement('aside'); box.id = 'tuto'; document.body.appendChild(box); }
    document.querySelectorAll('.tuto-hl').forEach((e) => e.classList.remove('tuto-hl'));
    if (!s || !T.active(s) || (UI.st.modal && UI.st.modal.locked)) { box.className = ''; box.innerHTML = ''; return; }
    T.check(s);
    if (!T.active(s)) { box.className = ''; box.innerHTML = ''; return; }
    const st = T.STEPS[s.tuto.step];
    const n = T.STEPS.length;
    const onView = !st.view || UI.st.view === st.view;
    const html = `<div class="tuto-h"><span class="eyebrow">Guide · étape ${s.tuto.step + 1}/${n}</span><button class="x" data-act="tutoSkip" title="Passer le tutoriel" aria-label="Passer le tutoriel">${UI.ico('x')}</button></div>
      <h4>${st.title}</h4><p>${st.text}</p>
      <div class="tuto-prog">${T.STEPS.map((_, i) => `<i class="${i < s.tuto.step ? 'on' : i === s.tuto.step ? 'cur' : ''}"></i>`).join('')}</div>
      ${onView ? '' : `<button class="btn sm primary" data-act="go" data-args='["${st.view}"]'>${UI.ico('arrow')}Y aller</button>`}`;
    if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
    box.className = 'open';
    // mise en évidence : l'entrée du menu si on n'est pas sur la bonne page, sinon la cible
    const target = !onView ? document.querySelector(`.nav-i[data-args='["${st.view}"]']`) : st.sel ? [].concat(st.sel).map((q) => document.querySelector(q)).find(Boolean) : null;
    if (target && !(UI.st.modal && target.closest('#view'))) target.classList.add('tuto-hl');
  };

  // le guide suit chaque rendu de l'interface
  const baseRender = UI.render;
  UI.render = function (fromTick) { baseRender(fromTick); T.render(); };
  // masqué pendant les mini-jeux : il suit aussi chaque ouverture ou fermeture de fenêtre
  const baseModal = UI.renderModal;
  UI.renderModal = function () { baseModal(); T.render(); };
})(window.UW);
