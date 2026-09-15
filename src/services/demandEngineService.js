const EARTH_RADIUS_KM = 6371;

const toCoordinate = (value) => {
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
};

export const getCurrentPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Location is not available on this device.'));
    return;
  }

  navigator.geolocation.getCurrentPosition(resolve, () => {
    reject(new Error('Unable to get your current location. Check location permission and GPS.'));
  }, {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0,
  });
});

export const fetchLiveRushSpots = async (latitude, longitude) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new Error('Add VITE_GOOGLE_MAPS_API_KEY to enable live rush spots.');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const params = new URLSearchParams({
      location: `${latitude},${longitude}`,
      radius: '3000',
      type: 'point_of_interest',
      key: apiKey,
    });
    const response = await fetch(`https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Google Maps request failed (${response.status}).`);
    const data = await response.json();
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(data.error_message || `Google Maps returned ${data.status}.`);
    }
    return (data.results || []).slice(0, 5).map((place) => ({
      id: place.place_id,
      name: place.name,
      vicinity: place.vicinity || 'Nearby location',
      lat: place.geometry?.location?.lat,
      lng: place.geometry?.location?.lng,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${place.vicinity || ''}`)}`,
    }));
  } finally {
    clearTimeout(timeoutId);
  }
};

export const getHaversineDistanceKm = (fromLat, fromLng, toLat, toLng) => {
  const lat1 = (fromLat * Math.PI) / 180;
  const lat2 = (toLat * Math.PI) / 180;
  const deltaLat = ((toLat - fromLat) * Math.PI) / 180;
  const deltaLng = ((toLng - fromLng) * Math.PI) / 180;
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const calculateReturnRoute = (currentLat, currentLng, savedOrigins) => {
  const activeOrigins = (savedOrigins || []).filter((origin) => (
    origin?.name?.trim()
    && toCoordinate(origin.lat) !== null
    && toCoordinate(origin.lng) !== null
  ));
  if (activeOrigins.length === 0) return null;

  const targetOrigin = activeOrigins.reduce((closest, origin) => {
    const distance = getHaversineDistanceKm(currentLat, currentLng, origin.lat, origin.lng);
    return !closest || distance < closest.distanceKm ? { origin, distanceKm: distance } : closest;
  }, null);

  return {
    targetOrigin: targetOrigin.origin,
    totalDistanceKm: targetOrigin.distanceKm,
    steps: [
      { label: 'Start from your current location', lat: currentLat, lng: currentLng },
      { label: 'Continue toward the nearest rush corridor', lat: (currentLat + targetOrigin.origin.lat) / 2, lng: (currentLng + targetOrigin.origin.lng) / 2 },
      { label: `Arrive at ${targetOrigin.origin.name}`, lat: targetOrigin.origin.lat, lng: targetOrigin.origin.lng },
    ],
  };
};
