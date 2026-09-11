import React, { useState } from 'react';
import { Flame, Clock, Sun, Sunset, Moon, MapPin, Compass, Navigation, Zap, AlertCircle } from 'lucide-react';
import { getDemandSpotsForTimeWindow } from '../services/demandEngineService';
import { getCurrentTimeWindow, formatPKR } from '../utils/formatters';

export default function DemandEngine() {
  const currentTimeWindow = getCurrentTimeWindow();
  const [selectedWindow, setSelectedWindow] = useState(currentTimeWindow.id);

  const windowTabs = [
    { id: 'morning', label: '10 AM – 2 PM', icon: Sun, desc: 'Commercial & Universities' },
    { id: 'evening', label: '5 PM – 9 PM', icon: Sunset, desc: 'Food Streets & Plazas' },
    { id: 'night', label: '10 PM – 1 AM', icon: Moon, desc: 'Terminals & Healthcare' },
  ];

  const spots = getDemandSpotsForTimeWindow(selectedWindow);
  const activeTabMeta = windowTabs.find((w) => w.id === selectedWindow) || {
    label: currentTimeWindow.label,
    desc: currentTimeWindow.focus,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Info */}
      <div className="glass-card">
        <div className="card-header">
          <div className="card-title" style={{ width: '100%', justifyContent: 'center', textAlign: 'center', padding: '4px 0' }}>
            <Flame size={20} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
            <span>Time-Based Rush Demand Engine</span>
          </div>
        </div>

      

        {/* Schedule Selector Tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {windowTabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = selectedWindow === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedWindow(tab.id)}
                style={{
                  padding: '10px 6px',
                  borderRadius: 'var(--radius-md)',
                  background: isSelected ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 255, 255, 0.04)',
                  border: `1px solid ${isSelected ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-color)'}`,
                  color: isSelected ? '#fbbf24' : 'var(--text-muted)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Radar Map Simulation Graphic */}
      <div className="glass-card" style={{ padding: '14px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Navigation size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span>Demand Radar Map (Lahore Central)</span>
          </span>
          <span style={{ fontSize: '0.7rem', color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>LIVE SATELLITE</span>
        </div>

        {/* Mock Map Canvas */}
        <div
          style={{
            height: '140px',
            borderRadius: 'var(--radius-md)',
            background: 'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.12) 0%, rgba(15, 23, 42, 0.95) 70%)',
            border: '1px solid var(--border-color)',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Radar Circles */}
          <div style={{ position: 'absolute', width: '80px', height: '80px', borderRadius: '50%', border: '1px dashed rgba(16, 185, 129, 0.3)' }} />
          <div style={{ position: 'absolute', width: '130px', height: '130px', borderRadius: '50%', border: '1px dashed rgba(6, 182, 212, 0.2)' }} />

          {/* User Location Pulse Pin */}
          <div style={{ zIndex: 5, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 15px var(--accent-green)' }} />
            <span style={{ fontSize: '0.65rem', color: '#fff', fontWeight: 700, marginTop: '2px', background: 'rgba(0,0,0,0.6)', padding: '1px 6px', borderRadius: '4px' }}>YOU</span>
          </div>

          {/* Hotspot Dots */}
          {spots.map((spot, idx) => {
            const offsets = [
              { top: '20%', left: '25%' },
              { top: '30%', right: '20%' },
              { bottom: '25%', left: '30%' },
              { bottom: '20%', right: '25%' },
            ];
            const pos = offsets[idx % offsets.length];
            return (
              <div
                key={spot.id}
                style={{
                  position: 'absolute',
                  ...pos,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'rgba(15, 23, 42, 0.85)',
                  padding: '3px 7px',
                  borderRadius: '12px',
                  border: '1px solid rgba(245, 158, 11, 0.5)',
                  fontSize: '0.65rem',
                  color: '#fbbf24',
                  fontWeight: 600,
                }}
              >
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fbbf24' }} />
                <span>{spot.name.split(' ')[0]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Spot Recommendation List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Top Spots for {activeTabMeta.label}
        </div>

        {spots.map((spot) => {
          const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(spot.name + ', Lahore')}`;
          return (
            <div
              key={spot.id}
              className="glass-card"
              style={{ padding: '14px', cursor: 'pointer', transition: 'transform 0.2s ease, border-color 0.2s ease' }}
              onClick={() => window.open(mapsUrl, '_blank')}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff' }}>{spot.name}</h3>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent-cyan)', fontWeight: 600, marginTop: '2px' }}>
                    {spot.category} • Peak {spot.peakHours}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '8px' }}>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background: spot.demandLevel === 'EXTREME' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                      color: spot.demandLevel === 'EXTREME' ? '#f87171' : '#fbbf24',
                      border: `1px solid ${spot.demandLevel === 'EXTREME' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(245, 158, 11, 0.4)'}`,
                      whiteSpace: 'nowrap',
                      display: 'inline-block',
                    }}
                  >
                    {spot.demandLevel} DEMAND
                  </span>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', whiteSpace: 'nowrap' }}>
                    Est. Wait {spot.estWaitMins}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: 'rgba(15, 23, 42, 0.6)', padding: '8px 10px', borderRadius: '8px', margin: '8px 0' }}>
                <div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>Distance from You</span>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--accent-green)' }}>{spot.distanceKm} KM</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>Avg Expected Fare</span>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)' }}>{formatPKR(spot.avgFarePkr)}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Zap size={14} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
                  <span>{spot.tips}</span>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(mapsUrl, '_blank');
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(16, 185, 129, 0.2))',
                    border: '1px solid rgba(6, 182, 212, 0.4)',
                    color: 'var(--accent-cyan)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    flexShrink: 0,
                  }}
                >
                  <Navigation size={12} />
                  <span>Navigate</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
