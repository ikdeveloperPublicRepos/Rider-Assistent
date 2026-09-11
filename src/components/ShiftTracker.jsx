import React, { useState, useEffect } from 'react';
import { Play, Square, MapPin, Gauge, Fuel, Banknote, TrendingUp, Radio, PlusCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { formatPKR, formatKM, formatDuration, calculateFuelMetrics } from '../utils/formatters';

export default function ShiftTracker({
  activeShift,
  onStartShift,
  onEndShift,
  onLogRide,
  settings,
  simulatedSpeed,
  isSimulationMode,
  onToggleSimulationMode,
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showQuickLogModal, setShowQuickLogModal] = useState(false);
  const [quickFare, setQuickFare] = useState('');
  const [quickDistance, setQuickDistance] = useState('');

  // Shift Timer Counter
  useEffect(() => {
    let timer = null;
    if (activeShift) {
      const startTime = new Date(activeShift.startTime).getTime();
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));

      timer = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [activeShift]);

  const distanceCovered = activeShift ? activeShift.distanceKm : 0;
  const grossEarnings = activeShift ? activeShift.grossEarnings : 0;
  const ridesCount = activeShift ? activeShift.ridesCount : 0;

  const fuelMetrics = calculateFuelMetrics(
    distanceCovered,
    settings.bikeMileage,
    settings.fuelPrice
  );

  const netProfit = grossEarnings - fuelMetrics.fuelCostPkr;
  const avgEarningsPerKm = distanceCovered > 0 ? (grossEarnings / distanceCovered).toFixed(1) : 0;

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
            <Radio size={20} className={activeShift ? 'pulse-icon' : ''} style={{ color: activeShift ? 'var(--accent-green)' : 'var(--text-dim)' }} />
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
          <div style={{ height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '6px' }}>
            {activeShift && (
              <div style={{ fontSize: '0.78rem', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Gauge size={14} />
                <span>Speed: {simulatedSpeed} km/h {simulatedSpeed === 0 ? '(Stationary)' : ''}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ height: '48px', display: 'flex', alignItems: 'center' }}>
          {!activeShift ? (
            <button className="btn-primary" onClick={onStartShift} style={{ padding: '14px', height: '100%' }}>
              <Play size={20} fill="currentColor" />
              <span>START HOME-TO-HOME SHIFT</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '10px', width: '100%', height: '100%' }}>
              <button 
                className="btn-secondary" 
                style={{ flex: 1, justifyContent: 'center', background: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.3)', padding: '12px' }}
                onClick={() => setShowQuickLogModal(true)}
              >
                <PlusCircle size={18} style={{ color: 'var(--accent-green)' }} />
                <span>LOG RIDE</span>
              </button>
              <button className="btn-danger" style={{ flex: 1, padding: '12px' }} onClick={onEndShift}>
                <Square size={18} fill="currentColor" />
                <span>END SHIFT</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Realtime Metrics Grid */}
      <div className="stats-grid">
        <div className="stat-box highlight" style={{ padding: '16px 14px' }}>
          <div className="stat-label">
            <MapPin size={14} style={{ color: 'var(--accent-green)' }} />
            <span>Total Distance</span>
          </div>
          <div className="stat-value">{formatKM(distanceCovered)}</div>
          <div className="stat-sub">FusedLocationProvider</div>
        </div>

        <div className="stat-box" style={{ padding: '16px 14px' }}>
          <div className="stat-label">
            <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
            <span>Fuel Expense</span>
          </div>
          <div className="stat-value" style={{ color: 'var(--accent-amber)' }}>
            {formatPKR(fuelMetrics.fuelCostPkr)}
          </div>
          <div className="stat-sub">
            {fuelMetrics.fuelConsumedLiters}L @ {settings.bikeMileage} KM/L
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-label">
            <Banknote size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span>Gross Fares ({ridesCount})</span>
          </div>
          <div className="stat-value">{formatPKR(grossEarnings)}</div>
          <div className="stat-sub">{ridesCount} Rides Logged</div>
        </div>

        <div className="stat-box highlight" style={{ background: netProfit >= 0 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(15, 23, 42, 0.7))' : 'rgba(239, 68, 68, 0.1)' }}>
          <div className="stat-label">
            <TrendingUp size={14} style={{ color: netProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }} />
            <span>Net Shift Profit</span>
          </div>
          <div className="stat-value" style={{ color: netProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
            {formatPKR(netProfit)}
          </div>
          <div className="stat-sub">
            Avg {formatPKR(avgEarningsPerKm)} / KM
          </div>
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
