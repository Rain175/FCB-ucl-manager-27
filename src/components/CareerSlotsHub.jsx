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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-slots-title"
    >
      <div className="w-full max-w-4xl border border-[#262C33] bg-[#161A1E] telemetry-frame overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BarcaCrest className="w-9 h-9 shrink-0" />
            <div>
              <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
                FC BARCELONA // SAVE ARCHIVE
              </p>
              <h2
                id="career-slots-title"
                className="font-[var(--font-display)] text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
              >
                Career Save Slots
              </h2>
              <p className="text-xs text-[#7A8591] mt-1">
                Manage up to 4 careers · Complete 1 full Manager Career run to unlock La Masia Player Career
              </p>
            </div>
          </div>

          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close career slots"
              className="p-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A] transition-colors duration-150"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 4 Slots Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#0A0C0E]/50">
          {SLOT_IDS.map((slotId, index) => {
            const slot = slots[slotId];
            const isActive = slotId === activeSlotId;
            const slotLabel = `Slot 0${index + 1}`;

            if (!slot) {
              return (
                <div
                  key={slotId}
                  className="border border-dashed border-[#37404A] bg-[#111418] p-5 flex flex-col justify-between gap-4 min-h-[224px]"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                      <span>{slotLabel}</span>
                      <span className="text-[#7A8591]">VACANT</span>
                    </div>
                    <h3 className="font-[var(--font-display)] text-2xl font-black uppercase tracking-tight text-[#F4F6F8] mt-2">
                      Start New Barcelona Career
                    </h3>
                    <p className="text-xs text-[#7A8591] mt-1 leading-relaxed">
                      Take charge as FC Barcelona Manager chasing the Champions League and 8 milestone letters—or step onto the grass in Player Career once unlocked.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onStartNewManagerCareer(slotId)}
                      className="w-full py-2.5 px-4 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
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
                      className={`w-full py-2 px-4 rounded-[2px] text-xs font-[var(--font-mono)] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150 ${
                        playerCareerUnlocked
                          ? 'bg-[#161A1E] hover:bg-[#1C2127] text-[#00FF87] border border-[#00FF87]/50'
                          : 'bg-[#0A0C0E] text-[#7A8591] border border-[#262C33] cursor-not-allowed'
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
                          <span>Player Locked · Complete 1 Full Manager Run</span>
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
                className={`border p-5 flex flex-col justify-between gap-4 min-h-[224px] transition-colors duration-150 ${
                  isActive
                    ? 'border-[#00FF87] bg-[#161A1E] telemetry-frame'
                    : 'border-[#262C33] bg-[#111418] hover:border-[#37404A]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-[var(--font-mono)] text-[#7A8591] uppercase tracking-wider">
                      {slotLabel} · {isPlayer ? 'PLAYER CAREER' : 'MANAGER CAREER'}
                    </span>
                    {isActive && (
                      <span className="skew-badge bg-[#00FF87] text-[#0A0C0E] px-2 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase tracking-wider">
                        <span className="skew-badge-inner">ACTIVE</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-[var(--font-display)] text-2xl font-black uppercase tracking-tight text-[#F4F6F8] truncate">
                        {slot.title}
                      </h3>
                      <p
                        className={`text-xs mt-0.5 truncate ${
                          isSacked ? 'text-rose-400 font-semibold' : 'text-[#7A8591]'
                        }`}
                      >
                        {slot.subtitle}
                      </p>
                    </div>
                    {isPlayer && slot.ovr ? (
                      <div className="text-right shrink-0">
                        <span className="font-[var(--font-display)] text-3xl font-black text-[#00FF87] tabular-nums leading-none">
                          {slot.ovr}
                        </span>
                        <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                          OVR
                        </p>
                      </div>
                    ) : (
                      <ShieldCheck
                        className={`w-7 h-7 shrink-0 ${
                          isSacked ? 'text-rose-400' : 'text-[#00FF87]'
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#F4F6F8] font-[var(--font-mono)] tabular-nums pt-2 border-t border-[#262C33]">
                    <span>{getSeasonLabel(slot.seasonStartYear)}</span>
                    <span aria-hidden="true" className="text-[#37404A]">/</span>
                    <span>{formatDisplayDate(slot.currentDate)}</span>
                    <span aria-hidden="true" className="text-[#37404A]">/</span>
                    <span>{slot.record}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#7A8591] inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#7A8591]" />
                      {isPlayer ? 'Squad Security' : 'Board Confidence'}
                    </span>
                    <div className="flex items-center gap-3 font-[var(--font-mono)] tabular-nums">
                      {!isPlayer && (
                        <span className="text-amber-400 inline-flex items-center gap-1 font-semibold">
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
                            : 'text-[#00FF87]'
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
                    className={`flex-1 py-2.5 px-3 chamfer-sm font-[var(--font-display)] text-sm font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E]'
                        : 'bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E]'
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
                        className="px-2.5 py-2 rounded-[2px] bg-rose-600 hover:bg-rose-500 text-[#F4F6F8] text-xs font-[var(--font-mono)] font-bold uppercase"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-2 rounded-[2px] border border-[#262C33] bg-[#0A0C0E] hover:border-[#37404A] text-[#7A8591] hover:text-[#F4F6F8] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(slotId)}
                      aria-label={`Delete ${slotLabel}`}
                      className="p-2.5 rounded-[2px] border border-[#262C33] bg-[#0A0C0E] hover:border-rose-500/60 hover:bg-rose-500/10 text-[#7A8591] hover:text-rose-400 transition-colors duration-150"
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
