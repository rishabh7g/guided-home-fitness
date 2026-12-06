# Guided Home Fitness PWA

An offline-first, single-button mobile Progressive Web App designed for calm, voice-guided home workouts with zero clutter.

## Features

- **One-Button Guided Flow:** Automatic Day 1 ↔ Day 2 rotation stored locally in `localStorage`.
- **Offline-First PWA:** Service worker precaches the app shell, workout config, and all exercise visuals for instant offline loading (Airplane Mode ready).
- **iOS Safari Optimized:**
  - Single-tap audio unlock for native English voice cues (`speechSynthesis`) and Web Audio API `3–2–1` countdown beeps.
  - Timestamp-based drift-free countdown timers.
  - Screen Wake Lock (`navigator.wakeLock`) with automatic visibility re-acquisition.
  - Safe-area padding and locked `100dvh` no-scroll layout.
- **In-App Video Modal:** Auto-pauses active timers when opened, resumes cleanly on close, and displays a friendly offline notice when disconnected.
- **Coach-Editable Configuration:** Update exercises, sets, reps, durations, or rest periods directly in [`src/data/workouts.json`](src/data/workouts.json) without touching React code.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test -- --run
npm run build
```

## Deploying to GitHub Pages

1. Create a new GitHub repository (for example, `guided-home-fitness`).
2. Push this `main` branch to GitHub:
   ```bash
   git add .
   git commit -m "Initial Guided Home Fitness PWA"
   git remote add origin https://github.com/<your-username>/guided-home-fitness.git
   git push -u origin main
   ```
3. In your GitHub repository settings, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically injects `VITE_BASE_PATH=/<repository-name>/` and publishes the PWA.

## Installing on iPhone

1. Open the deployed HTTPS GitHub Pages URL in **Safari** on iPhone.
2. Tap the **Share** button.
3. Tap **Add to Home Screen** and confirm **Add**.
4. Launch **Home Workout** from the Home Screen for the full-screen standalone experience.
