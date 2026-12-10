import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  FastForward,
  Megaphone,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Zap,
  ShieldAlert,
  CalendarDays,
} from 'lucide-react';
import { MATCHDAY_BOOSTS } from '../data/players';
import {
  CalendarFixture,
  ClubTeam,
  CommentaryItem,
  CompetitionType,
  KeyHighlightChoice,
  KeyHighlightEvent,
  KnockoutTie,
  MatchPhase,
  Mentality,
  PenaltyDirection,
  PenaltyKickRecord,
  PlayerCard,
  PlayerProgression,
  ShoutType,
  SquadMetrics,
} from '../types/game';
import { formatDisplayDate } from '../utils/calendar';
import {
  computeBarcaAttackDefenseModifiers,
  generateKeyHighlight,
  pickOpponentStar,
  pickRandomAssister,
  pickRandomAttacker,
  pickRandomDefender,
  simulateSingleLegGoals,
} from '../utils/matchEngine';
import { BarcaCrest } from './BarcaCrest';

interface MatchdaySimulatorProps {
  currentDate: string;
  nextCalendarFixture: CalendarFixture | null;
  activeTie: KnockoutTie | null;
  startingXI: PlayerCard[];
  benchPlayers: PlayerCard[];
  progression: Record<string, PlayerProgression>;
  metrics: SquadMetrics;
  mentality: Mentality;
  activeBoostIds: string[];
  morale: number;
  onMatchFinished: (result: {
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
  }) => void;
  onAdvanceToNextMatch: () => void;
  onPlayWhistle: () => void;
  onPlayGoal: () => void;
  onPlayPenalty: (scored: boolean) => void;
  onGoToBracket: () => void;
}

const SHOUT_CONFIG: Array<{ id: ShoutType; label: string; detail: string }> = [
  { id: 'encourage', label: 'Encourage', detail: 'Calms nerves · +1.2 ATT/DEF' },
  { id: 'demand-more', label: 'Demand More', detail: 'Lifts tempo · +2.0 ATT / +1.0 DEF' },
  { id: 'all-out-attack', label: 'All-Out Attack', detail: 'High risk · +4.5 ATT / -2.8 DEF' },
];

const DIRECTIONS: Array<{ id: PenaltyDirection; label: string }> = [
  { id: 'left', label: 'Left' },
  { id: 'center', label: 'Center' },
  { id: 'right', label: 'Right' },
];

function buildHighlightSchedule(): number[] {
  const jitter = (base: number) => base + Math.floor(Math.random() * 5) - 2;
  return [jitter(18), jitter(40), jitter(65), jitter(82)];
}

