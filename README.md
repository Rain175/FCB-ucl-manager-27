# BARÇA UCL MANAGER 27

An interactive FC Barcelona career-mode football manager web app built with React, Vite, and Tailwind CSS in pure JavaScript.

## Features

- **Squad Management & FC IQ Roles**: Interactive 4-3-3, 4-2-3-1, and 3-4-3 formations, live team chemistry, and role fit boosts.
- **EA FC-Style Monthly Calendar & Training Scheduler**: Advance day-by-day or jump to upcoming fixtures across La Liga, Copa del Rey, Supercopa, and the Champions League while scheduling monthly training sessions.
- **Transfer Windows & Two-Step Negotiations**: Transfer market open in July, August, and January with club fee/player-swap offers followed by player wage, role, and contract negotiations.
- **2D Radar Matchday Simulator**: Live match controls, interactive key moments, tactical adjustments, extra time, and penalty shootouts.
- **Local Save Persistence**: Progress saves automatically in browser `localStorage`.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this project to a Git repository (GitHub, GitLab, or Bitbucket) and import it in Vercel, or deploy directly with the Vercel CLI:
   ```bash
   npx vercel --prod
   ```
2. `vercel.json` is already configured with:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **SPA Rewrite**: routes all paths to `/index.html`
