import React from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Dumbbell,
  FastForward,
  Play,
  Plus,
  Shield,
  TrendingUp,
  Briefcase,
} from 'lucide-react';
import { getTransferWindowStatus, getSeasonLabel, formatDisplayDate } from '../utils/calendar';
import {
  PRO_ARCHETYPES,
  calculateOvrFromStats,
  getSecurityTierMeta,
} from '../utils/playerCareer';
import { PlayerShieldCard } from './PlayerShieldCard';

const STAT_META = [
  { key: 'pac', label: 'PAC', title: 'Pace' },
  { key: 'sho', label: 'SHO', title: 'Shooting' },
  { key: 'pas', label: 'PAS', title: 'Passing' },
  { key: 'dri', label: 'DRI', title: 'Dribbling' },
  { key: 'def', label: 'DEF', title: 'Defending' },
  { key: 'phy', label: 'PHY', title: 'Physical' },
];

export const PlayerCareerHub = ({
  proPlayer,
  proProgression,
  proProfile,
  seasonStartYear,
  currentDate,
  nextFixture,
  proMatchSelection,
  onUpgradeStat,
  onAcceptOffer,
  onDeclineOffer,
  onGoToTraining,
  onGoToMatchday,
  onAdvanceCalendar,
  onDismissSeasonReview,
}) => {
  if (!proPlayer || !proProfile) return null;

  const secMeta = getSecurityTierMeta(proProfile.jobSecurity);
  const windowStatus = getTransferWindowStatus(currentDate);
  const archetype =
    PRO_ARCHETYPES.find((a) => a.id === proProfile.archetypeId) ?? PRO_ARCHETYPES[0];

  const seasonAvgRating =
    proProfile.seasonStats.ratingCount > 0
      ? (proProfile.seasonStats.ratingSum / proProfile.seasonStats.ratingCount).toFixed(1)
      : '—';

  const careerAvgRating =
    proProfile.careerStats.ratingCount > 0
      ? (proProfile.careerStats.ratingSum / proProfile.careerStats.ratingCount).toFixed(1)
      : '—';

  const isMatchToday = Boolean(nextFixture && !nextFixture.played && nextFixture.date <= currentDate);

  const selectionLabel =
    proMatchSelection === 'STARTER'
      ? 'Selected in Starting XI'
      : proMatchSelection === 'BENCH_SUB'
      ? 'Named on Bench (60\' Impact Sub)'
      : 'Reserves · Outside Matchday XI';

  const selectionColor =
    proMatchSelection === 'STARTER'
      ? 'text-emerald-400'
      : proMatchSelection === 'BENCH_SUB'
      ? 'text-cyan-300'
      : 'text-amber-300';

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Season Review Banner after Rollover */}
      {proProfile.lastSeasonReview && (
        <div className="rounded-xl border border-[#D4AF37]/45 bg-[#0F172A] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-[var(--font-mono)] uppercase tracking-wider text-[#F3D26A]">
              End-of-Season Board Evaluation
            </p>
            <p className="text-sm font-semibold text-white">
              {proProfile.lastSeasonReview}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissSeasonReview}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white shrink-0"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Post-Match Pro Report */}
      {proProfile.lastMatchProReport && (
        <div className="rounded-xl border border-cyan-400/35 bg-[#0A1628] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-cyan-300">Last Matchday</span>
            <span className="text-white font-semibold">
              {proProfile.lastMatchProReport.fixtureLabel} ({proProfile.lastMatchProReport.scoreline})
            </span>
            <span className="font-[var(--font-mono)] text-slate-300">
              Rating{' '}
              <strong className="text-[#FDE68A]">
                {proProfile.lastMatchProReport.matchRating.toFixed(1)}
              </strong>
            </span>
            <span className="font-[var(--font-mono)] text-slate-300">
              {proProfile.lastMatchProReport.minutesPlayed}&apos; ·{' '}
              {proProfile.lastMatchProReport.goals}G {proProfile.lastMatchProReport.assists}A
            </span>
          </div>
          <div className="font-[var(--font-mono)] text-xs flex items-center gap-3">
            <span className="text-emerald-400">
              +{proProfile.lastMatchProReport.skillXpEarned} Skill XP
            </span>
            <span
              className={
                proProfile.lastMatchProReport.securityDelta >= 0
                  ? 'text-cyan-300'
                  : 'text-rose-400'
              }
            >
              Trust {proProfile.lastMatchProReport.securityDelta >= 0 ? '+' : ''}
              {proProfile.lastMatchProReport.securityDelta}%
            </span>
          </div>
        </div>
      )}

      {/* TOP GRID: Pro Identity Card + Job Security + Matchday Ready */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: MADFUT Shield Card + Bio */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0F172A] p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
          <div className="shrink-0 flex items-center justify-center">
            <PlayerShieldCard
              player={proPlayer}
              size="lg"
              ovrBonus={proProgression?.ovrBonus ?? 0}
            />
          </div>

          <div className="flex-1 flex flex-col justify-between gap-4 min-w-0 w-full">
            <div>
              <p className="text-xs font-[var(--font-mono)] text-emerald-300 uppercase tracking-wider">
                La Masia Player Career · {getSeasonLabel(seasonStartYear)}
              </p>
              <h1 className="font-[var(--font-display)] text-3xl font-extrabold text-white mt-1 leading-none truncate">
                {proPlayer.name}
              </h1>
              <p className="text-xs text-slate-300 mt-1.5">
                {archetype.name} · Age {proPlayer.age} · #{proPlayer.shirtNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 py-3 border-y border-white/10 text-xs">
              <div>
                <span className="text-slate-400 block">Current Club</span>
                <strong className="text-white font-semibold">{proProfile.clubName}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Contract</span>
                <strong className="text-white font-[var(--font-mono)] tabular-nums">
                  €{proProfile.wageK}K/wk · {proProfile.contractYears} yrs
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block">Fitness / Sharp</span>
                <strong className="text-emerald-400 font-[var(--font-mono)] tabular-nums">
                  {Math.round(proProgression?.fitness ?? 95)}% · {Math.round(proProgression?.sharpness ?? 75)}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block">Market Value</span>
                <strong className="text-[#F3D26A] font-[var(--font-mono)] tabular-nums">
                  €{proPlayer.marketValueM}M
                </strong>
              </div>
            </div>

            {/* Season Stats Summary */}
            <div className="grid grid-cols-4 gap-2 text-center font-[var(--font-mono)] tabular-nums text-xs">
              <div className="rounded-lg bg-[#0A1022] py-2 border border-white/5">
                <p className="text-slate-400 text-[10px]">APPS</p>
                <p className="text-sm font-bold text-white">{proProfile.seasonStats.appearances}</p>
              </div>
              <div className="rounded-lg bg-[#0A1022] py-2 border border-white/5">
                <p className="text-slate-400 text-[10px]">G + A</p>
                <p className="text-sm font-bold text-emerald-400">
                  {proProfile.seasonStats.goals + proProfile.seasonStats.assists}
                </p>
              </div>
              <div className="rounded-lg bg-[#0A1022] py-2 border border-white/5">
                <p className="text-slate-400 text-[10px]">AVG RTG</p>
                <p className="text-sm font-bold text-[#FDE68A]">{seasonAvgRating}</p>
              </div>
              <div className="rounded-lg bg-[#0A1022] py-2 border border-white/5">
                <p className="text-slate-400 text-[10px]">MOTM</p>
                <p className="text-sm font-bold text-cyan-300">{proProfile.seasonStats.motmAwards}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Job & Squad Security + Next Fixture Standing */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0F172A] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-[var(--font-display)] text-xl font-bold text-white inline-flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-300" />
                  Job &amp; Squad Security
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manager Trust determines your Starting XI spot, minutes off the bench, and contract future
                </p>
              </div>

              <div className="text-right">
                <span className={`font-[var(--font-display)] text-3xl font-extrabold tabular-nums leading-none ${secMeta.textClass}`}>
                  {proProfile.jobSecurity}%
                </span>
                <p className={`text-xs font-semibold mt-0.5 ${secMeta.textClass}`}>
                  {secMeta.status}
                </p>
              </div>
            </div>

            {/* Security Progress Bar + Explicit Threshold Labels */}
            <div className="space-y-2">
              <div className="w-full h-3 rounded-full bg-[#070B19] border border-white/10 overflow-hidden">
                <div
                  className={`h-full ${secMeta.barClass} transition-all duration-200`}
                  style={{ width: `${proProfile.jobSecurity}%` }}
                />
              </div>
              <div className="grid grid-cols-4 gap-2 text-[11px] font-[var(--font-mono)] text-slate-400">
                <span className={proProfile.jobSecurity < 35 ? 'text-rose-400 font-bold' : ''}>
                  0–34 Loan Listed
                </span>
                <span className={proProfile.jobSecurity >= 35 && proProfile.jobSecurity < 58 ? 'text-amber-300 font-bold' : ''}>
                  35–57 Prospect
                </span>
                <span className={proProfile.jobSecurity >= 58 && proProfile.jobSecurity < 80 ? 'text-cyan-300 font-bold' : ''}>
                  58–79 Rotation
                </span>
                <span className={`text-right ${proProfile.jobSecurity >= 80 ? 'text-emerald-400 font-bold' : ''}`}>
                  80+ Key Starter
                </span>
              </div>
              <p className="text-xs text-slate-300 pt-1">{secMeta.summary}</p>
            </div>
          </div>

          {/* Next Fixture Coach Selection & Quick Actions */}
          <div className="rounded-lg border border-white/10 bg-[#0A1022] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-slate-400">
                {nextFixture
                  ? `Next Fixture · ${formatDisplayDate(nextFixture.date)} (${nextFixture.roundLabel} vs ${nextFixture.opponentShortCode})`
                  : 'All Season Fixtures Completed'}
              </p>
              <p className={`text-sm font-semibold ${selectionColor}`}>
                Coach Selection: {selectionLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onGoToTraining}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                Solo Training
              </button>

              {isMatchToday ? (
                <button
                  type="button"
                  onClick={onGoToMatchday}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A50044] hover:bg-[#C20050] text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play Matchday
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAdvanceCalendar}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-xs font-semibold"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Advance Calendar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MIDDLE GRID: Skill Point Upgrades + Board Season Objectives */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Skill Point Attribute Upgrades */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-bold text-white inline-flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Player Growth &amp; Skill Points
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Earn Skill XP from training drills and strong matchday grades
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-[var(--font-display)] text-3xl font-extrabold text-cyan-300 tabular-nums leading-none">
                {proProfile.skillPoints}
              </span>
              <p className="text-[10px] font-[var(--font-mono)] text-slate-400">SKILL PTS</p>
            </div>
          </div>

          {/* Skill XP Meter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-[var(--font-mono)] tabular-nums">
              <span className="text-slate-400">Next Skill Point Progress</span>
              <span className="text-[#F3D26A] font-semibold">{proProfile.skillXp}/100 XP</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#070B19] border border-white/10 overflow-hidden">
              <div
                className="h-full bg-[#D4AF37] transition-all duration-200"
                style={{ width: `${Math.min(100, proProfile.skillXp)}%` }}
              />
            </div>
          </div>

          {/* 6 Attribute Upgrade Rows */}
          <div className="divide-y divide-white/5">
            {STAT_META.map((st) => {
              const curVal = proPlayer.stats[st.key];
              const nextStats = { ...proPlayer.stats, [st.key]: Math.min(99, curVal + 1) };
              const nextOvr = calculateOvrFromStats(proPlayer.position, nextStats);
              const bumpsOvr = nextOvr > proPlayer.ovr;
              const canUpgrade = proProfile.skillPoints > 0 && curVal < 99;

              return (
                <div key={st.key} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-10 font-[var(--font-mono)] text-xs font-bold text-slate-400">
                      {st.label}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-white font-medium">{st.title}</span>
                        <span className="font-[var(--font-mono)] font-bold text-white tabular-nums">
                          {curVal}
                          {bumpsOvr && canUpgrade && (
                            <span className="ml-2 text-emerald-400 text-[11px]">
                              (+1 OVR)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#070B19] overflow-hidden">
                        <div
                          className="h-full bg-cyan-400"
                          style={{ width: `${curVal}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradeStat(st.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      canUpgrade
                        ? 'bg-[#004D98] hover:bg-[#005BB5] text-white'
                        : 'bg-white/5 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    1 Pt
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Board & Manager Season Objectives */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-bold text-white inline-flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#F3D26A]" />
                Board &amp; Manager Season Objectives
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hitting objectives builds Job Security and triggers Barcelona contract renewals
              </p>
            </div>
            <span className="font-[var(--font-mono)] text-xs font-semibold text-cyan-300">
              {proProfile.seasonObjectives.filter((o) => o.completed).length}/
              {proProfile.seasonObjectives.length} Completed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {proProfile.seasonObjectives.map((obj) => {
              const pct = Math.min(
                100,
                obj.target > 0 ? Math.round((obj.current / obj.target) * 100) : 0
              );
              return (
                <div
                  key={obj.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    obj.completed
                      ? 'border-emerald-400/45 bg-emerald-950/20'
                      : 'border-white/10 bg-[#0A1022]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          obj.completed ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {obj.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {obj.completed ? 'Completed' : 'In Progress'}
                      </span>
                      <span className="font-[var(--font-mono)] text-cyan-300">
                        +{obj.securityReward}% Trust
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{obj.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{obj.detail}</p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-[var(--font-mono)] tabular-nums">
                      <span className="text-slate-400">Progress</span>
                      <span className="text-white font-semibold">
                        {obj.metric === 'uclStage'
                          ? obj.completed
                            ? 'Qualified'
                            : 'Pending'
                          : `${obj.current} / ${obj.target}`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full ${
                          obj.completed ? 'bg-emerald-400' : 'bg-[#004D98]'
                        } transition-all duration-200`}
                        style={{ width: `${obj.completed ? 100 : pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Career Totals Strip */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 font-[var(--font-mono)] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-slate-400 font-[var(--font-sans)]">
              <Award className="w-4 h-4 text-[#F3D26A]" />
              Career Totals
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span>{proProfile.careerStats.appearances} Apps</span>
              <span>{proProfile.careerStats.goals} Goals</span>
              <span>{proProfile.careerStats.assists} Assists</span>
              <span>{careerAvgRating} Avg Rating</span>
              <span className="text-[#FDE68A]">{proProfile.careerStats.trophiesWon} Trophies</span>
            </div>
          </div>
        </div>
      </div>

      {/* CONTRACT RENEWALS, LOANS & TRANSFER OFFERS */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white inline-flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-cyan-300" />
              Contract &amp; Transfer Window Offers
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {windowStatus.headline}
            </p>
          </div>
          <span
            className={`text-xs font-semibold font-[var(--font-mono)] ${
              windowStatus.isOpen ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {windowStatus.isOpen
              ? `${windowStatus.windowName} Open`
              : `Locked · Reopens ${windowStatus.reopenMonthName} (${windowStatus.countdownDays}d)`}
          </span>
        </div>

        {!windowStatus.isOpen ? (
          <div className="rounded-lg border border-white/10 bg-[#0A1022] p-4 text-xs sm:text-sm text-slate-300">
            Transfer &amp; loan windows are currently locked. Focus on matchday ratings and training until the{' '}
            <strong className="text-white">{windowStatus.reopenMonthName}</strong> window opens in{' '}
            <strong className="text-amber-300">{windowStatus.countdownDays} days</strong>.
          </div>
        ) : proProfile.incomingProOffers.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-[#0A1022] p-4 text-xs sm:text-sm text-slate-300">
            No pending offers right now. Raise your OVR, play matches, or advance the calendar during July, August, or January to attract club offers and Barça contract extensions.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {proProfile.incomingProOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-xl border border-white/15 bg-[#0A1022] p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <span className="font-[var(--font-mono)] font-bold text-cyan-300">
                      {offer.type}
                    </span>
                    <span className="font-[var(--font-mono)] text-emerald-400">
                      €{offer.wageK}K/wk · {offer.contractYears} yrs
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{offer.headline}</h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{offer.detail}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAcceptOffer(offer)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-xs font-semibold"
                  >
                    Accept Offer
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineOffer(offer.id)}
                    className="py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
