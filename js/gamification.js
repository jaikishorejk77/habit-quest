// XP, levels and badges. Pure functions over the store's state where possible.

const XP_HABIT_BASE = 10;
const XP_STREAK_BONUS_PER_DAY = 2;
const XP_STREAK_BONUS_CAP_DAYS = 10; // bonus stops growing past a 10-day streak
const XP_WATER_GOAL = 15;
const XP_SLEEP_LOG = 10;
const XP_SLEEP_HEALTHY_BONUS = 10;

const BADGES = [
  { id: 'first_habit', emoji: '🌱', name: 'Seedling', desc: 'Create your first habit' },
  { id: 'first_completion', emoji: '✅', name: 'Getting Started', desc: 'Complete a habit for the first time' },
  { id: 'streak_7', emoji: '🔥', name: 'On Fire', desc: 'Reach a 7-day streak on any habit' },
  { id: 'streak_30', emoji: '🏆', name: 'Unstoppable', desc: 'Reach a 30-day streak on any habit' },
  { id: 'century', emoji: '💯', name: 'Centurion', desc: 'Log 100 total habit completions' },
  { id: 'hydration_hero', emoji: '💧', name: 'Hydration Hero', desc: 'Hit your water goal on 7 different days' },
  { id: 'well_rested', emoji: '😴', name: 'Well Rested', desc: 'Log 7 nights within your healthy sleep range' },
  { id: 'perfect_day', emoji: '⭐', name: 'Perfect Day', desc: 'Complete every active habit in a single day' },
  { id: 'level_5', emoji: '🥈', name: 'Level 5', desc: 'Reach level 5' },
  { id: 'level_10', emoji: '🥇', name: 'Level 10', desc: 'Reach level 10' }
];

function xpForLevel(level) {
  return level * 100;
}

function computeLevel(totalXp) {
  let level = 1;
  let remaining = totalXp;
  let needed = xpForLevel(level);
  while (remaining >= needed) {
    remaining -= needed;
    level++;
    needed = xpForLevel(level);
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: needed };
}

function habitCompletionXp(streak) {
  const bonusDays = Math.min(streak, XP_STREAK_BONUS_CAP_DAYS);
  return XP_HABIT_BASE + bonusDays * XP_STREAK_BONUS_PER_DAY;
}

// Awards XP, updates level, returns { leveledUp, newLevel, xpAwarded }
function awardXp(state, amount) {
  const before = computeLevel(state.gamification.totalXp).level;
  state.gamification.totalXp += amount;
  const after = computeLevel(state.gamification.totalXp);
  state.gamification.level = after.level;
  return { leveledUp: after.level > before, newLevel: after.level, xpAwarded: amount };
}

function countTotalCompletions(state) {
  return state.habits.reduce((sum, h) => sum + Object.keys(h.completions || {}).length, 0);
}

function countWaterGoalDaysMet(state) {
  const { goalMl, logs } = state.water;
  return Object.keys(logs).filter((date) => {
    const total = (logs[date] || []).reduce((s, l) => s + l.amountMl, 0);
    return total >= goalMl;
  }).length;
}

function countHealthySleepNights(state) {
  const { goalHours, logs } = state.sleep;
  return Object.values(logs).filter((l) => l && Math.abs(l.durationHours - goalHours) <= 1).length;
}

function isPerfectDayToday(state) {
  const today = Store.todayISO();
  const active = state.habits;
  if (active.length === 0) return false;
  return active.every((h) => h.completions && h.completions[today]);
}

// Evaluates all badge conditions, unlocks any newly-earned ones, returns the list of newly unlocked badges.
function checkBadges(state) {
  const unlockedIds = new Set(state.gamification.unlockedBadges.map((b) => b.id));
  const newly = [];

  const conditions = {
    first_habit: () => state.habits.length >= 1,
    first_completion: () => countTotalCompletions(state) >= 1,
    streak_7: () => state.habits.some((h) => h.currentStreak >= 7),
    streak_30: () => state.habits.some((h) => h.currentStreak >= 30),
    century: () => countTotalCompletions(state) >= 100,
    hydration_hero: () => countWaterGoalDaysMet(state) >= 7,
    well_rested: () => countHealthySleepNights(state) >= 7,
    perfect_day: () => isPerfectDayToday(state),
    level_5: () => state.gamification.level >= 5,
    level_10: () => state.gamification.level >= 10
  };

  for (const badge of BADGES) {
    if (unlockedIds.has(badge.id)) continue;
    const check = conditions[badge.id];
    if (check && check()) {
      const record = { id: badge.id, unlockedAt: new Date().toISOString() };
      state.gamification.unlockedBadges.push(record);
      newly.push(badge);
    }
  }
  return newly;
}

window.Gamification = {
  BADGES,
  computeLevel,
  habitCompletionXp,
  awardXp,
  checkBadges,
  XP_WATER_GOAL,
  XP_SLEEP_LOG,
  XP_SLEEP_HEALTHY_BONUS,
  countTotalCompletions,
  countWaterGoalDaysMet,
  countHealthySleepNights
};
