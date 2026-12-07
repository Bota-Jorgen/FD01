# Project Analysis

## Task 1 — Global objective and state of the art
**Objective.** TaxiP lets passengers in Yaoundé compare a recommended fare, built from prices recently paid by other passengers, with what a driver asks, so they can negotiate from information rather than guesswork.

**State of the art.** Fare tools generally follow three approaches: metered fares, app-based dynamic pricing set by the platform, and crowd-sourced price sharing. Shared-seat and negotiated taxis in Yaoundé have no public tariff, which is the gap TaxiP targets. *Student note: I did not verify claims about specific companies; add cited sources (company pages, articles) here before submission.*

## Task 2 — Requirements
| ID | Type | Requirement |
|---|---|---|
| R1 | Functional | User selects origin, destination, ride type, period |
| R2 | Functional | System recommends the median of ≥3 matching reports from the last 90 days |
| R3 | Functional | With <3 reports, system uses the distance formula and labels it ESTIMATION |
| R4 | Functional | User can submit the price actually paid |
| R5 | Functional | Night prices are the day price ×1.2 in the fallback |
| R6 | Non-functional | Server validates all input (price 100–10000, valid places, origin≠destination) |
| R7 | Non-functional | Works on mobile and desktop |
| R8 | Non-functional | Credentials only in environment variables; prepared statements |
| R9 | Non-functional | Abuse protection (rate limit, duplicate blocking) |
| R10 | Non-functional | Answers quickly with clear loading and error states |

## Task 3 — Features, actors, personas
Features: <u>**Fare recommendation (median)**</u>, <u>**Distance-based fallback estimation**</u>, <u>**Fare report submission**</u>, <u>**Report validation and abuse protection**</u>, place selection, day/night selection, result card with range.

Actors: **Passenger** (Persona: Aline, student, takes shared taxis daily and wants to avoid overpaying); **Contributor** (any passenger or driver submitting a fare; Persona: Paul, driver, reports typical fares); **Administrator** (not implemented; would moderate reports).

## Task 4 — Database
- `places(id PK, name, neighbourhood, latitude, longitude)`.
- `fare_reports(id PK, origin FK→places.id, destination FK→places.id, price, ride_type, period, report_date)`.
- Relationship: one place has many reports as origin and many as destination (two one-to-many links).
- CHECK constraints: `price BETWEEN 100 AND 10000`, `origin <> destination`, `ride_type IN ('place','course')`, `period IN ('day','night')`.
- Index `(origin, destination, ride_type, period, report_date)` serves the recommendation query.

*Task 5 is absent from the supplied paper and is intentionally not included.*
