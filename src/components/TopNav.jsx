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
    <div className="sticky top-0 z-40 bg-[#0A0C0E] border-b border-[#262C33]">
      {/* Strict 3-Zone Broadcast Header Contract */}
      <header className="max-w-[1440px] mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 h-16">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab(isPlayerMode ? 'pro' : 'squad')}
          className="font-[var(--font-display)] text-2xl sm:text-[28px] font-black uppercase tracking-tight text-[#F4F6F8] whitespace-nowrap shrink-0 hover:text-[#00FF87] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#00FF87]"
        >
          BARÇA UCL MANAGER 27
        </button>

        {/* Zone 2: 5 Single-line Broadcast Nav Links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 font-[var(--font-display)] text-base font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#00FF87] ${
                  isActive ? 'text-[#F4F6F8]' : 'text-[#7A8591] hover:text-[#F4F6F8]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#00FF87]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Chamfered Primary Broadcast Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryCta}
            className={`chamfer-sm inline-flex items-center gap-2 px-5 py-2 font-[var(--font-display)] text-sm sm:text-base font-extrabold uppercase tracking-wider transition-colors duration-150 whitespace-nowrap shrink-0 max-w-[260px] focus-visible:outline-2 focus-visible:outline-[#00FF87] ${
              isSacked
                ? 'bg-rose-600 hover:bg-rose-500 text-[#F4F6F8]'
                : nextEvent.type === 'MATCH_TODAY'
                ? 'bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E]'
                : readyForSeasonRollover
                ? 'bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E]'
                : 'bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E]'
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
        className="flex lg:hidden items-center justify-around border-t border-[#262C33] bg-[#111418] px-2 py-1.5 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 ${
                isActive
                  ? 'text-[#00FF87] border-[#00FF87]'
                  : 'text-[#7A8591] border-transparent hover:text-[#F4F6F8]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Broadcast Telemetry & Utility Sub-bar */}
      <div className="border-t border-[#262C33] bg-[#111418]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#7A8591] uppercase tracking-wider">
            <span>
              Season <strong className="font-[var(--font-mono)] text-[#F4F6F8]">{seasonLabel}</strong>
            </span>
            <span aria-hidden="true" className="text-[#37404A]">/</span>
            <span>
              Date <strong className="font-[var(--font-mono)] text-[#00FF87]">{displayDate}</strong>
            </span>
            <span aria-hidden="true" className="text-[#37404A]">/</span>
            <span className={windowStatus.isOpen ? 'text-[#00FF87] font-semibold' : 'text-amber-400 font-semibold'}>
              {windowStatus.isOpen ? 'Window Open' : `Window Closed (${windowStatus.reopenMonthName})`}
            </span>

            {isPlayerMode && proPlayer && proProfile && secMeta ? (
              <>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Pro <strong className="text-[#F4F6F8]">{proPlayer.shortName}</strong>{' '}
                  <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87]">
                    {proPlayer.ovr} OVR
                  </strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Trust{' '}
                  <strong className={`font-[var(--font-mono)] tabular-nums ${secMeta.textClass}`}>
                    {proProfile.jobSecurity}% ({secMeta.status})
                  </strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Skill Pts{' '}
                  <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87]">
                    {proProfile.skillPoints}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Club <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8]">{teamOvr}</strong>
                </span>
              </>
            ) : (
              <>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Budget <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87]">€{budgetM.toFixed(1)}M</strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  UCL Pts <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8]">{uclPoints}</strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  OVR <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8]">{teamOvr}</strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Chem <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8]">{chemistry}/33</strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Morale <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8]">{morale}%</strong>
                </span>
                <span aria-hidden="true" className="text-[#37404A]">/</span>
                <span>
                  Board{' '}
                  <strong
                    className={`font-[var(--font-mono)] tabular-nums ${
                      isSacked || nearSackWarning ? 'text-rose-500' : 'text-[#F4F6F8]'
                    }`}
                  >
                    {boardConfidence}%{isSacked ? ' (Sacked)' : nearSackWarning ? ' (Ultimatum)' : ''}
                  </strong>
                </span>
              </>
            )}

            <span aria-hidden="true" className="text-[#37404A]">/</span>
            <span>
              Diff{' '}
              <strong className={`font-[var(--font-mono)] tabular-nums ${diffProf.colorClass}`}>
                {diffProf.value} ({diffProf.tierLabel})
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isPlayerMode && (
              <button
                type="button"
                onClick={onOpenLetters}
                aria-label={`Open Mail (${lettersUnlockedCount} of 8 unlocked)`}
                className={`broadcast-rail-hover inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF87] rounded-[2px] px-2.5 py-1 font-semibold border ${
                  unreadLettersCount > 0
                    ? 'border-[#00FF87]/60 bg-[#00FF87]/10 text-[#00FF87] hover:bg-[#00FF87] hover:text-[#0A0C0E]'
                    : 'border-[#262C33] bg-[#161A1E] text-[#F4F6F8] hover:border-[#00FF87]/60'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="font-[var(--font-mono)] tabular-nums uppercase tracking-wider">
                  Mail · {lettersUnlockedCount}/8
                  {unreadLettersCount > 0 ? ` (${unreadLettersCount} New)` : ''}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCareerSlots}
              className="broadcast-rail-hover inline-flex items-center gap-1.5 border border-[#262C33] bg-[#161A1E] text-[#F4F6F8] hover:border-[#00FF87]/60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF87] rounded-[2px] px-2.5 py-1 font-semibold uppercase tracking-wider"
            >
              <Layers className="w-3.5 h-3.5 text-[#00FF87] shrink-0" />
              <span>Career Slots</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="broadcast-rail-hover inline-flex items-center gap-1.5 border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#262C33] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF87] rounded-[2px] px-2.5 py-1 font-semibold uppercase tracking-wider"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>Settings</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-rose-400 hover:border-rose-500/50 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF87] rounded-[2px] px-2.5 py-1 font-semibold uppercase tracking-wider"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset Slot</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetCareer();
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-[#F4F6F8] rounded-[2px] whitespace-nowrap shrink-0 transition-colors duration-150"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-[11px] uppercase tracking-wider text-[#7A8591] hover:text-[#F4F6F8] whitespace-nowrap shrink-0"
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
