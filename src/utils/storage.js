const KEYS = {
  prefs: 'sathi_prefs_v1',
  progress: 'sathi_progress_v1',
};

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(KEYS.prefs);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(KEYS.prefs, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors on low-end devices
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEYS.progress);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    sessionsCount: 0,
    totalTurns: 0,
    savedKB: 0,
    masteryHistory: [],
    lastTopic: '',
  };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(KEYS.progress, JSON.stringify(progress));
  } catch {
    // ignore
  }
}
