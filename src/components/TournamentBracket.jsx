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

const ROUNDS_ORDER = ['R16', 'QF', 'SF', 'FINAL'];

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const COMP_LABEL = {
  UCL: { name: 'Champions League', short: 'UCL', colorClass: 'text-[#00FF87]' },
  LA_LIGA: { name: 'La Liga', short: 'LIGA', colorClass: 'text-[#F4F6F8]' },
  COPA_DEL_REY: { name: 'Copa del Rey', short: 'COPA', colorClass: 'text-[#00FF87]' },
  SUPERCOPA: { name: 'Supercopa de España', short: 'SC', colorClass: 'text-amber-400' },
};

const TRAINING_META = {
  sharpness: {
    label: 'Sharpness & Finishing',
    short: 'Sharpness',
    effect: '+3 Sharpness · +3 XP · -5 Fit',
    colorClass: 'text-amber-400',
    bgClass: 'bg-[#1C2127] border-amber-400/50',
    icon: <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
  },
  tactical: {
    label: 'FC IQ Tactical Pressing',
    short: 'Tactical',
    effect: '+2 Sharp · +3 XP · +1 Morale · -4 Fit',
    colorClass: 'text-[#00FF87]',
    bgClass: 'bg-[#1C2127] border-[#00FF87]/60',
    icon: <Sparkles className="w-3.5 h-3.5 text-[#00FF87] shrink-0" />,
  },
  recovery: {
    label: 'Recovery & Active Rest',
    short: 'Recovery',
    effect: '+9 Fitness · -2 Sharpness',
    colorClass: 'text-[#00FF87]',
    bgClass: 'bg-[#1C2127] border-[#00FF87]/60',
    icon: <HeartPulse className="w-3.5 h-3.5 text-[#00FF87] shrink-0" />,
  },
  youth: {
    label: 'La Masia Youth Accelerator',
    short: 'Youth',
    effect: '+6 XP (U23) · +2 Sharp · -4 Fit',
    colorClass: 'text-[#F4F6F8]',
    bgClass: 'bg-[#1C2127] border-[#F4F6F8]/50',
    icon: <TrendingUp className="w-3.5 h-3.5 text-[#F4F6F8] shrink-0" />,
  },
};

