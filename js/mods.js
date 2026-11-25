/* UNDERWORLD — calcul centralisé des bonus */
(function (UW) {
  const D = UW.D;
  const M = (UW.Mods = {});

  const TRAIT_MULT = (n) => (n.traits.includes('genie') ? 1.35 : 1) * (n.traits.includes('paresseux') ? 0.7 : 1);

  /** Puissance cumulée d'un rôle dans le réseau (compétence × traits × loyauté). */
  M.role = function (s, role) {
    let v = 0;
    for (const n of s.npcs) {
      if (!n.hired || n.role !== role || n.assignedTo || n.awayUntil) continue;
      v += n.skill * TRAIT_MULT(n) * (n.loyalty >= 25 ? 1 : 0.5);
    }
    return v;
  };
  M.npcPower = (n) => n.skill * TRAIT_MULT(n) * (n.loyalty >= 25 ? 1 : 0.5);

  M.upgrade = function (s, key) {
    let v = 0;
    for (const line of D.UPGRADE_LINES) {
      const t = s.upgrades[line.id] || 0;
      if (!t) continue;
      for (const [k, per] of line.effects) if (k === key) v += per * t;
    }
    return v;
  };

  /** Bonus total pour une clé (fractions : 0,1 = +10 %). */
  M.get = function (s, key) {
    const sk = s.player.skills;
    const lg = s.legacy || {};
    let v = M.upgrade(s, key) + (UW.Goals ? UW.Goals.pathBonus(s, key) : 0);
    switch (key) {
      case 'rev_all': v += sk.gestion * 0.01 + (lg.l_rev || 0) * 0.03; break;
      case 'rev_food': v += M.role(s, 'chef') * 0.02; break;
      case 'rev_tech': v += M.role(s, 'hacker') * 0.02; break;
      case 'cost_fixed': v += sk.gestion * 0.015 + M.role(s, 'comptable') * 0.015; break;
      case 'wage': v += sk.leadership * 0.015 + M.role(s, 'recruteur') * 0.01; break;
      case 'rent': v += sk.immobilier * 0.03; break;
      case 'value': v += sk.immobilier * 0.015; break;
      case 'hustle': v += sk.rue * 0.08; break;
      case 'xp': v += (lg.l_xp || 0) * 0.06; break;
      case 'energy': v += (lg.l_energy || 0) * 10; break;
      case 'interest': v += sk.finance * 0.04 + (lg.l_interest || 0) * 0.05; break;
      case 'credit': v += sk.finance * 0.04 + M.role(s, 'banquier') * 0.05; break;
      case 'heat_gain': v += sk.rue * 0.03 + (lg.l_heat || 0) * 0.06; break;
      case 'heat_decay': v += M.role(s, 'avocat') * 0.03 + M.role(s, 'informateur') * 0.03; break;
      case 'rep_gain': v += sk.charisme * 0.06; break;
      case 'influence_gain': v += sk.influence * 0.07; break;
      case 'event_dmg': v += M.role(s, 'garde') * 0.03; break;
      case 'fines': v += M.role(s, 'avocat') * 0.06; break;
      case 'tax': v += sk.influence * 0.01 + M.role(s, 'comptable') * 0.01 + s.player.inf * 0.001; break;
      case 'stock_div': v += sk.finance * 0.05; break;
      case 'loyalty': v += sk.charisme * 3; break;
      case 'sabotage': v += sk.rue * 0.04 + M.role(s, 'informateur') * 0.04 + M.role(s, 'hacker') * 0.03; break;
      case 'defense': v += M.role(s, 'garde') * 0.06; break;
      case 'buy': v += sk.negociation * 0.02; break;
      case 'sell': v += sk.negociation * 0.015; break;
    }
    // plafonds pour les réductions
    if (['cost_fixed', 'wage', 'heat_gain', 'interest', 'event_dmg', 'fines', 'defense'].includes(key)) v = Math.min(v, 0.75);
    if (key === 'buy') v = Math.min(v, 0.3);
    return v;
  };

  M.revMult = (s, cat) => 1 + M.get(s, 'rev_all') + M.get(s, 'rev_' + cat);
  M.maxEnergy = function (s) {
    let e = 100 + M.get(s, 'energy');
    const home = s.player.home && s.properties.find((p) => p.id === s.player.home);
    if (home) e += D.PTYPES[home.type].energy || 0;
    return Math.round(e);
  };
})(window.UW);
