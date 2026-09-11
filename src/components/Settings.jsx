import React, { useState } from 'react';
import { Settings as SettingsIcon, Fuel, Key, Smartphone, ShieldCheck, Save, Trash2, CheckCircle2 } from 'lucide-react';
import { clearAllData } from '../services/storage';

export default function Settings({ settings, onSaveSettings }) {
  const [bikeMileage, setBikeMileage] = useState(settings.bikeMileage || 45);
  const [fuelPrice, setFuelPrice] = useState(settings.fuelPrice || 275);
  const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey || '');
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel || 'gemini-1.5-flash');
  const [autoStationary, setAutoStationary] = useState(settings.autoStationaryTrigger ?? true);
  const [miuiBypass, setMiuiBypass] = useState(settings.miuiOptimizationEnabled ?? true);
  const [savedSuccess, setSavedSuccess] = useState(false);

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

          <button type="submit" className="btn-primary">
            <Save size={18} />
            <span>Save Settings</span>
          </button>

          {savedSuccess && (
            <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '0.8rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} />
              <span>Settings saved successfully!</span>
            </div>
          )}
        </form>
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
