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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="letters-modal-title"
    >
      <div className="w-full max-w-4xl border border-[#262C33] bg-[#161A1E] telemetry-frame overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
                CORRESPONDENCE // MILESTONE INBOX
              </p>
              <h2
                id="letters-modal-title"
                className="font-[var(--font-display)] text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
              >
                Mail · Letters From Elena ({unlockedLetterIds.length}/8)
              </h2>
              <p className="text-xs text-[#7A8591] mt-1">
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
            className="p-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A] transition-colors duration-150"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
          {/* Left: 8 Milestone Letters Index */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#262C33] bg-[#111418] divide-y divide-[#262C33] max-h-[520px] overflow-y-auto">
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
                  data-active={active ? 'true' : 'false'}
                  onClick={() => handleSelectLetter(letter)}
                  className={`broadcast-rail-hover w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors duration-150 ${
                    active ? 'bg-[#161A1E]' : 'hover:bg-[#161A1E]/70'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-[#7A8591]" />
                    ) : unread ? (
                      <Mail className="w-4 h-4 text-amber-400" />
                    ) : (
                      <MailOpen className="w-4 h-4 text-[#00FF87]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-[var(--font-mono)] text-[#7A8591] uppercase tabular-nums">
                        Letter 0{letter.number}
                      </span>
                      {unlocked && unread ? (
                        <span className="skew-badge bg-amber-400 text-[#0A0C0E] px-1.5 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase">
                          <span className="skew-badge-inner">Unread</span>
                        </span>
                      ) : !unlocked ? (
                        <span className="text-[10px] font-[var(--font-mono)] uppercase tabular-nums text-[#7A8591]">
                          Locked
                        </span>
                      ) : (
                        <span className="text-[10px] font-[var(--font-mono)] font-bold uppercase text-[#00FF87]">
                          Unlocked
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-sm font-semibold mt-0.5 truncate ${
                        unlocked ? 'text-[#F4F6F8]' : 'text-[#F4F6F8]/80'
                      }`}
                    >
                      {unlocked ? letter.title : 'Locked · Complete Task to Unlock'}
                    </p>

                    <p className="text-xs text-[#7A8591] mt-1 leading-snug">
                      <span className="text-[#7A8591] font-[var(--font-mono)] uppercase text-[10px] mr-1">
                        TASK:
                      </span>
                      <span className="text-[#F4F6F8]/85">{letter.milestoneLabel}</span>
                    </p>

                    {!unlocked && prog && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-[var(--font-mono)] tabular-nums text-[#7A8591]">
                          <span>{prog.label}</span>
                          <span className="text-[#00FF87]">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-[1px] bg-[#262C33] overflow-hidden">
                          <div
                            className="h-full bg-[#00FF87] transition-all duration-150"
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
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#161A1E]">
            {isSelectedUnlocked ? (
              <>
                <div className="space-y-5">
                  <div className="border-b border-[#262C33] pb-4">
                    <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-amber-400">
                      Letter 0{activeLetter.number} of 08 · {activeLetter.location}
                    </p>
                    <h3 className="font-[var(--font-display)] text-3xl font-black uppercase tracking-tight text-[#F4F6F8] mt-1.5 leading-tight">
                      {activeLetter.title}
                    </h3>
                    <p className="text-xs text-[#7A8591] mt-1 font-[var(--font-mono)]">
                      MILESTONE: {activeLetter.milestoneLabel}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm sm:text-[15px] text-[#F4F6F8]/90 leading-relaxed max-w-[65ch]">
                    {activeLetter.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  <p className="pt-2 text-sm font-semibold text-amber-400 italic">
                    — {activeLetter.signOff}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#262C33]">
                  <button
                    type="button"
                    onClick={() => {
                      if (isSelectedUnread) {
                        onMarkLetterRead(activeLetter.id);
                      }
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
                  >
                    <Check className="w-4 h-4" />
                    {isSelectedUnread ? 'Mark Read & Continue' : 'Close Letter'}
                  </button>
                </div>
              </>
            ) : (
              <div className="my-auto max-w-md mx-auto w-full space-y-5 py-6">
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-[2px] bg-[#111418] border border-[#262C33] flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5 text-amber-400" />
                  </div>
                  <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-[0.18em] text-[#7A8591]">
                    Letter 0{activeLetter.number} of 08 · Locked
                  </p>
                  <h3 className="font-[var(--font-display)] text-3xl font-black uppercase tracking-tight text-[#F4F6F8]">
                    Unlock Task Required
                  </h3>
                </div>

                <div className="border border-[#262C33] bg-[#111418] telemetry-frame p-4 space-y-3">
                  <div>
                    <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                      Task to Unlock
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-amber-400 mt-1 leading-snug">
                      {activeLetter.milestoneLabel}
                    </p>
                  </div>

                  {activeProgress && (
                    <div className="pt-2 border-t border-[#262C33] space-y-2">
                      <div className="flex items-center justify-between text-xs font-[var(--font-mono)] tabular-nums">
                        <span className="text-[#F4F6F8]">{activeProgress.label}</span>
                        <span className="text-[#00FF87] font-bold">{activePct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-[1px] bg-[#262C33] overflow-hidden">
                        <div
                          className="h-full bg-[#00FF87] transition-all duration-150"
                          style={{ width: `${activePct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#7A8591] text-center leading-relaxed">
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
