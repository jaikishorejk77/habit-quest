// Central data layer. Every read/write to persisted state goes through here.
const STORAGE_KEY = 'habitquest.v1';

const DEFAULT_STATE = {
  schemaVersion: 1,
  habits: [],
  gamification: {
    totalXp: 0,
    level: 1,
    unlockedBadges: [] // [{ id, unlockedAt }]
  },
  water: {
    goalMl: 2000,
    logs: {} // { 'YYYY-MM-DD': [{ amountMl, time }] }
  },
  sleep: {
    goalHours: 8,
    logs: {} // { 'YYYY-MM-DD': { bedtime, wake, durationHours } }
  },
  settings: {
    theme: 'auto',
    lastWaterReminderCheck: null
  }
};

// Formats a Date as a local (not UTC) YYYY-MM-DD string.
function dateToLocalISO(d) {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function todayISO() {
  return dateToLocalISO(new Date());
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    // shallow-merge with defaults so new fields introduced later don't crash old data
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      gamification: { ...DEFAULT_STATE.gamification, ...(parsed.gamification || {}) },
      water: { ...DEFAULT_STATE.water, ...(parsed.water || {}) },
      sleep: { ...DEFAULT_STATE.sleep, ...(parsed.sleep || {}) },
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) }
    };
  } catch (err) {
    console.error('Failed to load state, resetting.', err);
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
const listeners = new Set();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

function getState() {
  return state;
}

function updateState(mutator) {
  mutator(state);
  saveState();
}

function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

window.Store = { getState, updateState, onStateChange, todayISO, dateToLocalISO, uid };
