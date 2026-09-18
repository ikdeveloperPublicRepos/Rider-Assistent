import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Square,
  MapPin,
  Navigation,
  Fuel,
  Banknote,
  Zap,
  Radio,
  PlusCircle,
  CheckCircle2,
  Gauge,
  Route,
  Pause,
} from 'lucide-react';
import { formatPKR, formatKM, formatDuration } from '../utils/formatters';

export default function ShiftTracker({
  activeShift,
  onStartShift,
  onEndShift,
  onLogRide,
  settings,
  simulatedSpeed,
  isSimulationMode,
  onToggleSimulationMode,
  isShiftPaused,
  onTogglePause,
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const elapsedSecondsRef = useRef(0);
  const activeSecondsRef = useRef(0);
  const runningSinceRef = useRef(null);
  const [showQuickLogModal, setShowQuickLogModal] = useState(false);
  const [quickFare, setQuickFare] = useState('');
  const [quickDistance, setQuickDistance] = useState('');

  // Reset the active-time clock only when a new shift starts.
  useEffect(() => {
    if (!activeShift) {
      activeSecondsRef.current = 0;
      elapsedSecondsRef.current = 0;
      setElapsedSeconds(0);
      runningSinceRef.current = null;
      return;
    }

    activeSecondsRef.current = 0;
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);
    runningSinceRef.current = Date.now();
  }, [activeShift?.id]);

  // Count only time while the shift is actively tracking.
  useEffect(() => {
    if (!activeShift || isShiftPaused) {
      if (activeShift && runningSinceRef.current !== null) {
        activeSecondsRef.current += Math.floor((Date.now() - runningSinceRef.current) / 1000);
        runningSinceRef.current = null;
        elapsedSecondsRef.current = activeSecondsRef.current;
        setElapsedSeconds(elapsedSecondsRef.current);
      }
      return undefined;
    }

    runningSinceRef.current ??= Date.now();
    const updateElapsed = () => {
      elapsedSecondsRef.current = activeSecondsRef.current
        + Math.floor((Date.now() - runningSinceRef.current) / 1000);
      setElapsedSeconds(elapsedSecondsRef.current);
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [activeShift?.id, isShiftPaused]);

  // 1. Distance Tracking Separation
  // Card 1: Total GPS Distance (Live background GPS location updates only)
  const totalGpsDistance = activeShift
    ? Number(activeShift.totalGpsDistance ?? activeShift.distanceKm ?? 0)
    : 0;

  // Card 2: Trips Distance (Sum of manually logged trip kilometers)
  const trips = activeShift?.trips || [];
  const loggedTripsDistance = trips.length > 0
    ? trips.reduce((sum, t) => sum + (Number(t.km) || 0), 0)
    : Number(activeShift?.loggedTripsDistance || 0);

  // Card 4: Gross Fare (Sum of all manually logged ride fares)
  const grossFare = trips.length > 0
    ? trips.reduce((sum, t) => sum + (Number(t.fare) || Number(t.farePkr) || 0), 0)
    : Number(activeShift?.grossEarnings || 0);

  const ridesCount = trips.length > 0 ? trips.length : Number(activeShift?.ridesCount || 0);

  // Derived Fuel & Net Profit Calculations with Edge-Case Guarding
  const bikeMileage = Number(settings.bikeMileage) > 0 ? Number(settings.bikeMileage) : 45;
  const fuelPrice = Number(settings.fuelPrice) >= 0 ? Number(settings.fuelPrice) : 275;

  // Card 3: Total Fuel Expenses = (Total GPS Distance / Bike Mileage) * Fuel Price
  const totalFuelCost = (totalGpsDistance / bikeMileage) * fuelPrice;

  // Trips Fuel Expense = (Trips Distance / Bike Mileage) * Fuel Price
  const tripsFuelCost = (loggedTripsDistance / bikeMileage) * fuelPrice;

  // Card 6: Trips Net Profit = Gross Fare - Trips Fuel Expense - Platform Tax
  const platformTax = grossFare * 0.10;
  const tripsNetProfit = grossFare - tripsFuelCost - platformTax;

  const handleQuickLogSubmit = (e) => {
    e.preventDefault();
    if (!quickFare || !quickDistance) return;

    onLogRide({
      farePkr: Number(quickFare),
      distanceKm: Number(quickDistance),
      timestamp: new Date().toISOString(),
    });

    setQuickFare('');
    setQuickDistance('');
    setShowQuickLogModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Shift Foreground Status Banner */}
      <div className="glass-card" style={{ padding: '20px 18px', background: activeShift ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(15, 23, 42, 0.8))' : undefined, borderColor: activeShift ? 'rgba(16, 185, 129, 0.4)' : undefined }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
          <div className="card-title">
            <Radio size={20} className={activeShift && !isShiftPaused ? 'pulse-icon' : ''} style={{ color: activeShift && !isShiftPaused ? 'var(--accent-green)' : 'var(--text-dim)' }} />
            <span>Home-to-Home Shift Status</span>
          </div>
        </div>

        <div style={{ textAlign: 'center', margin: '14px 0 18px 0', minHeight: '82px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700 }}>
            {activeShift ? 'ACTIVE SHIFT DURATION' : 'READY TO START SHIFT'}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2.6rem', fontWeight: 800, letterSpacing: '0.05em', color: activeShift ? 'var(--accent-green)' : 'var(--text-main)', lineHeight: 1.1 }}>
            {formatDuration(elapsedSeconds)}
          </div>
          {activeShift && isShiftPaused && (
            <div style={{ color: 'var(--accent-amber)', fontSize: '0.78rem', fontWeight: 700, marginTop: '6px' }}>⏸ PAUSED</div>
          )}
          <div style={{ height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '6px' }}>
            {activeShift && (
              <div style={{ fontSize: '0.78rem', color: isShiftPaused ? 'var(--text-dim)' : 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {!isShiftPaused && <Gauge size={14} />}
                <span>{isShiftPaused ? 'Background tracking suspended' : `Speed: ${simulatedSpeed} km/h ${simulatedSpeed === 0 ? '(Stationary)' : ''}`}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ minHeight: '48px', display: 'flex', alignItems: 'center' }}>
          {!activeShift ? (
            <button className="btn-primary" onClick={onStartShift} style={{ padding: '14px', height: '100%' }}>
              <Play size={20} fill="currentColor" />
              <span>START HOME-TO-HOME SHIFT</span>
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
              <button 
                className="btn-secondary" 
                style={{ width: '100%', justifyContent: 'center', background: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.3)', padding: '12px' }}
                onClick={() => setShowQuickLogModal(true)}
              >
                <PlusCircle size={18} style={{ color: 'var(--accent-green)' }} />
                <span>LOG RIDE</span>
              </button>
              <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                <button
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center', background: isShiftPaused ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', borderColor: isShiftPaused ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.35)', color: isShiftPaused ? 'var(--accent-green)' : 'var(--accent-amber)', padding: '12px' }}
                  onClick={onTogglePause}
                >
                  {isShiftPaused ? <Play size={18} fill="currentColor" /> : <Pause size={18} />}
                  <span>{isShiftPaused ? 'RESUME' : 'PAUSE'}</span>
                </button>
                <button className="btn-danger" style={{ flex: 1, padding: '12px' }} onClick={onEndShift}>
                  <Square size={18} fill="currentColor" />
                  <span>END SHIFT</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 6-Card Structured Summary Grid */}
      <div
        className="stats-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '12px',
        }}
      >
        {/* Card 1: Total GPS Distance */}
        <div className="stat-box" style={{ padding: '14px 12px', borderColor: 'rgba(34, 211, 238, 0.45)', background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.09), rgba(15, 23, 42, 0.7))' }}>
          <div className="stat-label">
            <MapPin size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span>Total GPS Distance</span>
          </div>
          <div className="stat-value" style={{ color: 'var(--accent-cyan)' }}>
            {formatKM(totalGpsDistance)}
          </div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>Background Location</div>
        </div>

        {/* Card 2: Trips Distance */}
        <div className="stat-box" style={{ padding: '14px 12px', borderColor: 'rgba(59, 130, 246, 0.45)', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08), rgba(15, 23, 42, 0.7))' }}>
          <div className="stat-label">
            <Route size={14} style={{ color: '#60a5fa' }} />
            <span>Trips Distance</span>
          </div>
          <div className="stat-value" style={{ color: '#60a5fa' }}>
            {formatKM(loggedTripsDistance)}
          </div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>Manual Trip Logs</div>
        </div>

        {/* Card 3: Total Fuel Expenses */}
        <div className="stat-box" style={{ padding: '14px 12px', borderColor: 'rgba(245, 158, 11, 0.45)', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.09), rgba(15, 23, 42, 0.7))' }}>
          <div className="stat-label">
            <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
            <span>Total Fuel Expenses</span>
          </div>
          <div className="stat-value" style={{ color: 'var(--accent-amber)' }}>
            {formatPKR(totalFuelCost)}
          </div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>Shift Total (Incl. Idle)</div>
        </div>

{/* Card 5: Trips Fuel Expenses */}
        <div
          className="stat-box"
          style={{
            padding: '14px 12px',
            borderColor: 'rgba(249, 115, 22, 0.45)',
            background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.08), rgba(15, 23, 42, 0.7))',
          }}
        >
          <div className="stat-label">
            <Fuel size={14} style={{ color: '#fb923c' }} />
            <span>Trips Fuel Expenses</span>
          </div>
          <div className="stat-value" style={{ color: '#fb923c' }}>
            {formatPKR(tripsFuelCost)}
          </div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>Manual Trip Distance</div>
        </div>
        {/* Card 4: Gross Fare */}
        <div className="stat-box" style={{ padding: '14px 12px', borderColor: 'rgba(167, 139, 250, 0.4)', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(15, 23, 42, 0.7))' }}>
          <div className="stat-label">
            <Banknote size={14} style={{ color: '#a78bfa' }} />
            <span>Gross Fare</span>
          </div>
          <div className="stat-value">{formatPKR(grossFare)}</div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>{ridesCount} Rides Logged</div>
        </div>
  
        {/* Card 6: Trips Net Profit */}
        <div
          className="stat-box"
          style={{
            padding: '14px 12px',
            background: tripsNetProfit >= 0
              ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.13), rgba(15, 23, 42, 0.7))'
              : 'rgba(239, 68, 68, 0.1)',
            borderColor: tripsNetProfit >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.4)',
          }}
        >
          <div className="stat-label">
            <Zap size={14} style={{ color: tripsNetProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }} />
            <span>Trips Net Profit</span>
          </div>
          <div className="stat-value" style={{ color: tripsNetProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
            {formatPKR(tripsNetProfit)}
          </div>
          <div className="stat-sub" style={{ color: 'var(--text-muted)' }}>Tax Deducted</div>
        </div>
      </div>

      {/* Quick Ride Logger Modal */}
      {showQuickLogModal && (
        <div className="modal-overlay" onClick={() => setShowQuickLogModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="card-title">
                <PlusCircle size={20} style={{ color: 'var(--accent-green)' }} />
                <span>Log Completed Ride</span>
              </div>
              <button 
                onClick={() => setShowQuickLogModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleQuickLogSubmit}>
              <div className="form-group">
                <label className="form-label">Fare Received from Passenger (PKR)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="e.g. 350"
                  value={quickFare}
                  onChange={(e) => setQuickFare(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ride Distance (KM)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input-field"
                  placeholder="e.g. 5.5"
                  value={quickDistance}
                  onChange={(e) => setQuickDistance(e.target.value)}
                  required
                />
              </div>

              <div style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary">
                  <CheckCircle2 size={18} />
                  <span>Log Ride & Update Balance</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
