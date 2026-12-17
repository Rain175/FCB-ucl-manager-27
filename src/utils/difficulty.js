export const DEFAULT_SETTINGS = {
  difficulty: 70,
  muted: false,
  defaultSimSpeed: 1,
  showMatchHints: true,
};

export const DIFFICULTY_PRESETS = [
  {
    id: 'casual',
    label: 'Casual',
    value: 25,
    description: 'Relaxed opponents, lighter fatigue, and a patient Board.',
  },
  {
    id: 'competitive',
    label: 'Competitive',
    value: 45,
    description: 'Balanced tactical AI, moderate stamina drain, and fair expectations.',
  },
  {
    id: 'hard',
    label: 'Tactical Hard',
    value: 70,
    description: 'Clinical rivals, rotation-demanding fatigue & injuries, and strict Board stakes.',
  },
  {
    id: 'nightmare',
    label: 'Camp Nou Nightmare',
    value: 92,
    description: 'Relentless pressing, razor-thin highlights, steep fines, and volatile ultimatums.',
  },
];

export function clampDifficulty(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return DEFAULT_SETTINGS.difficulty;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function getDifficultyProfile(rawDifficulty = DEFAULT_SETTINGS.difficulty) {
  const value = clampDifficulty(rawDifficulty);

  let tierLabel = 'Tactical Hard';
  let colorClass = 'text-amber-300';
  if (value <= 30) {
    tierLabel = 'Casual';
    colorClass = 'text-emerald-400';
  } else if (value <= 55) {
    tierLabel = 'Competitive';
    colorClass = 'text-cyan-300';
  } else if (value <= 80) {
    tierLabel = 'Tactical Hard';
    colorClass = 'text-amber-300';
  } else {
    tierLabel = 'Camp Nou Nightmare';
    colorClass = 'text-rose-400';
  }

  // Opponent effective rating modifier (-1.9 on 25, +2.4 on 70, +4.5 on 92)
  const oppRatingDelta = Number(((value - 45) * 0.095).toFixed(2));
  // Highlight success percentage shift (+3 on 25, -4 on 70, -8 on 92)
  const highlightSuccessDelta = Math.round((45 - value) * 0.17);
  // Stamina drain multiplier (0.89x on 25, 1.14x on 70, 1.26x on 92)
  const staminaDrainMult = Number((1 + (value - 45) * 0.0055).toFixed(2));
  // Reward cash tightening on higher difficulties
  const rewardBudgetMult = value >= 80 ? 0.72 : value >= 60 ? 0.85 : value >= 40 ? 0.95 : 1.1;
  // Board confidence penalty multiplier on losses / exits
  const boardPenaltyMult = value >= 80 ? 1.4 : value >= 60 ? 1.2 : value >= 40 ? 1.0 : 0.75;
  // Fitness threshold under which starters risk muscle injuries
  const injuryRiskThreshold = value >= 80 ? 66 : value >= 60 ? 60 : value >= 40 ? 54 : 46;
  // Base injury probability per fatigued starter
  const injuryRiskRate = value >= 80 ? 0.24 : value >= 60 ? 0.17 : value >= 40 ? 0.11 : 0.05;
  // Board Confidence threshold at or below which the Manager is sacked
  const sackThreshold = value >= 80 ? 25 : value >= 60 ? 18 : value >= 40 ? 12 : 6;
  // Away fortress bonus for rivals
  const rivalHomeEdge = value >= 65 ? 0.34 : 0.25;

  return {
    value,
    tierLabel,
    colorClass,
    oppRatingDelta,
    highlightSuccessDelta,
    staminaDrainMult,
    rewardBudgetMult,
    boardPenaltyMult,
    injuryRiskThreshold,
    injuryRiskRate,
    sackThreshold,
    rivalHomeEdge,
  };
}
