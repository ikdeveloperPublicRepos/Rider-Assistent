import React, { useState, useEffect } from 'react';
import { History, Calendar, TrendingUp, MapPin, Fuel, Banknote, Award, Trash2, X, Receipt } from 'lucide-react';
import { getShiftHistory, deleteShiftRecordByDate } from '../services/storage';
import { formatPKR, formatKM, calculateFuelMetrics } from '../utils/formatters';

export default function ShiftHistory({ settings }) {
  const [history, setHistory] = useState([]);
  const [selectedShift, setSelectedShift] = useState(null);

  useEffect(() => {
    setHistory(getShiftHistory());
  }, []);

  const toFiniteNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  };

  const getTripMetrics = (shift) => {
    const trips = Array.isArray(shift.trips) ? shift.trips : [];
    return {
      distance: trips.length > 0
        ? trips.reduce((sum, trip) => sum + toFiniteNumber(trip.km ?? trip.distanceKm), 0)
        : toFiniteNumber(shift.loggedTripsDistance),
      gross: trips.length > 0
        ? trips.reduce((sum, trip) => sum + toFiniteNumber(trip.fare ?? trip.farePkr), 0)
        : toFiniteNumber(shift.grossEarnings),
      rides: trips.length > 0 ? trips.length : toFiniteNumber(shift.ridesCount),
    };
  };

  const handleDelete = (dateStr) => {
    const updated = deleteShiftRecordByDate(dateStr);
    setHistory(updated);
  };

  // Calculate 30-Day / Lifetime Totals (Trip-centric) - only last 7 days
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recentShifts = history.filter((shift) => {
    const shiftDate = new Date(shift.startTime);
    const metrics = getTripMetrics(shift);
    const gpsDistance = toFiniteNumber(shift.totalGpsDistance ?? shift.distanceKm);
    return shiftDate >= sevenDaysAgo && (gpsDistance > 0 || metrics.distance > 0 || metrics.gross > 0 || metrics.rides > 0);
  });

  const totalShifts = recentShifts.length;
  const totalGross = recentShifts.reduce((acc, curr) => acc + getTripMetrics(curr).gross, 0);
  const totalTripsDistance = recentShifts.reduce((acc, curr) => acc + getTripMetrics(curr).distance, 0);
  const totalFuelMetrics = calculateFuelMetrics(totalTripsDistance, settings.bikeMileage, settings.fuelPrice);
  const totalPlatformTax = totalGross * 0.10;
  const totalTripsNetProfit = totalGross - totalFuelMetrics.fuelCostPkr - totalPlatformTax;

  return (
    <div className="shift-history-page" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Header Info */}
      <div className="glass-card shift-history-summary">
        <div className="card-header">
          <div className="card-title" style={{ width: '100%', justifyContent: 'center', textAlign: 'center', padding: '4px 0' }}>
            <History size={20} style={{ color: 'var(--accent-green)' }} />
            <span>Shift History & Daily Ledger</span>
          </div>
        </div>

        {/* Lifetime / 30-Day Aggregated Metrics */}
        <div className="history-summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '10px' }}>
          <div className="stat-box highlight" style={{ padding: '11px 9px' }}>
            <div className="stat-label">
              <TrendingUp size={14} style={{ color: 'var(--accent-green)' }} />
              <span>Total Trips Distance</span>
            </div>
            <div className="stat-value" style={{ color: 'var(--accent-cyan)', fontSize: '1.15rem' }}>
              {formatKM(totalTripsDistance)}
            </div>
          </div>

          <div className="stat-box" style={{ padding: '11px 9px', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
            <div className="stat-label">
              <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
              <span>Total Trips Fuel Cost</span>
            </div>
            <div className="stat-value" style={{ color: 'var(--accent-amber)', fontSize: '1.15rem' }}>
              {formatPKR(totalFuelMetrics.fuelCostPkr)}
            </div>
          </div>

          <div className="stat-box" style={{ padding: '11px 9px', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
            <div className="stat-label">
              <Award size={14} style={{ color: (totalTripsNetProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)') }} />
              <span>Total Trips Net Profit</span>
            </div>
            <div className="stat-value" style={{ color: (totalTripsNetProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'), fontSize: '1.15rem' }}>
              {formatPKR(totalTripsNetProfit)}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Shift Log Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="history-section-label" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <Calendar size={14} />
          <span>Recorded Shift Receipts</span>
        </div>

        {recentShifts.length === 0 ? (
          <div className="glass-card history-empty-state" style={{ textAlign: 'center', padding: '26px 16px', color: 'var(--text-muted)' }}>
            <Calendar size={34} style={{ color: 'var(--text-dim)', marginBottom: '8px' }} />
            <p style={{ fontSize: '0.88rem', margin: 0 }}>No shift history recorded yet.</p>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Start and complete a shift to view receipt analytics here.</span>
          </div>
        ) : (
          recentShifts.map((shift) => {
            const metrics = getTripMetrics(shift);
            const shiftDate = new Date(shift.startTime).toLocaleDateString([], {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const shiftTime = new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const fuel = calculateFuelMetrics(metrics.distance, settings.bikeMileage, settings.fuelPrice);
            const platformTax = metrics.gross * 0.10;
            const net = metrics.gross - fuel.fuelCostPkr - platformTax;

            return (
              <div
                key={shift.id}
                className="glass-card history-shift-card"
                role="button"
                tabIndex={0}
                onClick={() => setSelectedShift(shift)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedShift(shift);
                  }
                }}
                style={{
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  borderLeft: '4px solid var(--accent-green)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Calendar size={14} style={{ color: 'var(--accent-green)' }} />
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>{shiftDate}</strong>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>({shiftTime})</span>
                  </div>
                  <button
                    type="button"
                    className="history-delete-button"
                    aria-label={`Delete shift from ${shiftDate}`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDelete(new Date(shift.startTime).toISOString().slice(0, 10));
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', background: 'rgba(255,255,255,0.03)', padding: '8px 10px', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Trips Distance</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{formatKM(metrics.distance)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Trips Fuel Cost</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-amber)' }}>{formatPKR(fuel.fuelCostPkr)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Trips Net Profit</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: net >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>{formatPKR(net)}</div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedShift && (() => {
        const metrics = getTripMetrics(selectedShift);
        const gpsDistance = toFiniteNumber(selectedShift.totalGpsDistance ?? selectedShift.distanceKm);
        const fuel = calculateFuelMetrics(metrics.distance, settings.bikeMileage, settings.fuelPrice);
        const platformTax = metrics.gross * 0.10;
        const net = metrics.gross - fuel.fuelCostPkr - platformTax;
        const totalFuel = calculateFuelMetrics(gpsDistance, settings.bikeMileage, settings.fuelPrice);
        const date = new Date(selectedShift.startTime).toLocaleDateString([], {
          weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
        });
        const receiptRows = [
          { label: 'Total GPS Distance', subtitle: 'Background Location', value: formatKM(gpsDistance), color: 'var(--accent-cyan)' },
          { label: 'Trips Distance', subtitle: 'Manual Trip Logs', value: formatKM(metrics.distance), color: '#60a5fa' },
          { label: 'Total Fuel Expenses', subtitle: 'Shift Total (Incl. Idle)', value: formatPKR(totalFuel.fuelCostPkr), color: 'var(--accent-amber)' },
          { label: 'Trips Fuel Expenses', subtitle: 'Manual Trip Distance', value: formatPKR(fuel.fuelCostPkr), color: '#fb923c' },
          { label: 'Gross Fare', subtitle: `${metrics.rides} Rides Logged`, value: formatPKR(metrics.gross), color: '#a78bfa' },
          { label: 'Trips Net Profit', subtitle: 'Tax Deducted', value: formatPKR(net), color: net >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' },
        ];

        return (
          <div className="modal-overlay" onClick={() => setSelectedShift(null)}>
            <div className="modal-card" onClick={(event) => event.stopPropagation()}>
              <div style={{ textAlign: 'center', paddingBottom: '14px', borderBottom: '1px dashed var(--border-color)' }}>
                <button aria-label="Close receipt" onClick={() => setSelectedShift(null)} style={{ position: 'absolute', top: '18px', right: '18px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
                <Receipt size={30} style={{ color: 'var(--accent-green)', marginBottom: '6px' }} />
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800 }}>Daily Receipt</h2>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{date}</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {receiptRows.map(({ label, subtitle, value, color }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '9px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: 'var(--text-muted)' }}>{label}</div>
                      <div style={{ color: 'var(--text-dim)', fontSize: '0.68rem', marginTop: '2px' }}>{subtitle}</div>
                    </div>
                    <strong style={{ color, textAlign: 'right', whiteSpace: 'nowrap' }}>{value}</strong>
                  </div>
                ))}
              </div>

              <button className="btn-primary" onClick={() => setSelectedShift(null)} style={{ marginTop: '2px' }}>Close</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
