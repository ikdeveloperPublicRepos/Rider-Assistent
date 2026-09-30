/**
 * RideRateGuide.jsx
 * Smart Ride Rate & Profit Estimator
 *
 * 100% dynamic - no hardcoded fares or prices.
 * All calculations derive from live Settings:
 *   - fuelPrice (PKR / Liter)
 *   - bikeMileage (KM / Liter)
 *
 * Formula:
 *   costPerKm   = fuelPrice / bikeMileage
 *   fuelCost    = avgKm * costPerKm
 *   suggestedFare = fuelCost / (0.90 - targetMarginRatio)
 *     where targetMarginRatio = 0.65 (65% net margin goal)
 *   netProfit   = (suggestedFare * 0.90) - fuelCost
 *   platformTax = suggestedFare * 0.10  (inDrive 10%)
 */

import React from 'react';
import { TrendingUp, Fuel, Banknote, Zap, Route } from 'lucide-react';
import { formatPKR } from '../utils/formatters';

// 4 fixed distance brackets (min, max in KM)
const BRACKETS = [
  { label: 'Short Ride',  minKm: 0,  maxKm: 5,  emoji: '🏠', colorAccent: '#22d3ee', borderRgb: '34, 211, 238' },
  { label: 'Medium Ride', minKm: 5,  maxKm: 10, emoji: '🛣️',  colorAccent: '#a78bfa', borderRgb: '167, 139, 250' },
  { label: 'Long Ride',   minKm: 10, maxKm: 15, emoji: '🚀', colorAccent: '#f59e0b', borderRgb: '245, 158, 11' },
  { label: 'Far Ride',    minKm: 15, maxKm: 25, emoji: '🌆', colorAccent: '#34d399', borderRgb: '52, 211, 153' },
];

// Target net profit margin after platform tax (65% of gross fare becomes driver's goal)
const TARGET_NET_MARGIN = 0.65;
const PLATFORM_TAX = 0.10;

/**
 * Calculate per-bracket metrics given dynamic settings.
 */
function calcBracket(bracket, fuelPrice, bikeMileage) {
  const avgKm = (bracket.minKm + bracket.maxKm) / 2;

  // Solve for gross fare:
  const costPerKm = fuelPrice / bikeMileage;
  const rawFuelCost = avgKm * costPerKm;
  const denom = (1 - PLATFORM_TAX) - TARGET_NET_MARGIN;
  const rawSuggestedFare = denom > 0 ? rawFuelCost / denom : rawFuelCost * 4;

  const suggestedFare = Math.ceil(rawSuggestedFare / 5) * 5; // Round up to nearest 5

  const rawTax = suggestedFare * 0.10;

  const displayFuel = Math.round(rawFuelCost);
  const displayTax = Math.round(rawTax);
  const displayNetProfit = suggestedFare - displayTax - displayFuel;

  return {
    avgKm,
    fuelCost: displayFuel,
    suggestedFare,
    netProfit: displayNetProfit,
    platformTax: displayTax,
  };
}

export default function RideRateGuide({ settings }) {
  const fuelPrice   = Number(settings?.fuelPrice)   > 0 ? Number(settings.fuelPrice)   : 275;
  const bikeMileage = Number(settings?.bikeMileage) > 0 ? Number(settings.bikeMileage) : 45;

  const costPerKm = fuelPrice / bikeMileage;

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Section Header */}
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div className="card-title">
          <TrendingUp size={20} style={{ color: '#22d3ee' }} />
          <span>Smart Ride Rate Guide</span>
        </div>
        <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textAlign: 'right', lineHeight: 1.4 }}>
          Rs.{fuelPrice}/L · {bikeMileage} KM/L
        </div>
      </div>

      {/* Dynamic Info Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '8px 12px',
          background: 'rgba(34, 211, 238, 0.07)',
          borderRadius: '8px',
          border: '1px solid rgba(34, 211, 238, 0.2)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Fuel size={13} style={{ color: '#f59e0b' }} />
          <strong style={{ color: 'var(--text-main)' }}>Cost/KM:</strong>
          <span style={{ color: '#f59e0b', fontWeight: 700 }}>{formatPKR(costPerKm)}</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Zap size={13} style={{ color: '#a78bfa' }} />
          <strong style={{ color: 'var(--text-main)' }}>Platform Tax:</strong>
          <span style={{ color: '#a78bfa', fontWeight: 700 }}>10% inDrive</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Banknote size={13} style={{ color: '#34d399' }} />
          <strong style={{ color: 'var(--text-main)' }}>Target Margin:</strong>
          <span style={{ color: '#34d399', fontWeight: 700 }}>65%</span>
        </span>
      </div>

      {/* Bracket Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '10px',
        }}
      >
        {BRACKETS.map((bracket) => {
          const { avgKm, fuelCost, suggestedFare, netProfit, platformTax } = calcBracket(bracket, fuelPrice, bikeMileage);
          const rangeLabel = `${bracket.minKm}–${bracket.maxKm} KM`;

          return (
            <div
              key={bracket.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '13px 12px',
                background: `linear-gradient(135deg, rgba(${bracket.borderRgb}, 0.09), rgba(15, 23, 42, 0.75))`,
                border: `1px solid rgba(${bracket.borderRgb}, 0.35)`,
                borderRadius: '12px',
              }}
            >
              {/* Bracket Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {bracket.label}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                    <Route size={11} style={{ color: bracket.colorAccent }} />
                    <span style={{ fontSize: '0.72rem', color: bracket.colorAccent, fontWeight: 700 }}>{rangeLabel}</span>
                  </div>
                </div>
                <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>{bracket.emoji}</span>
              </div>

              {/* Suggested Fare Hero Value */}
              <div style={{ textAlign: 'center', padding: '8px 6px', background: `rgba(${bracket.borderRgb}, 0.12)`, borderRadius: '8px' }}>
                <div style={{ fontSize: '0.63rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>
                  Min. Suggested Fare
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, color: bracket.colorAccent }}>
                  {formatPKR(suggestedFare)}
                </div>
                <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', marginTop: '2px' }}>avg {avgKm} KM</div>
              </div>

              {/* Breakdown Row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Fuel size={10} style={{ color: '#f59e0b' }} /> Fuel Cost
                  </span>
                  <span style={{ color: '#f59e0b', fontWeight: 700 }}>{formatPKR(fuelCost)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Zap size={10} style={{ color: '#a78bfa' }} /> Platform Tax
                  </span>
                  <span style={{ color: '#a78bfa', fontWeight: 700 }}>−{formatPKR(platformTax)}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.71rem',
                    marginTop: '2px',
                    paddingTop: '4px',
                    borderTop: `1px solid rgba(${bracket.borderRgb}, 0.25)`,
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                    <Banknote size={10} style={{ color: '#34d399' }} /> Net Profit
                  </span>
                  <span style={{ fontWeight: 800, color: netProfit >= 0 ? '#34d399' : '#ef4444' }}>
                    {formatPKR(netProfit)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <p style={{ fontSize: '0.63rem', color: 'var(--text-dim)', textAlign: 'center', margin: 0, lineHeight: 1.5 }}>
        ⚡ Rates auto-update on every Settings save. Update Petrol Price &amp; Bike Mileage for accurate guide.
      </p>
    </div>
  );
}
