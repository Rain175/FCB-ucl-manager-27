import { UCL_CLUBS } from '../data/players';
import {
  CalendarFixture,
  ClubTeam,
  KnockoutRound,
  KnockoutTie,
  LeagueScheduleMatch,
  TrainingFocus,
} from '../types/game';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function parseIsoUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const dt = parseIsoUtc(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoUtc(dt);
}

export function daysBetweenIso(fromStr: string, toStr: string): number {
  const ms = parseIsoUtc(toStr).getTime() - parseIsoUtc(fromStr).getTime();
  return Math.round(ms / 86400000);
}

export function getMonthNumber(dateStr: string): number {
  return Number(dateStr.split('-')[1] || 7);
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const mon = MONTH_SHORT[(m || 1) - 1] ?? 'Jul';
  return `${mon} ${d}, ${y}`;
}

export function formatShortMonthDay(dateStr: string): string {
  const [, m, d] = dateStr.split('-').map(Number);
  const mon = MONTH_SHORT[(m || 1) - 1] ?? 'Jul';
  return `${mon} ${d}`;
}

export function getSeasonLabel(seasonStartYear: number): string {
  const nextTwo = String((seasonStartYear + 1) % 100).padStart(2, '0');
  return `${seasonStartYear}/${nextTwo}`;
}

export function isTransferWindowOpen(dateStr: string): boolean {
  const month = getMonthNumber(dateStr);
  return month === 7 || month === 8 || month === 1;
}

export interface TransferWindowStatus {
  isOpen: boolean;
  windowName: string;
  headline: string;
  reopenMonthName: string;
  countdownDays: number;
}

export function getTransferWindowStatus(dateStr: string): TransferWindowStatus {
  const [year, month] = dateStr.split('-').map(Number);

  if (month === 7 || month === 8) {
    const closeDate = `${year}-08-31`;
    const left = Math.max(1, daysBetweenIso(dateStr, closeDate) + 1);
    return {
      isOpen: true,
      windowName: 'Summer Transfer Window',
      headline: `Summer Window Open · ${left} day${left === 1 ? '' : 's'} remaining (closes Aug 31)`,
      reopenMonthName: 'January',
      countdownDays: left,
    };
  }

  if (month === 1) {
    const closeDate = `${year}-01-31`;
    const left = Math.max(1, daysBetweenIso(dateStr, closeDate) + 1);
    return {
      isOpen: true,
      windowName: 'Winter Transfer Window',
      headline: `Winter Window Open · ${left} day${left === 1 ? '' : 's'} remaining (closes Jan 31)`,
      reopenMonthName: 'July',
      countdownDays: left,
    };
  }

  if (month >= 9 && month <= 12) {
    const reopenDate = `${year + 1}-01-01`;
    const days = Math.max(1, daysBetweenIso(dateStr, reopenDate));
    return {
      isOpen: false,
      windowName: 'Transfer Window Closed',
      headline: `Transfer window closed. Reopens in January (${days} day${days === 1 ? '' : 's'}).`,
      reopenMonthName: 'January',
      countdownDays: days,
    };
  }

  // Feb - Jun
  const reopenDate = `${year}-07-01`;
  const days = Math.max(1, daysBetweenIso(dateStr, reopenDate));
  return {
    isOpen: false,
    windowName: 'Transfer Window Closed',
    headline: `Transfer window closed. Reopens in July (${days} day${days === 1 ? '' : 's'}).`,
    reopenMonthName: 'July',
    countdownDays: days,
  };
}

