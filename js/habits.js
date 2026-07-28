// Habit CRUD, streak math, and the Habits screen.

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EMOJI_CHOICES = ['💪', '📚', '🧘', '🏃', '🥗', '💧', '🛏️', '🧹', '🎯', '✍️', '🎸', '🚭'];

function isRequiredDay(habit, dateISO) {
  if (habit.frequency.type === 'daily') return true;
  const dow = new Date(dateISO + 'T00:00:00').getDay();
  return habit.frequency.days.includes(dow);
}

function computeCurrentStreak(habit) {
  let current = 0;
  let checkingToday = true;
  const cursor = new Date(Store.todayISO() + 'T00:00:00');
  const createdISO = habit.createdAt.slice(0, 10);
  for (let i = 0; i < 3650; i++) {
    const iso = Store.dateToLocalISO(cursor);
    if (iso < createdISO) break;
    if (isRequiredDay(habit, iso)) {
      const done = !!habit.completions[iso];
      if (done) {
        current++;
      } else if (!checkingToday) {
        break;
      }
    }
    checkingToday = false;
    cursor.setDate(cursor.getDate() - 1);
  }
  return current;
}

function computeBestStreak(habit) {
  let best = 0;
  let running = 0;
  const cursor = new Date(habit.createdAt.slice(0, 10) + 'T00:00:00');
  const end = new Date(Store.todayISO() + 'T00:00:00');
  while (cursor <= end) {
    const iso = Store.dateToLocalISO(cursor);
    if (isRequiredDay(habit, iso)) {
      if (habit.completions[iso]) {
        running++;
        best = Math.max(best, running);
      } else {
        running = 0;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return best;
}

function refreshStreaks(state) {
  state.habits.forEach((h) => {
    h.currentStreak = computeCurrentStreak(h);
    h.bestStreak = computeBestStreak(h);
  });
}

function addHabit(name, emoji, frequency) {
  Store.updateState((state) => {
    state.habits.push({
      id: Store.uid(),
      name,
      emoji: emoji || '🎯',
      frequency,
      createdAt: Store.todayISO(),
      completions: {},
      currentStreak: 0,
      bestStreak: 0
    });
    Gamification.checkBadges(state);
  });
}

function deleteHabit(id) {
  Store.updateState((state) => {
    state.habits = state.habits.filter((h) => h.id !== id);
  });
}

// Returns { leveledUp, newLevel, newBadges } for the caller to show toasts.
function toggleHabitCompletion(id) {
  const today = Store.todayISO();
  let result = { leveledUp: false, newLevel: null, newBadges: [], nowComplete: false };
  Store.updateState((state) => {
    const habit = state.habits.find((h) => h.id === id);
    if (!habit) return;
    const wasComplete = !!habit.completions[today];
    if (wasComplete) {
      delete habit.completions[today];
    } else {
      habit.completions[today] = true;
    }
    refreshStreaks(state);
    result.nowComplete = !wasComplete;

    if (!wasComplete) {
      const xp = Gamification.habitCompletionXp(habit.currentStreak);
      const xpResult = Gamification.awardXp(state, xp);
      result.leveledUp = xpResult.leveledUp;
      result.newLevel = xpResult.newLevel;
    }
    result.newBadges = Gamification.checkBadges(state);
  });
  return result;
}

function heatmapHtml(habit) {
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 55);
  for (let i = 0; i < 56; i++) {
    const iso = Store.dateToLocalISO(cursor);
    const done = !!habit.completions[iso];
    const required = isRequiredDay(habit, iso);
    days.push(`<span class="heat-cell ${done ? 'done' : required ? 'missed' : 'na'}" title="${iso}"></span>`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return `<div class="heatmap">${days.join('')}</div>`;
}

function habitCardHtml(habit) {
  const today = Store.todayISO();
  const doneToday = !!habit.completions[today];
  const freqLabel = habit.frequency.type === 'daily'
    ? 'Every day'
    : habit.frequency.days.map((d) => DAY_LABELS[d]).join(', ');
  return `
    <div class="card habit-card" data-id="${habit.id}">
      <div class="habit-row">
        <button class="check-btn ${doneToday ? 'checked' : ''}" data-action="toggle" data-id="${habit.id}" aria-label="Toggle complete">
          ${doneToday ? '✓' : ''}
        </button>
        <div class="habit-info">
          <div class="habit-name">${habit.emoji} ${escapeHtml(habit.name)}</div>
          <div class="habit-meta">${freqLabel} · 🔥 ${habit.currentStreak} streak · best ${habit.bestStreak}</div>
        </div>
        <button class="icon-btn delete-btn" data-action="delete" data-id="${habit.id}" aria-label="Delete habit">🗑️</button>
      </div>
      ${heatmapHtml(habit)}
    </div>
  `;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function habitFormHtml() {
  const emojiButtons = EMOJI_CHOICES.map((e, i) =>
    `<button type="button" class="emoji-choice ${i === 0 ? 'selected' : ''}" data-emoji="${e}">${e}</button>`
  ).join('');
  const dayToggles = DAY_LABELS.map((label, i) =>
    `<button type="button" class="day-toggle" data-day="${i}">${label}</button>`
  ).join('');
  return `
    <form id="habit-form" class="card form-card">
      <h3>New habit</h3>
      <input type="text" id="habit-name" placeholder="Habit name (e.g. Drink water)" maxlength="40" required />
      <div class="emoji-picker">${emojiButtons}</div>
      <div class="freq-toggle">
        <button type="button" class="freq-btn selected" data-freq="daily">Every day</button>
        <button type="button" class="freq-btn" data-freq="weekly">Specific days</button>
      </div>
      <div class="day-picker hidden" id="day-picker">${dayToggles}</div>
      <button type="submit" class="primary-btn">Add habit</button>
    </form>
  `;
}

function renderHabitsScreen(container) {
  const state = Store.getState();
  refreshStreaks(state);
  const list = state.habits.length
    ? state.habits.map(habitCardHtml).join('')
    : `<p class="empty-state">No habits yet — add your first quest below.</p>`;

  container.innerHTML = `
    <div class="screen-header">
      <h2>Today's Habits</h2>
    </div>
    <div id="habit-list">${list}</div>
    ${habitFormHtml()}
  `;

  container.querySelectorAll('[data-action="toggle"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const result = toggleHabitCompletion(btn.dataset.id);
      renderHabitsScreen(container);
      if (result.nowComplete) window.App.showToast(`+XP earned!`);
      if (result.leveledUp) window.App.showLevelUp(result.newLevel);
      result.newBadges.forEach((b) => window.App.showBadgeToast(b));
      window.App.refreshTabBadge();
    });
  });

  container.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('Delete this habit? This cannot be undone.')) {
        deleteHabit(btn.dataset.id);
        renderHabitsScreen(container);
      }
    });
  });

  let selectedEmoji = EMOJI_CHOICES[0];
  let selectedFreq = 'daily';
  const selectedDays = new Set();

  container.querySelectorAll('.emoji-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.emoji-choice').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedEmoji = btn.dataset.emoji;
    });
  });

  const dayPicker = container.querySelector('#day-picker');
  container.querySelectorAll('.freq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.freq-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedFreq = btn.dataset.freq;
      dayPicker.classList.toggle('hidden', selectedFreq !== 'weekly');
    });
  });

  container.querySelectorAll('.day-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const day = Number(btn.dataset.day);
      if (selectedDays.has(day)) {
        selectedDays.delete(day);
        btn.classList.remove('selected');
      } else {
        selectedDays.add(day);
        btn.classList.add('selected');
      }
    });
  });

  const form = container.querySelector('#habit-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = container.querySelector('#habit-name');
    const name = nameInput.value.trim();
    if (!name) return;
    const frequency = selectedFreq === 'daily'
      ? { type: 'daily' }
      : { type: 'weekly', days: selectedDays.size ? Array.from(selectedDays) : [1, 2, 3, 4, 5, 6, 0] };
    addHabit(name, selectedEmoji, frequency);
    renderHabitsScreen(container);
    window.App.refreshTabBadge();
  });
}

window.Habits = { renderHabitsScreen, refreshStreaks, isRequiredDay };
