import { useEffect, useMemo, useState } from 'react';
import {
  BARCA_LEGENDS_POOL,
  INITIAL_BARCA_SQUAD,
  INITIAL_STARTING_XI_IDS,
  LA_MASIA_PACK_POOL,
  TRANSFER_MARKET_POOL,
  UCL_CLUBS,
  getPressScenario,
} from './data/players';
import {
  CareerState,
  CompetitionType,
  FcIqRole,
  FormationId,
  KnockoutRound,
  Mentality,
  NavTab,
  PlayerCard,
  PlayerForm,
  PlayerProgression,
  PressOption,
  SquadRole,
  TrainingFocus,
} from './types/game';
import {
  addDaysIso,
  buildAutoMonthTrainingSchedule,
  createCopaFinalCalendarFixture,
  createUclKnockoutCalendarFixture,
  daysBetweenIso,
  formatShortMonthDay,
  generateSeasonCalendar,
  getNextCalendarEvent,
  getSeasonLabel,
} from './utils/calendar';
import {
  FORMATIONS,
  calculateSquadMetrics,
  getDefaultRolesForFormation,
} from './utils/chemistry';
import {
  advanceRoundIfReady,
  createInitialLeaguePhase,
  createKnockoutBracketFromStandings,
  getRoundLabel,
  simulateAITiesForLeg,
  simulateLeagueMatchdayAI,
  sortLeagueStandings,
} from './utils/matchEngine';
import { soundFX } from './utils/sound';
import { TopNav } from './components/TopNav';
import { SquadBuilder } from './components/SquadBuilder';
import { TrainingHub } from './components/TrainingHub';
import { TransfersAndScouting } from './components/TransfersAndScouting';
import { TournamentBracket } from './components/TournamentBracket';
import { MatchdaySimulator } from './components/MatchdaySimulator';
import {
  CampaignOutcomeBanner,
  PressConferenceModal,
} from './components/PressConferenceModal';

const STORAGE_KEY = 'barca_ucl_manager_27_save_v1';

const ROUND_ORDER_VALUE: Record<KnockoutRound, number> = {
  R16: 1,
  QF: 2,
  SF: 3,
  FINAL: 4,
};

function defaultPlayerProgression(): PlayerProgression {
  return {
    fitness: 95,
    sharpness: 75,
    devXp: 0,
    ovrBonus: 0,
    form: 'Steady',
    wageK: 160,
    contractYears: 4,
    squadRole: 'Rotation',
  };
}

function buildInitialProgression(
  roster: PlayerCard[],
  existing?: Record<string, PlayerProgression>
): Record<string, PlayerProgression> {
  const map: Record<string, PlayerProgression> = {};
  roster.forEach((p) => {
    map[p.id] = existing?.[p.id] ?? defaultPlayerProgression();
  });
  return map;
}

function buildInitialCareerState(): CareerState {
  const seasonStartYear = 2026;
  const { standings, schedule } = createInitialLeaguePhase();
  const formationId: FormationId = '4-3-3-holding';
  const calendarFixtures = generateSeasonCalendar(seasonStartYear, schedule);
  const initialDate = `${seasonStartYear}-07-01`;
  const initialTrainingSchedule = buildAutoMonthTrainingSchedule(
    seasonStartYear,
    7,
    initialDate,
    calendarFixtures,
    {}
  );

  return {
    clubRoster: INITIAL_BARCA_SQUAD,
    startingXIIds: INITIAL_STARTING_XI_IDS,
    formationId,
    slotRoles: getDefaultRolesForFormation(formationId),
    progression: buildInitialProgression(INITIAL_BARCA_SQUAD),
    trainingCompletedThisWeek: false,
    lastTrainingReport: null,
    mentality: 'tiki-taka',
    activeBoostIds: ['boost-camp-nou'],
    transferBudgetM: 120,
    uclPoints: 200,
    morale: 76,
    boardConfidence: 78,
    seasonStartYear,
    currentDate: initialDate,
    calendarFixtures,
    trainingSchedule: initialTrainingSchedule,
    laLigaPlayed: 0,
    laLigaWon: 0,
    laLigaDrawn: 0,
    laLigaLost: 0,
    laLigaPoints: 0,
    cupEliminated: false,
    cupsWon: 0,
    uclTitlesWon: 0,
    negotiationWalkAways: {},
    campaignPhase: 'LEAGUE_PHASE',
    currentMatchday: 1,
    leagueStandings: standings,
    leagueSchedule: schedule,
    currentRound: 'R16',
    bracketTies: [],
    activeTieId: null,
    pendingPressScenario: null,
    campaignStatus: 'ACTIVE',
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsScored: 0,
    goalsConceded: 0,
    skillStats: {
      maxChemistryReached: 28,
      maxGoalsInMatch: 0,
      cleanSheets: 0,
      highPossessionWins: 0,
      penaltyWins: 0,
      highestRoundReached: 'R16',
    },
    muted: false,
  };
}

