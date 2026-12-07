# TaxiP — Yaoundé Taxi Fare Recommendation Platform

TaxiP helps passengers in Yaoundé estimate a fair taxi fare before negotiating with a driver.

**Global objective:** reduce price uncertainty for taxi passengers by turning fares actually paid by other users into one recommended price, and falling back on a transparent distance formula when data is thin.

**Live URL:** *not deployed yet — add your Vercel URL here after deployment.*

## Stack

HTML5 / CSS3 / vanilla JS · Node.js · Vercel serverless functions · TiDB Cloud Starter (MySQL-compatible) · mysql2 · Git/GitHub · Vercel

## Architecture

Browser (`public/`) → `fetch()` → `/api/\*` serverless functions → `src/` logic → TiDB (MySQL). Business rules live in `src/services/fareService.js` as pure functions (easy to test); the `api/` files only validate input, query the DB and return JSON.

## Structure

```
api/            places.js, estimate.js, reports.js   (Vercel functions)
public/         index.html, css/style.css, js/app.js
src/config/     database.js (pool from DATABASE\_URL)
src/services/   fareService.js (median, fallback, rounding, night)
src/utils/      distance.js, median.js, validation.js, rateLimit.js
db/             schema.sql, seed.sql, init.js
tests/          fare.test.js
docs/           PROJECT_ANALYSIS.md, DEFENSE_NOTES.md
local-server.js local dev server for `npm start` only (not used by Vercel)
```

## Local setup (Windows CMD)

```
npm install
copy .env.example .env      (then edit .env with your TiDB DATABASE\_URL)
npm run db:test             (checks the connection; prints errors without credentials)
npm run db:init             (creates tables + demo data)
npm test
npm start                   (http://localhost:4000)
```

### DATABASE\_URL format

`mysql://USER:PASSWORD@HOST:4000/DATABASE`. `src/config/dbConfig.js` parses it into explicit `host/port/user/password/database` options and enables TLS (1.2+, certificate verified) for every non-local host. Special characters in the user name, password or database name must be URL-encoded (`@`=`%40`, `:`=`%3A`, `/`=`%2F`, `#`=`%23`, `?`=`%3F`). Query parameters on the URL are ignored. The app pool (`database.js`), `db:init` and `db:test` all use this same parser. The database name must already exist: use the one TiDB gives you (often `test`) or create one in the TiDB SQL editor (`CREATE DATABASE taxip;`).

## Git identity (before you commit or push)

This repository has **no identity configured** on purpose, so `git commit` will ask for one. Use your own GitHub name and email (GitHub Settings → Emails shows a private `ID+username@users.noreply.github.com` address if you prefer not to expose your real one):

```
git config user.name "Your Name"
git config user.email "your-email-or-noreply@example.com"
```

(Use `--global` to set it for every repository.) The six original commits and the merge were authored as the placeholder `TaxiP Student <student@example.com>`. Rewriting them is optional and **only safe before the first push**, because it changes commit hashes. In Git Bash:

```
git filter-branch -f --env-filter 'if \[ "$GIT\_AUTHOR\_EMAIL" = "student@example.com" ]; then export GIT\_AUTHOR\_NAME="Your Name" GIT\_AUTHOR\_EMAIL="your-email@example.com"; fi; if \[ "$GIT\_COMMITTER\_EMAIL" = "student@example.com" ]; then export GIT\_COMMITTER\_NAME="Your Name" GIT\_COMMITTER\_EMAIL="your-email@example.com"; fi' -- --all
```

You may also keep the history as is.

## Logging

Server logs use `logError()` in `src/utils/logger.js`: only a label and a sanitised error code (e.g. `places error: code=ECONNREFUSED`), never `err.message`, stack, URL, user or password. `tests/logging.test.js` guards this.

## Testing

`npm test` runs 30 tests (Node built-in runner): business logic, validation, rate limiting, DB-URL parsing, and the three API handlers against a *fake* database. They do not prove a live TiDB connection works; run `npm run db:test` for that.

## Database

`db/schema.sql` creates `places` and `fare\_reports` with PK, FK, NOT NULL, CHECK (price 100–10000, origin<>destination, ride type, period) and a composite index. `db/seed.sql` holds 11 places and 36 **demonstration** reports (invented, not real fares); it is re-runnable (`INSERT IGNORE` on fixed ids).

## Deployment on Vercel

1. TiDB Cloud → create a **Starter** cluster → *Connect* → choose "General"/Node.js, copy host, port 4000, user, password, database. Build `DATABASE\_URL=mysql://USER:PASSWORD@HOST:4000/DATABASE`.
2. Put that URL in `.env`, run `npm run db:test`, then `npm run db:init` (initialises the production DB).
3. Push the repo to GitHub (public).
4. Vercel → *Add New Project* → import the repo (no build command; `vercel.json` sets output to `public`).
5. Project → *Settings → Environment Variables* → add `DATABASE\_URL`, ticking **Production**, **Preview** (and Development).
6. Deploy (or push to `main`). Test: open `/api/places`, then the site.

**Do not name any file `server.js` (or `src/server.js`).** Vercel detects it as a Node server entrypoint and runs it instead of the `api/` functions. The local server is `local-server.js` for this reason (`tests/deploy.test.js` guards it). If a deploy log says "Using server.js as the root entrypoint" or the API logs `MODULE_NOT_FOUND`, this is the cause.

## API

|Method|Path|Notes|
|-|-|-|
|GET|`/api/places`|`{success, places:\[{id,name,neighbourhood}]}`|
|GET|`/api/estimate?from=1\&to=2\&type=place\&period=day`|200 result, 400 on invalid input|
|POST|`/api/reports`|JSON `{origin,destination,price,rideType,period}` → 201, 400 invalid, 429 rate limited|

## Features working

Estimate form, community median (≥3 reports in 90 days), fallback formulas with clear ESTIMATION label, ±10% range, night multiplier ×1.2 (branch `feature/night-fares`), report form with auto-refresh, validation, prepared statements, rate limiting, automated tests.

## Known limitations

* Not yet tested against a live TiDB instance (no network in the build environment); use `npm run db:test`. The mysql2 options follow the published TiDB Cloud Node.js guides but were not run against an installed mysql2 here.
* Rate limit is in memory per serverless instance, so it is a practical, not absolute, protection.
* Seed data is demonstration data. Route matching is directional (A→B only).
* No admin interface or authentication.