export const DOMESTIC_CLUBS: Record<string, ClubTeam> = {
  realmadrid: UCL_CLUBS.realmadrid,
  atletico: UCL_CLUBS.atletico,
  athletic: {
    id: 'athletic',
    name: 'Athletic Club',
    shortCode: 'ATH',
    ovr: 83,
    att: 83,
    mid: 82,
    def: 83,
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    starPlayers: ['Nico Williams', 'Iñaki Williams', 'Oihan Sancet', 'Dani Vivian'],
    goalkeeper: 'Unai Simón',
  },
  villarreal: {
    id: 'villarreal',
    name: 'Villarreal CF',
    shortCode: 'VIL',
    ovr: 81,
    att: 82,
    mid: 81,
    def: 80,
    primaryColor: '#CA8A04',
    secondaryColor: '#1E3A8A',
    starPlayers: ['Álex Baena', 'Ayoze Pérez', 'Gerard Moreno', 'Dani Parejo'],
    goalkeeper: 'Luiz Júnior',
  },
  sociedad: {
    id: 'sociedad',
    name: 'Real Sociedad',
    shortCode: 'RSO',
    ovr: 82,
    att: 81,
    mid: 83,
    def: 82,
    primaryColor: '#0284C7',
    secondaryColor: '#FFFFFF',
    starPlayers: ['Takefusa Kubo', 'Mikel Oyarzabal', 'Martín Zubimendi', 'Brais Méndez'],
    goalkeeper: 'Álex Remiro',
  },
  betis: {
    id: 'betis',
    name: 'Real Betis',
    shortCode: 'BET',
    ovr: 80,
    att: 81,
    mid: 80,
    def: 79,
    primaryColor: '#059669',
    secondaryColor: '#FFFFFF',
    starPlayers: ['Isco', 'Giovani Lo Celso', 'Vitor Roque', 'Johnny Cardoso'],
    goalkeeper: 'Rui Silva',
  },
  sevilla: {
    id: 'sevilla',
    name: 'Sevilla FC',
    shortCode: 'SEV',
    ovr: 79,
    att: 79,
    mid: 79,
    def: 79,
    primaryColor: '#B91C1C',
    secondaryColor: '#FFFFFF',
    starPlayers: ['Dodi Lukébakio', 'Isaac Romero', 'Saúl Ñíguez', 'Loïc Badé'],
    goalkeeper: 'Ørjan Nyland',
  },
  valencia: {
    id: 'valencia',
    name: 'Valencia CF',
    shortCode: 'VAL',
    ovr: 78,
    att: 78,
    mid: 78,
    def: 79,
    primaryColor: '#EA580C',
    secondaryColor: '#0F172A',
    starPlayers: ['Hugo Duro', 'Javi Guerra', 'Pepelu', 'Cristhian Mosquera'],
    goalkeeper: 'Giorgi Mamardashvili',
  },
  girona: {
    id: 'girona',
    name: 'Girona FC',
    shortCode: 'GIR',
    ovr: 80,
    att: 81,
    mid: 80,
    def: 79,
    primaryColor: '#E11D48',
    secondaryColor: '#FFFFFF',
    starPlayers: ['Viktor Tsygankov', 'Bryan Gil', 'Yangel Herrera', 'Miguel Gutiérrez'],
    goalkeeper: 'Paulo Gazzaniga',
  },
};

function makeFixture(
  id: string,
  date: string,
  competition: CalendarFixture['competition'],
  roundLabel: string,
  club: ClubTeam,
  isHome: boolean,
  extra?: Partial<CalendarFixture>
): CalendarFixture {
  return {
    id,
    date,
    competition,
    roundLabel,
    opponentId: club.id,
    opponentName: club.name,
    opponentShortCode: club.shortCode,
    opponentOvr: club.ovr,
    opponentAtt: club.att,
    opponentMid: club.mid,
    opponentDef: club.def,
    opponentColor: club.primaryColor,
    opponentGoalkeeper: club.goalkeeper,
    opponentStars: club.starPlayers,
    isHome,
    played: false,
    barcaGoals: 0,
    oppGoals: 0,
    ...extra,
  };
}

