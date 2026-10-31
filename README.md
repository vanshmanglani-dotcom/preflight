# Preflight — MVP

Predict which ad creatives will win before spending on them.

## Stack
- **Next.js 15** (App Router, TypeScript, Tailwind v4) — web app + API routes
- **Neon Postgres** (project `preflight`, Singapore) via **Drizzle ORM**
- **Gemini** (`@google/genai`) — reads video + audio directly for second-by-second analysis
- **Vercel** — hosting (next step)

## Setup
1. `npm install`
2. `.env` already has `DATABASE_URL`. Add your `GEMINI_API_KEY` (https://aistudio.google.com/apikey).
3. `npm run dev` → open http://localhost:3000 and http://localhost:3000/api/health

## App structure (v0.2)
- `/` landing page · `/signup`, `/login` accounts (email + password, scrypt, DB sessions)
- `/app` dashboard · `/app/tests` all tests (filter by brand) · `/app/tests/new` upload flow
- `/app/tests/[id]` results: Overview (winner, attention race, leaderboard), Compare, Viewers, Reality check, plus a per-creative drawer with the drop-off timeline
- Every test belongs to a brand, every brand to a workspace; APIs check the workspace on every request
- ⌘K opens the command bar inside the app

## How it works (v0.1)
1. **New test** (`/tests/new`): upload 2-30 videos/images, pick a goal (stop the scroll / clicks / purchases) and an audience.
2. **Personas**: Gemini creates 8 realistic Indian viewers for that audience (same panel for every creative in the test).
3. **Simulation**: each creative goes to Gemini with the panel; every viewer decides if they stop, when they swipe away, and how likely they are to click or buy. Gemini also lists strengths and issues with timestamps and fixes.
4. **Scoring** (`src/lib/scoring.ts`): retention curve, hook rate (still watching at 3s), a goal-weighted 0-100 score, and confidence from how much the viewers agree. Creatives are ranked.
5. **Prediction vs reality**: enter real hook rate / CTR / ROAS per creative. The page shows whether the real winner was in the predicted top 3 (vs random chance) and the rank correlation. This is the 10-ad backtest.

Uploaded files are stored in `/uploads` locally (git-ignored). Move to Vercel Blob before deploying.

## Database
Schema: `src/db/schema.ts` — brands → tests → creatives → predictions (before spend) + outcomes (after spend, the calibration loop).
- Change schema → `npm run db:generate` then `npm run db:push`
- Browse data → `npm run db:studio`

## Layout
```
src/app/            pages + API routes (api/health)
src/db/             Drizzle schema + client
src/lib/ai/         Gemini client (analysis + persona simulation go here)
drizzle/            generated SQL migrations
```
