// Core business logic. Pure functions (no database) so they are easy to test.
const { haversine } = require('../utils/distance');
const { median } = require('../utils/median');

const MIN_REPORTS = 3;
const NIGHT_MULTIPLIER = 1.2;

function roundTo50(price) {
  return Math.round(price / 50) * 50;
}

// Day price from the exam formulas.
function fallbackDayPrice(distanceKm, rideType) {
  if (rideType === 'place') return 300 + 50 * Math.max(0, distanceKm - 3);
  return 2000 + 250 * distanceKm; // course
}

function fallbackPrice(distanceKm, rideType, period) {
  const day = fallbackDayPrice(distanceKm, rideType);
  return roundTo50(period === 'night' ? day * NIGHT_MULTIPLIER : day);
}

// prices = array of reported prices for the matching route/type/period (last 90 days)
function buildEstimate({ origin, destination, rideType, period, prices }) {
  const distanceKm = haversine(origin.latitude, origin.longitude, destination.latitude, destination.longitude);
  const base = {
    success: true, origin: origin.name, destination: destination.name,
    rideType, period, distance: Math.round(distanceKm * 10) / 10, reportCount: prices.length
  };
  if (prices.length >= MIN_REPORTS) {
    return { ...base, recommendedPrice: roundTo50(median(prices)),
      minPrice: Math.min(...prices), maxPrice: Math.max(...prices), source: 'community' };
  }
  const rec = fallbackPrice(distanceKm, rideType, period);
  return { ...base, recommendedPrice: rec,
    minPrice: roundTo50(rec * 0.9), maxPrice: roundTo50(rec * 1.1), source: 'estimation',
    notice: 'ESTIMATION — INSUFFICIENT COMMUNITY REPORTS' };
}
module.exports = { roundTo50, fallbackPrice, buildEstimate, MIN_REPORTS };
