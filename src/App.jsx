import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BARCA_LEGENDS_POOL,
  INITIAL_BARCA_SQUAD,
  INITIAL_STARTING_XI_IDS,
  LA_MASIA_PACK_POOL,
  TRANSFER_MARKET_POOL,
  getPressScenario,
} from './data/players';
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
  isTransferWindowOpen,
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
import {
  buildSlotEnvelope,
  hasCompletedManagerRun,
  loadSlotStore,
  saveSlotStore,
} from './utils/careerSlots';
import {
  DEFAULT_SETTINGS,
  clampDifficulty,
  getDifficultyProfile,
} from './utils/difficulty';
import { evaluateUnlockedLetters } from './data/letters';
import {
  buildInitialProProfile,
  buildProPlayerCard,
  calculateOvrFromStats,
  generateSeasonObjectives,
  generateWindowOffersForPro,
  getSquadStatusFromSecurity,
  selectAiLineupForPlayerCareer,
  syncSeasonObjectives,
} from './utils/playerCareer';
import { soundFX } from './utils/sound';
import { TopNav } from './components/TopNav';
import { SquadBuilder } from './components/SquadBuilder';
import { TrainingHub } from './components/TrainingHub';
import { TransfersAndScouting } from './components/TransfersAndScouting';
import { TournamentBracket } from './components/TournamentBracket';
import { MatchdaySimulator } from './components/MatchdaySimulator';
import { CareerSlotsHub } from './components/CareerSlotsHub';
import { CreateProspectModal } from './components/CreateProspectModal';
import { PlayerCareerHub } from './components/PlayerCareerHub';
import { SettingsModal } from './components/SettingsModal';
import { LettersModal } from './components/LettersModal';
import {
  CampaignOutcomeBanner,
  PressConferenceModal,
} from './components/PressConferenceModal';

const ROUND_ORDER_VALUE = {
  R16: 1,
  QF: 2,
  SF: 3,
  FINAL: 4,
};

function defaultPlayerProgression() {
  return {
    fitness: 95,
    sharpness: 75,
    devXp: 0,
    ovrBonus: 0,
    injuredMatchesLeft: 0,
    form: 'Steady',
    wageK: 160,
    contractYears: 4,
    squadRole: 'Rotation',
  };
}

function buildInitialProgression(roster, existing) {
  const map = {};
  roster.forEach((p) => {
    const cur = existing?.[p.id];
    map[p.id] = cur
      ? { ...defaultPlayerProgression(), ...cur, injuredMatchesLeft: cur.injuredMatchesLeft ?? 0 }
      : defaultPlayerProgression();
  });
  return map;
}

function buildInitialCareerState() {
  const seasonStartYear = 2026;
  const { standings, schedule } = createInitialLeaguePhase();
  const formationId = '4-3-3-holding';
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
    mode: 'MANAGER',
    proPlayerId: null,
    proProfile: null,
    proMatchSelection: null,
    clubRoster: INITIAL_BARCA_SQUAD,
    startingXIIds: INITIAL_STARTING_XI_IDS,
    formationId,
    slotRoles: getDefaultRolesForFormation(formationId),
    progression: buildInitialProgression(INITIAL_BARCA_SQUAD),
    trainingCompletedThisWeek: false,
    totalTrainingSessions: 0,
    youthPromotionsCount: 0,
    managerSeasonsCompleted: 0,
    unlockedLetterIds: [],
    unreadLetterIds: [],
    lastTrainingReport: null,
    mentality: 'tiki-taka',
    activeBoostIds: ['boost-camp-nou'],
    transferBudgetM: 95,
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
    squadSyncVersion: '2026-27-irl-v2',
    muted: false,
  };
}

function buildPlayerCareerState(prospectForm) {
  const base = buildInitialCareerState();
  const proCard = buildProPlayerCard(prospectForm);
  const proProfile = buildInitialProProfile({
    archetypeId: prospectForm.archetypeId,
    unspentBonusPoints:
      prospectForm.unspentBonusPoints ?? prospectForm.remainingBonusPoints ?? 0,
    position: proCard.position,
    ovr: proCard.ovr,
  });

  const clubRoster = [...INITIAL_BARCA_SQUAD, proCard];
  const progression = {
    ...base.progression,
    [proCard.id]: {
      fitness: 97,
      sharpness: 80,
      devXp: 0,
      ovrBonus: 0,
      form: 'Good',
      wageK: proProfile.wageK,
      contractYears: proProfile.contractYears,
      squadRole: 'Prospect',
    },
  };

  const firstFixture =
    [...base.calendarFixtures].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
  const { startingXIIds, proRoleInMatch } = selectAiLineupForPlayerCareer(
    clubRoster,
    progression,
    base.formationId,
    proCard.id,
    proProfile.jobSecurity,
    firstFixture
  );

  const initialOffers = generateWindowOffersForPro(proCard, proProfile, base.currentDate);

  return {
    ...base,
    mode: 'PLAYER',
    proPlayerId: proCard.id,
    proProfile: {
      ...proProfile,
      incomingProOffers: initialOffers,
    },
    proMatchSelection: proRoleInMatch,
    clubRoster,
    startingXIIds,
    progression,
    lastTrainingReport: `Welcome to La Masia, ${proCard.name}! Train hard and impress Hans-Dieter Flick to climb from Prospect to Key Starter.`,
  };
}

function normalizeCareerState(parsed) {
  if (!parsed || !parsed.clubRoster || !parsed.startingXIIds || parsed.startingXIIds.length !== 11) {
    return buildInitialCareerState();
  }
  const base = buildInitialCareerState();
  const catalogMap = new Map();
  [
    ...INITIAL_BARCA_SQUAD,
    ...LA_MASIA_PACK_POOL,
    ...BARCA_LEGENDS_POOL,
    ...TRANSFER_MARKET_POOL,
  ].forEach((p) => catalogMap.set(p.id, p));

  const isPlayerMode = parsed.mode === 'PLAYER' && Boolean(parsed.proPlayerId);
  const needsIrlSquadSync = parsed.squadSyncVersion !== '2026-27-irl-v2';
  const departedIds = new Set([
    'barca-inigo',
    'barca-lewandowski',
    'barca-ferran',
    'barca-ter-stegen',
    'barca-araujo',
    'barca-casado',
    'barca-fort',
    'masia-toni',
    'masia-guille',
    'masia-gerard',
    'masia-dro',
    'tm-rodri',
  ]);

  const syncedRoster = parsed.clubRoster
    .filter((p) => {
      if (isPlayerMode && (p.id === parsed.proPlayerId || p.isUserPro)) return true;
      return needsIrlSquadSync ? !departedIds.has(p.id) : p.id !== 'barca-inigo';
    })
    .map((p) => {
      if (isPlayerMode && (p.id === parsed.proPlayerId || p.isUserPro)) return p;
      return catalogMap.get(p.id) ?? p;
    });

  if (needsIrlSquadSync) {
    INITIAL_BARCA_SQUAD.forEach((player) => {
      if (!syncedRoster.some((p) => p.id === player.id)) {
        syncedRoster.push(player);
      }
    });
  } else if (!syncedRoster.some((p) => p.id === 'barca-joan-garcia')) {
    const joan = catalogMap.get('barca-joan-garcia');
    if (joan) syncedRoster.unshift(joan);
  }

  const syncedRosterIds = new Set(syncedRoster.map((p) => p.id));
  const usedXIIds = new Set();
  const syncedXI = parsed.startingXIIds.map((id, idx) => {
    if (syncedRosterIds.has(id) && !usedXIIds.has(id)) {
      usedXIIds.add(id);
      return id;
    }
    const fallback =
      [INITIAL_STARTING_XI_IDS[idx], ...INITIAL_STARTING_XI_IDS, ...syncedRoster.map((p) => p.id)].find(
        (cand) => cand && syncedRosterIds.has(cand) && !usedXIIds.has(cand)
      ) ?? syncedRoster[0]?.id;
    if (fallback) usedXIIds.add(fallback);
    return fallback;
  });

  const formationId =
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
        campaignPhase: parsed.campaignPhase ?? 'LEAGUE_PHASE',
        currentMatchday: parsed.currentMatchday ?? 1,
        leagueStandings: parsed.leagueStandings,
        leagueSchedule: parsed.leagueSchedule,
      }
    : {
        campaignPhase: 'LEAGUE_PHASE',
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

  const hydratedProgression = buildInitialProgression(syncedRoster, parsed.progression);
  let finalXI = syncedXI;
  let proMatchSelection = parsed.proMatchSelection ?? null;

  if (isPlayerMode && parsed.proProfile) {
    const nextFix =
      [...calendarFixtures]
        .filter((f) => !f.played)
        .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
    const aiSel = selectAiLineupForPlayerCareer(
      syncedRoster,
      hydratedProgression,
      formationId,
      parsed.proPlayerId,
      parsed.proProfile.jobSecurity ?? 46,
      nextFix
    );
    finalXI = aiSel.startingXIIds;
    proMatchSelection = aiSel.proRoleInMatch;
  }

  const normalized = {
    ...base,
    ...parsed,
    ...leaguePhaseData,
    mode: isPlayerMode ? 'PLAYER' : 'MANAGER',
    proPlayerId: isPlayerMode ? parsed.proPlayerId : null,
    proProfile: isPlayerMode ? parsed.proProfile : null,
    proMatchSelection,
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
    squadSyncVersion: '2026-27-irl-v2',
    clubRoster: syncedRoster,
    startingXIIds: finalXI,
    formationId,
    slotRoles,
    progression: hydratedProgression,
    trainingCompletedThisWeek: parsed.trainingCompletedThisWeek ?? false,
    totalTrainingSessions: parsed.totalTrainingSessions ?? 0,
    youthPromotionsCount: parsed.youthPromotionsCount ?? 0,
    managerSeasonsCompleted: parsed.managerSeasonsCompleted ?? 0,
    unlockedLetterIds: Array.isArray(parsed.unlockedLetterIds) ? parsed.unlockedLetterIds : [],
    unreadLetterIds: Array.isArray(parsed.unreadLetterIds) ? parsed.unreadLetterIds : [],
    lastTrainingReport: parsed.lastTrainingReport ?? null,
    skillStats: {
      ...base.skillStats,
      ...(parsed.skillStats ?? {}),
    },
  };

  return isPlayerMode ? normalized : withManagerLettersSync(normalized);
}

