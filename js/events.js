/* UNDERWORLD — événements aléatoires à conséquences */
(function (UW) {
  const U = UW.U, D = UW.D;
  const Ev = (UW.Events = {});
  const P = () => UW.Prog;
  const E = () => UW.Eco;

  const biz = (s, id) => s.businesses.find((b) => b.id === id);
  const prop = (s, id) => s.properties.find((p) => p.id === id);
  const npc = (s, id) => s.npcs.find((n) => n.id === id);
  const dname = (id) => D.DISTRICTS.find((d) => d.id === id).name;
  const dmg = (s) => 1 - UW.Mods.get(s, 'event_dmg');
  const fineMult = (s) => 1 - UW.Mods.get(s, 'fines');
  const pickBiz = (s, f) => { const l = s.businesses.filter(f || (() => true)); return l.length ? U.pick(l) : null; };
  const scale = (s) => s.eco.pi * Math.max(1, Math.sqrt(Math.max(1, UW.Eco.netWorth(s)) / 5000));
  const fine = (s, amt) => { amt *= fineMult(s); E().pay(s, amt, 'fines'); s.stats.finesPaid += amt; return amt; };
  const hasCash = (s, c) => s.player.cash >= c;

  Ev.LIST = [
    {
      id: 'hygiene', title: 'Inspection sanitaire', icon: '🧪',
      weight: (s) => (s.businesses.some((b) => D.BTYPES[b.type].cat === 'food') ? 1.2 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => D.BTYPES[b.type].cat === 'food'); return b && { b: b.id, f: Math.max(300 * s.eco.pi, (b.lastRev || 100) * 3) }; },
      text: (s, c) => `Un inspecteur débarque à ${biz(s, c.b).name}. La chambre froide n'est pas aux normes. Amende prévue : ${U.money(c.f * fineMult(s))}.`,
      choices: (s, c) => [
        { label: `Payer l'amende (${U.money(c.f * fineMult(s))})`, run: (s) => { fine(s, c.f); return 'Amende réglée. L\'affaire est close.'; } },
        { label: `Glisser une enveloppe (${U.money(c.f * 0.5)})`, hint: '70 % de réussite, chaleur +6', disabled: !hasCash(s, c.f * 0.5), run: (s) => {
          E().pay(s, c.f * 0.5, 'fines'); P().addHeat(s, 6);
          if (Math.random() < 0.7) return 'L\'inspecteur range son carnet avec un sourire.';
          const b = biz(s, c.b); fine(s, c.f * 2); P().addRep(s, -3); if (b) b.closed = 5;
          return 'Tentative de corruption signalée ! Amende doublée, fermeture 5 jours, réputation −3.'; } },
        { label: 'Contester', hint: UW.Mods.role(s, 'avocat') ? '80 % de réussite (avocat)' : '30 % de réussite', run: (s) => {
          const p = UW.Mods.role(s, 'avocat') ? 0.8 : 0.3;
          if (Math.random() < p) { P().addRep(s, 0.5); return 'Le tribunal vous donne raison.'; }
          const b = biz(s, c.b); if (b) b.closed = 5; fine(s, c.f * 1.3);
          return 'Contestation rejetée : fermeture administrative de 5 jours et amende majorée.'; } },
      ],
    },
    {
      id: 'raid', title: 'Descente de police', icon: '🚨',
      weight: (s) => (s.player.heat > 45 ? (s.player.heat - 45) / 12 : 0),
      prep: (s) => ({ f: Math.max(2000 * s.eco.pi, s.player.cash * 0.12 + s.player.heat * 150 * s.eco.pi) }),
      text: (s, c) => `La brigade financière perquisitionne vos affaires. Chaleur actuelle : ${Math.round(s.player.heat)}. Ils cherchent de quoi vous faire tomber.`,
      choices: (s, c) => [
        { label: `Coopérer (amende ${U.money(c.f * fineMult(s))})`, hint: 'Activités louches fermées 10 jours, chaleur −25', run: (s) => {
          fine(s, c.f); s.businesses.filter((b) => D.BTYPES[b.type].cat === 'shady').forEach((b) => (b.closed = Math.max(b.closed, 10)));
          P().addHeat(s, -25, true); P().addRep(s, -2); return 'Vous avez limité la casse. Les tripots et réseaux sont sous scellés 10 jours.'; } },
        { label: `Acheter le commissaire (${U.money(c.f * 0.7)})`, hint: `${Math.round(40 + s.player.inf * 0.5)} % de réussite`, disabled: !hasCash(s, c.f * 0.7), run: (s) => {
          E().pay(s, c.f * 0.7, 'fines');
          if (Math.random() < 0.4 + s.player.inf * 0.005) { P().addHeat(s, -15, true); return 'Le dossier disparaît. Chaleur −15.'; }
          fine(s, c.f * 1.5); P().addHeat(s, 10); P().addRep(s, -6);
          s.businesses.filter((b) => D.BTYPES[b.type].cat === 'shady').forEach((b) => (b.closed = Math.max(b.closed, 20)));
          return 'Le commissaire était sur écoute. Scandale : amende lourde, réputation −6, activités louches fermées 20 jours.'; } },
      ],
    },
    {
      id: 'fire', title: 'Incendie', icon: '🔥', weight: (s) => (s.businesses.length ? 0.6 : 0),
      prep: (s) => { const b = pickBiz(s); return b && { b: b.id, c: b.invested * 0.15 * dmg(s) }; },
      text: (s, c) => `Un court-circuit déclenche un incendie à ${biz(s, c.b).name}. Les dégâts sont importants.`,
      choices: (s, c) => [
        { label: `Réparer immédiatement (${U.money(c.c)})`, hint: 'Fermeture 2 jours', run: (s) => { const b = biz(s, c.b); E().pay(s, c.c, 'other'); if (b) b.closed = 2; return 'Les travaux sont lancés en urgence.'; } },
        { label: 'Réparer lentement', hint: 'Fermeture 14 jours, qualité −20', run: (s) => { const b = biz(s, c.b); if (b) { b.closed = 14; b.quality = Math.max(5, b.quality - 20); } return 'Les clients prennent d\'autres habitudes en attendant.'; } },
      ],
    },
    {
      id: 'strike', title: 'Grève du personnel', icon: '✊', weight: (s) => (s.businesses.some((b) => b.staff >= 4) ? 0.7 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => b.staff >= 4); return b && { b: b.id, c: b.staff * D.BTYPES[b.type].wage * s.eco.pi * 6 }; },
      text: (s, c) => `Les ${biz(s, c.b).staff} employés de ${biz(s, c.b).name} cessent le travail et réclament une prime.`,
      choices: (s, c) => [
        { label: `Verser une prime (${U.money(c.c)})`, run: (s) => { E().pay(s, c.c, 'staff'); P().addRep(s, 1); const b = biz(s, c.b); if (b) b.quality = Math.min(100, b.quality + 5); return 'Le personnel reprend le travail, motivé.'; } },
        { label: 'Refuser', hint: 'Fermeture 7 jours, réputation −2', run: (s) => { const b = biz(s, c.b); if (b) b.closed = 7; P().addRep(s, -2); return 'Une semaine de piquets de grève devant l\'entrée.'; } },
      ],
    },
    {
      id: 'tourism', title: 'Afflux touristique', icon: '📸', weight: () => 0.8,
      prep: (s) => ({ d: U.pick(D.DISTRICTS).id }),
      text: (s, c) => `Un guide international classe ${dname(c.d)} parmi les lieux à voir. Tourisme, restauration et vie nocturne +25 % pendant 20 jours dans le quartier.`,
      choices: (s, c) => [{ label: 'Excellent', run: (s) => { ['tourism', 'food', 'nightlife'].forEach((cat) => E().addDistrictMod(s, c.d, cat, 1.25, 20, 'Afflux touristique')); return 'Les touristes affluent.'; } }],
    },
    {
      id: 'crash', title: 'Krach boursier', icon: '📉', weight: (s) => (s.eco.mkt > 1150 ? 0.6 : 0.15),
      prep: () => ({ k: U.rfloat(0.12, 0.25) }),
      text: (s, c) => `Panique sur les marchés : l'indice de Port-Sombre perd ${U.pct(c.k, 0)} en une séance.`,
      choices: (s, c) => [{ label: 'Encaisser le choc', run: (s) => { s.eco.mkt *= 1 - c.k; s.stocks.forEach((st) => (st.price *= 1 - c.k * D.STOCKS.find((d) => d.id === st.id).beta * U.rfloat(0.7, 1.1))); s.eco.re *= 0.97; return 'Les cours s\'effondrent. Certains y verront une opportunité d\'achat.'; } }],
    },
    {
      id: 'inherit', title: 'Héritage inattendu', icon: '📜', weight: () => 0.25,
      prep: (s) => ({ a: U.rfloat(1500, 6000) * scale(s) * 0.5 }),
      text: (s, c) => `Un notaire vous apprend qu'un grand-oncle oublié vous lègue ${U.money(c.a)}.`,
      choices: (s, c) => [{ label: 'Accepter', run: (s) => { E().earn(s, c.a, 'other'); return 'Merci, tonton.'; } }],
    },
    {
      id: 'investor', title: 'Offre de rachat', icon: '🤵', weight: (s) => (s.businesses.length >= 2 ? 0.5 : 0),
      prep: (s) => { const b = pickBiz(s); return b && { b: b.id, x: U.rfloat(1.3, 1.8) }; },
      text: (s, c) => { const b = biz(s, c.b); return `Un investisseur veut racheter ${b.name} pour ${U.money(UW.Biz.value(s, b) * c.x)} (valeur estimée ${U.money(UW.Biz.value(s, b))}).`; },
      choices: (s, c) => [
        { label: 'Vendre', run: (s) => { const b = biz(s, c.b); if (!b) return 'L\'affaire n\'existe plus.'; const v = UW.Biz.value(s, b) * c.x; UW.Biz.remove(s, b); E().capitalIn(s, v); return `Vendu pour ${U.money(v)}.`; } },
        { label: 'Refuser', run: () => 'Vous gardez votre affaire.' },
      ],
    },
    {
      id: 'scandal', title: 'Scandale', icon: '🗞️', weight: (s) => (s.player.rep > 25 ? 0.5 + s.player.heat / 60 : 0),
      prep: (s) => ({ c: 3000 * s.eco.pi * (1 + s.player.rep / 20) }),
      text: (s) => 'Un tabloïd publie des photos compromettantes de vos soirées. La réputation de votre empire est en jeu.',
      choices: (s, c) => [
        { label: `Contre-attaque médiatique (${U.money(c.c)})`, disabled: !hasCash(s, c.c), run: (s) => { E().pay(s, c.c, 'influence'); P().addRep(s, -2); return 'L\'histoire s\'éteint rapidement. Réputation −2.'; } },
        { label: 'Laisser passer', run: (s) => { P().addRep(s, -7); return 'Réputation −7.'; } },
      ],
    },
    {
      id: 'loanask', title: 'Un proche dans le besoin', icon: '🙏', weight: (s) => (s.npcs.some((n) => n.met && n.relation > 15) ? 0.6 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => n.met && n.relation > 15)); return n && { n: n.id, a: Math.round(n.wanted * U.rfloat(0.8, 2)) }; },
      text: (s, c) => `${UW.Npc.display(npc(s, c.n))} vous demande de lui prêter ${U.money(c.a)} pour régler une dette urgente.`,
      choices: (s, c) => [
        { label: `Prêter ${U.money(c.a)}`, hint: 'Relation +20, remboursement probable', disabled: !hasCash(s, c.a), run: (s) => {
          const n = npc(s, c.n); E().pay(s, c.a, 'other'); n.relation = U.clamp(n.relation + 20, -100, 100); if (n.hired) n.loyalty = Math.min(100, n.loyalty + 15);
          if (Math.random() < 0.65) (s.flags.repay = s.flags.repay || []).push({ day: s.day + U.rint(14, 40), a: c.a * 1.15, n: n.id });
          return `${n.name} vous est profondément reconnaissant(e).`; } },
        { label: 'Refuser', run: (s) => { const n = npc(s, c.n); n.relation -= 10; if (n.hired) n.loyalty -= 6; return 'Il/elle s\'en souviendra.'; } },
      ],
    },
    {
      id: 'storm', title: 'Tempête', icon: '🌪️', weight: () => 0.35,
      prep: (s) => ({ d: U.pick(D.DISTRICTS).id }),
      text: (s, c) => `Une violente tempête frappe ${dname(c.d)}. Biens endommagés, commerces fermés 2 jours.`,
      choices: (s, c) => [{ label: 'Constater les dégâts', run: (s) => {
        let n = 0;
        s.properties.filter((p) => p.district === c.d).forEach((p) => { p.condition = Math.max(0, p.condition - 18 * dmg(s)); n++; });
        s.businesses.filter((b) => b.district === c.d).forEach((b) => { b.closed = Math.max(b.closed, 2); n++; });
        d0(s, c.d).prosperity -= 0.02;
        return n ? `${n} de vos actifs sont touchés.` : 'Vous n\'avez rien sur place. Ouf.'; } }],
    },
    {
      id: 'festival', title: 'Festival', icon: '🎉', weight: () => 0.7,
      prep: (s) => ({ d: U.pick(D.DISTRICTS).id }),
      text: (s, c) => `Un grand festival s'installe à ${dname(c.d)} : vie nocturne et alimentation +35 % pendant 7 jours.`,
      choices: (s, c) => [{ label: 'Profiter de la fête', run: (s) => { E().addDistrictMod(s, c.d, 'nightlife', 1.35, 7, 'Festival'); E().addDistrictMod(s, c.d, 'food', 1.35, 7, 'Festival'); return 'Musique, foule et caisses pleines.'; } }],
    },
    {
      id: 'metro', title: 'Nouvelle ligne de métro', icon: '🚇', weight: () => 0.25,
      prep: (s) => ({ d: U.pick(D.DISTRICTS).id }),
      text: (s, c) => `La mairie inaugure une ligne de métro desservant ${dname(c.d)}. Prospérité durablement en hausse.`,
      choices: (s, c) => [{ label: 'Bonne nouvelle', run: (s) => { const d = d0(s, c.d); d.prosperity = Math.min(1.6, d.prosperity + 0.12); return 'Les prix de l\'immobilier grimpent dans le quartier.'; } }],
    },
    {
      id: 'factory', title: 'Fermeture d\'usine', icon: '🏚️', weight: () => 0.3,
      prep: (s) => ({ d: U.pick(['docks', 'zi', 'nord', 'marche']) }),
      text: (s, c) => `Un employeur majeur ferme à ${dname(c.d)}. Chômage, baisse de prospérité.`,
      choices: (s, c) => [
        { label: 'Rien à faire', run: (s) => { d0(s, c.d).prosperity -= 0.1; return 'Le quartier s\'appauvrit.'; } },
        { label: `Financer une reconversion (${U.money(15000 * s.eco.pi)})`, hint: 'Réputation +4, impact limité', disabled: !hasCash(s, 15000 * s.eco.pi), run: (s) => { E().pay(s, 15000 * s.eco.pi, 'influence'); d0(s, c.d).prosperity -= 0.03; P().addRep(s, 4); return 'Les habitants saluent votre geste.'; } },
      ],
    },
    {
      id: 'rates', title: 'Choc d\'inflation', icon: '💸', weight: (s) => (s.eco.infl < 6 ? 0.3 : 0),
      prep: () => ({ k: U.rfloat(1, 2.5) }),
      text: (s, c) => `Flambée des prix de l'énergie : l'inflation bondit de ${U.num1(c.k)} point(s). Les taux suivent.`,
      choices: (s, c) => [{ label: 'Compris', run: (s) => { s.eco.infl = Math.min(9, s.eco.infl + c.k); return 'Vos coûts vont grimper plus vite que vos prix.'; } }],
    },
    {
      id: 'audit', title: 'Contrôle fiscal', icon: '🧾', weight: (s) => (s.ledger.lastMonth && UW.Eco.net(s.ledger.lastMonth) > 5000 ? 0.6 : 0),
      prep: (s) => ({ a: Math.max(1000, UW.Eco.net(s.ledger.lastMonth) * U.rfloat(0.2, 0.5)) }),
      text: (s, c) => `Le fisc épluche vos comptes et réclame un redressement de ${U.money(c.a)}.`,
      choices: (s, c) => [
        { label: 'Payer', run: (s) => { fine(s, c.a); return 'Redressement payé.'; } },
        { label: 'Négocier avec un expert-comptable', hint: UW.Mods.role(s, 'comptable') ? 'Comptable : −60 %' : 'Coût 10 % puis −30 %', run: (s) => {
          if (UW.Mods.role(s, 'comptable')) { fine(s, c.a * 0.4); return 'Votre comptable a trouvé les bons arguments.'; }
          E().pay(s, c.a * 0.1, 'other'); fine(s, c.a * 0.7); return 'Un accord est trouvé.'; } },
      ],
    },
    {
      id: 'robbery', title: 'Braquage', icon: '🔫', weight: (s) => (s.businesses.length ? 0.6 : 0),
      prep: (s) => { const b = pickBiz(s); return b && { b: b.id }; },
      text: (s, c) => `Des braqueurs vident la caisse de ${biz(s, c.b).name}.`,
      choices: (s, c) => [{ label: 'Porter plainte', run: (s) => {
        const b = biz(s, c.b); const crime = D.DISTRICTS.find((d) => d.id === (b ? b.district : 'nord')).crime;
        const loss = Math.max(100, (b ? b.lastRev : 200) * U.rfloat(1, 3) * (0.5 + crime) * dmg(s));
        E().pay(s, loss, 'other'); return `Perte : ${U.money(loss)}. Un garde du corps limiterait ce genre d'incident.`; } }],
    },
    {
      id: 'celebrity', title: 'Visite d\'une star', icon: '⭐', weight: (s) => (s.businesses.length ? 0.4 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => ['food', 'nightlife', 'tourism', 'services'].includes(D.BTYPES[b.type].cat)); return b && { b: b.id }; },
      text: (s, c) => `Une célébrité poste une photo depuis ${biz(s, c.b).name}. Les réseaux s'enflamment !`,
      choices: (s, c) => [{ label: 'Profiter du buzz', run: (s) => { const b = biz(s, c.b); if (b) { b.mods.push({ mult: 1.5, days: 7, label: 'Buzz' }); b.quality = Math.min(100, b.quality + 5); } P().addRep(s, 2); return '+50 % de revenus pendant 7 jours, réputation +2.'; } }],
    },
    {
      id: 'review', title: 'Critique gastronomique', icon: '📝', weight: (s) => (s.businesses.some((b) => ['cafe', 'restaurant'].includes(b.type)) ? 0.5 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => ['cafe', 'restaurant'].includes(b.type)); return b && { b: b.id }; },
      text: (s, c) => `Un critique réputé a dîné incognito à ${biz(s, c.b).name} (qualité ${Math.round(biz(s, c.b).quality)}).`,
      choices: (s, c) => [{ label: 'Lire la critique', run: (s) => {
        const b = biz(s, c.b); if (!b) return '…';
        if (b.quality >= 65) { b.mods.push({ mult: 1.3, days: 28, label: 'Critique élogieuse' }); P().addRep(s, 2); return 'Critique élogieuse ! +30 % pendant 4 semaines.'; }
        b.mods.push({ mult: 0.8, days: 21, label: 'Mauvaise critique' }); P().addRep(s, -1); return 'Critique assassine : −20 % pendant 3 semaines. Améliorez la qualité.'; } }],
    },
    {
      id: 'smuggle', title: 'Proposition louche', icon: '📦', weight: (s) => (s.player.level >= 3 ? 0.6 : 0),
      prep: (s) => ({ a: Math.round(U.rfloat(800, 3000) * scale(s) * 0.4 / 100) * 100 }),
      text: (s, c) => `Un contact des Docks propose d'avancer ${U.money(c.a)} pour une cargaison détaxée. Retour promis : ×2,5.`,
      choices: (s, c) => [
        { label: `Investir ${U.money(c.a)}`, hint: '60 % de réussite, chaleur +10', disabled: !hasCash(s, c.a), run: (s) => {
          E().pay(s, c.a, 'other'); P().addHeat(s, 10); P().addXP(s, 30);
          if (Math.random() < 0.6 + s.player.skills.rue * 0.02) { E().earn(s, c.a * 2.5, 'other'); return `La marchandise est passée : +${U.money(c.a * 2.5)}.`; }
          P().addHeat(s, 8); return 'La douane a saisi la cargaison. Argent perdu.'; } },
        { label: 'Décliner', run: () => 'Vous restez prudent.' },
      ],
    },
    {
      id: 'racket', title: 'Racket', icon: '🥊', weight: (s) => (s.businesses.some((b) => D.DISTRICTS.find((d) => d.id === b.district).crime > 0.5) ? 0.6 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => D.DISTRICTS.find((d) => d.id === b.district).crime > 0.5); return b && { b: b.id, a: Math.max(300 * s.eco.pi, (b.lastRev || 100) * 2) }; },
      text: (s, c) => `Des gros bras exigent ${U.money(c.a)} de « protection » pour ${biz(s, c.b).name}.`,
      choices: (s, c) => [
        { label: `Payer ${U.money(c.a)}`, run: (s) => { E().pay(s, c.a, 'other'); return 'Ils repartent satisfaits… pour l\'instant.'; } },
        { label: 'Les mettre dehors', hint: `${Math.round(Math.min(95, 35 + UW.Mods.get(s, 'defense') * 100))} % de réussite`, run: (s) => {
          if (Math.random() < 0.35 + UW.Mods.get(s, 'defense')) { P().addRep(s, 2); P().addXP(s, 40); return 'Le message est passé. Réputation +2.'; }
          const b = biz(s, c.b); if (b) { b.closed = 4; b.quality -= 10; } P().addHeat(s, 5); return 'Ils reviennent la nuit suivante et saccagent tout : fermeture 4 jours.'; } },
      ],
    },
    {
      id: 'tenant_damage', title: 'Locataire indélicat', icon: '🏚️', weight: (s) => (s.properties.some((p) => p.tenant) ? 0.6 : 0),
      prep: (s) => { const p = U.pick(s.properties.filter((p) => p.tenant)); return p && { p: p.id, c: UW.Estate.value(s, p) * 0.03 }; },
      text: (s, c) => `Votre locataire a dégradé ${UW.Estate.T(prop(s, c.p)).name} (${dname(prop(s, c.p).district)}).`,
      choices: (s, c) => [
        { label: `Réparer (${U.money(c.c)})`, run: (s) => { E().pay(s, c.c, 'upkeep'); return 'Remis en état.'; } },
        { label: 'Expulser et laisser en l\'état', hint: 'État −25, logement vacant', run: (s) => { const p = prop(s, c.p); if (p) { p.condition = Math.max(0, p.condition - 25); p.tenant = false; } return 'Le bien est vide et abîmé.'; } },
      ],
    },
    {
      id: 'unpaid', title: 'Loyers impayés', icon: '📭', weight: (s) => (s.properties.some((p) => p.tenant) ? 0.5 : 0),
      prep: (s) => { const p = U.pick(s.properties.filter((p) => p.tenant)); return p && { p: p.id }; },
      text: (s, c) => `Le locataire de ${UW.Estate.T(prop(s, c.p)).name} ne paie plus.`,
      choices: (s, c) => [
        { label: 'Procédure judiciaire', hint: 'Frais d\'avocat, locataire expulsé', run: (s) => { const p = prop(s, c.p); if (p) { E().pay(s, UW.Estate.askedRent(s, p) * 0.6 * fineMult(s), 'fines'); p.tenant = false; } return 'Expulsion prononcée.'; } },
        { label: 'Lui laisser du temps', hint: 'Perte d\'un mois de loyer', run: (s) => { const p = prop(s, c.p); if (p) E().pay(s, UW.Estate.askedRent(s, p), 'other'); P().addRep(s, 0.5); return 'Votre patience est appréciée dans le quartier.'; } },
      ],
    },
    {
      id: 'lottery', title: 'Coup de chance', icon: '🍀', weight: () => 0.3,
      prep: (s) => ({ a: U.rfloat(200, 1200) * s.eco.pi }),
      text: (s, c) => `Un ticket à gratter oublié dans votre veste : ${U.money(c.a)} !`,
      choices: (s, c) => [{ label: 'Encaisser', run: (s) => { E().earn(s, c.a, 'other'); return 'La chance sourit aux audacieux.'; } }],
    },
    {
      id: 'journalist', title: 'Journaliste d\'investigation', icon: '🎙️', weight: (s) => (s.player.heat > 30 ? 0.6 : 0),
      prep: (s) => ({ c: 5000 * s.eco.pi * (1 + s.player.heat / 40) }),
      text: (s) => 'Une journaliste prépare un dossier sur l\'origine de votre fortune.',
      choices: (s, c) => [
        { label: `Acheter son silence (${U.money(c.c)})`, disabled: !hasCash(s, c.c), run: (s) => { E().pay(s, c.c, 'fines'); P().addHeat(s, -8, true); return 'L\'article ne paraîtra pas. Chaleur −8.'; } },
        { label: 'L\'intimider', hint: 'Risqué', run: (s) => { if (Math.random() < 0.5) { P().addHeat(s, 6); return 'Elle abandonne. Chaleur +6.'; } P().addHeat(s, 18); P().addRep(s, -6); return 'L\'intimidation fait la une ! Chaleur +18, réputation −6.'; } },
        { label: 'Ignorer', run: (s) => { P().addHeat(s, 12); P().addRep(s, -4); return 'L\'article sort. Chaleur +12, réputation −4.'; } },
      ],
    },
    {
      id: 'goodpress', title: 'Portrait flatteur', icon: '🌟', weight: (s) => (s.businesses.length >= 2 ? 0.4 : 0),
      prep: () => ({}), text: () => 'Le magazine économique de la ville vous consacre un portrait élogieux.',
      choices: () => [{ label: 'Encadrer l\'article', run: (s) => { P().addRep(s, 4); return 'Réputation +4.'; } }],
    },
    {
      id: 'cyber', title: 'Cyberattaque', icon: '🦠', weight: (s) => (s.businesses.some((b) => ['tech', 'finance'].includes(D.BTYPES[b.type].cat)) ? 0.5 : 0),
      prep: (s) => { const b = pickBiz(s, (b) => ['tech', 'finance'].includes(D.BTYPES[b.type].cat)); return b && { b: b.id, c: (b.lastRev || 1000) * 4 }; },
      text: (s, c) => `Un rançongiciel paralyse ${biz(s, c.b).name}. Les pirates réclament ${U.money(c.c)}.`,
      choices: (s, c) => [
        { label: `Payer la rançon (${U.money(c.c)})`, run: (s) => { E().pay(s, c.c, 'other'); return 'Les systèmes redémarrent.'; } },
        { label: 'Restaurer les sauvegardes', hint: UW.Mods.role(s, 'hacker') ? 'Hacker : 1 jour' : 'Fermeture 6 jours', run: (s) => { const b = biz(s, c.b); if (b) b.closed = UW.Mods.role(s, 'hacker') ? 1 : 6; return 'Restauration en cours.'; } },
      ],
    },
    {
      id: 'grant', title: 'Subvention municipale', icon: '🏛️', weight: (s) => (s.player.inf > 10 && s.businesses.length ? 0.45 : 0),
      prep: (s) => ({ a: U.rfloat(2000, 8000) * s.eco.pi * (1 + s.player.inf / 20) }),
      text: (s, c) => `Grâce à vos appuis, la mairie vous accorde une subvention de ${U.money(c.a)} pour « dynamisme local ».`,
      choices: (s, c) => [{ label: 'Accepter', run: (s) => { E().earn(s, c.a, 'other'); return 'Merci, monsieur le maire.'; } }],
    },
    {
      id: 'newface', title: 'Nouvelle rencontre', icon: '👋', weight: (s) => (s.npcs.some((n) => !n.met) ? 0.6 : 0),
      prep: (s) => { const n = U.pick(s.npcs.filter((n) => !n.met)); return n && { n: n.id }; },
      text: (s, c) => { const n = npc(s, c.n); return `${UW.Npc.display(n)}, ${D.ROLES[n.role].name.toLowerCase()} (compétence ${n.skill}), cherche à vous rencontrer.`; },
      choices: (s, c) => [{ label: 'Le/la recevoir', run: (s) => { const n = npc(s, c.n); n.met = true; n.relation += 8; return 'Contact ajouté à votre réseau (onglet Réseau).'; } }],
    },
    {
      id: 'bargain', title: 'Vente aux enchères', icon: '🔨', weight: () => 0.35,
      prep: () => ({}), text: () => 'Une saisie judiciaire met en vente un bien à −30 % cette semaine.',
      choices: () => [{ label: 'Voir les annonces', run: (s) => { UW.Estate.refreshListings(s, true); return 'Une affaire est disponible dans l\'onglet Immobilier.'; } }],
    },
    {
      id: 'epidemic', title: 'Épidémie de grippe', icon: '🤒', weight: () => 0.2,
      prep: () => ({}), text: () => 'Une épidémie frappe la ville. Les sorties diminuent : alimentation et vie nocturne −20 % pendant 14 jours.',
      choices: () => [{ label: 'Prendre ses précautions', run: (s) => { E().addCityMod(s, 'food', 0.8, 14, 'Épidémie'); E().addCityMod(s, 'nightlife', 0.8, 14, 'Épidémie'); E().addCityMod(s, 'services', 1.1, 14, 'Épidémie'); return 'Les pharmacies et cliniques tournent à plein.'; } }],
    },
  ];
  const d0 = (s, id) => s.districts.find((d) => d.id === id);

  Ev.get = (id) => Ev.LIST.find((e) => e.id === id);

  Ev.MIN_DAYS = 6;          // au moins 6 jours de jeu entre deux événements
  Ev.MIN_REAL_MS = 40000;   // et au moins 40 s de temps réel
  Ev.lastReal = -Infinity;

  /** Mode de traitement : 'all' (toujours une fenêtre), 'minor' (sans décision → automatique), 'auto' (tout sauf les crises). */
  Ev.mode = (s) => (s.settings && s.settings.events) || 'minor';
  /** Renvoie l'index du choix à appliquer automatiquement, ou -1 si le joueur doit décider. */
  Ev.autoChoice = function (s, q) {
    const ev = Ev.get(q.id);
    const mode = Ev.mode(s);
    if (!ev || mode === 'all') return -1;
    let ch;
    try { ch = ev.choices(s, q.ctx); } catch (e) { return -1; }
    const ok = ch.map((c, i) => (c.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!ok.length) return -1;
    if (ch.length === 1) return ok[0];
    if (mode === 'auto' && !ev.id.startsWith('cr_')) return ok[0];
    return -1;
  };

  Ev.daily = function (s) {
    // remboursements programmés
    if (s.flags.repay && s.flags.repay.length) {
      const due = s.flags.repay.filter((r) => r.day <= s.day);
      s.flags.repay = s.flags.repay.filter((r) => r.day > s.day);
      for (const r of due) {
        const n = npc(s, r.n);
        E().earn(s, r.a, 'other');
        UW.State.log(s, `${n ? UW.Npc.display(n) : 'Un contact'} vous rembourse ${U.money(r.a)} avec intérêts.`, 'good');
      }
    }
    if (s.queue.some((q) => q.type === 'event')) return;
    if (s.day < 5) return;
    // délai minimum entre deux événements : en jours de jeu et en temps réel (sinon, en vitesse ×8, une fenêtre toutes les 3 s)
    if (s.day - (s.flags.lastEvent || 0) < Ev.MIN_DAYS) return;
    if (UW.UI && typeof performance !== 'undefined' && performance.now() - Ev.lastReal < Ev.MIN_REAL_MS) return;
    const p = 0.065 + s.player.heat / 1500;
    if (Math.random() > p) return;
    for (let i = 0; i < 5; i++) {
      const ev = U.weighted(Ev.LIST, (e) => { try { return e.weight(s); } catch (x) { return 0; } });
      if (!ev) return;
      const ctx = ev.prep(s);
      if (!ctx) continue;
      s.queue.push({ type: 'event', id: ev.id, ctx, day: s.day });
      s.flags.lastEvent = s.day;
      if (typeof performance !== 'undefined') Ev.lastReal = performance.now();
      s.stats.events++;
      return;
    }
  };

  Ev.resolve = function (s, qi, ci) {
    const q = s.queue[qi];
    if (!q) return null;
    const ev = Ev.get(q.id);
    s.queue.splice(qi, 1);
    let res = '';
    try {
      const ch = ev.choices(s, q.ctx)[ci];
      res = ch.run(s, q.ctx) || '';
      UW.State.log(s, `${ev.title} — ${ch.label} : ${res}`, 'event');
    } catch (e) {
      console.warn('Événement obsolète', e);
      res = 'La situation s\'est réglée d\'elle-même.';
    }
    return res;
  };
})(window.UW);
