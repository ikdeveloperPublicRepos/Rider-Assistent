import React from 'react';
import { CheckCircle, MapPin, Fuel, Banknote, TrendingUp, Award, Share2, Download, X } from 'lucide-react';
import { formatPKR, formatKM, calculateFuelMetrics } from '../utils/formatters';

export default function ShiftSummaryModal({ shift, settings, onClose, onSave }) {
  if (!shift) return null;

  const toFiniteNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  };

  const totalGpsDistance = toFiniteNumber(shift.totalGpsDistance ?? shift.distanceKm);
  const trips = shift.trips || [];
  const loggedTripsDistance = trips.length > 0
    ? trips.reduce((sum, t) => sum + toFiniteNumber(t.km ?? t.distanceKm), 0)
    : toFiniteNumber(shift.loggedTripsDistance);

  const grossEarnings = trips.length > 0
    ? trips.reduce((sum, t) => sum + toFiniteNumber(t.fare ?? t.farePkr), 0)
    : toFiniteNumber(shift.grossEarnings);

  const ridesCount = trips.length > 0 ? trips.length : toFiniteNumber(shift.ridesCount);

  const bikeMileage = Number(settings.bikeMileage) > 0 ? Number(settings.bikeMileage) : 45;
  const fuelPrice = Number(settings.fuelPrice) >= 0 ? Number(settings.fuelPrice) : 275;

  const totalFuelCost = (totalGpsDistance / bikeMileage) * fuelPrice;
  const tripsFuelCost = (loggedTripsDistance / bikeMileage) * fuelPrice;

  const shiftNetProfit = grossEarnings - totalFuelCost;
  const platformTax = grossEarnings * 0.10;
  const tripsNetProfit = grossEarnings - tripsFuelCost - platformTax;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Receipt Header */}
        <div style={{ textAlign: 'center', position: 'relative', paddingBottom: '12px', borderBottom: '1px dashed var(--border-color)' }}>
          <button
            onClick={onClose}
            style={{ position: 'absolute', top: 0, right: 0, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
          
          <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-green)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
            <Award size={28} />
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, color: '#fff' }}>
            Shift Completed!
          </h2>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Home-to-Home Shift Summary Receipt
          </div>
        </div>

        {/* Highlighted Net Profit Badges */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div 
            style={{
              background: shiftNetProfit >= 0 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.15))' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${shiftNetProfit >= 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '12px',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>SHIFT NET PROFIT</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, color: shiftNetProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)', margin: '2px 0' }}>
              {formatPKR(shiftNetProfit)}
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Incl. Idle Fuel</div>
          </div>

          <div 
            style={{
              background: tripsNetProfit >= 0 ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(15, 23, 42, 0.6))' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${tripsNetProfit >= 0 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '12px',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>TRIPS NET PROFIT</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, color: tripsNetProfit >= 0 ? 'var(--accent-amber)' : 'var(--accent-red)', margin: '2px 0' }}>
              {formatPKR(tripsNetProfit)}
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Tax Deducted</div>
          </div>
        </div>

        {/* Detailed Breakdown Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} style={{ color: 'var(--accent-green)' }} />
              <span>Total GPS Distance</span>
            </span>
            <strong style={{ color: 'var(--accent-green)' }}>{formatKM(totalGpsDistance)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>Trips Logged Distance</span>
            </span>
            <strong style={{ color: 'var(--accent-cyan)' }}>{formatKM(loggedTripsDistance)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Banknote size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>Gross Fare ({ridesCount} Rides)</span>
            </span>
            <strong style={{ color: '#fff' }}>{formatPKR(grossEarnings)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
              <span>Total Fuel Expenses</span>
            </span>
            <strong style={{ color: 'var(--accent-amber)' }}>- {formatPKR(totalFuelCost)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
            <span>Rate: PKR {settings.fuelPrice}/L @ {settings.bikeMileage} KM/L</span>
            <span>Trips Fuel Cost: {formatPKR(tripsFuelCost)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Platform Tax (10%)</span>
            <strong style={{ color: 'var(--accent-red)' }}>- {formatPKR(platformTax)}</strong>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button
            className="btn-primary"
            onClick={onSave || onClose}
          >
            <CheckCircle size={18} />
            <span>Done & Save Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
