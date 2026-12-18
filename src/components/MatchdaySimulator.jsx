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
import { getDifficultyProfile } from '../utils/difficulty';
import { generateProKeyHighlight } from '../utils/playerCareer';
import { BarcaCrest } from './BarcaCrest';

const SHOUT_CONFIG = [
  { id: 'encourage', label: 'Encourage', detail: 'Calms nerves · +1.2 ATT/DEF' },
  { id: 'demand-more', label: 'Demand More', detail: 'Lifts tempo · +2.0 ATT / +1.0 DEF' },
  { id: 'all-out-attack', label: 'All-Out Attack', detail: 'High risk · +4.5 ATT / -2.8 DEF' },
];

const DIRECTIONS = [
  { id: 'left', label: 'Left' },
  { id: 'center', label: 'Center' },
  { id: 'right', label: 'Right' },
];

function buildHighlightSchedule() {
  const jitter = (base) => base + Math.floor(Math.random() * 5) - 2;
  return [jitter(18), jitter(40), jitter(65), jitter(82)];
}

export const MatchdaySimulator = ({
  isPlayerCareer = false,
  campaignStatus = 'ACTIVE',
  difficulty = 70,
  defaultSimSpeed = 1,
  proPlayer = null,
  proMatchSelection = 'STARTER',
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
  onResetCareer,
  onPlayWhistle,
  onPlayGoal,
  onPlayPenalty,
  onGoToBracket,
}) => {
  const [stadiumImgError, setStadiumImgError] = useState(false);
  const diffProf = useMemo(() => getDifficultyProfile(difficulty), [difficulty]);
  const healthyBench = useMemo(
    () => benchPlayers.filter((p) => (progression[p.id]?.injuredMatchesLeft ?? 0) === 0),
    [benchPlayers, progression]
  );

  const isMatchDayToday = Boolean(
    nextCalendarFixture && !nextCalendarFixture.played && nextCalendarFixture.date <= currentDate
  );

  const fixture = nextCalendarFixture;
  const isUcl = fixture?.competition === 'UCL';
  const isUclLeague = isUcl && fixture?.uclMode === 'league';
  const isUclKnockout = isUcl && fixture?.uclMode === 'knockout';
  const isDomesticCup =
    fixture?.competition === 'COPA_DEL_REY' || fixture?.competition === 'SUPERCOPA';

  const legNumber = fixture?.uclLegNumber ?? 1;
  const isFinal =
    (isUclKnockout && activeTie?.round === 'FINAL') ||
    fixture?.roundLabel.toLowerCase().includes('final') === true;

  const opponent = useMemo(() => {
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
  const [lineup, setLineup] = useState(startingXI);
  const [availableBench, setAvailableBench] = useState(healthyBench);
  const [playedIds, setPlayedIds] = useState(() => startingXI.map((p) => p.id));
  const [staminaMap, setStaminaMap] = useState(() => {
    const map = {};
    startingXI.forEach((p) => {
      map[p.id] = Math.max(30, Math.round(progression[p.id]?.fitness ?? 95));
    });
    return map;
  });
  const [subsUsed, setSubsUsed] = useState(0);
  const [selectedPitchSubIdx, setSelectedPitchSubIdx] = useState(null);

  // Live Clock & Match State
  const [phase, setPhase] = useState('PRE_MATCH');
  const [minute, setMinute] = useState(0);
  const [speed, setSpeed] = useState(defaultSimSpeed);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setSpeed(defaultSimSpeed);
  }, [defaultSimSpeed]);

  const [barcaGoals, setBarcaGoals] = useState(0);
  const [oppGoals, setOppGoals] = useState(0);
  const [possession, setPossession] = useState(56);
  const [barcaShots, setBarcaShots] = useState(0);
  const [oppShots, setOppShots] = useState(0);
  const [barcaXg, setBarcaXg] = useState(0);
  const [oppXg, setOppXg] = useState(0);

  // Interactive Key Highlights
  const [highlightSchedule, setHighlightSchedule] = useState(() => buildHighlightSchedule());
  const triggeredHighlightsRef = useRef(new Set());
  const [activeHighlight, setActiveHighlight] = useState(null);

  // 2D Radar coordinates
  const [ballPos, setBallPos] = useState({ x: 50, y: 50 });
  const [ballZone, setBallZone] = useState('mid');

  // Shouts
  const [activeShout, setActiveShout] = useState(null);
  const [shoutDurationLeft, setShoutDurationLeft] = useState(0);
  const [shoutCooldown, setShoutCooldown] = useState(0);

  // Player Career Pro Live Match Tracking
  const [proOnPitch, setProOnPitch] = useState(
    () => !isPlayerCareer || proMatchSelection === 'STARTER'
  );
  const [proMinutes, setProMinutes] = useState(0);
  const [proGoals, setProGoals] = useState(0);
  const [proAssists, setProAssists] = useState(0);
  const [proSaves, setProSaves] = useState(0);
  const [proRating, setProRating] = useState(6.4);

  // Commentary
  const [commentary, setCommentary] = useState([]);

  // Interactive Penalty Shootout State
  const [penTurn, setPenTurn] = useState('barca');
  const [penRound, setPenRound] = useState(1);
  const [penRecords, setPenRecords] = useState([]);
  const [penLastOutcome, setPenLastOutcome] = useState(
    'Choose corner for Barcelona’s first kick!'
  );
  const [penFinishedWinner, setPenFinishedWinner] = useState(null);

  const resultSubmittedRef = useRef(false);
  const fixtureKey = fixture?.id ?? 'none';

  // Reset match state cleanly when fixture changes
  useEffect(() => {
    setLineup(startingXI);
    setAvailableBench(healthyBench);
    setPlayedIds(startingXI.map((p) => p.id));
    const map = {};
    startingXI.forEach((p) => {
      map[p.id] = Math.max(30, Math.round(progression[p.id]?.fitness ?? 95));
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
    setProOnPitch(!isPlayerCareer || proMatchSelection === 'STARTER');
    setProMinutes(0);
    setProGoals(0);
    setProAssists(0);
    setProSaves(0);
    setProRating(6.4);
    setCommentary([]);
    setPenTurn('barca');
    setPenRound(1);
    setPenRecords([]);
    setPenLastOutcome('Choose corner for Barcelona’s first kick!');
    setPenFinishedWinner(null);
    resultSubmittedRef.current = false;
  }, [fixtureKey, isPlayerCareer, proMatchSelection]);

  const activeBoosts = useMemo(
    () => MATCHDAY_BOOSTS.filter((b) => activeBoostIds.includes(b.id)),
    [activeBoostIds]
  );

  const currentLineupOvr = useMemo(() => {
    if (lineup.length === 0) return metrics.teamOvr;
    const avgOvr =
      lineup.reduce((s, p) => s + p.ovr + (progression[p.id]?.ovrBonus ?? 0), 0) / lineup.length;
    return Math.round(avgOvr);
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

  const addLog = (min, type, text, team, isExtraTime = false) => {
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
      metrics.fcIqBonusTotal,
      difficulty
    );

    const effOppAtt = opponent.att + diffProf.oppRatingDelta;
    const effOppDef = opponent.def + diffProf.oppRatingDelta;
    const effOppOvr = opponent.ovr + diffProf.oppRatingDelta;

    let simBarcaGoals = simulateSingleLegGoals(mods.attMod, effOppDef, isBarcaHome, 0.25);
    let simOppGoals = simulateSingleLegGoals(effOppAtt, mods.defMod, !isBarcaHome, diffProf.rivalHomeEdge);
    const simPossession = Math.max(
      36,
      Math.min(72, Math.round(mods.possessionBias + (Math.random() - 0.5) * 6))
    );

    let decidedByPenalties = false;
    let penaltySummary;
    let barcaWonTie;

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
        const barcaWinsPens = Math.random() + (currentLineupOvr - effOppOvr) * 0.025 >= 0.48;
        barcaWonTie = barcaWinsPens;
        penaltySummary = barcaWinsPens ? `${winScore}-${loseScore} P` : `${loseScore}-${winScore} P`;
      } else {
        barcaWonTie = totalBarca > totalOpp;
      }
    }

    const drainBase = Math.round(
      (mentality === 'gegenpress' ? 28 : mentality === 'park-the-bus' ? 20 : 24) *
        diffProf.staminaDrainMult
    );
    const simStaminaMap = {};
    const simPlayedIds = startingXI.map((p) => p.id);
    startingXI.forEach((p) => {
      const startFit = progression[p.id]?.fitness ?? 95;
      simStaminaMap[p.id] = Math.max(20, Math.round(startFit - drainBase));
    });

    let proMatchStats = null;
    if (isPlayerCareer && proPlayer) {
      const didStart = proMatchSelection === 'STARTER';
      const didSub = proMatchSelection === 'BENCH_SUB';
      const mins = didStart ? 86 + Math.floor(Math.random() * 5) : didSub ? 28 + Math.floor(Math.random() * 5) : 0;

      if (didSub && !simPlayedIds.includes(proPlayer.id)) {
        simPlayedIds.push(proPlayer.id);
        const startFit = progression[proPlayer.id]?.fitness ?? 95;
        simStaminaMap[proPlayer.id] = Math.max(48, Math.round(startFit - 12));
      }

      let qGoals = 0;
      let qAssists = 0;
      let qSaves = 0;
      const isAtt = ['ST', 'LW', 'RW', 'CAM'].includes(proPlayer.position);
      const isMid = ['CM', 'CDM'].includes(proPlayer.position);
      const isGk = proPlayer.position === 'GK';

      if (mins > 0) {
        const shareFactor = mins >= 75 ? 1 : 0.45;
        if (simBarcaGoals > 0) {
          if (isAtt && Math.random() < 0.46 * shareFactor) qGoals = 1;
          else if (isMid && Math.random() < 0.24 * shareFactor) qGoals = 1;
          if (Math.random() < (isMid || isAtt ? 0.34 : 0.14) * shareFactor) qAssists = 1;
        }
        if (isGk) {
          qSaves = 2 + Math.floor(Math.random() * 4);
        }
      }

      const wonSim = simBarcaGoals > simOppGoals || Boolean(barcaWonTie);
      const rawRating =
        mins === 0
          ? 0
          : 6.3 +
            (wonSim ? 0.45 : simBarcaGoals === simOppGoals ? 0.1 : -0.25) +
            qGoals * 0.8 +
            qAssists * 0.5 +
            (simOppGoals === 0 ? 0.35 : 0) +
            (Math.random() - 0.35) * 0.5;
      const matchRating =
        mins === 0 ? 0 : Number(Math.max(5.2, Math.min(9.8, rawRating)).toFixed(1));

      proMatchStats = {
        minutesPlayed: mins,
        started: didStart,
        goals: qGoals,
        assists: qAssists,
        saves: qSaves,
        cleanSheet: mins > 0 && simOppGoals === 0,
        matchRating,
        motm: mins >= 60 && matchRating >= 8.3 && wonSim,
      };
    }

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
      playedPlayerIds: simPlayedIds,
      finalStaminaMap: simStaminaMap,
      proMatchStats,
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

  const handleTriggerShout = (shoutId) => {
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

  const handleMakeSubstitution = (benchPlayer) => {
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

  const handleResolveHighlight = (choice) => {
    if (!activeHighlight) return;
    const isSuccess = Math.random() * 100 < choice.successChance;
    const isET = activeHighlight.minute > 90;
    const involvesPro = Boolean(
      isPlayerCareer &&
        proPlayer &&
        (activeHighlight.involvesPro || activeHighlight.actor?.id === proPlayer.id)
    );

    if (activeHighlight.side === 'attack') {
      setBarcaShots((s) => s + 1);
      setBarcaXg((x) => Number((x + 0.32).toFixed(2)));
      setBallPos({ x: 92, y: 48 });
      setBallZone('att');

      if (isSuccess) {
        setBarcaGoals((g) => g + 1);
        onPlayGoal();
        if (involvesPro) {
          if (choice.statUsed === 'PAS') {
            setProAssists((a) => a + 1);
            setProRating((r) => Math.min(10, Number((r + 0.55).toFixed(1))));
          } else {
            setProGoals((g) => g + 1);
            setProRating((r) => Math.min(10, Number((r + 0.85).toFixed(1))));
          }
        }
        addLog(
          activeHighlight.minute,
          'goal',
          `KEY HIGHLIGHT GOAL! ${activeHighlight.actor.shortName} executes "${choice.label}" and fires past ${opponent.goalkeeper}!`,
          'barca',
          isET
        );
      } else {
        if (involvesPro) {
          setProRating((r) => Math.max(4.5, Number((r - 0.25).toFixed(1))));
        }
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
        if (involvesPro) {
          setProSaves((sv) => sv + 1);
          setProRating((r) => Math.min(10, Number((r + 0.65).toFixed(1))));
        }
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
        if (involvesPro) {
          setProRating((r) => Math.max(4.5, Number((r - 0.35).toFixed(1))));
        }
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
          (mentality === 'gegenpress'
            ? 0.62
            : mentality === 'park-the-bus'
            ? 0.42
            : 0.48) * diffProf.staminaDrainMult;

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
          metrics.fcIqBonusTotal,
          difficulty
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

        // Player Career: auto-sub Pro on at 60' if named as BENCH_SUB
        if (
          isPlayerCareer &&
          proPlayer &&
          proMatchSelection === 'BENCH_SUB' &&
          !proOnPitch &&
          nextMin >= 60
        ) {
          const replaceIdx =
            proPlayer.position === 'GK'
              ? 0
              : lineup.findIndex((p, idx) => idx > 0 && p.position === proPlayer.position) !== -1
              ? lineup.findIndex((p, idx) => idx > 0 && p.position === proPlayer.position)
              : 7;
          const outgoing = lineup[replaceIdx];
          if (outgoing) {
            const nextLineup = [...lineup];
            nextLineup[replaceIdx] = proPlayer;
            setLineup(nextLineup);
            setAvailableBench((prev) => prev.filter((p) => p.id !== proPlayer.id));
            setPlayedIds((prev) => (prev.includes(proPlayer.id) ? prev : [...prev, proPlayer.id]));
            setStaminaMap((prev) => ({
              ...prev,
              [proPlayer.id]: Math.max(55, Math.round(progression[proPlayer.id]?.fitness ?? 95)),
            }));
            setSubsUsed((c) => c + 1);
            setProOnPitch(true);
            addLog(
              nextMin,
              'sub',
              `Coach Substitution: ${proPlayer.shortName} comes off the bench for ${outgoing.shortName}!`,
              'barca',
              nextMin > 90
            );
          }
        }

        if (isPlayerCareer && proOnPitch) {
          setProMinutes((m) => m + 1);
        }

        const isET = nextMin > 90;

        if (highlightSchedule.includes(nextMin) && !triggeredHighlightsRef.current.has(nextMin)) {
          triggeredHighlightsRef.current.add(nextMin);
          if (isPlayerCareer && proPlayer && proOnPitch) {
            const hl = generateProKeyHighlight(
              nextMin,
              proPlayer,
              lineup,
              opponent,
              progression,
              difficulty
            );
            setActiveHighlight(hl);
            setBallPos(hl.side === 'attack' ? { x: 82, y: 48 } : { x: 18, y: 48 });
            setBallZone(hl.side === 'attack' ? 'att' : 'def');
            return nextMin;
          }
          const attackBias = mods.attMod >= opponent.def + diffProf.oppRatingDelta + 1.5 ? 0.54 : 0.40;
          const side = Math.random() < attackBias ? 'attack' : 'defense';
          const hl = generateKeyHighlight(nextMin, side, lineup, opponent, progression, difficulty);
          setActiveHighlight(hl);
          setBallPos(side === 'attack' ? { x: 82, y: 48 } : { x: 18, y: 48 });
          setBallZone(side === 'attack' ? 'att' : 'def');
          return nextMin;
        }

        const effOppDef = opponent.def + diffProf.oppRatingDelta;
        const effOppAtt = opponent.att + diffProf.oppRatingDelta;
        const effOppOvr = opponent.ovr + diffProf.oppRatingDelta;

        const eventRoll = Math.random();
        const barcaChanceProb = Math.max(
          0.03,
          Math.min(0.11, 0.058 + (mods.attMod - effOppDef) * 0.008)
        );
        const oppChanceProb = Math.max(
          0.045,
          Math.min(0.12, 0.062 + (effOppAtt - mods.defMod) * 0.007)
        );

        if (eventRoll < barcaChanceProb) {
          const attacker = pickRandomAttacker(lineup);
          const assister = pickRandomAssister(lineup, attacker.id);
          const shotXg = 0.08 + Math.random() * 0.28;
          setBarcaShots((s) => s + 1);
          setBarcaXg((x) => Number((x + shotXg).toFixed(2)));
          setBallPos({ x: 90, y: 42 + Math.random() * 16 });
          setBallZone('att');

          const conversion = Math.max(
            0.07,
            Math.min(0.24, 0.135 + (attacker.stats.sho - effOppOvr) * 0.006)
          );
          if (Math.random() < conversion) {
            setBarcaGoals((g) => g + 1);
            onPlayGoal();
            if (isPlayerCareer && proPlayer && proOnPitch) {
              if (attacker.id === proPlayer.id) {
                setProGoals((g) => g + 1);
                setProRating((r) => Math.min(10, Number((r + 0.8).toFixed(1))));
              } else if (assister.id === proPlayer.id) {
                setProAssists((a) => a + 1);
                setProRating((r) => Math.min(10, Number((r + 0.5).toFixed(1))));
              } else {
                setProRating((r) => Math.min(10, Number((r + 0.15).toFixed(1))));
              }
            }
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
          const shotXg = 0.08 + Math.random() * 0.29;
          setOppShots((s) => s + 1);
          setOppXg((x) => Number((x + shotXg).toFixed(2)));
          setBallPos({ x: 10, y: 42 + Math.random() * 16 });
          setBallZone('def');

          const oppConversion = Math.max(
            0.10,
            Math.min(0.25, 0.135 + (effOppAtt - (gk?.ovr ?? 83)) * 0.007)
          );
          if (Math.random() < oppConversion) {
            setOppGoals((g) => g + 1);
            onPlayGoal();
            if (
              isPlayerCareer &&
              proPlayer &&
              proOnPitch &&
              ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(proPlayer.position)
            ) {
              setProRating((r) => Math.max(4.5, Number((r - 0.25).toFixed(1))));
            }
            addLog(
              nextMin,
              'goal',
              `GOAL ${opponent.shortCode}! ${star} slips behind ${defender.shortName} and scores clinically.`,
              'opponent',
              isET
            );
          } else {
            if (isPlayerCareer && proPlayer && proOnPitch && (gk?.id === proPlayer.id || defender.id === proPlayer.id)) {
              setProSaves((sv) => sv + 1);
              setProRating((r) => Math.min(10, Number((r + 0.35).toFixed(1))));
            }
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
          const isLevelAfter90 =
            isUclKnockout && !isFinal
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
    isPlayerCareer,
    proPlayer,
    proMatchSelection,
    proOnPitch,
    difficulty,
    diffProf,
  ]);

  // Interactive Penalty Shootout Handler
  const handlePenaltyChoice = (userDirection) => {
    if (penFinishedWinner) return;

    const dirs = ['left', 'center', 'right'];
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

    const nextRecords = [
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

    let barcaWonTie;
    if (isDomesticCup || (isUclKnockout && (isFinal || legNumber === 2))) {
      if (decidedByPenalties) {
        barcaWonTie = penFinishedWinner === 'barca';
      } else {
        barcaWonTie = isUclKnockout && !isFinal ? aggBarca > aggOpp : barcaGoals > oppGoals;
      }
    }

    let proMatchStats = null;
    if (isPlayerCareer && proPlayer) {
      const wonLive = barcaGoals > oppGoals || Boolean(barcaWonTie);
      const liveMinutes = proMinutes;
      const finalRating =
        liveMinutes === 0
          ? 0
          : Number(
              Math.max(
                4.5,
                Math.min(10, proRating + (wonLive ? 0.25 : barcaGoals === oppGoals ? 0.05 : -0.15))
              ).toFixed(1)
            );
      proMatchStats = {
        minutesPlayed: liveMinutes,
        started: proMatchSelection === 'STARTER',
        goals: proGoals,
        assists: proAssists,
        saves: proSaves,
        cleanSheet: liveMinutes > 0 && oppGoals === 0,
        matchRating: finalRating,
        motm: liveMinutes >= 60 && finalRating >= 8.3 && wonLive,
      };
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
      proMatchStats,
    });
  };

  // Manager Sacked Gate -> Cannot simulate further matches until reset
  if (!isPlayerCareer && campaignStatus === 'SACKED') {
    return (
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <div className="border border-rose-500/60 bg-[#161A1E] p-8 text-center max-w-xl mx-auto space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="font-[var(--font-display)] text-4xl font-black uppercase tracking-tight text-[#F4F6F8]">
            Dismissed by the Board
          </h1>
          <p className="text-sm text-[#7A8591] leading-relaxed">
            Board Confidence dropped below the threshold for {diffProf.tierLabel} difficulty. Your managerial tenure at FC Barcelona has ended—start a fresh Manager run to conquer Europe.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onResetCareer && (
              <button
                type="button"
                onClick={onResetCareer}
                className="chamfer-sm px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-[#F4F6F8] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider"
              >
                Restart Manager Career
              </button>
            )}
            <button
              type="button"
              onClick={onGoToBracket}
              className="px-5 py-2.5 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#00FF87] text-[#F4F6F8] font-[var(--font-display)] text-base font-bold uppercase tracking-wider"
            >
              View Season Record
            </button>
          </div>
        </div>
      </section>
    );
  }

  // No match scheduled today -> Clean Calendar Bridge
  if (!isMatchDayToday || !fixture) {
    return (
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <div className="border border-[#262C33] bg-[#161A1E] p-8 text-center max-w-xl mx-auto space-y-4">
          <CalendarDays className="w-10 h-10 text-[#00FF87] mx-auto" />
          <h1 className="font-[var(--font-display)] text-4xl font-black uppercase tracking-tight text-[#F4F6F8]">
            {fixture ? `Next Fixture: ${fixture.roundLabel}` : 'Season Fixtures Complete'}
          </h1>
          <p className="text-sm text-[#7A8591]">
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
                className="chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider transition-colors duration-150"
              >
                <FastForward className="w-4 h-4" />
                Advance to Matchday ({formatDisplayDate(fixture.date)})
              </button>
            )}
            <button
              type="button"
              onClick={onGoToBracket}
              className="px-5 py-2.5 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#00FF87] text-[#F4F6F8] font-[var(--font-display)] text-base font-bold uppercase tracking-wider transition-colors duration-150"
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

  const isLivePlayback =
    !paused &&
    !activeHighlight &&
    (phase === 'FIRST_HALF' || phase === 'SECOND_HALF' || phase === 'EXTRA_TIME');

  const compTitle =
    fixture.competition === 'LA_LIGA'
      ? `La Liga · ${fixture.roundLabel}`
      : fixture.competition === 'COPA_DEL_REY'
      ? `Copa del Rey · ${fixture.roundLabel}`
      : fixture.competition === 'SUPERCOPA'
      ? `Supercopa de España · ${fixture.roundLabel}`
      : `UEFA Champions League · ${fixture.roundLabel}`;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Broadcast Scorebug Header */}
      <div className="relative chamfer-md border border-[#262C33] overflow-hidden bg-[#161A1E]">
        {!stadiumImgError && (
          <img
            src="/src/assets/images/camp_nou_ucl_night_1796905497112.jpg"
            alt="Matchday Night Stadium"
            referrerPolicy="no-referrer"
            onError={() => setStadiumImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale"
          />
        )}
        <div className="relative z-10 bg-gradient-to-r from-[#0A0C0E]/95 via-[#111418]/90 to-[#0A0C0E]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262C33] pb-3">
            <div className="flex items-center gap-3">
              {isLivePlayback && (
                <span className="skew-badge bg-[#00FF87] px-2 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase text-[#0A0C0E]">
                  <span className="skew-badge-inner">
                    <span className="w-1.5 h-1.5 bg-[#0A0C0E] animate-pulse" aria-hidden="true" />
                    LIVE
                  </span>
                </span>
              )}
              <span className="text-[11px] font-[var(--font-mono)] font-bold tracking-[0.15em] text-[#F4F6F8] uppercase">
                {compTitle} · {formatDisplayDate(fixture.date)}
              </span>
            </div>
            <div className="text-[11px] text-[#7A8591] font-[var(--font-mono)] tabular-nums uppercase">
              {isUclKnockout && !isFinal
                ? `Aggregate: BAR ${aggBarca} – ${aggOpp} ${opponent.shortCode}`
                : isDomesticCup || isFinal
                ? 'Knockout Match · Extra Time & Penalties if Tied'
                : `${isBarcaHome ? 'Camp Nou (Home)' : 'Away Fixture'} · 3 Pts Win / 1 Pt Draw`}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 items-center gap-4">
            {/* FC Barcelona */}
            <div className="flex items-center gap-3">
              <BarcaCrest className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
              <div>
                <h1 className="font-[var(--font-display)] text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none">
                  FC Barcelona
                </h1>
                <p className="text-[11px] text-[#7A8591] mt-1 font-[var(--font-mono)] tabular-nums">
                  OVR {currentLineupOvr} · Chem {metrics.totalChemistry}/33 · IQ +{metrics.fcIqBonusTotal}
                </p>
              </div>
            </div>

            {/* Scorebug & Clock */}
            <div className="flex flex-col items-center text-center">
              <div className="flex items-center gap-3 sm:gap-5 font-[var(--font-display)] text-5xl sm:text-6xl font-black tabular-nums text-[#F4F6F8] leading-none">
                <span>{barcaGoals}</span>
                <span className="text-[#7A8591] text-2xl">–</span>
                <span>{oppGoals}</span>
              </div>
              <div className="mt-2 font-[var(--font-mono)] text-xs sm:text-sm tabular-nums text-[#00FF87] font-bold uppercase tracking-wider">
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
                <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none">
                  {opponent.name}
                </h2>
                <p className="text-[11px] text-[#7A8591] mt-1 font-[var(--font-mono)] tabular-nums">
                  OVR {opponent.ovr} · {opponent.shortCode}
                </p>
              </div>
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-[2px] border border-[#262C33] flex items-center justify-center font-[var(--font-display)] font-black text-sm text-white shrink-0"
                style={{ backgroundColor: opponent.primaryColor }}
              >
                {opponent.shortCode}
              </div>
            </div>
          </div>

          {/* Match Controls Strip */}
          <div className="mt-5 pt-4 border-t border-[#262C33] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {phase === 'PRE_MATCH' && (
                <>
                  <button
                    type="button"
                    onClick={handleKickOff}
                    className="chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider transition-colors duration-150"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Kick Off (Live + Key Moments)
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickSim}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] border border-[#262C33] bg-[#161A1E] hover:border-[#00FF87] text-[#F4F6F8] font-[var(--font-display)] text-base font-bold uppercase tracking-wider transition-colors duration-150"
                  >
                    <FastForward className="w-4 h-4 text-[#00FF87]" />
                    Quick Sim Match
                  </button>
                </>
              )}

              {phase === 'HALF_TIME' && (
                <button
                  type="button"
                  onClick={handleResumeSecondHalf}
                  className="chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider transition-colors duration-150"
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] hover:border-[#00FF87] disabled:opacity-45 text-[#F4F6F8] font-[var(--font-mono)] text-xs font-bold uppercase transition-colors duration-150"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>

                  <div className="flex items-center bg-[#111418] border border-[#262C33]">
                    {[1, 2, 4].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeed(spd)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-[var(--font-mono)] font-bold transition-colors duration-150 ${
                          speed === spd
                            ? 'bg-[#00FF87] text-[#0A0C0E]'
                            : 'text-[#7A8591] hover:text-[#F4F6F8]'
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
                  className="chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider transition-colors duration-150"
                >
                  {isPlayerCareer
                    ? 'Save Matchday & Return to My Pro'
                    : 'Proceed to Post-Match Press'}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-[var(--font-mono)] tabular-nums text-[#7A8591]">
              <span>
                Possession <strong className="text-[#F4F6F8]">{possession}% – {100 - possession}%</strong>
              </span>
              <span>
                Shots <strong className="text-[#F4F6F8]">{barcaShots} – {oppShots}</strong>
              </span>
              <span>
                xG <strong className="text-[#00FF87]">{barcaXg.toFixed(2)} – {oppXg.toFixed(2)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTIVE KEY HIGHLIGHT DECISION CARD */}
      {activeHighlight && (
        <div
          className={`chamfer-md border p-5 bg-[#161A1E] ${
            activeHighlight.side === 'attack' ? 'border-[#00FF87]' : 'border-amber-400'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span
              className={`skew-badge px-2 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase ${
                activeHighlight.side === 'attack'
                  ? 'bg-[#00FF87] text-[#0A0C0E]'
                  : 'bg-amber-400 text-[#0A0C0E]'
              }`}
            >
              <span className="skew-badge-inner">
                {activeHighlight.side === 'attack' ? (
                  <Zap className="w-3.5 h-3.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                Interactive Key Moment · {activeHighlight.minute}&apos;
              </span>
            </span>
            <span className="text-xs font-[var(--font-mono)] text-[#7A8591]">
              {activeHighlight.actor.name} · Sharpness {progression[activeHighlight.actor.id]?.sharpness ?? 75}
            </span>
          </div>

          <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
            {activeHighlight.title}
          </h2>
          <p className="text-sm text-[#7A8591] mt-1 mb-4">{activeHighlight.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeHighlight.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleResolveHighlight(choice)}
                className="broadcast-rail-hover text-left p-3.5 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#00FF87] hover:bg-[#1C2127]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#F4F6F8]">{choice.label}</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs font-bold text-[#00FF87] shrink-0">
                    {choice.successChance}%
                  </span>
                </div>
                <p className="text-xs font-[var(--font-mono)] text-[#7A8591] mt-1">
                  {choice.sublabel}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* INTERACTIVE PENALTY SHOOTOUT */}
      {phase === 'PENALTIES' && (
        <div className="border border-[#00FF87] bg-[#161A1E] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-[var(--font-display)] text-3xl font-black uppercase text-[#00FF87]">
                Penalty Shootout
              </h2>
              <p className="text-sm text-[#F4F6F8] mt-0.5">{penLastOutcome}</p>
            </div>
            <div className="font-[var(--font-display)] text-4xl font-black tabular-nums text-[#F4F6F8]">
              BAR {barcaPenScore} – {oppPenScore} {opponent.shortCode}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 p-4 bg-[#111418] border border-[#262C33]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#F4F6F8]">FC Barcelona</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.max(5, barcaPenDots.length) }).map((_, i) => {
                  const rec = barcaPenDots[i];
                  if (!rec) {
                    return <span key={i} className="w-5 h-5 rounded-[2px] border border-[#262C33]" />;
                  }
                  return rec.scored ? (
                    <CheckCircle2 key={i} className="w-5 h-5 text-[#00FF87]" />
                  ) : (
                    <XCircle key={i} className="w-5 h-5 text-rose-500" />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#F4F6F8]">{opponent.name}</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.max(5, oppPenDots.length) }).map((_, i) => {
                  const rec = oppPenDots[i];
                  if (!rec) {
                    return <span key={i} className="w-5 h-5 rounded-[2px] border border-[#262C33]" />;
                  }
                  return rec.scored ? (
                    <CheckCircle2 key={i} className="w-5 h-5 text-[#00FF87]" />
                  ) : (
                    <XCircle key={i} className="w-5 h-5 text-rose-500" />
                  );
                })}
              </div>
            </div>
          </div>

          {!penFinishedWinner ? (
            <div className="text-center space-y-4">
              <p className="text-sm font-[var(--font-mono)] font-bold uppercase text-[#00FF87]">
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
                    className="chamfer-sm min-w-[120px] py-3 px-5 bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E] font-[var(--font-display)] font-extrabold uppercase tracking-wider text-base transition-colors duration-150"
                  >
                    {penTurn === 'barca' ? `Shoot ${dir.label}` : `Dive ${dir.label}`}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <p className="font-[var(--font-display)] text-2xl font-extrabold uppercase text-[#F4F6F8]">
                {penFinishedWinner === 'barca'
                  ? 'FC Barcelona win the shootout!'
                  : `${opponent.name} win on penalties.`}
              </p>
              <button
                type="button"
                onClick={handleContinueAfterMatch}
                className="chamfer-sm px-6 py-3 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] font-extrabold uppercase tracking-wider text-base transition-colors duration-150"
              >
                Continue to Press Conference
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Split: Left 2D Radar Pitch + Commentary | Right Dugout Shouts & Substitutions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="telemetry-frame border border-[#262C33] bg-[#161A1E] p-4">
            <div className="flex items-center justify-between text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-2.5">
              <span>2D Tactical Radar · Barcelona Attacking Right →</span>
              <span className="text-[#00FF87] font-bold">
                Zone:{' '}
                {ballZone === 'att'
                  ? 'Final Third'
                  : ballZone === 'def'
                  ? 'Defensive Box'
                  : 'Midfield'}
              </span>
            </div>

            <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#0B120D] bg-[linear-gradient(to_right,rgba(0,255,135,0.035)_50%,transparent_50%)] bg-[length:48px_100%] border border-[#262C33]">
              <svg viewBox="0 0 100 60" className="w-full h-full" aria-label="2D Tactical Pitch Radar">
                <rect x="2" y="2" width="96" height="56" fill="none" stroke="rgba(244,246,248,0.22)" strokeWidth="0.4" />
                <line x1="50" y1="2" x2="50" y2="58" stroke="rgba(244,246,248,0.22)" strokeWidth="0.4" />
                <circle cx="50" cy="30" r="8" fill="none" stroke="rgba(244,246,248,0.22)" strokeWidth="0.4" />
                <rect x="2" y="14" width="13" height="32" fill="none" stroke="rgba(244,246,248,0.22)" strokeWidth="0.4" />
                <rect x="85" y="14" width="13" height="32" fill="none" stroke="rgba(244,246,248,0.22)" strokeWidth="0.4" />

                {barcaDots.map((dot, idx) => (
                  <circle
                    key={`b-${idx}`}
                    cx={dot.x}
                    cy={dot.y * 0.6}
                    r="1.9"
                    fill={idx === 0 ? '#F59E0B' : '#00FF87'}
                    stroke="#0A0C0E"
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
                    fill={idx === 0 ? '#7A8591' : opponent.primaryColor}
                    stroke="#F4F6F8"
                    strokeWidth="0.45"
                    className="transition-all duration-300"
                  />
                ))}

                <circle
                  cx={ballPos.x}
                  cy={ballPos.y * 0.6}
                  r="1.7"
                  fill="#F4F6F8"
                  stroke="#00FF87"
                  strokeWidth="0.6"
                  className="transition-all duration-200"
                />
              </svg>
            </div>
          </div>

          <div className="border border-[#262C33] bg-[#161A1E] p-4">
            <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8] mb-3 border-b border-[#262C33] pb-2">
              Live Match Commentary
            </h2>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {commentary.length === 0 ? (
                <p className="text-sm text-[#7A8591] py-4 text-center">
                  Press Kick Off for live Key Highlights, or Quick Sim Match to advance instantly.
                </p>
              ) : (
                commentary.map((item) => {
                  const badgeColor =
                    item.type === 'goal'
                      ? item.team === 'barca'
                        ? 'text-[#00FF87] font-bold'
                        : 'text-rose-500 font-bold'
                      : item.type === 'save' || item.type === 'highlight'
                      ? 'text-[#F4F6F8] font-medium'
                      : item.type === 'sub' || item.type === 'shout'
                      ? 'text-amber-400'
                      : 'text-[#7A8591]';

                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 py-1.5 border-b border-[#262C33] text-xs sm:text-sm"
                    >
                      <span className="font-[var(--font-mono)] tabular-nums text-[#7A8591] w-10 shrink-0">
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
          {isPlayerCareer && proPlayer ? (
            <div className="border border-[#00FF87]/60 bg-[#161A1E] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                    My Pro Match Tracker · {proPlayer.shortName}
                  </h2>
                  <p className="text-xs text-[#7A8591]">
                    {proOnPitch
                      ? 'On the Pitch · Highlights focus on your Pro'
                      : proMatchSelection === 'BENCH_SUB'
                      ? 'On the Bench · Coach expected to sub you in at 60’'
                      : 'Reserves · Raise Job Security to earn match minutes'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-[var(--font-display)] text-3xl font-black text-[#00FF87] tabular-nums leading-none">
                    {proOnPitch || proMinutes > 0 ? proRating.toFixed(1) : '—'}
                  </span>
                  <p className="text-[10px] font-[var(--font-mono)] uppercase text-[#7A8591]">RATING</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center font-[var(--font-mono)] tabular-nums text-xs">
                <div className="bg-[#111418] py-2 border border-[#262C33]">
                  <p className="text-[10px] text-[#7A8591]">MINS</p>
                  <p className="text-sm font-bold text-[#F4F6F8]">{proMinutes}&apos;</p>
                </div>
                <div className="bg-[#111418] py-2 border border-[#262C33]">
                  <p className="text-[10px] text-[#7A8591]">GOALS</p>
                  <p className="text-sm font-bold text-[#00FF87]">{proGoals}</p>
                </div>
                <div className="bg-[#111418] py-2 border border-[#262C33]">
                  <p className="text-[10px] text-[#7A8591]">ASSISTS</p>
                  <p className="text-sm font-bold text-[#F4F6F8]">{proAssists}</p>
                </div>
                <div className="bg-[#111418] py-2 border border-[#262C33]">
                  <p className="text-[10px] text-[#7A8591]">STOPS</p>
                  <p className="text-sm font-bold text-[#F4F6F8]">{proSaves}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-[#262C33] bg-[#161A1E] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8] inline-flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#00FF87]" />
                  Touchline Shouts
                </h2>
                <span className="text-[11px] font-[var(--font-mono)] uppercase tabular-nums text-[#7A8591]">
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
                      className={`p-2.5 rounded-[2px] border text-left transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#00FF87] border-[#00FF87] text-[#0A0C0E]'
                          : disabled
                          ? 'bg-[#111418] border-[#262C33] text-[#7A8591]/50 cursor-not-allowed'
                          : 'bg-[#111418] border-[#262C33] hover:border-[#00FF87] text-[#F4F6F8]'
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider">{s.label}</p>
                      <p className={`text-[10px] font-[var(--font-mono)] mt-0.5 leading-tight ${isActive ? 'text-[#0A0C0E]' : 'text-[#7A8591]'}`}>
                        {s.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border border-[#262C33] bg-[#161A1E] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8] inline-flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-[#00FF87]" />
                Pitch Stamina &amp; Substitutions
              </h2>
              <span className="font-[var(--font-mono)] text-xs tabular-nums text-[#7A8591]">
                Subs: <strong className="text-[#F4F6F8]">{subsUsed}/{maxSubsAllowed}</strong>
              </span>
            </div>

            {selectedPitchSubIdx !== null && (
              <div className="mb-3 p-3 bg-[#111418] border border-[#00FF87]">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-[#F4F6F8]">
                    Replace {lineup[selectedPitchSubIdx]?.shortName} with:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPitchSubIdx(null)}
                    className="text-xs font-[var(--font-mono)] uppercase text-[#7A8591] hover:text-[#F4F6F8]"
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
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[2px] border border-[#262C33] bg-[#161A1E] hover:border-[#00FF87] text-xs text-[#F4F6F8]"
                      >
                        <span>
                          <strong className="font-[var(--font-mono)] text-[#00FF87] mr-2">
                            {subOvr}
                          </strong>
                          {sub.shortName} ({sub.position}) · FIT {subFit}%
                        </span>
                        <span className="text-[#00FF87] font-[var(--font-mono)] uppercase font-bold">Sub On</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="max-h-72 overflow-y-auto divide-y divide-[#262C33] pr-1">
              {lineup.map((player, idx) => {
                const stam = Math.round(staminaMap[player.id] ?? 95);
                const stamBarColor =
                  stam >= 70 ? 'bg-[#00FF87]' : stam >= 45 ? 'bg-amber-400' : 'bg-rose-500';
                const canSub =
                  !isPlayerCareer &&
                  subsUsed < maxSubsAllowed &&
                  phase !== 'FULL_TIME' &&
                  phase !== 'PENALTIES';
                const isProLineupRow = isPlayerCareer && proPlayer && player.id === proPlayer.id;

                return (
                  <div
                    key={player.id}
                    className={`py-2 flex items-center justify-between gap-3 ${
                      isProLineupRow ? 'bg-[#1C2127] px-2' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#F4F6F8] truncate">
                          <span className="font-[var(--font-mono)] text-[#7A8591] mr-1.5">
                            {player.position}
                          </span>
                          {player.shortName}
                          {isProLineupRow && (
                            <span className="ml-1.5 text-[10px] font-[var(--font-mono)] font-bold text-[#00FF87]">
                              YOU
                            </span>
                          )}
                        </span>
                        <span className="font-[var(--font-mono)] tabular-nums text-[#7A8591]">
                          {stam}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#0A0C0E] overflow-hidden">
                        <div
                          className={`h-full ${stamBarColor} transition-all duration-300`}
                          style={{ width: `${stam}%` }}
                        />
                      </div>
                    </div>

                    {!isPlayerCareer && (
                      <button
                        type="button"
                        disabled={!canSub}
                        onClick={() => setSelectedPitchSubIdx(idx)}
                        className={`px-2.5 py-1.5 rounded-[2px] font-[var(--font-mono)] text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          selectedPitchSubIdx === idx
                            ? 'bg-[#00FF87] text-[#0A0C0E]'
                            : canSub
                            ? 'border border-[#262C33] bg-[#111418] hover:border-[#00FF87] text-[#F4F6F8]'
                            : 'bg-[#111418] text-[#7A8591]/40 cursor-not-allowed'
                        }`}
                      >
                        Sub
                      </button>
                    )}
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
