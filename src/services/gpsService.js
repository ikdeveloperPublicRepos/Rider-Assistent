/**
 * GPS & Shift Location Service
 * Native foreground tracking with browser and device-only fallbacks.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

const BackgroundGeolocation = registerPlugin('BackgroundGeolocation');
const MAX_ACCURACY_METERS = 20;
const MAX_REASONABLE_SPEED_MPS = 55;
const MIN_DISTANCE_KM = 0.005;

let watchId = null;
let nativeWatcherId = null;
let nativeWatcherPromise = null;
let trackerGeneration = 0;
let releasePromise = Promise.resolve();
let simulationInterval = null;

const removeNativeWatcher = async () => {
  const activeId = nativeWatcherId;
  const pendingWatcher = nativeWatcherPromise;
  nativeWatcherId = null;
  nativeWatcherPromise = null;

  if (activeId !== null) {
    await BackgroundGeolocation.removeWatcher({ id: activeId });
    return;
  }

  if (pendingWatcher) {
    try {
      const id = await pendingWatcher;
      if (id !== null && id !== undefined) {
        await BackgroundGeolocation.removeWatcher({ id });
      }
    } catch {
      // The watcher was never created, so there is nothing to remove.
    }
  }
};

const stopNativeWatcher = () => {
  releasePromise = releasePromise
    .catch(() => undefined)
    .then(removeNativeWatcher);
  return releasePromise;
};

const clearBrowserWatcher = () => {
  if (watchId !== null && 'geolocation' in navigator) {
    navigator.geolocation.clearWatch(watchId);
  }
  watchId = null;
};

export const startGpsTracker = ({ onLocationUpdate, onStationaryDetected, isSimulationMode = false }) => {
  const generation = ++trackerGeneration;
  let prevCoords = null;
  let stationarySince = null;
  let fallbackStarted = false;
  let nativeFallbackAttempted = false;
  let cancelled = false;

  const isCurrent = () => !cancelled && generation === trackerGeneration;

  const handleLocation = ({ latitude, longitude, accuracy, speed = null, timestamp = Date.now() }) => {
    if (!isCurrent()) return;

    const numericAccuracy = Number(accuracy);
    if (!Number.isFinite(numericAccuracy) || numericAccuracy > MAX_ACCURACY_METERS) return;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const hasSpeed = speed !== null && speed !== undefined && Number.isFinite(Number(speed));
    const speedMps = hasSpeed ? Number(speed) : null;
    if (speedMps !== null && (speedMps < 0 || speedMps > MAX_REASONABLE_SPEED_MPS)) return;

    const speedKmh = speedMps === null ? 0 : Math.max(0, Math.round(speedMps * 3.6));
    const isStationary = speedMps !== null && speedKmh < 1;
    let addedKm = 0;

    if (prevCoords) {
      const distanceKm = calculateHaversineDistanceKm(
        prevCoords.latitude,
        prevCoords.longitude,
        latitude,
        longitude
      );

      // Explicit stationary fixes never add GPS drift. A null speed is common
      // on browser GPS, so displacement is used only when speed is unavailable.
      if (distanceKm > MIN_DISTANCE_KM && !isStationary) {
        addedKm = distanceKm;
      }
    }

    prevCoords = { latitude, longitude };

    if (isStationary) {
      stationarySince ??= timestamp;
      if (timestamp - stationarySince >= 180000 && onStationaryDetected) {
        onStationaryDetected();
        stationarySince = timestamp;
      }
    } else {
      stationarySince = null;
    }

    onLocationUpdate({ latitude, longitude, addedKm, speedKmh, isStationary });
  };

  const startBrowserFallback = () => {
    if (fallbackStarted || !isCurrent()) return;
    fallbackStarted = true;
    if (!('geolocation' in navigator)) {
      console.warn('Browser does not support Geolocation API');
      return;
    }

    watchId = navigator.geolocation.watchPosition(
      (position) => handleLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        speed: position.coords.speed,
        timestamp: position.timestamp,
      }),
      (error) => console.warn('GPS location permission or hardware warning:', error.message),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 1000 }
    );
  };

  const startNativeWatcher = async (options) => {
    if (!isCurrent()) return;

    const watcherPromise = BackgroundGeolocation.addWatcher(options, (location, error) => {
      if (error) {
        console.warn('Native GPS watcher error:', error.message || error);
        if (nativeFallbackAttempted) startBrowserFallback();
        else startFallbackWatcher();
        return;
      }
      if (location) handleLocation(location);
    });
    nativeWatcherPromise = watcherPromise;

    try {
      const id = await watcherPromise;
      if (!isCurrent()) {
        await BackgroundGeolocation.removeWatcher({ id });
        return;
      }
      nativeWatcherId = id;
    } catch (error) {
      console.warn('Native GPS watcher start failed:', error);
      if (nativeFallbackAttempted) startBrowserFallback();
      else startFallbackWatcher();
    }
  };

  const startFallbackWatcher = async () => {
    if (fallbackStarted || !isCurrent()) return;
    fallbackStarted = true;
    await stopNativeWatcher();
    if (!isCurrent()) return;

    if (Capacitor.isNativePlatform()) {
      nativeFallbackAttempted = true;
      fallbackStarted = false;
      await startNativeWatcher({
        backgroundMessage: 'Tracking ride distance for Rider Assistant.',
        backgroundTitle: 'Shift Tracker Active',
        requestPermissions: true,
        stale: false,
        distanceFilter: 0,
      });
      return;
    }
    startBrowserFallback();
  };

  const initialize = async () => {
    await stopNativeWatcher();
    if (!isCurrent()) return;

    if (isSimulationMode) {
      let lastLat = 31.5204;
      let lastLng = 74.3587;
      let stationaryTimerSec = 0;
      simulationInterval = setInterval(() => {
        if (!isCurrent()) return;
        if (Math.random() > 0.2) {
          lastLat += (Math.random() - 0.5) * 0.001;
          lastLng += (Math.random() - 0.5) * 0.001;
          stationaryTimerSec = 0;
          onLocationUpdate({ latitude: lastLat, longitude: lastLng, addedKm: 0.04 + Math.random() * 0.04, speedKmh: Math.floor(25 + Math.random() * 20), isStationary: false });
        } else {
          stationaryTimerSec += 5;
          onLocationUpdate({ latitude: lastLat, longitude: lastLng, addedKm: 0, speedKmh: 0, isStationary: true });
          if (stationaryTimerSec >= 15 && onStationaryDetected) {
            onStationaryDetected();
            stationaryTimerSec = 0;
          }
        }
      }, 3000);
      return;
    }

    if (Capacitor.isNativePlatform()) {
      await startNativeWatcher({
        backgroundMessage: 'Tracking ride distance for Rider Assistant.',
        backgroundTitle: 'Shift Tracker Active',
        requestPermissions: true,
        stale: false,
        distanceFilter: 10,
      });
    } else {
      startBrowserFallback();
    }
  };

  initialize();

  return () => {
    cancelled = true;
    if (generation === trackerGeneration) trackerGeneration += 1;
    if (simulationInterval) clearInterval(simulationInterval);
    simulationInterval = null;
    clearBrowserWatcher();
    stopNativeWatcher();
  };
};

export const stopGpsTracker = async () => {
  trackerGeneration += 1;
  if (simulationInterval) clearInterval(simulationInterval);
  simulationInterval = null;
  clearBrowserWatcher();
  await stopNativeWatcher();
};

function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
