import React, { useState } from 'react';
import {
  FolderOpen,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { SLOT_IDS } from '../utils/careerSlots';
import { formatDisplayDate, getSeasonLabel } from '../utils/calendar';
import { getSecurityTierMeta } from '../utils/playerCareer';
import { BarcaCrest } from './BarcaCrest';

export const CareerSlotsHub = ({
  slots,
  activeSlotId,
  playerCareerUnlocked = false,
  canClose,
  onClose,
  onLoadSlot,
  onStartNewManagerCareer,
  onStartNewPlayerCareer,
  onDeleteSlot,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/90 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-slots-title"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0A1022] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-[#070B19] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BarcaCrest className="w-9 h-9 shrink-0" />
            <div>
              <h2
                id="career-slots-title"
                className="font-[var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-wide text-white leading-none"
              >
                Career Save Slots
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Manage up to 4 careers · Complete 1 full Manager Career run to unlock La Masia Player Career
              </p>
            </div>
          </div>

          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close career slots"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 4 Slots Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SLOT_IDS.map((slotId, index) => {
            const slot = slots[slotId];
            const isActive = slotId === activeSlotId;
            const slotLabel = `Slot ${index + 1}`;

            if (!slot) {
              return (
                <div
                  key={slotId}
                  className="rounded-xl border border-dashed border-white/15 bg-[#070B19]/70 p-5 flex flex-col justify-between gap-4 min-h-[218px]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-[var(--font-mono)] uppercase tracking-wider">
                        {slotLabel}
                      </span>
                      <span>Empty Slot</span>
                    </div>
                    <h3 className="font-[var(--font-display)] text-xl font-bold text-white mt-2.5">
                      Start New Barcelona Career
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Take charge as FC Barcelona Manager chasing the Champions League and 8 milestone letters—or step onto the grass in Player Career once unlocked.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onStartNewManagerCareer(slotId)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#004D98] hover:bg-[#005BB5] border border-cyan-400/35 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      New Manager Career
                    </button>

                    <button
                      type="button"
                      disabled={!playerCareerUnlocked}
                      onClick={() => {
                        if (playerCareerUnlocked) onStartNewPlayerCareer(slotId);
                      }}
                      className={`w-full py-2 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                        playerCareerUnlocked
                          ? 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-400/35'
                          : 'bg-white/[0.03] text-slate-500 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {playerCareerUnlocked ? (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          New La Masia Player Career
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>Player Career Locked · Complete 1 Full Manager Run</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            }

            const isPlayer = slot.mode === 'PLAYER';
            const isSacked = !isPlayer && slot.campaignStatus === 'SACKED';
            const secMeta = isPlayer ? getSecurityTierMeta(slot.security) : null;

            return (
              <div
                key={slotId}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 min-h-[218px] transition-colors ${
                  isActive
                    ? 'border-cyan-400/60 bg-[#0F172A]'
                    : 'border-white/10 bg-[#0F172A]/85 hover:border-white/25'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-[var(--font-mono)] text-slate-400 uppercase tracking-wider">
                      {slotLabel} · {isPlayer ? 'Player Career' : 'Manager Career'}
                    </span>
                    {isActive && (
                      <span className="font-semibold text-cyan-300">Active Slot</span>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-[var(--font-display)] text-2xl font-bold text-white truncate">
                        {slot.title}
                      </h3>
                      <p
                        className={`text-xs mt-0.5 truncate ${
                          isSacked ? 'text-rose-400 font-semibold' : 'text-slate-300'
                        }`}
                      >
                        {slot.subtitle}
                      </p>
                    </div>
                    {isPlayer && slot.ovr ? (
                      <div className="text-right shrink-0">
                        <span className="font-[var(--font-display)] text-3xl font-extrabold text-emerald-400 tabular-nums leading-none">
                          {slot.ovr}
                        </span>
                        <p className="text-[10px] font-[var(--font-mono)] text-slate-400">OVR</p>
                      </div>
                    ) : (
                      <ShieldCheck
                        className={`w-7 h-7 shrink-0 ${
                          isSacked ? 'text-rose-400' : 'text-[#F3D26A]'
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-[var(--font-mono)] tabular-nums pt-1 border-t border-white/10">
                    <span>{getSeasonLabel(slot.seasonStartYear)}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>{formatDisplayDate(slot.currentDate)}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>{slot.record}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-400 inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                      {isPlayer ? 'Squad Security' : 'Board Confidence'}
                    </span>
                    <div className="flex items-center gap-3 font-[var(--font-mono)] tabular-nums">
                      {!isPlayer && (
                        <span className="text-[#F3D26A] inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {slot.lettersCount ?? 0}/8
                        </span>
                      )}
                      <span
                        className={`font-semibold ${
                          isPlayer
                            ? secMeta.textClass
                            : isSacked
                            ? 'text-rose-400'
                            : 'text-cyan-300'
                        }`}
                      >
                        {slot.security}% · {slot.securityLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Slot Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onLoadSlot(slotId)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      isActive
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-[#004D98] hover:bg-[#005BB5] text-white'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    {isActive ? 'Resume Career' : 'Load Career'}
                  </button>

                  {confirmDeleteId === slotId ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteSlot(slotId);
                        }}
                        className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(slotId)}
                      aria-label={`Delete ${slotLabel}`}
                      className="p-2 rounded-lg bg-white/5 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