function loadCareerState(): CareerState {
  if (typeof window === 'undefined') return buildInitialCareerState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialCareerState();
    const parsed = JSON.parse(raw) as Partial<CareerState>;
    if (!parsed.clubRoster || !parsed.startingXIIds || parsed.startingXIIds.length !== 11) {
      return buildInitialCareerState();
    }
    const base = buildInitialCareerState();
    const catalogMap = new Map<string, PlayerCard>();
    [
      ...INITIAL_BARCA_SQUAD,
      ...LA_MASIA_PACK_POOL,
      ...BARCA_LEGENDS_POOL,
      ...TRANSFER_MARKET_POOL,
    ].forEach((p) => catalogMap.set(p.id, p));

    const syncedRoster = parsed.clubRoster
      .filter((p) => p.id !== 'barca-inigo')
      .map((p) => catalogMap.get(p.id) ?? p);

    if (!syncedRoster.some((p) => p.id === 'barca-joan-garcia')) {
      const joan = catalogMap.get('barca-joan-garcia');
      if (joan) syncedRoster.unshift(joan);
    }

    const syncedRosterIds = new Set(syncedRoster.map((p) => p.id));
    const syncedXI = parsed.startingXIIds.map((id, idx) =>
      syncedRosterIds.has(id) ? id : INITIAL_STARTING_XI_IDS[idx]
    );

    const formationId: FormationId =
      parsed.formationId && FORMATIONS[parsed.formationId]
        ? parsed.formationId
        : base.formationId;
    const slotRoles =
      parsed.slotRoles && parsed.slotRoles.length === 11
        ? parsed.slotRoles
        : getDefaultRolesForFormation(formationId);

    const hasValidLeague =
      Array.isArray(parsed.leagueStandings) &&
      parsed.leagueStandings.length === 20 &&
      Array.isArray(parsed.leagueSchedule) &&
      parsed.leagueSchedule.length === 8;

    const leaguePhaseData = hasValidLeague
      ? {
          campaignPhase: parsed.campaignPhase ?? ('LEAGUE_PHASE' as const),
          currentMatchday: parsed.currentMatchday ?? 1,
          leagueStandings: parsed.leagueStandings!,
          leagueSchedule: parsed.leagueSchedule!,
        }
      : {
          campaignPhase: 'LEAGUE_PHASE' as const,
          currentMatchday: 1,
          leagueStandings: base.leagueStandings,
          leagueSchedule: base.leagueSchedule,
        };

    const seasonStartYear = parsed.seasonStartYear ?? 2026;
    const currentDate = parsed.currentDate ?? `${seasonStartYear}-07-01`;
    const calendarFixtures =
      Array.isArray(parsed.calendarFixtures) && parsed.calendarFixtures.length > 0
        ? parsed.calendarFixtures
        : generateSeasonCalendar(seasonStartYear, leaguePhaseData.leagueSchedule);

    return {
      ...base,
      ...parsed,
      ...leaguePhaseData,
      seasonStartYear,
      currentDate,
      calendarFixtures,
      trainingSchedule: parsed.trainingSchedule ?? {},
      laLigaPlayed: parsed.laLigaPlayed ?? 0,
      laLigaWon: parsed.laLigaWon ?? 0,
      laLigaDrawn: parsed.laLigaDrawn ?? 0,
      laLigaLost: parsed.laLigaLost ?? 0,
      laLigaPoints: parsed.laLigaPoints ?? 0,
      cupEliminated: parsed.cupEliminated ?? false,
      cupsWon: parsed.cupsWon ?? 0,
      uclTitlesWon: parsed.uclTitlesWon ?? 0,
      negotiationWalkAways: parsed.negotiationWalkAways ?? {},
      clubRoster: syncedRoster,
      startingXIIds: syncedXI,
      formationId,
      slotRoles,
      progression: buildInitialProgression(syncedRoster, parsed.progression),
      trainingCompletedThisWeek: parsed.trainingCompletedThisWeek ?? false,
      lastTrainingReport: parsed.lastTrainingReport ?? null,
      skillStats: {
        ...base.skillStats,
        ...(parsed.skillStats ?? {}),
      },
    };
  } catch {
    return buildInitialCareerState();
  }
}