export function generateSeasonCalendar(
  seasonStartYear: number,
  uclSchedule: LeagueScheduleMatch[]
): CalendarFixture[] {
  const y1 = seasonStartYear;
  const y2 = seasonStartYear + 1;

  const uclDates = [
    `${y1}-09-16`,
    `${y1}-09-30`,
    `${y1}-10-21`,
    `${y1}-11-04`,
    `${y1}-11-25`,
    `${y1}-12-09`,
    `${y2}-01-20`,
    `${y2}-01-27`,
  ];

  const fixtures: CalendarFixture[] = [];

  // UCL League Phase (8 Matchdays)
  uclSchedule.forEach((m, idx) => {
    const opp = UCL_CLUBS[m.opponentId] ?? UCL_CLUBS.realmadrid;
    fixtures.push(
      makeFixture(
        `ucl-lp-${y1}-${m.matchday}`,
        uclDates[idx] ?? `${y1}-10-01`,
        'UCL',
        `League Phase MD ${m.matchday}`,
        opp,
        m.isHome,
        {
          played: m.played,
          barcaGoals: m.barcaGoals,
          oppGoals: m.oppGoals,
          uclMode: 'league',
          uclMatchday: m.matchday,
        }
      )
    );
  });

  // Key La Liga Campaign Fixtures (10 marquee fixtures Aug -> May)
  const laLigaPlan: Array<{ date: string; round: string; oppId: string; home: boolean }> = [
    { date: `${y1}-08-16`, round: 'La Liga MD 1', oppId: 'valencia', home: false },
    { date: `${y1}-08-23`, round: 'La Liga MD 2', oppId: 'athletic', home: true },
    { date: `${y1}-09-12`, round: 'La Liga MD 3', oppId: 'girona', home: false },
    { date: `${y1}-10-04`, round: 'La Liga MD 4', oppId: 'sevilla', home: true },
    { date: `${y1}-10-25`, round: 'El Clásico (La Liga)', oppId: 'realmadrid', home: false },
    { date: `${y1}-11-29`, round: 'La Liga MD 6', oppId: 'sociedad', home: true },
    { date: `${y1}-12-20`, round: 'La Liga MD 7', oppId: 'atletico', home: true },
    { date: `${y2}-02-07`, round: 'La Liga MD 8', oppId: 'villarreal', home: false },
    { date: `${y2}-03-21`, round: 'El Clásico (Camp Nou)', oppId: 'realmadrid', home: true },
    { date: `${y2}-05-16`, round: 'La Liga Finale', oppId: 'betis', home: true },
  ];

  laLigaPlan.forEach((item, idx) => {
    const opp = DOMESTIC_CLUBS[item.oppId] ?? DOMESTIC_CLUBS.athletic;
    fixtures.push(
      makeFixture(`liga-${y1}-${idx + 1}`, item.date, 'LA_LIGA', item.round, opp, item.home)
    );
  });

  // Supercopa & Copa del Rey
  fixtures.push(
    makeFixture(
      `supercopa-${y2}`,
      `${y2}-01-10`,
      'SUPERCOPA',
      'Supercopa Final',
      DOMESTIC_CLUBS.realmadrid,
      true
    )
  );
  fixtures.push(
    makeFixture(
      `copa-qf-${y2}`,
      `${y2}-01-15`,
      'COPA_DEL_REY',
      'Copa del Rey QF',
      DOMESTIC_CLUBS.athletic,
      false
    )
  );
  fixtures.push(
    makeFixture(
      `copa-sf-${y2}`,
      `${y2}-02-25`,
      'COPA_DEL_REY',
      'Copa del Rey Semi-Final',
      DOMESTIC_CLUBS.atletico,
      true
    )
  );

  return fixtures.sort((a, b) => a.date.localeCompare(b.date));
}

export function getUclKnockoutFixtureDate(
  seasonStartYear: number,
  round: KnockoutRound,
  legNumber: 1 | 2
): string {
  const y2 = seasonStartYear + 1;
  if (round === 'R16') return legNumber === 1 ? `${y2}-02-17` : `${y2}-03-10`;
  if (round === 'QF') return legNumber === 1 ? `${y2}-04-07` : `${y2}-04-14`;
  if (round === 'SF') return legNumber === 1 ? `${y2}-04-28` : `${y2}-05-05`;
  return `${y2}-05-30`;
}

