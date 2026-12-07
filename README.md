# TaxiP — Yaoundé Taxi Fare Recommendation Platform

**Live application:** <https://fd-01.vercel.app>  
**GitHub repository:** <https://github.com/Bota-Jorgen/FD01>

TaxiP helps passengers in Yaoundé estimate a reasonable taxi fare before
negotiating with a driver. It uses recent prices reported by passengers
and provides a distance-based estimate when there are not enough
community reports.

## 1. Project objective

Taxi fares in Yaoundé are often negotiated before a passenger enters a
taxi. Newcomers, students and visitors may not know the usual fare for a
route. TaxiP aims to reduce this uncertainty by presenting a recommended
fare based on community reports, with a transparent fallback calculation
when the available data is insufficient.

## 2. Main features

- Load available Yaoundé locations from the backend.
- Select an origin and destination.
- Choose a shared taxi seat (**Place**) or a private taxi (**Course**).
- Choose **Day** or **Night**.
- Request a fare recommendation without reloading the page.
- Display the recommended fare, available price range, number of reports
  and recommendation source.
- Submit a fare that a passenger actually paid.
- Validate report data before storing it.
- Automatically refresh the recommendation after a successful report.
- Use a responsive HTML/CSS interface for desktop and mobile screens.

## 3. Technology stack

| Layer               | Technology                    |
|---------------------|-------------------------------|
| Frontend            | HTML5, CSS3, JavaScript       |
| Backend             | Node.js                       |
| API hosting         | Vercel serverless functions   |
| Database            | TiDB Cloud (MySQL-compatible) |
| Database driver     | `mysql2`                      |
| Local configuration | `dotenv` and `.env`           |
| Version control     | Git and GitHub                |

## 4. Fare recommendation rules

A report is matched using the origin, destination, ride type and period.
Only reports from the previous 90 days are considered.

### Community recommendation

When at least three matching reports exist, TaxiP calculates the median
and rounds it to the nearest 50 FCFA.

``` text
recommendedPrice = roundTo50(median(reportPrices))
```

The result is labelled **community** and includes the minimum and
maximum reported prices.

### Fallback estimation

When fewer than three matching reports exist, TaxiP calculates the
straight-line distance between the two locations using the Haversine
formula.

``` text
a = sin²(Δφ / 2) + cos(φ1) × cos(φ2) × sin²(Δλ / 2)
```

``` text
c = 2 × atan2(√a, √(1 − a))
d = 6371 × c
```

Here, (d) is the distance in kilometres and 6371 km is the approximate
radius of the Earth.

For a shared seat (**Place**):

``` text
Place = 300 + 50 × max(0, distanceKm − 3)
```

For a private ride (**Course**):

``` text
Course = 2000 + 250 × distanceKm
```

For night travel, the calculated fare is multiplied by 1.2. The final
amount is rounded to the nearest 50 FCFA.

Fallback results are labelled **estimation** and display an approximate
range of ±10%.

## 5. Database

TaxiP uses a TiDB Cloud database named `taxip`.

### `places`

Stores the locations used by the application:

- `id` — primary key
- `name` — location name
- `neighbourhood` — neighbourhood
- `latitude` — latitude
- `longitude` — longitude

### `fare_reports`

Stores prices reported by passengers:

- `id` — primary key
- `origin` — foreign key referencing `places.id`
- `destination` — foreign key referencing `places.id`
- `price` — reported price in FCFA
- `ride_type` — `place` or `course`
- `period` — `day` or `night`
- `report_date` — report date

The schema applies database constraints for valid prices (100–10,000
FCFA), different origin and destination, valid ride types and valid
periods. The seed data contains 11 Yaoundé locations and 36
demonstration reports. Demonstration reports are sample data, not
verified market prices.

## 6. Application architecture

The browser loads the frontend from `public/`. JavaScript uses `fetch()`
to call the API endpoints in `api/`. The API handlers validate requests,
use the shared database connection in `src/config/database.js`, apply
business logic from `src/services/` and return JSON.

``` text
Browser
  |
  v
public/ (HTML, CSS, JavaScript)
  |
  | fetch()
  v
api/ (Vercel serverless API functions)
  |
  v
src/config/database.js
  |
  v
src/config/dbConfig.js
  |
  v
TiDB Cloud (MySQL-compatible)
```

### Important project files

``` text
api/
  places.js          GET available locations
  estimate.js        GET fare recommendation
  reports.js         POST a fare report

public/
  index.html
  css/
  js/

src/
  config/
    database.js      Reusable MySQL connection pool
    dbConfig.js      Parses DATABASE_URL and configures TLS
  services/
    fareService.js   Median, fallback, rounding and night rules
  utils/
    distance.js
    median.js
    validation.js
    rateLimit.js
    logger.js

db/
  schema.sql
  seed.sql
  init.js
  check-connection.js

tests/
docs/
local-server.js      Local development server only
vercel.json          Vercel deployment configuration
.env.example         Safe environment-variable template
```

