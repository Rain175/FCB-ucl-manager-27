import { DEFAULT_SETTINGS, clampDifficulty } from './difficulty';

export const SLOTS_STORAGE_KEY = 'barca_ucl_career_slots_v1';
export const LEGACY_STORAGE_KEY = 'barca_ucl_manager_27_save_v1';

export const SLOT_IDS = ['slot-1', 'slot-2', 'slot-3', 'slot-4'];

export function createEmptySlotStore() {
  return {
    activeSlotId: null,
    playerCareerUnlocked: false,
    settings: { ...DEFAULT_SETTINGS },
    slots: {
      'slot-1': null,
      'slot-2': null,
      'slot-3': null,
      'slot-4': null,
    },
  };
}

export function hasCompletedManagerRun(careerState) {
  if (!careerState || careerState.mode === 'PLAYER') return false;
  return (
    (careerState.uclTitlesWon ?? 0) >= 1 ||
    (careerState.managerSeasonsCompleted ?? 0) >= 1
  );
}

export function buildSlotEnvelope(slotId, careerState) {
  const isPlayer = careerState.mode === 'PLAYER';
  const pro = isPlayer
    ? careerState.clubRoster?.find((p) => p.id === careerState.proPlayerId)
    : null;
  const prog = pro ? careerState.progression?.[pro.id] : null;
  const proOvr = pro ? pro.ovr + (prog?.ovrBonus ?? 0) : null;
  const isSacked = !isPlayer && careerState.campaignStatus === 'SACKED';

  return {
    slotId,
    mode: isPlayer ? 'PLAYER' : 'MANAGER',
    title: isPlayer && pro ? pro.name : 'FC Barcelona Manager',
    subtitle:
      isPlayer && pro
        ? `${pro.position} · #${pro.shirtNumber} · ${careerState.proProfile?.clubName ?? 'FC Barcelona'}`
        : isSacked
        ? 'Dismissed by Board'
        : 'First-Team Manager',
    ovr: proOvr,
    security: isPlayer ? careerState.proProfile?.jobSecurity ?? 46 : careerState.boardConfidence ?? 78,
    securityLabel: isPlayer
      ? careerState.proProfile?.squadStatus ?? 'Prospect'
      : isSacked
      ? 'Sacked'
      : `Board ${careerState.boardConfidence ?? 78}%`,
    lettersCount: !isPlayer ? careerState.unlockedLetterIds?.length ?? 0 : 0,
    campaignStatus: careerState.campaignStatus ?? 'ACTIVE',
    seasonStartYear: careerState.seasonStartYear ?? 2026,
    currentDate: careerState.currentDate ?? '2026-07-01',
    record: `${careerState.wins ?? 0}W-${careerState.draws ?? 0}D-${careerState.losses ?? 0}L`,
    updatedAt: new Date().toISOString(),
    careerState,
  };
}

export function saveSlotStore(store) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

export function loadSlotStore(normalizeCareerFn, buildDefaultManagerFn) {
  if (typeof window === 'undefined') return createEmptySlotStore();

  try {
    const rawSlots = window.localStorage.getItem(SLOTS_STORAGE_KEY);
    if (rawSlots) {
      const parsed = JSON.parse(rawSlots);
      if (parsed && parsed.slots) {
        const normalizedSlots = {};
        let completedRunDetected = Boolean(parsed.playerCareerUnlocked);

        SLOT_IDS.forEach((id) => {
          const env = parsed.slots[id];
          if (env && env.careerState) {
            const hydrated = normalizeCareerFn(env.careerState);
            if (hasCompletedManagerRun(hydrated)) {
              completedRunDetected = true;
            }
            normalizedSlots[id] = buildSlotEnvelope(id, hydrated);
          } else {
            normalizedSlots[id] = null;
          }
        });

        const activeId =
          parsed.activeSlotId && normalizedSlots[parsed.activeSlotId]
            ? parsed.activeSlotId
            : SLOT_IDS.find((id) => normalizedSlots[id] !== null) ?? null;

        const mergedSettings = {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
          difficulty: clampDifficulty(
            parsed.settings?.difficulty ?? DEFAULT_SETTINGS.difficulty
          ),
        };

        return {
          activeSlotId: activeId,
          playerCareerUnlocked: completedRunDetected,
          settings: mergedSettings,
          slots: normalizedSlots,
        };
      }
    }

    // One-time migration from legacy single-save key into Slot 1
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (legacyParsed && legacyParsed.clubRoster && legacyParsed.startingXIIds) {
        const migratedState = normalizeCareerFn({
          ...legacyParsed,
          mode: legacyParsed.mode === 'PLAYER' ? 'PLAYER' : 'MANAGER',
        });
        const migratedStore = {
          activeSlotId: 'slot-1',
          playerCareerUnlocked: hasCompletedManagerRun(migratedState),
          settings: {
            ...DEFAULT_SETTINGS,
            muted: Boolean(migratedState.muted),
          },
          slots: {
            'slot-1': buildSlotEnvelope('slot-1', migratedState),
            'slot-2': null,
            'slot-3': null,
            'slot-4': null,
          },
        };
        saveSlotStore(migratedStore);
        return migratedStore;
      }
    }
  } catch {
    // Fall back to fresh Manager save in Slot 1
  }

  // Fresh launch: start immediately in Manager Career Slot 1 (main gameplay)
  if (typeof buildDefaultManagerFn === 'function') {
    const freshManager = normalizeCareerFn(buildDefaultManagerFn());
    const freshStore = {
      activeSlotId: 'slot-1',
      playerCareerUnlocked: false,
      settings: { ...DEFAULT_SETTINGS },
      slots: {
        'slot-1': buildSlotEnvelope('slot-1', freshManager),
        'slot-2': null,
        'slot-3': null,
        'slot-4': null,
      },
    };
    saveSlotStore(freshStore);
    return freshStore;
  }

  return createEmptySlotStore();
}
