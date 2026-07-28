// Sleep-cycle calculator and sleep logger.

const CYCLE_MINUTES = 90;
const FALL_ASLEEP_BUFFER_MINUTES = 15;

function parseTimeToDate(hhmm, baseDate = new Date()) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(baseDate);
  d.setHours(h, m, 0, 0);
  return d;
}

function formatTime(date) {
  let h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

// mode: 'wake' (user knows wake time, find bedtimes) or 'bed' (user knows bedtime, find wake times)
function calculateOptions(mode, hhmm) {
  const base = parseTimeToDate(hhmm);
  const options = [];
  if (mode === 'wake') {
    for (const cycles of [6, 5, 4, 3]) {
      const bedtime = new Date(base);
      bedtime.setMinutes(bedtime.getMinutes() - cycles * CYCLE_MINUTES - FALL_ASLEEP_BUFFER_MINUTES);
      options.push({ cycles, time: bedtime, hours: (cycles * CYCLE_MINUTES / 60).toFixed(1) });
    }
  } else {
    for (const cycles of [3, 4, 5, 6]) {
      const wake = new Date(base);
      wake.setMinutes(wake.getMinutes() + cycles * CYCLE_MINUTES + FALL_ASLEEP_BUFFER_MINUTES);
      options.push({ cycles, time: wake, hours: (cycles * CYCLE_MINUTES / 60).toFixed(1) });
    }
  }
  return options;
}

function calculatorResultsHtml(mode, hhmm) {
  if (!hhmm) return '';
  const options = calculateOptions(mode, hhmm);
  const label = mode === 'wake' ? 'Go to bed at:' : 'Wake up at:';
  return `
    <div class="calc-results">
      <p class="calc-label">${label}</p>
      ${options.map((o) => `
        <div class="calc-option">
          <span class="calc-time">${formatTime(o.time)}</span>
          <span class="calc-cycles">${o.cycles} cycles · ${o.hours}h sleep</span>
        </div>
      `).join('')}
    </div>
  `;
}

function computeDurationHours(bedtimeHHMM, wakeHHMM) {
  const bed = parseTimeToDate(bedtimeHHMM);
  let wake = parseTimeToDate(wakeHHMM);
  if (wake <= bed) wake.setDate(wake.getDate() + 1); // crossed midnight
  return (wake - bed) / 3600000;
}

function logSleep(bedtimeHHMM, wakeHHMM) {
  const state = Store.getState();
  const durationHours = Math.round(computeDurationHours(bedtimeHHMM, wakeHHMM) * 10) / 10;
  const today = Store.todayISO();
  let result = { leveledUp: false, newLevel: null, newBadges: [] };
  Store.updateState((s) => {
    s.sleep.logs[today] = { bedtime: bedtimeHHMM, wake: wakeHHMM, durationHours };
    const inRange = Math.abs(durationHours - s.sleep.goalHours) <= 1;
    const xp = Gamification.XP_SLEEP_LOG + (inRange ? Gamification.XP_SLEEP_HEALTHY_BONUS : 0);
    const xpResult = Gamification.awardXp(s, xp);
    result.leveledUp = xpResult.leveledUp;
    result.newLevel = xpResult.newLevel;
    result.newBadges = Gamification.checkBadges(s);
  });
  return result;
}

function historyChartHtml() {
  const state = Store.getState();
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 13);
  for (let i = 0; i < 14; i++) {
    const iso = Store.dateToLocalISO(cursor);
    const log = state.sleep.logs[iso];
    const hours = log ? log.durationHours : 0;
    const pct = Math.min(100, (hours / 12) * 100);
    days.push(`<div class="bar-col"><div class="bar" style="height:${pct}%" title="${iso}: ${hours}h"></div></div>`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return `<div class="bar-chart">${days.join('')}</div>`;
}

function renderSleepScreen(container) {
  const state = Store.getState();
  const today = Store.todayISO();
  const todayLog = state.sleep.logs[today];

  container.innerHTML = `
    <div class="screen-header"><h2>Sleep</h2></div>

    <div class="card">
      <h3>Sleep cycle calculator</h3>
      <div class="freq-toggle">
        <button type="button" class="freq-btn selected" data-mode="wake">I want to wake up at...</button>
        <button type="button" class="freq-btn" data-mode="bed">I'm going to bed at...</button>
      </div>
      <input type="time" id="calc-time" class="time-input" />
      <div id="calc-output"></div>
    </div>

    <div class="card">
      <h3>Log last night's sleep</h3>
      <label class="field-label">Bedtime<input type="time" id="log-bedtime" class="time-input" /></label>
      <label class="field-label">Wake time<input type="time" id="log-wake" class="time-input" /></label>
      <button id="log-sleep-btn" class="primary-btn">Log sleep</button>
      ${todayLog ? `<p class="muted">Logged today: ${todayLog.bedtime} → ${todayLog.wake} (${todayLog.durationHours}h)</p>` : ''}
    </div>

    <div class="card">
      <h3>Last 14 nights</h3>
      <label class="field-label">Sleep goal (hours)
        <input type="number" id="sleep-goal" min="4" max="12" step="0.5" value="${state.sleep.goalHours}" class="number-input" />
      </label>
      ${historyChartHtml()}
    </div>
  `;

  let mode = 'wake';
  const output = container.querySelector('#calc-output');
  const timeInput = container.querySelector('#calc-time');

  function recalc() {
    output.innerHTML = calculatorResultsHtml(mode, timeInput.value);
  }

  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      mode = btn.dataset.mode;
      recalc();
    });
  });
  timeInput.addEventListener('input', recalc);

  container.querySelector('#log-sleep-btn').addEventListener('click', () => {
    const bedtime = container.querySelector('#log-bedtime').value;
    const wake = container.querySelector('#log-wake').value;
    if (!bedtime || !wake) {
      window.App.showToast('Enter both bedtime and wake time');
      return;
    }
    const result = logSleep(bedtime, wake);
    renderSleepScreen(container);
    window.App.showToast('Sleep logged, +XP earned!');
    if (result.leveledUp) window.App.showLevelUp(result.newLevel);
    result.newBadges.forEach((b) => window.App.showBadgeToast(b));
    window.App.refreshTabBadge();
  });

  container.querySelector('#sleep-goal').addEventListener('change', (e) => {
    const val = Number(e.target.value) || 8;
    Store.updateState((s) => { s.sleep.goalHours = val; });
  });
}

window.Sleep = { renderSleepScreen, calculateOptions, computeDurationHours };
