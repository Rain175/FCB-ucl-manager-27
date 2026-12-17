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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/85 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0A1022] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#070B19] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-cyan-300" />
            <div>
              <h2
                id="settings-modal-title"
                className="font-[var(--font-display)] text-2xl font-extrabold text-white leading-none"
              >
                Career &amp; Matchday Settings
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Tune difficulty stakes, simulation pace, and audio preferences
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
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
                  className="text-sm font-bold text-white block"
                >
                  Difficulty &amp; Stakes Level
                </label>
                <p className="text-xs text-slate-400 mt-0.5">
                  Scales rival intelligence, fatigue drain, injury risk, prize cash, and Board sack patience
                </p>
              </div>
              <div className="text-right">
                <span className={`font-[var(--font-display)] text-2xl font-extrabold tabular-nums ${diff.colorClass}`}>
                  {diff.value}/100
                </span>
                <p className={`text-xs font-semibold ${diff.colorClass}`}>{diff.tierLabel}</p>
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
              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#070B19] accent-[#22D3EE]"
            />

            {/* Quick Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DIFFICULTY_PRESETS.map((preset) => {
                const isClose = Math.abs(diff.value - preset.value) <= 5;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdateSettings({ difficulty: preset.value })}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      isClose
                        ? 'bg-[#004D98]/35 border-cyan-400/60 text-white'
                        : 'bg-[#070B19] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{preset.label}</p>
                    <p className="text-[11px] font-[var(--font-mono)] text-slate-400 tabular-nums">
                      {preset.value}/100
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Impact Breakdown */}
            <div className="rounded-xl border border-white/10 bg-[#070B19] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-[var(--font-mono)] tabular-nums">
              <div>
                <span className="text-slate-400 block font-[var(--font-sans)]">Rival Edge</span>
                <strong className={diff.oppRatingDelta > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                  {diff.oppRatingDelta >= 0 ? `+${diff.oppRatingDelta}` : diff.oppRatingDelta} OVR
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block font-[var(--font-sans)]">Key Highlights</span>
                <strong className={diff.highlightSuccessDelta < 0 ? 'text-amber-300' : 'text-emerald-400'}>
                  {diff.highlightSuccessDelta >= 0
                    ? `+${diff.highlightSuccessDelta}%`
                    : `${diff.highlightSuccessDelta}%`}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block font-[var(--font-sans)]">Stamina Drain</span>
                <strong className="text-cyan-300">{diff.staminaDrainMult}x</strong>
              </div>
              <div>
                <span className="text-slate-400 block font-[var(--font-sans)]">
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
          <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Default Matchday Clock Speed</p>
              <div className="flex items-center gap-1.5 bg-[#070B19] p-1 rounded-lg border border-white/10">
                {[1, 2, 4].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onUpdateSettings({ defaultSimSpeed: spd })}
                    className={`flex-1 py-2 text-xs font-semibold font-[var(--font-mono)] rounded-md transition-colors ${
                      settings.defaultSimSpeed === spd
                        ? 'bg-[#004D98] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Sound Effects</p>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className="w-full py-2.5 px-4 rounded-lg border border-white/10 bg-[#070B19] hover:border-white/25 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                {settings.muted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-400" />
                    Sound Muted — Click to Enable
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    Audio On — Click to Mute
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCareerSlots();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 text-xs font-semibold transition-colors"
            >
              <Layers className="w-4 h-4" />
              Switch Career Slot
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold transition-colors"
            >
              Save &amp; Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
