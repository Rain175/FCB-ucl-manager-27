import { PlayerCard, SquadRole, TransferMarketMeta } from '../types/game';

export const TRANSFER_TARGET_META: Record<string, TransferMarketMeta> = {
  'tm-nico-williams': {
    sellingClub: 'Athletic Club',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 175,
  },
  'tm-julian-alvarez': {
    sellingClub: 'Atlético Madrid',
    contractYearsLeft: 5,
    squadImportance: 'Crucial',
    currentWageK: 210,
  },
  'tm-haaland': {
    sellingClub: 'Manchester City',
    contractYearsLeft: 4,
    squadImportance: 'Crucial',
    currentWageK: 395,
  },
  'tm-musiala': {
    sellingClub: 'Bayern Munich',
    contractYearsLeft: 4,
    squadImportance: 'Crucial',
    currentWageK: 260,
  },
  'tm-wirtz': {
    sellingClub: 'Bayer Leverkusen',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 215,
  },
  'tm-rodri': {
    sellingClub: 'Manchester City',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 280,
  },
  'tm-saliba': {
    sellingClub: 'Arsenal',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 230,
  },
  'tm-theo': {
    sellingClub: 'AC Milan',
    contractYearsLeft: 2,
    squadImportance: 'Important',
    currentWageK: 165,
  },
  'tm-bastoni': {
    sellingClub: 'Inter Milan',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 185,
  },
  'tm-hakimi': {
    sellingClub: 'Paris Saint-Germain',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 245,
  },
  'tm-isak': {
    sellingClub: 'Newcastle United',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 195,
  },
  'tm-reijnders': {
    sellingClub: 'AC Milan',
    contractYearsLeft: 4,
    squadImportance: 'Important',
    currentWageK: 140,
  },
  'tm-diogo-costa': {
    sellingClub: 'FC Porto',
    contractYearsLeft: 2,
    squadImportance: 'Crucial',
    currentWageK: 120,
  },
  'tm-leao': {
    sellingClub: 'AC Milan',
    contractYearsLeft: 3,
    squadImportance: 'Crucial',
    currentWageK: 185,
  },
  'tm-grimaldo': {
    sellingClub: 'Bayer Leverkusen',
    contractYearsLeft: 2,
    squadImportance: 'Important',
    currentWageK: 145,
  },
  'tm-zubimendi': {
    sellingClub: 'Real Sociedad',
    contractYearsLeft: 3,
    squadImportance: 'Important',
    currentWageK: 145,
  },
};

export function getTargetMeta(player: PlayerCard): TransferMarketMeta {
  return (
    TRANSFER_TARGET_META[player.id] ?? {
      sellingClub: 'European Rival',
      contractYearsLeft: 3,
      squadImportance: player.ovr >= 87 ? 'Crucial' : 'Important',
      currentWageK: Math.max(90, (player.ovr - 74) * 14),
    }
  );
}

export function computeClubInitialAskingM(player: PlayerCard, meta: TransferMarketMeta): number {
  const ageMult = player.age <= 24 ? 1.12 : player.age >= 30 ? 0.9 : 1.0;
  const contractMult =
    meta.contractYearsLeft >= 4
      ? 1.1
      : meta.contractYearsLeft === 1
      ? 0.82
      : meta.contractYearsLeft === 2
      ? 0.94
      : 1.02;
  const importanceMult =
    meta.squadImportance === 'Crucial'
      ? 1.16
      : meta.squadImportance === 'Important'
      ? 1.06
      : 0.98;

  return Math.max(8, Math.round(player.marketValueM * ageMult * contractMult * importanceMult));
}

export function computeSwapPlayerCredit(swapPlayer: PlayerCard | null): number {
  if (!swapPlayer) return 0;
  return Math.max(5, Math.round(swapPlayer.marketValueM * 0.88));
}

export interface ClubOfferEvalResult {
  outcome: 'ACCEPTED' | 'COUNTER' | 'REJECTED' | 'WALKED_AWAY';
  nextAskingM: number;
  patienceDelta: number;
  message: string;
}

