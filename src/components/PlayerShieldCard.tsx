import React from 'react';
import { PlayerCard, Position, RarityTier, RoleAffinity } from '../types/game';
import { BarcaCrest } from './BarcaCrest';

interface PlayerShieldCardProps {
  player: PlayerCard;
  size?: 'pitch' | 'md' | 'lg';
  selected?: boolean;
  chemistryScore?: number; // 0..3 when on pitch
  slotFit?: 'exact' | 'secondary' | 'out';
  activeSlotLabel?: Position;
  effectiveOvr?: number;
  ovrBonus?: number;
  fitness?: number;
  roleAffinity?: RoleAffinity;
  onClick?: () => void;
  className?: string;
}

const RARITY_STYLES: Record<
  RarityTier,
  {
    outerBg: string;
    border: string;
    accentText: string;
    tierLabel: string;
  }
> = {
  base: {
    outerBg: 'from-[#1B263B] via-[#0F172A] to-[#0A0F1F]',
    border: 'border-[#D4AF37]/55',
    accentText: 'text-[#F3D26A]',
    tierLabel: 'FIRST TEAM',
  },
  lamasia: {
    outerBg: 'from-[#063B3A] via-[#0A2538] to-[#071124]',
    border: 'border-[#34D399]/60',
    accentText: 'text-[#6EE7B7]',
    tierLabel: 'LA MASIA',
  },
  ucl: {
    outerBg: 'from-[#004D98] via-[#0B1E49] to-[#090F26]',
    border: 'border-[#22D3EE]/70',
    accentText: 'text-[#67E8F9]',
    tierLabel: 'UCL SPECIAL',
  },
  legend: {
    outerBg: 'from-[#423212] via-[#241B0B] to-[#0E0B05]',
    border: 'border-[#F5D061]/85',
    accentText: 'text-[#FDE68A]',
    tierLabel: 'BARÇA ICON',
  },
};

