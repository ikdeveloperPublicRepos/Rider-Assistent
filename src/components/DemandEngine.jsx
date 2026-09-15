import React, { useState } from 'react';
import { AlertCircle, Compass, Flame, LocateFixed, MapPin, Navigation, Search, Route } from 'lucide-react';
import { calculateReturnRoute, fetchLiveRushSpots, getCurrentPosition } from '../services/demandEngineService';

const ORIGINS_KEY = 'rider_origins';

const loadOrigins = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(ORIGINS_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export default function DemandEngine() {
  const [spots, setSpots] = useState([]);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [location, setLocation] = useState(null);

  const findRushSpots = async () => {
    setLoading('spots');
    setError('');
    setRoute(null);
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      setLocation({ latitude, longitude });
      setSpots(await fetchLiveRushSpots(latitude, longitude));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading('');
    }
  };

  const guideToOrigin = async () => {
    setLoading('route');
    setError('');
    setSpots([]);
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      const nextRoute = calculateReturnRoute(latitude, longitude, loadOrigins());
      if (!nextRoute) throw new Error('Add and locate at least one saved origin in Settings first.');
      setLocation({ latitude, longitude });
      setRoute(nextRoute);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="glass-card">
        <div className="card-header">
          <div className="card-title" style={{ width: '100%', justifyContent: 'center' }}>
            <Flame size={20} style={{ color: 'var(--accent-amber)' }} />
            <span>Rush Stops</span>
          </div>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '0 0 14px', textAlign: 'center' }}>
          Use a button to request a live location result. Nothing runs in the background.
        </p>
        <div className="rush-actions">
          <button className="btn-primary rush-action-button rush-action-primary" onClick={findRushSpots} disabled={Boolean(loading)}>
            <Search size={18} />
            <span>{loading === 'spots' ? 'Finding...' : 'Where to go?'}</span>
          </button>
          <button className="btn-secondary rush-action-button rush-action-secondary" onClick={guideToOrigin} disabled={Boolean(loading)}>
            <Compass size={18} />
            <span>{loading === 'route' ? 'Locating...' : 'Guide to Origin'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="glass-card" style={{ color: 'var(--accent-red)', display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.8rem' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {location && <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', display: 'flex', gap: '6px', alignItems: 'center' }}><LocateFixed size={13} /> Current location captured for this request.</div>}

      {spots.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Live nearby places</div>
          {spots.map((spot) => (
            <div key={spot.id} className="glass-card" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <strong style={{ color: '#fff' }}>{spot.name}</strong>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px' }}>{spot.vicinity}</div>
                </div>
                <MapPin size={18} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
              </div>
              <button className="btn-secondary" style={{ marginTop: '10px', padding: '7px 10px' }} onClick={() => window.open(spot.mapsUrl, '_blank')}>
                <Navigation size={14} />
                <span>Open in Maps</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {route && (
        <div className="glass-card">
          <div className="card-title" style={{ marginBottom: '10px' }}><Route size={18} style={{ color: 'var(--accent-green)' }} /><span>Return Guide</span></div>
          <strong style={{ color: '#fff' }}>{route.targetOrigin.name}</strong>
          <div style={{ color: 'var(--accent-green)', fontSize: '0.8rem', margin: '4px 0 12px' }}>{route.totalDistanceKm.toFixed(2)} KM away</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {route.steps.map((step, index) => (
              <div key={`${step.label}-${index}`} style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{index + 1}</span>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
          <button className="btn-secondary" style={{ marginTop: '12px' }} onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${route.targetOrigin.lat},${route.targetOrigin.lng}`, '_blank')}>
            <Navigation size={14} />
            <span>Open Route in Maps</span>
          </button>
        </div>
      )}
    </div>
  );
}
