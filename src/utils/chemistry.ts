import { MATCHDAY_BOOSTS } from '../data/players';
import {
  ChemLinkLevel,
  FcIqRole,
  FormationConfig,
  FormationId,
  MatchdayBoost,
  PitchSlotConfig,
  PlayerCard,
  PlayerProgression,
  RoleAffinity,
  SquadMetrics,
} from '../types/game';

export const FORMATIONS: Record<FormationId, FormationConfig> = {
  '4-3-3-holding': {
    id: '4-3-3-holding',
    name: '4-3-3 Holding',
    shortLabel: '4-3-3 (CDM)',
    description: 'Classic Barça structure with a single pivot, twin interiors, and wide wingers.',
    slots: [
      { slotIndex: 0, label: 'GK', roleTitle: 'Goalkeeper', x: 50, y: 88, acceptedPositions: ['GK'], availableRoles: ['Sweeper Keeper', 'Goalkeeper'], defaultRole: 'Sweeper Keeper' },
      { slotIndex: 1, label: 'LB', roleTitle: 'Left Back', x: 15, y: 68, acceptedPositions: ['LB', 'CB', 'RB'], availableRoles: ['Wingback', 'Fullback'], defaultRole: 'Wingback' },
      { slotIndex: 2, label: 'CB', roleTitle: 'Left Center Back', x: 38, y: 71, acceptedPositions: ['CB', 'CDM', 'LB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 3, label: 'CB', roleTitle: 'Right Center Back', x: 62, y: 71, acceptedPositions: ['CB', 'CDM', 'RB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 4, label: 'RB', roleTitle: 'Right Back', x: 85, y: 68, acceptedPositions: ['RB', 'CB', 'LB'], availableRoles: ['Fullback', 'Wingback'], defaultRole: 'Fullback' },
      { slotIndex: 5, label: 'CDM', roleTitle: 'Deep Playmaker', x: 50, y: 52, acceptedPositions: ['CDM', 'CM', 'CB'], availableRoles: ['Deep-Lying Playmaker', 'Holding'], defaultRole: 'Deep-Lying Playmaker' },
      { slotIndex: 6, label: 'CM', roleTitle: 'Left Interior', x: 27, y: 41, acceptedPositions: ['CM', 'CDM', 'CAM', 'LW'], availableRoles: ['Playmaker', 'Box-to-Box'], defaultRole: 'Playmaker' },
      { slotIndex: 7, label: 'CAM', roleTitle: 'Right Interior / 10', x: 73, y: 41, acceptedPositions: ['CAM', 'CM', 'RW', 'CDM'], availableRoles: ['Shadow Striker', 'Half-Winger', 'Playmaker'], defaultRole: 'Half-Winger' },
      { slotIndex: 8, label: 'LW', roleTitle: 'Left Winger', x: 18, y: 18, acceptedPositions: ['LW', 'RW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
      { slotIndex: 9, label: 'ST', roleTitle: 'Center Forward', x: 50, y: 13, acceptedPositions: ['ST', 'CAM', 'LW', 'RW'], availableRoles: ['Advanced Forward', 'Poacher', 'False 9'], defaultRole: 'Advanced Forward' },
      { slotIndex: 10, label: 'RW', roleTitle: 'Right Winger', x: 82, y: 18, acceptedPositions: ['RW', 'LW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
    ],
    links: [
      [0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 6], [2, 5], [3, 5],
      [4, 7], [5, 6], [5, 7], [6, 7], [6, 8], [7, 10], [8, 9], [9, 10],
    ],
  },
  '4-2-3-1-wide': {
    id: '4-2-3-1-wide',
    name: '4-2-3-1 Wide',
    shortLabel: '4-2-3-1',
    description: 'Hansi Flick double-pivot press with a central #10 feeding three runners.',
    slots: [
      { slotIndex: 0, label: 'GK', roleTitle: 'Goalkeeper', x: 50, y: 88, acceptedPositions: ['GK'], availableRoles: ['Sweeper Keeper', 'Goalkeeper'], defaultRole: 'Sweeper Keeper' },
      { slotIndex: 1, label: 'LB', roleTitle: 'Left Back', x: 15, y: 69, acceptedPositions: ['LB', 'CB', 'RB'], availableRoles: ['Wingback', 'Fullback'], defaultRole: 'Wingback' },
      { slotIndex: 2, label: 'CB', roleTitle: 'Left Center Back', x: 38, y: 72, acceptedPositions: ['CB', 'CDM', 'LB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 3, label: 'CB', roleTitle: 'Right Center Back', x: 62, y: 72, acceptedPositions: ['CB', 'CDM', 'RB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Stopper' },
      { slotIndex: 4, label: 'RB', roleTitle: 'Right Back', x: 85, y: 69, acceptedPositions: ['RB', 'CB', 'LB'], availableRoles: ['Fullback', 'Wingback'], defaultRole: 'Fullback' },
      { slotIndex: 5, label: 'CDM', roleTitle: 'Left Pivot', x: 36, y: 52, acceptedPositions: ['CDM', 'CM', 'CB'], availableRoles: ['Deep-Lying Playmaker', 'Holding'], defaultRole: 'Deep-Lying Playmaker' },
      { slotIndex: 6, label: 'CM', roleTitle: 'Right Pivot', x: 64, y: 52, acceptedPositions: ['CM', 'CDM', 'CAM'], availableRoles: ['Box-to-Box', 'Deep-Lying Playmaker', 'Holding'], defaultRole: 'Box-to-Box' },
      { slotIndex: 7, label: 'CAM', roleTitle: 'Central #10', x: 50, y: 34, acceptedPositions: ['CAM', 'CM', 'ST'], availableRoles: ['Shadow Striker', 'Playmaker'], defaultRole: 'Shadow Striker' },
      { slotIndex: 8, label: 'LW', roleTitle: 'Left Mid/Wing', x: 16, y: 24, acceptedPositions: ['LW', 'RW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
      { slotIndex: 9, label: 'ST', roleTitle: 'Striker', x: 50, y: 12, acceptedPositions: ['ST', 'CAM', 'LW', 'RW'], availableRoles: ['Poacher', 'Advanced Forward', 'False 9'], defaultRole: 'Advanced Forward' },
      { slotIndex: 10, label: 'RW', roleTitle: 'Right Mid/Wing', x: 84, y: 24, acceptedPositions: ['RW', 'LW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
    ],
    links: [
      [0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 8], [2, 5], [3, 6],
      [4, 10], [5, 6], [5, 7], [6, 7], [7, 8], [7, 9], [7, 10], [8, 9], [9, 10],
    ],
  },
  '4-3-3-attack': {
    id: '4-3-3-attack',
    name: '4-3-3 Attack',
    shortLabel: '4-3-3 (CAM)',
    description: 'High-tempo attacking midfield triangle pushing two creative outlets behind the 9.',
    slots: [
      { slotIndex: 0, label: 'GK', roleTitle: 'Goalkeeper', x: 50, y: 88, acceptedPositions: ['GK'], availableRoles: ['Sweeper Keeper', 'Goalkeeper'], defaultRole: 'Sweeper Keeper' },
      { slotIndex: 1, label: 'LB', roleTitle: 'Left Back', x: 15, y: 69, acceptedPositions: ['LB', 'CB', 'RB'], availableRoles: ['Wingback', 'Fullback'], defaultRole: 'Wingback' },
      { slotIndex: 2, label: 'CB', roleTitle: 'Left Center Back', x: 38, y: 72, acceptedPositions: ['CB', 'CDM', 'LB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 3, label: 'CB', roleTitle: 'Right Center Back', x: 62, y: 72, acceptedPositions: ['CB', 'CDM', 'RB'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 4, label: 'RB', roleTitle: 'Right Back', x: 85, y: 69, acceptedPositions: ['RB', 'CB', 'LB'], availableRoles: ['Fullback', 'Wingback'], defaultRole: 'Wingback' },
      { slotIndex: 5, label: 'CM', roleTitle: 'Left CM', x: 28, y: 47, acceptedPositions: ['CM', 'CDM', 'CAM'], availableRoles: ['Box-to-Box', 'Deep-Lying Playmaker', 'Playmaker'], defaultRole: 'Box-to-Box' },
      { slotIndex: 6, label: 'CM', roleTitle: 'Right CM', x: 72, y: 47, acceptedPositions: ['CM', 'CDM', 'CAM'], availableRoles: ['Playmaker', 'Box-to-Box'], defaultRole: 'Playmaker' },
      { slotIndex: 7, label: 'CAM', roleTitle: 'Attacking #10', x: 50, y: 33, acceptedPositions: ['CAM', 'CM', 'LW', 'RW'], availableRoles: ['Shadow Striker', 'Playmaker', 'Half-Winger'], defaultRole: 'Playmaker' },
      { slotIndex: 8, label: 'LW', roleTitle: 'Left Wing', x: 17, y: 17, acceptedPositions: ['LW', 'RW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
      { slotIndex: 9, label: 'ST', roleTitle: 'Striker', x: 50, y: 12, acceptedPositions: ['ST', 'CAM', 'LW', 'RW'], availableRoles: ['False 9', 'Advanced Forward', 'Poacher'], defaultRole: 'False 9' },
      { slotIndex: 10, label: 'RW', roleTitle: 'Right Wing', x: 83, y: 17, acceptedPositions: ['RW', 'LW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
    ],
    links: [
      [0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 5], [2, 5], [3, 6],
      [4, 6], [5, 6], [5, 7], [6, 7], [5, 8], [6, 10], [7, 9], [8, 9], [9, 10],
    ],
  },
  '3-4-3-diamond': {
    id: '3-4-3-diamond',
    name: '3-4-3 Cruyff Diamond',
    shortLabel: '3-4-3',
    description: 'Cruyffian midfield diamond dominating possession with three ball-playing defenders.',
    slots: [
      { slotIndex: 0, label: 'GK', roleTitle: 'Goalkeeper', x: 50, y: 88, acceptedPositions: ['GK'], availableRoles: ['Sweeper Keeper', 'Goalkeeper'], defaultRole: 'Sweeper Keeper' },
      { slotIndex: 1, label: 'CB', roleTitle: 'Left CB', x: 24, y: 70, acceptedPositions: ['CB', 'LB', 'CDM'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 2, label: 'CB', roleTitle: 'Sweeper CB', x: 50, y: 73, acceptedPositions: ['CB', 'CDM'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 3, label: 'CB', roleTitle: 'Right CB', x: 76, y: 70, acceptedPositions: ['CB', 'RB', 'CDM'], availableRoles: ['Ball-Playing Defender', 'Stopper'], defaultRole: 'Stopper' },
      { slotIndex: 4, label: 'CDM', roleTitle: 'Diamond Base', x: 50, y: 55, acceptedPositions: ['CDM', 'CM', 'CB'], availableRoles: ['Deep-Lying Playmaker', 'Holding'], defaultRole: 'Deep-Lying Playmaker' },
      { slotIndex: 5, label: 'CM', roleTitle: 'Left Mid', x: 24, y: 42, acceptedPositions: ['CM', 'CDM', 'LB', 'LW'], availableRoles: ['Box-to-Box', 'Playmaker'], defaultRole: 'Box-to-Box' },
      { slotIndex: 6, label: 'CM', roleTitle: 'Right Mid', x: 76, y: 42, acceptedPositions: ['CM', 'CDM', 'RB', 'RW'], availableRoles: ['Playmaker', 'Half-Winger'], defaultRole: 'Playmaker' },
      { slotIndex: 7, label: 'CAM', roleTitle: 'Diamond Tip', x: 50, y: 31, acceptedPositions: ['CAM', 'CM', 'ST'], availableRoles: ['Playmaker', 'Shadow Striker'], defaultRole: 'Shadow Striker' },
      { slotIndex: 8, label: 'LW', roleTitle: 'Left Wing', x: 18, y: 17, acceptedPositions: ['LW', 'RW', 'CAM', 'ST'], availableRoles: ['Winger', 'Inside Forward'], defaultRole: 'Winger' },
      { slotIndex: 9, label: 'ST', roleTitle: 'False 9 / 9', x: 50, y: 12, acceptedPositions: ['ST', 'CAM', 'LW', 'RW'], availableRoles: ['False 9', 'Advanced Forward', 'Poacher'], defaultRole: 'False 9' },
      { slotIndex: 10, label: 'RW', roleTitle: 'Right Wing', x: 82, y: 17, acceptedPositions: ['RW', 'LW', 'CAM', 'ST'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
    ],
    links: [
      [0, 2], [1, 2], [2, 3], [1, 4], [2, 4], [3, 4], [4, 5], [4, 6],
      [5, 7], [6, 7], [5, 8], [6, 10], [7, 9], [8, 9], [9, 10],
    ],
  },
  '4-4-2-flat': {
    id: '4-4-2-flat',
    name: '4-4-2 Twin Strikers',
    shortLabel: '4-4-2',
    description: 'Compact defensive two-bank block with twin forwards attacking the box.',
    slots: [
      { slotIndex: 0, label: 'GK', roleTitle: 'Goalkeeper', x: 50, y: 88, acceptedPositions: ['GK'], availableRoles: ['Goalkeeper', 'Sweeper Keeper'], defaultRole: 'Sweeper Keeper' },
      { slotIndex: 1, label: 'LB', roleTitle: 'Left Back', x: 15, y: 69, acceptedPositions: ['LB', 'CB', 'RB'], availableRoles: ['Fullback', 'Wingback'], defaultRole: 'Fullback' },
      { slotIndex: 2, label: 'CB', roleTitle: 'Left CB', x: 38, y: 72, acceptedPositions: ['CB', 'CDM', 'LB'], availableRoles: ['Stopper', 'Ball-Playing Defender'], defaultRole: 'Ball-Playing Defender' },
      { slotIndex: 3, label: 'CB', roleTitle: 'Right CB', x: 62, y: 72, acceptedPositions: ['CB', 'CDM', 'RB'], availableRoles: ['Stopper', 'Ball-Playing Defender'], defaultRole: 'Stopper' },
      { slotIndex: 4, label: 'RB', roleTitle: 'Right Back', x: 85, y: 69, acceptedPositions: ['RB', 'CB', 'LB'], availableRoles: ['Fullback', 'Wingback'], defaultRole: 'Fullback' },
      { slotIndex: 5, label: 'LW', roleTitle: 'Left Wide Mid', x: 16, y: 42, acceptedPositions: ['LW', 'CM', 'CAM', 'LB'], availableRoles: ['Winger', 'Inside Forward'], defaultRole: 'Winger' },
      { slotIndex: 6, label: 'CM', roleTitle: 'Left CM', x: 38, y: 46, acceptedPositions: ['CM', 'CDM', 'CAM'], availableRoles: ['Deep-Lying Playmaker', 'Box-to-Box'], defaultRole: 'Deep-Lying Playmaker' },
      { slotIndex: 7, label: 'CM', roleTitle: 'Right CM', x: 62, y: 46, acceptedPositions: ['CM', 'CDM', 'CAM'], availableRoles: ['Box-to-Box', 'Playmaker'], defaultRole: 'Box-to-Box' },
      { slotIndex: 8, label: 'RW', roleTitle: 'Right Wide Mid', x: 84, y: 42, acceptedPositions: ['RW', 'CM', 'CAM', 'RB'], availableRoles: ['Inside Forward', 'Winger'], defaultRole: 'Inside Forward' },
      { slotIndex: 9, label: 'ST', roleTitle: 'Left Striker', x: 36, y: 15, acceptedPositions: ['ST', 'CAM', 'LW'], availableRoles: ['Advanced Forward', 'False 9'], defaultRole: 'False 9' },
      { slotIndex: 10, label: 'ST', roleTitle: 'Right Striker', x: 64, y: 15, acceptedPositions: ['ST', 'CAM', 'RW'], availableRoles: ['Poacher', 'Advanced Forward'], defaultRole: 'Poacher' },
    ],
    links: [
      [0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 5], [2, 6], [3, 7],
      [4, 8], [5, 6], [6, 7], [7, 8], [5, 9], [6, 9], [7, 10], [8, 10], [9, 10],
    ],
  },
};

export function getDefaultRolesForFormation(formationId: FormationId): FcIqRole[] {
  return FORMATIONS[formationId].slots.map((s) => s.defaultRole);
}

export function getRoleAffinity(
  player: PlayerCard,
  slot: PitchSlotConfig,
  assignedRole: FcIqRole
): RoleAffinity {
  const fit = getPositionFit(player, slot);
  if (fit === 'out') return 'Base';

  if (player.preferredRoles?.includes(assignedRole)) {
    return 'Role++';
  }

  // Natural positional role affinities
  if (fit === 'exact') {
    if (player.position === 'GK' && assignedRole === 'Sweeper Keeper') return 'Role++';
    if (player.position === 'CB' && assignedRole === 'Ball-Playing Defender' && player.stats.pas >= 78) return 'Role++';
    if (player.position === 'LB' && assignedRole === 'Wingback' && player.stats.pac >= 85) return 'Role++';
    if (player.position === 'RB' && assignedRole === 'Fullback' && player.stats.def >= 82) return 'Role++';
    if (player.position === 'CDM' && assignedRole === 'Deep-Lying Playmaker' && player.stats.pas >= 82) return 'Role++';
    if (player.position === 'CM' && (assignedRole === 'Playmaker' || assignedRole === 'Box-to-Box')) return 'Role++';
    if (player.position === 'CAM' && (assignedRole === 'Shadow Striker' || assignedRole === 'Playmaker' || assignedRole === 'Half-Winger')) return 'Role++';
    if ((player.position === 'LW' || player.position === 'RW') && assignedRole === 'Inside Forward' && player.stats.dri >= 84) return 'Role++';
    if (player.position === 'ST' && (assignedRole === 'Advanced Forward' || assignedRole === 'Poacher')) return 'Role++';
    return 'Role+';
  }

  return 'Role+';
}

export function getPositionFit(player: PlayerCard, slot: PitchSlotConfig): 'exact' | 'secondary' | 'out' {
  if (player.position === slot.label) return 'exact';
  if (player.secondaryPositions.includes(slot.label)) return 'secondary';
  if (slot.acceptedPositions.includes(player.position)) return 'secondary';
  return 'out';
}

export function getEffectivePlayerOvr(
  player: PlayerCard,
  slot: PitchSlotConfig,
  activeBoosts: MatchdayBoost[],
  progression?: PlayerProgression,
  assignedRole?: FcIqRole
): number {
  const fit = getPositionFit(player, slot);
  let penalty = 0;
  if (fit === 'secondary') penalty = -2;
  if (fit === 'out') penalty = -7;

  let boostDelta = 0;
  for (const boost of activeBoosts) {
    if (boost.pacBonus) boostDelta += 0.6;
    if (boost.pasBonus) boostDelta += 0.6;
    if (boost.defBonus) boostDelta += 0.6;
    if (boost.shoBonus) boostDelta += 0.6;
  }

  const ovrBonus = progression?.ovrBonus ?? 0;
  const sharpnessDelta = progression
    ? progression.sharpness >= 85
      ? 1.5
      : progression.sharpness >= 70
      ? 0.5
      : progression.sharpness < 45
      ? -1.5
      : 0
    : 0;

  let roleBonus = 0;
  if (assignedRole) {
    const affinity = getRoleAffinity(player, slot, assignedRole);
    if (affinity === 'Role++') roleBonus = 1.5;
    else if (affinity === 'Role+') roleBonus = 0.5;
  }

  return Math.max(
    50,
    Math.min(99, Math.round(player.ovr + ovrBonus + penalty + boostDelta + sharpnessDelta + roleBonus))
  );
}

function getPairLinkLevel(
  pA: PlayerCard,
  slotA: PitchSlotConfig,
  pB: PlayerCard,
  slotB: PitchSlotConfig
): ChemLinkLevel {
  const fitA = getPositionFit(pA, slotA);
  const fitB = getPositionFit(pB, slotB);

  if (fitA === 'out' || fitB === 'out') {
    return 'red';
  }

  let synergyScore = 0;
  if (pA.nationCode === pB.nationCode) synergyScore += 2;
  if (pA.synergyGroup === 'legend' || pB.synergyGroup === 'legend') synergyScore += 2;
  if (pA.synergyGroup === pB.synergyGroup) synergyScore += 2;
  if (
    (pA.synergyGroup === 'barca' && pB.synergyGroup === 'lamasia') ||
    (pA.synergyGroup === 'lamasia' && pB.synergyGroup === 'barca')
  ) {
    synergyScore += 2;
  }
  if (fitA === 'exact' && fitB === 'exact') synergyScore += 1;

  if (synergyScore >= 3) return 'green';
  if (synergyScore >= 1) return 'yellow';
  return 'red';
}

export function calculateSquadMetrics(
  startingXI: PlayerCard[],
  activeBoostIds: string[],
  formationId: FormationId = '4-3-3-holding',
  slotRoles?: FcIqRole[],
  progressionMap?: Record<string, PlayerProgression>
): SquadMetrics {
  const formation = FORMATIONS[formationId] ?? FORMATIONS['4-3-3-holding'];
  const activeBoosts = MATCHDAY_BOOSTS.filter((b) => activeBoostIds.includes(b.id));
  const roles = slotRoles && slotRoles.length === 11 ? slotRoles : getDefaultRolesForFormation(formation.id);

  const links = formation.links.map(([from, to]) => {
    const pA = startingXI[from];
    const pB = startingXI[to];
    if (!pA || !pB) {
      return { from, to, level: 'red' as ChemLinkLevel };
    }
    return {
      from,
      to,
      level: getPairLinkLevel(pA, formation.slots[from], pB, formation.slots[to]),
    };
  });

  const slotChemistry = startingXI.map((player, idx) => {
    if (!player) return 0;
    const slot = formation.slots[idx];
    const fit = getPositionFit(player, slot);
    if (fit === 'out') return 0;

    const connectedLinks = links.filter((l) => l.from === idx || l.to === idx);
    const greenCount = connectedLinks.filter((l) => l.level === 'green').length;
    const yellowCount = connectedLinks.filter((l) => l.level === 'yellow').length;

    let chem = fit === 'exact' ? 2 : 1;
    if (greenCount >= 1 || yellowCount >= 2 || player.synergyGroup === 'legend') {
      chem += 1;
    }
    return Math.min(3, chem);
  });

  const rawChem = slotChemistry.reduce((sum, c) => sum + c, 0);
  const chemBoost = activeBoosts.reduce((sum, b) => sum + (b.chemBonus ?? 0), 0);
  const totalChemistry = Math.min(33, rawChem + chemBoost);

  let fcIqBonusTotal = 0;
  const effectiveOvrs = startingXI.map((p, idx) => {
    if (!p) return 70;
    const slot = formation.slots[idx];
    const role = roles[idx];
    const affinity = getRoleAffinity(p, slot, role);
    if (affinity === 'Role++') fcIqBonusTotal += 2;
    else if (affinity === 'Role+') fcIqBonusTotal += 1;
    return getEffectivePlayerOvr(p, slot, activeBoosts, progressionMap?.[p.id], role);
  });

  const defIndices = formation.slots
    .filter((s) => ['GK', 'LB', 'CB', 'RB'].includes(s.label))
    .map((s) => s.slotIndex);
  const midIndices = formation.slots
    .filter((s) => ['CDM', 'CM', 'CAM'].includes(s.label))
    .map((s) => s.slotIndex);
  const attIndices = formation.slots
    .filter((s) => ['LW', 'RW', 'ST'].includes(s.label))
    .map((s) => s.slotIndex);

  const avg = (indices: number[]) =>
    indices.length > 0
      ? Math.round(indices.reduce((acc, i) => acc + effectiveOvrs[i], 0) / indices.length)
      : 80;

  const defOvr = avg(defIndices);
  const midOvr = avg(midIndices);
  const attOvr = avg(attIndices);

  const chemBonusToTeam = totalChemistry >= 30 ? 2 : totalChemistry >= 24 ? 1 : totalChemistry < 15 ? -2 : 0;
  const rawTeamOvr = Math.round(effectiveOvrs.reduce((a, b) => a + b, 0) / 11) + chemBonusToTeam;
  const teamOvr = Math.max(50, Math.min(99, rawTeamOvr));

  return {
    teamOvr,
    attOvr,
    midOvr,
    defOvr,
    totalChemistry,
    slotChemistry,
    fcIqBonusTotal,
    links,
  };
}
