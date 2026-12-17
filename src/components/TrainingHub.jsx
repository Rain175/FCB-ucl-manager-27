import React from 'react';
import {
  Dumbbell,
  Flame,
  HeartPulse,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  CalendarDays,
  Wand2,
} from 'lucide-react';
import { formatShortMonthDay, getMonthTitle } from '../utils/calendar';

const TRAINING_SESSIONS = [
  {
    id: 'sharpness',
    title: 'Sharpness & Finishing Drills',
    subtitle: 'High-intensity small-sided finishing and final-third patterns.',
    effects: '+3 Sharpness · +3 Dev XP · -5 Fitness',
    icon: <Flame className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'tactical',
    title: 'FC IQ Tactical Pressing',
    subtitle: 'Positional rondos, defensive triggers, and FC IQ role cohesion.',
    effects: '+2 Sharpness · +3 Dev XP · +1 Morale · -4 Fitness',
    icon: <Sparkles className="w-5 h-5 text-cyan-300" />,
  },
  {
    id: 'recovery',
    title: 'Recovery & Active Rest',
    subtitle: 'Hydrotherapy, light possession, and muscle regeneration before big ties.',
    effects: '+9 Fitness across squad · -2 Sharpness',
    icon: <HeartPulse className="w-5 h-5 text-emerald-400" />,
  },
  {
    id: 'youth',
    title: 'La Masia Youth Accelerator',
    subtitle: 'Individualized technical sessions prioritizing players aged 23 and under.',
    effects: '+6 Dev XP (Age ≤23) / +2 Dev XP (Veterans) · +2 Sharpness · -4 Fitness',
    icon: <TrendingUp className="w-5 h-5 text-[#FDE68A]" />,
  },
];

