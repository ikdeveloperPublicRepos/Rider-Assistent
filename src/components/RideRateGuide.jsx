/**
 * RideRateGuide.jsx
 * Smart Ride Rate & Profit Estimator
 *
 * 100% Dynamic Fare Estimator for Exact Distances [5, 10, 15, 20 KM].
 * Reuses live Settings:
 *   - fuelPrice (PKR / Liter)
 *   - bikeMileage (KM / Liter)
 *
 * Financial Model:
 *   Platform Tax = 10% (inDrive)
 *   Target Net Profit Margin = 65% of Gross Fare
 *
 *   Gross Fare - Platform Tax (10%) - Fuel Cost = Net Profit (65%)
 *   Gross Fare * (1 - 0.10 - 0.65) = Fuel Cost
 *   Gross Fare * 0.25 = Fuel Cost
 *   Suggested Fare = Fuel Cost / 0.25
 */

import React from 'react';
import { Fuel, Banknote, Zap, Route, CheckCircle2 } from 'lucide-react';
import { formatPKR } from '../utils/formatters';

// 4 Exact Distance Tiers
const EXACT_DISTANCES = [
  { km: 5, label: '5 KM Quick Hop', emoji: '🏠', color: '#22d3ee', rgb: '34, 211, 238' },
  { km: 10, label: '10 KM City Ride', emoji: '🛣️', color: '#a78bfa', rgb: '167, 139, 250' },
  { km: 15, label: '15 KM Cross-Town', emoji: '🚀', color: '#f59e0b', rgb: '245, 158, 11' },
  { km: 20, label: '20 KM Long Haul', emoji: '🌆', color: '#34d399', rgb: '52, 211, 153' },
];

const PLATFORM_TAX_RATE = 0.10;
const TARGET_NET_MARGIN_RATE = 0.65;

/**
 * Clean reusable calculation function for exact distance
 */
export function calculateRideEstimate(distanceKm, fuelPrice, bikeMileage) {
  const km = Number(distanceKm) || 0;
  const price = Number(fuelPrice) > 0 ? Number(fuelPrice) : 275;
  const mileage = Number(bikeMileage) > 0 ? Number(bikeMileage) : 45;

  const costPerKm = price / mileage;
  const fuelCost = km * costPerKm;
  const fuelLiters = km / mileage;

  // Formula: Gross Fare - 10% Tax - Fuel Cost = 65% Gross Fare
  // => Gross Fare * (1 - 0.10 - 0.65) = Fuel Cost
  // => Gross Fare * 0.25 = Fuel Cost
  const denom = (1 - PLATFORM_TAX_RATE) - TARGET_NET_MARGIN_RATE; // 0.25
  const rawFare = denom > 0 ? fuelCost / denom : fuelCost * 4;

  // Round up to nearest 5 PKR for realistic Pakistan cash/inDrive fare bidding
  const suggestedFare = Math.ceil(rawFare / 5) * 5;

  const platformTax = Math.round(suggestedFare * PLATFORM_TAX_RATE);
  const roundedFuelCost = Math.round(fuelCost);
  const netProfit = suggestedFare - platformTax - roundedFuelCost;
  const actualProfitPercentage = suggestedFare > 0 ? Math.round((netProfit / suggestedFare) * 100) : 0;

  return {
    km,
    fuelCost: roundedFuelCost,
    fuelLiters: Math.round(fuelLiters * 100) / 100,
    suggestedFare,
    platformTax,
    netProfit,
    profitPercentage: actualProfitPercentage,
  };
}

export default function RideRateGuide({ settings }) {
  const fuelPrice = Number(settings?.fuelPrice) > 0 ? Number(settings.fuelPrice) : 275;
  const bikeMileage = Number(settings?.bikeMileage) > 0 ? Number(settings.bikeMileage) : 45;
  const costPerKm = fuelPrice / bikeMileage;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%' }}>
      {/* Live Settings Benchmark Bar */}
      <header
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          padding: '10px 12px',
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 'var(--radius-md)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Fuel size={11} style={{ color: 'var(--accent-amber)' }} /> Cost / KM
          </span>
          <strong style={{ fontSize: '0.88rem', color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)' }}>
            {formatPKR(costPerKm)}
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Zap size={11} style={{ color: 'var(--accent-purple)' }} /> Tax Rate
          </span>
          <strong style={{ fontSize: '0.88rem', color: 'var(--accent-purple)', fontFamily: 'var(--font-mono)' }}>
            10%
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Banknote size={11} style={{ color: 'var(--accent-green)' }} /> Profit Goal
          </span>
          <strong style={{ fontSize: '0.88rem', color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
            65% Net
          </strong>
        </div>
      </header>

      {/* Exact Distance Rate Cards (Mobile-first Grid) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '12px',
          width: '100%',
        }}
      >
        {EXACT_DISTANCES.map((tier) => {
          const { km, fuelCost, suggestedFare, platformTax, netProfit, profitPercentage } =
            calculateRideEstimate(tier.km, fuelPrice, bikeMileage);

          return (
            <article
              key={tier.km}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '14px 12px',
                background: `linear-gradient(145deg, rgba(${tier.rgb}, 0.08), rgba(15, 23, 42, 0.85))`,
                border: `1px solid rgba(${tier.rgb}, 0.35)`,
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Card Header: Exact Distance & Badge */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div
                    style={{
                      background: `rgba(${tier.rgb}, 0.2)`,
                      color: tier.color,
                      fontWeight: 800,
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.9rem',
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      border: `1px solid rgba(${tier.rgb}, 0.3)`,
                    }}
                  >
                    <Route size={12} />
                    <span>{km} KM</span>
                  </div>
                </div>
                <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>{tier.emoji}</span>
              </div>

              {/* Suggested Minimum Fare (Hero Metric) */}
              <div
                style={{
                  textAlign: 'center',
                  padding: '10px 8px',
                  background: `rgba(${tier.rgb}, 0.12)`,
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid rgba(${tier.rgb}, 0.2)`,
                }}
              >
                <div
                  style={{
                    fontSize: '0.62rem',
                    color: 'var(--text-dim)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    fontWeight: 600,
                  }}
                >
                  Min. Suggested Fare
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    color: tier.color,
                    lineHeight: 1.15,
                    marginTop: '2px',
                  }}
                >
                  {formatPKR(suggestedFare)}
                </div>
                <div
                  style={{
                    fontSize: '0.62rem',
                    color: 'var(--accent-green)',
                    fontWeight: 600,
                    marginTop: '3px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '3px',
                  }}
                >
                  <CheckCircle2 size={10} />
                  <span>{profitPercentage}% Net Return</span>
                </div>
              </div>

              {/* Exact Breakdown: Fuel, Tax, and Profit */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Fuel size={11} style={{ color: 'var(--accent-amber)' }} /> Fuel Cost
                  </span>
                  <span style={{ color: 'var(--accent-amber)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                    {formatPKR(fuelCost)}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Zap size={11} style={{ color: 'var(--accent-purple)' }} /> 10% Tax
                  </span>
                  <span style={{ color: 'var(--accent-purple)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                    −{formatPKR(platformTax)}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.74rem',
                    marginTop: '2px',
                    paddingTop: '5px',
                    borderTop: `1px solid rgba(${tier.rgb}, 0.25)`,
                  }}
                >
                  <span style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                    <Banknote size={11} style={{ color: 'var(--accent-green)' }} /> Net Profit
                  </span>
                  <span
                    style={{
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      color: netProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)',
                    }}
                  >
                    {formatPKR(netProfit)}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
