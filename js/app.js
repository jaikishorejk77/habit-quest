// App shell: tab router, toasts, reminders, service worker registration.

const TABS = [
  { id: 'habits', label: 'Habits', icon: '🎯', render: (el) => Habits.renderHabitsScreen(el) },
  { id: 'sleep', label: 'Sleep', icon: '🌙', render: (el) => Sleep.renderSleepScreen(el) },
  { id: 'water', label: 'Water', icon: '💧', render: (el) => Water.renderWaterScreen(el) },
  { id: 'profile', label: 'Profile', icon: '⭐', render: (el) => Stats.renderStatsScreen(el) }
];

let activeTab = 'habits';
const dismissedReminders = new Set();

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function showLevelUp(level) {
  const el = document.createElement('div');
  el.className = 'toast level-up';
  el.textContent = `🎉 Level up! You're now level ${level}`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function showBadgeToast(badge) {
  const el = document.createElement('div');
  el.className = 'toast badge';
  el.textContent = `${badge.emoji} Badge unlocked: ${badge.name}`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function renderReminders() {
  const slot = document.getElementById('reminder-slot');
  const messages = Reminders.checkReminders().filter((m) => !dismissedReminders.has(m.id));
  slot.innerHTML = messages.map((m) => `
    <div class="reminder-banner" data-id="${m.id}">
      <span>${m.text}</span>
      <button data-dismiss="${m.id}">✕</button>
    </div>
  `).join('');
  slot.querySelectorAll('[data-dismiss]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dismissedReminders.add(btn.dataset.dismiss);
      renderReminders();
    });
  });
}

function refreshTabBadge() {
  // Placeholder hook for future tab-level indicators; reminders refresh independently.
  renderReminders();
}

function renderActiveScreen() {
  renderReminders();
  const content = document.getElementById('screen-content');
  const tab = TABS.find((t) => t.id === activeTab);
  tab.render(content);
}

function renderTabBar() {
  const bar = document.getElementById('tab-bar');
  bar.innerHTML = TABS.map((t) => `
    <button class="tab-btn ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}">
      <span class="tab-icon">${t.icon}</span>
      <span>${t.label}</span>
      <span class="tab-dot"></span>
    </button>
  `).join('');
  bar.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      renderTabBar();
      renderActiveScreen();
    });
  });
}

function init() {
  renderTabBar();
  renderActiveScreen();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') renderReminders();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch((err) => {
        console.warn('Service worker registration failed', err);
      });
    });
  }
}

window.App = { showToast, showLevelUp, showBadgeToast, refreshTabBadge, renderActiveScreen };

document.addEventListener('DOMContentLoaded', init);
