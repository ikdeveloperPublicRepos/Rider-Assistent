import React, { useState } from 'react';
import { Settings as SettingsIcon, Fuel, Key, Save, Trash2, CheckCircle2, MapPin, LocateFixed } from 'lucide-react';
import { clearAllData } from '../services/storage';

const ORIGINS_KEY = 'rider_origins';
const emptyOrigins = () => Array.from({ length: 5 }, (_, index) => ({ id: `origin-${index}`, name: '', lat: '', lng: '' }));

const loadOrigins = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(ORIGINS_KEY) || 'null');
    return Array.isArray(saved) ? [...saved, ...emptyOrigins()].slice(0, 5) : emptyOrigins();
  } catch {
    return emptyOrigins();
  }
};

const getCurrentPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Location is not available on this device.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(resolve, () => {
    reject(new Error('Unable to get your current location. Check location permission and GPS.'));
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
});

export default function Settings({ settings, onSaveSettings }) {
  const [bikeMileage, setBikeMileage] = useState(settings.bikeMileage || 45);
  const [fuelPrice, setFuelPrice] = useState(settings.fuelPrice || 275);
  const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey || '');
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel || 'gemini-1.5-flash');
  const [autoStationary, setAutoStationary] = useState(settings.autoStationaryTrigger ?? true);
  const [miuiBypass, setMiuiBypass] = useState(settings.miuiOptimizationEnabled ?? true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [origins, setOrigins] = useState(loadOrigins);
  const [originError, setOriginError] = useState('');

  const updateOrigin = (index, field, value) => {
    const updated = origins.map((origin, originIndex) => originIndex === index ? { ...origin, [field]: value } : origin);
    setOrigins(updated);
    localStorage.setItem(ORIGINS_KEY, JSON.stringify(updated));
  };

  const captureOriginLocation = async (index) => {
    setOriginError('');
    try {
      const position = await getCurrentPosition();
      const updated = origins.map((origin, originIndex) => originIndex === index
        ? { ...origin, lat: position.coords.latitude.toFixed(6), lng: position.coords.longitude.toFixed(6) }
        : origin);
      setOrigins(updated);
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
      geminiApiKey: geminiApiKey.trim(),
      geminiModel: geminiModel.trim(),
      autoStationaryTrigger: autoStationary,
      miuiOptimizationEnabled: miuiBypass,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="glass-card">
        <div className="card-header">
          <div className="card-title">
            <SettingsIcon size={20} style={{ color: 'var(--accent-green)' }} />
            <span>Driver & Mileage Settings</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Fuel size={14} style={{ color: 'var(--accent-amber)' }} />
              <span>Bike Mileage (KM / Liter)</span>
            </label>
            <input
              type="number"
              className="input-field"
              value={bikeMileage}
              onChange={(e) => setBikeMileage(e.target.value)}
              placeholder="e.g. 45"
              required
            />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Used to calculate exact fuel expenses during your shift.</span>
          </div>

          <div className="form-group">
            <label className="form-label">Petrol Price (PKR / Liter)</label>
            <input
              type="number"
              className="input-field"
              value={fuelPrice}
              onChange={(e) => setFuelPrice(e.target.value)}
              placeholder="e.g. 275"
              required
            />
          </div>


          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Key size={14} style={{ color: 'var(--accent-purple)' }} />
              <span>Google Gemini API Key (Optional)</span>
            </label>
            <input
              type="password"
              className="input-field"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIzaSy..."
            />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Get your key from Google AI Studio for live AI responses.</span>
          </div>

          <div className="form-group">
            <label className="form-label">Gemini API Model</label>
            <select
              className="input-field"
              value={geminiModel}
              onChange={(e) => setGeminiModel(e.target.value)}
            >
              <option value="gemini-1.5-flash">Gemini 1.5 Flash (Recommended)</option>
              <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash Lite</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite</option>
              <option value="gemini-2.0-flash-exp">Gemini 2.0 Flash</option>
              <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
            </select>
          </div>

          <div style={{ padding: '12px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.85rem' }}>
              <span>Auto-Stationary Trigger (3-5 Mins Still)</span>
              <input
                type="checkbox"
                checked={autoStationary}
                onChange={(e) => setAutoStationary(e.target.checked)}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.85rem' }}>
              <span>MIUI / Redmi Battery Lock Simulation</span>
              <input
                type="checkbox"
                checked={miuiBypass}
                onChange={(e) => setMiuiBypass(e.target.checked)}
              />
            </label>
          </div>

        </form>
      </div>

      <div className="glass-card">
        <div className="card-header">
          <div className="card-title">
            <MapPin size={20} style={{ color: 'var(--accent-cyan)' }} />
            <span>Saved Origin Locations</span>
          </div>
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 12px' }}>
          Save up to five bases for the return guide. Use the location button while you are at each base.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {origins.map((origin, index) => (
            <div key={origin.id || index} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center' }}>
              <input
                className="input-field"
                value={origin.name || ''}
                onChange={(event) => updateOrigin(index, 'name', event.target.value)}
                placeholder={`Origin ${index + 1} name`}
                aria-label={`Origin ${index + 1} name`}
              />
              <button type="button" className="btn-secondary" onClick={() => captureOriginLocation(index)} title="Use current location" aria-label={`Capture location for origin ${index + 1}`}>
                <LocateFixed size={16} />
              </button>
              <span style={{ gridColumn: '1 / -1', fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                {origin.lat && origin.lng ? `${origin.lat}, ${origin.lng}` : 'Location not captured'}
              </span>
            </div>
          ))}
        </div>
        {originError && <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '10px' }}>{originError}</div>}

          

      </div>

      <div className="settings-save-zone">
            <button type="button" onClick={handleSubmit} className="btn-primary settings-save-button">
              <Save size={18} />
              <span>Save Settings</span>
            </button>

            {savedSuccess && (
              <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '0.8rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <CheckCircle2 size={16} />
                <span>Settings saved successfully!</span>
              </div>
            )}
          </div>

      {/* Clear Data */}
      <div style={{ textAlign: 'center', marginTop: '10px' }}>
        <button
          onClick={() => {
            if (confirm('Are you sure you want to reset all shift history and chat logs?')) {
              clearAllData();
              window.location.reload();
            }
          }}
          style={{ background: 'none', border: 'none', color: 'var(--accent-red)', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Trash2 size={14} />
          <span>Reset All App Data</span>
        </button>
      </div>
    </div>
  );
}
