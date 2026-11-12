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

## Prediction method (v0.2-rubric-panel)
Runs on a Postgres job queue (`jobs` table, `src/lib/queue.ts`): each AI call is its own job with retries and backoff; `/api/queue/work` workers hand off to each other, and the status endpoint restarts a stalled queue.
1. **Panel**: saved per workspace + audience (`panels`), so re-runs use the same viewers.
2. **Prepare**: upload each creative to Gemini once (reused for ~40h).
3. **Facts** (`src/lib/ai/facts.ts`, temperature 0, `PREFLIGHT_FACT_PASSES` passes): checkable facts only.
4. **Rubric** (`src/lib/rubric.ts`): 12 criteria scored 0-4 from facts by plain code; weights per goal.
5. **Viewers** (`src/lib/ai/viewer.ts`): one call per viewer per run (`PREFLIGHT_PANEL_SIZE` × `PREFLIGHT_RUNS`), each blind to the others.
6. **Combine** (`src/lib/aggregate.ts`): final = 0.6 viewers + 0.4 rubric; ranges by seeded bootstrap (10th-90th pct); ads whose ranges overlap are a tie.
Tune with env vars `PREFLIGHT_PANEL_SIZE` (default 16), `PREFLIGHT_RUNS` (2), `PREFLIGHT_FACT_PASSES` (2).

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

## Google sign-in (optional)
Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (Google Cloud → APIs & Services → Credentials → OAuth client, type "Web application").
Authorized redirect URI: `https://<your-domain>/api/auth/google/callback`. Set `APP_URL` if the app runs behind a different domain.
The "Continue with Google" button only appears once both variables are set. A verified Google email that matches an existing account is linked to it.

## Community library and admin
- Users submit ads at `/app/library/submit` (Ad Library link and/or an uploaded file). Nothing appears on the board until an admin approves it.
- Admin area: `/app/admin` (overview, library review, users, tests). Everyone else gets a 404.
- Admins: set `ADMIN_EMAILS` (comma-separated) in Vercel for the first admin; they can promote others from the Users tab.
- Limits: 10 submissions per user per day, 25 pending per user, files up to 100 MB, duplicate Ad Library links rejected.

## Chrome extension and judge
- Source in `extension/`; the downloadable copy is `public/preflight-extension.zip` (rebuild the zip after changing the source).
- Click the icon on an ad (Meta Ad Library, Facebook, Instagram): it sends the ad to `POST /api/judge`, polls `GET /api/judge/:id`, and links to the full report at `/app/judge/:id`.
- The judge (`src/lib/ai/judge.ts`) writes its gut reaction and emotions before it scores. Library ads are judged automatically on approval; admins can rate all approved ads from Library review.
- Limits: 30 judgements per user per hour; the same ad is reused for 7 days.