export default function App() {
  const [career, setCareer] = useState<CareerState>(() => loadCareerState());
  const [activeTab, setActiveTab] = useState<NavTab>('squad');
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);

  // Auto-persist career state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(career));
    } catch {
      // Ignore quota errors
    }
  }, [career]);

  const rosterMap = useMemo(() => {
    const map = new Map<string, PlayerCard>();
    career.clubRoster.forEach((p) => map.set(p.id, p));
    return map;
  }, [career.clubRoster]);

  const startingXI = useMemo(() => {
    return career.startingXIIds
      .map((id) => rosterMap.get(id))
      .filter((p): p is PlayerCard => Boolean(p));
  }, [career.startingXIIds, rosterMap]);

  const benchPlayers = useMemo(() => {
    const xiSet = new Set(career.startingXIIds);
    return career.clubRoster
      .filter((p) => !xiSet.has(p.id))
      .sort(
        (a, b) =>
          b.ovr +
          (career.progression[b.id]?.ovrBonus ?? 0) -
          (a.ovr + (career.progression[a.id]?.ovrBonus ?? 0))
      );
  }, [career.clubRoster, career.startingXIIds, career.progression]);

  const metrics = useMemo(
    () =>
      calculateSquadMetrics(
        startingXI,
        career.activeBoostIds,
        career.formationId,
        career.slotRoles,
        career.progression
      ),
    [
      startingXI,
      career.activeBoostIds,
      career.formationId,
      career.slotRoles,
      career.progression,
    ]
  );

  // Track peak chemistry reached
  useEffect(() => {
    if (metrics.totalChemistry > career.skillStats.maxChemistryReached) {
      setCareer((prev) => ({
        ...prev,
        skillStats: {
          ...prev.skillStats,
          maxChemistryReached: Math.max(
            prev.skillStats.maxChemistryReached,
            metrics.totalChemistry
          ),
        },
      }));
    }
  }, [metrics.totalChemistry, career.skillStats.maxChemistryReached]);

  const nextCalendarFixture = useMemo(() => {
    const unplayed = career.calendarFixtures
      .filter((f) => !f.played)
      .sort((a, b) => a.date.localeCompare(b.date));
    return unplayed[0] ?? null;
  }, [career.calendarFixtures]);

  const activeTie = useMemo(
    () => career.bracketTies.find((t) => t.id === career.activeTieId) ?? null,
    [career.bracketTies, career.activeTieId]
  );

  const currentStageLabel = `${getSeasonLabel(career.seasonStartYear)} · ${
    career.campaignPhase === 'LEAGUE_PHASE'
      ? `UCL League Phase MD ${career.currentMatchday}/8`
      : `UCL ${getRoundLabel(career.currentRound)}`
  }`;

  const handleSelectTab = (tab: NavTab) => {
    soundFX.click(career.muted);
    setActiveTab(tab);
  };

  const executeTrainingStep = (
    roster: PlayerCard[],
    progression: Record<string, PlayerProgression>,
    morale: number,
    focus: TrainingFocus
  ): {
    nextProg: Record<string, PlayerProgression>;
    nextMorale: number;
    breakthroughs: string[];
  } => {
    const nextProg: Record<string, PlayerProgression> = {};
    const breakthroughs: string[] = [];

    roster.forEach((p) => {
      const cur = progression[p.id] ?? defaultPlayerProgression();
      let fitness = cur.fitness;
      let sharpness = cur.sharpness;
      let devXp = cur.devXp;
      let ovrBonus = cur.ovrBonus;

      if (focus === 'sharpness') {
        sharpness = Math.min(100, sharpness + 3);
        devXp += 3;
        fitness = Math.max(40, fitness - 5);
      } else if (focus === 'tactical') {
        sharpness = Math.min(100, sharpness + 2);
        devXp += 3;
        fitness = Math.max(40, fitness - 4);
      } else if (focus === 'recovery') {
        fitness = Math.min(100, fitness + 9);
        sharpness = Math.max(40, sharpness - 2);
      } else if (focus === 'youth') {
        devXp += p.age <= 23 ? 6 : 2;
        sharpness = Math.min(100, sharpness + 2);
        fitness = Math.max(40, fitness - 4);
      }

      while (devXp >= 100 && p.ovr + ovrBonus < 99) {
        devXp -= 100;
        ovrBonus += 1;
        breakthroughs.push(p.shortName);
      }

      nextProg[p.id] = {
        ...cur,
        fitness,
        sharpness,
        devXp,
        ovrBonus,
      };
    });

    const nextMorale =
      focus === 'tactical' ? Math.min(92, Math.max(morale, morale + 1)) : morale;
    return { nextProg, nextMorale, breakthroughs };
  };

  const applyDateAdvance = (prev: CareerState, targetDate: string): CareerState => {
    const daysPassed = Math.max(1, daysBetweenIso(prev.currentDate, targetDate));
    let nextProg: Record<string, PlayerProgression> = {};
    prev.clubRoster.forEach((p) => {
      const cur = prev.progression[p.id] ?? defaultPlayerProgression();
      nextProg[p.id] = {
        ...cur,
        fitness: Math.min(100, cur.fitness + Math.min(10, daysPassed)),
      };
    });

    let nextMorale = prev.morale;
    const nextSchedule = { ...prev.trainingSchedule };
    const executedSessions: string[] = [];
    const allBreakthroughs: string[] = [];

    for (let i = 0; i < daysPassed; i++) {
      const checkDate = addDaysIso(prev.currentDate, i);
      const scheduledFocus = nextSchedule[checkDate];
      if (scheduledFocus) {
        const res = executeTrainingStep(prev.clubRoster, nextProg, nextMorale, scheduledFocus);
        nextProg = res.nextProg;
        nextMorale = res.nextMorale;
        allBreakthroughs.push(...res.breakthroughs);
        executedSessions.push(`${formatShortMonthDay(checkDate)} (${scheduledFocus})`);
        delete nextSchedule[checkDate];
      }
    }

    let report = prev.lastTrainingReport;
    if (executedSessions.length > 0) {
      const uniqueGrowth = Array.from(new Set(allBreakthroughs));
      const growthText =
        uniqueGrowth.length > 0 ? ` +1 OVR Growth: ${uniqueGrowth.join(', ')}!` : '';
      report = `Completed ${executedSessions.length} scheduled training session${
        executedSessions.length > 1 ? 's' : ''
      } (${executedSessions.slice(0, 4).join(', ')}${
        executedSessions.length > 4 ? '…' : ''
      }).${growthText}`;
    }

    return {
      ...prev,
      currentDate: targetDate,
      progression: nextProg,
      morale: nextMorale,
      trainingSchedule: nextSchedule,
      lastTrainingReport: report,
      trainingCompletedThisWeek: daysPassed >= 4 ? false : prev.trainingCompletedThisWeek,
    };
  };

  const handleAdvanceCalendar = () => {
    soundFX.click(career.muted);
    const nextEvent = getNextCalendarEvent(
      career.currentDate,
      career.calendarFixtures,
      career.seasonStartYear
    );

    if (nextEvent.type === 'MATCH_TODAY') {
      setActiveTab('matchday');
      return;
    }

    if (nextEvent.type === 'SEASON_END' && career.currentDate >= `${career.seasonStartYear + 1}-06-30`) {
      handleStartNewSeason();
      return;
    }

    setCareer((prev) => applyDateAdvance(prev, nextEvent.targetDate));
    if (nextEvent.type === 'NEXT_MATCH') {
      setActiveTab('matchday');
    }
  };

  const handleAdvanceOneDay = () => {
    soundFX.click(career.muted);
    const seasonEndDate = `${career.seasonStartYear + 1}-06-30`;
    if (career.currentDate >= seasonEndDate) {
      handleStartNewSeason();
      return;
    }
    setCareer((prev) => {
      const nextDate = addDaysIso(prev.currentDate, 1);
      const updated = applyDateAdvance(prev, nextDate);
      const dayOfMonth = Number(nextDate.split('-')[2] || 1);
      return {
        ...updated,
        trainingCompletedThisWeek:
          dayOfMonth % 7 === 1 ? false : prev.trainingCompletedThisWeek,
      };
    });
  };

  const handleAdvanceToDate = (requestedDate: string) => {
    soundFX.click(career.muted);
    if (requestedDate <= career.currentDate) return;
    const seasonEndDate = `${career.seasonStartYear + 1}-06-30`;
    const clampedTarget = requestedDate > seasonEndDate ? seasonEndDate : requestedDate;

    // Never jump past an unplayed matchday
    const unplayedMatch = career.calendarFixtures
      .filter((f) => !f.played)
      .sort((a, b) => a.date.localeCompare(b.date))[0];

    if (unplayedMatch && unplayedMatch.date <= clampedTarget) {
      if (unplayedMatch.date <= career.currentDate) {
        setActiveTab('matchday');
        return;
      }
      setCareer((prev) => applyDateAdvance(prev, unplayedMatch.date));
      setActiveTab('matchday');
      return;
    }

    setCareer((prev) => applyDateAdvance(prev, clampedTarget));
  };

  const handleAdvanceToNextMatch = () => {
    soundFX.click(career.muted);
    if (!nextCalendarFixture) return;
    setCareer((prev) => applyDateAdvance(prev, nextCalendarFixture.date));
    setActiveTab('matchday');
  };

  const handleSetTrainingForDate = (dateStr: string, focus: TrainingFocus | null) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      if (dateStr < prev.currentDate) return prev;
      if (prev.calendarFixtures.some((f) => f.date === dateStr && !f.played)) return prev;
      const nextSchedule = { ...prev.trainingSchedule };
      if (focus === null) {
        delete nextSchedule[dateStr];
      } else {
        nextSchedule[dateStr] = focus;
      }
      return {
        ...prev,
        trainingSchedule: nextSchedule,
      };
    });
  };

  const handleAutoScheduleMonth = (year: number, month: number) => {
    soundFX.click(career.muted);
    setCareer((prev) => ({
      ...prev,
      trainingSchedule: buildAutoMonthTrainingSchedule(
        year,
        month,
        prev.currentDate,
        prev.calendarFixtures,
        prev.trainingSchedule
      ),
    }));
  };

  const handleClearMonthTraining = (year: number, month: number) => {
    soundFX.click(career.muted);
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    setCareer((prev) => {
      const nextSchedule: Record<string, TrainingFocus> = {};
      Object.entries(prev.trainingSchedule).forEach(([d, f]) => {
        if (!d.startsWith(prefix)) nextSchedule[d] = f;
      });
      return {
        ...prev,
        trainingSchedule: nextSchedule,
      };
    });
  };

  const handleStartNewSeason = () => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      const nextStartYear = prev.seasonStartYear + 1;
      const { standings, schedule } = createInitialLeaguePhase();
      const nextCalendar = generateSeasonCalendar(nextStartYear, schedule);
      const nextStartDate = `${nextStartYear}-07-01`;

      const agedRoster = prev.clubRoster.map((p) => ({
        ...p,
        age: p.age + 1,
      }));

      const resetProgression: Record<string, PlayerProgression> = {};
      agedRoster.forEach((p) => {
        const cur = prev.progression[p.id] ?? defaultPlayerProgression();
        resetProgression[p.id] = {
          ...cur,
          fitness: 96,
          sharpness: 75,
          contractYears: Math.max(1, (cur.contractYears ?? 4) - 1),
          form: 'Steady',
        };
      });

      return {
        ...prev,
        clubRoster: agedRoster,
        progression: resetProgression,
        seasonStartYear: nextStartYear,
        currentDate: nextStartDate,
        calendarFixtures: nextCalendar,
        trainingSchedule: buildAutoMonthTrainingSchedule(
          nextStartYear,
          7,
          nextStartDate,
          nextCalendar,
          {}
        ),
        transferBudgetM: Number((prev.transferBudgetM + 45).toFixed(1)),
        trainingCompletedThisWeek: false,
        lastTrainingReport: `Welcome to the ${getSeasonLabel(
          nextStartYear
        )} season! Board added €45.0M to your transfer budget and the Summer Transfer Window is open.`,
        laLigaPlayed: 0,
        laLigaWon: 0,
        laLigaDrawn: 0,
        laLigaLost: 0,
        laLigaPoints: 0,
        cupEliminated: false,
        negotiationWalkAways: {},
        campaignPhase: 'LEAGUE_PHASE',
        currentMatchday: 1,
        leagueStandings: standings,
        leagueSchedule: schedule,
        currentRound: 'R16',
        bracketTies: [],
        activeTieId: null,
        campaignStatus: 'ACTIVE',
      };
    });
    setShowOutcomeModal(false);
    setActiveTab('bracket');
  };

  const handleSwapSlotWithPlayer = (slotIndex: number, targetPlayerId: string) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      const nextXI = [...prev.startingXIIds];
      const existingSlotIdx = nextXI.indexOf(targetPlayerId);
      if (existingSlotIdx !== -1) {
        const temp = nextXI[slotIndex];
        nextXI[slotIndex] = targetPlayerId;
        nextXI[existingSlotIdx] = temp;
      } else {
        nextXI[slotIndex] = targetPlayerId;
      }
      return { ...prev, startingXIIds: nextXI };
    });
  };

  const handleSwapPitchSlots = (slotA: number, slotB: number) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      const nextXI = [...prev.startingXIIds];
      const temp = nextXI[slotA];
      nextXI[slotA] = nextXI[slotB];
      nextXI[slotB] = temp;
      return { ...prev, startingXIIds: nextXI };
    });
  };

  const handleChangeFormation = (formationId: FormationId) => {
    soundFX.click(career.muted);
    setCareer((prev) => ({
      ...prev,
      formationId,
      slotRoles: getDefaultRolesForFormation(formationId),
    }));
  };

  const handleChangeSlotRole = (slotIndex: number, role: FcIqRole) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      const nextRoles = [...prev.slotRoles];
      nextRoles[slotIndex] = role;
      return { ...prev, slotRoles: nextRoles };
    });
  };

  const handleChangeMentality = (mentality: Mentality) => {
    soundFX.click(career.muted);
    setCareer((prev) => ({ ...prev, mentality }));
  };

  const handleToggleBoost = (boostId: string) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      const exists = prev.activeBoostIds.includes(boostId);
      if (exists) {
        return {
          ...prev,
          activeBoostIds: prev.activeBoostIds.filter((id) => id !== boostId),
        };
      }
      if (prev.activeBoostIds.length >= 2) return prev;
      return {
        ...prev,
        activeBoostIds: [...prev.activeBoostIds, boostId],
      };
    });
  };

  const handleRunTraining = (focus: TrainingFocus) => {
    soundFX.click(career.muted);
    setCareer((prev) => {
      if (prev.trainingCompletedThisWeek) return prev;

      const { nextProg, nextMorale, breakthroughs } = executeTrainingStep(
        prev.clubRoster,
        prev.progression,
        prev.morale,
        focus
      );

      const avgFit = Math.round(
        prev.clubRoster.reduce((sum, p) => sum + nextProg[p.id].fitness, 0) /
          Math.max(1, prev.clubRoster.length)
      );
      const avgSharp = Math.round(
        prev.clubRoster.reduce((sum, p) => sum + nextProg[p.id].sharpness, 0) /
          Math.max(1, prev.clubRoster.length)
      );

      const focusLabelMap: Record<TrainingFocus, string> = {
        sharpness: 'Sharpness & Finishing Drills',
        tactical: 'FC IQ Tactical Pressing',
        recovery: 'Recovery & Active Rest',
        youth: 'La Masia Youth Accelerator',
      };

      const breakthroughMsg =
        breakthroughs.length > 0
          ? ` OVR Growth (+1 OVR): ${breakthroughs.join(', ')}!`
          : '';

      const nextSchedule = { ...prev.trainingSchedule };
      delete nextSchedule[prev.currentDate];

      return {
        ...prev,
        progression: nextProg,
        morale: nextMorale,
        trainingSchedule: nextSchedule,
        trainingCompletedThisWeek: true,
        lastTrainingReport: `Completed ${focusLabelMap[focus]}. Squad Avg Fitness ${avgFit}% · Avg Sharpness ${avgSharp}.${breakthroughMsg}`,
      };
    });
  };

  const handleUnlockSkillPlayer = (player: PlayerCard, costPoints: number) => {
    if (player.rarity === 'legend') {
      soundFX.legendReveal(career.muted);
    } else {
      soundFX.transfer(career.muted);
    }
    setCareer((prev) => {
      if (prev.uclPoints < costPoints) return prev;
      if (prev.clubRoster.some((p) => p.id === player.id)) return prev;
      return {
        ...prev,
        clubRoster: [...prev.clubRoster, player],
        progression: {
          ...prev.progression,
          [player.id]: {
            fitness: 96,
            sharpness: 78,
            devXp: 0,
            ovrBonus: 0,
            form: 'Good',
            wageK: 140,
            contractYears: 4,
            squadRole: 'Rotation',
          },
        },
        uclPoints: Math.max(0, prev.uclPoints - costPoints),
      };
    });
  };

  const handleCompleteNegotiatedTransfer = (deal: {
    player: PlayerCard;
    cashFeeM: number;
    swapPlayerId: string | null;
    wageK: number;
    contractYears: number;
    squadRole: SquadRole;
  }) => {
    soundFX.transfer(career.muted);
    setCareer((prev) => {
      if (prev.transferBudgetM < deal.cashFeeM) return prev;
      if (prev.clubRoster.some((p) => p.id === deal.player.id)) return prev;

      const filteredRoster = deal.swapPlayerId
        ? prev.clubRoster.filter((p) => p.id !== deal.swapPlayerId)
        : prev.clubRoster;

      const nextProgression = { ...prev.progression };
      if (deal.swapPlayerId) {
        delete nextProgression[deal.swapPlayerId];
      }
      nextProgression[deal.player.id] = {
        fitness: 96,
        sharpness: 78,
        devXp: 0,
        ovrBonus: 0,
        form: 'Good',
        wageK: deal.wageK,
        contractYears: deal.contractYears,
        squadRole: deal.squadRole,
      };

      return {
        ...prev,
        clubRoster: [...filteredRoster, deal.player],
        progression: nextProgression,
        transferBudgetM: Number((prev.transferBudgetM - deal.cashFeeM).toFixed(1)),
      };
    });
  };

  const handleNegotiationWalkAway = (playerId: string) => {
    setCareer((prev) => {
      const [y, m] = prev.currentDate.split('-').map(Number);
      const blockedUntil =
        m === 7 || m === 8 ? `${y + 1}-01-01` : `${y}-07-01`;
      return {
        ...prev,
        negotiationWalkAways: {
          ...prev.negotiationWalkAways,
          [playerId]: blockedUntil,
        },
      };
    });
  };

  const handleSellClubPlayer = (playerId: string, refundM: number) => {
    soundFX.transfer(career.muted);
    setCareer((prev) => {
      if (prev.startingXIIds.includes(playerId)) return prev;
      const nextProg = { ...prev.progression };
      delete nextProg[playerId];
      return {
        ...prev,
        clubRoster: prev.clubRoster.filter((p) => p.id !== playerId),
        progression: nextProg,
        transferBudgetM: Number((prev.transferBudgetM + refundM).toFixed(1)),
      };
    });
  };

  const handleMatchFinished = (result: {
    fixtureId: string;
    competition: CompetitionType;
    mode: 'league' | 'knockout' | 'domestic';
    matchday?: number;
    tieId?: string;
    legNumber?: 1 | 2;
    barcaGoals: number;
    opponentGoals: number;
    possession: number;
    decidedByPenalties: boolean;
    penaltySummary?: string;
    barcaWonTie?: boolean;
    playedPlayerIds: string[];
    finalStaminaMap: Record<string, number>;
  }) => {
    setCareer((prev) => {
      const wonMatch =
        result.barcaGoals > result.opponentGoals ||
        (result.decidedByPenalties && Boolean(result.barcaWonTie));
      const drewMatch =
        result.barcaGoals === result.opponentGoals && !result.decidedByPenalties;
      const cleanSheet = result.opponentGoals === 0;
      const highPossessionWin = wonMatch && result.possession >= 56;
      const penaltyWin = result.decidedByPenalties && Boolean(result.barcaWonTie);

      // Persistent player progression updates
      const playedSet = new Set(result.playedPlayerIds);
      const nextProgression: Record<string, PlayerProgression> = {};
      const matchBreakthroughs: string[] = [];

      prev.clubRoster.forEach((p) => {
        const cur = prev.progression[p.id] ?? defaultPlayerProgression();
        let fitness = cur.fitness;
        let sharpness = cur.sharpness;
        let devXp = cur.devXp;
        let ovrBonus = cur.ovrBonus;
        let form: PlayerForm = cur.form;

        if (playedSet.has(p.id)) {
          const endStam = result.finalStaminaMap[p.id] ?? Math.max(40, cur.fitness - 24);
          fitness = Math.max(48, Math.min(98, Math.round(endStam + 14)));
          sharpness = Math.min(100, cur.sharpness + 4);
          const xpGain = wonMatch ? (p.age <= 23 ? 10 : 5) : p.age <= 23 ? 6 : 3;
          devXp += xpGain;
          form =
            wonMatch && result.barcaGoals >= 2
              ? 'On Fire'
              : wonMatch || drewMatch
              ? 'Good'
              : 'Steady';
        } else {
          fitness = Math.min(100, cur.fitness + 10);
          sharpness = Math.max(45, cur.sharpness - 2);
          devXp += p.age <= 23 ? 3 : 1;
          form = wonMatch ? 'Good' : cur.form;
        }

        while (devXp >= 100 && p.ovr + ovrBonus < 99) {
          devXp -= 100;
          ovrBonus += 1;
          matchBreakthroughs.push(p.shortName);
        }

        nextProgression[p.id] = {
          ...cur,
          fitness,
          sharpness,
          devXp,
          ovrBonus,
          form,
        };
      });

      const matchGrowthNotice =
        matchBreakthroughs.length > 0
          ? `Matchday OVR Breakthrough (+1 OVR): ${matchBreakthroughs.join(', ')}!`
          : null;

      let rewardPoints = 70;
      let rewardBudget = 0;
      if (wonMatch) {
        rewardPoints += 75;
        rewardBudget += 6;
      } else if (drewMatch) {
        rewardPoints += 30;
        rewardBudget += 2;
      }
      if (cleanSheet) {
        rewardPoints += 40;
        rewardBudget += 3;
      }

      // Mark fixture played in calendarFixtures
      let updatedCalendar = prev.calendarFixtures.map((f) =>
        f.id === result.fixtureId
          ? {
              ...f,
              played: true,
              barcaGoals: result.barcaGoals,
              oppGoals: result.opponentGoals,
              decidedByPenalties: result.decidedByPenalties,
              penaltySummary: result.penaltySummary,
              barcaWonMatch: wonMatch,
            }
          : f
      );

      const playedFixture = prev.calendarFixtures.find((f) => f.id === result.fixtureId);
      const opponentName = playedFixture?.opponentName ?? 'Opponent';

      // MODE A: DOMESTIC (LA LIGA / COPA DEL REY / SUPERCOPA)
      if (result.mode === 'domestic') {
        let laLigaPlayed = prev.laLigaPlayed;
        let laLigaWon = prev.laLigaWon;
        let laLigaDrawn = prev.laLigaDrawn;
        let laLigaLost = prev.laLigaLost;
        let laLigaPoints = prev.laLigaPoints;
        let cupEliminated = prev.cupEliminated;
        let cupsWon = prev.cupsWon;

        if (result.competition === 'LA_LIGA') {
          laLigaPlayed += 1;
          if (wonMatch) {
            laLigaWon += 1;
            laLigaPoints += 3;
          } else if (drewMatch) {
            laLigaDrawn += 1;
            laLigaPoints += 1;
          } else {
            laLigaLost += 1;
          }
        } else if (result.competition === 'SUPERCOPA') {
          if (wonMatch) {
            cupsWon += 1;
            rewardBudget += 8;
            rewardPoints += 100;
          }
        } else if (result.competition === 'COPA_DEL_REY') {
          const isCopaSf = playedFixture?.roundLabel.includes('Semi-Final');
          const isCopaFinal = playedFixture?.roundLabel.includes('Final') && !isCopaSf;
          if (wonMatch) {
            if (isCopaSf) {
              updatedCalendar = [
                ...updatedCalendar,
                createCopaFinalCalendarFixture(prev.seasonStartYear),
              ].sort((a, b) => a.date.localeCompare(b.date));
            } else if (isCopaFinal) {
              cupsWon += 1;
              rewardBudget += 12;
              rewardPoints += 140;
            }
          } else {
            cupEliminated = true;
            // Remove remaining Copa del Rey unplayed fixtures
            updatedCalendar = updatedCalendar.filter(
              (f) => f.competition !== 'COPA_DEL_REY' || f.played
            );
          }
        }

        const scenario = getPressScenario(wonMatch, drewMatch, opponentName, false, false);

        return {
          ...prev,
          progression: nextProgression,
          trainingCompletedThisWeek: false,
          lastTrainingReport: matchGrowthNotice,
          calendarFixtures: updatedCalendar,
          laLigaPlayed,
          laLigaWon,
          laLigaDrawn,
          laLigaLost,
          laLigaPoints,
          cupEliminated,
          cupsWon,
          uclPoints: prev.uclPoints + rewardPoints,
          transferBudgetM: Number((prev.transferBudgetM + rewardBudget).toFixed(1)),
          matchesPlayed: prev.matchesPlayed + 1,
          wins: prev.wins + (wonMatch ? 1 : 0),
          draws: prev.draws + (drewMatch ? 1 : 0),
          losses: prev.losses + (!wonMatch && !drewMatch ? 1 : 0),
          goalsScored: prev.goalsScored + result.barcaGoals,
          goalsConceded: prev.goalsConceded + result.opponentGoals,
          skillStats: {
            ...prev.skillStats,
            maxGoalsInMatch: Math.max(prev.skillStats.maxGoalsInMatch, result.barcaGoals),
            cleanSheets: prev.skillStats.cleanSheets + (cleanSheet ? 1 : 0),
            highPossessionWins: prev.skillStats.highPossessionWins + (highPossessionWin ? 1 : 0),
            penaltyWins: prev.skillStats.penaltyWins + (penaltyWin ? 1 : 0),
          },
          pendingPressScenario: scenario,
        };
      }

      // MODE B: UCL LEAGUE PHASE (8 MATCHDAYS)
      if (result.mode === 'league' && result.matchday !== undefined) {
        const fixture = prev.leagueSchedule.find((m) => m.matchday === result.matchday);
        if (!fixture) return prev;

        const updatedSchedule = prev.leagueSchedule.map((m) =>
          m.matchday === result.matchday
            ? {
                ...m,
                played: true,
                barcaGoals: result.barcaGoals,
                oppGoals: result.opponentGoals,
              }
            : m
        );

        const updatedStandings = simulateLeagueMatchdayAI(
          prev.leagueStandings,
          'barca',
          fixture.opponentId,
          fixture.isHome,
          result.barcaGoals,
          result.opponentGoals
        );

        let nextCampaignPhase = prev.campaignPhase;
        let nextMatchday = prev.currentMatchday;
        let nextTies = prev.bracketTies;
        let nextActiveTieId = prev.activeTieId;
        let nextCampaignStatus = prev.campaignStatus;
        const nextRound = prev.currentRound;

        if (prev.currentMatchday < 8) {
          nextMatchday = prev.currentMatchday + 1;
        } else {
          const sorted = sortLeagueStandings(updatedStandings);
          const barcaRank = sorted.findIndex((r) => r.clubId === 'barca') + 1;
          if (barcaRank >= 1 && barcaRank <= 16) {
            nextCampaignPhase = 'KNOCKOUTS';
            nextTies = createKnockoutBracketFromStandings(sorted);
            const barcaTie = nextTies.find(
              (t) => t.homeTeamId === 'barca' || t.awayTeamId === 'barca'
            );
            nextActiveTieId = barcaTie?.id ?? null;
            if (barcaTie) {
              updatedCalendar = [
                ...updatedCalendar,
                createUclKnockoutCalendarFixture(prev.seasonStartYear, barcaTie, 1),
              ].sort((a, b) => a.date.localeCompare(b.date));
            }
            rewardPoints += 120;
            rewardBudget += 12;
          } else {
            nextCampaignStatus = 'ELIMINATED';
          }
        }

        const scenario = getPressScenario(
          wonMatch,
          drewMatch,
          opponentName,
          nextCampaignPhase === 'KNOCKOUTS',
          false
        );

        return {
          ...prev,
          progression: nextProgression,
          trainingCompletedThisWeek: false,
          lastTrainingReport: matchGrowthNotice,
          calendarFixtures: updatedCalendar,
          campaignPhase: nextCampaignPhase,
          currentMatchday: nextMatchday,
          leagueStandings: updatedStandings,
          leagueSchedule: updatedSchedule,
          currentRound: nextRound,
          bracketTies: nextTies,
          activeTieId: nextActiveTieId,
          campaignStatus: nextCampaignStatus,
          uclPoints: prev.uclPoints + rewardPoints,
          transferBudgetM: Number((prev.transferBudgetM + rewardBudget).toFixed(1)),
          matchesPlayed: prev.matchesPlayed + 1,
          wins: prev.wins + (wonMatch ? 1 : 0),
          draws: prev.draws + (drewMatch ? 1 : 0),
          losses: prev.losses + (!wonMatch && !drewMatch ? 1 : 0),
          goalsScored: prev.goalsScored + result.barcaGoals,
          goalsConceded: prev.goalsConceded + result.opponentGoals,
          skillStats: {
            ...prev.skillStats,
            maxGoalsInMatch: Math.max(prev.skillStats.maxGoalsInMatch, result.barcaGoals),
            cleanSheets: prev.skillStats.cleanSheets + (cleanSheet ? 1 : 0),
            highPossessionWins: prev.skillStats.highPossessionWins + (highPossessionWin ? 1 : 0),
          },
          pendingPressScenario: scenario,
        };
      }

      // MODE C: UCL KNOCKOUTS
      const tie = prev.bracketTies.find((t) => t.id === result.tieId);
      if (!tie || !result.legNumber) return prev;

      const isFinal = tie.round === 'FINAL';
      const isBarcaHomeSlot = tie.homeTeamId === 'barca';
      const opponentId = isBarcaHomeSlot ? tie.awayTeamId : tie.homeTeamId;

      let updatedTies = prev.bracketTies.map((t) => {
        if (t.id !== result.tieId) return t;
        if (isFinal) {
          return {
            ...t,
            leg1Played: true,
            leg1HomeGoals: isBarcaHomeSlot ? result.barcaGoals : result.opponentGoals,
            leg1AwayGoals: isBarcaHomeSlot ? result.opponentGoals : result.barcaGoals,
            decidedByPenalties: result.decidedByPenalties,
            penaltySummary: result.penaltySummary,
            winnerId: result.barcaWonTie ? 'barca' : opponentId,
          };
        }

        if (result.legNumber === 1) {
          return {
            ...t,
            leg1Played: true,
            leg1HomeGoals: isBarcaHomeSlot ? result.barcaGoals : result.opponentGoals,
            leg1AwayGoals: isBarcaHomeSlot ? result.opponentGoals : result.barcaGoals,
          };
        }

        return {
          ...t,
          leg2Played: true,
          leg2HomeGoals: isBarcaHomeSlot ? result.barcaGoals : result.opponentGoals,
          leg2AwayGoals: isBarcaHomeSlot ? result.opponentGoals : result.barcaGoals,
          decidedByPenalties: result.decidedByPenalties,
          penaltySummary: result.penaltySummary,
          winnerId: result.barcaWonTie ? 'barca' : opponentId,
        };
      });

      updatedTies = simulateAITiesForLeg(updatedTies, prev.currentRound, result.legNumber);

      let nextRound = prev.currentRound;
      let nextTieId = prev.activeTieId;
      let nextCampaignStatus = prev.campaignStatus;
      let uclTitlesWon = prev.uclTitlesWon;

      const tieEnded = isFinal || result.legNumber === 2;
      if (!tieEnded && result.legNumber === 1) {
        // Inject Leg 2 of current tie into calendar
        const updatedTieObj = updatedTies.find((t) => t.id === tie.id);
        if (updatedTieObj) {
          updatedCalendar = [
            ...updatedCalendar,
            createUclKnockoutCalendarFixture(prev.seasonStartYear, updatedTieObj, 2),
          ].sort((a, b) => a.date.localeCompare(b.date));
        }
      }

      if (tieEnded) {
        if (result.barcaWonTie) {
          if (isFinal) {
            nextCampaignStatus = 'CHAMPION';
            uclTitlesWon += 1;
            rewardPoints += 400;
            rewardBudget += 35;
          } else {
            rewardPoints += 180;
            rewardBudget += 16;
            const adv = advanceRoundIfReady(updatedTies, prev.currentRound);
            nextRound = adv.nextRound;
            updatedTies = adv.updatedTies;
            nextTieId = adv.nextBarcaTieId;
            const nextBarcaTie = updatedTies.find((t) => t.id === nextTieId);
            if (nextBarcaTie) {
              updatedCalendar = [
                ...updatedCalendar,
                createUclKnockoutCalendarFixture(prev.seasonStartYear, nextBarcaTie, 1),
              ].sort((a, b) => a.date.localeCompare(b.date));
            }
          }
        } else {
          nextCampaignStatus = 'ELIMINATED';
        }
      }

      const highestRoundReached =
        ROUND_ORDER_VALUE[nextRound] > ROUND_ORDER_VALUE[prev.skillStats.highestRoundReached]
          ? nextRound
          : prev.skillStats.highestRoundReached;

      const scenario = getPressScenario(
        wonMatch,
        drewMatch,
        opponentName,
        Boolean(tieEnded && result.barcaWonTie),
        isFinal
      );

      return {
        ...prev,
        progression: nextProgression,
        trainingCompletedThisWeek: false,
        lastTrainingReport: matchGrowthNotice,
        calendarFixtures: updatedCalendar,
        bracketTies: updatedTies,
        currentRound: nextRound,
        activeTieId: nextTieId,
        campaignStatus: nextCampaignStatus,
        uclTitlesWon,
        uclPoints: prev.uclPoints + rewardPoints,
        transferBudgetM: Number((prev.transferBudgetM + rewardBudget).toFixed(1)),
        matchesPlayed: prev.matchesPlayed + 1,
        wins: prev.wins + (wonMatch ? 1 : 0),
        draws: prev.draws + (drewMatch ? 1 : 0),
        losses: prev.losses + (!wonMatch && !drewMatch ? 1 : 0),
        goalsScored: prev.goalsScored + result.barcaGoals,
        goalsConceded: prev.goalsConceded + result.opponentGoals,
        skillStats: {
          ...prev.skillStats,
          maxGoalsInMatch: Math.max(prev.skillStats.maxGoalsInMatch, result.barcaGoals),
          cleanSheets: prev.skillStats.cleanSheets + (cleanSheet ? 1 : 0),
          highPossessionWins: prev.skillStats.highPossessionWins + (highPossessionWin ? 1 : 0),
          penaltyWins: prev.skillStats.penaltyWins + (penaltyWin ? 1 : 0),
          highestRoundReached,
        },
        pendingPressScenario: scenario,
      };
    });
  };

  const handleSelectPressOption = (option: PressOption) => {
    soundFX.click(career.muted);
    const endedUcl = career.campaignStatus !== 'ACTIVE';

    setCareer((prev) => ({
      ...prev,
      morale: Math.max(20, Math.min(100, prev.morale + option.moraleDelta)),
      boardConfidence: Math.max(
        15,
        Math.min(100, prev.boardConfidence + option.confidenceDelta)
      ),
      uclPoints: prev.uclPoints + option.pointsDelta,
      pendingPressScenario: null,
    }));

    setActiveTab('bracket');
    if (endedUcl) {
      setShowOutcomeModal(true);
    }
  };

  const handleResetCareer = () => {
    soundFX.click(career.muted);
    const fresh = buildInitialCareerState();
    setCareer(fresh);
    setShowOutcomeModal(false);
    setActiveTab('squad');
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-100 flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        budgetM={career.transferBudgetM}
        uclPoints={career.uclPoints}
        teamOvr={metrics.teamOvr}
        chemistry={metrics.totalChemistry}
        morale={career.morale}
        boardConfidence={career.boardConfidence}
        seasonStartYear={career.seasonStartYear}
        currentDate={career.currentDate}
        calendarFixtures={career.calendarFixtures}
        muted={career.muted}
        onToggleMute={() => setCareer((p) => ({ ...p, muted: !p.muted }))}
        onAdvanceCalendar={handleAdvanceCalendar}
        onGoToMatchday={() => {
          soundFX.click(career.muted);
          setActiveTab('matchday');
        }}
        onStartNewSeason={handleStartNewSeason}
        onResetCareer={handleResetCareer}
      />

      <main className="flex-1 pb-12">
        {activeTab === 'squad' && (
          <SquadBuilder
            clubRoster={career.clubRoster}
            startingXI={startingXI}
            startingXIIds={career.startingXIIds}
            formationId={career.formationId}
            slotRoles={career.slotRoles}
            progression={career.progression}
            metrics={metrics}
            mentality={career.mentality}
            activeBoostIds={career.activeBoostIds}
            onSwapSlotWithPlayer={handleSwapSlotWithPlayer}
            onSwapPitchSlots={handleSwapPitchSlots}
            onChangeFormation={handleChangeFormation}
            onChangeSlotRole={handleChangeSlotRole}
            onChangeMentality={handleChangeMentality}
            onToggleBoost={handleToggleBoost}
            onGoToMatchday={() => handleSelectTab('matchday')}
          />
        )}

        {activeTab === 'training' && (
          <TrainingHub
            clubRoster={career.clubRoster}
            startingXIIds={career.startingXIIds}
            progression={career.progression}
            trainingCompletedThisWeek={career.trainingCompletedThisWeek}
            lastTrainingReport={career.lastTrainingReport}
            currentStageLabel={currentStageLabel}
            currentDate={career.currentDate}
            trainingSchedule={career.trainingSchedule}
            onRunTraining={handleRunTraining}
            onAutoScheduleMonth={handleAutoScheduleMonth}
            onOpenCalendar={() => handleSelectTab('bracket')}
          />
        )}

        {activeTab === 'transfers' && (
          <TransfersAndScouting
            clubRoster={career.clubRoster}
            startingXI={startingXI}
            startingXIIds={career.startingXIIds}
            budgetM={career.transferBudgetM}
            uclPoints={career.uclPoints}
            teamOvr={metrics.teamOvr}
            career={career}
            onCompleteNegotiatedTransfer={handleCompleteNegotiatedTransfer}
            onNegotiationWalkAway={handleNegotiationWalkAway}
            onUnlockSkillPlayer={handleUnlockSkillPlayer}
            onSellClubPlayer={handleSellClubPlayer}
          />
        )}

        {activeTab === 'bracket' && (
          <TournamentBracket
            seasonStartYear={career.seasonStartYear}
            currentDate={career.currentDate}
            calendarFixtures={career.calendarFixtures}
            trainingSchedule={career.trainingSchedule}
            lastTrainingReport={career.lastTrainingReport}
            laLigaPlayed={career.laLigaPlayed}
            laLigaWon={career.laLigaWon}
            laLigaDrawn={career.laLigaDrawn}
            laLigaLost={career.laLigaLost}
            laLigaPoints={career.laLigaPoints}
            cupsWon={career.cupsWon}
            uclTitlesWon={career.uclTitlesWon}
            campaignPhase={career.campaignPhase}
            currentMatchday={career.currentMatchday}
            leagueStandings={career.leagueStandings}
            leagueSchedule={career.leagueSchedule}
            ties={career.bracketTies}
            currentRound={career.currentRound}
            campaignStatus={career.campaignStatus}
            barcaOvr={metrics.teamOvr}
            onAdvanceCalendar={handleAdvanceCalendar}
            onAdvanceOneDay={handleAdvanceOneDay}
            onAdvanceToDate={handleAdvanceToDate}
            onSetTrainingForDate={handleSetTrainingForDate}
            onAutoScheduleMonth={handleAutoScheduleMonth}
            onClearMonthTraining={handleClearMonthTraining}
            onStartNewSeason={handleStartNewSeason}
            onGoToMatchday={() => handleSelectTab('matchday')}
          />
        )}

        {activeTab === 'matchday' && (
          <MatchdaySimulator
            currentDate={career.currentDate}
            nextCalendarFixture={nextCalendarFixture}
            activeTie={activeTie}
            startingXI={startingXI}
            benchPlayers={benchPlayers}
            progression={career.progression}
            metrics={metrics}
            mentality={career.mentality}
            activeBoostIds={career.activeBoostIds}
            morale={career.morale}
            onMatchFinished={handleMatchFinished}
            onAdvanceToNextMatch={handleAdvanceToNextMatch}
            onPlayWhistle={() => soundFX.whistle(career.muted)}
            onPlayGoal={() => soundFX.goal(career.muted)}
            onPlayPenalty={(scored) => soundFX.penaltyKick(career.muted, scored)}
            onGoToBracket={() => handleSelectTab('bracket')}
          />
        )}
      </main>

      {career.pendingPressScenario && (
        <PressConferenceModal
          scenario={career.pendingPressScenario}
          onSelectOption={handleSelectPressOption}
        />
      )}

      {showOutcomeModal && career.campaignStatus !== 'ACTIVE' && (
        <CampaignOutcomeBanner
          status={career.campaignStatus}
          wins={career.wins}
          draws={career.draws}
          losses={career.losses}
          goalsScored={career.goalsScored}
          goalsConceded={career.goalsConceded}
          onResetCareer={handleResetCareer}
          onDismiss={() => setShowOutcomeModal(false)}
        />
      )}
    </div>
  );
}
