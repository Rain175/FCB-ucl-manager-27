import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Play,
  TableProperties,
  GitBranch,
  CalendarDays,
  FastForward,
  Plus,
  Flame,
  Sparkles,
  HeartPulse,
  TrendingUp,
  Briefcase,
  Wand2,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { UCL_CLUBS } from '../data/players';
import {
  CalendarFixture,
  CampaignPhase,
  CompetitionType,
  KnockoutRound,
  KnockoutTie,
  LeagueScheduleMatch,
  LeagueStandingRow,
  TrainingFocus,
} from '../types/game';
import {
  formatInspectorDateHeader,
  getMonthGridCells,
  getNextCalendarEvent,
  getSeasonLabel,
  getSeasonMonths,
  getTransferWindowStatus,
  isTransferDeadlineDay,
} from '../utils/calendar';
import { getRoundLabel, getTieAggregate, sortLeagueStandings } from '../utils/matchEngine';
import { BarcaCrest } from './BarcaCrest';

interface TournamentBracketProps {
  seasonStartYear: number;
  currentDate: string;
  calendarFixtures: CalendarFixture[];
  trainingSchedule: Record<string, TrainingFocus>;
  lastTrainingReport: string | null;
  laLigaPlayed: number;
  laLigaWon: number;
  laLigaDrawn: number;
  laLigaLost: number;
  laLigaPoints: number;
  cupsWon: number;
  uclTitlesWon: number;
  campaignPhase: CampaignPhase;
  currentMatchday: number;
  leagueStandings: LeagueStandingRow[];
  leagueSchedule: LeagueScheduleMatch[];
  ties: KnockoutTie[];
  currentRound: KnockoutRound;
  campaignStatus: 'ACTIVE' | 'CHAMPION' | 'ELIMINATED';
  barcaOvr: number;
  onAdvanceCalendar: () => void;
  onAdvanceOneDay: () => void;
  onAdvanceToDate: (date: string) => void;
  onSetTrainingForDate: (date: string, focus: TrainingFocus | null) => void;
  onAutoScheduleMonth: (year: number, month: number) => void;
  onClearMonthTraining: (year: number, month: number) => void;
  onStartNewSeason: () => void;
  onGoToMatchday: () => void;
}

const ROUNDS_ORDER: KnockoutRound[] = ['R16', 'QF', 'SF', 'FINAL'];

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const COMP_LABEL: Record<CompetitionType, { name: string; short: string; colorClass: string }> = {
  UCL: { name: 'Champions League', short: 'UCL', colorClass: 'text-cyan-300' },
  LA_LIGA: { name: 'La Liga', short: 'LIGA', colorClass: 'text-[#F3D26A]' },
  COPA_DEL_REY: { name: 'Copa del Rey', short: 'COPA', colorClass: 'text-emerald-400' },
  SUPERCOPA: { name: 'Supercopa de España', short: 'SC', colorClass: 'text-amber-300' },
};

const TRAINING_META: Record<
  TrainingFocus,
  {
    label: string;
    short: string;
    effect: string;
    colorClass: string;
    bgClass: string;
    icon: React.ReactNode;
  }
> = {
  sharpness: {
    label: 'Sharpness & Finishing',
    short: 'Sharpness',
    effect: '+3 Sharpness · +3 XP · -5 Fit',
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-500/15 border-amber-400/35',
    icon: <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />,
  },
  tactical: {
    label: 'FC IQ Tactical Pressing',
    short: 'Tactical',
    effect: '+2 Sharp · +3 XP · +1 Morale · -4 Fit',
    colorClass: 'text-cyan-300',
    bgClass: 'bg-cyan-500/15 border-cyan-400/35',
    icon: <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />,
  },
  recovery: {
    label: 'Recovery & Active Rest',
    short: 'Recovery',
    effect: '+9 Fitness · -2 Sharpness',
    colorClass: 'text-emerald-300',
    bgClass: 'bg-emerald-500/15 border-emerald-400/35',
    icon: <HeartPulse className="w-3.5 h-3.5 text-emerald-300 shrink-0" />,
  },
  youth: {
    label: 'La Masia Youth Accelerator',
    short: 'Youth',
    effect: '+6 XP (U23) · +2 Sharp · -4 Fit',
    colorClass: 'text-[#FDE68A]',
    bgClass: 'bg-[#D4AF37]/15 border-[#D4AF37]/40',
    icon: <TrendingUp className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />,
  },
};