function getNextUnplayedFixture(calendarFixtures) {
  return (
    [...calendarFixtures]
      .filter((f) => !f.played)
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  );
}

function withManagerLettersSync(state) {
  if (!state || state.mode !== 'MANAGER') return state;
  const { unlockedIds, newlyUnlockedIds } = evaluateUnlockedLetters(state);
  const unlockedSet = new Set(unlockedIds);
  const cleanedUnread = (state.unreadLetterIds ?? []).filter((id) => unlockedSet.has(id));
  const unreadSet = new Set(cleanedUnread);
  newlyUnlockedIds.forEach((id) => unreadSet.add(id));
  const nextUnread = Array.from(unreadSet);

  const sameUnlocked =
    unlockedIds.length === (state.unlockedLetterIds?.length ?? 0) &&
    unlockedIds.every((id, idx) => state.unlockedLetterIds?.[idx] === id);
  const sameUnread =
    nextUnread.length === (state.unreadLetterIds?.length ?? 0) &&
    nextUnread.every((id, idx) => state.unreadLetterIds?.[idx] === id);

  if (sameUnlocked && sameUnread) return state;

  return {
    ...state,
    unlockedLetterIds: unlockedIds,
    unreadLetterIds: nextUnread,
  };
}

function ensureHealthyStartingXI(roster, startingXIIds, progression) {
  const rosterMap = new Map(roster.map((p) => [p.id, p]));
  const xiSet = new Set(startingXIIds);
  const healthyReserves = roster
    .filter((p) => !xiSet.has(p.id) && (progression[p.id]?.injuredMatchesLeft ?? 0) === 0)
    .sort((a, b) => b.ovr - a.ovr);

  const usedReplacements = new Set();
  const nextXI = startingXIIds.map((id, slotIdx) => {
    const prog = progression[id];
    if (!prog || (prog.injuredMatchesLeft ?? 0) === 0) return id;
    const injuredPlayer = rosterMap.get(id);
    const samePos = healthyReserves.find(
      (r) =>
        !usedReplacements.has(r.id) &&
        (slotIdx === 0 ? r.position === 'GK' : r.position === injuredPlayer?.position)
    );
    const anyHealthy =
      samePos ??
      healthyReserves.find(
        (r) => !usedReplacements.has(r.id) && (slotIdx === 0 || r.position !== 'GK')
      );
    if (anyHealthy) {
      usedReplacements.add(anyHealthy.id);
      return anyHealthy.id;
    }
    return id;
  });

  return nextXI;
}

function recomputeAiLineupIfPro(state) {
  if (state.mode !== 'PLAYER' || !state.proPlayerId || !state.proProfile) return state;
  const nextFix = getNextUnplayedFixture(state.calendarFixtures);
  const { startingXIIds, proRoleInMatch } = selectAiLineupForPlayerCareer(
    state.clubRoster,
    state.progression,
    state.formationId,
    state.proPlayerId,
    state.proProfile.jobSecurity,
    nextFix
  );
  return {
    ...state,
    startingXIIds,
    proMatchSelection: proRoleInMatch,
  };
}

function applyProObjectivesAndSecurity(proProfile, nextCareerState, extraSecurityDelta = 0) {
  const prevCompletedIds = new Set(
    proProfile.seasonObjectives.filter((o) => o.completed).map((o) => o.id)
  );
  const syncedObjectives = syncSeasonObjectives(
    proProfile.seasonObjectives,
    proProfile,
    nextCareerState
  );
  let newlyCompletedBonus = 0;
  const newlyCompletedTitles = [];

  syncedObjectives.forEach((obj) => {
    if (obj.completed && !prevCompletedIds.has(obj.id)) {
      newlyCompletedBonus += obj.securityReward;
      newlyCompletedTitles.push(obj.title);
    }
  });

  const nextSecurity = Math.max(
    10,
    Math.min(100, proProfile.jobSecurity + extraSecurityDelta + newlyCompletedBonus)
  );

  return {
    updatedProfile: {
      ...proProfile,
      jobSecurity: nextSecurity,
      squadStatus: getSquadStatusFromSecurity(nextSecurity),
      seasonObjectives: syncedObjectives,
    },
    newlyCompletedTitles,
    totalSecurityDelta: extraSecurityDelta + newlyCompletedBonus,
  };
}

const PRO_TRAINING_XP = {
  sharpness: 32,
  tactical: 28,
  recovery: 15,
  youth: 44,
};