export const PlayerShieldCard: React.FC<PlayerShieldCardProps> = ({
  player,
  size = 'md',
  selected = false,
  chemistryScore,
  slotFit,
  activeSlotLabel,
  effectiveOvr,
  ovrBonus = 0,
  fitness,
  roleAffinity,
  onClick,
  className = '',
}) => {
  const style = RARITY_STYLES[player.rarity];
  const displayOvr = effectiveOvr ?? player.ovr + ovrBonus;

  if (size === 'pitch') {
    const chemColor =
      chemistryScore === 3
        ? 'text-emerald-400'
        : chemistryScore === 2
        ? 'text-amber-300'
        : 'text-rose-400';

    const fitBarColor =
      typeof fitness === 'number'
        ? fitness >= 78
          ? 'bg-emerald-400'
          : fitness >= 58
          ? 'bg-amber-400'
          : 'bg-rose-500'
        : 'bg-emerald-400';

    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${player.name}, ${player.position}, Rating ${displayOvr}`}
        className={`group relative flex flex-col items-center justify-between w-[96px] sm:w-[106px] px-2 pt-1.5 pb-1.5 rounded-t-xl rounded-b-[20px] bg-gradient-to-b ${style.outerBg} border ${
          selected
            ? 'border-cyan-300 ring-2 ring-cyan-400/70 scale-105'
            : `${style.border} hover:border-white/60 hover:-translate-y-0.5`
        } shadow-lg shadow-black/60 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${className}`}
      >
        {/* Top Row: OVR + Pos + Crest + Flag */}
        <div className="w-full flex items-start justify-between gap-1">
          <div className="flex flex-col items-start leading-none">
            <span className={`font-[var(--font-display)] text-xl font-bold tabular-nums leading-none ${style.accentText}`}>
              {displayOvr}
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-slate-200 mt-0.5">
              {activeSlotLabel && slotFit !== 'exact' ? (
                <span className={slotFit === 'out' ? 'text-rose-400' : 'text-amber-300'}>
                  {player.position}→{activeSlotLabel}
                </span>
              ) : (
                player.position
              )}
            </span>
          </div>

          <div className="flex flex-col items-end gap-0.5">
            <BarcaCrest className="w-4 h-4" />
            <span className="text-xs leading-none" aria-hidden="true">
              {player.nationalityFlag}
            </span>
          </div>
        </div>

        {/* Jersey / FC IQ Role Center */}
        <div className="my-0.5 flex flex-col items-center justify-center leading-none">
          <span className="font-[var(--font-display)] text-sm font-bold tracking-tight text-white/30 select-none">
            #{player.shirtNumber}
          </span>
          {roleAffinity && roleAffinity !== 'Base' && (
            <span
              className={`text-[9px] font-[var(--font-mono)] font-bold ${
                roleAffinity === 'Role++' ? 'text-cyan-300' : 'text-emerald-300'
              }`}
            >
              {roleAffinity}
            </span>
          )}
        </div>

        {/* Name */}
        <div className="w-full border-t border-white/10 pt-1 text-center">
          <p className="text-[11px] font-semibold text-white truncate leading-tight">
            {player.shortName}
          </p>
        </div>

        {/* Compact 6-Stat Mini Grid (MADFUT) */}
        <div className="w-full grid grid-cols-3 gap-x-1 gap-y-0.5 mt-1 text-[9px] font-[var(--font-mono)] tabular-nums text-slate-300 leading-none">
          <span>
            <b className="text-slate-400 font-normal">P</b> {player.stats.pac}
          </span>
          <span>
            <b className="text-slate-400 font-normal">S</b> {player.stats.sho}
          </span>
          <span>
            <b className="text-slate-400 font-normal">A</b> {player.stats.pas}
          </span>
          <span>
            <b className="text-slate-400 font-normal">D</b> {player.stats.dri}
          </span>
          <span>
            <b className="text-slate-400 font-normal">F</b> {player.stats.def}
          </span>
          <span>
            <b className="text-slate-400 font-normal">Y</b> {player.stats.phy}
          </span>
        </div>

        {/* Chemistry & Persistent Fitness Footer */}
        {typeof chemistryScore === 'number' && (
          <div className="w-full mt-1 pt-0.5 border-t border-white/10 space-y-0.5">
            <div className="flex items-center justify-between text-[8px] font-[var(--font-mono)] tabular-nums px-0.5">
              <span className={chemColor}>CH {chemistryScore}/3</span>
              {typeof fitness === 'number' && (
                <span className="text-slate-300">FIT {Math.round(fitness)}%</span>
              )}
            </div>
            {typeof fitness === 'number' && (
              <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full ${fitBarColor}`} style={{ width: `${Math.round(fitness)}%` }} />
              </div>
            )}
          </div>
        )}
      </button>
    );
  }

  const isLarge = size === 'lg';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative flex flex-col justify-between ${
        isLarge ? 'w-56 p-4 rounded-t-2xl rounded-b-[32px]' : 'w-44 p-3 rounded-t-xl rounded-b-[26px]'
      } bg-gradient-to-b ${style.outerBg} border ${
        selected ? 'border-cyan-300 ring-2 ring-cyan-400/70' : style.border
      } shadow-xl shadow-black/50 transition-transform duration-150 ${
        onClick ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400' : ''
      } ${className}`}
    >
      {/* Top Tier Label */}
      <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-300/80 mb-1.5">
        <span className={style.accentText}>{style.tierLabel}</span>
        <span className="font-[var(--font-mono)] tabular-nums text-slate-400">#{player.shirtNumber}</span>
      </div>

      {/* Header: Rating / Pos + Crest / Flag */}
      <div className="flex items-start justify-between">
        <div className="flex flex-col leading-none">
          <span
            className={`font-[var(--font-display)] font-extrabold tabular-nums ${
              isLarge ? 'text-5xl' : 'text-4xl'
            } ${style.accentText}`}
          >
            {displayOvr}
          </span>
          <span className={`font-[var(--font-display)] font-bold tracking-wide text-white ${isLarge ? 'text-lg' : 'text-base'}`}>
            {player.position}
          </span>
        </div>

        <div className="flex flex-col items-center gap-1.5 pt-1">
          <BarcaCrest className={isLarge ? 'w-8 h-8' : 'w-7 h-7'} />
          <span className={isLarge ? 'text-xl leading-none' : 'text-lg leading-none'} title={player.nationCode}>
            {player.nationalityFlag}
          </span>
        </div>
      </div>

      {/* Name Centerpiece */}
      <div className="my-2 py-2 flex items-center justify-center border-y border-white/10">
        <span className={`font-[var(--font-display)] font-extrabold tracking-tight text-white/90 text-center leading-tight ${isLarge ? 'text-lg' : 'text-base'}`}>
          {player.name}
        </span>
      </div>

      {/* 6 Key Stats (PAC, SHO, PAS, DRI, DEF, PHY) */}
      <div className={`grid grid-cols-2 gap-x-3 gap-y-1 font-[var(--font-mono)] tabular-nums ${isLarge ? 'text-xs' : 'text-[11px]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">PAC</span>
          <span className="font-bold text-white">{player.stats.pac}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">DRI</span>
          <span className="font-bold text-white">{player.stats.dri}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">SHO</span>
          <span className="font-bold text-white">{player.stats.sho}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">DEF</span>
          <span className="font-bold text-white">{player.stats.def}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">PAS</span>
          <span className="font-bold text-white">{player.stats.pas}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">PHY</span>
          <span className="font-bold text-white">{player.stats.phy}</span>
        </div>
      </div>

      {/* Secondary Positions & Market Value */}
      <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate">
          {player.secondaryPositions.length > 0 ? `Alt: ${player.secondaryPositions.join('/')}` : 'Natural Role'}
        </span>
        <span className="font-[var(--font-mono)] tabular-nums text-slate-200 font-semibold">
          €{player.marketValueM}M
        </span>
      </div>
    </div>
  );
};
