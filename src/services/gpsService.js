/**
 * GPS & Shift Location Service
 * Supports Real Hardware Device GPS (with location noise filtering)
 * and Demo Simulation Drive Mode.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

// Dynamically register the Background Geolocation plugin
const BackgroundGeolocation = registerPlugin('BackgroundGeolocation');

let watchId = null;
let nativeWatcherId = null;
let nativeWatcherPromise = null;
let nativeWatcherGeneration = 0;
let simulationInterval = null;

const releaseNativeWatcher = async () => {
  const pendingWatcher = nativeWatcherPromise;
  const activeWatcherId = nativeWatcherId;

  nativeWatcherPromise = null;
  nativeWatcherId = null;
  nativeWatcherGeneration += 1;

  if (activeWatcherId !== null) {
    await BackgroundGeolocation.removeWatcher({ id: activeWatcherId });
    return;
  }

  if (pendingWatcher) {
    const id = await pendingWatcher;
    if (id !== null && id !== undefined) {
      await BackgroundGeolocation.removeWatcher({ id });
    }
  }
};

export const startGpsTracker = ({ onLocationUpdate, onStationaryDetected, isSimulationMode = false }) => {
  let lastLat = 31.5204;
  let lastLng = 74.3587;
  let stationaryTimerSec = 0;

  if (isSimulationMode) {
    // Simulated Demo Movement
    simulationInterval = setInterval(() => {
      const drivingProb = Math.random();
      
      if (drivingProb > 0.2) {
        const latDelta = (Math.random() - 0.5) * 0.001;
        const lngDelta = (Math.random() - 0.5) * 0.001;
        lastLat += latDelta;
        lastLng += lngDelta;
        
        const addedKm = 0.04 + Math.random() * 0.04;
        const currentSpeedKmh = Math.floor(25 + Math.random() * 20);

        stationaryTimerSec = 0;

        onLocationUpdate({
          latitude: lastLat,
          longitude: lastLng,
          addedKm,
          speedKmh: currentSpeedKmh,
          isStationary: false,
        });
      } else {
        stationaryTimerSec += 5;

        onLocationUpdate({
          latitude: lastLat,
          longitude: lastLng,
          addedKm: 0,
          speedKmh: 0,
          isStationary: true,
        });

        if (stationaryTimerSec >= 15 && onStationaryDetected) {
          onStationaryDetected();
          stationaryTimerSec = 0;
        }
      }
    }, 3000);

    return () => clearInterval(simulationInterval);
  }

  let prevCoords = null;
  let stationarySince = null;

  const handleLocation = ({ latitude, longitude, speed = 0, timestamp = Date.now() }) => {
    let addedKm = 0;
    const speedKmh = Math.max(0, Math.round(speed * 3.6));
    const isStationary = speedKmh < 1;

    if (prevCoords) {
      const dist = calculateHaversineDistanceKm(
        prevCoords.latitude,
        prevCoords.longitude,
        latitude,
        longitude
      );

      // Stationary GPS fixes drift; never add that noise to shift distance.
      if (!isStationary && dist > 0.005) {
        addedKm = dist;
        stationarySince = null;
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

  if (Capacitor.isNativePlatform()) {
    const watcherGeneration = nativeWatcherGeneration + 1;
    nativeWatcherGeneration = watcherGeneration;
    const watcherPromise = BackgroundGeolocation.addWatcher(
      {
        backgroundMessage: 'Tracking ride distance for Rider Assistant.',
        backgroundTitle: 'Shift Tracker Active',
        requestPermissions: true,
        stale: false,
        distanceFilter: 10,
      },
      (location, error) => {
        if (error) {
          console.warn('Native GPS permission or hardware warning:', error.message || error);
          return;
        }

        if (location) {
          handleLocation({
            latitude: location.latitude,
            longitude: location.longitude,
            speed: location.speed || 0,
            timestamp: location.time || Date.now(),
          });
        }
      }
    ).then((id) => {
      if (watcherGeneration !== nativeWatcherGeneration) {
        BackgroundGeolocation.removeWatcher({ id });
        return null;
      }
      nativeWatcherId = id;
      return id;
    }).catch((error) => {
      console.error('Native GPS start failed:', error);
      return null;
    });
    nativeWatcherPromise = watcherPromise;

    return () => {
      releaseNativeWatcher();
    };
  }

  if ('geolocation' in navigator) {
    watchId = navigator.geolocation.watchPosition(
      (position) => handleLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        speed: position.coords.speed || 0,
        timestamp: position.timestamp,
      }),
      (error) => console.warn('GPS location permission or hardware warning:', error.message),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 1000 }
    );

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      watchId = null;
    };
  }

  console.warn('Browser does not support Geolocation API');
};

export const stopGpsTracker = async () => {
  if (simulationInterval) clearInterval(simulationInterval);
  simulationInterval = null;
  if (watchId !== null && 'geolocation' in navigator) {
    navigator.geolocation.clearWatch(watchId);
  }
  watchId = null;
  await releaseNativeWatcher();
};

function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
