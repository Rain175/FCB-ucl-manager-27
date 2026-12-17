import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ShieldCheck, Sparkles, Sliders, Cpu } from 'lucide-react';
import { MATCHDAY_BOOSTS } from '../data/players';
import {
  FORMATIONS,
  getEffectivePlayerOvr,
  getPositionFit,
  getRoleAffinity,
} from '../utils/chemistry';
import { PlayerShieldCard } from './PlayerShieldCard';

const MENTALITY_OPTIONS = [
  {
    id: 'tiki-taka',
    title: 'Tiki-Taka Possession',
    summary: 'High short-passing triangles control midfield tempo and preserve stamina.',
    modifiers: '+9% Possession · +1.5 ATT · +0.5 DEF',
  },
  {
    id: 'gegenpress',
    title: 'Gegenpress High Line',
    summary: 'Aggressive counter-pressing creates high xG chances at higher stamina cost.',
    modifiers: '+3.2 ATT · Fast Transitions · -1.4 DEF',
  },
  {
    id: 'park-the-bus',
    title: 'Park the Bus',
    summary: 'Compact two-bank low block built to protect an aggregate lead away from home.',
    modifiers: '+4.2 DEF · Counter Focus · -2.0 ATT',
  },
];

const POSITION_FILTERS = [
  'ALL',
  'GK',
  'LB',
  'CB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'ST',
  'RW',
];

