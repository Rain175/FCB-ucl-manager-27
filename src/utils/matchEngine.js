import { UCL_CLUBS } from '../data/players';
import { getDifficultyProfile } from './difficulty';

export function createInitialLeaguePhase() {
  const allIds = Object.keys(UCL_CLUBS);
  const standings = allIds.map((clubId) => ({
    clubId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));

  const rivals = allIds.filter((id) => id !== 'barca').sort(() => Math.random() - 0.5);
  // Pick 8 balanced opponents across tiers
  const selected8 = rivals.slice(0, 8);
  const schedule = selected8.map((opponentId, idx) => ({
    matchday: idx + 1,
    opponentId,
    isHome: idx % 2 === 0,
    played: false,
    barcaGoals: 0,
    oppGoals: 0,
  }));

  return { standings, schedule };
}

export function sortLeagueStandings(rows) {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    const ovrA = UCL_CLUBS[a.clubId]?.ovr ?? 80;
    const ovrB = UCL_CLUBS[b.clubId]?.ovr ?? 80;
    return ovrB - ovrA;
  });
}

export function applyMatchToStandings(standings, homeId, awayId, homeGoals, awayGoals) {
  return standings.map((row) => {
    if (row.clubId === homeId) {
      const won = homeGoals > awayGoals ? 1 : 0;
      const drawn = homeGoals === awayGoals ? 1 : 0;
      const lost = homeGoals < awayGoals ? 1 : 0;
      return {
        ...row,
        played: row.played + 1,
        won: row.won + won,
        drawn: row.drawn + drawn,
        lost: row.lost + lost,
        gf: row.gf + homeGoals,
        ga: row.ga + awayGoals,
        points: row.points + won * 3 + drawn,
      };
    }
    if (row.clubId === awayId) {
      const won = awayGoals > homeGoals ? 1 : 0;
      const drawn = awayGoals === homeGoals ? 1 : 0;
      const lost = awayGoals < homeGoals ? 1 : 0;
      return {
        ...row,
        played: row.played + 1,
        won: row.won + won,
        drawn: row.drawn + drawn,
        lost: row.lost + lost,
        gf: row.gf + awayGoals,
        ga: row.ga + homeGoals,
        points: row.points + won * 3 + drawn,
      };
    }
    return row;
  });
}

export function simulateLeagueMatchdayAI(
  standings,
  barcaId,
  barcaOppId,
  barcaIsHome,
  barcaGoals,
  oppGoals
) {
  let next = applyMatchToStandings(
    standings,
    barcaIsHome ? barcaId : barcaOppId,
    barcaIsHome ? barcaOppId : barcaId,
    barcaIsHome ? barcaGoals : oppGoals,
    barcaIsHome ? oppGoals : barcaGoals
  );

  // Pair the remaining 18 clubs randomly for this matchday
  const others = Object.keys(UCL_CLUBS)
    .filter((id) => id !== barcaId && id !== barcaOppId)
    .sort(() => Math.random() - 0.5);

  for (let i = 0; i < others.length; i += 2) {
    const hId = others[i];
    const aId = others[i + 1];
    if (!hId || !aId) continue;
    const h = UCL_CLUBS[hId];
    const a = UCL_CLUBS[aId];
    const hg = simulateSingleLegGoals(h.att, a.def, true);
    const ag = simulateSingleLegGoals(a.att, h.def, false);
    next = applyMatchToStandings(next, hId, aId, hg, ag);
  }

  return sortLeagueStandings(next);
}