export const TournamentBracket = ({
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
  const [viewMode, setViewMode] = useState('calendar');

  const seasonMonths = useMemo(() => getSeasonMonths(seasonStartYear), [seasonStartYear]);
  const [curYear, curMonth] = currentDate.split('-').map(Number);

  const [selectedMonthKey, setSelectedMonthKey] = useState(
    `${curYear}-${String(curMonth).padStart(2, '0')}`
  );
  const [selectedDate, setSelectedDate] = useState(currentDate);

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
    const map = new Map();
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

  const inspectorHeader = formatInspectorDateHeader(selectedDate);
  const selectedFixture = fixtureByDate.get(selectedDate) ?? null;
  const selectedTraining = trainingSchedule[selectedDate] ?? null;
  const selectedIsDeadline = isTransferDeadlineDay(selectedDate);
  const selectedIsPast = selectedDate < currentDate;
  const selectedIsToday = selectedDate === currentDate;
  const selectedCanScheduleTraining =
    !selectedIsPast && (!selectedFixture || selectedFixture.played);

  const activeMonthIdx = seasonMonths.findIndex((m) => m.key === activeMonthObj.key);

  const handleStepMonth = (delta) => {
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

  const renderTieCard = (tie, round, placeholderIndex) => {
    if (!tie) {
      return (
        <div
          key={`${round}-placeholder-${placeholderIndex}`}
          className="border border-dashed border-[#262C33] bg-[#111418] p-3 text-xs text-[#7A8591]"
        >
          <p className="font-[var(--font-display)] font-bold uppercase text-[#F4F6F8]">{getRoundLabel(round)}</p>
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
        className={`border p-3 transition-colors duration-150 ${
          isBarcaTie
            ? 'bg-[#1C2127] border-[#00FF87]/70'
            : 'bg-[#161A1E] border-[#262C33]'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-1.5">
          <span>{isFinal ? 'Single-Match Final' : 'Two-Leg Tie'}</span>
          <span className={isBarcaTie ? 'text-[#00FF87] font-bold' : ''}>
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
                className="w-4 h-4 rounded-[2px] flex items-center justify-center text-[8px] font-bold text-white shrink-0 border border-white/20"
                style={{ backgroundColor: home?.primaryColor ?? '#1E293B' }}
              >
                {home?.shortCode.slice(0, 2)}
              </span>
            )}
            <span className="text-xs sm:text-sm font-semibold text-[#F4F6F8] truncate">
              {home?.name}
            </span>
            <span className="text-[10px] font-[var(--font-mono)] text-[#7A8591]">
              {homeOvr}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-[var(--font-mono)] tabular-nums text-xs shrink-0">
            {!isFinal && tie.leg1Played && (
              <span className="text-[#7A8591]">({tie.leg1HomeGoals}</span>
            )}
            {!isFinal && tie.leg2Played && (
              <span className="text-[#7A8591]">+{tie.leg2HomeGoals})</span>
            )}
            <span className="text-sm font-bold text-[#F4F6F8] w-5 text-right">
              {tie.leg1Played ? agg.homeAgg : '-'}
            </span>
          </div>
        </div>

        <div className="h-px bg-[#262C33] my-0.5" />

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
                className="w-4 h-4 rounded-[2px] flex items-center justify-center text-[8px] font-bold text-white shrink-0 border border-white/20"
                style={{ backgroundColor: away?.primaryColor ?? '#1E293B' }}
              >
                {away?.shortCode.slice(0, 2)}
              </span>
            )}
            <span className="text-xs sm:text-sm font-semibold text-[#F4F6F8] truncate">
              {away?.name}
            </span>
            <span className="text-[10px] font-[var(--font-mono)] text-[#7A8591]">
              {awayOvr}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-[var(--font-mono)] tabular-nums text-xs shrink-0">
            {!isFinal && tie.leg1Played && (
              <span className="text-[#7A8591]">({tie.leg1AwayGoals}</span>
            )}
            {!isFinal && tie.leg2Played && (
              <span className="text-[#7A8591]">+{tie.leg2AwayGoals})</span>
            )}
            <span className="text-sm font-bold text-[#F4F6F8] w-5 text-right">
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
      <div className="border-b border-[#262C33] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.18em] text-[#00FF87]">
            Competition &amp; Fixture Command
          </p>
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-1">
            Season Calendar &amp; Competitions ({seasonLabel})
          </h1>
          <p className="text-xs sm:text-sm font-[var(--font-mono)] text-[#7A8591] mt-1 tabular-nums">
            La Liga {laLigaWon}W-{laLigaDrawn}D-{laLigaLost}L ({laLigaPoints} pts · {laLigaPlayed} GP) ·{' '}
            {campaignPhase === 'LEAGUE_PHASE'
              ? `UCL League Phase MD ${currentMatchday}/8`
              : `UCL ${getRoundLabel(currentRound)}`}{' '}
            · {uclTitlesWon} UCL · {cupsWon} Cups
          </p>
        </div>

        <div className="flex items-center border border-[#262C33] bg-[#111418] overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              viewMode === 'calendar'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Monthly Calendar
          </button>
          <button
            type="button"
            onClick={() => setViewMode('league')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              viewMode === 'league'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <TableProperties className="w-3.5 h-3.5" />
            UCL Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('knockout')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
              viewMode === 'knockout'
                ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            UCL Bracket
          </button>
        </div>
      </div>

      {/* MONTHLY CALENDAR & TRAINING SCHEDULER */}
      {viewMode === 'calendar' && (
        <div className="telemetry-frame border border-[#262C33] bg-[#161A1E] p-4 sm:p-5 space-y-5">
          {/* TOP BAR: Month Strip + Monthly Training Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#262C33]">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => handleStepMonth(-1)}
                disabled={activeMonthIdx <= 0}
                aria-label="Previous month"
                className="p-1.5 rounded-[2px] border border-[#262C33] bg-[#111418] text-[#7A8591] hover:text-[#F4F6F8] disabled:opacity-30 shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 overflow-x-auto">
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
                      className={`px-2.5 py-1.5 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap shrink-0 rounded-[2px] border transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#00FF87] text-[#0A0C0E] border-[#00FF87]'
                          : isCurrentMonth
                          ? 'bg-[#111418] text-[#00FF87] border-[#262C33]'
                          : 'bg-[#111418] text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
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
                className="p-1.5 rounded-[2px] border border-[#262C33] bg-[#111418] text-[#7A8591] hover:text-[#F4F6F8] disabled:opacity-30 shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Monthly Training Plan Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-xs text-[#7A8591] font-[var(--font-mono)] tabular-nums mr-1">
                {scheduledCountInMonth} session{scheduledCountInMonth === 1 ? '' : 's'} planned
              </span>
              <button
                type="button"
                onClick={() => onAutoScheduleMonth(activeMonthObj.year, activeMonthObj.month)}
                className="chamfer-sm inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider whitespace-nowrap transition-colors duration-150"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Auto-Schedule {activeMonthObj.label}
              </button>
              {scheduledCountInMonth > 0 && (
                <button
                  type="button"
                  onClick={() => onClearMonthTraining(activeMonthObj.year, activeMonthObj.month)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-rose-500/60 text-[#7A8591] hover:text-rose-400 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors duration-150"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {lastTrainingReport && (
            <div className="px-4 py-2.5 bg-[#111418] border border-[#00FF87]/50 text-xs sm:text-sm text-[#F4F6F8]">
              {lastTrainingReport}
            </div>
          )}

          {/* MAIN SPLIT: Left Day Inspector + Right 7-Column Calendar Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT SIDEBAR INSPECTOR */}
            <div className="lg:col-span-4 xl:col-span-3 border border-[#262C33] bg-[#111418] p-4 flex flex-col justify-between gap-6 text-center">
              <div className="space-y-4">
                <div className="border-b border-[#262C33] pb-3">
                  <p className="font-[var(--font-display)] text-2xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                    {inspectorHeader.topLine}
                  </p>
                  <p className="text-xs text-[#7A8591] font-[var(--font-mono)] tabular-nums mt-0.5">
                    {inspectorHeader.yearLine}
                    {selectedIsToday && <span className="text-[#00FF87] font-bold"> · TODAY</span>}
                  </p>
                </div>

                {selectedFixture ? (
                  <div className="space-y-3 pt-1">
                    <p
                      className={`text-xs font-[var(--font-mono)] uppercase tracking-widest font-bold ${
                        COMP_LABEL[selectedFixture.competition].colorClass
                      }`}
                    >
                      {COMP_LABEL[selectedFixture.competition].name}
                    </p>

                    <div className="flex justify-center">
                      <div
                        className="w-20 h-20 rounded-[2px] flex items-center justify-center border border-[#262C33]"
                        style={{ backgroundColor: selectedFixture.opponentColor }}
                      >
                        <span className="font-[var(--font-display)] text-3xl font-black text-white tracking-wider">
                          {selectedFixture.opponentShortCode}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="font-[var(--font-display)] text-2xl font-extrabold uppercase text-[#F4F6F8]">
                        {selectedFixture.isHome ? 'vs' : '@'} {selectedFixture.opponentName}
                      </p>
                      <p className="text-xs text-[#7A8591] font-[var(--font-mono)] mt-0.5">
                        {selectedFixture.roundLabel} · OVR {selectedFixture.opponentOvr} ·{' '}
                        {selectedFixture.isHome ? 'Camp Nou (H)' : 'Away (A)'}
                      </p>
                      {selectedFixture.played && (
                        <p className="mt-2 font-[var(--font-mono)] tabular-nums text-base font-bold text-[#00FF87]">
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
                  <div className="space-y-3 pt-1">
                    <p
                      className={`text-xs font-[var(--font-mono)] uppercase tracking-widest font-bold ${
                        selectedTraining
                          ? TRAINING_META[selectedTraining].colorClass
                          : selectedIsDeadline
                          ? 'text-amber-400'
                          : 'text-[#7A8591]'
                      }`}
                    >
                      {selectedTraining
                        ? 'Scheduled Training'
                        : selectedIsDeadline
                        ? 'Transfer Deadline Day'
                        : 'Training & Preparation'}
                    </p>

                    <div className="flex justify-center">
                      <div className="w-20 h-20 rounded-[2px] bg-[#161A1E] border border-[#262C33] flex items-center justify-center">
                        <BarcaCrest className="w-14 h-14" />
                      </div>
                    </div>

                    <div>
                      <p className="font-[var(--font-display)] text-2xl font-extrabold uppercase text-[#F4F6F8]">
                        {selectedTraining
                          ? TRAINING_META[selectedTraining].label
                          : selectedIsDeadline
                          ? 'Window Deadline'
                          : 'FC Barcelona'}
                      </p>
                      <p className="text-xs text-[#7A8591] mt-1 font-[var(--font-mono)]">
                        {selectedTraining
                          ? TRAINING_META[selectedTraining].effect
                          : selectedIsPast
                          ? 'Completed day'
                          : 'Click a drill below to schedule this day'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Per-Day Training Scheduler */}
                {selectedCanScheduleTraining && (
                  <div className="pt-3 border-t border-[#262C33] space-y-2 text-left">
                    <div className="flex items-center justify-between text-[11px] font-[var(--font-mono)] uppercase text-[#7A8591]">
                      <span className="font-bold">Schedule Training</span>
                      {selectedTraining && (
                        <button
                          type="button"
                          onClick={() => onSetTrainingForDate(selectedDate, null)}
                          className="text-rose-400 hover:text-rose-300 font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['sharpness', 'tactical', 'recovery', 'youth'].map((focus) => {
                        const meta = TRAINING_META[focus];
                        const active = selectedTraining === focus;
                        return (
                          <button
                            key={focus}
                            type="button"
                            onClick={() =>
                              onSetTrainingForDate(selectedDate, active ? null : focus)
                            }
                            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] border text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                              active
                                ? `${meta.bgClass} text-[#F4F6F8]`
                                : 'bg-[#161A1E] border-[#262C33] text-[#7A8591] hover:text-[#F4F6F8]'
                            }`}
                          >
                            {meta.icon}
                            <span className="truncate">{meta.short}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Primary Action Buttons */}
                <div className="pt-2 space-y-2">
                  {selectedFixture && !selectedFixture.played && selectedDate <= currentDate ? (
                    <button
                      type="button"
                      onClick={onGoToMatchday}
                      className="chamfer-sm w-full py-2.5 px-4 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Play Match
                    </button>
                  ) : selectedDate > currentDate ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceToDate(selectedDate)}
                      className="chamfer-sm w-full py-2.5 px-4 bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <FastForward className="w-4 h-4" />
                      {selectedFixture ? 'Advance to Matchday' : 'Sim to Selected Date'}
                    </button>
                  ) : readyForSeasonRollover ? (
                    <button
                      type="button"
                      onClick={onStartNewSeason}
                      className="chamfer-sm w-full py-2.5 px-4 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider transition-colors duration-150"
                    >
                      Start {getSeasonLabel(seasonStartYear + 1)}
                    </button>
                  ) : nextEvent.type === 'MATCH_TODAY' ? (
                    <button
                      type="button"
                      onClick={onGoToMatchday}
                      className="chamfer-sm w-full py-2.5 px-4 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {nextEvent.label}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onAdvanceCalendar}
                      className="chamfer-sm w-full py-2.5 px-4 bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E] font-[var(--font-display)] text-base font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <FastForward className="w-4 h-4" />
                      Continue · {nextEvent.label}
                    </button>
                  )}

                  {!readyForSeasonRollover && nextEvent.type !== 'MATCH_TODAY' && (
                    <button
                      type="button"
                      onClick={onAdvanceOneDay}
                      className="w-full py-2 px-4 rounded-[2px] border border-[#262C33] bg-[#161A1E] hover:border-[#00FF87] text-[#F4F6F8] text-xs font-[var(--font-mono)] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Advance 1 Day
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Transfer Window Countdown Block */}
              <div className="pt-4 border-t border-[#262C33] space-y-1">
                <p
                  className={`text-[11px] font-[var(--font-mono)] uppercase tracking-wider font-bold ${
                    windowStatus.isOpen ? 'text-[#00FF87]' : 'text-amber-400'
                  }`}
                >
                  {windowStatus.isOpen ? 'Transfer Window Open' : 'Transfer Window Closed'}
                </p>
                <p className="font-[var(--font-display)] text-4xl font-black text-[#F4F6F8] tabular-nums leading-none">
                  {windowStatus.countdownDays} {windowStatus.countdownDays === 1 ? 'Day' : 'Days'}
                </p>
                <p className="text-[11px] text-[#7A8591] font-[var(--font-mono)]">
                  {windowStatus.isOpen
                    ? 'Until Window Closes'
                    : `Until ${windowStatus.reopenMonthName} Window Opens`}
                </p>
              </div>
            </div>

            {/* RIGHT 7-COLUMN CALENDAR GRID */}
            <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
              <div className="grid grid-cols-7 gap-px bg-[#262C33] border border-[#262C33]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-center text-[10px] font-[var(--font-mono)] font-bold tracking-[0.15em] text-[#7A8591] bg-[#111418] py-2"
                  >
                    {day}
                  </div>
                ))}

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
                      className={`relative min-h-[78px] sm:min-h-[90px] p-2 text-left flex flex-col justify-between transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#00FF87] ${
                        isToday
                          ? 'bg-[#1C2127] text-[#F4F6F8] border-t-2 border-[#00FF87]'
                          : isDimmed
                          ? 'bg-[#0A0C0E] text-[#7A8591]/60 hover:bg-[#111418]'
                          : 'bg-[#111418] text-[#F4F6F8] hover:bg-[#1C2127]'
                      } ${isSelected ? 'ring-2 ring-inset ring-[#00FF87] z-10' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span
                          className={`text-sm font-bold font-[var(--font-mono)] tabular-nums leading-none ${
                            isToday
                              ? 'text-[#00FF87]'
                              : isDimmed
                              ? 'text-[#7A8591]/60'
                              : 'text-[#F4F6F8]'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>

                        {isDeadline && (
                          <span title="Transfer Window Deadline Day" className="text-amber-400">
                            <Briefcase className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>

                      {fx ? (
                        <div className="mt-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-4 h-4 rounded-[2px] flex items-center justify-center text-[7px] font-bold text-white shrink-0 border border-white/20"
                              style={{ backgroundColor: fx.opponentColor }}
                            >
                              {fx.opponentShortCode.slice(0, 2)}
                            </span>
                            <span className="text-[10px] sm:text-[11px] font-bold truncate text-[#F4F6F8]">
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
                                    ? 'text-[#00FF87]'
                                    : drew
                                    ? 'text-amber-400'
                                    : 'text-rose-500'
                                }`}
                              >
                                {fx.barcaGoals}-{fx.oppGoals}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : scheduled ? (
                        <div
                          className={`mt-1 px-1.5 py-1 border text-[10px] flex items-center gap-1 ${TRAINING_META[scheduled].bgClass}`}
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
      )}

      {/* LEAGUE PHASE STANDINGS & 8-MATCH SCHEDULE */}
      {viewMode === 'league' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Standings Table (20 Clubs) */}
          <div className="lg:col-span-8 border border-[#262C33] bg-[#161A1E] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#111418] border-b border-[#262C33] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                UCL League Phase Standings (20 Clubs)
              </h2>
              <div className="flex items-center gap-4 text-[11px] font-[var(--font-mono)] uppercase">
                <span className="text-[#00FF87]">1–8 Seeded R16</span>
                <span className="text-[#F4F6F8]">9–16 Unseeded R16</span>
                <span className="text-rose-500">17–20 Eliminated</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#262C33] bg-[#111418] text-[#7A8591] text-[10px] font-[var(--font-mono)] uppercase tracking-wider">
                    <th className="py-2.5 px-3 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">Club</th>
                    <th className="py-2.5 px-2 text-center font-bold">P</th>
                    <th className="py-2.5 px-2 text-center font-bold">W</th>
                    <th className="py-2.5 px-2 text-center font-bold">D</th>
                    <th className="py-2.5 px-2 text-center font-bold">L</th>
                    <th className="py-2.5 px-2 text-center font-bold">GD</th>
                    <th className="py-2.5 px-3 text-right font-bold">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262C33] font-[var(--font-mono)] tabular-nums">
                  {sortedStandings.map((row, idx) => {
                    const pos = idx + 1;
                    const club = UCL_CLUBS[row.clubId];
                    const isBarca = row.clubId === 'barca';
                    const gd = row.gf - row.ga;
                    const rankColor =
                      pos <= 8 ? 'text-[#00FF87]' : pos <= 16 ? 'text-[#F4F6F8]' : 'text-rose-500';

                    return (
                      <tr
                        key={row.clubId}
                        className={`${isBarca ? 'bg-[#1C2127]' : 'hover:bg-[#1C2127]/60'} ${
                          pos === 8 || pos === 16 ? 'border-b-2 border-[#00FF87]/40' : ''
                        }`}
                      >
                        <td className={`py-2 px-3 font-bold ${rankColor}`}>{pos}</td>
                        <td className="py-2 px-3 font-[var(--font-sans)]">
                          <div className="flex items-center gap-2">
                            {isBarca ? (
                              <BarcaCrest className="w-4 h-4 shrink-0" />
                            ) : (
                              <span
                                className="w-4 h-4 rounded-[2px] flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                                style={{ backgroundColor: club?.primaryColor ?? '#1E293B' }}
                              >
                                {club?.shortCode.slice(0, 2)}
                              </span>
                            )}
                            <span className={`font-semibold ${isBarca ? 'text-[#00FF87]' : 'text-[#F4F6F8]'}`}>
                              {club?.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center text-[#7A8591]">{row.played}</td>
                        <td className="py-2 px-2 text-center text-[#F4F6F8]">{row.won}</td>
                        <td className="py-2 px-2 text-center text-[#7A8591]">{row.drawn}</td>
                        <td className="py-2 px-2 text-center text-[#7A8591]">{row.lost}</td>
                        <td className="py-2 px-2 text-center text-[#F4F6F8]">
                          {gd > 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[#00FF87]">{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Barcelona's 8-Match League Phase Calendar */}
          <div className="lg:col-span-4 border border-[#262C33] bg-[#161A1E] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#111418] border-b border-[#262C33]">
              <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                Barça UCL League Phase
              </h2>
            </div>

            <div className="divide-y divide-[#262C33] p-3">
              {leagueSchedule.map((fx) => {
                const opp = UCL_CLUBS[fx.opponentId];
                const isNext =
                  campaignPhase === 'LEAGUE_PHASE' && fx.matchday === currentMatchday && !fx.played;
                const won = fx.played && fx.barcaGoals > fx.oppGoals;
                const drew = fx.played && fx.barcaGoals === fx.oppGoals;

                return (
                  <div
                    key={fx.matchday}
                    className={`py-2.5 px-2.5 flex items-center justify-between gap-3 ${
                      isNext ? 'bg-[#1C2127] border border-[#00FF87]/60' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591]">
                        MD {fx.matchday} · {fx.isHome ? 'Camp Nou (H)' : 'Away (A)'}
                      </p>
                      <p className="text-sm font-semibold text-[#F4F6F8] truncate">
                        vs {opp?.name} <span className="text-xs font-[var(--font-mono)] text-[#7A8591]">({opp?.ovr})</span>
                      </p>
                    </div>

                    <div className="font-[var(--font-mono)] tabular-nums text-xs shrink-0">
                      {fx.played ? (
                        <span
                          className={`font-bold ${
                            won ? 'text-[#00FF87]' : drew ? 'text-amber-400' : 'text-rose-500'
                          }`}
                        >
                          {fx.barcaGoals}–{fx.oppGoals} {won ? 'W' : drew ? 'D' : 'L'}
                        </span>
                      ) : isNext ? (
                        <span className="skew-badge bg-[#00FF87] px-2 py-0.5 text-[10px] font-bold text-[#0A0C0E]">
                          <span className="skew-badge-inner">NEXT</span>
                        </span>
                      ) : (
                        <span className="text-[#7A8591]">Upcoming</span>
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
                <div className="flex items-center justify-between pb-2 border-b border-[#262C33]">
                  <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-wide text-[#F4F6F8]">
                    {getRoundLabel(round)}
                  </h2>
                  <span className="text-[11px] text-[#7A8591] font-[var(--font-mono)] uppercase">
                    {round === 'FINAL' ? '1 Match' : `${expectedCount} Ties`}
                  </span>
                </div>

                {campaignPhase === 'LEAGUE_PHASE' ? (
                  <div className="border border-dashed border-[#262C33] bg-[#161A1E] p-4 text-xs text-[#7A8591]">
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
                  <div className="mt-4 border border-[#00FF87]/50 bg-[#161A1E] overflow-hidden">
                    <div className="relative h-56 w-full bg-[#0A0C0E] flex items-center justify-center">
                      {!trophyImgError ? (
                        <img
                          src="/src/assets/images/ucl_trophy_emblem_1796905495277.jpg"
                          alt="UEFA Champions League Trophy"
                          referrerPolicy="no-referrer"
                          onError={() => setTrophyImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-[#00FF87]">
                          <Trophy className="w-12 h-12" />
                          <span className="font-[var(--font-display)] text-xl font-extrabold uppercase">
                            European Champion
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#0A0C0E] via-[#0A0C0E]/85 to-transparent text-center">
                        <p className="font-[var(--font-display)] text-lg font-extrabold uppercase tracking-wider text-[#00FF87]">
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
