// Server-side validation. Each function returns { ok, errors[] , value }.
const RIDE_TYPES = ['place', 'course'];
const PERIODS = ['day', 'night'];
const MIN_PRICE = 100;
const MAX_PRICE = 10000;

function toId(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function validateCommon(origin, destination, rideType, period, errors) {
  if (origin === null) errors.push('origin must be a positive integer place id');
  if (destination === null) errors.push('destination must be a positive integer place id');
  if (origin !== null && origin === destination) errors.push('origin and destination must be different');
  if (!RIDE_TYPES.includes(rideType)) errors.push("rideType must be 'place' or 'course'");
  if (!PERIODS.includes(period)) errors.push("period must be 'day' or 'night'");
}

function validateEstimateQuery(q) {
  const errors = [];
  const value = { origin: toId(q.from), destination: toId(q.to), rideType: q.type, period: q.period };
  validateCommon(value.origin, value.destination, value.rideType, value.period, errors);
  return { ok: errors.length === 0, errors, value };
}

function validateReport(b) {
  const errors = [];
  b = b || {};
  const value = {
    origin: toId(b.origin), destination: toId(b.destination),
    price: typeof b.price === 'number' || (typeof b.price === 'string' && b.price.trim() !== '') ? Number(b.price) : NaN,
    rideType: b.rideType, period: b.period
  };
  validateCommon(value.origin, value.destination, value.rideType, value.period, errors);
  if (!Number.isFinite(value.price)) errors.push('price must be a valid number');
  else if (value.price < MIN_PRICE || value.price > MAX_PRICE)
    errors.push(`price must be between ${MIN_PRICE} and ${MAX_PRICE} FCFA`);
  return { ok: errors.length === 0, errors, value };
}
module.exports = { validateEstimateQuery, validateReport, RIDE_TYPES, PERIODS, MIN_PRICE, MAX_PRICE };
