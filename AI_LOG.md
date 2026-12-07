# AI Log
Honest record. Update it with your own prompts and testing as you continue.

| # | Prompt | AI output | Changed by me | Tested |
|---|---|---|---|---|
| 1 | "Master Development Prompt — TaxiP" (full exam brief) | Entire initial project: API, SQL, frontend, tests, docs, Git history | _(fill in)_ | `npm test` in the AI sandbox: 15 tests, 15 pass (after night-fare branch merge) |

| 2 | Correction pass: connection config, db:test, research, Git identity, verification | `dbConfig.js` URL parser shared by app/init/check scripts; `db/check-connection.js`; `tests/dbConfig.test.js`, `tests/api.test.js`; dev-server 500 handling; Task 1 rewrite with sources; README/DEFENSE_NOTES updates | _(fill in)_ | `npm test`: 26 pass; dev server smoke test and script error paths using stubbed drivers |

| 3 | Security fix after independent review: handlers logged `err.message` | `src/utils/logger.js` (safe code-only logging) used by `api/*.js` and `server.js`; `tests/logging.test.js` regression tests | _(fill in)_ | `npm test`; dev server log check with a stubbed failing driver |

| 4 | Vercel logged `MODULE_NOT_FOUND`, used server.js as root entrypoint | Renamed `server.js` to `local-server.js`, removed `main`, `vercel.json` (framework none, includeFiles), `.vercelignore`, `tests/deploy.test.js` | _(fill in)_ | `npm test`; config checks; local server smoke test with stubbed driver. **Not** verified on a live Vercel deploy by the AI |

**Not done by the AI:** live database test, GitHub push, pull request, Vercel deployment (no network/accounts available).
**Git note:** commits were created locally in one session, in logical order, with a placeholder author. The merge of `feature/night-fares` was a local merge, not a GitHub pull request.

**Correction pass notes:** web searches found the Task 1 sources and TiDB's connection guidance. mysql2 could not be installed in the AI sandbox (no network), so the real driver was never run; the code was exercised only with stubs. The changes from this pass are staged but not committed because no Git identity is configured.
