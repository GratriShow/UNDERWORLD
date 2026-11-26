/* UNDERWORLD — actions joueur (dispatcher unique : chaque bouton appelle une fonction ici) */
(function (UW) {
  const U = UW.U, D = UW.D;
  const UI = UW.UI, V = UW.Views;
  const A = (UW.A = {});
  const S = () => UW.G;
  const ok = (msg, type = 'good') => { if (msg) UI.toast(msg, type); return null; };
  const confirm = (title, text, act, args, label = 'Confirmer', cls = 'danger') =>
    UI.modal({ title, icon: 'alert', eyebrow: 'Confirmation', body: `<p class="ev-text">${text}</p>`, actions: [{ label: 'Annuler', act: 'closeModal', cls: 'ghost' }, { label, act, args, cls }] });

  /* ---------- Navigation & temps ---------- */
  A.go = (v) => { UI.st.view = v; UI.st.notif = false; if (UI.st.modal && !UI.st.modal.locked) { UI.st.modal = null; UI.renderModal(); } document.getElementById('view').scrollTop = 0; document.body.classList.remove('nav-open'); };
  A.tab = (k, id) => { UI.st.tab[k] = id; };
  A.news = () => { UI.st.tab.log = 'news'; A.go('journal'); };
  A.pause = () => { UI.st.paused = !UI.st.paused; return false; };
  A.speed = (x) => { UI.st.speed = x; UI.st.paused = false; UW.Main.resetClock(); return false; };
  A.nextDay = () => { if (S().queue.some((q) => q.type === 'event')) return UI.processQueue(); UW.Sim.step(S()); UW.Main.resetDay(); };
  A.closeModal = () => { UI.closeModal(); };
  A.toggleNav = () => { document.body.classList.toggle('nav-open'); return false; };
  A.toggleNotif = () => { UI.st.notif = !UI.st.notif; if (UI.st.notif && S()) UI.st.seenTop = S().log[0] || null; UI.renderTop(); return false; };
  A.form = (k, v) => { UI.st.form = UI.st.form || {}; UI.st.form[k] = v; };
  A.histRange = (n) => { UI.st.histRange = n; };
  A.setting = (k, v) => { S().settings[k] = !!v; };
  A.officeHire = (t) => { const e = UW.Office.hire(S(), t); return e || ok(`${UW.Office.TIERS[t].name} en poste.`); };
  A.officeDismiss = () => { UW.Office.dismiss(S()); return ok('Secrétariat fermé.'); };
  A.officeSet = (k, v) => { UW.Office.ensure(S())[k] = !!v; };
  A.officeBudget = (v) => { UW.Office.ensure(S()).budget = +v || 0; };
  A.holdCreate = (k) => { const e = UW.Holding.create(S(), k); return e || ok(`Filiale ${UW.Holding.SUBS[k].name} créée.`); };
  A.holdEmp = (k, d) => UW.Holding.setEmp(S(), k, d);
  A.holdClose = (k) => { UW.Holding.close(S(), k); return ok('Filiale dissoute.', 'info'); };
  A.holdSet = (k, key, v) => UW.Holding.set(S(), k, key, !!v);
  A.holdSetVal = (k, key, v) => UW.Holding.set(S(), k, key, +v);
  A.heistOpen = (id) => UW.Heists.open(S(), id);
  A.heistCrew = (slot, v) => UW.Heists.setCrew(S(), slot, v);
  A.heistApproach = (a) => UW.Heists.setApproach(S(), a);
  A.heistPrep = (k, v) => UW.Heists.togglePrep(S(), k, v);
  A.heistStart = () => UW.Heists.start(S());
  A.heistChoose = (ci) => UW.Heists.choose(S(), ci);
  A.heistClose = () => UW.Heists.close();
  A.colBuy = (id) => { const e = UW.Collection.buy(S(), id); return e || ok('Nouvelle pièce dans votre collection.'); };
  A.colSell = (id) => { UW.Collection.sell(S(), id); return ok('Pièce vendue.', 'info'); };
  A.colExpo = () => { const r = UW.Collection.expo(S()); if (r && r.startsWith('Il faut')) return r; return ok(r); };
  A.eventMode = (v) => { S().settings.events = v; UI.toast(v === 'all' ? 'Tous les événements s\'ouvriront en fenêtre.' : v === 'auto' ? 'Seules les crises vous demanderont une décision.' : 'Les événements sans décision se règlent seuls.', 'info'); };

  /* ---------- Petits boulots ---------- */
  A.oppStart = (uid) => { const e = UW.Opps.start(uid); if (typeof e === 'string') return e; };
  A.lotBid = (id) => { const e = UW.Opps.bidLot(id); if (typeof e === 'string') return e; };
  A.goalReroll = (tier, id) => UW.Goals.reroll(S(), tier, id);
  A.pathChoose = (id) => { const e = UW.Goals.choosePath(S(), id); if (e) return e; UI.toast(`Nouvelle voie : ${UW.Goals.PATHS[id].name}`, 'achievement'); };
  A.scenario = (id) => { UI.st.form = UI.st.form || {}; UI.st.form.scenario = id; if (!UW.G) UW.Main.showTitle(); return false; };
  A.jobStart = (offerId) => { const e = UW.MG.play(S(), offerId); if (e) return e; return false; };
  A.hustle = (id) => {
    const r = UW.Prog.hustle(S(), id);
    if (r.err) return r.err;
    UI.toast(r.msg, r.bad ? 'bad' : 'good');
    UW.Prog.checkAchievements(S());
    UW.Missions.checkMain(S());
  };

  /* ---------- Entreprises ---------- */
  A.newBizModal = (type, district) => { V.newBizModal(S(), type, district); return false; };
  A.openBiz = () => {
    const f = UI.st.form || {};
    const name = (document.getElementById('bizName') || {}).value;
    const err = UW.Biz.open(S(), f.type, f.district, name && name.trim());
    if (err) return err;
    UI.closeModal();
    UI.st.view = 'business';
    UW.Prog.checkAchievements(S());
    UW.Missions.checkMain(S());
    return ok('Entreprise ouverte !');
  };
  const biz = (id) => S().businesses.find((b) => b.id === id);
  A.bizModal = (id) => { V.bizModal(S(), id); return false; };
  A.bizUpgrade = (id) => { const b = biz(id); if (!b) return 'Introuvable.'; const e = UW.Biz.upgrade(S(), b); if (e) return e; UW.Prog.checkAchievements(S()); return ok(`${b.name} : niveau ${b.level}`); };
  A.bizStaff = (id, d) => { const b = biz(id); return b ? UW.Biz.setStaff(S(), b, b.staff + d) : 'Introuvable.'; };
  A.bizPrice = (id, p) => { const b = biz(id); return b ? UW.Biz.setPrice(S(), b, p) : null; };
  A.bizMkt = (id, m) => { const b = biz(id); return b ? UW.Biz.setMarketing(S(), b, m) : null; };
  A.bizManager = (id, npcId) => { const b = biz(id); return b ? UW.Biz.assignManager(S(), b, npcId || null) : null; };
  A.bizHost = (id, pid) => {
    const b = biz(id);
    if (!b) return null;
    if (!pid) { const p = UW.Biz.host(S(), b); if (p) return UW.Estate.host(S(), p, null); return null; }
    return UW.Estate.host(S(), S().properties.find((p) => p.id === pid), id);
  };
  A.bizRename = (id) => { const b = biz(id); const v = (document.getElementById('renameBiz') || {}).value; return b ? UW.Biz.rename(S(), b, v) : null; };
  A.bizSell = (id) => { const b = biz(id); if (!b) return null; confirm('Vendre l\'entreprise', `Vendre <b>${U.esc(b.name)}</b> pour <b>${U.money(UW.Biz.sellPrice(S(), b))}</b> ? Cette action est définitive.`, 'bizSellConfirm', [id], 'Vendre'); return false; };
  A.bizSellConfirm = (id) => { const b = biz(id); if (b) UW.Biz.sell(S(), b); UI.closeModal(); return ok('Entreprise vendue.', 'info'); };

  /* ---------- Immobilier ---------- */
  const prop = (id) => S().properties.find((p) => p.id === id);
  A.buyListing = (lid) => { const e = UW.Estate.buy(S(), lid); if (e) return e; UW.Prog.checkAchievements(S()); UW.Missions.checkMain(S()); UI.st.tab.estate = 'mine'; return ok('Bien acheté !'); };
  A.propModal = (id) => { V.propModal(S(), id); return false; };
  A.propRent = (id, pct) => { const p = prop(id); return p ? UW.Estate.setRent(S(), p, pct) : null; };
  A.propStopRent = (id) => { const p = prop(id); return p ? UW.Estate.stopRent(S(), p) : null; };
  A.propRenovate = (id) => { const p = prop(id); return p ? UW.Estate.renovate(S(), p) || ok('Rénovation terminée.') : null; };
  A.propImprove = (id) => { const p = prop(id); return p ? UW.Estate.improve(S(), p) || ok('Amélioration réalisée.') : null; };
  A.propMoveIn = (id) => { const p = prop(id); const e = p ? UW.Estate.moveIn(S(), p) : null; if (e) return e; UW.Prog.checkAchievements(S()); return ok('Bienvenue chez vous.'); };
  A.propMoveOut = () => UW.Estate.moveOut(S());
  A.propHost = (id, bizId) => { const p = prop(id); return p ? UW.Estate.host(S(), p, bizId || null) : null; };
  A.propSell = (id) => { const p = prop(id); if (!p) return null; confirm('Vendre le bien', `Vendre <b>${D.PTYPES[p.type].name}</b> pour <b>${U.money(UW.Estate.sellPrice(S(), p))}</b> (frais 3 % inclus) ?`, 'propSellConfirm', [id], 'Vendre'); return false; };
  A.propSellConfirm = (id) => { const p = prop(id); if (p) UW.Estate.sell(S(), p); UI.closeModal(); return ok('Bien vendu.', 'info'); };

  /* ---------- Finance ---------- */
  A.loanTake = (amt, months) => { const e = UW.Eco.takeLoan(S(), amt, months); if (e) return e; UI.st.form.loanAmt = 0; UW.Prog.checkAchievements(S()); return ok(`Prêt de ${U.money(amt)} accordé.`); };
  A.loanRepay = (id, amt) => UW.Eco.repay(S(), id, amt) || ok('Remboursement effectué.', 'info');
  A.stockBuy = (id, q) => UW.Eco.buyStock(S(), id, q) || ok(`Achat de ${q} ${id}.`, 'info');
  A.stockSell = (id, q) => { const e = UW.Eco.sellStock(S(), id, q); if (e) return e; UW.Prog.checkAchievements(S()); return ok(`Vente de ${q} ${id}.`, 'info'); };

  /* ---------- Personnage ---------- */
  A.skillUp = (k) => UW.Prog.skillUp(S(), k);

  /* ---------- Réseau ---------- */
  const npc = (id) => S().npcs.find((n) => n.id === id);
  A.npcMeet = () => { const e = UW.Npc.meet(S()); if (e) return e; UI.st.tab.net = 'contacts'; return ok('Nouvelle rencontre !', 'info'); };
  A.npcTalk = (id) => UW.Npc.talk(S(), npc(id));
  A.npcGift = (id) => UW.Npc.gift(S(), npc(id)) || ok('Cadeau apprécié.', 'info');
  A.npcRecruit = (id) => { const e = UW.Npc.recruit(S(), npc(id)); if (e) return e; UW.Prog.checkAchievements(S()); UW.Missions.checkMain(S()); return ok(`${npc(id).name} rejoint le réseau !`); };
  A.npcModal = (id) => { V.npcModal(S(), id); return false; };
  A.npcSalary = (id, amt) => UW.Npc.setSalary(S(), npc(id), amt);
  A.npcAssign = (id, bizId) => {
    const n = npc(id);
    if (!bizId) { if (n.assignedTo) { const b = biz(n.assignedTo); if (b) UW.Biz.assignManager(S(), b, null); } n.assignedTo = null; return null; }
    return UW.Biz.assignManager(S(), biz(bizId), id);
  };
  A.npcFire = (id) => { const n = npc(id); confirm('Congédier', `Congédier <b>${U.esc(n.name)}</b> ? Indemnités : ${U.money(n.salary)}. Il/elle pourrait rejoindre un rival.`, 'npcFireConfirm', [id], 'Congédier'); return false; };
  A.npcFireConfirm = (id) => { UW.Npc.fire(S(), npc(id)); UI.closeModal(); };

  /* ---------- Rivaux ---------- */
  const rv = (id) => UW.Rivals.get(S(), id);
  A.rivalModal = (id) => { V.rivalModal(S(), id); return false; };
  A.rivalSpy = (id) => UW.Rivals.spy(S(), rv(id)) || ok('Dossier compilé.', 'info');
  A.rivalTruce = (id) => UW.Rivals.truce(S(), rv(id)) || ok('Trêve conclue.');
  A.rivalSabotage = (id, did) => {
    const r = UW.Rivals.sabotage(S(), rv(id), did);
    if (typeof r === 'string') return r;
    UW.Prog.checkAchievements(S());
    UI.toast(r.ok ? 'Sabotage réussi !' : 'Sabotage raté…', r.ok ? 'good' : 'bad');
  };
  A.rivalBuyout = (id, did) => { const e = UW.Rivals.buyout(S(), rv(id), did); if (e) return e; S().stats.buyouts = (S().stats.buyouts || 0) + 1; UW.Prog.checkAchievements(S()); return ok('Affaire rachetée !'); };
  A.rivalAbsorb = (id) => { const r = rv(id); confirm('Absorber', `Absorber <b>${r.name}</b> pour ${U.money(UW.Rivals.absorbCost(S(), r))} ? Vous récupérez leur trésorerie et ils disparaissent.`, 'rivalAbsorbConfirm', [id], 'Absorber', 'primary'); return false; };
  A.rivalAbsorbConfirm = (id) => { const e = UW.Rivals.absorb(S(), rv(id)); UI.closeModal(); if (e) return e; UW.Prog.checkAchievements(S()); return ok('Organisation absorbée !'); };

  /* ---------- Influence ---------- */
  A.influence = (id) => { const r = UW.Prog.influenceAction(S(), id); if (r.err) return r.err; UW.Missions.checkMain(S()); return ok(r.msg); };
  A.donate = (amt) => { const r = UW.Prog.donate(S(), amt); if (r.err) return r.err; return ok(r.msg); };

  /* ---------- Missions ---------- */
  A.missionAccept = (id) => UW.Missions.accept(S(), id) || ok('Mission acceptée.', 'info');
  A.missionAbandon = (id) => UW.Missions.abandon(S(), id) || ok('Mission abandonnée. Réputation −1.', 'bad');

  /* ---------- Améliorations & héritage ---------- */
  A.upgradeBuy = (id) => { const e = UW.Prog.buyUpgrade(S(), id); if (e) return e; UW.Prog.checkAchievements(S()); };
  A.legacyBuy = (id) => UW.Prog.buyLegacy(S(), id) || ok('Héritage renforcé.');
  A.retire = () => {
    const g = UW.State.prestigeFor(UW.Eco.netWorth(S()));
    confirm('Prendre sa retraite', `Votre empire (${U.money(UW.Eco.netWorth(S()))}) entre au Panthéon. Vous gagnez <b>${g} points de prestige</b> et recommencez à 500 € en NG+${S().ngPlus + 1}. Cette partie sera remplacée dans l'emplacement automatique.`, 'retireConfirm', [], 'Prendre ma retraite', 'primary');
    return false;
  };
  A.retireConfirm = () => {
    const { state, gained } = UW.State.retire(S());
    UW.G = state;
    UI.st.modal = null; UI.renderModal();
    UI.st.view = 'dashboard';
    UW.State.save(state, 'auto');
    UW.Prog.checkAchievements(state);
    UI.toast(`Nouvelle vie, NG+${state.ngPlus}. +${gained} prestige.`, 'achievement');
  };

  /* ---------- Événements ---------- */
  A.eventChoice = (qi, ci) => {
    const s = S();
    const q = s.queue[qi];
    const ev = q && UW.Events.get(q.id);
    UI.st.modal = null;
    const res = UW.Events.resolve(s, qi, ci);
    UW.Prog.checkAchievements(s);
    // la conséquence s'affiche en message plutôt que dans une seconde fenêtre
    UI.toast(`<b>${ev ? ev.title : 'Événement'}</b> · ${res}`, 'info');
    UI.renderModal();
    UI.processQueue();
  };

  /* ---------- Sauvegardes ---------- */
  A.save = (slot) => (UW.State.save(S(), slot) ? ok(`Partie sauvegardée (emplacement ${slot}).`) : 'Échec de la sauvegarde (stockage plein ?).');
  A.load = (slot) => {
    const s = UW.State.load(slot);
    if (!s) return 'Sauvegarde introuvable ou corrompue.';
    UW.Main.start(s);
    return ok(`Partie chargée : ${s.player.name}, jour ${s.day}.`, 'info');
  };
  A.deleteSlot = (slot) => { confirm('Supprimer', `Supprimer définitivement la sauvegarde « ${slot} » ?`, 'deleteSlotConfirm', [slot], 'Supprimer'); return false; };
  A.deleteSlotConfirm = (slot) => { UW.State.remove(slot); UI.closeModal(); if (!UW.G) UW.Main.showTitle(); };
  A.exportSave = () => { UW.State.exportFile(S()); return false; };
  A.importSave = (v) => {
    const input = document.activeElement && document.activeElement.type === 'file' ? document.activeElement : document.querySelector('input[type=file][data-change=importSave]');
    const inputs = document.querySelectorAll('input[type=file][data-change=importSave]');
    const file = [...inputs].map((i) => i.files && i.files[0]).find(Boolean) || (input && input.files && input.files[0]);
    if (!file) return null;
    const reader = new FileReader();
    reader.onload = () => {
      try { const s = UW.State.importText(reader.result); UW.Main.start(s); UI.toast('Sauvegarde importée.', 'good'); }
      catch (e) { UI.toast('Import impossible : ' + e.message, 'bad'); }
    };
    reader.readAsText(file);
    return false;
  };
  A.newGame = () => {
    const name = ((document.getElementById('newName') || {}).value || '').trim() || 'Alex';
    const st0 = UW.State.create({ name });
    const scen = (UI.st.form && UI.st.form.scenario) || 'classique';
    if (scen !== 'classique') UW.Scenarios.apply(st0, scen);
    UW.Main.start(st0);
    UW.State.save(UW.G, 'auto');
    UW.Views.resultModal('Bienvenue à Port-Sombre', `<b>${U.esc(name)}</b>, vous débarquez avec 500 € et un appartement loué dans le Quartier Nord.<br><br>
      Le <b>guide</b> en bas à droite vous accompagne pendant vos premières minutes. Suivez-le, ou fermez-le si vous connaissez déjà la ville.`, 'welcome');
    return false;
  };
  A.newGamePrompt = () => { confirm('Nouvelle partie', 'Quitter la partie en cours ? Elle sera sauvegardée dans l\'emplacement automatique.', 'toTitle', [], 'Quitter'); return false; };
  A.toTitle = () => { if (UW.G) UW.State.save(UW.G, 'auto'); UI.st.modal = null; UI.renderModal(); UW.Main.showTitle(); return false; };
  A.audioMute = () => { UW.Sound.toggleMute(); UI.renderTop(); return false; };
  A.audioVol = (k, v) => { UW.Sound.setVol(k, v / 100); UW.Sound.play(k === 'sfx' ? 'coin' : 'info'); };
  A.audioMusic = (on) => { UW.Sound.setMusicOn(on); };
  A.audioNext = () => { UW.Sound.nextTrack(); };
  A.adReward = () => UW.Ads.reward();
  A.adsConsent = () => { UW.Ads.askConsent(); return false; };
  A.tutoSkip = () => { UW.Tuto.skip(S()); UI.toast('Tutoriel masqué. Vous pouvez le relancer depuis Sauvegardes.', 'info'); };
  A.tutoRestart = () => { UW.Tuto.restart(S()); A.go('dashboard'); };
  A.districtModal = (id) => { V.districtModal(S(), id); return false; };
})(window.UW);
