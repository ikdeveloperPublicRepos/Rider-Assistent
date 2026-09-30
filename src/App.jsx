import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Navigation from './components/Navigation';
import ShiftTracker from './components/ShiftTracker';
import ShiftHistory from './components/ShiftHistory';
import Settings from './components/Settings';
import RideRateGuide from './components/RideRateGuide';
import ShiftSummaryModal from './components/ShiftSummaryModal';
import SplashScreen from './components/SplashScreen';

import {
  getSettings,
  saveSettings,
  getActiveShift,
  saveActiveShift,
  addCompletedShift,
  addLoggedRide,
  hydrateFromIndexedDB,
} from './services/storage';

import { startGpsTracker, stopGpsTracker } from './services/gpsService';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState('shift');
  const [settings, setSettingsState] = useState(getSettings());
  const [activeShift, setActiveShiftState] = useState(getActiveShift());
  const [completedShiftSummary, setCompletedShiftSummary] = useState(null);
  const [simulatedSpeed, setSimulatedSpeed] = useState(0);
  const [isShiftPaused, setIsShiftPaused] = useState(false);

  const [isSimulationMode, setIsSimulationMode] = useState(false);

  // Auto-hydrate settings from IndexedDB if LocalStorage was cleared
  useEffect(() => {
    hydrateFromIndexedDB(() => {
      setSettingsState(getSettings());
    });
  }, []);

  // Synchronize settings changes
  const handleSaveSettings = (newSettings) => {
    setSettingsState(newSettings);
    saveSettings(newSettings);
  };

  // Start Shift Handler
  const handleStartShift = () => {
    const newShift = {
      id: `shift-${Date.now()}`,
      startTime: new Date().toISOString(),
      totalGpsDistance: 0,
      loggedTripsDistance: 0,
      trips: [],
      distanceKm: 0, // Fallback alias for background location
      grossEarnings: 0,
      ridesCount: 0,
      status: 'active',
    };

    setActiveShiftState(newShift);
    setIsShiftPaused(false);
    saveActiveShift(newShift);
  };

  const togglePauseShift = () => {
    setIsShiftPaused((wasPaused) => {
      const willPause = !wasPaused;
      if (willPause) stopGpsTracker();
      return willPause;
    });
  };

  // End Shift Handler
  const handleEndShift = async () => {
    if (!activeShift) return;

    // Stop location updates before taking the final snapshot. This prevents a
    // late GPS callback from racing with receipt persistence.
    await stopGpsTracker();

    const endedShift = {
      ...activeShift,
      endTime: new Date().toISOString(),
      status: 'completed',
    };

    setCompletedShiftSummary(endedShift);
  };

  const handleSaveCompletedShift = () => {
    if (!completedShiftSummary) return;

    // Persist the exact receipt snapshot before clearing the active shift.
    const savedHistory = addCompletedShift(completedShiftSummary);
    if (!savedHistory) return;
    setActiveShiftState(null);
    setIsShiftPaused(false);
    saveActiveShift(null);
    setCompletedShiftSummary(null);
  };

  // Log Ride Handler (called from ShiftTracker)
  const handleLogRide = ({ farePkr, distanceKm }) => {
    const fareNum = Number(farePkr) || 0;
    const kmNum = Number(distanceKm) || 0;
    const newTrip = {
      id: `ride-${Date.now()}`,
      fare: fareNum,
      km: kmNum,
      timestamp: new Date().toISOString(),
    };

    if (!activeShift) {
      // Auto-start shift if logging a ride while shift off
      const autoShift = {
        id: `shift-${Date.now()}`,
        startTime: new Date().toISOString(),
        totalGpsDistance: 0,
        loggedTripsDistance: kmNum,
        trips: [newTrip],
        distanceKm: 0,
        grossEarnings: fareNum,
        ridesCount: 1,
        status: 'active',
      };
      setActiveShiftState(autoShift);
      saveActiveShift(autoShift);
    } else {
      const existingTrips = activeShift.trips || [];
      const updatedTrips = [...existingTrips, newTrip];
      const updatedShift = {
        ...activeShift,
        loggedTripsDistance: (activeShift.loggedTripsDistance || 0) + kmNum,
        trips: updatedTrips,
        grossEarnings: (activeShift.grossEarnings || 0) + fareNum,
        ridesCount: (activeShift.ridesCount || 0) + 1,
      };

      setActiveShiftState(updatedShift);
      saveActiveShift(updatedShift);
    }

    addLoggedRide({
      id: `ride-${Date.now()}`,
      farePkr: fareNum,
      distanceKm: kmNum,
      timestamp: new Date().toISOString(),
    });
  };

  // Battery-Optimized GPS Tracking Loop
  useEffect(() => {
    if (!activeShift || isShiftPaused) return;

    let accumulatedKmBuffer = 0;

    const stopFn = startGpsTracker({
      onLocationUpdate: ({ addedKm, speedKmh }) => {
        setSimulatedSpeed(speedKmh);

        if (addedKm > 0) {
          accumulatedKmBuffer += addedKm;

          // Battery Optimization: Throttle React state re-renders to 0.01 KM (10m) chunks
          if (accumulatedKmBuffer >= 0.01) {
            const chunkToCommit = accumulatedKmBuffer;
            accumulatedKmBuffer = 0;

            setActiveShiftState((prev) => {
              if (!prev) return null;
              const newGpsDist = (prev.totalGpsDistance ?? prev.distanceKm ?? 0) + chunkToCommit;
              const nextShift = {
                ...prev,
                totalGpsDistance: newGpsDist,
                distanceKm: newGpsDist,
              };
              saveActiveShift(nextShift);
              return nextShift;
            });
          }
        }
      },
      onStationaryDetected: () => {
        // Stationary event detection available for UI
      },
      isSimulationMode,
    });

    return () => {
      if (accumulatedKmBuffer > 0) {
        const remainingChunk = accumulatedKmBuffer;
        accumulatedKmBuffer = 0;
        setActiveShiftState((prev) => {
          if (!prev) return null;
          const newGpsDist = (prev.totalGpsDistance ?? prev.distanceKm ?? 0) + remainingChunk;
          const nextShift = {
            ...prev,
            totalGpsDistance: newGpsDist,
            distanceKm: newGpsDist,
          };
          saveActiveShift(nextShift);
          return nextShift;
        });
      }
      if (stopFn) stopFn();
    };
  }, [activeShift?.id, isSimulationMode, isShiftPaused]);

  return (
    <div className="app-wrapper" style={{ width: '100%', minWidth: 0, overflowX: 'hidden', boxSizing: 'border-box' }}>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Header Bar */}
      <Header
        isShiftActive={!!activeShift}
        activeDistanceKm={activeShift ? activeShift.distanceKm : 0}
        settings={settings}
      />

      {/* Main Tab Content */}
      <main className={`main-content main-content-${activeTab}`} style={{ width: '100%', minWidth: 0, overflowX: 'hidden', boxSizing: 'border-box' }}>
        {activeTab === 'shift' && (
          <ShiftTracker
            activeShift={activeShift}
            onStartShift={handleStartShift}
            onEndShift={handleEndShift}
            onLogRide={handleLogRide}
            isShiftPaused={isShiftPaused}
            onTogglePause={togglePauseShift}
            settings={settings}
            simulatedSpeed={simulatedSpeed}
            isSimulationMode={isSimulationMode}
            onToggleSimulationMode={(val) => setIsSimulationMode(val)}
          />
        )}

        {activeTab === 'history' && (
          <ShiftHistory settings={settings} />
        )}

        {activeTab === 'rates' && (
          <RideRateGuide settings={settings} />
        )}

        {activeTab === 'settings' && (
          <Settings settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </main>

      {/* Bottom Navigation */}
      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeShift={activeShift}
      />

      {/* Shift Completion Receipt Modal */}
      {completedShiftSummary && (
        <ShiftSummaryModal
          shift={completedShiftSummary}
          settings={settings}
          onClose={() => setCompletedShiftSummary(null)}
          onSave={handleSaveCompletedShift}
        />
      )}
    </div>
  );
}