export function evaluateClubOffer(params: {
  player: PlayerCard;
  meta: TransferMarketMeta;
  cashOfferM: number;
  swapPlayer: PlayerCard | null;
  currentAskingM: number;
  minWalkFloorM: number;
  round: number;
  patience: number;
}): ClubOfferEvalResult {
  const {
    player,
    meta,
    cashOfferM,
    swapPlayer,
    currentAskingM,
    minWalkFloorM,
    round,
    patience,
  } = params;

  const swapCredit = computeSwapPlayerCredit(swapPlayer);
  const totalPackage = cashOfferM + swapCredit;

  // Accept if package meets or beats current asking price
  if (totalPackage >= currentAskingM) {
    return {
      outcome: 'ACCEPTED',
      nextAskingM: currentAskingM,
      patienceDelta: 0,
      message: `${meta.sellingClub}: "Agreed! Your package of €${cashOfferM.toFixed(
        1
      )}M${swapPlayer ? ` plus ${swapPlayer.shortName}` : ''} satisfies our valuation for ${
        player.shortName
      }. You may now discuss personal terms with his agent."`,
    };
  }

  // Insulting lowball triggers immediate walk-away or severe patience drop
  if (totalPackage < currentAskingM * 0.6) {
    return {
      outcome: 'WALKED_AWAY',
      nextAskingM: currentAskingM,
      patienceDelta: -100,
      message: `${meta.sellingClub}: "€${totalPackage.toFixed(
        1
      )}M for a ${meta.squadImportance.toLowerCase()} player with ${
        meta.contractYearsLeft
      } years on his contract? We are ending talks immediately."`,
    };
  }

  const nextPatience = patience - (totalPackage < currentAskingM * 0.8 ? 40 : 28);
  if (round >= 4 || nextPatience <= 0) {
    return {
      outcome: 'WALKED_AWAY',
      nextAskingM: currentAskingM,
      patienceDelta: -patience,
      message: `${meta.sellingClub}: "We have gone back and forth enough without meeting our floor. Negotiations are closed."`,
    };
  }

  // If close to minimum walk floor on round 2+, club may still accept if >= minWalkFloorM
  if (totalPackage >= minWalkFloorM && round >= 2) {
    return {
      outcome: 'ACCEPTED',
      nextAskingM: totalPackage,
      patienceDelta: 0,
      message: `${meta.sellingClub}: "It’s tight, especially with ${player.shortName}’s age (${player.age}) and importance to us, but we accept €${cashOfferM.toFixed(
        1
      )}M${swapPlayer ? ` + ${swapPlayer.shortName}` : ''}. Speak to the player."`,
    };
  }

  // Counter-offer moves halfway toward totalPackage, clamped above minWalkFloorM
  const midpoint = Math.round((currentAskingM + totalPackage) / 2);
  const nextAsking = Math.max(minWalkFloorM, Math.min(currentAskingM - 1, midpoint));

  if (totalPackage < currentAskingM * 0.78) {
    return {
      outcome: 'REJECTED',
      nextAskingM: nextAsking,
      patienceDelta: -36,
      message: `${meta.sellingClub}: "That’s well below value for a ${player.ovr}-rated ${player.position}. Bring at least €${nextAsking}M in total value or we walk."`,
    };
  }

  return {
    outcome: 'COUNTER',
    nextAskingM: nextAsking,
    patienceDelta: -25,
    message: `${meta.sellingClub}: "Getting closer. Factoring ${player.shortName}’s ${meta.contractYearsLeft}-year deal, we will settle for a total package of €${nextAsking}M${
      swapPlayer ? ` (your swap player covers €${swapCredit}M)` : ''
    }."`,
  };
}

export function getPlayerPreferredRole(
  player: PlayerCard,
  startingXI: PlayerCard[]
): { preferredRole: SquadRole; positionComparisonText: string } {
  const samePosStarters = startingXI.filter(
    (s) => s.position === player.position || s.secondaryPositions.includes(player.position)
  );
  const bestCurrentOvr =
    samePosStarters.length > 0 ? Math.max(...samePosStarters.map((s) => s.ovr)) : 80;

  if (player.ovr >= bestCurrentOvr) {
    return {
      preferredRole: 'Starter',
      positionComparisonText: `Clear upgrade or equal to your best ${player.position} (${bestCurrentOvr} OVR) — expects Starter minutes.`,
    };
  }
  if (player.ovr >= bestCurrentOvr - 3) {
    return {
      preferredRole: 'Rotation',
      positionComparisonText: `Competes closely with your ${player.position} (${bestCurrentOvr} OVR) — open to Rotation or Starter.`,
    };
  }
  return {
    preferredRole: 'Prospect',
    positionComparisonText: `Behind your ${player.position} starter (${bestCurrentOvr} OVR) — accepts Rotation or Prospect.`,
  };
}