export function createKnockoutBracketFromStandings(standings) {
  const sorted = sortLeagueStandings(standings);
  const top16 = sorted.slice(0, 16).map((r) => r.clubId);

  // Seeded pairings: 1 vs 16, 8 vs 9, 4 vs 13, 5 vs 12, 2 vs 15, 7 vs 10, 3 vs 14, 6 vs 11
  const pairIndices = [
    [0, 15],
    [7, 8],
    [3, 12],
    [4, 11],
    [1, 14],
    [6, 9],
    [2, 13],
    [5, 10],
  ];

  return pairIndices.map(([aIdx, bIdx], idx) => {
    const teamA = top16[aIdx];
    const teamB = top16[bIdx];
    // Put Barca as homeTeamId if involved for consistent Leg 1 Camp Nou / Leg 2 Away display
    const homeTeamId = teamB === 'barca' ? 'barca' : teamA;
    const awayTeamId = teamB === 'barca' ? teamA : teamB;

    return {
      id: `R16-${idx + 1}`,
      round: 'R16',
      homeTeamId,
      awayTeamId,
      leg1Played: false,
      leg1HomeGoals: 0,
      leg1AwayGoals: 0,
      leg2Played: false,
      leg2HomeGoals: 0,
      leg2AwayGoals: 0,
      decidedByPenalties: false,
      winnerId: null,
    };
  });
}

export function createInitialBracket() {
  const rivals = Object.keys(UCL_CLUBS)
    .filter((id) => id !== 'barca')
    .sort(() => Math.random() - 0.5)
    .slice(0, 15);
  const all16 = ['barca', ...rivals];
  const ties = [];
  for (let i = 0; i < 16; i += 2) {
    ties.push({
      id: `R16-${i / 2 + 1}`,
      round: 'R16',
      homeTeamId: all16[i],
      awayTeamId: all16[i + 1],
      leg1Played: false,
      leg1HomeGoals: 0,
      leg1AwayGoals: 0,
      leg2Played: false,
      leg2HomeGoals: 0,
      leg2AwayGoals: 0,
      decidedByPenalties: false,
      winnerId: null,
    });
  }
  return ties;
}

export function getRoundLabel(round) {
  switch (round) {
    case 'R16':
      return 'Round of 16';
    case 'QF':
      return 'Quarter-Finals';
    case 'SF':
      return 'Semi-Finals';
    case 'FINAL':
      return 'UCL Final';
    default:
      return 'Round of 16';
  }
}

export function getTieAggregate(tie) {
  if (tie.round === 'FINAL') {
    return {
      homeAgg: tie.leg1HomeGoals,
      awayAgg: tie.leg1AwayGoals,
    };
  }
  return {
    homeAgg: tie.leg1HomeGoals + tie.leg2HomeGoals,
    awayAgg: tie.leg1AwayGoals + tie.leg2AwayGoals,
  };
}

export function simulateSingleLegGoals(
  attackStrength,
  defenseStrength,
  isHome,
  homeEdge = 0.22
) {
  const diff = (attackStrength - defenseStrength) * 0.044 + (isHome ? homeEdge : 0);
  const expected = Math.max(0.45, Math.min(2.85, 1.12 + diff));
  let goals = 0;
  for (let i = 0; i < 6; i++) {
    if (Math.random() < expected / 5.7) {
      goals++;
    }
  }
  return goals;
}

