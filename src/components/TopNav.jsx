import React, { useState } from 'react';
import {
  Calendar,
  FastForward,
  Layers,
  Mail,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react';
import {
  formatDisplayDate,
  getNextCalendarEvent,
  getSeasonLabel,
  getTransferWindowStatus,
} from '../utils/calendar';
import { getDifficultyProfile } from '../utils/difficulty';
import { getSecurityTierMeta } from '../utils/playerCareer';

const MANAGER_NAV_ITEMS = [
  { id: 'squad', label: 'Squad & FC IQ' },
  { id: 'training', label: 'Training' },
  { id: 'transfers', label: 'Transfers' },
  { id: 'bracket', label: 'Calendar & UCL' },
  { id: 'matchday', label: 'Matchday' },
];

const PLAYER_NAV_ITEMS = [
  { id: 'pro', label: 'My Pro' },
  { id: 'training', label: 'Training' },
  { id: 'squad', label: 'Team XI' },
  { id: 'bracket', label: 'Calendar & UCL' },
  { id: 'matchday', label: 'Matchday' },
];

export const TopNav = ({
  mode = 'MANAGER',
  campaignStatus = 'ACTIVE',
  proPlayer,
  proProfile,
  activeTab,
  onSelectTab,
  budgetM,
  uclPoints,
  teamOvr,
  chemistry,
  morale,
  boardConfidence,
  seasonStartYear,
  currentDate,
  calendarFixtures,
  difficulty = 70,
  lettersUnlockedCount = 0,
  unreadLettersCount = 0,
  onOpenLetters,
  onOpenSettings,
  onAdvanceCalendar,
  onGoToMatchday,
  onStartNewSeason,
  onResetCareer,
  onOpenCareerSlots,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const isPlayerMode = mode === 'PLAYER';
  const isSacked = !isPlayerMode && campaignStatus === 'SACKED';
  const navItems = isPlayerMode ? PLAYER_NAV_ITEMS : MANAGER_NAV_ITEMS;
  const seasonLabel = getSeasonLabel(seasonStartYear);
  const displayDate = formatDisplayDate(currentDate);
  const windowStatus = getTransferWindowStatus(currentDate);
  const nextEvent = getNextCalendarEvent(currentDate, calendarFixtures, seasonStartYear);
  const seasonEndDate = `${seasonStartYear + 1}-06-30`;
  const readyForSeasonRollover =
    !isSacked && currentDate >= seasonEndDate && nextEvent.type === 'SEASON_END';
  const secMeta = isPlayerMode && proProfile ? getSecurityTierMeta(proProfile.jobSecurity) : null;
  const diffProf = getDifficultyProfile(difficulty);
  const nearSackWarning =
    !isPlayerMode && !isSacked && boardConfidence <= diffProf.sackThreshold + 14;

  const handlePrimaryCta = () => {
    if (isSacked) {
      onResetCareer();
    } else if (readyForSeasonRollover) {
      onStartNewSeason();
    } else if (nextEvent.type === 'MATCH_TODAY') {
      onGoToMatchday();
    } else {
      onAdvanceCalendar();
    }
  };

  return (
    <div className="sticky top-0 z-40 bg-[#070B19]/95 backdrop-blur-md border-b border-white/10">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="max-w-[1440px] mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 h-16">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab(isPlayerMode ? 'pro' : 'squad')}
          className="font-[var(--font-display)] text-xl sm:text-2xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
        >
          BARÇA UCL MANAGER 27
        </button>

        {/* Zone 2: 5 Single-line Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#22D3EE]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryCta}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[250px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isSacked
                ? 'bg-rose-600 hover:bg-rose-500 border border-rose-300/40'
                : nextEvent.type === 'MATCH_TODAY'
                ? 'bg-[#A50044] hover:bg-[#C20050] border border-[#D4AF37]/50'
                : readyForSeasonRollover
                ? 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/40'
                : 'bg-[#004D98] hover:bg-[#005BB5] border border-cyan-400/35'
            }`}
          >
            {isSacked ? (
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            ) : nextEvent.type === 'MATCH_TODAY' ? (
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            ) : readyForSeasonRollover ? (
              <Calendar className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <FastForward className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {isSacked
                ? 'Restart Manager Career'
                : readyForSeasonRollover
                ? `Start ${getSeasonLabel(seasonStartYear + 1)}`
                : nextEvent.type === 'MATCH_TODAY'
                ? nextEvent.label
                : `Continue · ${nextEvent.label}`}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Navigation Row */}
      <nav
        aria-label="Mobile Navigation"
        className="flex lg:hidden items-center justify-around border-t border-white/10 px-2 py-1.5 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 rounded ${
                isActive ? 'text-cyan-300 bg-white/5' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Clean Club Telemetry & Date Sub-bar (Zero-pill unboxed metadata) */}
      <div className="border-t border-white/5 bg-[#0A1022]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-slate-300">
            <span>
              Season <strong className="font-[var(--font-mono)] text-white">{seasonLabel}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Date <strong className="font-[var(--font-mono)] text-cyan-300">{displayDate}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className={windowStatus.isOpen ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
              {windowStatus.isOpen ? 'Window Open' : `Window Closed (${windowStatus.reopenMonthName})`}
            </span>

            {isPlayerMode && proPlayer && proProfile && secMeta ? (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Pro <strong className="text-white">{proPlayer.shortName}</strong>{' '}
                  <strong className="font-[var(--font-mono)] tabular-nums text-emerald-400">
                    {proPlayer.ovr} OVR
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Trust{' '}
                  <strong className={`font-[var(--font-mono)] tabular-nums ${secMeta.textClass}`}>
                    {proProfile.jobSecurity}% ({secMeta.status})
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Skill Pts{' '}
                  <strong className="font-[var(--font-mono)] tabular-nums text-cyan-300">
                    {proProfile.skillPoints}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Club <strong className="font-[var(--font-mono)] tabular-nums text-white">{teamOvr}</strong>
                </span>
              </>
            ) : (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Budget <strong className="font-[var(--font-mono)] tabular-nums text-emerald-400">€{budgetM.toFixed(1)}M</strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  UCL Pts <strong className="font-[var(--font-mono)] tabular-nums text-cyan-300">{uclPoints}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  OVR <strong className="font-[var(--font-mono)] tabular-nums text-white">{teamOvr}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Chem <strong className="font-[var(--font-mono)] tabular-nums text-[#F3D26A]">{chemistry}/33</strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Morale <strong className="font-[var(--font-mono)] tabular-nums text-slate-100">{morale}%</strong>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  Board{' '}
                  <strong
                    className={`font-[var(--font-mono)] tabular-nums ${
                      isSacked || nearSackWarning ? 'text-rose-400' : 'text-slate-100'
                    }`}
                  >
                    {boardConfidence}%{isSacked ? ' (Sacked)' : nearSackWarning ? ' (Ultimatum)' : ''}
                  </strong>
                </span>
              </>
            )}

            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Diff{' '}
              <strong className={`font-[var(--font-mono)] tabular-nums ${diffProf.colorClass}`}>
                {diffProf.value} ({diffProf.tierLabel})
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3.5 shrink-0">
            {!isPlayerMode && (
              <button
                type="button"
                onClick={onOpenLetters}
                aria-label={`Open Mail (${lettersUnlockedCount} of 8 unlocked)`}
                className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D26A] rounded-md px-2.5 py-1 font-semibold border ${
                  unreadLettersCount > 0
                    ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F3D26A] hover:bg-[#D4AF37]/25 hover:text-white'
                    : 'border-white/15 bg-white/5 text-slate-100 hover:border-[#F3D26A]/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-[#F3D26A]" />
                <span className="font-[var(--font-mono)] tabular-nums">
                  Mail · {lettersUnlockedCount}/8
                  {unreadLettersCount > 0 ? ` (${unreadLettersCount} New)` : ''}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCareerSlots}
              className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1.5 py-1 font-medium"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Career Slots</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1.5 py-1 font-medium"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-rose-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded px-1.5 py-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Slot</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetCareer();
                  }}
                  className="px-2.5 py-1 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded whitespace-nowrap shrink-0"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