export const MatchdaySimulator: React.FC<MatchdaySimulatorProps> = ({
  currentDate,
  nextCalendarFixture,
  activeTie,
  startingXI,
  benchPlayers,
  progression,
  metrics,
  mentality,
  activeBoostIds,
  morale,
  onMatchFinished,
  onAdvanceToNextMatch,
  onPlayWhistle,
  onPlayGoal,
  onPlayPenalty,
  onGoToBracket,
}) => {
  const [stadiumImgError, setStadiumImgError] = useState(false);

  const isMatchDayToday = Boolean(
    nextCalendarFixture && !nextCalendarFixture.played && nextCalendarFixture.date <= currentDate
  );

  const fixture = nextCalendarFixture;
  const isUcl = fixture?.competition === 'UCL';
  const isUclLeague = isUcl && fixture?.uclMode === 'league';
  const isUclKnockout = isUcl && fixture?.uclMode === 'knockout';
  const isDomesticCup =
    fixture?.competition === 'COPA_DEL_REY' || fixture?.competition === 'SUPERCOPA';

  const legNumber: 1 | 2 = fixture?.uclLegNumber ?? 1;
  const isFinal =
    (isUclKnockout && activeTie?.round === 'FINAL') ||
    fixture?.roundLabel.toLowerCase().includes('final') === true;

  const opponent: ClubTeam = useMemo(() => {
    if (!fixture) {
      return {
        id: 'realmadrid',
        name: 'Real Madrid',
        shortCode: 'RMA',
        ovr: 89,
        att: 91,
        mid: 88,
        def: 87,
        primaryColor: '#1E293B',
        secondaryColor: '#D4AF37',
        starPlayers: ['Kylian Mbappé', 'Vinícius Jr.'],
        goalkeeper: 'Thibaut Courtois',
      };
    }
    return {
      id: fixture.opponentId,
      name: fixture.opponentName,
      shortCode: fixture.opponentShortCode,
      ovr: fixture.opponentOvr,
      att: fixture.opponentAtt,
      mid: fixture.opponentMid,
      def: fixture.opponentDef,
      primaryColor: fixture.opponentColor,
      secondaryColor: '#FFFFFF',
      starPlayers: fixture.opponentStars,
      goalkeeper: fixture.opponentGoalkeeper,
    };
  }, [fixture]);

  const isBarcaHome = fixture?.isHome ?? true;

  // Match-local lineup, stamina & played tracking
  const [lineup, setLineup] = useState<PlayerCard[]>(startingXI);
  const [availableBench, setAvailableBench] = useState<PlayerCard[]>(benchPlayers);
  const [playedIds, setPlayedIds] = useState<string[]>(() => startingXI.map((p) => p.id));
  const [staminaMap, setStaminaMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    startingXI.forEach((p) => {
      map[p.id] = Math.max(35, Math.round(progression[p.id]?.fitness ?? 95));
    });
    return map;
  });
  const [subsUsed, setSubsUsed] = useState(0);
  const [selectedPitchSubIdx, setSelectedPitchSubIdx] = useState<number | null>(null);

  // Live Clock & Match State
  const [phase, setPhase] = useState<MatchPhase>('PRE_MATCH');
  const [minute, setMinute] = useState(0);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [paused, setPaused] = useState(false);

  const [barcaGoals, setBarcaGoals] = useState(0);
  const [oppGoals, setOppGoals] = useState(0);
  const [possession, setPossession] = useState(56);
  const [barcaShots, setBarcaShots] = useState(0);
  const [oppShots, setOppShots] = useState(0);
  const [barcaXg, setBarcaXg] = useState(0);
  const [oppXg, setOppXg] = useState(0);

  // Interactive Key Highlights
  const [highlightSchedule, setHighlightSchedule] = useState<number[]>(() => buildHighlightSchedule());
  const triggeredHighlightsRef = useRef<Set<number>>(new Set());
  const [activeHighlight, setActiveHighlight] = useState<KeyHighlightEvent | null>(null);

  // 2D Radar coordinates
  const [ballPos, setBallPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [ballZone, setBallZone] = useState<'def' | 'mid' | 'att'>('mid');

  // Shouts
  const [activeShout, setActiveShout] = useState<ShoutType | null>(null);
  const [shoutDurationLeft, setShoutDurationLeft] = useState(0);
  const [shoutCooldown, setShoutCooldown] = useState(0);

  // Commentary
  const [commentary, setCommentary] = useState<CommentaryItem[]>([]);

  // Interactive Penalty Shootout State
  const [penTurn, setPenTurn] = useState<'barca' | 'opponent'>('barca');
  const [penRound, setPenRound] = useState(1);
  const [penRecords, setPenRecords] = useState<PenaltyKickRecord[]>([]);
  const [penLastOutcome, setPenLastOutcome] = useState<string>(
    'Choose corner for Barcelona’s first kick!'
  );
  const [penFinishedWinner, setPenFinishedWinner] = useState<'barca' | 'opponent' | null>(null);

  const resultSubmittedRef = useRef(false);
  const fixtureKey = fixture?.id ?? 'none';

  // Reset match state cleanly when fixture changes
  useEffect(() => {
    setLineup(startingXI);
    setAvailableBench(benchPlayers);
    setPlayedIds(startingXI.map((p) => p.id));
    const map: Record<string, number> = {};
    startingXI.forEach((p) => {
      map[p.id] = Math.max(35, Math.round(progression[p.id]?.fitness ?? 95));
    });
    setStaminaMap(map);
    setSubsUsed(0);
    setSelectedPitchSubIdx(null);
    setPhase('PRE_MATCH');
    setMinute(0);
    setPaused(false);
    setBarcaGoals(0);
    setOppGoals(0);
    setPossession(56);
    setBarcaShots(0);
    setOppShots(0);
    setBarcaXg(0);
    setOppXg(0);
    setHighlightSchedule(buildHighlightSchedule());
    triggeredHighlightsRef.current = new Set();
    setActiveHighlight(null);
    setBallPos({ x: 50, y: 50 });
    setBallZone('mid');
    setActiveShout(null);
    setShoutDurationLeft(0);
    setShoutCooldown(0);
    setCommentary([]);
    setPenTurn('barca');
    setPenRound(1);
    setPenRecords([]);
    setPenLastOutcome('Choose corner for Barcelona’s first kick!');
    setPenFinishedWinner(null);
    resultSubmittedRef.current = false;
  }, [fixtureKey]);

  const activeBoosts = useMemo(
    () => MATCHDAY_BOOSTS.filter((b) => activeBoostIds.includes(b.id)),
    [activeBoostIds]
  );

  const currentLineupOvr = useMemo(() => {
    if (lineup.length === 0) return metrics.teamOvr;
    const avgOvr =
      lineup.reduce((s, p) => s + p.ovr + (progression[p.id]?.ovrBonus ?? 0), 0) / lineup.length;
    return Math.round(
      avgOvr + (metrics.totalChemistry >= 28 ? 1.5 : 0) + metrics.fcIqBonusTotal * 0.12
    );
  }, [lineup, metrics, progression]);

  const priorBarcaGoals =
    isUclKnockout && activeTie && legNumber === 2
      ? activeTie.homeTeamId === 'barca'
        ? activeTie.leg1HomeGoals
        : activeTie.leg1AwayGoals
      : 0;

  const priorOppGoals =
    isUclKnockout && activeTie && legNumber === 2
      ? activeTie.homeTeamId === 'barca'
        ? activeTie.leg1AwayGoals
        : activeTie.leg1HomeGoals
      : 0;

  const aggBarca = priorBarcaGoals + barcaGoals;
  const aggOpp = priorOppGoals + oppGoals;

  const maxSubsAllowed = phase === 'EXTRA_TIME' ? 6 : 5;

  const addLog = (
    min: number,
    type: CommentaryItem['type'],
    text: string,
    team?: 'barca' | 'opponent',
    isExtraTime = false
  ) => {
    setCommentary((prev) => [
      {
        id: `${min}-${Math.random().toString(36).slice(2, 7)}`,
        minute: min,
        isExtraTime,
        type,
        team,
        text,
      },
      ...prev,
    ]);
  };

  const handleKickOff = () => {
    if (!fixture) return;
    onPlayWhistle();
    setPhase('FIRST_HALF');
    setPaused(false);
    addLog(
      1,
      'info',
      `Kick-off in ${fixture.roundLabel}! Barcelona ${isBarcaHome ? 'host' : 'visit'} ${
        opponent.name
      }.`
    );
  };

  const handleQuickSim = () => {
    if (!fixture || resultSubmittedRef.current) return;

    resultSubmittedRef.current = true;
    onPlayWhistle();

    const avgStartStamina =
      startingXI.reduce((s, p) => s + (progression[p.id]?.fitness ?? 95), 0) /
      Math.max(1, startingXI.length);

    const mods = computeBarcaAttackDefenseModifiers(
      currentLineupOvr,
      metrics.totalChemistry,
      mentality,
      activeBoosts,
      morale,
      avgStartStamina,
      null,
      metrics.fcIqBonusTotal
    );

    let simBarcaGoals = simulateSingleLegGoals(mods.attMod, opponent.def, isBarcaHome);
    let simOppGoals = simulateSingleLegGoals(opponent.att, mods.defMod, !isBarcaHome);
    const simPossession = Math.max(
      36,
      Math.min(72, Math.round(mods.possessionBias + (Math.random() - 0.5) * 6))
    );

    let decidedByPenalties = false;
    let penaltySummary: string | undefined;
    let barcaWonTie: boolean | undefined;

    const needsTieBreaker = isDomesticCup || (isUclKnockout && (isFinal || legNumber === 2));

    if (needsTieBreaker) {
      let totalBarca = (isUclKnockout ? priorBarcaGoals : 0) + simBarcaGoals;
      let totalOpp = (isUclKnockout ? priorOppGoals : 0) + simOppGoals;

      if (totalBarca === totalOpp) {
        if (Math.random() < 0.34) {
          simBarcaGoals += 1;
          totalBarca += 1;
        } else if (Math.random() < 0.3) {
          simOppGoals += 1;
          totalOpp += 1;
        }
      }

      if (totalBarca === totalOpp) {
        decidedByPenalties = true;
        const winScore = 4 + Math.floor(Math.random() * 2);
        const loseScore = winScore - 1;
        const barcaWinsPens = Math.random() + (currentLineupOvr - opponent.ovr) * 0.025 >= 0.48;
        barcaWonTie = barcaWinsPens;
        penaltySummary = barcaWinsPens ? `${winScore}-${loseScore} P` : `${loseScore}-${winScore} P`;
      } else {
        barcaWonTie = totalBarca > totalOpp;
      }
    }

    const drainBase = mentality === 'gegenpress' ? 28 : mentality === 'park-the-bus' ? 20 : 24;
    const simStaminaMap: Record<string, number> = {};
    startingXI.forEach((p) => {
      const startFit = progression[p.id]?.fitness ?? 95;
      simStaminaMap[p.id] = Math.max(28, Math.round(startFit - drainBase));
    });

    onMatchFinished({
      fixtureId: fixture.id,
      competition: fixture.competition,
      mode: isUclLeague ? 'league' : isUclKnockout ? 'knockout' : 'domestic',
      matchday: fixture.uclMatchday,
      tieId: fixture.uclTieId,
      legNumber: fixture.uclLegNumber,
      barcaGoals: simBarcaGoals,
      opponentGoals: simOppGoals,
      possession: simPossession,
      decidedByPenalties,
      penaltySummary,
      barcaWonTie,
      playedPlayerIds: startingXI.map((p) => p.id),
      finalStaminaMap: simStaminaMap,
    });
  };

  const handleResumeSecondHalf = () => {
    onPlayWhistle();
    setStaminaMap((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        next[k] = Math.min(100, next[k] + 8);
      });
      return next;
    });
    setPhase('SECOND_HALF');
    setPaused(false);
    addLog(46, 'info', 'Second half underway! 45 decisive minutes remain.');
  };

  const handleTriggerShout = (shoutId: ShoutType) => {
    if (
      shoutCooldown > 0 ||
      activeHighlight !== null ||
      (phase !== 'FIRST_HALF' && phase !== 'SECOND_HALF' && phase !== 'EXTRA_TIME')
    ) {
      return;
    }
    setActiveShout(shoutId);
    setShoutDurationLeft(12);
    setShoutCooldown(18);
    const label = SHOUT_CONFIG.find((s) => s.id === shoutId)?.label ?? shoutId;
    addLog(
      minute,
      'shout',
      `Touchline Shout: "${label}!" — the players respond immediately.`,
      'barca',
      minute > 90
    );
  };

  const handleMakeSubstitution = (benchPlayer: PlayerCard) => {
    if (selectedPitchSubIdx === null) return;
    if (subsUsed >= maxSubsAllowed) return;

    const outgoing = lineup[selectedPitchSubIdx];
    if (!outgoing) return;

    const nextLineup = [...lineup];
    nextLineup[selectedPitchSubIdx] = benchPlayer;

    setLineup(nextLineup);
    setAvailableBench((prev) => prev.filter((p) => p.id !== benchPlayer.id));
    setPlayedIds((prev) => (prev.includes(benchPlayer.id) ? prev : [...prev, benchPlayer.id]));
    setStaminaMap((prev) => ({
      ...prev,
      [benchPlayer.id]: Math.max(45, Math.round(progression[benchPlayer.id]?.fitness ?? 95)),
    }));
    setSubsUsed((c) => c + 1);
    setSelectedPitchSubIdx(null);

    addLog(
      Math.max(1, minute),
      'sub',
      `Substitution (${subsUsed + 1}/${maxSubsAllowed}): ${benchPlayer.shortName} replaces ${outgoing.shortName}.`,
      'barca',
      minute > 90
    );
  };

  const handleResolveHighlight = (choice: KeyHighlightChoice) => {
    if (!activeHighlight) return;
    const isSuccess = Math.random() * 100 < choice.successChance;
    const isET = activeHighlight.minute > 90;

    if (activeHighlight.side === 'attack') {
      setBarcaShots((s) => s + 1);
      setBarcaXg((x) => Number((x + 0.32).toFixed(2)));
      setBallPos({ x: 92, y: 48 });
      setBallZone('att');

      if (isSuccess) {
        setBarcaGoals((g) => g + 1);
        onPlayGoal();
        addLog(
          activeHighlight.minute,
          'goal',
          `KEY HIGHLIGHT GOAL! ${activeHighlight.actor.shortName} executes "${choice.label}" and fires past ${opponent.goalkeeper}!`,
          'barca',
          isET
        );
      } else {
        addLog(
          activeHighlight.minute,
          'highlight',
          `Key Highlight Saved: ${activeHighlight.actor.shortName} attempted "${choice.label}", but ${opponent.goalkeeper} denied it!`,
          'barca',
          isET
        );
      }
    } else {
      setOppShots((s) => s + 1);
      setOppXg((x) => Number((x + 0.29).toFixed(2)));
      setBallPos({ x: 9, y: 50 });
      setBallZone('def');

      if (isSuccess) {
        addLog(
          activeHighlight.minute,
          'save',
          `CLUTCH STOP! ${activeHighlight.actor.shortName} executes "${choice.label}" to shut down ${opponent.shortCode}'s breakaway!`,
          'barca',
          isET
        );
      } else {
        setOppGoals((g) => g + 1);
        onPlayGoal();
        addLog(
          activeHighlight.minute,
          'goal',
          `Breakaway Goal! ${opponent.shortCode} punish Barcelona despite "${choice.label}".`,
          'opponent',
          isET
        );
      }
    }

    setActiveHighlight(null);
  };

  // Core Match Loop
  useEffect(() => {
    if (
      paused ||
      activeHighlight !== null ||
      (phase !== 'FIRST_HALF' && phase !== 'SECOND_HALF' && phase !== 'EXTRA_TIME')
    ) {
      return;
    }

    const tickMs = speed === 4 ? 150 : speed === 2 ? 320 : 600;

    const timer = window.setInterval(() => {
      setMinute((prevMin) => {
        const nextMin = prevMin + 1;

        const drainRate =
          mentality === 'gegenpress'
            ? 0.62
            : mentality === 'park-the-bus'
            ? 0.42
            : 0.48;

        setStaminaMap((prevStam) => {
          const updated = { ...prevStam };
          lineup.forEach((p) => {
            const cur = prevStam[p.id] ?? 95;
            const agePenalty = p.age >= 33 ? 0.14 : 0;
            updated[p.id] = Math.max(20, Number((cur - (drainRate + agePenalty)).toFixed(1)));
          });
          return updated;
        });

        setShoutDurationLeft((d) => {
          if (d <= 1) {
            setActiveShout(null);
            return 0;
          }
          return d - 1;
        });
        setShoutCooldown((c) => Math.max(0, c - 1));

        const avgStam =
          lineup.reduce((s, p) => s + (staminaMap[p.id] ?? 80), 0) / Math.max(1, lineup.length);

        const mods = computeBarcaAttackDefenseModifiers(
          currentLineupOvr,
          metrics.totalChemistry,
          mentality,
          activeBoosts,
          morale,
          avgStam,
          activeShout,
          metrics.fcIqBonusTotal
        );

        setPossession((prevPoss) => {
          const jitter = (Math.random() - 0.5) * 4;
          const target = mods.possessionBias + jitter;
          return Math.round(prevPoss * 0.8 + target * 0.2);
        });

        const barcaHasBall = Math.random() * 100 < mods.possessionBias;
        const zoneRoll = Math.random();
        if (barcaHasBall) {
          const x = zoneRoll > 0.45 ? 68 + Math.random() * 22 : 42 + Math.random() * 26;
          const y = 18 + Math.random() * 64;
          setBallPos({ x, y });
          setBallZone(x > 65 ? 'att' : 'mid');
        } else {
          const x = zoneRoll > 0.45 ? 12 + Math.random() * 24 : 35 + Math.random() * 25;
          const y = 18 + Math.random() * 64;
          setBallPos({ x, y });
          setBallZone(x < 34 ? 'def' : 'mid');
        }

        const isET = nextMin > 90;

        if (highlightSchedule.includes(nextMin) && !triggeredHighlightsRef.current.has(nextMin)) {
          triggeredHighlightsRef.current.add(nextMin);
          const attackBias = mods.attMod >= opponent.def ? 0.65 : 0.48;
          const side: 'attack' | 'defense' = Math.random() < attackBias ? 'attack' : 'defense';
          const hl = generateKeyHighlight(nextMin, side, lineup, opponent, progression);
          setActiveHighlight(hl);
          setBallPos(side === 'attack' ? { x: 82, y: 48 } : { x: 18, y: 48 });
          setBallZone(side === 'attack' ? 'att' : 'def');
          return nextMin;
        }

        const eventRoll = Math.random();
        const barcaChanceProb = Math.max(
          0.05,
          Math.min(0.18, 0.1 + (mods.attMod - opponent.def) * 0.011)
        );
        const oppChanceProb = Math.max(
          0.04,
          Math.min(0.17, 0.09 + (opponent.att - mods.defMod) * 0.011)
        );

        if (eventRoll < barcaChanceProb) {
          const attacker = pickRandomAttacker(lineup);
          const assister = pickRandomAssister(lineup, attacker.id);
          const shotXg = 0.08 + Math.random() * 0.32;
          setBarcaShots((s) => s + 1);
          setBarcaXg((x) => Number((x + shotXg).toFixed(2)));
          setBallPos({ x: 90, y: 42 + Math.random() * 16 });
          setBallZone('att');

          const conversion = Math.max(
            0.13,
            Math.min(0.38, 0.21 + (attacker.stats.sho - opponent.ovr) * 0.008)
          );
          if (Math.random() < conversion) {
            setBarcaGoals((g) => g + 1);
            onPlayGoal();
            addLog(
              nextMin,
              'goal',
              `GOAL BARÇA! ${assister.shortName} threads it through and ${attacker.shortName} buries it past ${opponent.goalkeeper}!`,
              'barca',
              isET
            );
          } else {
            addLog(
              nextMin,
              'chance',
              `Close! ${attacker.shortName} fires after link-up with ${assister.shortName}, forced wide by ${opponent.goalkeeper}.`,
              'barca',
              isET
            );
          }
        } else if (eventRoll > 1 - oppChanceProb) {
          const star = pickOpponentStar(opponent);
          const defender = pickRandomDefender(lineup);
          const gk = lineup[0];
          const shotXg = 0.07 + Math.random() * 0.29;
          setOppShots((s) => s + 1);
          setOppXg((x) => Number((x + shotXg).toFixed(2)));
          setBallPos({ x: 10, y: 42 + Math.random() * 16 });
          setBallZone('def');

          const oppConversion = Math.max(
            0.11,
            Math.min(0.35, 0.19 + (opponent.att - (gk?.ovr ?? 86)) * 0.009)
          );
          if (Math.random() < oppConversion) {
            setOppGoals((g) => g + 1);
            onPlayGoal();
            addLog(
              nextMin,
              'goal',
              `GOAL ${opponent.shortCode}! ${star} slips behind ${defender.shortName} and scores clinically.`,
              'opponent',
              isET
            );
          } else {
            addLog(
              nextMin,
              'save',
              `Crucial stop! ${gk?.shortName ?? 'Joan García'} denies ${star} from close range after a block by ${defender.shortName}.`,
              'barca',
              isET
            );
          }
        }

        if (phase === 'FIRST_HALF' && nextMin >= 45) {
          onPlayWhistle();
          setPhase('HALF_TIME');
          addLog(
            45,
            'info',
            'Half-time whistle! Check player stamina and adjust tactics before the second half.'
          );
          return 45;
        }

        if (phase === 'SECOND_HALF' && nextMin >= 90) {
          onPlayWhistle();
          const needsTieBreaker =
            isDomesticCup || (isUclKnockout && (isFinal || legNumber === 2));
          const isLevelAfter90 = isUclKnockout && !isFinal
            ? priorBarcaGoals + barcaGoals === priorOppGoals + oppGoals
            : barcaGoals === oppGoals;

          if (needsTieBreaker && isLevelAfter90) {
            setPhase('EXTRA_TIME');
            addLog(
              90,
              'info',
              'All square after 90 minutes! Extra Time (30 minutes) begins—6th substitution unlocked.'
            );
            return 90;
          }

          setPhase('FULL_TIME');
          addLog(90, 'info', 'Full-time whistle!');
          return 90;
        }

        if (phase === 'EXTRA_TIME' && nextMin >= 120) {
          onPlayWhistle();
          const finalBarcaAgg =
            isUclKnockout && !isFinal ? priorBarcaGoals + barcaGoals : barcaGoals;
          const finalOppAgg =
            isUclKnockout && !isFinal ? priorOppGoals + oppGoals : oppGoals;

          if (finalBarcaAgg === finalOppAgg) {
            setPhase('PENALTIES');
            addLog(
              120,
              'info',
              'Still deadlocked after Extra Time! Penalty Shootout!',
              undefined,
              true
            );
          } else {
            setPhase('FULL_TIME');
            addLog(120, 'info', 'Full-time after Extra Time!', undefined, true);
          }
          return 120;
        }

        return nextMin;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [
    paused,
    activeHighlight,
    phase,
    speed,
    mentality,
    lineup,
    staminaMap,
    currentLineupOvr,
    metrics.totalChemistry,
    metrics.fcIqBonusTotal,
    activeBoosts,
    morale,
    activeShout,
    opponent,
    isDomesticCup,
    isUclKnockout,
    isFinal,
    legNumber,
    barcaGoals,
    oppGoals,
    priorBarcaGoals,
    priorOppGoals,
    highlightSchedule,
    progression,
  ]);

  // Interactive Penalty Shootout Handler
  const handlePenaltyChoice = (userDirection: PenaltyDirection) => {
    if (penFinishedWinner) return;

    const dirs: PenaltyDirection[] = ['left', 'center', 'right'];
    const aiDir = dirs[Math.floor(Math.random() * 3)];

    let scored = false;
    if (penTurn === 'barca') {
      scored = userDirection !== aiDir ? Math.random() < 0.88 : Math.random() < 0.22;
      setPenLastOutcome(
        scored
          ? `BARÇA SCORES! Driven ${userDirection} past ${opponent.goalkeeper}!`
          : `SAVED! ${opponent.goalkeeper} guessed ${aiDir} and kept it out!`
      );
    } else {
      scored = userDirection !== aiDir ? Math.random() < 0.86 : Math.random() < 0.18;
      setPenLastOutcome(
        scored
          ? `${opponent.shortCode} scores into the ${aiDir} corner.`
          : `STOPPED BY ${lineup[0]?.shortName.toUpperCase() ?? 'KEEPER'}! Crucial dive ${userDirection}!`
      );
    }

    onPlayPenalty(penTurn === 'barca' ? scored : !scored);

    const nextRecords: PenaltyKickRecord[] = [
      ...penRecords,
      {
        round: penRound,
        team: penTurn,
        scored,
        playerDir: penTurn === 'barca' ? userDirection : aiDir,
        keeperDir: penTurn === 'barca' ? aiDir : userDirection,
      },
    ];
    setPenRecords(nextRecords);

    const barcaKicks = nextRecords.filter((r) => r.team === 'barca');
    const oppKicks = nextRecords.filter((r) => r.team === 'opponent');
    const barcaPenScore = barcaKicks.filter((r) => r.scored).length;
    const oppPenScore = oppKicks.filter((r) => r.scored).length;

    if (penTurn === 'opponent') {
      const roundsDone = penRound;
      const remaining = Math.max(0, 5 - roundsDone);
      if (roundsDone < 5) {
        if (barcaPenScore - oppPenScore > remaining) {
          setPenFinishedWinner('barca');
          return;
        }
        if (oppPenScore - barcaPenScore > remaining) {
          setPenFinishedWinner('opponent');
          return;
        }
      } else if (barcaPenScore !== oppPenScore) {
        setPenFinishedWinner(barcaPenScore > oppPenScore ? 'barca' : 'opponent');
        return;
      }
      setPenTurn('barca');
      setPenRound((r) => r + 1);
    } else {
      const roundsDoneOpp = oppKicks.length;
      const oppRemaining = Math.max(0, 5 - roundsDoneOpp);
      const barcaRemaining = Math.max(0, 5 - barcaKicks.length);
      if (penRound <= 5) {
        if (barcaPenScore - oppPenScore > oppRemaining) {
          setPenFinishedWinner('barca');
          return;
        }
        if (oppPenScore - barcaPenScore > barcaRemaining) {
          setPenFinishedWinner('opponent');
          return;
        }
      }
      setPenTurn('opponent');
    }
  };

  // Commit Full-Time Result
  const handleContinueAfterMatch = () => {
    if (!fixture || resultSubmittedRef.current) return;
    resultSubmittedRef.current = true;

    const barcaPenScore = penRecords.filter((r) => r.team === 'barca' && r.scored).length;
    const oppPenScore = penRecords.filter((r) => r.team === 'opponent' && r.scored).length;
    const decidedByPenalties = penFinishedWinner !== null;

    let barcaWonTie: boolean | undefined;
    if (isDomesticCup || (isUclKnockout && (isFinal || legNumber === 2))) {
      if (decidedByPenalties) {
        barcaWonTie = penFinishedWinner === 'barca';
      } else {
        barcaWonTie = isUclKnockout && !isFinal ? aggBarca > aggOpp : barcaGoals > oppGoals;
      }
    }

    onMatchFinished({
      fixtureId: fixture.id,
      competition: fixture.competition,
      mode: isUclLeague ? 'league' : isUclKnockout ? 'knockout' : 'domestic',
      matchday: fixture.uclMatchday,
      tieId: fixture.uclTieId,
      legNumber: fixture.uclLegNumber,
      barcaGoals,
      opponentGoals: oppGoals,
      possession,
      decidedByPenalties,
      penaltySummary: decidedByPenalties ? `${barcaPenScore}-${oppPenScore} P` : undefined,
      barcaWonTie,
      playedPlayerIds: playedIds,
      finalStaminaMap: staminaMap,
    });
  };

  // No match scheduled today -> Clean Calendar Bridge
  if (!isMatchDayToday || !fixture) {
    return (
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-8 text-center max-w-xl mx-auto space-y-4">
          <CalendarDays className="w-10 h-10 text-cyan-300 mx-auto" />
          <h1 className="font-[var(--font-display)] text-3xl font-bold text-white">
            {fixture ? `Next Fixture: ${fixture.roundLabel}` : 'Season Fixtures Complete'}
          </h1>
          <p className="text-sm text-slate-300">
            {fixture
              ? `Today is ${formatDisplayDate(currentDate)}. Your next match is ${
                  fixture.isHome ? 'vs' : '@'
                } ${fixture.opponentName} on ${formatDisplayDate(fixture.date)}.`
              : `Today is ${formatDisplayDate(currentDate)}. All scheduled matches for this season are complete.`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {fixture && (
              <button
                type="button"
                onClick={onAdvanceToNextMatch}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
              >
                <FastForward className="w-4 h-4" />
                Advance to Matchday ({formatDisplayDate(fixture.date)})
              </button>
            )}
            <button
              type="button"
              onClick={onGoToBracket}
              className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold"
            >
              Open Season Calendar
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Generate 22 tactical radar positions dynamically based on ballZone
  const zoneShift = ballZone === 'att' ? 14 : ballZone === 'def' ? -14 : 0;
  const barcaDots = [
    { x: 7, y: 50 },
    { x: 24 + zoneShift * 0.4, y: 20 },
    { x: 20 + zoneShift * 0.3, y: 39 },
    { x: 20 + zoneShift * 0.3, y: 61 },
    { x: 24 + zoneShift * 0.4, y: 80 },
    { x: 40 + zoneShift * 0.6, y: 50 },
    { x: 48 + zoneShift * 0.7, y: 31 },
    { x: 50 + zoneShift * 0.7, y: 69 },
    { x: 66 + zoneShift * 0.8, y: 19 },
    { x: 73 + zoneShift * 0.8, y: 50 },
    { x: 66 + zoneShift * 0.8, y: 81 },
  ];
  const oppDots = [
    { x: 93, y: 50 },
    { x: 76 + zoneShift * 0.4, y: 22 },
    { x: 80 + zoneShift * 0.3, y: 40 },
    { x: 80 + zoneShift * 0.3, y: 60 },
    { x: 76 + zoneShift * 0.4, y: 78 },
    { x: 60 + zoneShift * 0.6, y: 48 },
    { x: 54 + zoneShift * 0.7, y: 30 },
    { x: 54 + zoneShift * 0.7, y: 70 },
    { x: 35 + zoneShift * 0.7, y: 21 },
    { x: 29 + zoneShift * 0.7, y: 50 },
    { x: 35 + zoneShift * 0.7, y: 79 },
  ];

  const barcaPenDots = penRecords.filter((r) => r.team === 'barca');
  const oppPenDots = penRecords.filter((r) => r.team === 'opponent');
  const barcaPenScore = barcaPenDots.filter((r) => r.scored).length;
  const oppPenScore = oppPenDots.filter((r) => r.scored).length;

  const compTitle =
    fixture.competition === 'LA_LIGA'
      ? `La Liga · ${fixture.roundLabel}`
      : fixture.competition === 'COPA_DEL_REY'
      ? `Copa del Rey · ${fixture.roundLabel}`
      : fixture.competition === 'SUPERCOPA'
      ? `Supercopa de España · ${fixture.roundLabel}`
      : `UEFA Champions League · ${fixture.roundLabel}`;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Stadium Broadcast Header + Live Scoreboard */}
      <div className="relative rounded-xl border border-white/10 overflow-hidden bg-[#0A1022]">
        {!stadiumImgError && (
          <img
            src="/src/assets/images/camp_nou_ucl_night_1796905497112.jpg"
            alt="Matchday Night Stadium"
            referrerPolicy="no-referrer"
            onError={() => setStadiumImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="relative z-10 bg-gradient-to-r from-[#070B19]/95 via-[#070B19]/80 to-[#070B19]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
              {compTitle} · {formatDisplayDate(fixture.date)}
            </div>
            <div className="text-xs text-slate-300 font-[var(--font-mono)] tabular-nums">
              {isUclKnockout && !isFinal
                ? `Aggregate: BAR ${aggBarca} – ${aggOpp} ${opponent.shortCode}`
                : isDomesticCup || isFinal
                ? 'Knockout Match · Extra Time & Penalties if Tied'
                : `${isBarcaHome ? 'Camp Nou (Home)' : 'Away Fixture'} · 3 Pts Win / 1 Pt Draw`}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 items-center gap-4">
            {/* FC Barcelona */}
            <div className="flex items-center gap-3">
              <BarcaCrest className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
              <div>
                <h1 className="font-[var(--font-display)] text-xl sm:text-3xl font-extrabold text-white leading-none">
                  FC Barcelona
                </h1>
                <p className="text-xs text-slate-300 mt-1 font-[var(--font-mono)] tabular-nums">
                  OVR {currentLineupOvr} · Chem {metrics.totalChemistry}/33 · IQ +{metrics.fcIqBonusTotal}
                </p>
              </div>
            </div>

            {/* Score & Clock */}
            <div className="flex flex-col items-center text-center">
              <div className="flex items-center gap-3 sm:gap-5 font-[var(--font-display)] text-4xl sm:text-5xl font-extrabold tabular-nums text-white leading-none">
                <span>{barcaGoals}</span>
                <span className="text-slate-500 text-2xl">–</span>
                <span>{oppGoals}</span>
              </div>
              <div className="mt-2 font-[var(--font-mono)] text-xs sm:text-sm tabular-nums text-cyan-300 font-semibold">
                {activeHighlight
                  ? `KEY MOMENT · ${minute}'`
                  : phase === 'PRE_MATCH'
                  ? 'PRE-MATCH'
                  : phase === 'HALF_TIME'
                  ? "HALF TIME · 45'"
                  : phase === 'PENALTIES'
                  ? 'PENALTY SHOOTOUT'
                  : phase === 'FULL_TIME'
                  ? `FULL TIME · ${minute}'`
                  : `${minute}'${phase === 'EXTRA_TIME' ? ' ET' : ''}`}
              </div>
            </div>

            {/* Opponent */}
            <div className="flex items-center justify-end gap-3 text-right">
              <div>
                <h2 className="font-[var(--font-display)] text-xl sm:text-3xl font-extrabold text-white leading-none">
                  {opponent.name}
                </h2>
                <p className="text-xs text-slate-300 mt-1 font-[var(--font-mono)] tabular-nums">
                  OVR {opponent.ovr} · {opponent.shortCode}
                </p>
              </div>
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-white/25 flex items-center justify-center font-[var(--font-display)] font-bold text-sm text-white shrink-0"
                style={{ backgroundColor: opponent.primaryColor }}
              >
                {opponent.shortCode}
              </div>
            </div>
          </div>

          {/* Match Controls Strip */}
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {phase === 'PRE_MATCH' && (
                <>
                  <button
                    type="button"
                    onClick={handleKickOff}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Kick Off (Live + Key Moments)
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickSim}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold"
                  >
                    <FastForward className="w-4 h-4" />
                    Quick Sim Match
                  </button>
                </>
              )}

              {phase === 'HALF_TIME' && (
                <button
                  type="button"
                  onClick={handleResumeSecondHalf}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Second Half
                </button>
              )}

              {(phase === 'FIRST_HALF' || phase === 'SECOND_HALF' || phase === 'EXTRA_TIME') && (
                <>
                  <button
                    type="button"
                    disabled={activeHighlight !== null}
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-45 text-white text-xs font-semibold"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>

                  <div className="flex items-center gap-1 bg-[#0F172A] p-1 rounded-lg border border-white/10">
                    {([1, 2, 4] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeed(spd)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-[var(--font-mono)] font-semibold ${
                          speed === spd
                            ? 'bg-cyan-400/20 text-cyan-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <FastForward className="w-3 h-3" />
                        {spd}x
                      </button>
                    ))}
                  </div>
                </>
              )}

              {phase === 'FULL_TIME' && (
                <button
                  type="button"
                  onClick={handleContinueAfterMatch}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#A50044] hover:bg-[#C20050] text-white text-sm font-semibold"
                >
                  Proceed to Post-Match Press
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-[var(--font-mono)] tabular-nums text-slate-300">
              <span>Possession: {possession}% – {100 - possession}%</span>
              <span>Shots: {barcaShots} – {oppShots}</span>
              <span>xG: {barcaXg.toFixed(2)} – {oppXg.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTIVE KEY HIGHLIGHT DECISION CARD */}
      {activeHighlight && (
        <div
          className={`rounded-xl border p-5 shadow-2xl ${
            activeHighlight.side === 'attack'
              ? 'border-cyan-400/70 bg-gradient-to-r from-[#004D98]/35 via-[#0B1426] to-[#0B1426]'
              : 'border-amber-400/70 bg-gradient-to-r from-amber-950/50 via-[#0B1426] to-[#0B1426]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-cyan-300">
              {activeHighlight.side === 'attack' ? (
                <Zap className="w-4 h-4 text-cyan-300" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-300" />
              )}
              Interactive Key Moment · {activeHighlight.minute}&apos;
            </span>
            <span className="text-xs font-[var(--font-mono)] text-slate-300">
              {activeHighlight.actor.name} · Sharpness {progression[activeHighlight.actor.id]?.sharpness ?? 75}
            </span>
          </div>

          <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">
            {activeHighlight.title}
          </h2>
          <p className="text-sm text-slate-200 mt-1 mb-4">{activeHighlight.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeHighlight.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleResolveHighlight(choice)}
                className="text-left p-3.5 rounded-lg border border-white/15 bg-[#0A1022] hover:border-cyan-400 hover:bg-[#004D98]/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{choice.label}</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs font-bold text-emerald-400 shrink-0">
                    {choice.successChance}%
                  </span>
                </div>
                <p className="text-xs font-[var(--font-mono)] text-slate-400 mt-1">
                  {choice.sublabel}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* INTERACTIVE PENALTY SHOOTOUT */}
      {phase === 'PENALTIES' && (
        <div className="rounded-xl border border-[#D4AF37]/60 bg-[#0A1022] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-bold text-[#FDE68A]">
                Penalty Shootout
              </h2>
              <p className="text-sm text-slate-300 mt-0.5">{penLastOutcome}</p>
            </div>
            <div className="font-[var(--font-display)] text-3xl font-extrabold tabular-nums text-white">
              BAR {barcaPenScore} – {oppPenScore} {opponent.shortCode}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 p-4 rounded-lg bg-[#0F172A] border border-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">FC Barcelona</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.max(5, barcaPenDots.length) }).map((_, i) => {
                  const rec = barcaPenDots[i];
                  if (!rec) {
                    return <span key={i} className="w-5 h-5 rounded-full border border-white/20" />;
                  }
                  return rec.scored ? (
                    <CheckCircle2 key={i} className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <XCircle key={i} className="w-5 h-5 text-rose-400" />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{opponent.name}</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.max(5, oppPenDots.length) }).map((_, i) => {
                  const rec = oppPenDots[i];
                  if (!rec) {
                    return <span key={i} className="w-5 h-5 rounded-full border border-white/20" />;
                  }
                  return rec.scored ? (
                    <CheckCircle2 key={i} className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <XCircle key={i} className="w-5 h-5 text-rose-400" />
                  );
                })}
              </div>
            </div>
          </div>

          {!penFinishedWinner ? (
            <div className="text-center space-y-4">
              <p className="text-sm font-semibold text-cyan-300">
                {penTurn === 'barca'
                  ? `Round ${penRound} · Barcelona Attack: Pick Shot Direction`
                  : `Round ${penRound} · Defending in Goal (${lineup[0]?.shortName}): Pick Dive Direction`}
              </p>

              <div className="flex items-center justify-center gap-3">
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => handlePenaltyChoice(dir.id)}
                    className="min-w-[110px] py-3 px-5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] border border-cyan-400/40 text-white font-semibold text-sm transition-colors"
                  >
                    {penTurn === 'barca' ? `Shoot ${dir.label}` : `Dive ${dir.label}`}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <p className="font-[var(--font-display)] text-2xl font-bold text-white">
                {penFinishedWinner === 'barca'
                  ? 'FC Barcelona win the shootout!'
                  : `${opponent.name} win on penalties.`}
              </p>
              <button
                type="button"
                onClick={handleContinueAfterMatch}
                className="px-6 py-3 rounded-lg bg-[#A50044] hover:bg-[#C20050] text-white font-semibold text-sm"
              >
                Continue to Press Conference
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Split: Left 2D Radar Pitch + Commentary | Right Dugout Shouts & Substitutions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#0B1426] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
              <span>2D Tactical Radar · Barcelona attacking Right →</span>
              <span className="font-[var(--font-mono)] text-cyan-300">
                Active Zone:{' '}
                {ballZone === 'att'
                  ? 'Final Third'
                  : ballZone === 'def'
                  ? 'Defensive Box'
                  : 'Midfield'}
              </span>
            </div>

            <div className="relative w-full aspect-[16/9] rounded-lg overflow-hidden bg-[linear-gradient(90deg,#0A2438_0%,#0B2E43_50%,#0A2438_100%)] border border-white/15">
              <svg viewBox="0 0 100 60" className="w-full h-full" aria-label="2D Tactical Pitch Radar">
                <rect x="2" y="2" width="96" height="56" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />
                <line x1="50" y1="2" x2="50" y2="58" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />
                <circle cx="50" cy="30" r="8" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />
                <rect x="2" y="14" width="13" height="32" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />
                <rect x="85" y="14" width="13" height="32" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />

                {barcaDots.map((dot, idx) => (
                  <circle
                    key={`b-${idx}`}
                    cx={dot.x}
                    cy={dot.y * 0.6}
                    r="1.9"
                    fill={idx === 0 ? '#FACC15' : '#004D98'}
                    stroke="#FFFFFF"
                    strokeWidth="0.45"
                    className="transition-all duration-300"
                  />
                ))}

                {oppDots.map((dot, idx) => (
                  <circle
                    key={`o-${idx}`}
                    cx={dot.x}
                    cy={dot.y * 0.6}
                    r="1.9"
                    fill={idx === 0 ? '#94A3B8' : opponent.primaryColor}
                    stroke="#F8FAFC"
                    strokeWidth="0.45"
                    className="transition-all duration-300"
                  />
                ))}

                <circle
                  cx={ballPos.x}
                  cy={ballPos.y * 0.6}
                  r="1.6"
                  fill="#22D3EE"
                  stroke="#FFFFFF"
                  strokeWidth="0.5"
                  className="transition-all duration-200"
                />
              </svg>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white mb-3">
              Live Match Commentary
            </h2>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {commentary.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">
                  Press Kick Off for live Key Highlights, or Quick Sim Match to advance instantly.
                </p>
              ) : (
                commentary.map((item) => {
                  const badgeColor =
                    item.type === 'goal'
                      ? item.team === 'barca'
                        ? 'text-[#FDE68A] font-semibold'
                        : 'text-rose-300 font-semibold'
                      : item.type === 'save' || item.type === 'highlight'
                      ? 'text-cyan-300'
                      : item.type === 'sub' || item.type === 'shout'
                      ? 'text-emerald-300'
                      : 'text-slate-300';

                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 py-1.5 border-b border-white/5 text-xs sm:text-sm"
                    >
                      <span className="font-[var(--font-mono)] tabular-nums text-slate-400 w-10 shrink-0">
                        {item.minute}&apos;{item.isExtraTime ? '+' : ''}
                      </span>
                      <p className={badgeColor}>{item.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white inline-flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-cyan-300" />
                Touchline Shouts
              </h2>
              <span className="text-xs font-[var(--font-mono)] tabular-nums text-slate-400">
                {activeShout
                  ? `Active (${shoutDurationLeft}m)`
                  : shoutCooldown > 0
                  ? `Cooldown ${shoutCooldown}m`
                  : 'Ready'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SHOUT_CONFIG.map((s) => {
                const disabled =
                  shoutCooldown > 0 ||
                  activeHighlight !== null ||
                  (phase !== 'FIRST_HALF' && phase !== 'SECOND_HALF' && phase !== 'EXTRA_TIME');
                const isActive = activeShout === s.id;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleTriggerShout(s.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'bg-[#004D98]/40 border-cyan-400 text-white'
                        : disabled
                        ? 'bg-[#0A1022]/60 border-white/5 text-slate-500 cursor-not-allowed'
                        : 'bg-[#0A1022] border-white/10 hover:border-cyan-400/50 text-white'
                    }`}
                  >
                    <p className="text-xs font-semibold">{s.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">{s.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white inline-flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                Pitch Stamina & Substitutions
              </h2>
              <span className="font-[var(--font-mono)] text-xs tabular-nums text-slate-300">
                Subs: {subsUsed}/{maxSubsAllowed}
              </span>
            </div>

            {selectedPitchSubIdx !== null && (
              <div className="mb-3 p-3 rounded-lg bg-[#004D98]/25 border border-cyan-400/40">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-white">
                    Replace {lineup[selectedPitchSubIdx]?.shortName} with:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPitchSubIdx(null)}
                    className="text-xs text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {availableBench.map((sub) => {
                    const subFit = Math.round(progression[sub.id]?.fitness ?? 95);
                    const subOvr = sub.ovr + (progression[sub.id]?.ovrBonus ?? 0);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleMakeSubstitution(sub)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0A1022] hover:bg-white/10 text-xs text-white"
                      >
                        <span>
                          <strong className="font-[var(--font-mono)] text-cyan-300 mr-2">
                            {subOvr}
                          </strong>
                          {sub.shortName} ({sub.position}) · FIT {subFit}%
                        </span>
                        <span className="text-emerald-300 font-semibold">Sub On</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="max-h-72 overflow-y-auto divide-y divide-white/5 pr-1">
              {lineup.map((player, idx) => {
                const stam = Math.round(staminaMap[player.id] ?? 95);
                const stamBarColor =
                  stam >= 70 ? 'bg-emerald-400' : stam >= 45 ? 'bg-amber-400' : 'bg-rose-500';
                const canSub =
                  subsUsed < maxSubsAllowed && phase !== 'FULL_TIME' && phase !== 'PENALTIES';

                return (
                  <div key={player.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-white truncate">
                          <span className="font-[var(--font-mono)] text-slate-400 mr-1.5">
                            {player.position}
                          </span>
                          {player.shortName}
                        </span>
                        <span className="font-[var(--font-mono)] tabular-nums text-slate-300">
                          {stam}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full ${stamBarColor} transition-all duration-300`}
                          style={{ width: `${stam}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canSub}
                      onClick={() => setSelectedPitchSubIdx(idx)}
                      className={`px-2.5 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                        selectedPitchSubIdx === idx
                          ? 'bg-cyan-400 text-[#070B19]'
                          : canSub
                          ? 'bg-white/10 hover:bg-white/20 text-white'
                          : 'bg-white/5 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Sub
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
