/**
 * demandEngineService.js
 * Demand Engine & Return Route Calculator
 *
 * Uses the single saved Primary Origin / Base location.
 * Completely removed Haversine iteration across multiple origins.
 */

import { calculateHaversineDistanceKm } from './gpsService';

const ORIGINS_KEY = 'rider_origins';

/**
 * Retrieves the single saved primary origin object from localStorage.
 * Handles legacy array data gracefully by retrieving the first item.
 */
export function getSavedOrigin() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORIGINS_KEY) || 'null');
    if (Array.isArray(saved)) {
      return saved[0] || null;
    }
    return saved && typeof saved === 'object' ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Calculates return route to the single saved primary origin directly.
 *
 * @param {Object} currentLocation - Current rider location { lat, lng } or { latitude, longitude }
 * @param {Object} [overrideOrigin] - Optional single origin object { name, lat, lng }
 * @returns {Object} Return route result with success state, origin info, and calculated distance
 */
export function calculateReturnRoute(currentLocation, overrideOrigin = null) {
  const targetOrigin = overrideOrigin || getSavedOrigin();

  if (!targetOrigin || targetOrigin.lat == null || targetOrigin.lng == null || targetOrigin.lat === '' || targetOrigin.lng === '') {
    return {
      success: false,
      error: 'No valid primary origin location saved.',
      origin: targetOrigin || null,
      distanceKm: 0,
    };
  }

  const currentLat = currentLocation?.lat ?? currentLocation?.latitude;
  const currentLng = currentLocation?.lng ?? currentLocation?.longitude;

  if (currentLat == null || currentLng == null || !Number.isFinite(Number(currentLat)) || !Number.isFinite(Number(currentLng))) {
    return {
      success: false,
      error: 'Current location unavailable.',
      origin: targetOrigin,
      distanceKm: 0,
    };
  }

  const distanceKm = calculateHaversineDistanceKm(
    Number(currentLat),
    Number(currentLng),
    Number(targetOrigin.lat),
    Number(targetOrigin.lng)
  );

  return {
    success: true,
    origin: targetOrigin,
    destinationName: targetOrigin.name || 'Primary Origin / Base',
    distanceKm: Number(distanceKm.toFixed(2)),
  };
}
