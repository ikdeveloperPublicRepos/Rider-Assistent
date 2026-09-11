import React, { useState, useEffect } from 'react';
import { History, Calendar, TrendingUp, MapPin, Fuel, Banknote, Clock, Award, Trash2 } from 'lucide-react';
import { getShiftHistory } from '../services/storage';
import { formatPKR, formatKM, calculateFuelMetrics } from '../utils/formatters';

export default function ShiftHistory({ settings }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    setHistory(getShiftHistory());
  }, []);

  // Calculate 30-Day / Lifetime Totals
  const totalShifts = history.length;
  const totalGross = history.reduce((acc, curr) => acc + (curr.grossEarnings || 0), 0);
  const totalDistance = history.reduce((acc, curr) => acc + (curr.distanceKm || 0), 0);
  const totalRides = history.reduce((acc, curr) => acc + (curr.ridesCount || 0), 0);

  const totalFuelMetrics = calculateFuelMetrics(totalDistance, settings.bikeMileage, settings.fuelPrice);
  const totalNetProfit = totalGross - totalFuelMetrics.fuelCostPkr;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Info */}
      <div className="glass-card">
        <div className="card-header">
          <div className="card-title" style={{ width: '100%', justifyContent: 'center', textAlign: 'center', padding: '4px 0' }}>
            <History size={20} style={{ color: 'var(--accent-green)' }} />
            <span>Shift History & Daily Ledger</span>
          </div>
        </div>

        {/* Lifetime / 30-Day Aggregated Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginTop: '10px' }}>
          <div className="stat-box highlight" style={{ padding: '12px 10px' }}>
            <div className="stat-label">
              <TrendingUp size={14} style={{ color: 'var(--accent-green)' }} />
              <span>Net Profit ({totalShifts} Shifts)</span>
            </div>
            <div className="stat-value" style={{ color: 'var(--accent-green)', fontSize: '1.15rem' }}>
              {formatPKR(totalNetProfit)}
            </div>
            <div className="stat-sub">{totalRides} Total Rides Logged</div>
          </div>

          <div className="stat-box" style={{ padding: '12px 10px' }}>
            <div className="stat-label">
              <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
              <span>Total Fuel Spent</span>
            </div>
            <div className="stat-value" style={{ color: 'var(--accent-amber)', fontSize: '1.15rem' }}>
              {formatPKR(totalFuelMetrics.fuelCostPkr)}
            </div>
            <div className="stat-sub">{formatKM(totalDistance)} Driven</div>
          </div>
        </div>
      </div>

      {/* Daily Shift Log Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          📅 Recorded Shift Receipts
        </div>

        {history.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '30px 16px', color: 'var(--text-muted)' }}>
            <Calendar size={36} style={{ color: 'var(--text-dim)', marginBottom: '10px' }} />
            <p style={{ fontSize: '0.88rem', margin: 0 }}>No shift history recorded yet.</p>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Start and complete a shift to view receipt analytics here.</span>
          </div>
        ) : (
          history.map((shift) => {
            const shiftDate = new Date(shift.startTime).toLocaleDateString([], {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const shiftTime = new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const fuel = calculateFuelMetrics(shift.distanceKm, settings.bikeMileage, settings.fuelPrice);
            const net = shift.grossEarnings - fuel.fuelCostPkr;

            return (
              <div
                key={shift.id}
                className="glass-card"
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
                  <span
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      color: net >= 0 ? 'var(--accent-green)' : 'var(--accent-red)',
                    }}
                  >
                    Net: {formatPKR(net)}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', background: 'rgba(255,255,255,0.03)', padding: '8px 10px', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Gross Fares</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff' }}>{formatPKR(shift.grossEarnings)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Distance</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{formatKM(shift.distanceKm)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Fuel Cost</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-amber)' }}>{formatPKR(fuel.fuelCostPkr)}</div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