export function createUclKnockoutCalendarFixture(
  seasonStartYear: number,
  tie: KnockoutTie,
  legNumber: 1 | 2
): CalendarFixture {
  const isFinal = tie.round === 'FINAL';
  const oppId = tie.homeTeamId === 'barca' ? tie.awayTeamId : tie.homeTeamId;
  const opp = UCL_CLUBS[oppId] ?? UCL_CLUBS.realmadrid;
  const date = getUclKnockoutFixtureDate(seasonStartYear, tie.round, legNumber);
  const isHome = isFinal
    ? true
    : legNumber === 1
    ? tie.homeTeamId === 'barca'
    : tie.awayTeamId === 'barca';

  const roundMap: Record<KnockoutRound, string> = {
    R16: `UCL R16 · Leg ${legNumber}`,
    QF: `UCL QF · Leg ${legNumber}`,
    SF: `UCL SF · Leg ${legNumber}`,
    FINAL: 'UCL Final',
  };

  return makeFixture(
    `ucl-ko-${seasonStartYear}-${tie.id}-L${legNumber}`,
    date,
    'UCL',
    roundMap[tie.round],
    opp,
    isHome,
    {
      uclMode: 'knockout',
      uclTieId: tie.id,
      uclLegNumber: legNumber,
    }
  );
}

export function createCopaFinalCalendarFixture(seasonStartYear: number): CalendarFixture {
  const y2 = seasonStartYear + 1;
  return makeFixture(
    `copa-final-${y2}`,
    `${y2}-04-19`,
    'COPA_DEL_REY',
    'Copa del Rey Final',
    DOMESTIC_CLUBS.sociedad,
    true
  );
}

export interface NextCalendarEvent {
  type: 'MATCH_TODAY' | 'NEXT_MATCH' | 'TRANSFER_MILESTONE' | 'SEASON_END';
  targetDate: string;
  label: string;
  fixture?: CalendarFixture;
}

export function getNextCalendarEvent(
  currentDate: string,
  fixtures: CalendarFixture[],
  seasonStartYear: number
): NextCalendarEvent {
  const unplayed = fixtures
    .filter((f) => !f.played)
    .sort((a, b) => a.date.localeCompare(b.date));

  const todayMatch = unplayed.find((f) => f.date <= currentDate);
  if (todayMatch) {
    return {
      type: 'MATCH_TODAY',
      targetDate: currentDate,
      label: `Play ${todayMatch.roundLabel}`,
      fixture: todayMatch,
    };
  }

  const nextMatch = unplayed[0];
  const y1 = seasonStartYear;
  const y2 = seasonStartYear + 1;
  const seasonEndDate = `${y2}-06-30`;

  // Key transfer & seasonal calendar milestones so July/Aug/Jan windows are interactive
  const milestones: Array<{ date: string; label: string }> = [
    { date: `${y1}-07-08`, label: 'Transfer Week 2' },
    { date: `${y1}-07-15`, label: 'Pre-Season Camp' },
    { date: `${y1}-07-24`, label: 'Summer Window Midpoint' },
    { date: `${y1}-08-01`, label: 'August Transfers' },
    { date: `${y1}-08-09`, label: 'Final Pre-Season Week' },
    { date: `${y1}-08-31`, label: 'Summer Deadline Day' },
    { date: `${y2}-01-01`, label: 'Winter Window Opens' },
    { date: `${y2}-01-31`, label: 'Winter Deadline Day' },
    { date: seasonEndDate, label: 'End of Season' },
  ];

  const nextMilestone = milestones.find((m) => m.date > currentDate);

  if (nextMatch && (!nextMilestone || nextMatch.date <= nextMilestone.date)) {
    return {
      type: 'NEXT_MATCH',
      targetDate: nextMatch.date,
      label: `${formatShortMonthDay(nextMatch.date)} · ${nextMatch.roundLabel}`,
      fixture: nextMatch,
    };
  }

  if (nextMilestone) {
    if (nextMilestone.date === seasonEndDate && currentDate >= seasonEndDate) {
      return {
        type: 'SEASON_END',
        targetDate: seasonEndDate,
        label: `Start ${getSeasonLabel(seasonStartYear + 1)}`,
      };
    }
    return {
      type: nextMilestone.date === seasonEndDate ? 'SEASON_END' : 'TRANSFER_MILESTONE',
      targetDate: nextMilestone.date,
      label: `${formatShortMonthDay(nextMilestone.date)} · ${nextMilestone.label}`,
    };
  }

  return {
    type: 'SEASON_END',
    targetDate: seasonEndDate,
    label: `Start ${getSeasonLabel(seasonStartYear + 1)}`,
  };
}

