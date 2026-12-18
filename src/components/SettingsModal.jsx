import React from 'react';
import { Sliders, Volume2, VolumeX, X, Layers, ShieldAlert } from 'lucide-react';
import {
  DIFFICULTY_PRESETS,
  clampDifficulty,
  getDifficultyProfile,
} from '../utils/difficulty';

export const SettingsModal = ({
  settings,
  isPlayerCareer,
  onUpdateSettings,
  onOpenCareerSlots,
  onClose,
}) => {
  const diff = getDifficultyProfile(settings.difficulty);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-2xl border border-[#262C33] bg-[#161A1E] telemetry-frame overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sliders className="w-5 h-5 text-[#00FF87] shrink-0" />
            <div>
              <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
                BROADCAST CONTROL // PARAMETERS
              </p>
              <h2
                id="settings-modal-title"
                className="font-[var(--font-display)] text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
              >
                Career &amp; Matchday Settings
              </h2>
              <p className="text-xs text-[#7A8591] mt-1">
                Tune difficulty stakes, simulation pace, and audio preferences
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A] transition-colors duration-150"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Difficulty Slider & Presets */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="difficulty-slider"
                  className="text-sm font-bold text-[#F4F6F8] uppercase font-[var(--font-display)] tracking-wide text-lg block"
                >
                  Difficulty &amp; Stakes Level
                </label>
                <p className="text-xs text-[#7A8591] mt-0.5">
                  Scales rival intelligence, fatigue drain, injury risk, prize cash, and Board sack patience
                </p>
              </div>
              <div className="text-right">
                <span className={`font-[var(--font-display)] text-3xl font-black tabular-nums ${diff.colorClass}`}>
                  {diff.value}/100
                </span>
                <p className={`text-xs font-[var(--font-mono)] font-bold uppercase ${diff.colorClass}`}>
                  {diff.tierLabel}
                </p>
              </div>
            </div>

            <input
              id="difficulty-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={diff.value}
              onChange={(e) =>
                onUpdateSettings({ difficulty: clampDifficulty(e.target.value) })
              }
              className="w-full h-2 rounded-[1px] appearance-none cursor-pointer bg-[#111418] border border-[#262C33] accent-[#00FF87]"
            />

            {/* Quick Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DIFFICULTY_PRESETS.map((preset) => {
                const isClose = Math.abs(diff.value - preset.value) <= 5;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-active={isClose ? 'true' : 'false'}
                    onClick={() => onUpdateSettings({ difficulty: preset.value })}
                    className={`broadcast-rail-hover px-3 py-2 rounded-[2px] border text-left transition-colors duration-150 ${
                      isClose
                        ? 'bg-[#00FF87]/12 border-[#00FF87] text-[#F4F6F8]'
                        : 'bg-[#111418] border-[#262C33] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A]'
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{preset.label}</p>
                    <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591] tabular-nums">
                      {preset.value}/100
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Impact Breakdown */}
            <div className="border border-[#262C33] bg-[#111418] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-[var(--font-mono)] tabular-nums">
              <div>
                <span className="text-[#7A8591] block font-[var(--font-sans)] text-[11px]">Rival Edge</span>
                <strong className={diff.oppRatingDelta > 0 ? 'text-rose-400' : 'text-[#00FF87]'}>
                  {diff.oppRatingDelta >= 0 ? `+${diff.oppRatingDelta}` : diff.oppRatingDelta} OVR
                </strong>
              </div>
              <div>
                <span className="text-[#7A8591] block font-[var(--font-sans)] text-[11px]">Key Highlights</span>
                <strong className={diff.highlightSuccessDelta < 0 ? 'text-amber-400' : 'text-[#00FF87]'}>
                  {diff.highlightSuccessDelta >= 0
                    ? `+${diff.highlightSuccessDelta}%`
                    : `${diff.highlightSuccessDelta}%`}
                </strong>
              </div>
              <div>
                <span className="text-[#7A8591] block font-[var(--font-sans)] text-[11px]">Stamina Drain</span>
                <strong className="text-[#F4F6F8]">{diff.staminaDrainMult}x</strong>
              </div>
              <div>
                <span className="text-[#7A8591] block font-[var(--font-sans)] text-[11px]">
                  {isPlayerCareer ? 'Injury Fitness <' : 'Sack Below'}
                </span>
                <strong className="text-rose-400 inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {isPlayerCareer ? `${diff.injuryRiskThreshold}%` : `${diff.sackThreshold}% Board`}
                </strong>
              </div>
            </div>
          </div>

          {/* Matchday & Audio Controls */}
          <div className="pt-4 border-t border-[#262C33] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                Default Matchday Clock Speed
              </p>
              <div className="flex items-center gap-1.5 bg-[#111418] p-1 rounded-[2px] border border-[#262C33]">
                {[1, 2, 4].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onUpdateSettings({ defaultSimSpeed: spd })}
                    className={`flex-1 py-2 text-xs font-bold font-[var(--font-mono)] rounded-[2px] transition-colors duration-150 ${
                      settings.defaultSimSpeed === spd
                        ? 'bg-[#00FF87] text-[#0A0C0E]'
                        : 'text-[#7A8591] hover:text-[#F4F6F8]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                Sound Effects
              </p>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className="broadcast-rail-hover w-full py-2.5 px-4 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#37404A] text-xs font-semibold text-[#F4F6F8] inline-flex items-center justify-center gap-2 transition-colors duration-150"
              >
                {settings.muted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-400" />
                    Sound Muted — Click to Enable
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-[#00FF87]" />
                    Audio On — Click to Mute
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-[#262C33] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCareerSlots();
              }}
              className="broadcast-rail-hover inline-flex items-center gap-2 px-4 py-2 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#37404A] text-[#F4F6F8] text-xs font-semibold transition-colors duration-150"
            >
              <Layers className="w-4 h-4 text-[#00FF87]" />
              Switch Career Slot
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
            >
              Save &amp; Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