export default function App() {
  const [slotStore, setSlotStore] = useState(() =>
    loadSlotStore(normalizeCareerState, buildInitialCareerState)
  );
  const [showCareerHub, setShowCareerHub] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLetters, setShowLetters] = useState(false);
  const [activeLetterId, setActiveLetterId] = useState(null);
  const [creatingSlotId, setCreatingSlotId] = useState(null);
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [playerUnlockBanner, setPlayerUnlockBanner] = useState(false);

  const globalSettings = slotStore.settings ?? DEFAULT_SETTINGS;
  const diffProf = useMemo(
    () => getDifficultyProfile(globalSettings.difficulty),
    [globalSettings.difficulty]
  );

  const activeEnvelope = slotStore.activeSlotId
    ? slotStore.slots[slotStore.activeSlotId] ?? null
    : null;
  const career = activeEnvelope?.careerState ?? null;

  const [activeTab, setActiveTab] = useState(() =>
    career?.mode === 'PLAYER' ? 'pro' : 'squad'
  );

  // Persist multi-slot store on every change
  useEffect(() => {
    saveSlotStore(slotStore);
  }, [slotStore]);

  const prevUnlockStateRef = useRef(slotStore.playerCareerUnlocked);
  useEffect(() => {
    if (!prevUnlockStateRef.current && slotStore.playerCareerUnlocked) {
      setPlayerUnlockBanner(true);
    }
    prevUnlockStateRef.current = slotStore.playerCareerUnlocked;
  }, [slotStore.playerCareerUnlocked]);

  const prevCampaignRef = useRef({
    slotId: slotStore.activeSlotId,
    status: career?.campaignStatus ?? 'ACTIVE',
  });

  useEffect(() => {
    const curSlotId = slotStore.activeSlotId;
    const curStatus = career?.campaignStatus ?? 'ACTIVE';
    if (
      prevCampaignRef.current.slotId === curSlotId &&
      prevCampaignRef.current.status === 'ACTIVE' &&
      curStatus !== 'ACTIVE' &&
      (career?.mode === 'PLAYER' || curStatus === 'SACKED')
    ) {
      setShowOutcomeModal(true);
    }
    prevCampaignRef.current = { slotId: curSlotId, status: curStatus };
  }, [slotStore.activeSlotId, career?.campaignStatus, career?.mode]);

  const lastAutoOpenedLetterRef = useRef(null);
  useEffect(() => {
    if (
      !career ||
      career.mode !== 'MANAGER' ||
      career.pendingPressScenario ||
      showOutcomeModal ||
      showCareerHub ||
      showSettings
    ) {
      return;
    }
    const unread = career.unreadLetterIds ?? [];
    if (unread.length === 0) return;
    const nextUnreadId = unread[0];
    const autoKey = `${slotStore.activeSlotId}:${nextUnreadId}`;
    if (lastAutoOpenedLetterRef.current === autoKey) return;
    lastAutoOpenedLetterRef.current = autoKey;
    setActiveLetterId(nextUnreadId);
    setShowLetters(true);
  }, [
    slotStore.activeSlotId,
    career?.mode,
    career?.pendingPressScenario,
    career?.unreadLetterIds,
    showOutcomeModal,
    showCareerHub,
    showSettings,
  ]);

  const updateCareer = (updater) => {
    setSlotStore((prevStore) => {
      const activeId = prevStore.activeSlotId;
      if (!activeId || !prevStore.slots[activeId]) return prevStore;
      const curCareer = prevStore.slots[activeId].careerState;
      const nextCareer = typeof updater === 'function' ? updater(curCareer) : updater;
      if (!nextCareer || nextCareer === curCareer) return prevStore;
      const syncedCareer = withManagerLettersSync(nextCareer);
      const unlockedPlayer =
        prevStore.playerCareerUnlocked ||
        (syncedCareer.campaignStatus !== 'SACKED' && hasCompletedManagerRun(syncedCareer));
      return {
        ...prevStore,
        playerCareerUnlocked: unlockedPlayer,
        slots: {
          ...prevStore.slots,
          [activeId]: buildSlotEnvelope(activeId, syncedCareer),
        },
      };
    });
  };

  const isPlayerCareer = career?.mode === 'PLAYER';

  const rosterMap = useMemo(() => {
    const map = new Map();
    (career?.clubRoster ?? []).forEach((p) => map.set(p.id, p));
    return map;
  }, [career?.clubRoster]);

  const proPlayer = useMemo(() => {
    if (!isPlayerCareer || !career?.proPlayerId) return null;
    return rosterMap.get(career.proPlayerId) ?? null;
  }, [isPlayerCareer, career?.proPlayerId, rosterMap]);

  const startingXI = useMemo(() => {
    if (!career) return [];
    return career.startingXIIds.map((id) => rosterMap.get(id)).filter(Boolean);
  }, [career, rosterMap]);

  const benchPlayers = useMemo(() => {
    if (!career) return [];
    const xiSet = new Set(career.startingXIIds);
    return career.clubRoster
      .filter((p) => !xiSet.has(p.id))
      .sort(
        (a, b) =>
          b.ovr +
          (career.progression[b.id]?.ovrBonus ?? 0) -
          (a.ovr + (career.progression[a.id]?.ovrBonus ?? 0))
      );
  }, [career]);

  const metrics = useMemo(() => {
    if (!career || startingXI.length === 0) {
      return {
        teamOvr: 80,
        attRating: 80,
        midRating: 80,
        defRating: 80,
        totalChemistry: 28,
        fcIqBonusTotal: 0,
      };
    }
    return calculateSquadMetrics(
      startingXI,
      career.activeBoostIds,
      career.formationId,
      career.slotRoles,
      career.progression
    );
  }, [career, startingXI]);

  // Track peak chemistry reached
  useEffect(() => {
    if (career && metrics.totalChemistry > career.skillStats.maxChemistryReached) {
      updateCareer((prev) => ({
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
  }, [metrics.totalChemistry, career]);

  const nextCalendarFixture = useMemo(() => {
    if (!career) return null;
    return getNextUnplayedFixture(career.calendarFixtures);
  }, [career]);

  const activeTie = useMemo(
    () => (career?.bracketTies ?? []).find((t) => t.id === career?.activeTieId) ?? null,
    [career]
  );

  const currentStageLabel = career
    ? `${getSeasonLabel(career.seasonStartYear)} · ${
        career.campaignPhase === 'LEAGUE_PHASE'
          ? `UCL League Phase MD ${career.currentMatchday}/8`
          : `UCL ${getRoundLabel(career.currentRound)}`
      }`
    : '';

  const handleUpdateSettings = (partial) => {
    setSlotStore((prevStore) => {
      const nextSettings = {
        ...(prevStore.settings ?? DEFAULT_SETTINGS),
        ...partial,
        difficulty: clampDifficulty(
          partial.difficulty ?? prevStore.settings?.difficulty ?? DEFAULT_SETTINGS.difficulty
        ),
      };
      const activeId = prevStore.activeSlotId;
      const nextSlots = { ...prevStore.slots };
      if (partial.muted !== undefined && activeId && nextSlots[activeId]) {
        const synced = {
          ...nextSlots[activeId].careerState,
          muted: Boolean(partial.muted),
        };
        nextSlots[activeId] = buildSlotEnvelope(activeId, synced);
      }
      return {
        ...prevStore,
        settings: nextSettings,
        slots: nextSlots,
      };
    });
  };

  const handleMarkLetterRead = (letterId) => {
    updateCareer((prev) => {
      if (prev.mode !== 'MANAGER') return prev;
      return {
        ...prev,
        unreadLetterIds: (prev.unreadLetterIds ?? []).filter((id) => id !== letterId),
      };
    });
  };

  const handleSelectTab = (tab) => {
    soundFX.click(Boolean(globalSettings.muted));
    setActiveTab(tab);
  };

  const executeTrainingStep = (roster, progression, morale, focus) => {
    const nextProg = {};
    const breakthroughs = [];
    const trainingInjuries = [];

    roster.forEach((p) => {
      const cur = progression[p.id] ?? defaultPlayerProgression();
      const isInjured = (cur.injuredMatchesLeft ?? 0) > 0;
      let fitness = cur.fitness;
      let sharpness = cur.sharpness;
      let devXp = cur.devXp;
      let ovrBonus = cur.ovrBonus;
      let injuredMatchesLeft = cur.injuredMatchesLeft ?? 0;

      if (isInjured) {
        if (focus === 'recovery') {
          fitness = Math.min(100, fitness + 10);
        }
      } else if (focus === 'sharpness') {
        sharpness = Math.min(100, sharpness + 3);
        devXp += 3;
        fitness = Math.max(32, Math.round(fitness - 5 * diffProf.staminaDrainMult));
      } else if (focus === 'tactical') {
        sharpness = Math.min(100, sharpness + 2);
        devXp += 3;
        fitness = Math.max(34, Math.round(fitness - 4 * diffProf.staminaDrainMult));
      } else if (focus === 'recovery') {
        fitness = Math.min(100, fitness + 9);
        sharpness = Math.max(40, sharpness - 2);
      } else if (focus === 'youth') {
        devXp += p.age <= 23 ? 6 : 2;
        sharpness = Math.min(100, sharpness + 2);
        fitness = Math.max(34, Math.round(fitness - 4 * diffProf.staminaDrainMult));
      }

      if (
        !isInjured &&
        focus !== 'recovery' &&
        fitness < diffProf.injuryRiskThreshold - 10 &&
        Math.random() < diffProf.injuryRiskRate * 0.45
      ) {
        injuredMatchesLeft = 1;
        trainingInjuries.push(p.shortName);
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
        injuredMatchesLeft,
      };
    });

    const nextMorale =
      focus === 'tactical' ? Math.min(92, Math.max(morale, morale + 1)) : morale;
    return { nextProg, nextMorale, breakthroughs, trainingInjuries };
  };

  const applyDateAdvance = (prev, targetDate) => {
    const daysPassed = Math.max(1, daysBetweenIso(prev.currentDate, targetDate));
    let nextProg = {};
    prev.clubRoster.forEach((p) => {
      const cur = prev.progression[p.id] ?? defaultPlayerProgression();
      nextProg[p.id] = {
        ...cur,
        fitness: Math.min(100, cur.fitness + Math.min(8, Math.round(daysPassed * 1.4))),
      };
    });

    let nextMorale = prev.morale;
    const nextSchedule = { ...prev.trainingSchedule };
    const executedSessions = [];
    const allBreakthroughs = [];
    const allTrainingInjuries = [];

    for (let i = 0; i < daysPassed; i++) {
      const checkDate = addDaysIso(prev.currentDate, i);
      const scheduledFocus = nextSchedule[checkDate];
      if (scheduledFocus) {
        const res = executeTrainingStep(prev.clubRoster, nextProg, nextMorale, scheduledFocus);
        nextProg = res.nextProg;
        nextMorale = res.nextMorale;
        allBreakthroughs.push(...res.breakthroughs);
        allTrainingInjuries.push(...res.trainingInjuries);
        executedSessions.push(`${formatShortMonthDay(checkDate)} (${scheduledFocus})`);
        delete nextSchedule[checkDate];
      }
    }

    let report = prev.lastTrainingReport;
    let nextProProfile = prev.proProfile;

    if (prev.mode === 'PLAYER' && prev.proProfile) {
      let xp = prev.proProfile.skillXp;
      let pts = prev.proProfile.skillPoints;
      let secDelta = 0;
      let sessCount = 0;

      for (let i = 0; i < daysPassed; i++) {
        const checkDate = addDaysIso(prev.currentDate, i);
        const scheduledFocus = prev.trainingSchedule[checkDate];
        if (scheduledFocus) {
          xp += PRO_TRAINING_XP[scheduledFocus] ?? 24;
          secDelta += scheduledFocus === 'tactical' ? 2 : 1;
          sessCount += 1;
        }
      }

      let earnedPts = 0;
      while (xp >= 100) {
        xp -= 100;
        pts += 1;
        earnedPts += 1;
      }

      let updatedPro = {
        ...prev.proProfile,
        skillXp: xp,
        skillPoints: pts,
        seasonStats: {
          ...prev.proProfile.seasonStats,
          trainingSessions: prev.proProfile.seasonStats.trainingSessions + sessCount,
        },
      };

      const objEval = applyProObjectivesAndSecurity(updatedPro, prev, secDelta);
      updatedPro = objEval.updatedProfile;

      // Refresh or clear window offers if crossing into/out of transfer windows
      const proCard = prev.clubRoster.find((p) => p.id === prev.proPlayerId);
      if (isTransferWindowOpen(targetDate)) {
        const prevMonth = prev.currentDate.slice(0, 7);
        const nextMonth = targetDate.slice(0, 7);
        if (prevMonth !== nextMonth || updatedPro.incomingProOffers.length === 0) {
          if (proCard) {
            updatedPro = {
              ...updatedPro,
              incomingProOffers: generateWindowOffersForPro(proCard, updatedPro, targetDate),
            };
          }
        }
      } else if (updatedPro.incomingProOffers.length > 0) {
        updatedPro = {
          ...updatedPro,
          incomingProOffers: [],
        };
      }

      nextProProfile = updatedPro;

      if (executedSessions.length > 0) {
        const ptNotice = earnedPts > 0 ? ` +${earnedPts} Skill Point!` : '';
        const objNotice =
          objEval.newlyCompletedTitles.length > 0
            ? ` Objective Hit: ${objEval.newlyCompletedTitles.join(', ')}!`
            : '';
        report = `Completed ${executedSessions.length} scheduled solo training session${
          executedSessions.length > 1 ? 's' : ''
        } (+${secDelta}% Trust).${ptNotice}${objNotice}`;
      }
    } else if (executedSessions.length > 0) {
      const uniqueGrowth = Array.from(new Set(allBreakthroughs));
      const uniqueInjuries = Array.from(new Set(allTrainingInjuries));
      const growthText =
        uniqueGrowth.length > 0 ? ` +1 OVR Growth: ${uniqueGrowth.join(', ')}!` : '';
      const injText =
        uniqueInjuries.length > 0
          ? ` Overtraining Strain (1 match): ${uniqueInjuries.join(', ')}.`
          : '';
      report = `Completed ${executedSessions.length} scheduled training session${
        executedSessions.length > 1 ? 's' : ''
      } (${executedSessions.slice(0, 4).join(', ')}${
        executedSessions.length > 4 ? '…' : ''
      }).${growthText}${injText}`;
    }

    const updatedXI =
      prev.mode === 'MANAGER'
        ? ensureHealthyStartingXI(prev.clubRoster, prev.startingXIIds, nextProg)
        : prev.startingXIIds;

    const updatedState = {
      ...prev,
      currentDate: targetDate,
      startingXIIds: updatedXI,
      progression: nextProg,
      morale: nextMorale,
      trainingSchedule: nextSchedule,
      totalTrainingSessions: (prev.totalTrainingSessions ?? 0) + executedSessions.length,
      lastTrainingReport: report,
      proProfile: nextProProfile,
      trainingCompletedThisWeek: daysPassed >= 4 ? false : prev.trainingCompletedThisWeek,
    };

    return recomputeAiLineupIfPro(updatedState);
  };

  const handleAdvanceCalendar = () => {
    if (!career) return;
    if (career.mode === 'MANAGER' && career.campaignStatus === 'SACKED') {
      setShowOutcomeModal(true);
      return;
    }
    soundFX.click(globalSettings.muted);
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

    updateCareer((prev) => applyDateAdvance(prev, nextEvent.targetDate));
    if (nextEvent.type === 'NEXT_MATCH') {
      setActiveTab('matchday');
    }
  };

  const handleAdvanceOneDay = () => {
    if (!career) return;
    if (career.mode === 'MANAGER' && career.campaignStatus === 'SACKED') {
      setShowOutcomeModal(true);
      return;
    }
    soundFX.click(globalSettings.muted);
    const seasonEndDate = `${career.seasonStartYear + 1}-06-30`;
    if (career.currentDate >= seasonEndDate) {
      handleStartNewSeason();
      return;
    }
    updateCareer((prev) => {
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

  const handleAdvanceToDate = (requestedDate) => {
    if (!career) return;
    if (career.mode === 'MANAGER' && career.campaignStatus === 'SACKED') {
      setShowOutcomeModal(true);
      return;
    }
    soundFX.click(globalSettings.muted);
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
      updateCareer((prev) => applyDateAdvance(prev, unplayedMatch.date));
      setActiveTab('matchday');
      return;
    }

    updateCareer((prev) => applyDateAdvance(prev, clampedTarget));
  };

  const handleAdvanceToNextMatch = () => {
    if (!career || !nextCalendarFixture) return;
    if (career.mode === 'MANAGER' && career.campaignStatus === 'SACKED') {
      setShowOutcomeModal(true);
      return;
    }
    soundFX.click(globalSettings.muted);
    updateCareer((prev) => applyDateAdvance(prev, nextCalendarFixture.date));
    setActiveTab('matchday');
  };

  const handleSetTrainingForDate = (dateStr, focus) => {
    if (!career) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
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

  const handleAutoScheduleMonth = (year, month) => {
    if (!career) return;
    soundFX.click(career.muted);
    updateCareer((prev) => ({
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

  const handleClearMonthTraining = (year, month) => {
    if (!career) return;
    soundFX.click(career.muted);
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    updateCareer((prev) => {
      const nextSchedule = {};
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
    if (!career) return;
    if (career.mode === 'MANAGER' && career.campaignStatus === 'SACKED') {
      handleResetCareer();
      return;
    }
    soundFX.click(globalSettings.muted);
    const targetTabAfter = career.mode === 'PLAYER' ? 'pro' : 'bracket';

    updateCareer((prev) => {
      const nextStartYear = prev.seasonStartYear + 1;
      const { standings, schedule } = createInitialLeaguePhase();
      const nextCalendar = generateSeasonCalendar(nextStartYear, schedule);
      const nextStartDate = `${nextStartYear}-07-01`;

      const agedRoster = prev.clubRoster.map((p) => ({
        ...p,
        age: p.age + 1,
      }));

      const resetProgression = {};
      agedRoster.forEach((p) => {
        const cur = prev.progression[p.id] ?? defaultPlayerProgression();
        resetProgression[p.id] = {
          ...cur,
          fitness: 96,
          sharpness: 75,
          injuredMatchesLeft: 0,
          contractYears: Math.max(1, (cur.contractYears ?? 4) - 1),
          form: 'Steady',
        };
      });

      let nextProProfile = prev.proProfile;
      if (prev.mode === 'PLAYER' && prev.proProfile) {
        const completedCount = prev.proProfile.seasonObjectives.filter((o) => o.completed).length;
        const seasonTrustDelta = completedCount >= 3 ? 6 : completedCount === 2 ? 2 : -6;
        const nextSec = Math.max(15, Math.min(100, prev.proProfile.jobSecurity + seasonTrustDelta));
        const nextSeasonNum = (prev.proProfile.seasonNumber ?? 1) + 1;
        const proCard = agedRoster.find((p) => p.id === prev.proPlayerId);

        const returnedFromLoan = Boolean(prev.proProfile.onLoanAt);
        const bonusPts = returnedFromLoan ? 1 : 0;

        const baseNewProfile = {
          ...prev.proProfile,
          clubName: returnedFromLoan ? 'FC Barcelona' : prev.proProfile.clubName,
          clubShortCode: returnedFromLoan ? 'BAR' : prev.proProfile.clubShortCode,
          clubColor: returnedFromLoan ? '#004D98' : prev.proProfile.clubColor,
          onLoanAt: null,
          skillPoints: prev.proProfile.skillPoints + bonusPts,
          contractYears: Math.max(1, prev.proProfile.contractYears - 1),
          jobSecurity: nextSec,
          squadStatus: getSquadStatusFromSecurity(nextSec),
          seasonNumber: nextSeasonNum,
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
            ...prev.proProfile.careerStats,
            seasonsCompleted: (prev.proProfile.careerStats.seasonsCompleted ?? 0) + 1,
          },
          seasonObjectives: generateSeasonObjectives(
            proCard?.position ?? 'CM',
            proCard?.ovr ?? 70,
            nextSeasonNum
          ),
          lastMatchProReport: null,
          lastSeasonReview: `Season ${prev.proProfile.seasonNumber} Review: Completed ${completedCount}/${prev.proProfile.seasonObjectives.length} objectives (${seasonTrustDelta >= 0 ? '+' : ''}${seasonTrustDelta}% Trust).${
            returnedFromLoan ? ' Returned to FC Barcelona with +1 Loan Bonus Skill Point!' : ''
          }`,
        };

        nextProProfile = {
          ...baseNewProfile,
          incomingProOffers: proCard
            ? generateWindowOffersForPro(proCard, baseNewProfile, nextStartDate)
            : [],
        };
      }

      const seasonCashAdd = Number((45 * diffProf.rewardBudgetMult).toFixed(1));
      const managerSeasonsCompleted =
        prev.mode === 'MANAGER'
          ? (prev.managerSeasonsCompleted ?? 0) + 1
          : prev.managerSeasonsCompleted ?? 0;

      const nextState = {
        ...prev,
        clubRoster: agedRoster,
        progression: resetProgression,
        proProfile: nextProProfile,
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
        transferBudgetM: Number((prev.transferBudgetM + seasonCashAdd).toFixed(1)),
        trainingCompletedThisWeek: false,
        managerSeasonsCompleted,
        lastTrainingReport:
          prev.mode === 'PLAYER'
            ? `Welcome to the ${getSeasonLabel(nextStartYear)} season! New Board objectives and Summer Window offers are live.`
            : `Welcome to the ${getSeasonLabel(
                nextStartYear
              )} season! Board added €${seasonCashAdd.toFixed(
                1
              )}M to your transfer budget and the Summer Transfer Window is open.`,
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

      return recomputeAiLineupIfPro(nextState);
    });
    setShowOutcomeModal(false);
    setActiveTab(targetTabAfter);
  };

  // Player Career Specific Actions
  const handleUpgradeProStat = (statKey) => {
    if (!career || !isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
      if (!prev.proProfile || prev.proProfile.skillPoints <= 0) return prev;
      const pro = prev.clubRoster.find((p) => p.id === prev.proPlayerId);
      if (!pro || pro.stats[statKey] >= 99) return prev;

      const nextStats = {
        ...pro.stats,
        [statKey]: Math.min(99, pro.stats[statKey] + 1),
      };
      const nextOvr = calculateOvrFromStats(pro.position, nextStats);
      const ovrIncreased = nextOvr > pro.ovr;
      const updatedProCard = {
        ...pro,
        stats: nextStats,
        ovr: nextOvr,
        marketValueM: Math.max(4, Math.round((nextOvr - 62) * 1.6)),
      };

      const nextSecurity = ovrIncreased
        ? Math.min(100, prev.proProfile.jobSecurity + 1)
        : prev.proProfile.jobSecurity;

      const nextState = {
        ...prev,
        clubRoster: prev.clubRoster.map((p) =>
          p.id === updatedProCard.id ? updatedProCard : p
        ),
        proProfile: {
          ...prev.proProfile,
          skillPoints: prev.proProfile.skillPoints - 1,
          jobSecurity: nextSecurity,
          squadStatus: getSquadStatusFromSecurity(nextSecurity),
        },
      };

      return recomputeAiLineupIfPro(nextState);
    });
  };

  const handleAcceptProOffer = (offer) => {
    if (!career || !isPlayerCareer) return;
    soundFX.transfer(career.muted);
    updateCareer((prev) => {
      if (!prev.proProfile) return prev;
      const cur = prev.proProfile;
      let nextSecurity = Math.min(100, cur.jobSecurity + (offer.securityBoost ?? 6));
      let nextClubName = cur.clubName;
      let nextClubShort = cur.clubShortCode;
      let nextClubColor = cur.clubColor;
      let nextOnLoanAt = cur.onLoanAt;
      let nextWage = cur.wageK;
      let nextYears = cur.contractYears;
      let nextSkillPts = cur.skillPoints;

      if (offer.type === 'RENEWAL') {
        nextWage = offer.wageK;
        nextYears = offer.contractYears;
      } else if (offer.type === 'LOAN') {
        nextOnLoanAt = offer.clubName;
        nextClubName = `${offer.clubName} (Loan)`;
        nextClubShort = offer.clubShortCode;
        nextClubColor = offer.clubColor;
        nextWage = offer.wageK;
        nextSkillPts += 1;
      } else if (offer.type === 'TRANSFER') {
        nextOnLoanAt = null;
        nextClubName = offer.clubName;
        nextClubShort = offer.clubShortCode;
        nextClubColor = offer.clubColor;
        nextWage = offer.wageK;
        nextYears = offer.contractYears;
        nextSecurity = Math.max(76, nextSecurity);
      }

      const nextProg = {
        ...prev.progression,
        [prev.proPlayerId]: {
          ...(prev.progression[prev.proPlayerId] ?? defaultPlayerProgression()),
          wageK: nextWage,
          contractYears: nextYears,
          squadRole: getSquadStatusFromSecurity(nextSecurity),
        },
      };

      const nextState = {
        ...prev,
        progression: nextProg,
        proProfile: {
          ...cur,
          clubName: nextClubName,
          clubShortCode: nextClubShort,
          clubColor: nextClubColor,
          onLoanAt: nextOnLoanAt,
          wageK: nextWage,
          contractYears: nextYears,
          skillPoints: nextSkillPts,
          jobSecurity: nextSecurity,
          squadStatus: getSquadStatusFromSecurity(nextSecurity),
          incomingProOffers: cur.incomingProOffers.filter((o) => o.id !== offer.id),
        },
        lastTrainingReport: `Signed ${offer.headline}! Squad status: ${getSquadStatusFromSecurity(
          nextSecurity
        )}.`,
      };

      return recomputeAiLineupIfPro(nextState);
    });
  };

  const handleDeclineProOffer = (offerId) => {
    if (!career || !isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
      if (!prev.proProfile) return prev;
      return {
        ...prev,
        proProfile: {
          ...prev.proProfile,
          incomingProOffers: prev.proProfile.incomingProOffers.filter((o) => o.id !== offerId),
        },
      };
    });
  };

  const handleSwapSlotWithPlayer = (slotIndex, targetPlayerId) => {
    if (!career || isPlayerCareer) return;
    if ((career.progression[targetPlayerId]?.injuredMatchesLeft ?? 0) > 0) return;
    soundFX.click(globalSettings.muted);
    updateCareer((prev) => {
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

  const handleSwapPitchSlots = (slotA, slotB) => {
    if (!career || isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
      const nextXI = [...prev.startingXIIds];
      const temp = nextXI[slotA];
      nextXI[slotA] = nextXI[slotB];
      nextXI[slotB] = temp;
      return { ...prev, startingXIIds: nextXI };
    });
  };

  const handleChangeFormation = (formationId) => {
    if (!career || isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => ({
      ...prev,
      formationId,
      slotRoles: getDefaultRolesForFormation(formationId),
    }));
  };

  const handleChangeSlotRole = (slotIndex, role) => {
    if (!career || isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
      const nextRoles = [...prev.slotRoles];
      nextRoles[slotIndex] = role;
      return { ...prev, slotRoles: nextRoles };
    });
  };

  const handleChangeMentality = (mentality) => {
    if (!career || isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => ({ ...prev, mentality }));
  };

  const handleToggleBoost = (boostId) => {
    if (!career || isPlayerCareer) return;
    soundFX.click(career.muted);
    updateCareer((prev) => {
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

  const handleRunTraining = (focus) => {
    if (!career) return;
    soundFX.click(globalSettings.muted);
    updateCareer((prev) => {
      if (prev.trainingCompletedThisWeek) return prev;

      const { nextProg, nextMorale, breakthroughs, trainingInjuries } = executeTrainingStep(
        prev.clubRoster,
        prev.progression,
        prev.morale,
        focus
      );

      const focusLabelMap = {
        sharpness: 'Sharpness & Finishing Drills',
        tactical: 'FC IQ Tactical Pressing',
        recovery: 'Recovery & Active Rest',
        youth: 'La Masia Youth Accelerator',
      };

      const nextSchedule = { ...prev.trainingSchedule };
      delete nextSchedule[prev.currentDate];

      if (prev.mode === 'PLAYER' && prev.proProfile) {
        const xpGain = PRO_TRAINING_XP[focus] ?? 24;
        const secGain = focus === 'tactical' ? 2 : 1;
        let xp = prev.proProfile.skillXp + xpGain;
        let pts = prev.proProfile.skillPoints;
        let earnedPts = 0;
        while (xp >= 100) {
          xp -= 100;
          pts += 1;
          earnedPts += 1;
        }

        const baseProProfile = {
          ...prev.proProfile,
          skillXp: xp,
          skillPoints: pts,
          seasonStats: {
            ...prev.proProfile.seasonStats,
            trainingSessions: prev.proProfile.seasonStats.trainingSessions + 1,
          },
        };
        const objEval = applyProObjectivesAndSecurity(baseProProfile, prev, secGain);
        const ptMsg = earnedPts > 0 ? ` Earned +${earnedPts} Skill Point!` : '';
        const objMsg =
          objEval.newlyCompletedTitles.length > 0
            ? ` Objective Completed: ${objEval.newlyCompletedTitles.join(', ')}!`
            : '';

        const updatedState = {
          ...prev,
          progression: nextProg,
          morale: nextMorale,
          proProfile: objEval.updatedProfile,
          trainingSchedule: nextSchedule,
          trainingCompletedThisWeek: true,
          totalTrainingSessions: (prev.totalTrainingSessions ?? 0) + 1,
          lastTrainingReport: `Completed ${focusLabelMap[focus]}: +${xpGain} Skill XP · +${secGain}% Trust.${ptMsg}${objMsg}`,
        };

        return recomputeAiLineupIfPro(updatedState);
      }

      const avgFit = Math.round(
        prev.clubRoster.reduce((sum, p) => sum + nextProg[p.id].fitness, 0) /
          Math.max(1, prev.clubRoster.length)
      );
      const avgSharp = Math.round(
        prev.clubRoster.reduce((sum, p) => sum + nextProg[p.id].sharpness, 0) /
          Math.max(1, prev.clubRoster.length)
      );

      const breakthroughMsg =
        breakthroughs.length > 0
          ? ` OVR Growth (+1 OVR): ${breakthroughs.join(', ')}!`
          : '';
      const injuryMsg =
        trainingInjuries.length > 0
          ? ` Overtraining Injury (1 match): ${trainingInjuries.join(', ')}.`
          : '';
      const nextXI = ensureHealthyStartingXI(prev.clubRoster, prev.startingXIIds, nextProg);

      return {
        ...prev,
        startingXIIds: nextXI,
        progression: nextProg,
        morale: nextMorale,
        trainingSchedule: nextSchedule,
        trainingCompletedThisWeek: true,
        totalTrainingSessions: (prev.totalTrainingSessions ?? 0) + 1,
        lastTrainingReport: `Completed ${focusLabelMap[focus]}. Squad Avg Fitness ${avgFit}% · Avg Sharpness ${avgSharp}.${breakthroughMsg}${injuryMsg}`,
      };
    });
  };

  const handleUnlockSkillPlayer = (player, costPoints) => {
    if (!career || isPlayerCareer) return;
    if (player.rarity === 'legend') {
      soundFX.legendReveal(globalSettings.muted);
    } else {
      soundFX.transfer(globalSettings.muted);
    }
    const isLaMasiaYouth = LA_MASIA_PACK_POOL.some((p) => p.id === player.id);
    updateCareer((prev) => {
      if (prev.uclPoints < costPoints) return prev;
      if (prev.clubRoster.some((p) => p.id === player.id)) return prev;
      return {
        ...prev,
        clubRoster: [...prev.clubRoster, player],
        youthPromotionsCount:
          (prev.youthPromotionsCount ?? 0) + (isLaMasiaYouth ? 1 : 0),
        progression: {
          ...prev.progression,
          [player.id]: {
            fitness: 96,
            sharpness: 78,
            devXp: 0,
            ovrBonus: 0,
            injuredMatchesLeft: 0,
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

  const handleCompleteNegotiatedTransfer = (deal) => {
    if (!career || isPlayerCareer) return;
    soundFX.transfer(career.muted);
    updateCareer((prev) => {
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

  const handleNegotiationWalkAway = (playerId) => {
    if (!career || isPlayerCareer) return;
    updateCareer((prev) => {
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

  const handleSellClubPlayer = (playerId, refundM) => {
    if (!career || isPlayerCareer) return;
    soundFX.transfer(career.muted);
    updateCareer((prev) => {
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

  const handleMatchFinished = (result) => {
    if (!career) return;

    const finalizeProMatchState = (nextState, wonMatch, trophyWonCount = 0) => {
      if (nextState.mode !== 'PLAYER' || !nextState.proProfile) return nextState;
      const pm = result.proMatchStats;
      const played = pm && pm.minutesPlayed > 0;

      const playedFixture = nextState.calendarFixtures.find((f) => f.id === result.fixtureId);
      const fixtureLabel = playedFixture
        ? `${playedFixture.roundLabel} vs ${playedFixture.opponentShortCode}`
        : 'Matchday';
      const scoreline = `${result.barcaGoals}-${result.opponentGoals}`;

      let skillXpEarned = 8;
      let securityDelta = 0;

      const prevSeason = nextState.proProfile.seasonStats;
      const prevCareer = nextState.proProfile.careerStats;
      let updatedSeason = prevSeason;
      let updatedCareer = {
        ...prevCareer,
        trophiesWon: prevCareer.trophiesWon + trophyWonCount,
      };

      if (played) {
        skillXpEarned =
          Math.round(pm.matchRating * 5) +
          pm.goals * 16 +
          pm.assists * 12 +
          (pm.motm ? 18 : 0) +
          (pm.cleanSheet ? 10 : 0);

        if (pm.matchRating >= 8.0) securityDelta = 5;
        else if (pm.matchRating >= 7.2) securityDelta = 3;
        else if (pm.matchRating >= 6.5) securityDelta = 1;
        else if (pm.matchRating < 6.0) securityDelta = -4;
        else securityDelta = -1;

        if (wonMatch) securityDelta += 1;
        if (pm.motm) securityDelta += 1;

        updatedSeason = {
          ...prevSeason,
          appearances: prevSeason.appearances + 1,
          starts: prevSeason.starts + (pm.started ? 1 : 0),
          subAppearances: prevSeason.subAppearances + (pm.started ? 0 : 1),
          goals: prevSeason.goals + pm.goals,
          assists: prevSeason.assists + pm.assists,
          cleanSheets: prevSeason.cleanSheets + (pm.cleanSheet ? 1 : 0),
          saves: prevSeason.saves + pm.saves,
          motmAwards: prevSeason.motmAwards + (pm.motm ? 1 : 0),
          ratingSum: Number((prevSeason.ratingSum + pm.matchRating).toFixed(1)),
          ratingCount: prevSeason.ratingCount + 1,
        };

        updatedCareer = {
          ...updatedCareer,
          appearances: prevCareer.appearances + 1,
          starts: prevCareer.starts + (pm.started ? 1 : 0),
          subAppearances: prevCareer.subAppearances + (pm.started ? 0 : 1),
          goals: prevCareer.goals + pm.goals,
          assists: prevCareer.assists + pm.assists,
          cleanSheets: prevCareer.cleanSheets + (pm.cleanSheet ? 1 : 0),
          saves: prevCareer.saves + pm.saves,
          motmAwards: prevCareer.motmAwards + (pm.motm ? 1 : 0),
          ratingSum: Number((prevCareer.ratingSum + pm.matchRating).toFixed(1)),
          ratingCount: prevCareer.ratingCount + 1,
        };
      }

      let xp = nextState.proProfile.skillXp + skillXpEarned;
      let pts = nextState.proProfile.skillPoints;
      while (xp >= 100) {
        xp -= 100;
        pts += 1;
      }

      const baseProfile = {
        ...nextState.proProfile,
        skillXp: xp,
        skillPoints: pts,
        seasonStats: updatedSeason,
        careerStats: updatedCareer,
      };

      const objEval = applyProObjectivesAndSecurity(baseProfile, nextState, securityDelta);

      const finalProfile = {
        ...objEval.updatedProfile,
        lastMatchProReport: {
          fixtureLabel,
          scoreline,
          matchRating: played ? pm.matchRating : 6.0,
          minutesPlayed: pm?.minutesPlayed ?? 0,
          goals: pm?.goals ?? 0,
          assists: pm?.assists ?? 0,
          skillXpEarned,
          securityDelta: objEval.totalSecurityDelta,
        },
      };

      return recomputeAiLineupIfPro({
        ...nextState,
        proProfile: finalProfile,
        pendingPressScenario: null,
      });
    };

    updateCareer((prev) => {
      const wonMatch =
        result.barcaGoals > result.opponentGoals ||
        (result.decidedByPenalties && Boolean(result.barcaWonTie));
      const drewMatch =
        result.barcaGoals === result.opponentGoals && !result.decidedByPenalties;
      const cleanSheet = result.opponentGoals === 0;
      const highPossessionWin = wonMatch && result.possession >= 56;
      const penaltyWin = result.decidedByPenalties && Boolean(result.barcaWonTie);

      // Persistent player progression, fatigue recovery & injury updates
      const playedSet = new Set(result.playedPlayerIds);
      const nextProgression = {};
      const matchBreakthroughs = [];
      const newlyInjured = [];

      prev.clubRoster.forEach((p) => {
        const cur = prev.progression[p.id] ?? defaultPlayerProgression();
        let fitness = cur.fitness;
        let sharpness = cur.sharpness;
        let devXp = cur.devXp;
        let ovrBonus = cur.ovrBonus;
        let form = cur.form;
        let injuredMatchesLeft = cur.injuredMatchesLeft ?? 0;

        if (playedSet.has(p.id)) {
          const endStam = result.finalStaminaMap[p.id] ?? Math.max(28, cur.fitness - 24);
          fitness = Math.max(36, Math.min(98, Math.round(endStam + 9)));
          sharpness = Math.min(100, cur.sharpness + 4);
          const xpGain = wonMatch ? (p.age <= 23 ? 10 : 5) : p.age <= 23 ? 6 : 3;
          devXp += xpGain;
          form =
            wonMatch && result.barcaGoals >= 2
              ? 'On Fire'
              : wonMatch || drewMatch
              ? 'Good'
              : 'Steady';

          if (
            injuredMatchesLeft === 0 &&
            endStam < diffProf.injuryRiskThreshold &&
            Math.random() < diffProf.injuryRiskRate
          ) {
            injuredMatchesLeft = endStam < 45 ? 2 : 1;
            newlyInjured.push(`${p.shortName} (${injuredMatchesLeft}M)`);
          }
        } else {
          fitness = Math.min(100, cur.fitness + 8);
          sharpness = Math.max(45, cur.sharpness - 2);
          devXp += p.age <= 23 ? 3 : 1;
          form = wonMatch ? 'Good' : cur.form;
          if (injuredMatchesLeft > 0) {
            injuredMatchesLeft = Math.max(0, injuredMatchesLeft - 1);
          }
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
          injuredMatchesLeft,
          form,
        };
      });

      const nextStartingXI =
        prev.mode === 'MANAGER'
          ? ensureHealthyStartingXI(prev.clubRoster, prev.startingXIIds, nextProgression)
          : prev.startingXIIds;

      const noticeParts = [];
      if (matchBreakthroughs.length > 0) {
        noticeParts.push(`OVR Breakthrough (+1 OVR): ${matchBreakthroughs.join(', ')}`);
      }
      if (newlyInjured.length > 0) {
        noticeParts.push(`Medical Room Injuries: ${newlyInjured.join(', ')} — rotate fatigued starters!`);
      }
      const matchGrowthNotice = noticeParts.length > 0 ? noticeParts.join(' · ') : null;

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
      rewardBudget = Number((rewardBudget * diffProf.rewardBudgetMult).toFixed(1));

      let boardDelta = 0;
      let moraleDelta = 0;
      if (wonMatch) {
        boardDelta += 2 + (cleanSheet ? 1 : 0) + (result.barcaGoals - result.opponentGoals >= 3 ? 1 : 0);
        moraleDelta += 3;
      } else if (drewMatch) {
        boardDelta += globalSettings.difficulty >= 75 ? -1 : 0;
      } else {
        const heavyDefeat = result.opponentGoals - result.barcaGoals >= 2;
        boardDelta -= Math.round((4 + (heavyDefeat ? 3 : 0)) * diffProf.boardPenaltyMult);
        moraleDelta -= heavyDefeat ? 6 : 4;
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

        let domesticTrophiesWon = 0;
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
            domesticTrophiesWon += 1;
            rewardBudget += Number((8 * diffProf.rewardBudgetMult).toFixed(1));
            rewardPoints += 100;
            boardDelta += 5;
          } else {
            boardDelta -= Math.round(5 * diffProf.boardPenaltyMult);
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
              domesticTrophiesWon += 1;
              rewardBudget += Number((12 * diffProf.rewardBudgetMult).toFixed(1));
              rewardPoints += 140;
              boardDelta += 7;
            }
          } else {
            cupEliminated = true;
            boardDelta -= Math.round(8 * diffProf.boardPenaltyMult);
            // Remove remaining Copa del Rey unplayed fixtures
            updatedCalendar = updatedCalendar.filter(
              (f) => f.competition !== 'COPA_DEL_REY' || f.played
            );
          }
        }

        const nextBoard = Math.max(0, Math.min(100, prev.boardConfidence + boardDelta));
        const nextMorale = Math.max(20, Math.min(100, prev.morale + moraleDelta));
        const isSacked = prev.mode === 'MANAGER' && nextBoard <= diffProf.sackThreshold;

        const scenario =
          prev.mode === 'PLAYER' || isSacked
            ? null
            : getPressScenario(wonMatch, drewMatch, opponentName, false, false);

        return finalizeProMatchState(
          {
            ...prev,
            startingXIIds: nextStartingXI,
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
            morale: nextMorale,
            boardConfidence: nextBoard,
            campaignStatus: isSacked ? 'SACKED' : prev.campaignStatus,
            uclPoints: prev.uclPoints + rewardPoints,
            transferBudgetM: Math.max(0, Number((prev.transferBudgetM + rewardBudget).toFixed(1))),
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
          },
          wonMatch,
          domesticTrophiesWon
        );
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
            rewardBudget += Number((12 * diffProf.rewardBudgetMult).toFixed(1));
            boardDelta += 6;
          } else {
            nextCampaignStatus = 'ELIMINATED';
            rewardBudget -= 15;
            boardDelta -= Math.round(16 * diffProf.boardPenaltyMult);
          }
        }

        const nextBoard = Math.max(0, Math.min(100, prev.boardConfidence + boardDelta));
        const nextMorale = Math.max(20, Math.min(100, prev.morale + moraleDelta));
        const isSacked = prev.mode === 'MANAGER' && nextBoard <= diffProf.sackThreshold;
        if (isSacked) {
          nextCampaignStatus = 'SACKED';
        }

        const scenario =
          prev.mode === 'PLAYER' || isSacked
            ? null
            : getPressScenario(
                wonMatch,
                drewMatch,
                opponentName,
                nextCampaignPhase === 'KNOCKOUTS',
                false
              );

        return finalizeProMatchState(
          {
            ...prev,
            startingXIIds: nextStartingXI,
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
            morale: nextMorale,
            boardConfidence: nextBoard,
            campaignStatus: nextCampaignStatus,
            uclPoints: prev.uclPoints + rewardPoints,
            transferBudgetM: Math.max(0, Number((prev.transferBudgetM + rewardBudget).toFixed(1))),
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
          },
          wonMatch,
          0
        );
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
            rewardBudget += Number((35 * diffProf.rewardBudgetMult).toFixed(1));
            boardDelta += 15;
          } else {
            rewardPoints += 180;
            rewardBudget += Number((16 * diffProf.rewardBudgetMult).toFixed(1));
            boardDelta += 5;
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
          boardDelta -= Math.round(10 * diffProf.boardPenaltyMult);
        }
      }

      const nextBoard = Math.max(0, Math.min(100, prev.boardConfidence + boardDelta));
      const nextMorale = Math.max(20, Math.min(100, prev.morale + moraleDelta));
      const isSacked = prev.mode === 'MANAGER' && nextBoard <= diffProf.sackThreshold;
      if (isSacked) {
        nextCampaignStatus = 'SACKED';
      }

      const highestRoundReached =
        ROUND_ORDER_VALUE[nextRound] > ROUND_ORDER_VALUE[prev.skillStats.highestRoundReached]
          ? nextRound
          : prev.skillStats.highestRoundReached;

      const scenario =
        prev.mode === 'PLAYER' || isSacked
          ? null
          : getPressScenario(
              wonMatch,
              drewMatch,
              opponentName,
              Boolean(tieEnded && result.barcaWonTie),
              isFinal
            );

      const uclTrophyCount = tieEnded && result.barcaWonTie && isFinal ? 1 : 0;

      return finalizeProMatchState(
        {
          ...prev,
          startingXIIds: nextStartingXI,
          progression: nextProgression,
          trainingCompletedThisWeek: false,
          lastTrainingReport: matchGrowthNotice,
          calendarFixtures: updatedCalendar,
          bracketTies: updatedTies,
          currentRound: nextRound,
          activeTieId: nextTieId,
          morale: nextMorale,
          boardConfidence: nextBoard,
          campaignStatus: nextCampaignStatus,
          uclTitlesWon,
          uclPoints: prev.uclPoints + rewardPoints,
          transferBudgetM: Math.max(0, Number((prev.transferBudgetM + rewardBudget).toFixed(1))),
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
        },
        wonMatch,
        uclTrophyCount
      );
    });

    if (career.mode === 'PLAYER') {
      setActiveTab('pro');
    }
  };

  const handleSelectPressOption = (option) => {
    if (!career) return;
    soundFX.click(globalSettings.muted);
    const nextBoardEstimate = Math.max(0, Math.min(100, career.boardConfidence + option.confidenceDelta));
    const sackedByPress = career.mode === 'MANAGER' && nextBoardEstimate <= diffProf.sackThreshold;
    const endedUcl = career.campaignStatus !== 'ACTIVE' || sackedByPress;

    updateCareer((prev) => {
      const nextBoard = Math.max(0, Math.min(100, prev.boardConfidence + option.confidenceDelta));
      const sacked = prev.mode === 'MANAGER' && nextBoard <= diffProf.sackThreshold;
      return {
        ...prev,
        morale: Math.max(20, Math.min(100, prev.morale + option.moraleDelta)),
        boardConfidence: nextBoard,
        campaignStatus: sacked ? 'SACKED' : prev.campaignStatus,
        uclPoints: prev.uclPoints + option.pointsDelta,
        pendingPressScenario: null,
      };
    });

    setActiveTab(career.mode === 'PLAYER' ? 'pro' : 'bracket');
    if (endedUcl) {
      setShowOutcomeModal(true);
    }
  };

  const handleLoadSlot = (slotId) => {
    const env = slotStore.slots[slotId];
    if (!env) return;
    soundFX.click(Boolean(env.careerState?.muted));
    setSlotStore((prev) => ({
      ...prev,
      activeSlotId: slotId,
    }));
    setShowCareerHub(false);
    setShowOutcomeModal(false);
    setActiveTab(env.mode === 'PLAYER' ? 'pro' : 'squad');
  };

  const handleDeleteSlot = (slotId) => {
    soundFX.click(Boolean(career?.muted));
    setSlotStore((prev) => {
      const nextSlots = {
        ...prev.slots,
        [slotId]: null,
      };
      let nextActiveId = prev.activeSlotId;
      if (prev.activeSlotId === slotId) {
        nextActiveId =
          Object.keys(nextSlots).find((k) => nextSlots[k] !== null) ?? null;
      }
      const nextEnv = nextActiveId ? nextSlots[nextActiveId] : null;
      if (nextEnv) {
        setActiveTab(nextEnv.mode === 'PLAYER' ? 'pro' : 'squad');
      } else {
        setShowCareerHub(true);
      }
      return {
        ...prev,
        activeSlotId: nextActiveId,
        slots: nextSlots,
      };
    });
  };

  const handleStartNewManagerCareer = (slotId) => {
    soundFX.click(Boolean(globalSettings.muted));
    const freshManager = buildInitialCareerState();
    const envelope = buildSlotEnvelope(slotId, {
      ...freshManager,
      muted: Boolean(globalSettings.muted),
    });
    setSlotStore((prev) => ({
      ...prev,
      activeSlotId: slotId,
      slots: {
        ...prev.slots,
        [slotId]: envelope,
      },
    }));
    setShowCareerHub(false);
    setShowOutcomeModal(false);
    setActiveTab('squad');
  };

  const handleStartNewPlayerCareer = (slotId) => {
    if (!slotStore.playerCareerUnlocked) return;
    soundFX.click(Boolean(globalSettings.muted));
    setCreatingSlotId(slotId);
  };

  const handleCreateProspect = (formData) => {
    soundFX.legendReveal(Boolean(globalSettings.muted));
    const newState = {
      ...buildPlayerCareerState(formData),
      muted: Boolean(globalSettings.muted),
    };
    const envelope = buildSlotEnvelope(formData.slotId, newState);
    setSlotStore((prev) => ({
      ...prev,
      activeSlotId: formData.slotId,
      slots: {
        ...prev.slots,
        [formData.slotId]: envelope,
      },
    }));
    setCreatingSlotId(null);
    setShowCareerHub(false);
    setShowOutcomeModal(false);
    setActiveTab('pro');
  };

  const handleResetCareer = () => {
    if (!career || !slotStore.activeSlotId) return;
    soundFX.click(globalSettings.muted);
    if (career.mode === 'PLAYER') {
      setCreatingSlotId(slotStore.activeSlotId);
      return;
    }
    const fresh = {
      ...buildInitialCareerState(),
      muted: Boolean(globalSettings.muted),
    };
    updateCareer(fresh);
    lastAutoOpenedLetterRef.current = null;
    setShowOutcomeModal(false);
    setActiveTab('squad');
  };

  return (
    <div className="min-h-screen bg-carbon-mesh text-[#F4F6F8] flex flex-col">
      {career && (
        <>
          <TopNav
            mode={career.mode ?? 'MANAGER'}
            campaignStatus={career.campaignStatus}
            proPlayer={proPlayer}
            proProfile={career.proProfile}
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
            difficulty={globalSettings.difficulty}
            lettersUnlockedCount={career.unlockedLetterIds?.length ?? 0}
            unreadLettersCount={career.unreadLetterIds?.length ?? 0}
            onOpenLetters={() => {
              soundFX.click(globalSettings.muted);
              setActiveLetterId(
                career.unreadLetterIds?.[0] ??
                  career.unlockedLetterIds?.[career.unlockedLetterIds.length - 1] ??
                  null
              );
              setShowLetters(true);
            }}
            onOpenSettings={() => {
              soundFX.click(globalSettings.muted);
              setShowSettings(true);
            }}
            onAdvanceCalendar={handleAdvanceCalendar}
            onGoToMatchday={() => {
              soundFX.click(globalSettings.muted);
              setActiveTab('matchday');
            }}
            onStartNewSeason={handleStartNewSeason}
            onResetCareer={handleResetCareer}
            onOpenCareerSlots={() => {
              soundFX.click(globalSettings.muted);
              setShowCareerHub(true);
            }}
          />

          <main className="flex-1 pb-12">
            {isPlayerCareer && activeTab === 'pro' && (
              <PlayerCareerHub
                proPlayer={proPlayer}
                proProgression={proPlayer ? career.progression[proPlayer.id] : null}
                proProfile={career.proProfile}
                seasonStartYear={career.seasonStartYear}
                currentDate={career.currentDate}
                nextFixture={nextCalendarFixture}
                proMatchSelection={career.proMatchSelection}
                onUpgradeStat={handleUpgradeProStat}
                onAcceptOffer={handleAcceptProOffer}
                onDeclineOffer={handleDeclineProOffer}
                onGoToTraining={() => handleSelectTab('training')}
                onGoToMatchday={() => handleSelectTab('matchday')}
                onAdvanceCalendar={handleAdvanceCalendar}
                onDismissSeasonReview={() =>
                  updateCareer((prev) => ({
                    ...prev,
                    proProfile: prev.proProfile
                      ? { ...prev.proProfile, lastSeasonReview: null }
                      : null,
                  }))
                }
              />
            )}

            {activeTab === 'squad' && (
              <SquadBuilder
                isPlayerCareer={isPlayerCareer}
                proPlayerId={career.proPlayerId}
                proMatchSelection={career.proMatchSelection}
                proProfile={career.proProfile}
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
                isPlayerCareer={isPlayerCareer}
                proPlayerId={career.proPlayerId}
                proProfile={career.proProfile}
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

            {!isPlayerCareer && activeTab === 'transfers' && (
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
                isPlayerCareer={isPlayerCareer}
                campaignStatus={career.campaignStatus}
                difficulty={globalSettings.difficulty}
                defaultSimSpeed={globalSettings.defaultSimSpeed}
                proPlayer={proPlayer}
                proMatchSelection={career.proMatchSelection}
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
                onResetCareer={handleResetCareer}
                onPlayWhistle={() => soundFX.whistle(globalSettings.muted)}
                onPlayGoal={() => soundFX.goal(globalSettings.muted)}
                onPlayPenalty={(scored) => soundFX.penaltyKick(globalSettings.muted, scored)}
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
              playerCareerUnlockedNotice={playerUnlockBanner}
              onResetCareer={handleResetCareer}
              onDismiss={() => setShowOutcomeModal(false)}
            />
          )}
        </>
      )}

      {showLetters && career && !isPlayerCareer && (
        <LettersModal
          career={career}
          unlockedLetterIds={career.unlockedLetterIds ?? []}
          unreadLetterIds={career.unreadLetterIds ?? []}
          initialLetterId={activeLetterId}
          onMarkLetterRead={handleMarkLetterRead}
          onClose={() => {
            setShowLetters(false);
            setActiveLetterId(null);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={globalSettings}
          isPlayerCareer={isPlayerCareer}
          onUpdateSettings={handleUpdateSettings}
          onOpenCareerSlots={() => setShowCareerHub(true)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {(!career || showCareerHub) && !creatingSlotId && (
        <CareerSlotsHub
          slots={slotStore.slots}
          activeSlotId={slotStore.activeSlotId}
          playerCareerUnlocked={slotStore.playerCareerUnlocked}
          canClose={Boolean(career)}
          onClose={() => setShowCareerHub(false)}
          onLoadSlot={handleLoadSlot}
          onStartNewManagerCareer={handleStartNewManagerCareer}
          onStartNewPlayerCareer={handleStartNewPlayerCareer}
          onDeleteSlot={handleDeleteSlot}
        />
      )}

      {creatingSlotId && (
        <CreateProspectModal
          slotId={creatingSlotId}
          canCancel={Boolean(career || Object.values(slotStore.slots).some(Boolean))}
          onCancel={() => setCreatingSlotId(null)}
          onCreateProspect={handleCreateProspect}
        />
      )}
    </div>
  );
}
