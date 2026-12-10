import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Check,
  Coins,
  GraduationCap,
  Lock,
  CalendarClock,
} from 'lucide-react';
import {
  BARCA_LEGENDS_POOL,
  LA_MASIA_PACK_POOL,
  TRANSFER_MARKET_POOL,
} from '../data/players';
import {
  CareerState,
  KnockoutRound,
  PlayerCard,
  Position,
  SquadRole,
} from '../types/game';
import { getTransferWindowStatus } from '../utils/calendar';
import { getTargetMeta } from '../utils/negotiation';
import { PlayerShieldCard } from './PlayerShieldCard';
import { TransferNegotiationModal } from './TransferNegotiationModal';

interface TransfersAndScoutingProps {
  clubRoster: PlayerCard[];
  startingXI: PlayerCard[];
  startingXIIds: string[];
  budgetM: number;
  uclPoints: number;
  teamOvr: number;
  career: CareerState;
  onCompleteNegotiatedTransfer: (deal: {
    player: PlayerCard;
    cashFeeM: number;
    swapPlayerId: string | null;
    wageK: number;
    contractYears: number;
    squadRole: SquadRole;
  }) => void;
  onNegotiationWalkAway: (playerId: string) => void;
  onUnlockSkillPlayer: (player: PlayerCard, costPoints: number) => void;
  onSellClubPlayer: (playerId: string, refundM: number) => void;
}

type SubTab = 'market' | 'lamasia' | 'legends' | 'sell';

const ROUND_RANK: Record<KnockoutRound, number> = {
  R16: 1,
  QF: 2,
  SF: 3,
  FINAL: 4,
};

interface SkillUnlockRule {
  playerId: string;
  title: string;
  requirementLabel: string;
  costPoints: number;
  isUnlocked: (c: CareerState) => boolean;
  progressText: (c: CareerState) => string;
}

const LA_MASIA_MILESTONES: SkillUnlockRule[] = [
  {
    playerId: 'masia-guille',
    title: 'Tactical Midfield Synergy',
    requirementLabel: 'Reach 28/33 Squad Chemistry',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.maxChemistryReached >= 28,
    progressText: (c) => `${Math.min(28, c.skillStats.maxChemistryReached)}/28 Chem`,
  },
  {
    playerId: 'masia-gerard',
    title: 'Defensive Discipline',
    requirementLabel: 'Keep 1 Clean Sheet in a match',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.cleanSheets >= 1,
    progressText: (c) => `${Math.min(1, c.skillStats.cleanSheets)}/1 Clean Sheet`,
  },
  {
    playerId: 'masia-dro',
    title: 'Possession Mastery',
    requirementLabel: 'Win a match with 56%+ Possession',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.highPossessionWins >= 1,
    progressText: (c) => `${Math.min(1, c.skillStats.highPossessionWins)}/1 High-Possession Win`,
  },
  {
    playerId: 'masia-toni',
    title: 'Clinical Attacking Display',
    requirementLabel: 'Score 3+ goals in a single match',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.maxGoalsInMatch >= 3,
    progressText: (c) => `Best: ${c.skillStats.maxGoalsInMatch}/3 Goals`,
  },
  {
    playerId: 'masia-cubarsi-ucl',
    title: 'Perfect Squad Cohesion',
    requirementLabel: 'Reach 31/33 Squad Chemistry',
    costPoints: 120,
    isUnlocked: (c) => c.skillStats.maxChemistryReached >= 31,
    progressText: (c) => `${Math.min(31, c.skillStats.maxChemistryReached)}/31 Chem`,
  },
  {
    playerId: 'masia-yamal-toty',
    title: 'European Quarter-Finalist',
    requirementLabel: 'Reach the UCL Quarter-Finals (or win 2 matches)',
    costPoints: 180,
    isUnlocked: (c) => ROUND_RANK[c.skillStats.highestRoundReached] >= 2 || c.wins >= 2,
    progressText: (c) =>
      ROUND_RANK[c.skillStats.highestRoundReached] >= 2 || c.wins >= 2
        ? 'Milestone Complete'
        : `${c.wins}/2 Wins · Stage: ${c.skillStats.highestRoundReached}`,
  },
];

