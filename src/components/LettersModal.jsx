import React, { useEffect, useState } from 'react';
import { Mail, MailOpen, Lock, X, Check } from 'lucide-react';
import { MILESTONE_LETTERS } from '../data/letters';

export const LettersModal = ({
  career = null,
  unlockedLetterIds = [],
  unreadLetterIds = [],
  initialLetterId = null,
  onMarkLetterRead,
  onClose,
}) => {
  const unlockedSet = new Set(unlockedLetterIds);
  const unreadSet = new Set(unreadLetterIds);

  const defaultSelected =
    (initialLetterId && unlockedSet.has(initialLetterId) && initialLetterId) ||
    unreadLetterIds[0] ||
    unlockedLetterIds[unlockedLetterIds.length - 1] ||
    MILESTONE_LETTERS[0].id;

  const [selectedId, setSelectedId] = useState(defaultSelected);

  useEffect(() => {
    if (initialLetterId && unlockedSet.has(initialLetterId)) {
      setSelectedId(initialLetterId);
    }
  }, [initialLetterId]);

  const activeLetter =
    MILESTONE_LETTERS.find((l) => l.id === selectedId) ?? MILESTONE_LETTERS[0];
  const isSelectedUnlocked = unlockedSet.has(activeLetter.id);
  const isSelectedUnread = unreadSet.has(activeLetter.id);
  const activeProgress = activeLetter.getProgress ? activeLetter.getProgress(career) : null;
  const activePct =
    activeProgress && activeProgress.target > 0
      ? Math.min(100, Math.round((activeProgress.current / activeProgress.target) * 100))
      : 0;

  const handleSelectLetter = (letter) => {
    setSelectedId(letter.id);
    if (unlockedSet.has(letter.id) && unreadSet.has(letter.id)) {
      onMarkLetterRead(letter.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/90 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="letters-modal-title"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#D4AF37]/35 bg-[#0A1022] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#070B19] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#F3D26A]" />
            <div>
              <h2
                id="letters-modal-title"
                className="font-[var(--font-display)] text-2xl font-extrabold text-white leading-none"
              >
                Mail · Letters From Elena ({unlockedLetterIds.length}/8)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Complete Manager milestones to unlock all 8 letters — select any locked letter to view its required task.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isSelectedUnlocked && isSelectedUnread) {
                onMarkLetterRead(activeLetter.id);
              }
              onClose();
            }}
            aria-label="Close mail"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
          {/* Left: 8 Milestone Letters Index */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-white/10 bg-[#070B19]/60 divide-y divide-white/5 max-h-[520px] overflow-y-auto">
            {MILESTONE_LETTERS.map((letter) => {
              const unlocked = unlockedSet.has(letter.id);
              const unread = unreadSet.has(letter.id);
              const active = selectedId === letter.id;
              const prog = letter.getProgress ? letter.getProgress(career) : null;
              const pct =
                prog && prog.target > 0
                  ? Math.min(100, Math.round((prog.current / prog.target) * 100))
                  : 0;

              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => handleSelectLetter(letter)}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                    active
                      ? 'bg-[#004D98]/25'
                      : unlocked
                      ? 'hover:bg-white/5'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-slate-400" />
                    ) : unread ? (
                      <Mail className="w-4 h-4 text-[#F3D26A]" />
                    ) : (
                      <MailOpen className="w-4 h-4 text-cyan-300" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-[var(--font-mono)] text-slate-400 tabular-nums">
                        Letter 0{letter.number}
                      </span>
                      {unlocked && unread ? (
                        <span className="text-[11px] font-bold text-[#F3D26A]">Unread</span>
                      ) : !unlocked ? (
                        <span className="text-[11px] font-[var(--font-mono)] tabular-nums text-slate-400">
                          Locked
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-emerald-400">Unlocked</span>
                      )}
                    </div>

                    <p
                      className={`text-sm font-semibold mt-0.5 truncate ${
                        unlocked ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {unlocked ? letter.title : 'Locked · Complete Task to Unlock'}
                    </p>

                    <p className="text-xs text-slate-300 mt-1 leading-snug">
                      <span className="text-slate-400">Task: </span>
                      {letter.milestoneLabel}
                    </p>

                    {!unlocked && prog && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-[var(--font-mono)] tabular-nums text-slate-400">
                          <span>{prog.label}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-cyan-400/80 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Letter Reading Surface */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#0D1529]">
            {isSelectedUnlocked ? (
              <>
                <div className="space-y-5">
                  <div className="border-b border-white/10 pb-4">
                    <p className="text-xs font-[var(--font-mono)] text-[#F3D26A]">
                      Letter 0{activeLetter.number} of 08 · {activeLetter.location}
                    </p>
                    <h3 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold text-white mt-1.5 leading-tight">
                      {activeLetter.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Milestone: {activeLetter.milestoneLabel}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm sm:text-[15px] text-slate-200 leading-relaxed max-w-[65ch]">
                    {activeLetter.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  <p className="pt-2 text-sm font-semibold text-[#F3D26A] italic">
                    — {activeLetter.signOff}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      if (isSelectedUnread) {
                        onMarkLetterRead(activeLetter.id);
                      }
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    {isSelectedUnread ? 'Mark Read & Continue' : 'Close Letter'}
                  </button>
                </div>
              </>
            ) : (
              <div className="my-auto max-w-md mx-auto w-full space-y-5 py-6">
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6 text-[#F3D26A]" />
                  </div>
                  <p className="text-xs font-[var(--font-mono)] uppercase tracking-wider text-slate-400">
                    Letter 0{activeLetter.number} of 08 · Locked
                  </p>
                  <h3 className="font-[var(--font-display)] text-2xl font-bold text-white">
                    Unlock Task Required
                  </h3>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#070B19]/75 p-4 space-y-3">
                  <div>
                    <p className="text-xs font-medium text-slate-400">Task to Unlock</p>
                    <p className="text-sm sm:text-base font-semibold text-[#F3D26A] mt-1 leading-snug">
                      {activeLetter.milestoneLabel}
                    </p>
                  </div>

                  {activeProgress && (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs font-[var(--font-mono)] tabular-nums">
                        <span className="text-slate-300">{activeProgress.label}</span>
                        <span className="text-cyan-300 font-semibold">{activePct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#004D98] to-cyan-400 transition-all"
                          style={{ width: `${activePct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-400 text-center leading-relaxed">
                  Complete this Manager Career milestone to receive Elena&apos;s letter in your Mail inbox.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