export function getMonthTitle(dateStr: string): string {
  const [y, m] = dateStr.split('-').map(Number);
  return `${MONTH_FULL[(m || 1) - 1]} ${y}`;
}

const WEEKDAY_FULL = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const MONTH_UPPER_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export interface SeasonMonthTab {
  year: number;
  month: number; // 1..12
  label: string;
  key: string; // YYYY-MM
}

export function getSeasonMonths(seasonStartYear: number): SeasonMonthTab[] {
  const months = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
  return months.map((m) => {
    const year = m >= 7 ? seasonStartYear : seasonStartYear + 1;
    return {
      year,
      month: m,
      label: MONTH_FULL[m - 1],
      key: `${year}-${String(m).padStart(2, '0')}`,
    };
  });
}

export interface MonthGridCell {
  date: string;
  dayNumber: number;
  inMonth: boolean;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
}

export function getMonthGridCells(year: number, month: number): MonthGridCell[] {
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const startDate = new Date(Date.UTC(year, month - 1, 1 - startWeekday));
  const cells: MonthGridCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(startDate.getTime());
    dt.setUTCDate(startDate.getUTCDate() + i);
    const iso = formatIsoUtc(dt);
    cells.push({
      date: iso,
      dayNumber: dt.getUTCDate(),
      inMonth: dt.getUTCMonth() + 1 === month && dt.getUTCFullYear() === year,
      weekdayIndex: dt.getUTCDay(),
    });
  }

  return cells;
}

export function formatInspectorDateHeader(dateStr: string): {
  topLine: string;
  yearLine: string;
} {
  const dt = parseIsoUtc(dateStr);
  const weekday = WEEKDAY_FULL[dt.getUTCDay()] ?? 'MONDAY';
  const monthAbbr = MONTH_UPPER_SHORT[dt.getUTCMonth()] ?? 'JUL';
  const day = dt.getUTCDate();
  const year = String(dt.getUTCFullYear());
  return {
    topLine: `${weekday}, ${monthAbbr} ${day}`,
    yearLine: year,
  };
}

export function isTransferDeadlineDay(dateStr: string): boolean {
  const [, m, d] = dateStr.split('-').map(Number);
  return (m === 8 && d === 31) || (m === 1 && d === 31);
}

export function buildAutoMonthTrainingSchedule(
  year: number,
  month: number,
  currentDate: string,
  fixtures: CalendarFixture[],
  existing: Record<string, TrainingFocus>
): Record<string, TrainingFocus> {
  const next = { ...existing };
  const matchDateSet = new Set(fixtures.map((f) => f.date));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (iso < currentDate) continue;
    if (matchDateSet.has(iso)) {
      delete next[iso];
      continue;
    }
    const prevDay = addDaysIso(iso, -1);
    const nextDay = addDaysIso(iso, 1);
    const weekday = parseIsoUtc(iso).getUTCDay();

    if (matchDateSet.has(prevDay) || matchDateSet.has(nextDay)) {
      next[iso] = 'recovery';
    } else if (weekday === 1) {
      next[iso] = 'tactical';
    } else if (weekday === 3) {
      next[iso] = 'sharpness';
    } else if (weekday === 5) {
      next[iso] = 'youth';
    }
  }

  return next;
}
