import { FORMATIONS, getEffectivePlayerOvr, getPositionFit } from './chemistry';
import { getDifficultyProfile } from './difficulty';

export const PRO_POSITIONS = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];

export const PRO_NATIONALITIES = [
  { code: 'ESP', name: 'Spain', flag: '🇪🇸' },
  { code: 'BRA', name: 'Brazil', flag: '🇧🇷' },
  { code: 'ARG', name: 'Argentina', flag: '🇦🇷' },
  { code: 'FRA', name: 'France', flag: '🇫🇷' },
  { code: 'POR', name: 'Portugal', flag: '🇵🇹' },
  { code: 'NED', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'GER', name: 'Germany', flag: '🇩🇪' },
  { code: 'ENG', name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { code: 'MAR', name: 'Morocco', flag: '🇲🇦' },
  { code: 'URU', name: 'Uruguay', flag: '🇺🇾' },
  { code: 'ITA', name: 'Italy', flag: '🇮🇹' },
  { code: 'JPN', name: 'Japan', flag: '🇯🇵' },
  { code: 'USA', name: 'United States', flag: '🇺🇸' },
  { code: 'COL', name: 'Colombia', flag: '🇨🇴' },
];

export const PRO_ARCHETYPES = [
  {
    id: 'technical-maestro',
    name: 'Technical Maestro',
    tagline: 'La Masia pausa, line-breaking vision, and tight-space ball mastery.',
    recommendedPositions: ['CM', 'CAM', 'CDM'],
    statMods: { pac: -1, sho: 0, pas: 6, dri: 5, def: -2, phy: -3 },
    preferredRoles: ['Playmaker', 'Deep-Lying Playmaker'],
  },
  {
    id: 'explosive-winger',
    name: 'Explosive Winger',
    tagline: 'Electric 1v1 burst, touchline isolation, and inside-forward threat.',
    recommendedPositions: ['LW', 'RW', 'LB', 'RB'],
    statMods: { pac: 7, sho: 1, pas: 0, dri: 5, def: -4, phy: -4 },
    preferredRoles: ['Inside Forward', 'Wingback'],
  },
  {
    id: 'clinical-finisher',
    name: 'Clinical Finisher',
    tagline: 'Razor-sharp penalty-box movement and ruthless finishing instincts.',
    recommendedPositions: ['ST', 'CAM', 'LW', 'RW'],
    statMods: { pac: 2, sho: 7, pas: -2, dri: 2, def: -6, phy: 2 },
    preferredRoles: ['Advanced Forward', 'Poacher'],
  },
  {
    id: 'box-to-box-engine',
    name: 'Box-to-Box Engine',
    tagline: 'Relentless pressing stamina covering both penalty areas for 90 minutes.',
    recommendedPositions: ['CM', 'CDM', 'RB', 'LB'],
    statMods: { pac: 2, sho: 0, pas: 2, dri: 1, def: 3, phy: 5 },
    preferredRoles: ['Box-to-Box', 'Holding'],
  },
  {
    id: 'ball-playing-defender',
    name: 'Ball-Playing Defender',
    tagline: 'Calm aerial command paired with progressive vertical passing.',
    recommendedPositions: ['CB', 'CDM', 'LB', 'RB'],
    statMods: { pac: 0, sho: -6, pas: 4, dri: 0, def: 7, phy: 5 },
    preferredRoles: ['Ball-Playing Defender', 'Stopper'],
  },
  {
    id: 'sweeper-keeper',
    name: 'Sweeper Keeper',
    tagline: 'High starting position, quick reflexes, and composed distribution.',
    recommendedPositions: ['GK'],
    statMods: { pac: 2, sho: 2, pas: 5, dri: 3, def: -4, phy: 2 },
    preferredRoles: ['Sweeper Keeper'],
  },
];

const POSITION_BASE_STATS = {
  GK: { pac: 69, sho: 67, pas: 66, dri: 71, def: 40, phy: 68 },
  CB: { pac: 66, sho: 45, pas: 63, dri: 62, def: 72, phy: 71 },
  LB: { pac: 75, sho: 55, pas: 66, dri: 69, def: 67, phy: 66 },
  RB: { pac: 75, sho: 55, pas: 66, dri: 69, def: 67, phy: 66 },
  CDM: { pac: 65, sho: 59, pas: 70, dri: 68, def: 70, phy: 70 },
  CM: { pac: 68, sho: 64, pas: 72, dri: 71, def: 64, phy: 66 },
  CAM: { pac: 71, sho: 68, pas: 72, dri: 74, def: 50, phy: 60 },
  LW: { pac: 76, sho: 67, pas: 66, dri: 74, def: 40, phy: 59 },
  RW: { pac: 76, sho: 67, pas: 66, dri: 74, def: 40, phy: 59 },
  ST: { pac: 73, sho: 72, pas: 61, dri: 70, def: 36, phy: 67 },
};

const SECONDARY_MAP = {
  GK: [],
  CB: ['CDM'],
  LB: ['RB', 'CB'],
  RB: ['LB', 'CB'],
  CDM: ['CM', 'CB'],
  CM: ['CDM', 'CAM'],
  CAM: ['CM', 'LW', 'RW'],
  LW: ['RW', 'CAM'],
  RW: ['LW', 'CAM'],
  ST: ['CAM', 'LW'],
};

export function clampStat(val) {
  return Math.max(30, Math.min(99, Math.round(val)));
}

export function calculateOvrFromStats(position, stats) {
  const s = stats;
  let weighted = 69;
  if (position === 'GK') {
    weighted = s.pac * 0.24 + s.sho * 0.22 + s.pas * 0.14 + s.dri * 0.26 + s.phy * 0.14;
  } else if (position === 'CB') {
    weighted = s.def * 0.42 + s.phy * 0.26 + s.pas * 0.14 + s.pac * 0.11 + s.dri * 0.07;
  } else if (position === 'LB' || position === 'RB') {
    weighted = s.pac * 0.24 + s.def * 0.28 + s.pas * 0.18 + s.dri * 0.16 + s.phy * 0.14;
  } else if (position === 'CDM') {
    weighted = s.def * 0.29 + s.pas * 0.26 + s.phy * 0.2 + s.dri * 0.15 + s.pac * 0.1;
  } else if (position === 'CM') {
    weighted = s.pas * 0.3 + s.dri * 0.26 + s.def * 0.15 + s.sho * 0.13 + s.phy * 0.1 + s.pac * 0.06;
  } else if (position === 'CAM') {
    weighted = s.dri * 0.3 + s.pas * 0.29 + s.sho * 0.22 + s.pac * 0.14 + s.phy * 0.05;
  } else if (position === 'LW' || position === 'RW') {
    weighted = s.pac * 0.27 + s.dri * 0.3 + s.sho * 0.22 + s.pas * 0.16 + s.phy * 0.05;
  } else {
    // ST
    weighted = s.sho * 0.35 + s.pac * 0.22 + s.dri * 0.22 + s.phy * 0.14 + s.pas * 0.07;
  }
  return Math.max(64, Math.min(99, Math.round(weighted)));
}

export function buildProspectBaseStats(position, archetypeId, bonusAllocation = {}) {
  const base = POSITION_BASE_STATS[position] ?? POSITION_BASE_STATS.CM;
  const archetype = PRO_ARCHETYPES.find((a) => a.id === archetypeId) ?? PRO_ARCHETYPES[0];

  const stats = {
    pac: clampStat(base.pac + (archetype.statMods.pac || 0) + (bonusAllocation.pac || 0)),
    sho: clampStat(base.sho + (archetype.statMods.sho || 0) + (bonusAllocation.sho || 0)),
    pas: clampStat(base.pas + (archetype.statMods.pas || 0) + (bonusAllocation.pas || 0)),
    dri: clampStat(base.dri + (archetype.statMods.dri || 0) + (bonusAllocation.dri || 0)),
    def: clampStat(base.def + (archetype.statMods.def || 0) + (bonusAllocation.def || 0)),
    phy: clampStat(base.phy + (archetype.statMods.phy || 0) + (bonusAllocation.phy || 0)),
  };
  return stats;
}

export function buildProPlayerCard({
  firstName,
  lastName,
  shirtNumber,
  nationCode,
  position,
  archetypeId,
  bonusAllocation,
}) {
  const cleanFirst = (firstName || 'Marc').trim();
  const cleanLast = (lastName || 'Vidal').trim();
  const fullName = `${cleanFirst} ${cleanLast}`.trim();
  const shortName = cleanFirst.length > 0 && cleanLast.length > 0
    ? `${cleanFirst[0]}. ${cleanLast}`
    : fullName;

  const nation = PRO_NATIONALITIES.find((n) => n.code === nationCode) ?? PRO_NATIONALITIES[0];
  const archetype = PRO_ARCHETYPES.find((a) => a.id === archetypeId) ?? PRO_ARCHETYPES[0];
  const stats = buildProspectBaseStats(position, archetypeId, bonusAllocation);
  const ovr = calculateOvrFromStats(position, stats);

  return {
    id: 'pro-lamasia-1',
    name: fullName,
    shortName,
    ovr,
    position,
    secondaryPositions: SECONDARY_MAP[position] ?? [],
    nationalityFlag: nation.flag,
    nationCode: nation.code,
    rarity: 'lamasia',
    synergyGroup: 'lamasia',
    preferredRoles: archetype.preferredRoles,
    stats,
    marketValueM: Math.max(4, Math.round((ovr - 62) * 1.6)),
    shirtNumber: Number(shirtNumber) || 28,
    age: 17,
    isUserPro: true,
  };
}

export function getSquadStatusFromSecurity(security) {
  if (security >= 80) return 'Key Starter';
  if (security >= 58) return 'Rotation';
  if (security >= 35) return 'Prospect';
  return 'Loan Listed';
}

export function getSecurityTierMeta(security) {
  const status = getSquadStatusFromSecurity(security);
  if (status === 'Key Starter') {
    return {
      status,
      textClass: 'text-emerald-400',
      barClass: 'bg-emerald-400',
      summary: 'Locked into the Starting XI when fit.',
    };
  }
  if (status === 'Rotation') {
    return {
      status,
      textClass: 'text-cyan-300',
      barClass: 'bg-cyan-400',
      summary: 'Regular rotation starts and guaranteed bench cameos.',
    };
  }
  if (status === 'Prospect') {
    return {
      status,
      textClass: 'text-amber-300',
      barClass: 'bg-amber-400',
      summary: 'La Masia academy hopeful fighting for substitute minutes.',
    };
  }
  return {
    status,
    textClass: 'text-rose-400',
    barClass: 'bg-rose-500',
    summary: 'At risk of a loan spell—raise form and training trust quickly.',
  };
}

export function generateSeasonObjectives(position, ovr, seasonNumber = 1) {
  const isDef = ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(position);
  const ratingTarget = Number(Math.min(7.9, 6.7 + (seasonNumber - 1) * 0.25 + (ovr >= 76 ? 0.2 : 0)).toFixed(1));
  const gaTarget = Math.min(20, 5 + (seasonNumber - 1) * 3 + (ovr >= 76 ? 2 : 0));
  const cleanSheetTarget = Math.min(14, 4 + (seasonNumber - 1) * 2);
  const trainingTarget = 10;

  return [
    {
      id: 'obj-rating',
      title: `Maintain ${ratingTarget}+ Avg Match Rating`,
      detail: 'Earn consistent matchday grades across La Liga, Copa & UCL appearances.',
      metric: 'avgRating',
      target: ratingTarget,
      current: 0,
      completed: false,
      securityReward: 8,
    },
    isDef
      ? {
          id: 'obj-contrib',
          title: `Record ${cleanSheetTarget} Clean Sheets`,
          detail: 'Anchor Barcelona’s backline or goal in appearances you play.',
          metric: 'cleanSheets',
          target: cleanSheetTarget,
          current: 0,
          completed: false,
          securityReward: 7,
        }
      : {
          id: 'obj-contrib',
          title: `Deliver ${gaTarget} Goals + Assists`,
          detail: 'Produce decisive final-third contributions in official matches.',
          metric: 'goalContrib',
          target: gaTarget,
          current: 0,
          completed: false,
          securityReward: 7,
        },
    {
      id: 'obj-training',
      title: `Complete ${trainingTarget} Training Sessions`,
      detail: 'Show daily commitment on the Ciutat Esportiva training pitch.',
      metric: 'training',
      target: trainingTarget,
      current: 0,
      completed: false,
      securityReward: 5,
    },
    {
      id: 'obj-ucl',
      title: seasonNumber === 1 ? 'Reach UCL Knockouts' : 'Reach UCL Quarter-Finals',
      detail: 'Help Barcelona qualify through the European League Phase.',
      metric: 'uclStage',
      target: 1,
      current: 0,
      completed: false,
      securityReward: 8,
    },
  ];
}

export function syncSeasonObjectives(objectives, proProfile, career) {
  const s = proProfile.seasonStats;
  const avgRating =
    s.ratingCount > 0 ? Number((s.ratingSum / s.ratingCount).toFixed(1)) : 0;
  const goalContrib = s.goals + s.assists;
  const uclProgress =
    career.campaignStatus === 'CHAMPION' ||
    career.campaignPhase === 'KNOCKOUTS'
      ? 1
      : 0;

  return objectives.map((obj) => {
    let current = obj.current;
    if (obj.metric === 'avgRating') {
      current = avgRating;
    } else if (obj.metric === 'cleanSheets') {
      current = s.cleanSheets;
    } else if (obj.metric === 'goalContrib') {
      current = goalContrib;
    } else if (obj.metric === 'training') {
      current = s.trainingSessions;
    } else if (obj.metric === 'uclStage') {
      current = uclProgress;
    }

    const completed =
      obj.metric === 'avgRating'
        ? s.ratingCount >= 3 && current >= obj.target
        : current >= obj.target;

    return {
      ...obj,
      current,
      completed,
    };
  });
}

export function buildInitialProProfile({
  archetypeId,
  unspentBonusPoints = 0,
  position,
  ovr,
}) {
  return {
    archetypeId,
    clubName: 'FC Barcelona',
    clubShortCode: 'BAR',
    clubColor: '#004D98',
    onLoanAt: null,
    skillPoints: unspentBonusPoints,
    skillXp: 0,
    jobSecurity: 46,
    squadStatus: getSquadStatusFromSecurity(46),
    wageK: 18,
    contractYears: 3,
    seasonNumber: 1,
    seasonStats: {
      appearances: 0,
      starts: 0,
      subAppearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      saves: 0,
      motmAwards: 0,
      ratingSum: 0,
      ratingCount: 0,
      trainingSessions: 0,
    },
    careerStats: {
      appearances: 0,
      starts: 0,
      subAppearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      saves: 0,
      motmAwards: 0,
      ratingSum: 0,
      ratingCount: 0,
      trophiesWon: 0,
      seasonsCompleted: 0,
    },
    seasonObjectives: generateSeasonObjectives(position, ovr, 1),
    incomingProOffers: [],
    lastSeasonReview: null,
    lastMatchProReport: null,
  };
}

/**
 * AI Head Coach selector for Player Career Mode.
 * Computes Barcelona's optimal Starting XI around the user's Pro based on Job Security,
 * OVR, positional fit, and fitness.
 */
export function selectAiLineupForPlayerCareer(
  clubRoster,
  progression,
  formationId,
  proPlayerId,
  jobSecurity,
  nextFixture
) {
  const formation = FORMATIONS[formationId] ?? FORMATIONS['4-3-3-holding'];
  const proPlayer = clubRoster.find((p) => p.id === proPlayerId);

  const scoreForSlot = (player, slot, forceBenchPro) => {
    if (forceBenchPro && player.id === proPlayerId) return -9999;
    const prog = progression[player.id];
    const eff = getEffectivePlayerOvr(player, slot, [], prog, slot.defaultRole);
    const fit = getPositionFit(player, slot);
    const fitBonus = fit === 'exact' ? 8 : fit === 'secondary' ? 2 : -15;
    const fitFatigue = (prog?.fitness ?? 95) < 62 ? -10 : (prog?.fitness ?? 95) < 75 ? -3 : 0;
    const trustBonus =
      player.id === proPlayerId
        ? jobSecurity >= 80
          ? 35
          : jobSecurity >= 58
          ? 8
          : jobSecurity >= 35
          ? -3
          : -20
        : 0;
    return eff + fitBonus + fitFatigue + trustBonus;
  };

  // Determine matchday role of the user's Pro
  const proFit = progression[proPlayerId]?.fitness ?? 95;
  const isCopa = nextFixture?.competition === 'COPA_DEL_REY';
  let proRoleInMatch = 'RESERVE';
  let forceStart = false;
  let forceBench = false;

  if (proPlayer) {
    if (proFit < 48) {
      proRoleInMatch = 'RESERVE';
      forceBench = true;
    } else if (jobSecurity >= 80) {
      proRoleInMatch = 'STARTER';
      forceStart = true;
    } else if (jobSecurity >= 58) {
      const startOdds = isCopa ? 0.85 : 0.62;
      // Deterministic-feeling per fixture ID
      const seed = (nextFixture?.id?.length ?? 5) + (nextFixture?.opponentOvr ?? 80);
      const shouldStart = (seed % 10) / 10 < startOdds || proPlayer.ovr >= 78;
      if (shouldStart) {
        proRoleInMatch = 'STARTER';
        forceStart = true;
      } else {
        proRoleInMatch = 'BENCH_SUB';
        forceBench = true;
      }
    } else if (jobSecurity >= 35) {
      if (isCopa && proPlayer.ovr >= 70) {
        proRoleInMatch = 'STARTER';
        forceStart = true;
      } else {
        proRoleInMatch = 'BENCH_SUB';
        forceBench = true;
      }
    } else {
      proRoleInMatch = 'RESERVE';
      forceBench = true;
    }
  }

  const chosenIds = new Array(11).fill(null);
  const used = new Set();

  // If Pro is guaranteed Starter, place them in their highest-fit slot first
  if (proPlayer && forceStart) {
    let bestIdx = 0;
    let bestVal = -9999;
    formation.slots.forEach((slot, idx) => {
      const fit = getPositionFit(proPlayer, slot);
      const val = fit === 'exact' ? 100 : fit === 'secondary' ? 50 : 0;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    });
    chosenIds[bestIdx] = proPlayer.id;
    used.add(proPlayer.id);
  }

  // Fill remaining slots greedily by best fit + OVR
  formation.slots.forEach((slot, idx) => {
    if (chosenIds[idx]) return;
    let bestPlayer = null;
    let bestScore = -99999;

    clubRoster.forEach((player) => {
      if (used.has(player.id)) return;
      const sc = scoreForSlot(player, slot, forceBench);
      if (sc > bestScore) {
        bestScore = sc;
        bestPlayer = player;
      }
    });

    if (bestPlayer) {
      chosenIds[idx] = bestPlayer.id;
      used.add(bestPlayer.id);
    }
  });

  // Fallback for any null slot
  formation.slots.forEach((slot, idx) => {
    if (!chosenIds[idx]) {
      const any = clubRoster.find((p) => !used.has(p.id)) ?? clubRoster[0];
      if (any) {
        chosenIds[idx] = any.id;
        used.add(any.id);
      }
    }
  });

  return {
    startingXIIds: chosenIds,
    proRoleInMatch,
  };
}

export function generateProKeyHighlight(
  minute,
  proPlayer,
  lineup,
  opponent,
  progressionMap,
  difficulty = 70
) {
  const diffProf = getDifficultyProfile(difficulty);
  const dShift = diffProf.highlightSuccessDelta;
  const isDefenderOrGk = ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(proPlayer.position);
  const partner =
    lineup.find((p) => p.id !== proPlayer.id && p.position !== 'GK') ?? lineup[1] ?? proPlayer;
  const sharp = progressionMap[proPlayer.id]?.sharpness ?? 75;
  const sharpBonus = sharp >= 82 ? 5 : sharp < 55 ? -6 : 0;
  const oppStar =
    opponent.starPlayers[Math.floor(Math.random() * opponent.starPlayers.length)] ?? 'Opponent Forward';

  if (proPlayer.position === 'GK') {
    const reflexChance = Math.max(32, Math.min(70, Math.round(proPlayer.stats.dri * 0.63 + sharpBonus + dShift)));
    const rushChance = Math.max(30, Math.min(68, Math.round(proPlayer.stats.pac * 0.61 + sharpBonus + dShift)));
    const distChance = Math.max(34, Math.min(69, Math.round(proPlayer.stats.pas * 0.61 + sharpBonus + dShift)));

    return {
      id: `pro-hl-${minute}-${Math.random().toString(36).slice(2, 6)}`,
      minute,
      side: 'defense',
      involvesPro: true,
      title: `My Pro Moment · ${oppStar} 1v1`,
      description: `${oppStar} breaks through Barcelona's high line—every Camp Nou eye is on ${proPlayer.shortName}!`,
      actor: proPlayer,
      partner,
      choices: [
        {
          id: 'reflex-save',
          label: 'Hold Line & Reflex Dive',
          sublabel: `Reflexes ${proPlayer.stats.dri}`,
          statUsed: 'SAVE',
          successChance: reflexChance,
        },
        {
          id: 'sweeper-rush',
          label: 'Sweeper Rush to Close Angle',
          sublabel: `Speed ${proPlayer.stats.pac}`,
          statUsed: 'SAVE',
          successChance: rushChance,
        },
        {
          id: 'claim-launch',
          label: 'Smother & Launch Counter',
          sublabel: `Kicking ${proPlayer.stats.pas}`,
          statUsed: 'SAVE',
          successChance: distChance,
        },
      ],
    };
  }

  if (isDefenderOrGk && Math.random() < 0.62) {
    const tackleChance = Math.max(32, Math.min(70, Math.round(proPlayer.stats.def * 0.63 + sharpBonus + dShift)));
    const jockeyChance = Math.max(34, Math.min(69, Math.round((proPlayer.stats.pac + proPlayer.stats.def) * 0.32 + sharpBonus + dShift)));
    const interceptChance = Math.max(32, Math.min(69, Math.round((proPlayer.stats.phy + proPlayer.stats.def) * 0.32 + sharpBonus + dShift)));

    return {
      id: `pro-hl-${minute}-${Math.random().toString(36).slice(2, 6)}`,
      minute,
      side: 'defense',
      involvesPro: true,
      title: `My Pro Moment · Stop ${oppStar}`,
      description: `${oppStar} drives into space down Barcelona's flank—time for ${proPlayer.shortName} to step up!`,
      actor: proPlayer,
      partner,
      choices: [
        {
          id: 'clean-tackle',
          label: 'Timed Standing Tackle',
          sublabel: `DEF ${proPlayer.stats.def}`,
          statUsed: 'DEF',
          successChance: tackleChance,
        },
        {
          id: 'jockey-pace',
          label: 'Track Run & Force Wide',
          sublabel: `PAC ${proPlayer.stats.pac} / DEF ${proPlayer.stats.def}`,
          statUsed: 'DEF',
          successChance: jockeyChance,
        },
        {
          id: 'physical-shield',
          label: 'Shoulder Challenge & Clear',
          sublabel: `PHY ${proPlayer.stats.phy}`,
          statUsed: 'DEF',
          successChance: interceptChance,
        },
      ],
    };
  }

  const shoChance = Math.max(
    28,
    Math.min(68, Math.round(proPlayer.stats.sho * 0.61 + sharpBonus - (opponent.ovr - 78) + dShift))
  );
  const pasChance = Math.max(32, Math.min(70, Math.round(proPlayer.stats.pas * 0.63 + sharpBonus + dShift)));
  const driChance = Math.max(30, Math.min(69, Math.round(proPlayer.stats.dri * 0.61 + sharpBonus + dShift)));

  return {
    id: `pro-hl-${minute}-${Math.random().toString(36).slice(2, 6)}`,
    minute,
    side: 'attack',
    involvesPro: true,
    title: `My Pro Moment · Final Third Chance`,
    description: `${partner.shortName} threads a sharp pass into ${proPlayer.shortName} just outside ${opponent.name}'s box!`,
    actor: proPlayer,
    partner,
    choices: [
      {
        id: 'pro-shot',
        label: 'Strike Toward Far Corner',
        sublabel: `SHO ${proPlayer.stats.sho}`,
        statUsed: 'SHO',
        successChance: shoChance,
      },
      {
        id: 'pro-assist',
        label: `Slip Through-Ball to ${partner.shortName}`,
        sublabel: `PAS ${proPlayer.stats.pas}`,
        statUsed: 'PAS',
        successChance: pasChance,
      },
      {
        id: 'pro-dribble',
        label: 'Beat Marker 1v1 & Shoot',
        sublabel: `DRI ${proPlayer.stats.dri}`,
        statUsed: 'DRI',
        successChance: driChance,
      },
    ],
  };
}

export function generateWindowOffersForPro(proPlayer, proProfile, currentDate) {
  const m = Number(currentDate.split('-')[1] || 7);
  if (m !== 7 && m !== 8 && m !== 1) return [];

  const offers = [];
  const security = proProfile.jobSecurity;
  const ovr = proPlayer.ovr;

  // 1. Barcelona contract extension if security >= 60 or contract <= 2 yrs
  if (security >= 56 || proProfile.contractYears <= 2) {
    const newWageK = Math.max(proProfile.wageK + 12, Math.round((ovr - 62) * 4.5));
    const roleLabel = security >= 80 ? 'Key Starter' : security >= 58 ? 'Rotation' : 'Prospect';
    offers.push({
      id: `offer-barca-${currentDate.slice(0, 7)}`,
      type: 'RENEWAL',
      clubId: 'barca',
      clubName: 'FC Barcelona',
      clubShortCode: 'BAR',
      clubColor: '#004D98',
      headline: `Barça Contract Extension (${roleLabel})`,
      detail: `Hans-Dieter Flick & the board want to lock in your future at €${newWageK}K/wk for 4 years.`,
      wageK: newWageK,
      contractYears: 4,
      securityBoost: 6,
    });
  }

  // 2. Loan offer for guaranteed minutes if Prospect or Loan Listed
  if (security < 72 && !proProfile.onLoanAt) {
    const loanClub =
      ovr >= 74
        ? { id: 'girona', name: 'Girona FC', shortCode: 'GIR', color: '#E11D48', ovr: 77 }
        : { id: 'betis', name: 'Real Betis', shortCode: 'BET', color: '#059669', ovr: 77 };

    offers.push({
      id: `offer-loan-${loanClub.id}-${currentDate.slice(0, 7)}`,
      type: 'LOAN',
      clubId: loanClub.id,
      clubName: loanClub.name,
      clubShortCode: loanClub.shortCode,
      clubColor: loanClub.color,
      headline: `1-Season Loan Guarantee · ${loanClub.name}`,
      detail: `${loanClub.name} guarantee immediate starter minutes (+12% Manager Trust & +1 Skill Point bonus upon return).`,
      wageK: Math.max(proProfile.wageK, 22),
      contractYears: proProfile.contractYears,
      securityBoost: 12,
    });
  }

  // 3. Permanent European approach if OVR >= 74
  if (ovr >= 74) {
    const buyer =
      ovr >= 80
        ? { id: 'arsenal', name: 'Arsenal', shortCode: 'ARS', color: '#DC2626' }
        : { id: 'leverkusen', name: 'Bayer Leverkusen', shortCode: 'LEV', color: '#B91C1C' };

    const offerWage = Math.round((ovr - 58) * 5.2);
    offers.push({
      id: `offer-transfer-${buyer.id}-${currentDate.slice(0, 7)}`,
      type: 'TRANSFER',
      clubId: buyer.id,
      clubName: buyer.name,
      clubShortCode: buyer.shortCode,
      clubColor: buyer.color,
      headline: `Permanent Move · ${buyer.name}`,
      detail: `European offer guaranteeing Key Starter status at €${offerWage}K/wk on a 5-year deal.`,
      wageK: offerWage,
      contractYears: 5,
      securityBoost: 16,
    });
  }

  return offers;
}
