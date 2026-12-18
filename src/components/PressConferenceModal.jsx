import React, { useState } from 'react';
import { Mic, Trophy, RotateCcw } from 'lucide-react';
import { BarcaCrest } from './BarcaCrest';

export const PressConferenceModal = ({ scenario, onSelectOption }) => {
  const [selectedIdx, setSelectedIdx] = useState(null);
  const chosen = selectedIdx !== null ? scenario.options[selectedIdx] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="press-modal-title"
    >
      <div className="w-full max-w-2xl border border-[#262C33] bg-[#161A1E] telemetry-frame overflow-hidden">
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Mic className="w-4 h-4 text-[#00FF87] shrink-0" />
            <div>
              <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
                MIXED ZONE // MEDIA BRIEFING
              </p>
              <h2
                id="press-modal-title"
                className="font-[var(--font-display)] text-2xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
              >
                Post-Match UCL Press Conference
              </h2>
            </div>
          </div>
          <span className="text-xs font-[var(--font-mono)] text-[#7A8591]">{scenario.reporter}</span>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-base text-[#F4F6F8] leading-relaxed font-medium border-l-2 border-[#00FF87] pl-3.5">
            “{scenario.question}”
          </p>

          {!chosen ? (
            <div className="space-y-2.5">
              {scenario.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className="broadcast-rail-hover w-full text-left p-4 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#00FF87]/70 transition-colors duration-150"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-[var(--font-display)] text-lg font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                      {opt.label}
                    </span>
                    <span className="skew-badge bg-[#161A1E] border border-[#262C33] px-2 py-0.5 text-[10px] font-[var(--font-mono)] uppercase text-[#7A8591]">
                      <span className="skew-badge-inner">{opt.tone}</span>
                    </span>
                  </div>
                  <p className="text-xs text-[#7A8591] mt-1.5 italic">{opt.quote}</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 border border-[#00FF87]/50 bg-[#111418] space-y-2">
                <p className="text-sm font-semibold text-[#F4F6F8]">{chosen.quote}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs font-[var(--font-mono)] tabular-nums pt-1">
                  <span className={chosen.moraleDelta >= 0 ? 'text-[#00FF87]' : 'text-rose-400'}>
                    Morale {chosen.moraleDelta >= 0 ? `+${chosen.moraleDelta}` : chosen.moraleDelta}%
                  </span>
                  <span className={chosen.confidenceDelta >= 0 ? 'text-[#00FF87]' : 'text-rose-400'}>
                    Board {chosen.confidenceDelta >= 0 ? `+${chosen.confidenceDelta}` : chosen.confidenceDelta}%
                  </span>
                  <span className="text-amber-400">+{chosen.pointsDelta} UCL Pts</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSelectOption(chosen)}
                  className="px-5 py-2.5 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
                >
                  Continue Career
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const CampaignOutcomeBanner = ({
  status,
  wins,
  draws,
  losses,
  goalsScored,
  goalsConceded,
  playerCareerUnlockedNotice = false,
  onResetCareer,
  onDismiss,
}) => {
  const isChamp = status === 'CHAMPION';
  const isSacked = status === 'SACKED';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg border bg-[#161A1E] telemetry-frame p-6 text-center space-y-5 ${
          isSacked ? 'border-rose-500/70' : isChamp ? 'border-[#00FF87]/70' : 'border-amber-400/70'
        }`}
      >
        <div className="flex items-center justify-center gap-3">
          <BarcaCrest className="w-12 h-12" />
          {isChamp && <Trophy className="w-12 h-12 text-[#00FF87]" />}
        </div>

        <div>
          <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#7A8591]">
            {isSacked ? 'CLUB STATEMENT' : isChamp ? 'EUROPEAN HONOURS' : 'CAMPAIGN REPORT'}
          </p>
          <h2 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] mt-1">
            {isSacked
              ? 'Dismissed by the Board'
              : isChamp
              ? 'CHAMPIONS OF EUROPE!'
              : 'Eliminated from the Champions League'}
          </h2>
          <p className="text-sm text-[#7A8591] mt-1.5 leading-relaxed">
            {isSacked
              ? 'Board Confidence fell below the dismissal threshold. Your tenure at Camp Nou has ended—start a fresh Manager run to conquer Europe and unlock Player Career.'
              : isChamp
              ? 'Camp Nou erupts! FC Barcelona lifted the UEFA Champions League trophy. Finish the domestic season or roll over to the next campaign.'
              : 'Your Champions League run came to an end this season. Complete your La Liga & Cup fixtures until June 30 to complete the full Manager run.'}
          </p>
          {playerCareerUnlockedNotice && !isSacked && (
            <p className="mt-3 text-xs font-[var(--font-mono)] font-bold text-[#00FF87]">
              Full Manager Career Milestone Achieved · La Masia Player Career is now unlocked in Career Slots!
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#262C33] font-[var(--font-mono)] tabular-nums text-xs">
          <div>
            <p className="text-[#7A8591] uppercase text-[10px]">Record (W-D-L)</p>
            <p className="text-base font-bold text-[#F4F6F8] mt-0.5">
              {wins}-{draws}-{losses}
            </p>
          </div>
          <div>
            <p className="text-[#7A8591] uppercase text-[10px]">Goals For</p>
            <p className="text-base font-bold text-[#00FF87] mt-0.5">{goalsScored}</p>
          </div>
          <div>
            <p className="text-[#7A8591] uppercase text-[10px]">Goals Against</p>
            <p className="text-base font-bold text-rose-400 mt-0.5">{goalsConceded}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isSacked && (
            <button
              type="button"
              onClick={onDismiss}
              className="px-5 py-2.5 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
            >
              Continue Season
            </button>
          )}
          <button
            type="button"
            onClick={onResetCareer}
            className={`inline-flex items-center gap-2 px-5 py-2.5 chamfer-sm font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150 ${
              isSacked
                ? 'bg-rose-600 hover:bg-rose-500 text-[#F4F6F8]'
                : 'border border-[#262C33] bg-[#111418] hover:border-[#37404A] text-[#F4F6F8]'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            {isSacked ? 'Start Fresh Career' : 'New Career'}
          </button>
        </div>
      </div>
    </div>
  );
};
