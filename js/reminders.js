// In-app (not push) reminders. Checked whenever the tab becomes visible.

const WATER_REMINDER_GAP_HOURS = 3;
const BEDTIME_REMINDER_HOUR = 21; // 9pm local

function hoursSinceLastWaterLog(state) {
  const today = Store.todayISO();
  const logs = state.water.logs[today] || [];
  if (!logs.length) return Infinity;
  const last = new Date(logs[logs.length - 1].time);
  return (Date.now() - last.getTime()) / 3600000;
}

function checkReminders() {
  const state = Store.getState();
  const now = new Date();
  const messages = [];

  const waterTotal = Water.todayTotalMl(state);
  if (waterTotal < state.water.goalMl && hoursSinceLastWaterLog(state) >= WATER_REMINDER_GAP_HOURS) {
    messages.push({ id: 'water', text: `💧 It's been a while — you're at ${waterTotal}/${state.water.goalMl}ml today.` });
  }

  const today = Store.todayISO();
  if (now.getHours() >= BEDTIME_REMINDER_HOUR && !state.sleep.logs[today]) {
    messages.push({ id: 'bedtime', text: `🛏️ Getting late — check the Sleep tab for your ideal bedtime.` });
  }

  const pendingHabits = state.habits.filter((h) => Habits.isRequiredDay(h, today) && !h.completions[today]);
  if (now.getHours() >= 18 && pendingHabits.length > 0) {
    messages.push({ id: 'habits', text: `🎯 ${pendingHabits.length} habit${pendingHabits.length > 1 ? 's' : ''} still open today.` });
  }

  return messages;
}

window.Reminders = { checkReminders };
