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
    modifiers: '+9% Possession · +1.0 ATT · +0.5 DEF',
  },
  {
    id: 'gegenpress',
    title: 'Gegenpress High Line',
    summary: 'Aggressive counter-pressing creates high xG chances at higher stamina cost.',
    modifiers: '+2.3 ATT · Fast Transitions · -2.1 DEF',
  },
  {
    id: 'park-the-bus',
    title: 'Park the Bus',
    summary: 'Compact two-bank low block built to protect an aggregate lead away from home.',
    modifiers: '+3.6 DEF · Counter Focus · -2.4 ATT',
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
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      {/* Broadcast Header & Telemetry Strip */}
      <div className="border-b border-[#262C33] pb-4 mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.18em] text-[#00FF87]">
            Tactical Control Room
          </p>
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-1">
            {isPlayerCareer ? 'Barcelona First-Team Standing & XI' : 'Squad Builder & FC IQ Tactics'}
          </h1>
          <p className="text-xs sm:text-sm text-[#7A8591] mt-1">
            {formation.name} · {formation.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-[#161A1E] border border-[#262C33] px-4 py-2.5 text-xs">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">ATT</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-sm">{metrics.attOvr}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">MID</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-sm">{metrics.midOvr}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">DEF</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-sm">{metrics.defOvr}</strong>
          </div>
          <span className="text-[#262C33]" aria-hidden="true">|</span>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">FC IQ</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87] text-sm">
              +{metrics.fcIqBonusTotal}
            </strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">Team OVR</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87] text-base">
              {metrics.teamOvr}
            </strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#7A8591] mr-1.5">Chem</span>
            <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-base">
              {metrics.totalChemistry}/33
            </strong>
          </div>
        </div>
      </div>

      {/* Player Career Selection Notice OR Formation Switcher */}
      {isPlayerCareer ? (
        <div className="mb-4 border border-[#262C33] bg-[#161A1E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div>
            <span className="font-semibold text-[#F4F6F8]">Coach&apos;s Selection for Next Fixture: </span>
            <span
              className={`font-bold uppercase tracking-wider font-[var(--font-mono)] ${
                proMatchSelection === 'STARTER'
                  ? 'text-[#00FF87]'
                  : proMatchSelection === 'BENCH_SUB'
                  ? 'text-[#F4F6F8]'
                  : 'text-amber-400'
              }`}
            >
              {proMatchSelection === 'STARTER'
                ? 'Starting XI'
                : proMatchSelection === 'BENCH_SUB'
                ? "Bench (60' Cameo Sub)"
                : 'Reserves'}
            </span>
          </div>
          <span className="text-xs text-[#7A8591] font-[var(--font-mono)] tabular-nums">
            Trust {proProfile?.jobSecurity ?? 46}% ({proProfile?.squadStatus ?? 'Prospect'}) · 80%+ locks Starting XI
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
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
                  className={`px-3.5 py-2 font-[var(--font-display)] text-sm font-bold uppercase tracking-wider rounded-[2px] whitespace-nowrap shrink-0 transition-colors duration-150 border ${
                    active
                      ? 'bg-[#00FF87] text-[#0A0C0E] border-[#00FF87]'
                      : 'bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] border-[#262C33]'
                  }`}
                >
                  {f.shortLabel}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
            Click pitch starter to swap or tune FC IQ Role
          </p>
        </div>
      )}

      {/* Tactical Asymmetric Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Broadcast Tactical Pitch (Shield Cards Preserved) */}
        <div className="lg:col-span-7 telemetry-frame border border-[#262C33] bg-[#161A1E] overflow-hidden">
          <div className="relative w-full min-h-[650px] sm:min-h-[700px] bg-[#0C120E] bg-[linear-gradient(to_bottom,rgba(0,255,135,0.032)_50%,transparent_50%)] bg-[length:100%_48px]">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <rect x="4" y="4" width="92" height="92" fill="none" stroke="rgba(244,246,248,0.16)" strokeWidth="0.35" />
              <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(244,246,248,0.16)" strokeWidth="0.35" />
              <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(244,246,248,0.16)" strokeWidth="0.35" />
              <circle cx="50" cy="50" r="0.6" fill="rgba(0,255,135,0.45)" />
              <rect x="26" y="4" width="48" height="15" fill="none" stroke="rgba(244,246,248,0.16)" strokeWidth="0.35" />
              <rect x="26" y="81" width="48" height="15" fill="none" stroke="rgba(244,246,248,0.16)" strokeWidth="0.35" />

              {metrics.links.map((link) => {
                const slotA = formation.slots[link.from];
                const slotB = formation.slots[link.to];
                if (!slotA || !slotB) return null;
                const strokeColor =
                  link.level === 'green'
                    ? '#00FF87'
                    : link.level === 'yellow'
                    ? '#F59E0B'
                    : '#EF4444';

                return (
                  <line
                    key={`${link.from}-${link.to}`}
                    x1={slotA.x}
                    y1={slotA.y}
                    x2={slotB.x}
                    y2={slotB.y}
                    stroke={strokeColor}
                    strokeWidth="0.6"
                    strokeOpacity="0.65"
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

          <div className="px-4 py-2.5 bg-[#111418] border-t border-[#262C33] flex flex-wrap items-center justify-between gap-3 text-[11px] font-[var(--font-mono)] text-[#7A8591]">
            <div className="flex flex-wrap items-center gap-4 uppercase tracking-wider">
              <span>Link Key:</span>
              <span className="text-[#00FF87] font-semibold">Mint · Strong</span>
              <span className="text-amber-400 font-semibold">Amber · Partial</span>
              <span className="text-rose-500 font-semibold">Dashed Red · Out of Pos</span>
            </div>
            {selectedSlotInfo && selectedSlotPlayer ? (
              <span className="text-[#00FF87] font-semibold">
                Selected: {selectedSlotPlayer.shortName} ({selectedSlotInfo.label} · {slotRoles[selectedSlot]})
              </span>
            ) : (
              <span>Rotate fatigued starters before kickoff</span>
            )}
          </div>
        </div>

        {/* RIGHT: Bench, FC IQ Roles, Tactics & Boosts */}
        <div className="lg:col-span-5 border border-[#262C33] bg-[#161A1E] flex flex-col overflow-hidden">
          <div className="grid grid-cols-4 border-b border-[#262C33] bg-[#111418]">
            <button
              type="button"
              onClick={() => setDrawerTab('bench')}
              className={`inline-flex items-center justify-center gap-1.5 py-3 px-2 font-[var(--font-display)] text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
                drawerTab === 'bench'
                  ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                  : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Bench ({reserves.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('fciq')}
              className={`inline-flex items-center justify-center gap-1.5 py-3 px-2 font-[var(--font-display)] text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
                drawerTab === 'fciq'
                  ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                  : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              FC IQ
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('tactics')}
              className={`inline-flex items-center justify-center gap-1.5 py-3 px-2 font-[var(--font-display)] text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
                drawerTab === 'tactics'
                  ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                  : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Tactics
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('boosts')}
              className={`inline-flex items-center justify-center gap-1.5 py-3 px-2 font-[var(--font-display)] text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors duration-150 ${
                drawerTab === 'boosts'
                  ? 'bg-[#161A1E] text-[#00FF87] border-[#00FF87]'
                  : 'text-[#7A8591] hover:text-[#F4F6F8] border-transparent'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Boosts ({activeBoostIds.length}/2)
            </button>
          </div>

          {drawerTab === 'bench' && (
            <div className="p-4 flex flex-col gap-3">
              {selectedSlotInfo && selectedSlotPlayer ? (
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 bg-[#111418] border border-[#00FF87]/60 text-xs">
                  <div>
                    <p className="font-semibold text-[#F4F6F8]">
                      Swap {selectedSlotPlayer.shortName} ({selectedSlotInfo.label})
                    </p>
                    <p className="text-[#7A8591] mt-0.5">
                      Sorted by positional fit & effective rating
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(null)}
                    className="px-2.5 py-1.5 rounded-[2px] border border-[#262C33] bg-[#161A1E] hover:border-[#00FF87] text-[#F4F6F8] font-semibold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 transition-colors duration-150"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#7A8591]">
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
                    className={`px-2.5 py-1 text-[11px] font-[var(--font-mono)] font-bold rounded-[2px] whitespace-nowrap shrink-0 border transition-colors duration-150 ${
                      posFilter === pos
                        ? 'bg-[#00FF87] text-[#0A0C0E] border-[#00FF87]'
                        : 'text-[#7A8591] hover:text-[#F4F6F8] bg-[#111418] border-[#262C33]'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="max-h-[470px] overflow-y-auto pr-1 divide-y divide-[#262C33]">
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
                      ? 'text-[#00FF87]'
                      : player.rarity === 'lamasia'
                      ? 'text-emerald-300'
                      : 'text-[#F4F6F8]';

                  return (
                    <div key={player.id} className="broadcast-rail-hover py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-[#1C2127]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-11 rounded-[2px] bg-[#111418] border border-[#262C33] flex flex-col items-center justify-center shrink-0">
                          <span className={`font-[var(--font-display)] text-lg font-extrabold tabular-nums leading-none ${rarityColor}`}>
                            {dispOvr}
                          </span>
                          <span className="text-[10px] font-[var(--font-mono)] font-bold text-[#7A8591]">
                            {player.position}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F4F6F8] truncate">
                            <span className="mr-1.5" aria-hidden="true">{player.nationalityFlag}</span>
                            {player.name}
                            {isPlayerCareer && player.id === proPlayerId && (
                              <span className="ml-2 skew-badge bg-[#00FF87] px-1.5 py-0.5 text-[10px] font-[var(--font-mono)] font-bold text-[#0A0C0E]">
                                <span className="skew-badge-inner">YOU</span>
                              </span>
                            )}
                            {injuredLeft > 0 && (
                              <span className="ml-2 text-[10px] font-[var(--font-mono)] font-bold text-rose-500 uppercase">
                                INJURED · {injuredLeft}M
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#7A8591] font-[var(--font-mono)] tabular-nums truncate">
                            FIT {fitPct}% · SHP {sharp} · PAC {player.stats.pac} · PAS {player.stats.pas}
                          </p>
                          {fit && (
                            <p
                              className={`text-[11px] font-medium mt-0.5 ${
                                fit === 'exact'
                                  ? 'text-[#00FF87]'
                                  : fit === 'secondary'
                                  ? 'text-amber-400'
                                  : 'text-rose-500'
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
                          className={`px-3 py-1.5 text-[11px] font-[var(--font-display)] font-bold uppercase tracking-wider rounded-[2px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                            injuredLeft > 0
                              ? 'bg-rose-950/50 border border-rose-500/40 text-rose-400 cursor-not-allowed'
                              : selectedSlot !== null
                              ? 'bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E]'
                              : 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
                          }`}
                        >
                          {injuredLeft > 0 ? 'Injured' : selectedSlot !== null ? 'Swap In' : 'Pick Slot'}
                        </button>
                      )}
                    </div>
                  );
                })}
                {reserves.length === 0 && (
                  <p className="py-8 text-center text-sm text-[#7A8591]">
                    No reserve players match this position filter.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* FC IQ PLAYER ROLES TAB */}
          {drawerTab === 'fciq' && (
            <div className="p-4 flex flex-col gap-3 max-h-[560px] overflow-y-auto">
              <p className="text-xs text-[#7A8591]">
                Assign <strong className="text-[#F4F6F8]">FC IQ Roles</strong> to each slot. Matching a player’s natural <strong className="text-[#00FF87]">Role++</strong> boosts live match effectiveness and OVR.
              </p>

              <div className="divide-y divide-[#262C33]">
                {formation.slots.map((slot, idx) => {
                  const player = startingXI[idx];
                  if (!player) return null;
                  const currentRole = slotRoles[idx] ?? slot.defaultRole;
                  const affinity = getRoleAffinity(player, slot, currentRole);

                  return (
                    <div key={slot.slotIndex} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F4F6F8] truncate">
                          <span className="font-[var(--font-mono)] text-[#7A8591] mr-1.5">{slot.label}</span>
                          {player.shortName}
                        </p>
                        <p
                          className={`text-[11px] font-[var(--font-mono)] mt-0.5 ${
                            affinity === 'Role++'
                              ? 'text-[#00FF87] font-bold'
                              : affinity === 'Role+'
                              ? 'text-[#F4F6F8]'
                              : 'text-[#7A8591]'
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
                        className="bg-[#111418] border border-[#262C33] rounded-[2px] px-2.5 py-1.5 text-xs text-[#F4F6F8] disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-[#00FF87]"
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
              <p className="text-xs text-[#7A8591]">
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
                      data-active={active}
                      onClick={() => onChangeMentality(opt.id)}
                      className={`broadcast-rail-hover text-left p-3.5 rounded-[2px] border transition-colors duration-150 ${
                        active
                          ? 'bg-[#1C2127] border-[#00FF87]'
                          : 'bg-[#111418] border-[#262C33] hover:border-[#37404A]'
                      } ${isPlayerCareer ? 'cursor-default' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[var(--font-display)] text-base font-bold uppercase tracking-wide text-[#F4F6F8]">
                          {opt.title}
                        </span>
                        {active && (
                          <span className="skew-badge bg-[#00FF87] px-2 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase text-[#0A0C0E]">
                            <span className="skew-badge-inner">ACTIVE</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#7A8591] mt-1 leading-relaxed">{opt.summary}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-[#F4F6F8] mt-2">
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
              <p className="text-xs text-[#7A8591]">
                {isPlayerCareer
                  ? 'Equipped matchday squad boosts.'
                  : <>Equip up to <strong className="text-[#F4F6F8]">2 Matchday Boost cards</strong> before kickoff to sharpen team chemistry or key attributes.</>}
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
                      data-active={isEquipped}
                      onClick={() => onToggleBoost(boost.id)}
                      className={`broadcast-rail-hover text-left p-3.5 rounded-[2px] border transition-colors duration-150 ${
                        isEquipped
                          ? 'bg-[#1C2127] border-[#00FF87]'
                          : maxReached
                          ? 'bg-[#111418]/50 border-[#262C33] opacity-55 cursor-not-allowed'
                          : 'bg-[#111418] border-[#262C33] hover:border-[#37404A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[var(--font-display)] text-base font-bold uppercase tracking-wide text-[#F4F6F8]">
                          {boost.name}
                        </span>
                        <span className="font-[var(--font-mono)] text-xs font-bold text-[#00FF87]">
                          {boost.effectLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#7A8591] mt-1">{boost.description}</p>
                      <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591] mt-1.5">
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

          <div className="mt-auto p-4 border-t border-[#262C33] bg-[#111418] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-[var(--font-mono)] text-[#7A8591]">
              <ShieldCheck className="w-4 h-4 text-[#00FF87] shrink-0" />
              <span>{formation.shortLabel} · FC IQ +{metrics.fcIqBonusTotal}</span>
            </div>
            <button
              type="button"
              onClick={onGoToMatchday}
              className="chamfer-sm px-4 py-2 font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Proceed to Matchday
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