export function simulateAITiesForLeg(ties, round, legNumber) {
  return ties.map((tie) => {
    if (tie.round !== round) return tie;
    if (tie.homeTeamId === 'barca' || tie.awayTeamId === 'barca') return tie;

    const home = UCL_CLUBS[tie.homeTeamId];
    const away = UCL_CLUBS[tie.awayTeamId];
    if (!home || !away) return tie;

    if (round === 'FINAL' && !tie.leg1Played) {
      const hGoals = simulateSingleLegGoals(home.att, away.def, false);
      const aGoals = simulateSingleLegGoals(away.att, home.def, false);
      let winnerId = hGoals > aGoals ? home.id : away.id;
      let decidedByPenalties = false;
      let penaltySummary;

      if (hGoals === aGoals) {
        decidedByPenalties = true;
        const hPens = 4 + Math.floor(Math.random() * 2);
        const aPens = hPens === 5 ? 4 : 3;
        const homeWins = Math.random() + (home.ovr - away.ovr) * 0.03 >= 0.5;
        winnerId = homeWins ? home.id : away.id;
        penaltySummary = homeWins ? `${hPens}-${aPens} P` : `${aPens}-${hPens} P`;
      }

      return {
        ...tie,
        leg1Played: true,
        leg1HomeGoals: hGoals,
        leg1AwayGoals: aGoals,
        decidedByPenalties,
        penaltySummary,
        winnerId,
      };
    }

    if (legNumber === 1 && !tie.leg1Played) {
      const hGoals = simulateSingleLegGoals(home.att, away.def, true);
      const aGoals = simulateSingleLegGoals(away.att, home.def, false);
      return {
        ...tie,
        leg1Played: true,
        leg1HomeGoals: hGoals,
        leg1AwayGoals: aGoals,
      };
    }

    if (legNumber === 2 && tie.leg1Played && !tie.leg2Played) {
      const hGoals = simulateSingleLegGoals(home.att, away.def, false);
      const aGoals = simulateSingleLegGoals(away.att, home.def, true);
      const totalHome = tie.leg1HomeGoals + hGoals;
      const totalAway = tie.leg1AwayGoals + aGoals;

      let winnerId = totalHome > totalAway ? home.id : away.id;
      let decidedByPenalties = false;
      let penaltySummary;

      if (totalHome === totalAway) {
        decidedByPenalties = true;
        const winScore = 4 + Math.floor(Math.random() * 2);
        const loseScore = winScore - 1;
        const homeWins = Math.random() + (home.ovr - away.ovr) * 0.03 >= 0.5;
        winnerId = homeWins ? home.id : away.id;
        penaltySummary = homeWins ? `${winScore}-${loseScore} P` : `${loseScore}-${winScore} P`;
      }

      return {
        ...tie,
        leg2Played: true,
        leg2HomeGoals: hGoals,
        leg2AwayGoals: aGoals,
        decidedByPenalties,
        penaltySummary,
        winnerId,
      };
    }

    return tie;
  });
}

export function advanceRoundIfReady(ties, currentRound) {
  const roundTies = ties.filter((t) => t.round === currentRound);
  const allComplete = roundTies.every((t) => t.winnerId !== null);

  if (!allComplete || currentRound === 'FINAL') {
    const activeBarcaTie = roundTies.find(
      (t) => (t.homeTeamId === 'barca' || t.awayTeamId === 'barca') && !t.winnerId
    );
    return {
      nextRound: currentRound,
      updatedTies: ties,
      nextBarcaTieId: activeBarcaTie?.id ?? null,
    };
  }

  const winners = roundTies.map((t) => t.winnerId).filter(Boolean);
  const nextRoundMap = {
    R16: 'QF',
    QF: 'SF',
    SF: 'FINAL',
  };
  const nextRound = nextRoundMap[currentRound];
  const newTies = [];

  for (let i = 0; i < winners.length; i += 2) {
    const teamA = winners[i];
    const teamB = winners[i + 1];
    if (!teamA || !teamB) continue;

    const homeTeamId = teamB === 'barca' ? 'barca' : teamA;
    const awayTeamId = teamB === 'barca' ? teamA : teamB;

    newTies.push({
      id: `${nextRound}-${i / 2 + 1}`,
      round: nextRound,
      homeTeamId,
      awayTeamId,
      leg1Played: false,
      leg1HomeGoals: 0,
      leg1AwayGoals: 0,
      leg2Played: false,
      leg2HomeGoals: 0,
      leg2AwayGoals: 0,
      decidedByPenalties: false,
      winnerId: null,
    });
  }

  const barcaNextTie = newTies.find((t) => t.homeTeamId === 'barca' || t.awayTeamId === 'barca');
  return {
    nextRound,
    updatedTies: [...ties, ...newTies],
    nextBarcaTieId: barcaNextTie?.id ?? null,
  };
}

