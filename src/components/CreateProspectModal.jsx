import React, { useMemo, useState } from 'react';
import { Sparkles, Plus, Minus, ArrowRight, X } from 'lucide-react';
import { INITIAL_BARCA_SQUAD } from '../data/players';
import {
  PRO_ARCHETYPES,
  PRO_NATIONALITIES,
  PRO_POSITIONS,
  buildProPlayerCard,
} from '../utils/playerCareer';
import { PlayerShieldCard } from './PlayerShieldCard';

const STAT_LABELS = [
  { key: 'pac', label: 'PAC', desc: 'Acceleration & Sprint' },
  { key: 'sho', label: 'SHO', desc: 'Finishing & Shot Power' },
  { key: 'pas', label: 'PAS', desc: 'Vision & Short Passing' },
  { key: 'dri', label: 'DRI', desc: 'Ball Control & Agility' },
  { key: 'def', label: 'DEF', desc: 'Tackling & Positioning' },
  { key: 'phy', label: 'PHY', desc: 'Stamina & Strength' },
];

const STARTING_BONUS_POOL = 3;

export const CreateProspectModal = ({ slotId, canCancel, onCancel, onCreateProspect }) => {
  const takenNumbers = useMemo(
    () => new Set(INITIAL_BARCA_SQUAD.map((p) => p.shirtNumber)),
    []
  );
  const availableNumbers = useMemo(() => {
    const nums = [];
    for (let n = 26; n <= 49; n++) {
      if (!takenNumbers.has(n)) nums.push(n);
    }
    return nums;
  }, [takenNumbers]);

  const [firstName, setFirstName] = useState('Marc');
  const [lastName, setLastName] = useState('Casas');
  const [shirtNumber, setShirtNumber] = useState(availableNumbers[0] ?? 28);
  const [nationCode, setNationCode] = useState('ESP');
  const [position, setPosition] = useState('CM');
  const [archetypeId, setArchetypeId] = useState('technical-maestro');
  const [bonusAllocation, setBonusAllocation] = useState({
    pac: 0,
    sho: 0,
    pas: 1,
    dri: 1,
    def: 0,
    phy: 0,
  });

  const spentBonus = Object.values(bonusAllocation).reduce((a, b) => a + b, 0);
  const remainingPoints = STARTING_BONUS_POOL - spentBonus;

  const previewCard = useMemo(
    () =>
      buildProPlayerCard({
        firstName,
        lastName,
        shirtNumber,
        nationCode,
        position,
        archetypeId,
        bonusAllocation,
      }),
    [firstName, lastName, shirtNumber, nationCode, position, archetypeId, bonusAllocation]
  );

  const handlePositionSelect = (pos) => {
    setPosition(pos);
    const matchingArch = PRO_ARCHETYPES.find((a) => a.recommendedPositions.includes(pos));
    if (matchingArch) {
      setArchetypeId(matchingArch.id);
    }
  };

  const handleAdjustBonus = (statKey, delta) => {
    setBonusAllocation((prev) => {
      const current = prev[statKey] || 0;
      if (delta > 0 && remainingPoints <= 0) return prev;
      if (delta < 0 && current <= 0) return prev;
      return {
        ...prev,
        [statKey]: current + delta,
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreateProspect({
      slotId,
      firstName: firstName.trim() || 'Marc',
      lastName: lastName.trim() || 'Casas',
      shirtNumber,
      nationCode,
      position,
      archetypeId,
      bonusAllocation,
      unspentBonusPoints: remainingPoints,
    });
  };

  const selectedArchetype =
    PRO_ARCHETYPES.find((a) => a.id === archetypeId) ?? PRO_ARCHETYPES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/90 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-prospect-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0A1022] shadow-2xl overflow-hidden my-auto"
      >
        <div className="px-6 py-4 bg-[#070B19] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <div>
              <h2
                id="create-prospect-title"
                className="font-[var(--font-display)] text-2xl font-extrabold text-white leading-none"
              >
                Create Your La Masia Prospect
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                2026/27 Season · Start July 1 as a 17-year-old Barça academy graduate
              </p>
            </div>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel prospect creation"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Form Controls */}
          <div className="lg:col-span-8 space-y-5">
            {/* Identity Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  maxLength={14}
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B19] border border-white/15 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  maxLength={16}
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B19] border border-white/15 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Shirt #
                  </label>
                  <select
                    value={shirtNumber}
                    onChange={(e) => setShirtNumber(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#070B19] border border-white/15 text-sm font-[var(--font-mono)] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {availableNumbers.map((num) => (
                      <option key={num} value={num}>
                        #{num}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nation
                  </label>
                  <select
                    value={nationCode}
                    onChange={(e) => setNationCode(e.target.value)}
                    className="w-full px-2 py-2 rounded-lg bg-[#070B19] border border-white/15 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {PRO_NATIONALITIES.map((n) => (
                      <option key={n.code} value={n.code}>
                        {n.flag} {n.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Position Picker */}
            <div>
              <p className="text-xs font-semibold text-slate-300 mb-2">Primary Position</p>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {PRO_POSITIONS.map((pos) => {
                  const active = position === pos;
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => handlePositionSelect(pos)}
                      className={`py-2 rounded-lg text-xs font-[var(--font-mono)] font-bold transition-colors ${
                        active
                          ? 'bg-[#004D98] text-white border border-cyan-400/70'
                          : 'bg-[#070B19] text-slate-400 hover:text-white border border-white/10'
                      }`}
                    >
                      {pos}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Archetype Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-300">Playstyle Archetype</p>
                <span className="text-xs text-emerald-300">{selectedArchetype.name}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRO_ARCHETYPES.map((arch) => {
                  const active = archetypeId === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => setArchetypeId(arch.id)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#004D98]/30 border-cyan-400/60'
                          : 'bg-[#070B19] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{arch.name}</span>
                        <span className="text-[10px] font-[var(--font-mono)] text-slate-400">
                          {arch.recommendedPositions.slice(0, 3).join('/')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {arch.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Initial Bonus Skill Points */}
            <div className="rounded-xl border border-white/10 bg-[#070B19] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                    Starting Bonus Skill Points
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Customize your La Masia graduation boost before July 1 kickoff
                  </p>
                </div>
                <span className="font-[var(--font-mono)] text-xs font-bold text-cyan-300 tabular-nums">
                  {remainingPoints} Remaining
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {STAT_LABELS.map((st) => {
                  const bonus = bonusAllocation[st.key] || 0;
                  const val = previewCard.stats[st.key];
                  return (
                    <div
                      key={st.key}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A] border border-white/10"
                    >
                      <div>
                        <p className="text-xs font-bold text-white font-[var(--font-mono)]">
                          {st.label} {val}
                        </p>
                        <p className="text-[10px] text-slate-400">{st.desc}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={bonus <= 0}
                          onClick={() => handleAdjustBonus(st.key, -1)}
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200"
                          aria-label={`Decrease ${st.label}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={remainingPoints <= 0}
                          onClick={() => handleAdjustBonus(st.key, 1)}
                          className="p-1 rounded bg-[#004D98] hover:bg-[#005BB5] disabled:opacity-30 text-white"
                          aria-label={`Increase ${st.label}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Shield Card Preview */}
          <div className="lg:col-span-4 flex flex-col items-center justify-between gap-5 rounded-xl border border-white/10 bg-[#070B19] p-5">
            <div className="text-center">
              <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-emerald-300">
                La Masia Card Preview
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Age 17 · Prospect Status · €18K/wk
              </p>
            </div>

            <PlayerShieldCard player={previewCard} size="lg" />

            <div className="w-full space-y-2 text-xs text-slate-300 border-t border-white/10 pt-3">
              <div className="flex justify-between">
                <span className="text-slate-400">Starting Status</span>
                <span className="font-semibold text-amber-300">Prospect (46% Trust)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Starter Threshold</span>
                <span className="font-[var(--font-mono)] text-emerald-400">80% Security</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-lg bg-[#A50044] hover:bg-[#C20050] border border-[#D4AF37]/50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              Sign First-Team Contract
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