export const TrainingHub = ({
  isPlayerCareer = false,
  proPlayerId,
  proProfile,
  clubRoster,
  startingXIIds,
  progression,
  trainingCompletedThisWeek,
  lastTrainingReport,
  currentStageLabel,
  currentDate,
  trainingSchedule,
  onRunTraining,
  onAutoScheduleMonth,
  onOpenCalendar,
}) => {
  const xiSet = new Set(startingXIIds);
  const sortedRoster = [...clubRoster].sort((a, b) => {
    if (isPlayerCareer && proPlayerId) {
      if (a.id === proPlayerId) return -1;
      if (b.id === proPlayerId) return 1;
    }
    const aStart = xiSet.has(a.id) ? 0 : 1;
    const bStart = xiSet.has(b.id) ? 0 : 1;
    if (aStart !== bStart) return aStart - bStart;
    return b.ovr + (progression[b.id]?.ovrBonus ?? 0) - (a.ovr + (progression[a.id]?.ovrBonus ?? 0));
  });

  const [curYear, curMonth] = currentDate.split('-').map(Number);
  const monthPrefix = `${curYear}-${String(curMonth).padStart(2, '0')}-`;
  const scheduledThisMonth = Object.entries(trainingSchedule)
    .filter(([d]) => d.startsWith(monthPrefix) && d >= currentDate)
    .sort(([a], [b]) => a.localeCompare(b));

  const focusShortLabel = {
    sharpness: 'Sharpness',
    tactical: 'Tactical',
    recovery: 'Recovery',
    youth: 'La Masia Youth',
  };

  const proEffectsMap = {
    sharpness: '+32 Skill XP · +3 Sharp · +1% Trust · -5 Fit',
    tactical: '+28 Skill XP · +2 Sharp · +2% Trust · -4 Fit',
    recovery: '+15 Skill XP · +9 Fitness · -2 Sharp',
    youth: '+44 Skill XP · +2 Sharp · +1% Trust · -4 Fit',
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isPlayerCareer
              ? 'La Masia Solo Training & Skill XP'
              : 'Training & Player Development'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {currentStageLabel} ·{' '}
            {isPlayerCareer
              ? `Build Skill XP (${proProfile?.skillXp ?? 0}/100 to next Skill Point), Sharpness & Manager Trust`
              : 'Run immediate drills or schedule monthly sessions on your calendar to build Fitness, Sharpness, and +1 OVR growth'}
          </p>
        </div>

        <div className="text-xs font-semibold">
          {trainingCompletedThisWeek ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Session Complete for Current Matchweek
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <Dumbbell className="w-4 h-4" />
              1 Immediate Session Available
            </span>
          )}
        </div>
      </div>

      {/* Monthly Training Schedule Bar */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-semibold text-white">
            {getMonthTitle(currentDate)} Monthly Training Schedule ({scheduledThisMonth.length} upcoming)
          </p>
          <p className="text-xs text-slate-400 truncate">
            {scheduledThisMonth.length > 0
              ? `Next up: ${scheduledThisMonth
                  .slice(0, 4)
                  .map(([d, f]) => `${formatShortMonthDay(d)} (${focusShortLabel[f]})`)
                  .join(' · ')}`
              : 'No training days scheduled for the rest of this month yet.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAutoScheduleMonth(curYear, curMonth)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-Schedule Month
          </button>
          <button
            type="button"
            onClick={onOpenCalendar}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-xs font-semibold whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Edit in Monthly Calendar
          </button>
        </div>
      </div>

      {lastTrainingReport && (
        <div className="px-4 py-3 rounded-lg bg-[#004D98]/25 border border-cyan-400/35 text-sm text-slate-100">
          {lastTrainingReport}
        </div>
      )}

      {/* 4 Weekly Training Drills */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {TRAINING_SESSIONS.map((session) => (
          <div
            key={session.id}
            className="rounded-xl border border-white/10 bg-[#0F172A] p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                {session.icon}
                <span className="text-[11px] font-[var(--font-mono)] text-slate-400">
                  1 SESSION
                </span>
              </div>
              <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
                {session.title}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{session.subtitle}</p>
              <p className="text-[11px] font-[var(--font-mono)] text-cyan-300 mt-2.5">
                {isPlayerCareer ? proEffectsMap[session.id] : session.effects}
              </p>
            </div>

            <button
              type="button"
              disabled={trainingCompletedThisWeek}
              onClick={() => onRunTraining(session.id)}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors ${
                trainingCompletedThisWeek
                  ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                  : 'bg-[#004D98] hover:bg-[#005BB5] text-white'
              }`}
            >
              {trainingCompletedThisWeek ? 'Completed This Week' : 'Run Training Session'}
            </button>
          </div>
        ))}
      </div>

      {/* Squad Progression & Fitness Table */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0A1022] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
            Squad Fitness, Sharpness & Growth Tracker
          </h2>
          <span className="text-xs text-slate-400">
            100 Dev XP = Permanent +1 OVR Upgrade
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs">
                <th className="py-3 px-4 font-semibold">Player</th>
                <th className="py-3 px-3 font-semibold">Role</th>
                <th className="py-3 px-3 font-semibold">OVR</th>
                <th className="py-3 px-3 font-semibold">Form</th>
                <th className="py-3 px-4 font-semibold">Fitness</th>
                <th className="py-3 px-4 font-semibold">Sharpness</th>
                <th className="py-3 px-4 font-semibold">Dev XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedRoster.map((player) => {
                const prog = progression[player.id] ?? {
                  fitness: 95,
                  sharpness: 75,
                  devXp: 0,
                  ovrBonus: 0,
                  form: 'Steady',
                };
                const isStarter = xiSet.has(player.id);
                const isProRow = isPlayerCareer && player.id === proPlayerId;
                const fitColor =
                  prog.fitness >= 78
                    ? 'bg-emerald-400'
                    : prog.fitness >= 58
                    ? 'bg-amber-400'
                    : 'bg-rose-500';
                const sharpColor =
                  prog.sharpness >= 80
                    ? 'bg-cyan-400'
                    : prog.sharpness >= 55
                    ? 'bg-blue-400'
                    : 'bg-slate-500';
                const formColor =
                  prog.form === 'On Fire'
                    ? 'text-[#FDE68A]'
                    : prog.form === 'Good'
                    ? 'text-emerald-400'
                    : prog.form === 'Poor'
                    ? 'text-rose-400'
                    : 'text-slate-300';

                return (
                  <tr
                    key={player.id}
                    className={isProRow ? 'bg-[#004D98]/25' : 'hover:bg-white/[0.02]'}
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <span aria-hidden="true">{player.nationalityFlag}</span>
                        <div>
                          <p className="font-semibold text-white">
                            {player.name}
                            {isProRow && (
                              <span className="ml-2 text-[10px] font-[var(--font-mono)] font-bold text-cyan-300">
                                YOU
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {isStarter ? 'Starting XI' : 'Reserve'} · Age {player.age}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-[var(--font-mono)] text-slate-300">
                      {player.position}
                    </td>
                    <td className="py-2.5 px-3 font-[var(--font-mono)] tabular-nums">
                      <strong className="text-white">{player.ovr + prog.ovrBonus}</strong>
                      {prog.ovrBonus > 0 && (
                        <span className="ml-1.5 text-emerald-400 text-xs font-semibold">
                          (+{prog.ovrBonus})
                        </span>
                      )}
                    </td>
                    <td className={`py-2.5 px-3 font-medium ${formColor}`}>{prog.form}</td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className={`h-full ${fitColor}`} style={{ width: `${prog.fitness}%` }} />
                        </div>
                        <span className="w-8 text-right text-slate-200">{prog.fitness}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className={`h-full ${sharpColor}`} style={{ width: `${prog.sharpness}%` }} />
                        </div>
                        <span className="w-8 text-right text-slate-200">{prog.sharpness}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#D4AF37]"
                            style={{ width: `${Math.min(100, prog.devXp)}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-[#F3D26A]">{prog.devXp}/100</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
