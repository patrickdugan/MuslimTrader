const STORAGE_KEY = "sands-of-bayah-save";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeStoryCampaignState(savedState, fallbackState) {
  const merged = {
    ...(fallbackState || {}),
    ...(savedState || {})
  };

  return Object.fromEntries(
    Object.entries(merged).map(([campaignId, campaignState]) => [
      campaignId,
      {
        currentEncounterId: campaignState?.currentEncounterId || "",
        currentSpoolId: campaignState?.currentSpoolId || "",
        history: Array.isArray(campaignState?.history) ? campaignState.history.slice(0, 6) : []
      }
    ])
  );
}

export function loadCampaignState(initialState) {
  const fallback = clone(initialState);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const saved = JSON.parse(raw);
    return {
      ...fallback,
      ...saved,
      troops: {
        ...fallback.troops,
        ...(saved.troops || {})
      },
      reputations: {
        ...fallback.reputations,
        ...(saved.reputations || {})
      },
      storyFlags: {
        ...fallback.storyFlags,
        ...(saved.storyFlags || {})
      },
      storyCompletedEncounters: Array.isArray(saved.storyCompletedEncounters)
        ? saved.storyCompletedEncounters
        : fallback.storyCompletedEncounters,
      storyCampaignState: normalizeStoryCampaignState(saved.storyCampaignState, fallback.storyCampaignState),
      completedQuests: Array.isArray(saved.completedQuests) ? saved.completedQuests : fallback.completedQuests,
      log: Array.isArray(saved.log) ? saved.log.slice(0, 8) : fallback.log
    };
  } catch {
    return fallback;
  }
}

export function saveCampaignState(state) {
  const snapshot = clone(state);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearCampaignState() {
  window.localStorage.removeItem(STORAGE_KEY);
}
