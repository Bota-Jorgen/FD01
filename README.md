# TaxiP — Yaoundé Taxi Fare Recommendation Platform

TaxiP helps passengers in Yaoundé estimate a fair taxi fare before negotiating with a driver.

**Global objective:** reduce price uncertainty for taxi passengers by turning fares actually paid by other users into one recommended price, and falling back on a transparent distance formula when data is thin.

**Live URL:** _not deployed yet — add your Vercel URL here after deployment._

## Stack
HTML5 / CSS3 / vanilla JS · Node.js · Vercel serverless functions · TiDB Cloud Starter (MySQL-compatible) · mysql2 · Git/GitHub · Vercel

## Architecture
Browser (`public/`) → `fetch()` → `/api/*` serverless functions → `src/` logic → TiDB (MySQL). Business rules live in `src/services/fareService.js` as pure functions (easy to test); the `api/` files only validate input, query the DB and return JSON.

## Structure
```
api/            places.js, estimate.js, reports.js   (Vercel functions)
public/         index.html, css/style.css, js/app.js
src/config/     database.js (pool from DATABASE_URL)
src/services/   fareService.js (median, fallback, rounding, night)
src/utils/      distance.js, median.js, validation.js, rateLimit.js
db/             schema.sql, seed.sql, init.js
tests/          fare.test.js
docs/           PROJECT_ANALYSIS.md, DEFENSE_NOTES.md
server.js       local dev server (no Vercel CLI needed)
```

## Local setup (Windows CMD)
```
npm install
copy .env.example .env      (then edit .env with your TiDB DATABASE_URL)
npm run db:init             (creates tables + demo data)
npm test
npm start                   (http://localhost:3000)
```

## Database
`db/schema.sql` creates `places` and `fare_reports` with PK, FK, NOT NULL, CHECK (price 100–10000, origin<>destination, ride type, period) and a composite index. `db/seed.sql` holds 11 places and 36 **demonstration** reports (invented, not real fares); it is re-runnable (`INSERT IGNORE` on fixed ids).

## Deployment on Vercel
1. TiDB Cloud → create a **Starter** cluster → *Connect* → choose "General"/Node.js, copy host, port 4000, user, password, database. Build `DATABASE_URL=mysql://USER:PASSWORD@HOST:4000/DATABASE`.
2. Run `npm run db:init` locally with that URL in `.env` (initialises production DB).
3. Push the repo to GitHub (public).
4. Vercel → *Add New Project* → import the repo (no build command; `vercel.json` sets output to `public`).
5. Project → *Settings → Environment Variables* → add `DATABASE_URL`, ticking **Production**, **Preview** (and Development).
6. Deploy (or push to `main`). Test: open `/api/places`, then the site.

## API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/places` | `{success, places:[{id,name,neighbourhood}]}` |
| GET | `/api/estimate?from=1&to=2&type=place&period=day` | 200 result, 400 on invalid input |
| POST | `/api/reports` | JSON `{origin,destination,price,rideType,period}` → 201, 400 invalid, 429 rate limited |

## Features working
Estimate form, community median (≥3 reports in 90 days), fallback formulas with clear ESTIMATION label, ±10% range, night multiplier ×1.2 (branch `feature/night-fares`), report form with auto-refresh, validation, prepared statements, rate limiting, automated tests.

## Known limitations
- Not yet tested against a live TiDB instance (no network in the build environment).
- Rate limit is in memory per serverless instance, so it is a practical, not absolute, protection.
- Seed data is demonstration data. Route matching is directional (A→B only).
- No admin interface or authentication.
