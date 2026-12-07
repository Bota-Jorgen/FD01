# Project Analysis

## Task 1 — Global objective and state of the art
**Objective.** TaxiP lets passengers in Yaoundé compare a recommended fare, built from prices recently paid by other passengers for the same route, ride type (shared seat or private taxi) and time of day, with what a driver asks, so they can negotiate from information rather than guesswork.

**State of the art.** *(Sources read on 7 December 2026; open each link and re-check it before you submit.)*

| Existing solution | How it sets or shows prices | Source |
|---|---|---|
| Uber (ride-hailing) | Shows an upfront price estimate before the ride. Uber states the fare includes a base rate, rates for estimated time and distance, a dynamic-pricing charge reflecting demand, and estimated tolls and fees, and that it is an estimate, not a guarantee. | https://www.uber.com/au/en/ride/how-it-works/upfront-pricing/ |
| Yango (ride-hailing in Cameroon) | Business in Cameroon reports that Yango, present in Douala and Yaoundé, calculates estimated fares automatically in the app, removing the need to negotiate. It launched in Cameroon on 15 November 2021 (Douala and Yaoundé). | https://www.businessincameroon.com/transport/0703-14510-yango-expands-its-ride-hailing-service-to-bafoussam-enhancing-mobility-in-the-country and https://www.businessincameroon.com/transports/1005-12543-yango-won-the-best-digital-urban-transport-application-award-in-cameroon |
| Numbeo (crowd-sourced price database) | Collects prices submitted by users, including taxi fares; its taxi page says figures come from user submissions and may mix official and negotiated rates. Its methodology page describes filters for irregular or spam data. | https://www.numbeo.com/taxi-fare/ and https://www.numbeo.com/common/motivation_and_methodology.jsp |

Context on access and regulation (not a fare method): a Thomson Reuters Foundation feature reports that ride-hailing apps in Cameroon are not accessible to everyone, citing digital barriers (https://www.context.news/big-tech/cameroonian-women-hop-on-to-taxi-apps-for-safety). Reuters reported in February 2023 that Cameroon's transport ministry suspended Yango over alleged regulatory non-compliance (https://ca.finance.yahoo.com/news/cameroon-suspends-ride-hailing-app-172843105.html), and ITWeb later reported a five-year licence extension in 2025 (https://itweb.africa/content/mQwkoM6YweE73r9A).

**How TaxiP differs.** Uber and Yango are *platforms*: the company computes the price for rides booked through its own app and drivers. Numbeo is *crowd-sourced* but is a worldwide cost-of-living database, not route-level and not split by shared seat / private taxi / day / night. TaxiP is a *price-information tool* for street taxis: it does not book rides or set prices; it summarises what other passengers paid on one route, ride type and period (median of at least three reports in 90 days) and otherwise shows a clearly labelled distance-based estimation. The formula and community method are the examination paper's proposal, not an existing service's method. I did not find an official published street-taxi tariff for Yaoundé in the sources reviewed; check with the Ministry of Transport before claiming one.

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
