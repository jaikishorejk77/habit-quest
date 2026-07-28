// Profile / stats screen: level, XP bar, badges, streak overview.

function badgeCardHtml(badge, unlocked) {
  return `
    <div class="badge-card ${unlocked ? 'unlocked' : 'locked'}" title="${badge.desc}">
      <div class="badge-emoji">${unlocked ? badge.emoji : '🔒'}</div>
      <div class="badge-name">${badge.name}</div>
    </div>
  `;
}

function streakRowHtml(habit) {
  return `
    <div class="streak-row">
      <span>${habit.emoji} ${habit.name}</span>
      <span>🔥 ${habit.currentStreak} (best ${habit.bestStreak})</span>
    </div>
  `;
}

function renderStatsScreen(container) {
  const state = Store.getState();
  Habits.refreshStreaks(state);
  const { level, xpIntoLevel, xpForNextLevel } = Gamification.computeLevel(state.gamification.totalXp);
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);
  const unlockedIds = new Set(state.gamification.unlockedBadges.map((b) => b.id));

  const topStreaks = [...state.habits].sort((a, b) => b.currentStreak - a.currentStreak);

  container.innerHTML = `
    <div class="screen-header"><h2>Profile</h2></div>

    <div class="card center-content">
      <div class="level-badge">Lv ${level}</div>
      <div class="xp-bar-track">
        <div class="xp-bar-fill" style="width:${pct}%"></div>
      </div>
      <p class="muted">${xpIntoLevel} / ${xpForNextLevel} XP to next level</p>
      <p class="muted">Total XP earned: ${state.gamification.totalXp}</p>
    </div>

    <div class="card">
      <h3>Streaks</h3>
      ${topStreaks.length ? topStreaks.map(streakRowHtml).join('') : '<p class="empty-state">No habits yet.</p>'}
    </div>

    <div class="card">
      <h3>Badges (${unlockedIds.size}/${Gamification.BADGES.length})</h3>
      <div class="badge-grid">
        ${Gamification.BADGES.map((b) => badgeCardHtml(b, unlockedIds.has(b.id))).join('')}
      </div>
    </div>

    <div class="card">
      <h3>Data</h3>
      <button id="export-btn" class="text-btn">Export backup (JSON)</button>
      <label class="text-btn file-import-label">Import backup
        <input type="file" id="import-input" accept="application/json" hidden />
      </label>
    </div>
  `;

  container.querySelector('#export-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(Store.getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitquest-backup-${Store.todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  container.querySelector('#import-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.habits)) throw new Error('Invalid backup file');
      Store.updateState((state) => Object.assign(state, parsed));
      window.App.renderActiveScreen();
      window.App.showToast('Backup imported');
    } catch (err) {
      window.App.showToast('Import failed: invalid file');
    }
  });
}

window.Stats = { renderStatsScreen };
