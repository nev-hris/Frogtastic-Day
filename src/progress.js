// ------------------------------------------------------------
// Saves which levels are fully beaten (all 3 ticks done).
// Uses localStorage, so it survives closing the browser.
// ------------------------------------------------------------

const SAVE_KEY = 'frogtastic-day-progress';

function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) || [];
  } catch {
    return []; // storage blocked or broken → just start fresh
  }
}

function save(beatenLevels) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(beatenLevels));
  } catch {
    // storage blocked (e.g. private mode): the game still works, it just won't remember
  }
}

export function isBeaten(levelNumber) {
  return load().includes(levelNumber);
}

// Level 1 is always open. Every other level opens once the one before it is beaten.
export function isUnlocked(levelNumber) {
  return levelNumber === 1 || isBeaten(levelNumber - 1);
}

export function markBeaten(levelNumber) {
  const beaten = load();
  if (!beaten.includes(levelNumber)) {
    beaten.push(levelNumber);
    save(beaten);
  }
}

export function resetProgress() {
  save([]);
}

// ---------- settings ----------

const VOLUME_KEY = 'frogtastic-day-volume';

export function loadVolume() {
  try {
    const saved = localStorage.getItem(VOLUME_KEY);
    return saved === null ? 0.8 : Number(saved);
  } catch {
    return 0.8;
  }
}

export function saveVolume(value) {
  try {
    localStorage.setItem(VOLUME_KEY, String(value));
  } catch {
    // ignore
  }
}
