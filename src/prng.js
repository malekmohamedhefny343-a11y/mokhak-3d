// Deterministic seeded PRNG based on YYYY-MM-DD local device date

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateString(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateString(dt);
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seedStr) {
  let a = hashString(seedStr);
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle(rng, arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const STORAGE_KEY = 'mokhak_3d_state_v1';

export function loadGameState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      solvedLevels: parsed.solvedLevels || {},
      dailyHistory: parsed.dailyHistory || {},
    };
  } catch {
    return defaultState();
  }
}

export function saveGameState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function defaultState() {
  return {
    currentLevel: 1,
    solvedLevels: {},
    dailyHistory: {}, // { 'YYYY-MM-DD': { attempts, hints, solvedAt } }
    streak: 0,
    lastDailySolved: null,
    soundEnabled: true,
    adBannerHidden: false,
  };
}

export function recordDailySolved(state, dateStr, attempts, hints) {
  const alreadySolved = Boolean(state.dailyHistory[dateStr]);
  state.dailyHistory[dateStr] = {
    attempts,
    hints,
    solvedAt: Date.now(),
  };

  if (!alreadySolved) {
    const prevDate = getPreviousDateString(dateStr);
    if (state.lastDailySolved === prevDate) {
      state.streak = (state.streak || 0) + 1;
    } else if (state.lastDailySolved !== dateStr) {
      state.streak = 1;
    }
    state.lastDailySolved = dateStr;
  }

  saveGameState(state);
  return state;
}

export function getActiveStreak(state, todayStr = getLocalDateString()) {
  if (!state.lastDailySolved) return 0;
  const prevDate = getPreviousDateString(todayStr);
  if (state.lastDailySolved === todayStr || state.lastDailySolved === prevDate) {
    return state.streak || 0;
  }
  return 0;
}
