import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Navigation from './components/Navigation';
import ShiftTracker from './components/ShiftTracker';
import ShiftHistory from './components/ShiftHistory';
import DemandEngine from './components/DemandEngine';
import AiAssistant from './components/AiAssistant';
import Settings from './components/Settings';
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
  const [isStationaryAlert, setIsStationaryAlert] = useState(false);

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
      distanceKm: 0,
      grossEarnings: 0,
      ridesCount: 0,
      status: 'active',
    };

    setActiveShiftState(newShift);
    saveActiveShift(newShift);
  };

  // End Shift Handler
  const handleEndShift = () => {
    if (!activeShift) return;

    const endedShift = {
      ...activeShift,
      endTime: new Date().toISOString(),
      status: 'completed',
    };

    addCompletedShift(endedShift);
    setCompletedShiftSummary(endedShift);
    setActiveShiftState(null);
    saveActiveShift(null);
    stopGpsTracker();
  };

  // Log Ride Handler (called from ShiftTracker or Floating Overlay)
  const handleLogRide = ({ farePkr, distanceKm }) => {
    if (!activeShift) {
      // Auto-start shift if logging a ride while shift off
      const autoShift = {
        id: `shift-${Date.now()}`,
        startTime: new Date().toISOString(),
        distanceKm: Number(distanceKm),
        grossEarnings: Number(farePkr),
        ridesCount: 1,
        status: 'active',
      };
      setActiveShiftState(autoShift);
      saveActiveShift(autoShift);
    } else {
      const updatedShift = {
        ...activeShift,
        distanceKm: activeShift.distanceKm + Number(distanceKm),
        grossEarnings: activeShift.grossEarnings + Number(farePkr),
        ridesCount: activeShift.ridesCount + 1,
      };

      setActiveShiftState(updatedShift);
      saveActiveShift(updatedShift);
    }

    addLoggedRide({
      id: `ride-${Date.now()}`,
      farePkr: Number(farePkr),
      distanceKm: Number(distanceKm),
      timestamp: new Date().toISOString(),
    });
  };

  // Battery-Optimized GPS Tracking Loop
  useEffect(() => {
    if (!activeShift) return;

    let accumulatedKmBuffer = 0;

    const stopFn = startGpsTracker({
      onLocationUpdate: ({ addedKm, speedKmh }) => {
        setSimulatedSpeed(speedKmh);

        if (addedKm > 0) {
          accumulatedKmBuffer += addedKm;

          // Battery Optimization: Throttle React state re-renders to 0.02 KM (20m) chunks
          if (accumulatedKmBuffer >= 0.02) {
            const chunkToCommit = accumulatedKmBuffer;
            accumulatedKmBuffer = 0;

            setActiveShiftState((prev) => {
              if (!prev) return null;
              const nextShift = {
                ...prev,
                distanceKm: prev.distanceKm + chunkToCommit,
              };
              saveActiveShift(nextShift);
              return nextShift;
            });
          }
        }
      },
      onStationaryDetected: () => {
        if (settings.autoStationaryTrigger) {
          setIsStationaryAlert(true);
        }
      },
      isSimulationMode,
    });

    return () => {
      if (stopFn) stopFn();
    };
  }, [activeShift?.id, settings.autoStationaryTrigger, isSimulationMode]);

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
      <main className="main-content" style={{ width: '100%', minWidth: 0, overflowX: 'hidden', boxSizing: 'border-box' }}>
        {activeTab === 'shift' && (
          <ShiftTracker
            activeShift={activeShift}
            onStartShift={handleStartShift}
            onEndShift={handleEndShift}
            onLogRide={handleLogRide}
            settings={settings}
            simulatedSpeed={simulatedSpeed}
            isSimulationMode={isSimulationMode}
            onToggleSimulationMode={(val) => setIsSimulationMode(val)}
          />
        )}

        {activeTab === 'history' && (
          <ShiftHistory settings={settings} />
        )}

        {activeTab === 'demand' && <DemandEngine />}

        {activeTab === 'ai' && (
          <AiAssistant
            activeShift={activeShift}
            settings={settings}
            onNavigateToSettings={() => setActiveTab('settings')}
          />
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

      {/* Global Pinned Overlay Button (System Alert Window Simulation) */}
      {activeShift && activeTab !== 'overlay' && (
        <div
          style={{
            position: 'fixed',
            bottom: '80px',
            right: '20px',
            zIndex: 9999,
          }}
        >
          <button
            onClick={() => setActiveTab('overlay')}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#fff',
              border: '3px solid #ffffff',
              boxShadow: '0 0 25px rgba(16, 185, 129, 0.7)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.2s ease',
            }}
            title="Pinned Rider Assistant Overlay (Tap to open Quick Logger & Demand Spots)"
          >
            <span style={{ fontSize: '1.4rem' }}>🔥</span>
          </button>
        </div>
      )}

      {/* Shift Completion Receipt Modal */}
      {completedShiftSummary && (
        <ShiftSummaryModal
          shift={completedShiftSummary}
          settings={settings}
          onClose={() => setCompletedShiftSummary(null)}
        />
      )}
    </div>
  );
}