const LEGEND_MILESTONES: SkillUnlockRule[] = [
  {
    playerId: 'legend-busquets',
    title: 'Tiki-Taka Controller',
    requirementLabel: 'Win 1 match with 56%+ Possession',
    costPoints: 260,
    isUnlocked: (c) => c.skillStats.highPossessionWins >= 1,
    progressText: (c) => `${Math.min(1, c.skillStats.highPossessionWins)}/1 High-Possession Win`,
  },
  {
    playerId: 'legend-puyol',
    title: 'Heart of the Captain',
    requirementLabel: 'Keep 1 Clean Sheet (or win a Penalty Shootout)',
    costPoints: 280,
    isUnlocked: (c) => c.skillStats.cleanSheets >= 1 || c.skillStats.penaltyWins >= 1,
    progressText: (c) =>
      `${Math.min(1, c.skillStats.cleanSheets)} Clean Sheet · ${c.skillStats.penaltyWins} Pen Win`,
  },
  {
    playerId: 'legend-suarez',
    title: 'Lethal Striker Record',
    requirementLabel: 'Score 4 total campaign goals',
    costPoints: 320,
    isUnlocked: (c) => c.goalsScored >= 4,
    progressText: (c) => `${Math.min(4, c.goalsScored)}/4 Campaign Goals`,
  },
  {
    playerId: 'legend-xavi',
    title: 'Midfield Maestro',
    requirementLabel: 'Reach Quarter-Finals & 30/33 Chemistry',
    costPoints: 360,
    isUnlocked: (c) =>
      ROUND_RANK[c.skillStats.highestRoundReached] >= 2 &&
      c.skillStats.maxChemistryReached >= 30,
    progressText: (c) =>
      `Stage: ${c.skillStats.highestRoundReached} (Need QF) · Max Chem: ${c.skillStats.maxChemistryReached}/30`,
  },
  {
    playerId: 'legend-iniesta',
    title: 'Big-Game Genius',
    requirementLabel: 'Win 2 matches & reach Quarter-Finals',
    costPoints: 360,
    isUnlocked: (c) => ROUND_RANK[c.skillStats.highestRoundReached] >= 2 && c.wins >= 2,
    progressText: (c) => `${c.wins}/2 Wins · Stage: ${c.skillStats.highestRoundReached}`,
  },
  {
    playerId: 'legend-ronaldinho',
    title: 'Camp Nou Magic',
    requirementLabel: 'Reach Semi-Finals & score 6+ goals',
    costPoints: 420,
    isUnlocked: (c) => ROUND_RANK[c.skillStats.highestRoundReached] >= 3 && c.goalsScored >= 6,
    progressText: (c) =>
      `Stage: ${c.skillStats.highestRoundReached} (Need SF) · ${c.goalsScored}/6 Goals`,
  },
  {
    playerId: 'legend-cruyff',
    title: 'Total Football Architect',
    requirementLabel: 'Reach Semi-Finals with 31/33 Chemistry',
    costPoints: 460,
    isUnlocked: (c) =>
      ROUND_RANK[c.skillStats.highestRoundReached] >= 3 &&
      c.skillStats.maxChemistryReached >= 31,
    progressText: (c) =>
      `Stage: ${c.skillStats.highestRoundReached} (Need SF) · Max Chem: ${c.skillStats.maxChemistryReached}/31`,
  },
  {
    playerId: 'legend-messi',
    title: 'King of Europe',
    requirementLabel: 'Reach the UCL Final (or win 4 matches)',
    costPoints: 520,
    isUnlocked: (c) => ROUND_RANK[c.skillStats.highestRoundReached] >= 4 || c.wins >= 4,
    progressText: (c) =>
      `Stage: ${c.skillStats.highestRoundReached} (Need FINAL) · ${c.wins}/4 Wins`,
  },
];

