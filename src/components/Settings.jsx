import React, { useState } from 'react';
import { Settings as SettingsIcon, Fuel, Save, Trash2, CheckCircle2, MapPin, LocateFixed } from 'lucide-react';
import { clearAllData } from '../services/storage';

const ORIGINS_KEY = 'rider_origins';
const emptyOrigin = () => ({ id: 'primary-origin', name: '', lat: '', lng: '' });

const loadOrigin = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(ORIGINS_KEY) || 'null');
    if (Array.isArray(saved)) {
      return saved[0] || emptyOrigin();
    }
    return saved && typeof saved === 'object' && saved !== null ? saved : emptyOrigin();
  } catch {
    return emptyOrigin();
  }
};

const getCurrentPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Location is not available on this device.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(resolve, () => {
    reject(new Error('Unable to get current location. Check GPS permissions.'));
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
});

export default function Settings({ settings, onSaveSettings }) {
  const [bikeMileage, setBikeMileage] = useState(settings.bikeMileage || 45);
  const [fuelPrice, setFuelPrice] = useState(settings.fuelPrice || 275);
  const [autoStationary, setAutoStationary] = useState(settings.autoStationaryTrigger ?? true);
  const [miuiBypass, setMiuiBypass] = useState(settings.miuiOptimizationEnabled ?? true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [origin, setOrigin] = useState(loadOrigin);
  const [originError, setOriginError] = useState('');

  const updateOrigin = (field, value) => {
    const updated = { ...origin, [field]: value };
    setOrigin(updated);
    localStorage.setItem(ORIGINS_KEY, JSON.stringify(updated));
  };

  const captureOriginLocation = async () => {
    setOriginError('');
    try {
      const position = await getCurrentPosition();
      const updated = {
        ...origin,
        lat: position.coords.latitude.toFixed(6),
        lng: position.coords.longitude.toFixed(6),
      };
      setOrigin(updated);
      localStorage.setItem(ORIGINS_KEY, JSON.stringify(updated));
    } catch (error) {
      setOriginError(error.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      bikeMileage: Number(bikeMileage),
      fuelPrice: Number(fuelPrice),
      autoStationaryTrigger: autoStationary,
      miuiOptimizationEnabled: miuiBypass,
    });
    localStorage.setItem(ORIGINS_KEY, JSON.stringify(origin));

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="card-header" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <div className="card-title">
            <SettingsIcon size={20} style={{ color: 'var(--accent-green)' }} />
            <span>Driver & Base Settings</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Mileage & Fuel Inputs in a compact 2-column grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                <Fuel size={13} style={{ color: 'var(--accent-amber)' }} />
                <span>Mileage (KM/L)</span>
              </label>
              <input
                type="number"
                className="input-field"
                style={{ padding: '8px 10px', fontSize: '0.85rem' }}
                value={bikeMileage}
                onChange={(e) => setBikeMileage(e.target.value)}
                placeholder="e.g. 45"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Petrol (PKR/L)</label>
              <input
                type="number"
                className="input-field"
                style={{ padding: '8px 10px', fontSize: '0.85rem' }}
                value={fuelPrice}
                onChange={(e) => setFuelPrice(e.target.value)}
                placeholder="e.g. 275"
                required
              />
            </div>
          </div>

          {/* Toggle Options */}
          <div style={{ padding: '10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-main)' }}>
              <span>Auto-Stationary Trigger (3-5 Mins)</span>
              <input
                type="checkbox"
                checked={autoStationary}
                onChange={(e) => setAutoStationary(e.target.checked)}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-main)' }}>
              <span>MIUI / Redmi Battery Lock Simulation</span>
              <input
                type="checkbox"
                checked={miuiBypass}
                onChange={(e) => setMiuiBypass(e.target.checked)}
              />
            </label>
          </div>

          {/* Unified Primary Origin Location Section */}
          <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
              <MapPin size={15} style={{ color: 'var(--accent-cyan)' }} />
              <span>Primary Origin / Base</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center' }}>
              <input
                className="input-field"
                style={{ padding: '8px 10px', fontSize: '0.85rem' }}
                value={origin.name || ''}
                onChange={(e) => updateOrigin('name', e.target.value)}
                placeholder="e.g. Home / Base Station"
                aria-label="Primary Origin / Base Name"
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '8px 12px' }}
                onClick={captureOriginLocation}
                title="Use current location"
                aria-label="Capture location for primary origin"
              >
                <LocateFixed size={16} />
              </button>
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', display: 'flex', justifyContent: 'space-between' }}>
              <span>{origin.lat && origin.lng ? `GPS: ${origin.lat}, ${origin.lng}` : 'Location not captured'}</span>
            </div>
            {originError && <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>{originError}</div>}
          </div>

          {/* Save Action */}
          <div className="settings-save-zone" style={{ marginTop: '4px', marginBottom: 0 }}>
            <button type="submit" className="btn-primary settings-save-button" style={{ padding: '10px 16px', fontSize: '0.9rem' }}>
              <Save size={16} />
              <span>Save Settings</span>
            </button>

            {savedSuccess && (
              <div style={{ padding: '6px 12px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '0.78rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <CheckCircle2 size={14} />
                <span>Settings saved successfully!</span>
              </div>
            )}
          </div>
        </form>

        {/* Reset App Data */}
        <div style={{ textAlign: 'center', marginTop: '2px', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to reset all shift history and chat logs?')) {
                clearAllData();
                window.location.reload();
              }
            }}
            style={{ background: 'none', border: 'none', color: 'var(--accent-red)', fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Trash2 size={13} />
            <span>Reset All App Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}