export const TournamentBracket: React.FC<TournamentBracketProps> = ({
  seasonStartYear,
  currentDate,
  calendarFixtures,
  trainingSchedule,
  lastTrainingReport,
  laLigaPlayed,
  laLigaWon,
  laLigaDrawn,
  laLigaLost,
  laLigaPoints,
  cupsWon,
  uclTitlesWon,
  campaignPhase,
  currentMatchday,
  leagueStandings,
  leagueSchedule,
  ties,
  currentRound,
  campaignStatus,
  barcaOvr,
  onAdvanceCalendar,
  onAdvanceOneDay,
  onAdvanceToDate,
  onSetTrainingForDate,
  onAutoScheduleMonth,
  onClearMonthTraining,
  onStartNewSeason,
  onGoToMatchday,
}) => {
  const [trophyImgError, setTrophyImgError] = useState(false);
  const [viewMode, setViewMode] = useState<'calendar' | 'league' | 'knockout'>('calendar');

  const seasonMonths = useMemo(() => getSeasonMonths(seasonStartYear), [seasonStartYear]);
  const [curYear, curMonth] = currentDate.split('-').map(Number);

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    `${curYear}-${String(curMonth).padStart(2, '0')}`
  );
  const [selectedDate, setSelectedDate] = useState<string>(currentDate);

  // Sync month tab & selected date automatically if currentDate moves into a new month or season
  useEffect(() => {
    const key = `${curYear}-${String(curMonth).padStart(2, '0')}`;
    if (seasonMonths.some((m) => m.key === key)) {
      setSelectedMonthKey(key);
    } else if (seasonMonths[0]) {
      setSelectedMonthKey(seasonMonths[0].key);
    }
    setSelectedDate(currentDate);
  }, [currentDate, curYear, curMonth, seasonMonths]);

  const activeMonthObj =
    seasonMonths.find((m) => m.key === selectedMonthKey) ?? seasonMonths[0];

  const monthCells = useMemo(
    () => getMonthGridCells(activeMonthObj.year, activeMonthObj.month),
    [activeMonthObj.year, activeMonthObj.month]
  );

  const fixtureByDate = useMemo(() => {
    const map = new Map<string, CalendarFixture>();
    calendarFixtures.forEach((f) => map.set(f.date, f));
    return map;
  }, [calendarFixtures]);

  const scheduledCountInMonth = useMemo(() => {
    const prefix = `${activeMonthObj.year}-${String(activeMonthObj.month).padStart(2, '0')}-`;
    return Object.keys(trainingSchedule).filter((d) => d.startsWith(prefix)).length;
  }, [trainingSchedule, activeMonthObj]);

  const sortedStandings = sortLeagueStandings(leagueStandings);
  const windowStatus = getTransferWindowStatus(currentDate);
  const nextEvent = getNextCalendarEvent(currentDate, calendarFixtures, seasonStartYear);
  const seasonLabel = getSeasonLabel(seasonStartYear);
  const seasonEndDate = `${seasonStartYear + 1}-06-30`;
  const readyForSeasonRollover = currentDate >= seasonEndDate && nextEvent.type === 'SEASON_END';

  // Inspector data for selectedDate
  const inspectorHeader = formatInspectorDateHeader(selectedDate);
  const selectedFixture = fixtureByDate.get(selectedDate) ?? null;
  const selectedTraining = trainingSchedule[selectedDate] ?? null;
  const selectedIsDeadline = isTransferDeadlineDay(selectedDate);
  const selectedIsPast = selectedDate < currentDate;
  const selectedIsToday = selectedDate === currentDate;
  const selectedCanScheduleTraining =
    !selectedIsPast && (!selectedFixture || selectedFixture.played);

  const activeMonthIdx = seasonMonths.findIndex((m) => m.key === activeMonthObj.key);

  const handleStepMonth = (delta: number) => {
    const nextIdx = activeMonthIdx + delta;
    if (nextIdx >= 0 && nextIdx < seasonMonths.length) {
      const target = seasonMonths[nextIdx];
      setSelectedMonthKey(target.key);
      if (target.year === curYear && target.month === curMonth) {
        setSelectedDate(currentDate);
      } else {
        setSelectedDate(`${target.key}-01`);
      }
    }
  };

  const renderTieCard = (
    tie: KnockoutTie | undefined,
    round: KnockoutRound,
    placeholderIndex: number
  ) => {
    if (!tie) {
      return (
        <div
          key={`${round}-placeholder-${placeholderIndex}`}
          className="rounded-lg border border-dashed border-white/10 bg-[#0A1022]/60 p-3 text-xs text-slate-500"
        >
          <p className="font-semibold text-slate-400">{getRoundLabel(round)}</p>
          <p className="mt-1">Awaiting qualified clubs</p>
        </div>
      );
    }

    const home = UCL_CLUBS[tie.homeTeamId];
    const away = UCL_CLUBS[tie.awayTeamId];
    const isBarcaTie = tie.homeTeamId === 'barca' || tie.awayTeamId === 'barca';
    const isFinal = round === 'FINAL';
    const agg = getTieAggregate(tie);

    const homeOvr = tie.homeTeamId === 'barca' ? barcaOvr : home?.ovr ?? 85;
    const awayOvr = tie.awayTeamId === 'barca' ? barcaOvr : away?.ovr ?? 85;

    return (
      <div
        key={tie.id}
        className={`rounded-lg border p-3 transition-colors ${
          isBarcaTie
            ? 'bg-[#004D98]/20 border-cyan-400/50'
            : 'bg-[#0F172A] border-white/10'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
          <span>{isFinal ? 'Single-Match Final' : 'Two-Leg Tie'}</span>
          <span className="font-[var(--font-mono)]">
            {tie.winnerId
              ? tie.decidedByPenalties
                ? `FT · ${tie.penaltySummary}`
                : 'Completed'
              : tie.leg1Played
              ? 'Leg 2 Next'
              : 'Leg 1 Next'}
          </span>
        </div>

        {/* Home Team */}
        <div
          className={`flex items-center justify-between gap-2 py-1 ${
            tie.winnerId && tie.winnerId !== tie.homeTeamId ? 'opacity-45' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {tie.homeTeamId === 'barca' ? (
              <BarcaCrest className="w-4 h-4 shrink-0" />
            ) : (
              <span
                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0 border border-white/20"
                style={{ backgroundColor: home?.primaryColor ?? '#1E293B' }}
              >
                {home?.shortCode.slice(0, 2)}
              </span>
            )}
            <span className="text-xs sm:text-sm font-semibold text-white truncate">
              {home?.name}
            </span>
            <span className="text-[10px] font-[var(--font-mono)] text-slate-400">
              {homeOvr}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-[var(--font-mono)] tabular-nums text-xs shrink-0">
            {!isFinal && tie.leg1Played && (
              <span className="text-slate-400">({tie.leg1HomeGoals}</span>
            )}
            {!isFinal && tie.leg2Played && (
              <span className="text-slate-400">+{tie.leg2HomeGoals})</span>
            )}
            <span className="text-sm font-bold text-white w-5 text-right">
              {tie.leg1Played ? agg.homeAgg : '-'}
            </span>
          </div>
        </div>

        <div className="h-px bg-white/10 my-0.5" />

        {/* Away Team */}
        <div
          className={`flex items-center justify-between gap-2 py-1 ${
            tie.winnerId && tie.winnerId !== tie.awayTeamId ? 'opacity-45' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {tie.awayTeamId === 'barca' ? (
              <BarcaCrest className="w-4 h-4 shrink-0" />
            ) : (
              <span
                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0 border border-white/20"
                style={{ backgroundColor: away?.primaryColor ?? '#1E293B' }}
              >
                {away?.shortCode.slice(0, 2)}
              </span>
            )}
            <span className="text-xs sm:text-sm font-semibold text-white truncate">
              {away?.name}
            </span>
            <span className="text-[10px] font-[var(--font-mono)] text-slate-400">
              {awayOvr}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-[var(--font-mono)] tabular-nums text-xs shrink-0">
            {!isFinal && tie.leg1Played && (
              <span className="text-slate-400">({tie.leg1AwayGoals}</span>
            )}
            {!isFinal && tie.leg2Played && (
              <span className="text-slate-400">+{tie.leg2AwayGoals})</span>
            )}
            <span className="text-sm font-bold text-white w-5 text-right">
              {tie.leg1Played ? agg.awayAgg : '-'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Mode Switch + Season Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Season Calendar & Competitions ({seasonLabel})
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            La Liga {laLigaWon}W-{laLigaDrawn}D-{laLigaLost}L ({laLigaPoints} pts · {laLigaPlayed} GP) ·{' '}
            {campaignPhase === 'LEAGUE_PHASE'
              ? `UCL League Phase MD ${currentMatchday}/8`
              : `UCL ${getRoundLabel(currentRound)}`}{' '}
            · {uclTitlesWon} UCL · {cupsWon} Cups
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F172A] border border-white/10 overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'calendar' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Monthly Calendar
          </button>
          <button
            type="button"
            onClick={() => setViewMode('league')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'league' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TableProperties className="w-3.5 h-3.5" />
            UCL Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('knockout')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'knockout' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            UCL Bracket
          </button>
        </div>
      </div>

      {/* EA FC STYLE MONTHLY CALENDAR & TRAINING SCHEDULER */}
      {viewMode === 'calendar' && (
        <div
          className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
          style={{
            background:
              'radial-gradient(circle at 82% 28%, rgba(22, 101, 78, 0.55) 0%, rgba(10, 32, 34, 0.92) 48%, rgba(7, 15, 28, 0.98) 100%)',
          }}
        >
          {/* Subtle atmospheric geometric pitch facet lines */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
            viewBox="0 0 1200 700"
            preserveAspectRatio="none"
          >
            <path
              d="M620 0 L790 210 L1080 120 M790 210 L710 470 L980 680 M710 470 L1180 410"
              fill="none"
              stroke="rgba(167, 243, 208, 0.35)"
              strokeWidth="2"
            />
          </svg>

          <div className="relative z-10 p-4 sm:p-6 space-y-5">
            {/* TOP BAR: Month Strip (July -> June) + Monthly Training Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => handleStepMonth(-1)}
                  disabled={activeMonthIdx <= 0}
                  aria-label="Previous month"
                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
                  {seasonMonths.map((m) => {
                    const isActive = m.key === activeMonthObj.key;
                    const isCurrentMonth = m.year === curYear && m.month === curMonth;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => {
                          setSelectedMonthKey(m.key);
                          if (isCurrentMonth) {
                            setSelectedDate(currentDate);
                          } else {
                            setSelectedDate(`${m.key}-01`);
                          }
                        }}
                        className={`px-2.5 py-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 rounded transition-colors ${
                          isActive
                            ? 'text-white font-bold bg-white/10'
                            : isCurrentMonth
                            ? 'text-emerald-300 hover:text-white font-medium'
                            : 'text-slate-400 hover:text-slate-200 font-medium'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleStepMonth(1)}
                  disabled={activeMonthIdx >= seasonMonths.length - 1}
                  aria-label="Next month"
                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Monthly Training Plan Quick Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="text-xs text-slate-300 font-[var(--font-mono)] tabular-nums mr-1">
                  {scheduledCountInMonth} session{scheduledCountInMonth === 1 ? '' : 's'} planned
                </span>
                <button
                  type="button"
                  onClick={() => onAutoScheduleMonth(activeMonthObj.year, activeMonthObj.month)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600/85 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Auto-Schedule {activeMonthObj.label}
                </button>
                {scheduledCountInMonth > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearMonthTraining(activeMonthObj.year, activeMonthObj.month)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium whitespace-nowrap transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {lastTrainingReport && (
              <div className="px-4 py-2.5 rounded-lg bg-[#0A1D24]/80 border border-emerald-400/30 text-xs sm:text-sm text-emerald-100">
                {lastTrainingReport}
              </div>
            )}

            {/* MAIN EA FC SPLIT: Left Day Inspector + Right 7-Column Calendar Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* LEFT SIDEBAR INSPECTOR (Matches EA FC screenshot left column) */}
              <div className="lg:col-span-4 xl:col-span-3 flex flex-col justify-between gap-6 px-2 py-2 text-center">
                {/* Top: Date + Competition/Event + Crest */}
                <div className="space-y-4">
                  <div>
                    <p className="font-[var(--font-display)] text-lg sm:text-xl font-bold tracking-wide text-white">
                      {inspectorHeader.topLine}
                    </p>
                    <p className="text-sm text-slate-300 font-[var(--font-mono)] tabular-nums">
                      {inspectorHeader.yearLine}
                      {selectedIsToday && <span className="text-emerald-300"> · Today</span>}
                    </p>
                  </div>

                  {selectedFixture ? (
                    <div className="space-y-3 pt-2">
                      <p
                        className={`text-base font-semibold ${
                          COMP_LABEL[selectedFixture.competition].colorClass
                        }`}
                      >
                        {COMP_LABEL[selectedFixture.competition].name}
                      </p>

                      {/* Opponent Club Emblem */}
                      <div className="flex justify-center">
                        <div
                          className="w-24 h-24 rounded-full flex items-center justify-center border-2 border-white/25 shadow-lg"
                          style={{ backgroundColor: selectedFixture.opponentColor }}
                        >
                          <span className="font-[var(--font-display)] text-2xl font-extrabold text-white tracking-wider">
                            {selectedFixture.opponentShortCode}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="font-[var(--font-display)] text-2xl font-bold text-white">
                          {selectedFixture.isHome ? 'vs' : '@'} {selectedFixture.opponentName}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {selectedFixture.roundLabel} · OVR {selectedFixture.opponentOvr} ·{' '}
                          {selectedFixture.isHome ? 'Camp Nou (H)' : 'Away (A)'}
                        </p>
                        {selectedFixture.played && (
                          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-base font-bold text-emerald-300">
                            Result: {selectedFixture.barcaGoals} – {selectedFixture.oppGoals}
                            {selectedFixture.penaltySummary
                              ? ` (${selectedFixture.penaltySummary})`
                              : ''}{' '}
                            {selectedFixture.barcaWonMatch ??
                            selectedFixture.barcaGoals > selectedFixture.oppGoals
                              ? 'W'
                              : selectedFixture.barcaGoals === selectedFixture.oppGoals &&
                                !selectedFixture.decidedByPenalties
                              ? 'D'
                              : 'L'}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2">
                      <p
                        className={`text-base font-semibold ${
                          selectedTraining
                            ? TRAINING_META[selectedTraining].colorClass
                            : selectedIsDeadline
                            ? 'text-amber-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {selectedTraining
                          ? 'Scheduled Training'
                          : selectedIsDeadline
                          ? 'Transfer Deadline Day'
                          : 'Training & Preparation'}
                      </p>

                      <div className="flex justify-center">
                        <div className="w-24 h-24 rounded-full bg-[#091822]/90 border border-white/15 flex items-center justify-center shadow-lg">
                          <BarcaCrest className="w-16 h-16" />
                        </div>
                      </div>

                      <div>
                        <p className="font-[var(--font-display)] text-2xl font-bold text-white">
                          {selectedTraining
                            ? TRAINING_META[selectedTraining].label
                            : selectedIsDeadline
                            ? 'Window Deadline'
                            : 'FC Barcelona'}
                        </p>
                        <p className="text-xs text-slate-300 mt-1">
                          {selectedTraining
                            ? TRAINING_META[selectedTraining].effect
                            : selectedIsPast
                            ? 'Completed day'
                            : 'Click a drill below to schedule this day'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Per-Day Training Scheduler (for any upcoming non-match day) */}
                  {selectedCanScheduleTraining && (
                    <div className="pt-3 border-t border-white/10 space-y-2 text-left">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span className="font-semibold">Schedule Day Training</span>
                        {selectedTraining && (
                          <button
                            type="button"
                            onClick={() => onSetTrainingForDate(selectedDate, null)}
                            className="text-rose-300 hover:text-rose-200 font-medium"
                          >
                            Clear (Rest)
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['sharpness', 'tactical', 'recovery', 'youth'] as TrainingFocus[]).map(
                          (focus) => {
                            const meta = TRAINING_META[focus];
                            const active = selectedTraining === focus;
                            return (
                              <button
                                key={focus}
                                type="button"
                                onClick={() =>
                                  onSetTrainingForDate(selectedDate, active ? null : focus)
                                }
                                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap ${
                                  active
                                    ? `${meta.bgClass} text-white`
                                    : 'bg-black/25 border-white/10 text-slate-300 hover:bg-white/10'
                                }`}
                              >
                                {meta.icon}
                                <span className="truncate">{meta.short}</span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Primary Action Buttons */}
                  <div className="pt-2 space-y-2">
                    {selectedFixture && !selectedFixture.played && selectedDate <= currentDate ? (
                      <button
                        type="button"
                        onClick={onGoToMatchday}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#A50044] hover:bg-[#C20050] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Play Match
                      </button>
                    ) : selectedDate > currentDate ? (
                      <button
                        type="button"
                        onClick={() => onAdvanceToDate(selectedDate)}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <FastForward className="w-4 h-4" />
                        {selectedFixture ? 'Advance to Matchday' : 'Sim to Selected Date'}
                      </button>
                    ) : readyForSeasonRollover ? (
                      <button
                        type="button"
                        onClick={onStartNewSeason}
                        className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                      >
                        Start {getSeasonLabel(seasonStartYear + 1)}
                      </button>
                    ) : nextEvent.type === 'MATCH_TODAY' ? (
                      <button
                        type="button"
                        onClick={onGoToMatchday}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#A50044] hover:bg-[#C20050] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {nextEvent.label}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onAdvanceCalendar}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <FastForward className="w-4 h-4" />
                        Continue · {nextEvent.label}
                      </button>
                    )}

                    {!readyForSeasonRollover && nextEvent.type !== 'MATCH_TODAY' && (
                      <button
                        type="button"
                        onClick={onAdvanceOneDay}
                        className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Advance 1 Day
                      </button>
                    )}
                  </div>
                </div>

                {/* Bottom Transfer Window Countdown Block (Matches screenshot bottom-left) */}
                <div className="pt-5 border-t border-white/15 space-y-1">
                  <p
                    className={`text-sm font-semibold ${
                      windowStatus.isOpen ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {windowStatus.isOpen ? 'Transfer Window Opened' : 'Transfer Window Closed'}
                  </p>
                  <p className="font-[var(--font-display)] text-4xl font-extrabold text-white tabular-nums">
                    {windowStatus.countdownDays} {windowStatus.countdownDays === 1 ? 'Day' : 'Days'}
                  </p>
                  <p className="text-xs text-slate-300">
                    {windowStatus.isOpen
                      ? 'Until Window Closes'
                      : `Until ${windowStatus.reopenMonthName} Window Opens`}
                  </p>
                </div>
              </div>

              {/* RIGHT 7-COLUMN EA FC CALENDAR GRID */}
              <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
                {/* Weekday Header */}
                <div className="grid grid-cols-7 gap-[3px] mb-1.5">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="text-center text-[11px] font-semibold tracking-wider text-slate-400 py-1"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Cells */}
                <div className="grid grid-cols-7 gap-[3px] flex-1">
                  {monthCells.map((cell) => {
                    const fx = fixtureByDate.get(cell.date);
                    const scheduled = trainingSchedule[cell.date];
                    const isToday = cell.date === currentDate;
                    const isSelected = cell.date === selectedDate;
                    const isPast = cell.date < currentDate;
                    const isDeadline = isTransferDeadlineDay(cell.date);
                    const isDimmed = !cell.inMonth || isPast;

                    const won =
                      fx?.played && (fx.barcaWonMatch ?? fx.barcaGoals > fx.oppGoals);
                    const drew =
                      fx?.played && fx.barcaGoals === fx.oppGoals && !fx.decidedByPenalties;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => {
                          if (!cell.inMonth) {
                            const [cy, cm] = cell.date.split('-').map(Number);
                            const targetKey = `${cy}-${String(cm).padStart(2, '0')}`;
                            if (seasonMonths.some((m) => m.key === targetKey)) {
                              setSelectedMonthKey(targetKey);
                            }
                          }
                          setSelectedDate(cell.date);
                        }}
                        className={`relative min-h-[78px] sm:min-h-[92px] p-2 text-left flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                          isToday
                            ? 'bg-gradient-to-b from-white/25 to-white/10 border-y-2 border-white/90 text-white'
                            : isDimmed
                            ? 'bg-[#050C12]/55 text-slate-500/80 hover:bg-[#0B1720]/70'
                            : 'bg-[#0C191F]/80 text-white hover:bg-[#142B30]/90'
                        } ${isSelected ? 'ring-2 ring-cyan-300 z-10' : ''}`}
                      >
                        {/* Top row: Day number + Deadline icon */}
                        <div className="flex items-start justify-between gap-1">
                          <span
                            className={`text-sm sm:text-base font-bold font-[var(--font-mono)] tabular-nums leading-none ${
                              isToday
                                ? 'text-white'
                                : isDimmed
                                ? 'text-slate-500'
                                : 'text-slate-100'
                            }`}
                          >
                            {cell.dayNumber}
                          </span>

                          {isDeadline && (
                            <span
                              title="Transfer Window Deadline Day"
                              className="text-slate-200 opacity-90"
                            >
                              <Briefcase className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>

                        {/* Bottom event slot: Match OR Scheduled Training */}
                        {fx ? (
                          <div className="mt-1 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-bold text-white shrink-0 border border-white/20"
                                style={{ backgroundColor: fx.opponentColor }}
                              >
                                {fx.opponentShortCode.slice(0, 2)}
                              </span>
                              <span className="text-[10px] sm:text-[11px] font-bold truncate text-white">
                                {fx.opponentShortCode}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-[var(--font-mono)]">
                              <span className={COMP_LABEL[fx.competition].colorClass}>
                                {COMP_LABEL[fx.competition].short}
                              </span>
                              {fx.played && (
                                <span
                                  className={`font-bold ${
                                    won
                                      ? 'text-emerald-400'
                                      : drew
                                      ? 'text-amber-300'
                                      : 'text-rose-400'
                                  }`}
                                >
                                  {fx.barcaGoals}-{fx.oppGoals}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : scheduled ? (
                          <div
                            className={`mt-1 px-1.5 py-1 rounded border text-[10px] flex items-center gap-1 ${TRAINING_META[scheduled].bgClass}`}
                          >
                            {TRAINING_META[scheduled].icon}
                            <span
                              className={`font-semibold truncate ${TRAINING_META[scheduled].colorClass}`}
                            >
                              {TRAINING_META[scheduled].short}
                            </span>
                          </div>
                        ) : (
                          <div className="h-4" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LEAGUE PHASE STANDINGS & 8-MATCH SCHEDULE */}
      {viewMode === 'league' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Standings Table (20 Clubs) */}
          <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0A1022] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                UCL League Phase Standings (20 Clubs)
              </h2>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="text-emerald-400">1–8 Seeded R16</span>
                <span className="text-cyan-300">9–16 Unseeded R16</span>
                <span className="text-rose-400">17–20 Eliminated</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 text-xs">
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Club</th>
                    <th className="py-2.5 px-2 text-center font-semibold">P</th>
                    <th className="py-2.5 px-2 text-center font-semibold">W</th>
                    <th className="py-2.5 px-2 text-center font-semibold">D</th>
                    <th className="py-2.5 px-2 text-center font-semibold">L</th>
                    <th className="py-2.5 px-2 text-center font-semibold">GD</th>
                    <th className="py-2.5 px-3 text-right font-semibold">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-[var(--font-mono)] tabular-nums">
                  {sortedStandings.map((row, idx) => {
                    const pos = idx + 1;
                    const club = UCL_CLUBS[row.clubId];
                    const isBarca = row.clubId === 'barca';
                    const gd = row.gf - row.ga;
                    const rankColor =
                      pos <= 8 ? 'text-emerald-400' : pos <= 16 ? 'text-cyan-300' : 'text-rose-400';

                    return (
                      <tr
                        key={row.clubId}
                        className={`${isBarca ? 'bg-[#004D98]/25' : 'hover:bg-white/[0.02]'} ${
                          pos === 8 || pos === 16 ? 'border-b-2 border-white/20' : ''
                        }`}
                      >
                        <td className={`py-2 px-3 font-bold ${rankColor}`}>{pos}</td>
                        <td className="py-2 px-3 font-[var(--font-sans)]">
                          <div className="flex items-center gap-2">
                            {isBarca ? (
                              <BarcaCrest className="w-4 h-4 shrink-0" />
                            ) : (
                              <span
                                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                                style={{ backgroundColor: club?.primaryColor ?? '#1E293B' }}
                              >
                                {club?.shortCode.slice(0, 2)}
                              </span>
                            )}
                            <span className={`font-semibold ${isBarca ? 'text-white' : 'text-slate-200'}`}>
                              {club?.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center text-slate-300">{row.played}</td>
                        <td className="py-2 px-2 text-center text-slate-300">{row.won}</td>
                        <td className="py-2 px-2 text-center text-slate-300">{row.drawn}</td>
                        <td className="py-2 px-2 text-center text-slate-300">{row.lost}</td>
                        <td className="py-2 px-2 text-center text-slate-300">
                          {gd > 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-white">{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Barcelona's 8-Match League Phase Calendar */}
          <div className="lg:col-span-4 rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0A1022] border-b border-white/10">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                Barça UCL League Phase
              </h2>
            </div>

            <div className="divide-y divide-white/5 p-3">
              {leagueSchedule.map((fx) => {
                const opp = UCL_CLUBS[fx.opponentId];
                const isNext =
                  campaignPhase === 'LEAGUE_PHASE' && fx.matchday === currentMatchday && !fx.played;
                const won = fx.played && fx.barcaGoals > fx.oppGoals;
                const drew = fx.played && fx.barcaGoals === fx.oppGoals;

                return (
                  <div
                    key={fx.matchday}
                    className={`py-2.5 px-2.5 rounded-lg flex items-center justify-between gap-3 ${
                      isNext ? 'bg-[#004D98]/25 border border-cyan-400/40' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-[var(--font-mono)] text-slate-400">
                        MD {fx.matchday} · {fx.isHome ? 'Camp Nou (H)' : 'Away (A)'}
                      </p>
                      <p className="text-sm font-semibold text-white truncate">
                        vs {opp?.name} <span className="text-xs text-slate-400">({opp?.ovr})</span>
                      </p>
                    </div>

                    <div className="font-[var(--font-mono)] tabular-nums text-xs shrink-0">
                      {fx.played ? (
                        <span
                          className={`font-bold ${
                            won ? 'text-emerald-400' : drew ? 'text-amber-300' : 'text-rose-400'
                          }`}
                        >
                          {fx.barcaGoals}–{fx.oppGoals} {won ? 'W' : drew ? 'D' : 'L'}
                        </span>
                      ) : isNext ? (
                        <span className="text-cyan-300 font-semibold">NEXT</span>
                      ) : (
                        <span className="text-slate-500">Upcoming</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 16-TEAM KNOCKOUT BRACKET */}
      {viewMode === 'knockout' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
          {ROUNDS_ORDER.map((round) => {
            const roundTies = ties.filter((t) => t.round === round);
            const expectedCount =
              round === 'R16' ? 8 : round === 'QF' ? 4 : round === 'SF' ? 2 : 1;

            return (
              <div key={round} className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h2 className="font-[var(--font-display)] text-lg font-bold tracking-wide text-white">
                    {getRoundLabel(round)}
                  </h2>
                  <span className="text-xs text-slate-400 font-[var(--font-mono)]">
                    {round === 'FINAL' ? '1 Match' : `${expectedCount} Ties`}
                  </span>
                </div>

                {campaignPhase === 'LEAGUE_PHASE' ? (
                  <div className="rounded-lg border border-dashed border-white/10 bg-[#0A1022]/60 p-4 text-xs text-slate-400">
                    Knockout bracket seeds automatically from the Top 16 clubs after League Phase Matchday 8.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Array.from({ length: expectedCount }).map((_, idx) =>
                      renderTieCard(roundTies[idx], round, idx)
                    )}
                  </div>
                )}

                {round === 'FINAL' && (
                  <div className="mt-4 rounded-xl border border-[#D4AF37]/40 bg-[#0A1022] overflow-hidden">
                    <div className="relative h-56 w-full bg-[#070B19] flex items-center justify-center">
                      {!trophyImgError ? (
                        <img
                          src="/src/assets/images/ucl_trophy_emblem_1796905495277.jpg"
                          alt="UEFA Champions League Trophy"
                          referrerPolicy="no-referrer"
                          onError={() => setTrophyImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-[#D4AF37]">
                          <Trophy className="w-12 h-12" />
                          <span className="font-[var(--font-display)] text-lg font-bold">
                            European Champion
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#070B19] via-[#070B19]/80 to-transparent text-center">
                        <p className="font-[var(--font-display)] text-base font-bold text-[#FDE68A]">
                          {campaignStatus === 'CHAMPION'
                            ? 'FC BARCELONA · CHAMPIONS!'
                            : 'Road to European Glory'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
