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
    icon: <Sparkles className="w-5 h-5 text-[#00FF87]" />,
  },
  {
    id: 'recovery',
    title: 'Recovery & Active Rest',
    subtitle: 'Hydrotherapy, light possession, and muscle regeneration before big ties.',
    effects: '+9 Fitness across squad · -2 Sharpness',
    icon: <HeartPulse className="w-5 h-5 text-[#00FF87]" />,
  },
  {
    id: 'youth',
    title: 'La Masia Youth Accelerator',
    subtitle: 'Individualized technical sessions prioritizing players aged 23 and under.',
    effects: '+6 Dev XP (Age ≤23) / +2 Dev XP (Veterans) · +2 Sharpness · -4 Fitness',
    icon: <TrendingUp className="w-5 h-5 text-[#F4F6F8]" />,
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
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="border-b border-[#262C33] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.18em] text-[#00FF87]">
            Ciutat Esportiva Pitch
          </p>
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-1">
            {isPlayerCareer
              ? 'La Masia Solo Training & Skill XP'
              : 'Training & Player Development'}
          </h1>
          <p className="text-xs sm:text-sm text-[#7A8591] mt-1">
            {currentStageLabel} ·{' '}
            {isPlayerCareer
              ? `Build Skill XP (${proProfile?.skillXp ?? 0}/100 to next Skill Point), Sharpness & Manager Trust`
              : 'Run immediate drills or schedule monthly sessions on your calendar to build Fitness, Sharpness, and +1 OVR growth'}
          </p>
        </div>

        <div className="text-xs font-[var(--font-mono)] font-bold uppercase tracking-wider">
          {trainingCompletedThisWeek ? (
            <span className="inline-flex items-center gap-1.5 text-[#00FF87]">
              <CheckCircle2 className="w-4 h-4" />
              Session Complete for Matchweek
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#F4F6F8]">
              <Dumbbell className="w-4 h-4 text-[#00FF87]" />
              1 Immediate Session Available
            </span>
          )}
        </div>
      </div>

      {/* Monthly Training Schedule Bar */}
      <div className="border border-[#262C33] bg-[#161A1E] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="font-[var(--font-display)] text-lg font-bold uppercase tracking-wide text-[#F4F6F8]">
            {getMonthTitle(currentDate)} Monthly Training Schedule ({scheduledThisMonth.length} upcoming)
          </p>
          <p className="text-xs text-[#7A8591] font-[var(--font-mono)] truncate">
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
            className="chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#00FF87] hover:bg-[#F4F6F8] text-[#0A0C0E] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider whitespace-nowrap transition-colors duration-150"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-Schedule Month
          </button>
          <button
            type="button"
            onClick={onOpenCalendar}
            className="broadcast-rail-hover inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] border border-[#262C33] bg-[#111418] hover:border-[#00FF87] text-[#F4F6F8] font-[var(--font-display)] text-sm font-bold uppercase tracking-wider whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5 text-[#00FF87]" />
            Edit in Monthly Calendar
          </button>
        </div>
      </div>

      {lastTrainingReport && (
        <div className="px-4 py-3 bg-[#111418] border border-[#00FF87]/60 text-xs sm:text-sm font-medium text-[#F4F6F8]">
          {lastTrainingReport}
        </div>
      )}

      {/* 4 Weekly Training Drills */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {TRAINING_SESSIONS.map((session) => (
          <div
            key={session.id}
            className="border border-[#262C33] bg-[#161A1E] p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                {session.icon}
                <span className="text-[10px] font-[var(--font-mono)] uppercase tracking-widest text-[#7A8591]">
                  1 SESSION
                </span>
              </div>
              <h2 className="font-[var(--font-display)] text-2xl font-extrabold uppercase tracking-tight text-[#F4F6F8] leading-tight">
                {session.title}
              </h2>
              <p className="text-xs text-[#7A8591] mt-1.5 leading-relaxed">{session.subtitle}</p>
              <p className="text-[11px] font-[var(--font-mono)] text-[#00FF87] mt-3">
                {isPlayerCareer ? proEffectsMap[session.id] : session.effects}
              </p>
            </div>

            <button
              type="button"
              disabled={trainingCompletedThisWeek}
              onClick={() => onRunTraining(session.id)}
              className={`w-full py-2.5 px-4 rounded-[2px] font-[var(--font-display)] text-sm font-extrabold uppercase tracking-wider transition-colors duration-150 ${
                trainingCompletedThisWeek
                  ? 'bg-[#111418] border border-[#262C33] text-[#7A8591] cursor-not-allowed'
                  : 'bg-[#F4F6F8] hover:bg-[#00FF87] text-[#0A0C0E]'
              }`}
            >
              {trainingCompletedThisWeek ? 'Completed This Week' : 'Run Training Session'}
            </button>
          </div>
        ))}
      </div>

      {/* Squad Progression & Fitness Table */}
      <div className="border border-[#262C33] bg-[#161A1E] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#111418] border-b border-[#262C33] flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F4F6F8]">
            Squad Fitness, Sharpness &amp; Growth Tracker
          </h2>
          <span className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
            100 Dev XP = Permanent +1 OVR Upgrade
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#262C33] bg-[#111418] text-[#7A8591] text-[10px] font-[var(--font-mono)] uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">Player</th>
                <th className="py-3 px-3 font-bold">Role</th>
                <th className="py-3 px-3 font-bold">OVR</th>
                <th className="py-3 px-3 font-bold">Form</th>
                <th className="py-3 px-4 font-bold">Fitness</th>
                <th className="py-3 px-4 font-bold">Sharpness</th>
                <th className="py-3 px-4 font-bold">Dev XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262C33]">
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
                    ? 'bg-[#00FF87]'
                    : prog.fitness >= 58
                    ? 'bg-amber-400'
                    : 'bg-rose-500';
                const sharpColor =
                  prog.sharpness >= 80
                    ? 'bg-[#00FF87]'
                    : prog.sharpness >= 55
                    ? 'bg-[#F4F6F8]'
                    : 'bg-[#7A8591]';
                const formColor =
                  prog.form === 'On Fire'
                    ? 'text-[#00FF87]'
                    : prog.form === 'Good'
                    ? 'text-[#F4F6F8]'
                    : prog.form === 'Poor'
                    ? 'text-rose-500'
                    : 'text-[#7A8591]';

                return (
                  <tr
                    key={player.id}
                    className={isProRow ? 'bg-[#1C2127]' : 'hover:bg-[#1C2127]/60'}
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <span aria-hidden="true">{player.nationalityFlag}</span>
                        <div>
                          <p className="font-semibold text-[#F4F6F8]">
                            {player.name}
                            {isProRow && (
                              <span className="ml-2 skew-badge bg-[#00FF87] px-1.5 py-0.5 text-[10px] font-[var(--font-mono)] font-bold text-[#0A0C0E]">
                                <span className="skew-badge-inner">YOU</span>
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] font-[var(--font-mono)] text-[#7A8591]">
                            {isStarter ? 'Starting XI' : 'Reserve'} · Age {player.age}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-[var(--font-mono)] text-[#7A8591]">
                      {player.position}
                    </td>
                    <td className="py-2.5 px-3 font-[var(--font-mono)] tabular-nums">
                      <strong className="text-[#F4F6F8]">{player.ovr + prog.ovrBonus}</strong>
                      {prog.ovrBonus > 0 && (
                        <span className="ml-1.5 text-[#00FF87] text-xs font-bold">
                          (+{prog.ovrBonus})
                        </span>
                      )}
                    </td>
                    <td className={`py-2.5 px-3 font-semibold ${formColor}`}>{prog.form}</td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 bg-[#0A0C0E] overflow-hidden">
                          <div className={`h-full ${fitColor}`} style={{ width: `${prog.fitness}%` }} />
                        </div>
                        <span className="w-8 text-right text-[#F4F6F8]">{prog.fitness}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 bg-[#0A0C0E] overflow-hidden">
                          <div className={`h-full ${sharpColor}`} style={{ width: `${prog.sharpness}%` }} />
                        </div>
                        <span className="w-8 text-right text-[#F4F6F8]">{prog.sharpness}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums text-xs">
                        <div className="flex-1 h-1.5 bg-[#0A0C0E] overflow-hidden">
                          <div
                            className="h-full bg-[#00FF87]"
                            style={{ width: `${Math.min(100, prog.devXp)}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-[#00FF87]">{prog.devXp}/100</span>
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