export const TransfersAndScouting: React.FC<TransfersAndScoutingProps> = ({
  clubRoster,
  startingXI,
  startingXIIds,
  budgetM,
  uclPoints,
  teamOvr,
  career,
  onCompleteNegotiatedTransfer,
  onNegotiationWalkAway,
  onUnlockSkillPlayer,
  onSellClubPlayer,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('market');
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'ATT' | 'MID' | 'DEF' | 'GK'>('ALL');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [negotiatingPlayer, setNegotiatingPlayer] = useState<PlayerCard | null>(null);

  const windowStatus = useMemo(
    () => getTransferWindowStatus(career.currentDate),
    [career.currentDate]
  );

  const ownedIds = useMemo(() => new Set(clubRoster.map((p) => p.id)), [clubRoster]);

  const filteredMarket = useMemo(() => {
    const groupMap: Record<'ATT' | 'MID' | 'DEF' | 'GK', Position[]> = {
      ATT: ['ST', 'LW', 'RW'],
      MID: ['CAM', 'CM', 'CDM'],
      DEF: ['LB', 'CB', 'RB'],
      GK: ['GK'],
    };
    const list =
      marketFilter === 'ALL'
        ? TRANSFER_MARKET_POOL
        : TRANSFER_MARKET_POOL.filter((p) => groupMap[marketFilter].includes(p.position));
    return [...list].sort((a, b) => b.ovr - a.ovr);
  }, [marketFilter]);

  const sellableReserves = useMemo(() => {
    return clubRoster
      .filter((p) => !startingXIIds.includes(p.id))
      .sort((a, b) => a.ovr - b.ovr);
  }, [clubRoster, startingXIIds]);

  const laMasiaReadyCount = useMemo(
    () =>
      LA_MASIA_MILESTONES.filter(
        (m) => !ownedIds.has(m.playerId) && m.isUnlocked(career) && uclPoints >= m.costPoints
      ).length,
    [ownedIds, career, uclPoints]
  );

  const legendsReadyCount = useMemo(
    () =>
      LEGEND_MILESTONES.filter(
        (m) => !ownedIds.has(m.playerId) && m.isUnlocked(career) && uclPoints >= m.costPoints
      ).length,
    [ownedIds, career, uclPoints]
  );

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Transfers, Negotiations & Academy
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Negotiate club fees & player contracts during July, August, and January windows · Budget{' '}
            <strong className="font-[var(--font-mono)] text-emerald-400">€{budgetM.toFixed(1)}M</strong>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F172A] border border-white/10 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('market')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap transition-colors ${
              subTab === 'market' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Transfer Market
          </button>
          <button
            type="button"
            onClick={() => setSubTab('lamasia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap transition-colors ${
              subTab === 'lamasia' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            La Masia Promotions{laMasiaReadyCount > 0 ? ` (${laMasiaReadyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('legends')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap transition-colors ${
              subTab === 'legends' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            Legends Hall{legendsReadyCount > 0 ? ` (${legendsReadyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sell')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap transition-colors ${
              subTab === 'sell' ? 'bg-[#A50044] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Coins className="w-4 h-4" />
            Sell Surplus ({sellableReserves.length})
          </button>
        </div>
      </div>

      {/* Transfer Window Status Banner (visible on Market & Sell tabs) */}
      {(subTab === 'market' || subTab === 'sell') && (
        <div
          className={`mb-5 px-4 py-3 rounded-lg border text-sm flex flex-wrap items-center justify-between gap-3 ${
            windowStatus.isOpen
              ? 'bg-emerald-950/40 border-emerald-400/35 text-emerald-200'
              : 'bg-amber-950/40 border-amber-400/40 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {windowStatus.isOpen ? (
              <CalendarClock className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>
              <strong className="font-semibold">{windowStatus.windowName}:</strong>{' '}
              {windowStatus.headline}
            </span>
          </div>
          <span className="text-xs font-[var(--font-mono)] text-slate-300">
            Active Windows: Jul · Aug · Jan
          </span>
        </div>
      )}

      {feedbackMsg && (
        <div className="mb-5 px-4 py-3 rounded-lg bg-emerald-950/60 border border-emerald-400/40 text-sm text-emerald-200 flex items-center justify-between gap-3">
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-xs font-semibold text-emerald-300 hover:text-white whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* DIRECT TRANSFER MARKET (TWO-STEP NEGOTIATION) */}
      {subTab === 'market' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(['ALL', 'ATT', 'MID', 'DEF', 'GK'] as const).map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setMarketFilter(group)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    marketFilter === group
                      ? 'bg-[#004D98] text-white'
                      : 'bg-[#0F172A] text-slate-400 hover:text-white border border-white/10'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              All signings require club fee & personal terms agreement · Budget:{' '}
              <strong className="font-[var(--font-mono)] tabular-nums text-emerald-400">
                €{budgetM.toFixed(1)}M
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredMarket.map((player) => {
              const alreadyOwned = ownedIds.has(player.id);
              const meta = getTargetMeta(player);
              const blockedUntil = career.negotiationWalkAways?.[player.id];
              const walkedAwayCooldown = Boolean(
                blockedUntil && career.currentDate < blockedUntil
              );
              const requiresProvenManager = player.ovr >= 90;
              const managerProven =
                ROUND_RANK[career.skillStats.highestRoundReached] >= 2 || career.wins >= 1;
              const lockedBySkill = requiresProvenManager && !managerProven;
              const cannotAffordMin = budgetM < Math.round(player.marketValueM * 0.65);

              const disabled =
                alreadyOwned ||
                !windowStatus.isOpen ||
                walkedAwayCooldown ||
                lockedBySkill;

              return (
                <div
                  key={player.id}
                  className="rounded-xl border border-white/10 bg-[#0F172A] p-4 flex flex-col items-center justify-between gap-3"
                >
                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full text-center text-[11px] text-slate-400 space-y-0.5">
                    <p className="text-slate-200 font-medium truncate">
                      {meta.sellingClub} · {meta.squadImportance}
                    </p>
                    <p className="font-[var(--font-mono)]">
                      Contract {meta.contractYearsLeft}y · €{meta.currentWageK}K/wk
                    </p>
                  </div>

                  <div className="w-full space-y-1.5">
                    {lockedBySkill && !alreadyOwned && (
                      <p className="text-[11px] text-amber-300 text-center">
                        Requires 1 Win or UCL Quarter-Finals
                      </p>
                    )}
                    {walkedAwayCooldown && !alreadyOwned && (
                      <p className="text-[11px] text-rose-300 text-center">
                        Talks collapsed · Retry next window
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setNegotiatingPlayer(player)}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                        alreadyOwned
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-400/30 cursor-default'
                          : disabled
                          ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                          : cannotAffordMin
                          ? 'bg-amber-950/60 hover:bg-amber-900/60 text-amber-200 border border-amber-400/30'
                          : 'bg-[#004D98] hover:bg-[#005BB5] text-white'
                      }`}
                    >
                      {alreadyOwned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          In Your Club
                        </>
                      ) : !windowStatus.isOpen ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Window Closed
                        </>
                      ) : walkedAwayCooldown ? (
                        'Talks Collapsed'
                      ) : lockedBySkill ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Locked (€{player.marketValueM}M)
                        </>
                      ) : (
                        `Negotiate Transfer`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LA MASIA ACADEMY PROMOTIONS */}
      {subTab === 'lamasia' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Complete tactical chemistry and matchday performance milestones to promote homegrown La Masia talents into your first-team squad.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {LA_MASIA_MILESTONES.map((milestone) => {
              const player = LA_MASIA_PACK_POOL.find((p) => p.id === milestone.playerId);
              if (!player) return null;
              const alreadyOwned = ownedIds.has(player.id);
              const unlocked = milestone.isUnlocked(career);
              const canAffordPts = uclPoints >= milestone.costPoints;

              return (
                <div
                  key={player.id}
                  className="rounded-xl border border-white/10 bg-[#0F172A] p-4 flex flex-col items-center justify-between gap-4"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-xs border-b border-white/10 pb-2.5">
                    <span className="font-semibold text-emerald-300">{milestone.title}</span>
                    <span className="font-[var(--font-mono)] text-slate-400">
                      {milestone.costPoints === 0 ? 'Free Merit' : `${milestone.costPoints} UCL Pts`}
                    </span>
                  </div>

                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full space-y-2.5">
                    <div className="text-center">
                      <p className="text-xs font-medium text-white">{milestone.requirementLabel}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-slate-400 mt-0.5">
                        {milestone.progressText(career)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={alreadyOwned || !unlocked || !canAffordPts}
                      onClick={() => {
                        onUnlockSkillPlayer(player, milestone.costPoints);
                        setFeedbackMsg(
                          `Promoted ${player.name} (${player.ovr} ${player.position}) from La Masia!`
                        );
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                        alreadyOwned
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-400/30 cursor-default'
                          : unlocked && canAffordPts
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {alreadyOwned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Promoted to Squad
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Complete Milestone
                        </>
                      ) : !canAffordPts ? (
                        `Need ${milestone.costPoints} UCL Pts`
                      ) : milestone.costPoints === 0 ? (
                        'Promote to First Team'
                      ) : (
                        `Promote · ${milestone.costPoints} UCL Pts`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BARÇA LEGENDS HALL OF HONOR */}
      {subTab === 'legends' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Unlock iconic FC Barcelona Legends strictly through European tournament achievements and earned UCL Points ({uclPoints} available).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {LEGEND_MILESTONES.map((milestone) => {
              const player = BARCA_LEGENDS_POOL.find((p) => p.id === milestone.playerId);
              if (!player) return null;
              const alreadyOwned = ownedIds.has(player.id);
              const unlocked = milestone.isUnlocked(career);
              const canAffordPts = uclPoints >= milestone.costPoints;

              return (
                <div
                  key={player.id}
                  className="rounded-xl border border-[#D4AF37]/30 bg-[#0F172A] p-4 flex flex-col items-center justify-between gap-4"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-xs border-b border-white/10 pb-2">
                    <span className="font-semibold text-[#FDE68A] truncate">{milestone.title}</span>
                    <span className="font-[var(--font-mono)] text-cyan-300 shrink-0">
                      {milestone.costPoints} Pts
                    </span>
                  </div>

                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full space-y-2.5">
                    <div className="text-center">
                      <p className="text-xs font-medium text-white">{milestone.requirementLabel}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-slate-400 mt-0.5">
                        {milestone.progressText(career)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={alreadyOwned || !unlocked || !canAffordPts}
                      onClick={() => {
                        onUnlockSkillPlayer(player, milestone.costPoints);
                        setFeedbackMsg(
                          `Legend Unlocked! ${player.name} (${player.ovr} ${player.position}) joined FC Barcelona!`
                        );
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                        alreadyOwned
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-400/30 cursor-default'
                          : unlocked && canAffordPts
                          ? 'bg-[#D4AF37] hover:bg-[#E5C158] text-[#070B19]'
                          : 'bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {alreadyOwned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          In Your Club
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Milestone Locked
                        </>
                      ) : !canAffordPts ? (
                        `Need ${milestone.costPoints} UCL Pts`
                      ) : (
                        `Claim Icon · ${milestone.costPoints} Pts`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SELL SURPLUS RESERVES */}
      {subTab === 'sell' && (
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
          <div className="mb-4">
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
              Sell Reserve Players (75% Valuation)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Players can only be sold during open Transfer Windows (July, August, January). Starting XI players are protected.
            </p>
          </div>

          <div className="divide-y divide-white/5">
            {sellableReserves.map((player) => {
              const salePrice = Math.round(player.marketValueM * 0.75);
              const dispOvr = player.ovr + (career.progression[player.id]?.ovrBonus ?? 0);
              return (
                <div key={player.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-[var(--font-display)] text-xl font-bold tabular-nums text-[#F3D26A] w-8 text-center">
                      {dispOvr}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {player.nationalityFlag} {player.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {player.position} · Age {player.age} · Value €{player.marketValueM}M
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!windowStatus.isOpen}
                    onClick={() => {
                      onSellClubPlayer(player.id, salePrice);
                      setFeedbackMsg(`Sold ${player.name} for +€${salePrice}M transfer budget.`);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      windowStatus.isOpen
                        ? 'bg-[#A50044] hover:bg-[#C20050] text-white'
                        : 'bg-white/5 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {windowStatus.isOpen ? `Sell for +€${salePrice}M` : 'Window Closed'}
                  </button>
                </div>
              );
            })}
            {sellableReserves.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                No surplus reserve players available to sell.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TWO-STEP TRANSFER NEGOTIATION MODAL */}
      {negotiatingPlayer && (
        <TransferNegotiationModal
          player={negotiatingPlayer}
          budgetM={budgetM}
          clubRoster={clubRoster}
          startingXI={startingXI}
          startingXIIds={startingXIIds}
          teamOvr={teamOvr}
          morale={career.morale}
          uclTitlesWon={career.uclTitlesWon}
          onCompleteDeal={(deal) => {
            onCompleteNegotiatedTransfer(deal);
            setFeedbackMsg(
              `Signed ${deal.player.name} (${deal.player.ovr} ${deal.player.position}) for €${deal.cashFeeM.toFixed(
                1
              )}M (${deal.contractYears}y, €${deal.wageK}K/wk, ${deal.squadRole})!`
            );
          }}
          onWalkAway={(pId) => {
            onNegotiationWalkAway(pId);
          }}
          onClose={() => setNegotiatingPlayer(null)}
        />
      )}
    </section>
  );
};
