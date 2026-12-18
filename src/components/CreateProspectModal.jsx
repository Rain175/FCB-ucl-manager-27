import React, { useMemo, useState } from 'react';
import { Plus, Minus, ArrowRight, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-prospect-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl border border-[#262C33] bg-[#161A1E] telemetry-frame overflow-hidden my-auto"
      >
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
              LA MASIA ACADEMY // PROSPECT INTAKE
            </p>
            <h2
              id="create-prospect-title"
              className="font-[var(--font-display)] text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
            >
              Create Your La Masia Prospect
            </h2>
            <p className="text-xs text-[#7A8591] mt-1">
              2026/27 Season · Start July 1 as a 17-year-old Barça academy graduate
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel prospect creation"
              className="p-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A] transition-colors duration-150"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Form Controls */}
          <div className="lg:col-span-8 space-y-5">
            {/* Identity Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  maxLength={14}
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm text-[#F4F6F8] focus-visible:outline-none focus-visible:border-[#00FF87]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  maxLength={16}
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm text-[#F4F6F8] focus-visible:outline-none focus-visible:border-[#00FF87]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-1">
                    Shirt #
                  </label>
                  <select
                    value={shirtNumber}
                    onChange={(e) => setShirtNumber(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm font-[var(--font-mono)] text-[#F4F6F8] focus-visible:outline-none focus-visible:border-[#00FF87]"
                  >
                    {availableNumbers.map((num) => (
                      <option key={num} value={num}>
                        #{num}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-1">
                    Nation
                  </label>
                  <select
                    value={nationCode}
                    onChange={(e) => setNationCode(e.target.value)}
                    className="w-full px-2 py-2 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm text-[#F4F6F8] focus-visible:outline-none focus-visible:border-[#00FF87]"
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
              <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591] mb-2">
                Primary Position
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {PRO_POSITIONS.map((pos) => {
                  const active = position === pos;
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => handlePositionSelect(pos)}
                      className={`py-2 rounded-[2px] text-xs font-[var(--font-mono)] font-bold transition-colors duration-150 ${
                        active
                          ? 'bg-[#00FF87] text-[#0A0C0E] border border-[#00FF87]'
                          : 'bg-[#111418] text-[#7A8591] hover:text-[#F4F6F8] border border-[#262C33]'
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
                <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                  Playstyle Archetype
                </p>
                <span className="text-xs font-[var(--font-mono)] font-semibold text-[#00FF87]">
                  {selectedArchetype.name}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRO_ARCHETYPES.map((arch) => {
                  const active = archetypeId === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      data-active={active ? 'true' : 'false'}
                      onClick={() => setArchetypeId(arch.id)}
                      className={`broadcast-rail-hover text-left p-3 rounded-[2px] border transition-colors duration-150 ${
                        active
                          ? 'bg-[#00FF87]/10 border-[#00FF87]'
                          : 'bg-[#111418] border-[#262C33] hover:border-[#37404A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[var(--font-display)] text-base font-extrabold uppercase tracking-tight text-[#F4F6F8]">
                          {arch.name}
                        </span>
                        <span className="text-[10px] font-[var(--font-mono)] text-[#7A8591]">
                          {arch.recommendedPositions.slice(0, 3).join('/')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7A8591] mt-1 leading-snug">
                        {arch.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Initial Bonus Skill Points */}
            <div className="border border-[#262C33] bg-[#111418] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-[var(--font-mono)] font-bold text-[#F4F6F8] uppercase tracking-wider">
                    Starting Bonus Skill Points
                  </h3>
                  <p className="text-[11px] text-[#7A8591]">
                    Customize your La Masia graduation boost before July 1 kickoff
                  </p>
                </div>
                <span className="skew-badge bg-[#00FF87]/15 border border-[#00FF87]/40 px-2.5 py-0.5 font-[var(--font-mono)] text-xs font-bold text-[#00FF87] tabular-nums">
                  <span className="skew-badge-inner">{remainingPoints} REM</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {STAT_LABELS.map((st) => {
                  const bonus = bonusAllocation[st.key] || 0;
                  const val = previewCard.stats[st.key];
                  return (
                    <div
                      key={st.key}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] bg-[#161A1E] border border-[#262C33]"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#F4F6F8] font-[var(--font-mono)] tabular-nums">
                          {st.label} {val}
                        </p>
                        <p className="text-[10px] text-[#7A8591]">{st.desc}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={bonus <= 0}
                          onClick={() => handleAdjustBonus(st.key, -1)}
                          className="p-1 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#37404A] disabled:opacity-30 text-[#F4F6F8]"
                          aria-label={`Decrease ${st.label}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={remainingPoints <= 0}
                          onClick={() => handleAdjustBonus(st.key, 1)}
                          className="p-1 rounded-[2px] bg-[#00FF87] hover:bg-[#33FF9F] disabled:opacity-30 text-[#0A0C0E]"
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
          <div className="lg:col-span-4 flex flex-col items-center justify-between gap-5 border border-[#262C33] bg-[#111418] telemetry-frame p-5">
            <div className="text-center">
              <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
                LA MASIA CARD PREVIEW
              </p>
              <p className="text-xs text-[#7A8591] mt-1 font-[var(--font-mono)]">
                AGE 17 · PROSPECT · €18K/WK
              </p>
            </div>

            <PlayerShieldCard player={previewCard} size="lg" />

            <div className="w-full space-y-2 text-xs text-[#F4F6F8] border-t border-[#262C33] pt-3 font-[var(--font-mono)] tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#7A8591]">Starting Status</span>
                <span className="font-semibold text-amber-400">Prospect (46% Trust)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A8591]">Starter Threshold</span>
                <span className="text-[#00FF87] font-semibold">80% Security</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-base font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors duration-150"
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
