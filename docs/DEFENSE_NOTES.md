# Defense Notes

## Part B — Question 1: average vs median, abnormal reports
**Example.** Route normally ~300 FCFA; reports are 300, 300, 350, 300 and one false 5,000. Average = 1,250 FCFA (misleading). Median = 300 FCFA. One extreme value drags the average but not the median, which depends only on the middle of the sorted list. TaxiP therefore uses the median (`median()` in `src/utils/median.js`, used by `buildEstimate()` in `src/services/fareService.js`; test: "median resists an abnormal 5000 report").

**Two measures against false reports**
1. *Server-side validation:* price must be 100–10,000, places must exist, origin≠destination — `validateReport()` in `src/utils/validation.js`, called in `api/reports.js`; the DB repeats these as CHECK constraints in `db/schema.sql`.
2. *Rate limiting and duplicate blocking:* max 5 reports per IP per minute and identical reports blocked for 30 s — `checkReportLimit()` in `src/utils/rateLimit.js`, called in `api/reports.js` (returns 429).
Also: a minimum of 3 reports before community data is used, so one fake report cannot set the price.

## Part B — Question 2: from `git push` to the price on screen
1. `git push origin main` sends commits to **GitHub**.
2. GitHub notifies **Vercel** (the repo is imported); this triggers a deployment.
3. Vercel **builds**: serves `public/` as static files (`vercel.json`) and packages each `api/*.js` as a **serverless function**; `npm install` brings in mysql2.
4. **Environment variables** (`DATABASE_URL`, set for Production/Preview in Vercel) are injected at runtime, never stored in code. `parseDatabaseUrl()` in `src/config/dbConfig.js` turns the URL into host/port/user/password/database plus TLS, and `getPool()` in `src/config/database.js` opens the pool.
5. User opens the site; `public/js/app.js` calls `fetch('/api/estimate?...')`.
6. `api/estimate.js` validates, runs prepared SQL (`execute` with `?` placeholders) on TiDB through `getPool()`, and `buildEstimate()` computes the price.
7. The function returns **JSON**; `render()` in `app.js` shows it in the result card.

## How AI / ML could improve TaxiP
- **Anomaly detection:** flag reports far from the route's median (e.g. robust z-score) before they enter `fare_reports`.
- **Fraud detection:** model per-IP/device behaviour to detect coordinated fake reports.
- **Fare prediction:** a regression model using distance, time of day, neighbourhood and traffic to replace the fixed fallback formula in `fallbackPrice()`.

## Extra: why the connection is built this way
- Credentials live only in `DATABASE_URL` (Vercel env var, or the git-ignored local `.env`). Users see generic errors; `npm run db:test` prints host, port, database and an error code, never the user or password.
- TLS is on for non-local hosts because TiDB Cloud public endpoints require it; certificate verification stays on.
- `connectionLimit: 1` because many serverless instances may run at once and a big pool per instance could exhaust the database's connections.
- Logging is code-only: `logError()` in `src/utils/logger.js` writes a label and a sanitised error code, never `err.message`, because driver messages can contain hostnames or usernames. `tests/logging.test.js` fails if that changes.
