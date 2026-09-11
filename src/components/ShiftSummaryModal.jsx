import React from 'react';
import { CheckCircle, MapPin, Fuel, Banknote, TrendingUp, Award, Share2, Download, X } from 'lucide-react';
import { formatPKR, formatKM, calculateFuelMetrics } from '../utils/formatters';

export default function ShiftSummaryModal({ shift, settings, onClose }) {
  if (!shift) return null;

  const distanceKm = shift.distanceKm || 0;
  const grossEarnings = shift.grossEarnings || 0;
  const ridesCount = shift.ridesCount || 0;

  const fuelMetrics = calculateFuelMetrics(
    distanceKm,
    settings.bikeMileage,
    settings.fuelPrice
  );

  const netProfit = grossEarnings - fuelMetrics.fuelCostPkr;
  const avgPkrPerKm = distanceKm > 0 ? (grossEarnings / distanceKm).toFixed(1) : 0;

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

        {/* Highlighted Net Profit Badge */}
        <div 
          style={{
            background: netProfit >= 0 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.15))' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${netProfit >= 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>NET SHIFT PROFIT</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, color: netProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)', margin: '4px 0' }}>
            {formatPKR(netProfit)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>
            Average Rate: {formatPKR(avgPkrPerKm)} / KM
          </div>
        </div>

        {/* Detailed Breakdown Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={16} style={{ color: 'var(--accent-green)' }} />
              <span>Total Distance Covered</span>
            </span>
            <strong style={{ color: '#fff' }}>{formatKM(distanceKm)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Banknote size={16} style={{ color: 'var(--accent-cyan)' }} />
              <span>Gross Ride Earnings ({ridesCount} Rides)</span>
            </span>
            <strong style={{ color: '#fff' }}>{formatPKR(grossEarnings)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Fuel size={16} style={{ color: 'var(--accent-amber)' }} />
              <span>Estimated Fuel Cost</span>
            </span>
            <strong style={{ color: 'var(--accent-amber)' }}>- {formatPKR(fuelMetrics.fuelCostPkr)}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
            <span>Fuel Used: {fuelMetrics.fuelConsumedLiters} Liters</span>
            <span>Rate: PKR {settings.fuelPrice}/L @ {settings.bikeMileage} KM/L</span>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button
            className="btn-primary"
            onClick={onClose}
          >
            <CheckCircle size={18} />
            <span>Done & Save Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
