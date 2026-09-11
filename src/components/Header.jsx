import React from 'react';
import { Navigation, Zap, BatteryCharging, ShieldAlert } from 'lucide-react';
import { getCurrentTimeWindow } from '../utils/formatters';

export default function Header({ isShiftActive, activeDistanceKm, settings }) {
  const timeWindow = getCurrentTimeWindow();

  return (
    <header 
      className="app-header" 
      style={{ 
        width: '100%', 
        maxWidth: '100%', 
        minWidth: 0, 
        overflowX: 'hidden', 
        boxSizing: 'border-box', 
        padding: '10px 14px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between' 
      }}
    >
      <div className="brand" style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div className="brand-icon" style={{ flexShrink: 0 }}>
          <Navigation size={20} />
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 className="brand-title" style={{ fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Rider Assistant</h1>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {settings.miuiOptimizationEnabled && (
          <div 
            title="Redmi / MIUI Foreground Battery Optimization Bypass Active"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#f59e0b',
              fontSize: '0.72rem',
              fontWeight: '600'
            }}
          >
            <Zap size={12} />
            <span>MIUI ACTIVE</span>
          </div>
        )}
      </div>
    </header>
  );
}
