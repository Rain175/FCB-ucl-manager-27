import React, { useState } from 'react';
import { Mic, Trophy, RotateCcw } from 'lucide-react';
import { BarcaCrest } from './BarcaCrest';

export const PressConferenceModal = ({ scenario, onSelectOption }) => {
  const [selectedIdx, setSelectedIdx] = useState(null);
  const chosen = selectedIdx !== null ? scenario.options[selectedIdx] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="press-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#0F172A] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0A1022] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Mic className="w-4 h-4 text-cyan-300" />
            <h2 id="press-modal-title" className="font-[var(--font-display)] text-xl font-bold text-white">
              Post-Match UCL Press Conference
            </h2>
          </div>
          <span className="text-xs text-slate-400">{scenario.reporter}</span>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-base text-slate-100 leading-relaxed font-medium">
            “{scenario.question}”
          </p>

          {!chosen ? (
            <div className="space-y-2.5">
              {scenario.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className="w-full text-left p-4 rounded-lg border border-white/10 bg-[#0A1022] hover:border-cyan-400/60 hover:bg-[#004D98]/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{opt.label}</span>
                    <span className="text-xs text-slate-400">{opt.tone}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 italic">{opt.quote}</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#004D98]/20 border border-cyan-400/40 space-y-2">
                <p className="text-sm font-semibold text-white">{chosen.quote}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs font-[var(--font-mono)] tabular-nums pt-1">
                  <span className={chosen.moraleDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    Morale {chosen.moraleDelta >= 0 ? `+${chosen.moraleDelta}` : chosen.moraleDelta}%
                  </span>
                  <span className={chosen.confidenceDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    Board {chosen.confidenceDelta >= 0 ? `+${chosen.confidenceDelta}` : chosen.confidenceDelta}%
                  </span>
                  <span className="text-cyan-300">+{chosen.pointsDelta} UCL Pts</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSelectOption(chosen)}
                  className="px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg rounded-xl border bg-[#0A1022] p-6 text-center shadow-2xl space-y-5 ${
          isSacked ? 'border-rose-500/60' : 'border-[#D4AF37]/60'
        }`}
      >
        <div className="flex items-center justify-center gap-3">
          <BarcaCrest className="w-12 h-12" />
          {isChamp && <Trophy className="w-12 h-12 text-[#FDE68A]" />}
        </div>

        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-extrabold text-white">
            {isSacked
              ? 'Dismissed by the Board'
              : isChamp
              ? 'CHAMPIONS OF EUROPE!'
              : 'Eliminated from the Champions League'}
          </h2>
          <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
            {isSacked
              ? 'Board Confidence fell below the dismissal threshold. Your tenure at Camp Nou has ended—start a fresh Manager run to conquer Europe and unlock Player Career.'
              : isChamp
              ? 'Camp Nou erupts! FC Barcelona lifted the UEFA Champions League trophy. Finish the domestic season or roll over to the next campaign.'
              : 'Your Champions League run came to an end this season. Complete your La Liga & Cup fixtures until June 30 to complete the full Manager run.'}
          </p>
          {playerCareerUnlockedNotice && !isSacked && (
            <p className="mt-3 text-xs font-semibold text-emerald-400">
              Full Manager Career Milestone Achieved · La Masia Player Career is now unlocked in Career Slots!
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 font-[var(--font-mono)] tabular-nums text-xs">
          <div>
            <p className="text-slate-400">Record (W-D-L)</p>
            <p className="text-base font-bold text-white mt-0.5">
              {wins}-{draws}-{losses}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Goals For</p>
            <p className="text-base font-bold text-emerald-400 mt-0.5">{goalsScored}</p>
          </div>
          <div>
            <p className="text-slate-400">Goals Against</p>
            <p className="text-base font-bold text-rose-400 mt-0.5">{goalsConceded}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isSacked && (
            <button
              type="button"
              onClick={onDismiss}
              className="px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
            >
              Continue Season
            </button>
          )}
          <button
            type="button"
            onClick={onResetCareer}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-semibold ${
              isSacked ? 'bg-rose-600 hover:bg-rose-500' : 'bg-white/10 hover:bg-white/20'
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
