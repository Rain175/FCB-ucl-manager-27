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
import { getTransferWindowStatus } from '../utils/calendar';
import { getTargetMeta } from '../utils/negotiation';
import { PlayerShieldCard } from './PlayerShieldCard';
import { TransferNegotiationModal } from './TransferNegotiationModal';

const ROUND_RANK = {
  R16: 1,
  QF: 2,
  SF: 3,
  FINAL: 4,
};

const LA_MASIA_MILESTONES = [
  {
    playerId: 'masia-brian-farinas',
    title: 'Tactical Midfield Synergy',
    requirementLabel: 'Reach 28/33 Squad Chemistry',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.maxChemistryReached >= 28,
    progressText: (c) => `${Math.min(28, c.skillStats.maxChemistryReached)}/28 Chem`,
  },
  {
    playerId: 'masia-xavi-espart',
    title: 'Defensive Discipline',
    requirementLabel: 'Keep 1 Clean Sheet in a match',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.cleanSheets >= 1,
    progressText: (c) => `${Math.min(1, c.skillStats.cleanSheets)}/1 Clean Sheet`,
  },
  {
    playerId: 'masia-jesse-bisiwu',
    title: 'Possession Mastery',
    requirementLabel: 'Win a match with 56%+ Possession',
    costPoints: 0,
    isUnlocked: (c) => c.skillStats.highPossessionWins >= 1,
    progressText: (c) => `${Math.min(1, c.skillStats.highPossessionWins)}/1 High-Possession Win`,
  },
  {
    playerId: 'masia-hamza-abdelkarim',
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

const LEGEND_MILESTONES = [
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

export const TransfersAndScouting = ({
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
  const [subTab, setSubTab] = useState('market');
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [feedbackMsg, setFeedbackMsg] = useState(null);
  const [negotiatingPlayer, setNegotiatingPlayer] = useState(null);

  const windowStatus = useMemo(
    () => getTransferWindowStatus(career.currentDate),
    [career.currentDate]
  );

  const ownedIds = useMemo(() => new Set(clubRoster.map((p) => p.id)), [clubRoster]);

  const filteredMarket = useMemo(() => {
    const groupMap = {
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
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      {/* Header & Sub-Navigation */}
      <div className="border-b border-[#262C33] pb-4 mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.18em] text-[#00FF87]">
            Recruitment &amp; Scouting Network
          </p>
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-1">
            Transfers, Negotiations &amp; Academy
          </h1>
          <p className="text-xs sm:text-sm text-[#7A8591] mt-1">
            Negotiate club fees &amp; player contracts during July, August, and January windows · Budget{' '}
            <strong className="font-[var(--font-mono)] text-[#00FF87]">€{budgetM.toFixed(1)}M</strong>
          </p>
        </div>

        <div className="flex items-center border border-[#262C33] bg-[#111418] overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('market')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              subTab === 'market'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Transfer Market
          </button>
          <button
            type="button"
            onClick={() => setSubTab('lamasia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              subTab === 'lamasia'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            La Masia Promotions{laMasiaReadyCount > 0 ? ` (${laMasiaReadyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('legends')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              subTab === 'legends'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <Award className="w-4 h-4" />
            Legends Hall{legendsReadyCount > 0 ? ` (${legendsReadyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sell')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              subTab === 'sell'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <Coins className="w-4 h-4" />
            Sell Surplus ({sellableReserves.length})
          </button>
        </div>
      </div>

      {/* Transfer Window Status Banner */}
      {(subTab === 'market' || subTab === 'sell') && (
        <div
          className={`mb-5 px-4 py-3 border text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 bg-[#161A1E] ${
            windowStatus.isOpen ? 'border-[#00FF87]/50 text-[#F4F6F8]' : 'border-amber-500/50 text-[#F4F6F8]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {windowStatus.isOpen ? (
              <CalendarClock className="w-4 h-4 text-[#00FF87] shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>
              <strong className={windowStatus.isOpen ? 'text-[#00FF87]' : 'text-amber-400'}>
                {windowStatus.windowName}:
              </strong>{' '}
              {windowStatus.headline}
            </span>
          </div>
          <span className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
            Active Windows: Jul · Aug · Jan
          </span>
        </div>
      )}

      {feedbackMsg && (
        <div className="mb-5 px-4 py-3 bg-[#161A1E] border border-[#00FF87]/60 text-sm text-[#F4F6F8] flex items-center justify-between gap-3">
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-xs font-[var(--font-mono)] uppercase font-bold text-[#00FF87] hover:text-[#F4F6F8] whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* DIRECT TRANSFER MARKET */}
      {subTab === 'market' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {['ALL', 'ATT', 'MID', 'DEF', 'GK'].map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setMarketFilter(group)}
                  className={`px-3 py-1.5 text-[11px] font-[var(--font-mono)] font-bold rounded-[2px] border whitespace-nowrap transition-colors duration-150 ${
                    marketFilter === group
                      ? 'bg-[#00FF87] text-[#0A0C0E] border-[#00FF87]'
                      : 'bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] border-[#262C33]'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#7A8591] font-[var(--font-mono)]">
              All signings require club fee &amp; personal terms · Budget:{' '}
              <strong className="tabular-nums text-[#00FF87]">
                €{budgetM.toFixed(1)}M
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  className="border border-[#262C33] bg-[#161A1E] p-4 flex flex-col items-center justify-between gap-3"
                >
                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full text-center text-[11px] text-[#7A8591] space-y-0.5 border-t border-[#262C33] pt-2.5">
                    <p className="text-[#F4F6F8] font-semibold truncate">
                      {meta.sellingClub} · {meta.squadImportance}
                    </p>
                    <p className="font-[var(--font-mono)] tabular-nums">
                      Contract {meta.contractYearsLeft}y · €{meta.currentWageK}K/wk
                    </p>
                  </div>

                  <div className="w-full space-y-1.5">
                    {lockedBySkill && !alreadyOwned && (
                      <p className="text-[11px] font-[var(--font-mono)] text-amber-400 text-center">
                        Requires 1 Win or UCL Quarter-Finals
                      </p>
                    )}
                    {walkedAwayCooldown && !alreadyOwned && (
                      <p className="text-[11px] font-[var(--font-mono)] text-rose-500 text-center">
                        Talks collapsed · Retry next window
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setNegotiatingPlayer(player)}
                      className={`w-full py-2.5 px-4 rounded-[2px] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 ${
                        alreadyOwned
                          ? 'bg-[#111418] text-[#00FF87] border border-[#00FF87]/50 cursor-default'
                          : disabled
                          ? 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
                          : cannotAffordMin
                          ? 'bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-500/50'
                          : 'bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E]'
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
                        'Negotiate Transfer'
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
          <p className="text-xs text-[#7A8591]">
            Complete tactical chemistry and matchday performance milestones to promote homegrown La Masia talents into your first-team squad.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {LA_MASIA_MILESTONES.map((milestone) => {
              const player = LA_MASIA_PACK_POOL.find((p) => p.id === milestone.playerId);
              if (!player) return null;
              const alreadyOwned = ownedIds.has(player.id);
              const unlocked = milestone.isUnlocked(career);
              const canAffordPts = uclPoints >= milestone.costPoints;

              return (
                <div
                  key={player.id}
                  className="border border-[#262C33] bg-[#161A1E] p-4 flex flex-col items-center justify-between gap-4"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-xs border-b border-[#262C33] pb-2.5">
                    <span className="font-bold uppercase tracking-wider text-[#00FF87] font-[var(--font-mono)]">
                      {milestone.title}
                    </span>
                    <span className="font-[var(--font-mono)] text-[#7A8591]">
                      {milestone.costPoints === 0 ? 'Free Merit' : `${milestone.costPoints} UCL Pts`}
                    </span>
                  </div>

                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full space-y-2.5">
                    <div className="text-center">
                      <p className="text-xs font-semibold text-[#F4F6F8]">{milestone.requirementLabel}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591] mt-0.5">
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
                      className={`w-full py-2.5 px-4 rounded-[2px] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 ${
                        alreadyOwned
                          ? 'bg-[#111418] text-[#00FF87] border border-[#00FF87]/50 cursor-default'
                          : unlocked && canAffordPts
                          ? 'bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E]'
                          : 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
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
          <p className="text-xs text-[#7A8591]">
            Unlock iconic FC Barcelona Legends strictly through European tournament achievements and earned UCL Points (
            <strong className="text-[#00FF87] font-[var(--font-mono)]">{uclPoints}</strong> available).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LEGEND_MILESTONES.map((milestone) => {
              const player = BARCA_LEGENDS_POOL.find((p) => p.id === milestone.playerId);
              if (!player) return null;
              const alreadyOwned = ownedIds.has(player.id);
              const unlocked = milestone.isUnlocked(career);
              const canAffordPts = uclPoints >= milestone.costPoints;

              return (
                <div
                  key={player.id}
                  className="border border-[#D4AF37]/45 bg-[#161A1E] p-4 flex flex-col items-center justify-between gap-4"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-xs border-b border-[#262C33] pb-2">
                    <span className="font-bold uppercase tracking-wider text-[#FDE68A] truncate font-[var(--font-mono)]">
                      {milestone.title}
                    </span>
                    <span className="font-[var(--font-mono)] text-[#00FF87] shrink-0">
                      {milestone.costPoints} Pts
                    </span>
                  </div>

                  <PlayerShieldCard player={player} size="md" />

                  <div className="w-full space-y-2.5">
                    <div className="text-center">
                      <p className="text-xs font-semibold text-[#F4F6F8]">{milestone.requirementLabel}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591] mt-0.5">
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
                      className={`w-full py-2.5 px-4 rounded-[2px] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 ${
                        alreadyOwned
                          ? 'bg-[#111418] text-[#00FF87] border border-[#00FF87]/50 cursor-default'
                          : unlocked && canAffordPts
                          ? 'bg-[#D4AF37] hover:bg-[#00FF87] text-[#0A0C0E]'
                          : 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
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
        <div className="border border-[#262C33] bg-[#161A1E] p-5">
          <div className="mb-4 border-b border-[#262C33] pb-3">
            <h2 className="font-[var(--font-display)] text-2xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
              Sell Reserve Players (75% Valuation)
            </h2>
            <p className="text-xs text-[#7A8591] mt-0.5">
              Players can only be sold during open Transfer Windows (July, August, January). Starting XI players are protected.
            </p>
          </div>

          <div className="divide-y divide-[#262C33]">
            {sellableReserves.map((player) => {
              const salePrice = Math.round(player.marketValueM * 0.75);
              const dispOvr = player.ovr + (career.progression[player.id]?.ovrBonus ?? 0);
              return (
                <div key={player.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-[var(--font-display)] text-2xl font-extrabold tabular-nums text-[#00FF87] w-9 text-center">
                      {dispOvr}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F4F6F8] truncate">
                        {player.nationalityFlag} {player.name}
                      </p>
                      <p className="text-xs font-[var(--font-mono)] text-[#7A8591]">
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
                    className={`px-3.5 py-2 rounded-[2px] font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      windowStatus.isOpen
                        ? 'bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E]'
                        : 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
                    }`}
                  >
                    {windowStatus.isOpen ? `Sell for +€${salePrice}M` : 'Window Closed'}
                  </button>
                </div>
              );
            })}
            {sellableReserves.length === 0 && (
              <p className="py-8 text-center text-sm text-[#7A8591]">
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