export const SquadBuilder = ({
  isPlayerCareer = false,
  proPlayerId,
  proMatchSelection,
  proProfile,
  clubRoster,
  startingXI,
  startingXIIds,
  formationId,
  slotRoles,
  progression,
  metrics,
  mentality,
  activeBoostIds,
  onSwapSlotWithPlayer,
  onSwapPitchSlots,
  onChangeFormation,
  onChangeSlotRole,
  onChangeMentality,
  onToggleBoost,
  onGoToMatchday,
}) => {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [drawerTab, setDrawerTab] = useState('bench');
  const [posFilter, setPosFilter] = useState('ALL');

  const formation = FORMATIONS[formationId] ?? FORMATIONS['4-3-3-holding'];

  const activeBoosts = useMemo(
    () => MATCHDAY_BOOSTS.filter((b) => activeBoostIds.includes(b.id)),
    [activeBoostIds]
  );

  const reserves = useMemo(() => {
    const nonStarters = clubRoster.filter((p) => !startingXIIds.includes(p.id));
    const filtered =
      posFilter === 'ALL'
        ? nonStarters
        : nonStarters.filter(
            (p) => p.position === posFilter || p.secondaryPositions.includes(posFilter)
          );

    if (selectedSlot !== null && !isPlayerCareer) {
      const slot = formation.slots[selectedSlot];
      return [...filtered].sort((a, b) => {
        const fitRank = { exact: 0, secondary: 1, out: 2 };
        const diff = fitRank[getPositionFit(a, slot)] - fitRank[getPositionFit(b, slot)];
        if (diff !== 0) return diff;
        const aOvr = a.ovr + (progression[a.id]?.ovrBonus ?? 0);
        const bOvr = b.ovr + (progression[b.id]?.ovrBonus ?? 0);
        return bOvr - aOvr;
      });
    }
    return [...filtered].sort((a, b) => {
      if (isPlayerCareer && proPlayerId) {
        if (a.id === proPlayerId) return -1;
        if (b.id === proPlayerId) return 1;
      }
      return b.ovr + (progression[b.id]?.ovrBonus ?? 0) - (a.ovr + (progression[a.id]?.ovrBonus ?? 0));
    });
  }, [clubRoster, startingXIIds, posFilter, selectedSlot, formation, progression, isPlayerCareer, proPlayerId]);

  const handlePitchCardClick = (slotIndex) => {
    if (isPlayerCareer) return;
    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }
    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }
    onSwapPitchSlots(selectedSlot, slotIndex);
    setSelectedSlot(null);
  };

  const selectedSlotInfo = selectedSlot !== null ? formation.slots[selectedSlot] : null;
  const selectedSlotPlayer = selectedSlot !== null ? startingXI[selectedSlot] : null;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
      {/* Section Header + Formation Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isPlayerCareer ? 'Barcelona First-Team Standing & XI' : 'Squad Builder & FC IQ Tactics'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {formation.name} · {formation.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <div>
            <span className="text-slate-400 mr-1.5">ATT</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-white">{metrics.attOvr}</strong>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">MID</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-white">{metrics.midOvr}</strong>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">DEF</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-white">{metrics.defOvr}</strong>
          </div>
          <span className="text-slate-600" aria-hidden="true">|</span>
          <div>
            <span className="text-slate-400 mr-1.5">FC IQ</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-emerald-400">
              +{metrics.fcIqBonusTotal}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Team OVR</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-cyan-300 text-base">
              {metrics.teamOvr}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Chem</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#F3D26A] text-base">
              {metrics.totalChemistry}/33
            </strong>
          </div>
        </div>
      </div>

      {/* Player Career Selection Notice OR Formation Switcher */}
      {isPlayerCareer ? (
        <div className="mb-4 rounded-xl border border-cyan-400/35 bg-[#0A1628] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div>
            <span className="font-semibold text-white">Coach&apos;s Selection for Next Fixture: </span>
            <span
              className={`font-semibold ${
                proMatchSelection === 'STARTER'
                  ? 'text-emerald-400'
                  : proMatchSelection === 'BENCH_SUB'
                  ? 'text-cyan-300'
                  : 'text-amber-300'
              }`}
            >
              {proMatchSelection === 'STARTER'
                ? 'Starting XI'
                : proMatchSelection === 'BENCH_SUB'
                ? 'Bench (60\' Cameo Sub)'
                : 'Reserves'}
            </span>
          </div>
          <span className="text-xs text-slate-300 font-[var(--font-mono)]">
            Trust {proProfile?.jobSecurity ?? 46}% ({proProfile?.squadStatus ?? 'Prospect'}) · 80%+ locks Starting XI
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {Object.keys(FORMATIONS).map((fId) => {
              const f = FORMATIONS[fId];
              const active = formationId === fId;
              return (
                <button
                  key={fId}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(null);
                    onChangeFormation(fId);
                  }}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#004D98] text-white border border-cyan-400/50'
                      : 'bg-[#0F172A] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  {f.shortLabel}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            Click a player on the pitch to swap or tune their FC IQ Role
          </p>
        </div>
      )}

      {/* Tactical Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Interactive Pitch */}
        <div className="lg:col-span-7 relative rounded-xl border border-white/10 bg-[#0B1426] overflow-hidden shadow-xl">
          <div className="relative w-full min-h-[650px] sm:min-h-[700px] bg-[radial-gradient(ellipse_at_top,#0F2942_0%,#091428_55%,#070C1A_100%)]">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <rect x="4" y="4" width="92" height="92" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.35" />
              <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(255,255,255,0.12)" strokeWidth="0.35" />
              <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.35" />
              <circle cx="50" cy="50" r="0.6" fill="rgba(255,255,255,0.22)" />
              <rect x="26" y="4" width="48" height="15" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.35" />
              <rect x="26" y="81" width="48" height="15" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.35" />

              {metrics.links.map((link) => {
                const slotA = formation.slots[link.from];
                const slotB = formation.slots[link.to];
                if (!slotA || !slotB) return null;
                const strokeColor =
                  link.level === 'green'
                    ? '#10B981'
                    : link.level === 'yellow'
                    ? '#F59E0B'
                    : '#F43F5E';

                return (
                  <line
                    key={`${link.from}-${link.to}`}
                    x1={slotA.x}
                    y1={slotA.y}
                    x2={slotB.x}
                    y2={slotB.y}
                    stroke={strokeColor}
                    strokeWidth="0.65"
                    strokeOpacity="0.72"
                    strokeDasharray={link.level === 'red' ? '1.4 1' : undefined}
                  />
                );
              })}
            </svg>

            {formation.slots.map((slot, idx) => {
              const player = startingXI[idx];
              if (!player) return null;

              const fit = getPositionFit(player, slot);
              const prog = progression[player.id];
              const assignedRole = slotRoles[idx] ?? slot.defaultRole;
              const roleAffinity = getRoleAffinity(player, slot, assignedRole);
              const effOvr = getEffectivePlayerOvr(player, slot, activeBoosts, prog, assignedRole);
              const isProCard = isPlayerCareer && player.id === proPlayerId;

              return (
                <div
                  key={slot.slotIndex}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute z-10"
                >
                  <PlayerShieldCard
                    player={player}
                    size="pitch"
                    selected={selectedSlot === idx || isProCard}
                    chemistryScore={metrics.slotChemistry[idx]}
                    slotFit={fit}
                    activeSlotLabel={slot.label}
                    effectiveOvr={effOvr}
                    ovrBonus={prog?.ovrBonus ?? 0}
                    fitness={prog?.fitness ?? 95}
                    roleAffinity={roleAffinity}
                    onClick={isPlayerCareer ? undefined : () => handlePitchCardClick(idx)}
                  />
                </div>
              );
            })}
          </div>

          <div className="px-4 py-2.5 bg-[#0A1022] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span>Link Key:</span>
              <span className="text-emerald-400 font-medium">Green · Strong</span>
              <span className="text-amber-300 font-medium">Yellow · Partial</span>
              <span className="text-rose-400 font-medium">Dashed Red · Out of Pos</span>
            </div>
            {selectedSlotInfo && selectedSlotPlayer ? (
              <span className="text-cyan-300 font-medium">
                Selected: {selectedSlotPlayer.shortName} ({selectedSlotInfo.label} · {slotRoles[selectedSlot]})
              </span>
            ) : (
              <span>Rotate fatigued starters before kickoff</span>
            )}
          </div>
        </div>

        {/* RIGHT: Bench, FC IQ Roles, Tactics & Boosts */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0F172A] flex flex-col overflow-hidden">
          <div className="grid grid-cols-4 border-b border-white/10 bg-[#0A1022] p-1 gap-1">
            <button
              type="button"
              onClick={() => setDrawerTab('bench')}
              className={`inline-flex items-center justify-center gap-1 py-2.5 px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                drawerTab === 'bench' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Bench ({reserves.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('fciq')}
              className={`inline-flex items-center justify-center gap-1 py-2.5 px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                drawerTab === 'fciq' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              FC IQ
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('tactics')}
              className={`inline-flex items-center justify-center gap-1 py-2.5 px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                drawerTab === 'tactics' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Tactics
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('boosts')}
              className={`inline-flex items-center justify-center gap-1 py-2.5 px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                drawerTab === 'boosts' ? 'bg-[#004D98] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Boosts ({activeBoostIds.length}/2)
            </button>
          </div>

          {drawerTab === 'bench' && (
            <div className="p-4 flex flex-col gap-3">
              {selectedSlotInfo && selectedSlotPlayer ? (
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#004D98]/25 border border-cyan-400/35 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      Swap {selectedSlotPlayer.shortName} ({selectedSlotInfo.label})
                    </p>
                    <p className="text-slate-300 mt-0.5">
                      Sorted by positional fit & effective rating
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(null)}
                    className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white font-medium whitespace-nowrap shrink-0"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {isPlayerCareer
                    ? 'Reserves & matchday substitutes selected by the head coach.'
                    : 'Click any starter on the pitch first, then swap with a fresh reserve player below.'}
                </p>
              )}

              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {POSITION_FILTERS.map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosFilter(pos)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded whitespace-nowrap shrink-0 transition-colors ${
                      posFilter === pos
                        ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white bg-white/5 border border-transparent'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="max-h-[470px] overflow-y-auto pr-1 divide-y divide-white/5">
                {reserves.map((player) => {
                  const fit = selectedSlotInfo ? getPositionFit(player, selectedSlotInfo) : null;
                  const prog = progression[player.id];
                  const dispOvr = player.ovr + (prog?.ovrBonus ?? 0);
                  const fitPct = prog?.fitness ?? 95;
                  const sharp = prog?.sharpness ?? 75;
                  const injuredLeft = prog?.injuredMatchesLeft ?? 0;
                  const rarityColor =
                    player.rarity === 'legend'
                      ? 'text-[#FDE68A]'
                      : player.rarity === 'ucl'
                      ? 'text-cyan-300'
                      : player.rarity === 'lamasia'
                      ? 'text-emerald-300'
                      : 'text-[#F3D26A]';

                  return (
                    <div key={player.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-11 rounded-md bg-[#0A1022] border border-white/10 flex flex-col items-center justify-center shrink-0">
                          <span className={`font-[var(--font-display)] text-lg font-bold tabular-nums leading-none ${rarityColor}`}>
                            {dispOvr}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-300">
                            {player.position}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            <span className="mr-1.5" aria-hidden="true">{player.nationalityFlag}</span>
                            {player.name}
                            {isPlayerCareer && player.id === proPlayerId && (
                              <span className="ml-2 text-[10px] font-[var(--font-mono)] font-bold text-cyan-300">
                                YOU
                              </span>
                            )}
                            {injuredLeft > 0 && (
                              <span className="ml-2 text-[10px] font-[var(--font-mono)] font-bold text-rose-400">
                                INJURED · {injuredLeft}M
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-400 font-[var(--font-mono)] tabular-nums truncate">
                            FIT {fitPct}% · SHP {sharp} · PAC {player.stats.pac} · PAS {player.stats.pas}
                          </p>
                          {fit && (
                            <p
                              className={`text-[11px] font-medium mt-0.5 ${
                                fit === 'exact'
                                  ? 'text-emerald-400'
                                  : fit === 'secondary'
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              {fit === 'exact'
                                ? 'Natural Position Match'
                                : fit === 'secondary'
                                ? 'Secondary Role Fit (-2 OVR)'
                                : 'Out of Position (-7 OVR)'}
                            </p>
                          )}
                        </div>
                      </div>

                      {!isPlayerCareer && (
                        <button
                          type="button"
                          disabled={selectedSlot === null || injuredLeft > 0}
                          onClick={() => {
                            if (selectedSlot !== null && injuredLeft <= 0) {
                              onSwapSlotWithPlayer(selectedSlot, player.id);
                              setSelectedSlot(null);
                            }
                          }}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                            injuredLeft > 0
                              ? 'bg-rose-950/50 text-rose-400 cursor-not-allowed'
                              : selectedSlot !== null
                              ? 'bg-[#004D98] hover:bg-[#005BB5] text-white'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {injuredLeft > 0 ? 'Injured' : selectedSlot !== null ? 'Swap In' : 'Pick Slot'}
                        </button>
                      )}
                    </div>
                  );
                })}
                {reserves.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400">
                    No reserve players match this position filter.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* EA FC 27 FC IQ PLAYER ROLES TAB */}
          {drawerTab === 'fciq' && (
            <div className="p-4 flex flex-col gap-3 max-h-[560px] overflow-y-auto">
              <p className="text-xs text-slate-400">
                Assign EA FC 27 <strong className="text-white">FC IQ Roles</strong> to each slot. Matching a player’s natural <strong className="text-cyan-300">Role++</strong> boosts live match effectiveness and OVR.
              </p>

              <div className="divide-y divide-white/5">
                {formation.slots.map((slot, idx) => {
                  const player = startingXI[idx];
                  if (!player) return null;
                  const currentRole = slotRoles[idx] ?? slot.defaultRole;
                  const affinity = getRoleAffinity(player, slot, currentRole);

                  return (
                    <div key={slot.slotIndex} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          <span className="font-[var(--font-mono)] text-slate-400 mr-1.5">{slot.label}</span>
                          {player.shortName}
                        </p>
                        <p
                          className={`text-[11px] font-[var(--font-mono)] mt-0.5 ${
                            affinity === 'Role++'
                              ? 'text-cyan-300'
                              : affinity === 'Role+'
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {affinity} Focus
                        </p>
                      </div>

                      <select
                        value={currentRole}
                        disabled={isPlayerCareer}
                        onChange={(e) => onChangeSlotRole(idx, e.target.value)}
                        aria-label={`FC IQ Role for ${player.shortName}`}
                        className="bg-[#0A1022] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        {slot.availableRoles.map((roleOpt) => {
                          const optAff = getRoleAffinity(player, slot, roleOpt);
                          return (
                            <option key={roleOpt} value={roleOpt}>
                              {roleOpt} ({optAff})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {drawerTab === 'tactics' && (
            <div className="p-4 flex flex-col gap-3">
              <p className="text-xs text-slate-400">
                {isPlayerCareer
                  ? 'Head coach tactical setup for Barcelona’s upcoming matchday.'
                  : 'Choose Barcelona’s tactical identity. Changes affect possession share, chance creation, and defensive solidity during Matchday.'}
              </p>

              <div className="flex flex-col gap-2.5">
                {MENTALITY_OPTIONS.map((opt) => {
                  const active = mentality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isPlayerCareer}
                      onClick={() => onChangeMentality(opt.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#004D98]/25 border-cyan-400/60'
                          : 'bg-[#0A1022] border-white/10 hover:border-white/25'
                      } ${isPlayerCareer ? 'cursor-default' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{opt.title}</span>
                        {active && <span className="text-xs font-semibold text-cyan-300">Active</span>}
                      </div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{opt.summary}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-slate-400 mt-2">
                        {opt.modifiers}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {drawerTab === 'boosts' && (
            <div className="p-4 flex flex-col gap-3">
              <p className="text-xs text-slate-400">
                {isPlayerCareer
                  ? 'Equipped matchday squad boosts.'
                  : <>Equip up to <strong className="text-white">2 Matchday Boost cards</strong> before kickoff to sharpen team chemistry or key attributes.</>}
              </p>

              <div className="flex flex-col gap-2.5">
                {MATCHDAY_BOOSTS.map((boost) => {
                  const isEquipped = activeBoostIds.includes(boost.id);
                  const maxReached = !isEquipped && activeBoostIds.length >= 2;
                  return (
                    <button
                      key={boost.id}
                      type="button"
                      disabled={isPlayerCareer || maxReached}
                      onClick={() => onToggleBoost(boost.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        isEquipped
                          ? 'bg-[#A50044]/25 border-[#D4AF37]/70'
                          : maxReached
                          ? 'bg-[#0A1022]/50 border-white/5 opacity-55 cursor-not-allowed'
                          : 'bg-[#0A1022] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{boost.name}</span>
                        <span className="font-[var(--font-mono)] text-xs font-semibold text-[#F3D26A]">
                          {boost.effectLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{boost.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1.5">
                        {isEquipped
                          ? isPlayerCareer
                            ? 'Active for next match'
                            : 'Equipped for next match · Click to remove'
                          : isPlayerCareer
                          ? 'Not equipped'
                          : 'Click to equip'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-auto p-4 border-t border-white/10 bg-[#0A1022] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{formation.shortLabel} · FC IQ +{metrics.fcIqBonusTotal}</span>
            </div>
            <button
              type="button"
              onClick={onGoToMatchday}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#A50044] hover:bg-[#C20050] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Proceed to Matchday
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
