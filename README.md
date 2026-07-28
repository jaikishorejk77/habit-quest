# Streaks — Habit Quest

A gamified habit tracker with a sleep-cycle calculator and water logger, built as a installable PWA (Progressive Web App). No build step, no backend — pure HTML/CSS/JS, all data stored locally on your device.

## Features

- **Habits**: daily or specific-weekday habits, streaks, XP, and an 8-week completion heatmap
- **Gamification**: XP per completion (with streak bonuses), levels, and 10 unlockable badges
- **Sleep**: calculate ideal bedtime/wake time using 90-minute sleep cycles, plus a nightly sleep logger with a 14-day history chart
- **Water**: quick-add or custom logging against a daily goal, progress ring, 7-day history chart
- **In-app reminders**: banners (not push notifications) nudge you about water, bedtime, and open habits
- **Backup**: export/import your data as a JSON file from the Profile tab

## Running it locally and installing on iPhone

iOS Safari can only "Add to Home Screen" a page served over `http(s)://` — not a `file://` path — so you need a tiny local server.

### 1. Start a local server

From this folder, run one of:

```bash
npx serve .
```

or

```bash
python -m http.server 8000
```

This will print a local address like `http://localhost:8000` (and often your machine's LAN address too, e.g. `http://192.168.1.23:8000`).

### 2. Find your computer's LAN IP (if not shown above)

- **Windows**: run `ipconfig` and look for "IPv4 Address"
- **Mac**: run `ipconfig getifaddr en0`

### 3. Open it on your iPhone

Make sure your iPhone is on the **same Wi-Fi network** as your computer, then in Safari go to:

```
http://<your-computer-ip>:8000
```

### 4. Add to Home Screen

Tap the **Share** button in Safari → **Add to Home Screen** → **Add**.

The app icon will appear on your Home Screen and launch full-screen, like a native app, with offline support via a service worker.

## Data & privacy

All habit, sleep, and water data lives in your browser's `localStorage` on that one device — nothing is sent to a server. Use the **Export backup** button on the Profile tab to save a JSON copy, and **Import backup** to restore it (e.g. after reinstalling or to move to another device).
