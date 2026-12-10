export type Position =
  | 'GK'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export type RarityTier = 'base' | 'lamasia' | 'ucl' | 'legend';

export type SynergyGroup = 'barca' | 'lamasia' | 'legend' | 'transfer';

export type FormationId =
  | '4-3-3-holding'
  | '4-2-3-1-wide'
  | '4-3-3-attack'
  | '3-4-3-diamond'
  | '4-4-2-flat';

export type FcIqRole =
  | 'Sweeper Keeper'
  | 'Goalkeeper'
  | 'Fullback'
  | 'Wingback'
  | 'Ball-Playing Defender'
  | 'Stopper'
  | 'Holding'
  | 'Deep-Lying Playmaker'
  | 'Box-to-Box'
  | 'Playmaker'
  | 'Half-Winger'
  | 'Shadow Striker'
  | 'Inside Forward'
  | 'Winger'
  | 'Poacher'
  | 'False 9'
  | 'Advanced Forward';

export type RoleAffinity = 'Role++' | 'Role+' | 'Base';

export interface PlayerStats {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export interface PlayerCard {
  id: string;
  name: string;
  shortName: string;
  ovr: number;
  position: Position;
  secondaryPositions: Position[];
  nationalityFlag: string;
  nationCode: string;
  rarity: RarityTier;
  synergyGroup: SynergyGroup;
  stats: PlayerStats;
  marketValueM: number;
  shirtNumber: number;
  age: number;
  preferredRoles?: FcIqRole[];
}

export type PlayerForm = 'Poor' | 'Steady' | 'Good' | 'On Fire';

export type SquadRole = 'Starter' | 'Rotation' | 'Prospect';

export interface PlayerProgression {
  fitness: number; // 0-100 persistent stamina
  sharpness: number; // 0-100 match sharpness
  devXp: number; // 0-100 -> +1 OVR growth
  ovrBonus: number;
  form: PlayerForm;
  wageK?: number;
  contractYears?: number;
  squadRole?: SquadRole;
}

export type TrainingFocus = 'sharpness' | 'tactical' | 'recovery' | 'youth';

export type Mentality = 'tiki-taka' | 'gegenpress' | 'park-the-bus';

export interface MatchdayBoost {
  id: string;
  name: string;
  effectLabel: string;
  description: string;
  chemBonus?: number;
  pacBonus?: number;
  pasBonus?: number;
  defBonus?: number;
  shoBonus?: number;
}

export type ChemLinkLevel = 'green' | 'yellow' | 'red';

export interface PitchSlotConfig {
  slotIndex: number;
  label: Position;
  roleTitle: string;
  x: number;
  y: number;
  acceptedPositions: Position[];
  availableRoles: FcIqRole[];
  defaultRole: FcIqRole;
}

export interface FormationConfig {
  id: FormationId;
  name: string;
  shortLabel: string;
  description: string;
  slots: PitchSlotConfig[];
  links: Array<[number, number]>;
}

export interface SquadMetrics {
  teamOvr: number;
  attOvr: number;
  midOvr: number;
  defOvr: number;
  totalChemistry: number;
  slotChemistry: number[];
  fcIqBonusTotal: number;
  links: Array<{
    from: number;
    to: number;
    level: ChemLinkLevel;
  }>;
}

export type KnockoutRound = 'R16' | 'QF' | 'SF' | 'FINAL';

export type CampaignPhase = 'LEAGUE_PHASE' | 'KNOCKOUTS';

export type CompetitionType = 'LA_LIGA' | 'UCL' | 'COPA_DEL_REY' | 'SUPERCOPA';

export interface CalendarFixture {
  id: string;
  date: string; // YYYY-MM-DD
  competition: CompetitionType;
  roundLabel: string;
  opponentId: string;
  opponentName: string;
  opponentShortCode: string;
  opponentOvr: number;
  opponentAtt: number;
  opponentMid: number;
  opponentDef: number;
  opponentColor: string;
  opponentGoalkeeper: string;
  opponentStars: string[];
  isHome: boolean;
  played: boolean;
  barcaGoals: number;
  oppGoals: number;
  decidedByPenalties?: boolean;
  penaltySummary?: string;
  barcaWonMatch?: boolean;
  uclMode?: 'league' | 'knockout';
  uclMatchday?: number;
  uclTieId?: string;
  uclLegNumber?: 1 | 2;
}

export interface ClubTeam {
  id: string;
  name: string;
  shortCode: string;
  ovr: number;
  att: number;
  mid: number;
  def: number;
  primaryColor: string;
  secondaryColor: string;
  starPlayers: string[];
  goalkeeper: string;
}

export interface LeagueStandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface LeagueScheduleMatch {
  matchday: number;
  opponentId: string;
  isHome: boolean;
  played: boolean;
  barcaGoals: number;
  oppGoals: number;
}

export interface KnockoutTie {
  id: string;
  round: KnockoutRound;
  homeTeamId: string;
  awayTeamId: string;
  leg1Played: boolean;
  leg1HomeGoals: number;
  leg1AwayGoals: number;
  leg2Played: boolean;
  leg2HomeGoals: number;
  leg2AwayGoals: number;
  decidedByPenalties: boolean;
  penaltySummary?: string;
  winnerId: string | null;
}

export type ShoutType = 'encourage' | 'demand-more' | 'all-out-attack';

export type MatchPhase =
  | 'PRE_MATCH'
  | 'FIRST_HALF'
  | 'HALF_TIME'
  | 'SECOND_HALF'
  | 'EXTRA_TIME'
  | 'PENALTIES'
  | 'FULL_TIME';

export type PenaltyDirection = 'left' | 'center' | 'right';

export interface PenaltyKickRecord {
  round: number;
  team: 'barca' | 'opponent';
  scored: boolean;
  playerDir: PenaltyDirection;
  keeperDir: PenaltyDirection;
}

export interface KeyHighlightChoice {
  id: string;
  label: string;
  sublabel: string;
  statUsed: 'SHO' | 'PAS' | 'DRI' | 'DEF';
  successChance: number; // 0-100
}

export interface KeyHighlightEvent {
  id: string;
  minute: number;
  side: 'attack' | 'defense';
  title: string;
  description: string;
  actor: PlayerCard;
  partner?: PlayerCard;
  choices: KeyHighlightChoice[];
}

export interface CommentaryItem {
  id: string;
  minute: number;
  isExtraTime?: boolean;
  type: 'info' | 'chance' | 'goal' | 'card' | 'sub' | 'shout' | 'save' | 'highlight';
  team?: 'barca' | 'opponent';
  text: string;
}

export interface PressOption {
  label: string;
  tone: string;
  moraleDelta: number;
  confidenceDelta: number;
  pointsDelta: number;
  quote: string;
}

export interface PressScenario {
  question: string;
  reporter: string;
  options: PressOption[];
}

export type NavTab = 'squad' | 'training' | 'transfers' | 'bracket' | 'matchday';

export interface SkillStats {
  maxChemistryReached: number;
  maxGoalsInMatch: number;
  cleanSheets: number;
  highPossessionWins: number;
  penaltyWins: number;
  highestRoundReached: KnockoutRound;
}

export interface TransferMarketMeta {
  sellingClub: string;
  contractYearsLeft: number;
  squadImportance: 'Crucial' | 'Important' | 'Rotation';
  currentWageK: number;
}

export interface NegotiationLogEntry {
  id: string;
  step: 'club' | 'player';
  sender: 'barca' | 'club' | 'player' | 'system';
  text: string;
}

export interface CareerState {
  clubRoster: PlayerCard[];
  startingXIIds: string[];
  formationId: FormationId;
  slotRoles: FcIqRole[];
  progression: Record<string, PlayerProgression>;
  trainingCompletedThisWeek: boolean;
  lastTrainingReport: string | null;
  mentality: Mentality;
  activeBoostIds: string[];
  transferBudgetM: number;
  uclPoints: number;
  morale: number;
  boardConfidence: number;
  // Calendar & Multi-Competition State
  seasonStartYear: number;
  currentDate: string; // YYYY-MM-DD (starts 2026-07-01)
  calendarFixtures: CalendarFixture[];
  trainingSchedule: Record<string, TrainingFocus>; // date YYYY-MM-DD -> scheduled focus
  laLigaPlayed: number;
  laLigaWon: number;
  laLigaDrawn: number;
  laLigaLost: number;
  laLigaPoints: number;
  cupEliminated: boolean;
  cupsWon: number;
  uclTitlesWon: number;
  negotiationWalkAways: Record<string, string>; // playerId -> blocked until YYYY-MM-DD
  // UCL State
  campaignPhase: CampaignPhase;
  currentMatchday: number; // 1..8
  leagueStandings: LeagueStandingRow[];
  leagueSchedule: LeagueScheduleMatch[];
  currentRound: KnockoutRound;
  bracketTies: KnockoutTie[];
  activeTieId: string | null;
  pendingPressScenario: PressScenario | null;
  campaignStatus: 'ACTIVE' | 'CHAMPION' | 'ELIMINATED';
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  goalsConceded: number;
  skillStats: SkillStats;
  muted: boolean;
}
