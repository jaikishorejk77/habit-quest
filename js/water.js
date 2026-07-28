// Water intake logger.

const QUICK_ADD_ML = [150, 250, 500, 750];

function todayTotalMl(state) {
  const today = Store.todayISO();
  const logs = state.water.logs[today] || [];
  return logs.reduce((s, l) => s + l.amountMl, 0);
}

function logWater(amountMl) {
  const today = Store.todayISO();
  let result = { leveledUp: false, newLevel: null, newBadges: [], goalJustMet: false };
  Store.updateState((state) => {
    const before = todayTotalMl(state);
    if (!state.water.logs[today]) state.water.logs[today] = [];
    state.water.logs[today].push({ amountMl, time: new Date().toISOString() });
    const after = todayTotalMl(state);

    if (before < state.water.goalMl && after >= state.water.goalMl) {
      result.goalJustMet = true;
      const xpResult = Gamification.awardXp(state, Gamification.XP_WATER_GOAL);
      result.leveledUp = xpResult.leveledUp;
      result.newLevel = xpResult.newLevel;
    }
    result.newBadges = Gamification.checkBadges(state);
  });
  return result;
}

function undoLastWaterLog() {
  const today = Store.todayISO();
  Store.updateState((state) => {
    const logs = state.water.logs[today];
    if (logs && logs.length) logs.pop();
  });
}

function historyChartHtml() {
  const state = Store.getState();
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 6);
  for (let i = 0; i < 7; i++) {
    const iso = Store.dateToLocalISO(cursor);
    const logs = state.water.logs[iso] || [];
    const total = logs.reduce((s, l) => s + l.amountMl, 0);
    const pct = Math.min(100, (total / state.water.goalMl) * 100);
    const label = cursor.toLocaleDateString(undefined, { weekday: 'short' });
    days.push(`<div class="bar-col"><div class="bar ${pct >= 100 ? 'goal-met' : ''}" style="height:${pct}%" title="${iso}: ${total}ml"></div><span class="bar-label">${label}</span></div>`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return `<div class="bar-chart with-labels">${days.join('')}</div>`;
}

function progressRingHtml(totalMl, goalMl) {
  const pct = Math.min(100, Math.round((totalMl / goalMl) * 100));
  return `
    <div class="progress-ring" style="--pct:${pct}">
      <div class="progress-ring-inner">
        <div class="progress-value">${totalMl}<span class="progress-unit">ml</span></div>
        <div class="progress-goal">of ${goalMl}ml</div>
      </div>
    </div>
  `;
}

function renderWaterScreen(container) {
  const state = Store.getState();
  const total = todayTotalMl(state);

  container.innerHTML = `
    <div class="screen-header"><h2>Water</h2></div>

    <div class="card center-content">
      ${progressRingHtml(total, state.water.goalMl)}
      <div class="quick-add-row">
        ${QUICK_ADD_ML.map((ml) => `<button class="quick-add-btn" data-ml="${ml}">+${ml}ml</button>`).join('')}
      </div>
      <div class="custom-add-row">
        <input type="number" id="custom-ml" placeholder="Custom amount (ml)" min="1" class="number-input" />
        <button id="custom-add-btn" class="primary-btn">Add</button>
      </div>
      <button id="undo-water-btn" class="text-btn">Undo last log</button>
    </div>

    <div class="card">
      <h3>Daily goal</h3>
      <label class="field-label">Goal (ml)
        <input type="number" id="water-goal" min="250" step="250" value="${state.water.goalMl}" class="number-input" />
      </label>
    </div>

    <div class="card">
      <h3>Last 7 days</h3>
      ${historyChartHtml()}
    </div>
  `;

  function handleAdd(amount) {
    if (!amount || amount <= 0) return;
    const result = logWater(amount);
    renderWaterScreen(container);
    window.App.showToast(`+${amount}ml logged`);
    if (result.goalJustMet) window.App.showToast('Daily goal met! +XP');
    if (result.leveledUp) window.App.showLevelUp(result.newLevel);
    result.newBadges.forEach((b) => window.App.showBadgeToast(b));
    window.App.refreshTabBadge();
  }

  container.querySelectorAll('.quick-add-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleAdd(Number(btn.dataset.ml)));
  });

  container.querySelector('#custom-add-btn').addEventListener('click', () => {
    const input = container.querySelector('#custom-ml');
    handleAdd(Number(input.value));
    input.value = '';
  });

  container.querySelector('#undo-water-btn').addEventListener('click', () => {
    undoLastWaterLog();
    renderWaterScreen(container);
  });

  container.querySelector('#water-goal').addEventListener('change', (e) => {
    const val = Number(e.target.value) || 2000;
    Store.updateState((s) => { s.water.goalMl = val; });
    renderWaterScreen(container);
  });
}

window.Water = { renderWaterScreen, todayTotalMl };