The local server is named `local-server.js` rather than `server.js` so
that Vercel can deploy the files in `api/` as serverless functions.

## 7. API endpoints

| Method | Endpoint                                          | Purpose                                                     |
|--------|---------------------------------------------------|-------------------------------------------------------------|
| GET    | `/api/places`                                     | Returns available places from the database.                 |
| GET    | `/api/estimate?from=1&to=2&type=place&period=day` | Calculates a community recommendation or fallback estimate. |
| POST   | `/api/reports`                                    | Validates and saves a passenger fare report.                |

### Example report request

``` json
{
  "origin": 1,
  "destination": 2,
  "price": 500,
  "rideType": "place",
  "period": "day"
}
```

Successful report creation returns HTTP `201`. Invalid input returns
HTTP `400`; rate-limited submissions return HTTP `429`.

## 8. Run the project locally (Windows PowerShell)

### Requirements

- Node.js 18 or later
- npm
- A TiDB Cloud cluster or another compatible MySQL database
- Git

### Installation

Clone the repository and enter the project folder:

``` powershell
git clone https://github.com/Bota-Jorgen/FD01.git
cd FD01
npm.cmd install
```

Create the local environment file:

``` powershell
Copy-Item .env.example .env
```

Open `.env` and set your own database connection string. For this
project, the local server is run on port 4000, so make sure the file
contains `PORT=4000`.

``` env
DATABASE_URL=mysql://USERNAME:PASSWORD@HOST:4000/taxip
PORT=4000
```

Replace the placeholders with your actual TiDB credentials. Do not
commit the real `.env` file.

If a username or password contains special characters, URL-encode them
in the connection URL. For example, `@` becomes `%40`, `:` becomes
`%3A`, `/` becomes `%2F`, `#` becomes `%23`, and `?` becomes `%3F`.

### Check the database and initialise the tables

``` powershell
npm.cmd run db:test
npm.cmd run db:init
```

`db:test` checks the database connection. `db:init` executes
`db/schema.sql` and `db/seed.sql`.

### Run automated tests

``` powershell
npm.cmd test
```

The project test suite was verified locally with 36 passing tests. These
automated tests cover application logic and API behaviour; they are
separate from the live production smoke test.

### Start the local application

``` powershell
npm.cmd start
```

Open:

``` text
http://localhost:4000
```

## 9. Environment variables and security

The application reads the database connection from `DATABASE_URL`.

- Locally, the value is stored in `.env`.
- On Vercel, it is configured in **Project → Settings → Environment
  Variables**.
- The Vercel variable name is `DATABASE_URL`; configure it for the
  Production and Preview environments.
- The real `.env` file is excluded by `.gitignore`.
- `.env.example` contains only placeholders and can be committed.

The connection parser is in `src/config/dbConfig.js`. It extracts the
host, port, username, password and database name and enables TLS for
non-local database hosts. The connection pool is created in
`src/config/database.js`.

Never place database passwords, private connection strings or other
secrets in GitHub.

## 10. Deployment on Vercel

Production URL: <https://fd-01.vercel.app>

The project is connected to the GitHub repository and deployed on
Vercel. TiDB Cloud hosts the database.

Deployment configuration:

1.  Push the required project changes to the GitHub repository.
2.  Vercel retrieves the repository source and installs the Node.js
    dependencies.
3.  `vercel.json` configures the static output directory and includes
    shared `src/` files with the API functions.
4.  Vercel serves the frontend from `public/` and runs the handlers in
    `api/` as serverless functions.
5.  The API reads `DATABASE_URL` from Vercel Environment Variables and
    connects to TiDB Cloud.
6.  The browser calls the deployed API using `fetch()`.

To check the deployed places endpoint, open:

<https://fd-01.vercel.app/api/places>

A successful response contains `success: true` and a `places` array.

## 11. Testing and verification

The following checks were performed during development:

- `npm.cmd test` — 36 tests passed locally.
- `npm.cmd run db:test` — successful connection to TiDB Cloud; the
  `places` and `fare_reports` tables were found with 11 and 36 rows
  respectively.
- `npm.cmd run db:init` — schema and demonstration seed data were
  initialized.
- Production smoke test — `/api/places` returned the locations after
  `DATABASE_URL` was configured in Vercel.

Before a formal demonstration, also test the full production journey:
request an estimate, submit a valid report, and request the same
estimate again to confirm that the new report is reflected.

## 12. Known limitations

- Seed reports are demonstration data and should not be treated as
  verified real-world fares.
- The application does not currently include user accounts or an
  administrator dashboard.
- The in-memory rate limiter is limited to an individual serverless
  instance; it is not a complete distributed anti-abuse system.
- Route matching currently treats the direction from origin to
  destination separately from the reverse direction.
- Fare recommendations become more representative as genuine passenger
  reports are collected.

## 13. Project documentation

Additional project documents are available in the `docs/` directory:

- `PROJECT_ANALYSIS.md`
- `DEFENSE_NOTES.md`

The AI-assisted development record is available in `AI_LOG.md`.