export function computeBarcaAttackDefenseModifiers(
  teamOvr,
  chemistry,
  mentality,
  boosts,
  morale,
  avgStamina,
  activeShout,
  fcIqBonusTotal = 0,
  difficulty = 70
) {
  const diffProf = getDifficultyProfile(difficulty);
  const chemBonus = (chemistry - 27) * 0.14;
  const moraleBonus = (morale - 72) * 0.06;
  const staminaFactor = avgStamina < 45 ? -4.8 : avgStamina < 65 ? -2.2 : 0.3;
  const iqBoost = fcIqBonusTotal * 0.07;
  const difficultyPenalty = diffProf.oppRatingDelta * 0.85;

  let attMod = teamOvr + chemBonus + moraleBonus + staminaFactor + iqBoost - difficultyPenalty;
  let defMod = teamOvr + chemBonus + moraleBonus + staminaFactor + iqBoost - difficultyPenalty;
  let possessionBias = 51;

  if (mentality === 'tiki-taka') {
    possessionBias = 59;
    attMod += 1.0;
    defMod += 0.5;
  } else if (mentality === 'gegenpress') {
    possessionBias = 54;
    attMod += 2.3;
    defMod -= 2.1;
  } else if (mentality === 'park-the-bus') {
    possessionBias = 39;
    attMod -= 2.4;
    defMod += 3.6;
  }

  for (const boost of boosts) {
    if (boost.pacBonus) attMod += 0.7;
    if (boost.shoBonus) attMod += 0.9;
    if (boost.pasBonus) {
      attMod += 0.6;
      possessionBias += 2;
    }
    if (boost.defBonus) defMod += 1.1;
  }

  if (activeShout === 'encourage') {
    attMod += 0.8;
    defMod += 0.8;
  } else if (activeShout === 'demand-more') {
    attMod += 1.3;
    defMod += 0.6;
  } else if (activeShout === 'all-out-attack') {
    attMod += 3.2;
    defMod -= 3.4;
    possessionBias += 4;
  }

  return { attMod, defMod, possessionBias: Math.max(32, Math.min(69, possessionBias)) };
}

