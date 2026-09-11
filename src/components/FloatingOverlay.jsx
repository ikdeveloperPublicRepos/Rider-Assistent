import React, { useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Layers, Flame, PlusCircle, CheckCircle2, Navigation, Move, Sparkles } from 'lucide-react';
import { getTopNearbySpots } from '../services/demandEngineService';
import { formatPKR } from '../utils/formatters';

const NativeFloatingOverlay = registerPlugin('FloatingOverlay');

export const toggleNativeOverlay = async (show) => {
  if (!Capacitor.isNativePlatform()) return;

  try {
    if (show) {
      await NativeFloatingOverlay.showOverlay();
    } else {
      await NativeFloatingOverlay.hideOverlay();
    }
  } catch (error) {
    // Permission navigation intentionally rejects until the user grants overlay access.
    console.warn('Native floating overlay unavailable:', error);
  }
};

export default function FloatingOverlay({ activeShift, onLogRide, isStationaryAlert, clearStationaryAlert }) {
  const [isOpen, setIsOpen] = useState(isStationaryAlert);
  const [position, setPosition] = useState({ x: 20, y: 120 });
  const [fareInput, setFareInput] = useState('');
  const [distanceInput, setDistanceInput] = useState('');
  const [loggedSuccessMsg, setLoggedSuccessMsg] = useState(false);

  React.useEffect(() => {
    toggleNativeOverlay(isOpen);

    return () => {
      toggleNativeOverlay(false);
    };
  }, [isOpen]);

  const nearbySpots = getTopNearbySpots(3);

  const handleLogRide = (e) => {
    e.preventDefault();
    if (!fareInput || !distanceInput) return;

    onLogRide({
      farePkr: Number(fareInput),
      distanceKm: Number(distanceInput),
      timestamp: new Date().toISOString(),
    });

    setLoggedSuccessMsg(true);
    setFareInput('');
    setDistanceInput('');

    setTimeout(() => {
      setLoggedSuccessMsg(false);
    }, 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Intro Header */}
      <div className="glass-card">
        <div className="card-header">
          <div className="card-title">
            <Layers size={20} style={{ color: 'var(--accent-cyan)' }} />
            <span>Floating Window</span>
          </div>
        </div>
      </div>

      {/* Simulator Frame */}
      <div className="overlay-sim-container">
       

        {/* Floating Bubble Widget (Draggable Simulation) */}
        <div
          className="floating-btn-widget"
          style={{ top: `${position.y}px`, right: `${position.x}px` }}
          onClick={() => {
            setIsOpen(!isOpen);
            if (clearStationaryAlert) clearStationaryAlert();
          }}
          title="Tap to toggle Rider Assistant Floating Overlay"
        >
          <div className="floating-pulse-ring"></div>
          <Flame size={26} />
        </div>

        {/* Overlay Pop-up Modal Window */}
        {isOpen && (
          <div className="overlay-modal-popover">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>
                <Flame size={18} style={{ color: 'var(--accent-amber)' }} />
                <span>Demand Spotter & Quick Logger</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Top Nearby Rush Spots */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-green)', textTransform: 'uppercase', marginBottom: '6px' }}>
                🔥 Nearby Rush Hotspots (2-4 KM)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {nearbySpots.map((spot) => {
                  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(spot.name + ', Lahore')}`;
                  return (
                    <div
                      key={spot.id}
                      onClick={() => window.open(mapsUrl, '_blank')}
                      style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer',
                        transition: 'background 0.2s ease',
                      }}
                      title="Tap to open route in Google Maps"
                    >
                      <div>
                        <strong style={{ color: '#fff', display: 'block', textDecoration: 'underline' }}>{spot.name}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{spot.category}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{spot.distanceKm} KM 🧭</span>
                        <div style={{ fontSize: '0.65rem', color: 'var(--accent-amber)' }}>Wait {spot.estWaitMins}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Fare & Distance Logger Form */}
            <form onSubmit={handleLogRide} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Inline Fare & Distance Input
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="number"
                  placeholder="Fare (PKR)"
                  className="input-field"
                  style={{ padding: '8px 10px', fontSize: '0.85rem' }}
                  value={fareInput}
                  onChange={(e) => setFareInput(e.target.value)}
                  required
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ride Distance (KM)"
                  className="input-field"
                  style={{ padding: '8px 10px', fontSize: '0.85rem' }}
                  value={distanceInput}
                  onChange={(e) => setDistanceInput(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ padding: '10px', fontSize: '0.85rem', marginTop: '4px' }}
              >
                <PlusCircle size={16} />
                <span>Log Ride & Get Spots</span>
              </button>
            </form>

            {loggedSuccessMsg && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#34d399',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <CheckCircle2 size={14} />
                <span>Ride Logged! Shift balance updated instantly.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
