# AI_LOG — TaxiP

This file records how AI assistance was used during the development of
TaxiP, what it produced, what was reviewed or changed by the student,
and how the results were tested. Prompt descriptions below are summaries
of the requests made during development, not invented verbatim
transcripts.

## AI tools used

- ChatGPT — planning, implementation guidance, debugging, documentation
  and command-by-command development support.
- Claude — additional code review and assistance with the Vercel
  deployment investigation.

AI-generated code and suggestions were reviewed and tested by the
student. AI assistance did not replace the student's responsibility for
configuring services, managing GitHub, testing the application and
verifying deployment.

## Development record

| No. | Prompt / task given to AI                                                                                                                                                                                | AI-assisted output                                                                                                                                                                                            | Review and changes made by the student                                                                                                                                                              | Verification                                                                                                                             |
|-----|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------|
| 1   | Provide a full-stack implementation for the TaxiP examination brief: a Yaoundé taxi fare recommendation platform using HTML, CSS, JavaScript, Node.js and MySQL-compatible storage.                      | Initial application structure, frontend, API endpoints, database schema and seed data, fare logic, tests and documentation.                                                                                   | Reviewed the generated structure, adapted the project to the required TaxiP use case and continued implementation and testing locally.                                                              | Ran the project test suite during development.                                                                                           |
| 2   | Implement the examination fare rules: median of matching reports from the last 90 days, minimum of three reports, fallback using Haversine distance, Place/Course formulas and nearest-50-FCFA rounding. | Fare calculation functions, distance calculation, median calculation and related tests.                                                                                                                       | Checked the formulas against the examination statement and retained the required day/night and ride-type distinctions.                                                                              | Automated tests; latest local test run reported 36 passing tests.                                                                        |
| 3   | Configure a MySQL-compatible TiDB Cloud connection using a single `DATABASE_URL` for the application and database scripts.                                                                               | `src/config/dbConfig.js`, shared connection configuration, database pool and database connection/initialisation scripts.                                                                                      | Created and configured the TiDB Cloud database, kept credentials in the local `.env` file and configured the corresponding `DATABASE_URL` in Vercel.                                                | `npm.cmd run db:test` connected successfully; the database contained 11 places and 36 fare reports.                                      |
| 4   | Review API validation and security, including invalid reports, database errors and repeated submissions.                                                                                                 | Validation utilities, prepared SQL statements, rate-limiting logic and safe error logging.                                                                                                                    | Reviewed the validation rules and used the API endpoints for local and production checks. Kept real credentials out of GitHub.                                                                      | Automated tests, local database checks and production API testing.                                                                       |
| 5   | Add night-fare support to the fallback recommendation logic.                                                                                                                                             | Night multiplier of 1.2 and related tests in the `feature/night-fares` development work.                                                                                                                      | Used the feature branch and checked that night estimates apply the multiplier before rounding to the nearest 50 FCFA.                                                                               | Automated fare calculation tests.                                                                                                        |
| 6   | Investigate the Vercel deployment problem where the API returned a server error and deployment logs indicated that the local server was being treated as the application entry point.                    | Deployment correction: use `local-server.js` for local development, configure Vercel to serve `public/` and deploy `api/*.js` as serverless functions, include shared `src/` files and add deployment checks. | Reviewed and applied the deployment changes, created the `fix/vercel-deployment` branch, pushed it to GitHub and merged Pull Request \#2 into `main`.                                               | Confirmed the merge commit `8141cb7` locally and checked that `local-server.js` exists while the old root `server.js` is absent.         |
| 7   | Diagnose the production database connection failure without exposing database credentials.                                                                                                               | Guidance to inspect the API handler, database configuration, Vercel environment variables and sanitized runtime logs.                                                                                         | Checked the `api/places.js`, `src/config/database.js`, `src/config/dbConfig.js` and logger files. Identified that the Vercel `DATABASE_URL` environment variable had not been configured correctly. | Added `DATABASE_URL` in Vercel for Production and Preview, redeployed and confirmed that `/api/places` returned the places successfully. |
| 8   | Prepare complete project documentation and an honest record of AI use.                                                                                                                                   | README and AI_LOG drafts describing the application, setup, architecture, API, database, deployment, AI assistance and testing.                                                                               | Reviewed the documentation against the actual repository, local test results, TiDB setup, Git history and deployed endpoint.                                                                        | Documentation is to be committed with the final project version.                                                                         |

## Student's own work and responsibility

The student performed the practical project operations, including:

- Created and configured the GitHub repository.
- Ran npm installation, tests and database scripts on the local Windows
  computer.
- Configured the TiDB Cloud database and checked its tables and seed
  records.
- Worked with Git branches, commits and pull requests.
- Imported the GitHub project into Vercel and configured the deployment.
- Added the `DATABASE_URL` environment variable to Vercel.
- Redeployed the project and checked the production `/api/places`
  endpoint.
- Reviewed AI suggestions and requested corrections when commands or
  patches did not match the actual repository state.

## Testing evidence

| Test                          | Result recorded during development                                |
|-------------------------------|-------------------------------------------------------------------|
| `npm.cmd test`                | 36 tests passed locally                                           |
| `npm.cmd run db:test`         | Connected to TiDB Cloud successfully                              |
| Database `places` table       | 11 rows                                                           |
| Database `fare_reports` table | 36 rows                                                           |
| `npm.cmd run db:init`         | Schema and seed scripts executed locally                          |
| Production `/api/places`      | Returned the locations after Vercel `DATABASE_URL` was configured |

The production places endpoint was verified. The complete production
user journey (estimate → submit report → refreshed estimate) should also
be tested before the final demonstration.

## Integrity note

AI was used as a development assistant. The student reviewed the
generated material, ran commands, configured external services, handled
Git operations and checked the deployed application. This log describes
the actual categories of AI assistance and student actions; it does not
claim that AI independently created the GitHub repository, configured
the student's accounts or performed the student's deployment operations.