export function generateKeyHighlight(
  minute,
  side,
  lineup,
  opponent,
  progressionMap,
  difficulty = 70
) {
  const diffProf = getDifficultyProfile(difficulty);
  if (side === 'attack') {
    const actor = pickRandomAttacker(lineup);
    const partner = pickRandomAssister(lineup, actor.id);
    const sharp = progressionMap[actor.id]?.sharpness ?? 75;
    const sharpBonus = sharp >= 82 ? 5 : sharp < 55 ? -7 : 0;

    const shoChance = Math.max(
      28,
      Math.min(
        66,
        Math.round(
          actor.stats.sho * 0.58 + sharpBonus - (opponent.ovr - 78) + diffProf.highlightSuccessDelta
        )
      )
    );
    const pasChance = Math.max(
      30,
      Math.min(
        68,
        Math.round(
          partner.stats.pas * 0.6 + sharpBonus - (opponent.ovr - 80) * 0.5 + diffProf.highlightSuccessDelta
        )
      )
    );
    const driChance = Math.max(
      28,
      Math.min(
        66,
        Math.round(
          actor.stats.dri * 0.57 + sharpBonus - (opponent.ovr - 79) * 0.5 + diffProf.highlightSuccessDelta
        )
      )
    );

    return {
      id: `hl-${minute}-${Math.random().toString(36).slice(2, 6)}`,
      minute,
      side: 'attack',
      title: `Key Attacking Highlight · ${actor.shortName} in Space`,
      description: `${partner.shortName} breaks the press and feeds ${actor.shortName} on the edge of ${opponent.name}'s penalty area.`,
      actor,
      partner,
      choices: [
        {
          id: 'finesse',
          label: 'Finesse Shot Far Corner',
          sublabel: `${actor.shortName} SHO ${actor.stats.sho}`,
          statUsed: 'SHO',
          successChance: shoChance,
        },
        {
          id: 'cutback',
          label: `Square Pass to ${partner.shortName}`,
          sublabel: `${partner.shortName} PAS ${partner.stats.pas}`,
          statUsed: 'PAS',
          successChance: pasChance,
        },
        {
          id: 'dribble',
          label: 'Beat Defender 1v1 & Strike',
          sublabel: `${actor.shortName} DRI ${actor.stats.dri}`,
          statUsed: 'DRI',
          successChance: driChance,
        },
      ],
    };
  }

  const defender = pickRandomDefender(lineup);
  const gk = lineup[0];
  const oppStar = pickOpponentStar(opponent);
  const sharp = progressionMap[defender.id]?.sharpness ?? 75;
  const sharpBonus = sharp >= 82 ? 4 : sharp < 55 ? -6 : 0;

  const tackleChance = Math.max(
    32,
    Math.min(
      70,
      Math.round(defender.stats.def * 0.62 + sharpBonus - (opponent.att - 80) * 0.4 + diffProf.highlightSuccessDelta)
    )
  );
  const jockeyChance = Math.max(
    34,
    Math.min(
      69,
      Math.round(
        (defender.stats.pac + defender.stats.def) * 0.31 + sharpBonus - (opponent.att - 80) * 0.4 + diffProf.highlightSuccessDelta
      )
    )
  );
  const gkChance = Math.max(
    32,
    Math.min(
      69,
      Math.round((gk?.ovr ?? 83) * 0.63 + sharpBonus - (opponent.att - 80) * 0.4 + diffProf.highlightSuccessDelta)
    )
  );

  return {
    id: `hl-${minute}-${Math.random().toString(36).slice(2, 6)}`,
    minute,
    side: 'defense',
    title: `Key Defensive Highlight · ${oppStar} Counter`,
    description: `${oppStar} surges past midfield on a dangerous breakaway—${defender.shortName} and ${gk?.shortName ?? 'the keeper'} must respond.`,
    actor: defender,
    partner: gk,
    choices: [
      {
        id: 'tackle',
        label: 'Commit to Clean Tackle',
        sublabel: `${defender.shortName} DEF ${defender.stats.def}`,
        statUsed: 'DEF',
        successChance: tackleChance,
      },
      {
        id: 'jockey',
        label: 'Jockey & Force Wide',
        sublabel: `PAC ${defender.stats.pac} / DEF ${defender.stats.def}`,
        statUsed: 'DEF',
        successChance: jockeyChance,
      },
      {
        id: 'keeper-rush',
        label: `Rush ${gk?.shortName ?? 'Keeper'} Out`,
        sublabel: `${gk?.shortName ?? 'GK'} OVR ${gk?.ovr ?? 85}`,
        statUsed: 'DEF',
        successChance: gkChance,
      },
    ],
  };
}

export function pickRandomAttacker(xi) {
  const attackers = xi.filter((p) => ['ST', 'LW', 'RW', 'CAM', 'CM'].includes(p.position));
  if (attackers.length === 0) return xi[9] || xi[0];
  const weighted = [];
  for (const p of attackers) {
    const w = ['ST', 'LW', 'RW'].includes(p.position) ? 4 : p.position === 'CAM' ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(p);
  }
  return weighted[Math.floor(Math.random() * weighted.length)];
}

export function pickRandomAssister(xi, scorerId) {
  const candidates = xi.filter((p) => p.id !== scorerId && p.position !== 'GK');
  const creative = candidates.filter((p) => ['CM', 'CAM', 'CDM', 'LW', 'RW', 'LB', 'RB'].includes(p.position));
  const pool = creative.length > 0 ? creative : candidates;
  return pool[Math.floor(Math.random() * pool.length)] || xi[6];
}

export function pickRandomDefender(xi) {
  const defs = xi.filter((p) => ['CB', 'LB', 'RB', 'CDM'].includes(p.position));
  return defs[Math.floor(Math.random() * defs.length)] || xi[2];
}

export function pickOpponentStar(opponent) {
  return opponent.starPlayers[Math.floor(Math.random() * opponent.starPlayers.length)];
}