export function computeBarcaPrestigeScore(
  teamOvr: number,
  morale: number,
  uclTitlesWon: number
): number {
  // Base 84 for FC Barcelona prestige + team strength + morale + titles
  return Math.min(99, Math.round(76 + (teamOvr - 82) * 1.4 + (morale - 70) * 0.15 + uclTitlesWon * 4));
}

export interface PlayerContractEvalResult {
  outcome: 'ACCEPTED' | 'ASK_MORE' | 'WALKED_AWAY';
  desiredWageK: number;
  desiredYears: number;
  desiredRole: SquadRole;
  message: string;
}

export function evaluatePlayerContract(params: {
  player: PlayerCard;
  meta: TransferMarketMeta;
  offeredWageK: number;
  offeredYears: number;
  offeredRole: SquadRole;
  prestigeScore: number;
  preferredRole: SquadRole;
  round: number;
  patience: number;
}): PlayerContractEvalResult {
  const {
    player,
    meta,
    offeredWageK,
    offeredYears,
    offeredRole,
    prestigeScore,
    preferredRole,
    round,
    patience,
  } = params;

  // High prestige slightly reduces wage demands by up to 8%
  const prestigeDiscount = prestigeScore >= 88 ? 0.94 : 0.98;
  const baseDemandWage = Math.round(meta.currentWageK * 1.12 * prestigeDiscount);

  // Role penalty if offered lower role than expected
  const roleRank: Record<SquadRole, number> = { Starter: 3, Rotation: 2, Prospect: 1 };
  const roleGap = roleRank[preferredRole] - roleRank[offeredRole];

  // If offered Prospect when wanting Starter -> huge wage premium needed or instant rejection
  const roleAdjustedDemand =
    roleGap >= 2
      ? Math.round(baseDemandWage * 1.45)
      : roleGap === 1
      ? Math.round(baseDemandWage * 1.18)
      : baseDemandWage;

  const desiredYears = player.age >= 29 ? 3 : 4;
  const yearPenalty = offeredYears < 2 || offeredYears > 5 ? 1.1 : 1.0;
  const finalRequiredWage = Math.round(roleAdjustedDemand * yearPenalty);

  if (roleGap >= 2 && offeredWageK < finalRequiredWage) {
    if (round >= 2 || patience <= 35) {
      return {
        outcome: 'WALKED_AWAY',
        desiredWageK: finalRequiredWage,
        desiredYears,
        desiredRole: preferredRole,
        message: `${player.shortName}’s Agent: "Being offered a Prospect role at Barcelona when he is a ${player.ovr}-rated star is disrespectful. Talks are off."`,
      };
    }
    return {
      outcome: 'ASK_MORE',
      desiredWageK: finalRequiredWage,
      desiredYears,
      desiredRole: preferredRole,
      message: `${player.shortName}’s Agent: "He loves Barcelona’s prestige (${prestigeScore}/99), but he refuses a Prospect role. Guarantee ${preferredRole} status and €${baseDemandWage}K/wk."`,
    };
  }

  if (offeredWageK >= finalRequiredWage) {
    return {
      outcome: 'ACCEPTED',
      desiredWageK: offeredWageK,
      desiredYears: offeredYears,
      desiredRole: offeredRole,
      message: `${player.shortName}: "Playing at Camp Nou under your project is a dream! I accept €${offeredWageK}K/wk on a ${offeredYears}-year ${offeredRole} deal."`,
    };
  }

  if (offeredWageK < finalRequiredWage * 0.64) {
    return {
      outcome: 'WALKED_AWAY',
      desiredWageK: finalRequiredWage,
      desiredYears,
      desiredRole: preferredRole,
      message: `${player.shortName}’s Agent: "€${offeredWageK}K/wk is far below his current €${meta.currentWageK}K/wk wages. We are walking away."`,
    };
  }

  const nextPatience = patience - 34;
  if (round >= 3 || nextPatience <= 0) {
    return {
      outcome: 'WALKED_AWAY',
      desiredWageK: finalRequiredWage,
      desiredYears,
      desiredRole: preferredRole,
      message: `${player.shortName}’s Agent: "We couldn’t bridge the gap on wages and playing time. ${player.shortName} is staying at ${meta.sellingClub}."`,
    };
  }

  return {
    outcome: 'ASK_MORE',
    desiredWageK: finalRequiredWage,
    desiredYears,
    desiredRole: preferredRole,
    message: `${player.shortName}’s Agent: "Barcelona’s prestige appeals to him, but he needs €${finalRequiredWage}K/wk on a ${desiredYears}-year ${preferredRole} contract to sign."`,
  };
}
