/**
 * Native GPS & Background Geolocation Service
 * Uses single direct hardware GPS watcher via @capacitor-community/background-geolocation
 * Tracks continuous totalGpsDistance from Start Shift to End Shift with zero drift conflicts.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

const BackgroundGeolocation = registerPlugin('BackgroundGeolocation');

const MAX_ACCURACY_METERS = 25;
const MAX_REASONABLE_SPEED_MPS = 55; // ~200 km/h
const MIN_STEP_DISTANCE_KM = 0.004; // 4 meters minimum displacement to filter GPS noise

let activeNativeWatcherId = null;
let activeBrowserWatchId = null;
let simulationInterval = null;
let currentWatcherGeneration = 0;

/**
 * Haversine formula to compute great-circle distance in kilometers
 */
export function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in KM
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Starts continuous GPS tracking.
 * Returns a cleanup function.
 */
export const startGpsTracker = ({
  onLocationUpdate,
  onStationaryDetected,
  isSimulationMode = false,
}) => {
  const generation = ++currentWatcherGeneration;
  let prevCoords = null;
  let stationaryStartTime = null;
  let isCancelled = false;

  const isCurrent = () => !isCancelled && generation === currentWatcherGeneration;

  // Process incoming GPS coordinate update
  const processLocation = (location) => {
    if (!isCurrent() || !location) return;

    const lat = Number(location.latitude);
    const lng = Number(location.longitude);
    const accuracy = Number(location.accuracy);

    // Validate coordinates and GPS accuracy
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (Number.isFinite(accuracy) && accuracy > MAX_ACCURACY_METERS) return;

    // Validate and format speed
    const rawSpeed = location.speed;
    const hasSpeed = rawSpeed !== null && rawSpeed !== undefined && Number.isFinite(Number(rawSpeed));
    const speedMps = hasSpeed ? Number(rawSpeed) : null;

    if (speedMps !== null && (speedMps < 0 || speedMps > MAX_REASONABLE_SPEED_MPS)) return;

    const speedKmh = speedMps === null ? 0 : Math.max(0, Math.round(speedMps * 3.6));
    const isStationary = speedMps !== null && speedKmh < 1;
    let addedKm = 0;

    if (prevCoords) {
      const distance = calculateHaversineDistanceKm(prevCoords.lat, prevCoords.lng, lat, lng);

      // Add distance only if valid displacement and not stationary jitter
      if (distance >= MIN_STEP_DISTANCE_KM && !isStationary) {
        addedKm = distance;
      }
    }

    prevCoords = { lat, lng };

    // Stationary trigger monitoring
    const now = Date.now();
    if (isStationary) {
      stationaryStartTime ??= now;
      if (now - stationaryStartTime >= 180000 && onStationaryDetected) {
        onStationaryDetected();
        stationaryStartTime = now;
      }
    } else {
      stationaryStartTime = null;
    }

    onLocationUpdate({
      latitude: lat,
      longitude: lng,
      addedKm,
      speedKmh,
      isStationary,
    });
  };

  // 1. Simulation Mode (for testing without GPS hardware)
  if (isSimulationMode) {
    let simLat = 31.5204;
    let simLng = 74.3587;
    let simStationarySec = 0;

    simulationInterval = setInterval(() => {
      if (!isCurrent()) return;
      if (Math.random() > 0.2) {
        simLat += (Math.random() - 0.5) * 0.001;
        simLng += (Math.random() - 0.5) * 0.001;
        simStationarySec = 0;
        onLocationUpdate({
          latitude: simLat,
          longitude: simLng,
          addedKm: 0.04 + Math.random() * 0.03,
          speedKmh: Math.floor(25 + Math.random() * 20),
          isStationary: false,
        });
      } else {
        simStationarySec += 3;
        onLocationUpdate({
          latitude: simLat,
          longitude: simLng,
          addedKm: 0,
          speedKmh: 0,
          isStationary: true,
        });
        if (simStationarySec >= 15 && onStationaryDetected) {
          onStationaryDetected();
          simStationarySec = 0;
        }
      }
    }, 3000);

    return () => {
      isCancelled = true;
      if (simulationInterval) {
        clearInterval(simulationInterval);
        simulationInterval = null;
      }
    };
  }

  // 2. Native Android / iOS Hardware GPS Watcher
  if (Capacitor.isNativePlatform()) {
    BackgroundGeolocation.addWatcher(
      {
        backgroundMessage: 'Tracking active shift distance for Rider Assistant.',
        backgroundTitle: 'Rider Assistant — Shift Active',
        requestPermissions: true,
        stale: false,
        distanceFilter: 5, // Receive updates every 5 meters moved
      },
      (location, error) => {
        if (error) {
          console.warn('Native GPS Watcher error:', error.message || error);
          return;
        }
        if (location) {
          processLocation(location);
        }
      }
    ).then((id) => {
      if (!isCurrent()) {
        BackgroundGeolocation.removeWatcher({ id });
      } else {
        activeNativeWatcherId = id;
      }
    }).catch((err) => {
      console.error('Failed to register native GPS watcher:', err);
    });
  } else {
    // 3. Web Browser Fallback (Desktop / Dev)
    if ('geolocation' in navigator) {
      activeBrowserWatchId = navigator.geolocation.watchPosition(
        (position) => {
          processLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          });
        },
        (err) => {
          console.warn('Browser GPS warning:', err.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 1000,
        }
      );
    }
  }

  return () => {
    isCancelled = true;
    stopGpsTracker();
  };
};

/**
 * Completely stops any active GPS watchers and clears background listeners.
 */
export const stopGpsTracker = async () => {
  currentWatcherGeneration += 1;

  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
  }

  if (activeBrowserWatchId !== null && 'geolocation' in navigator) {
    navigator.geolocation.clearWatch(activeBrowserWatchId);
    activeBrowserWatchId = null;
  }

  if (activeNativeWatcherId !== null) {
    const id = activeNativeWatcherId;
    activeNativeWatcherId = null;
    try {
      await BackgroundGeolocation.removeWatcher({ id });
    } catch (e) {
      console.warn('Error removing native watcher:', e);
    }
  }
};
