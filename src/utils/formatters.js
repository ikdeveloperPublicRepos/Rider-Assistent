/**
 * Helper utility functions for currency, distance, fuel, and time formatting
 */

export const formatPKR = (amount) => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(amount || 0).replace('PKR', 'Rs.');
};

export const formatKM = (km) => {
  return `${(Number(km) || 0).toFixed(1)} KM`;
};

export const formatDuration = (seconds) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hrs > 0) {
    return `${hrs}h ${mins}m ${secs}s`;
  }
  return `${mins}m ${secs}s`;
};

export const calculateFuelMetrics = (distanceKm, mileageKmL = 45, fuelPricePkr = 275) => {
  const distance = Number(distanceKm) || 0;
  const mileage = Number(mileageKmL) || 45;
  const price = Number(fuelPricePkr) || 275;

  const fuelConsumedLiters = distance / mileage;
  const fuelCostPkr = fuelConsumedLiters * price;

  return {
    fuelConsumedLiters: Math.round(fuelConsumedLiters * 100) / 100,
    fuelCostPkr: Math.round(fuelCostPkr),
  };
};

export const getCurrentTimeWindow = () => {
  const now = new Date();
  const hour = now.getHours();

  if (hour >= 10 && hour < 14) {
    return {
      id: 'morning',
      label: 'Morning / Commercial Peak',
      timeRange: '10:00 AM – 02:00 PM',
      focus: 'Commercial markets, official centers, bazaars & university gates',
      icon: 'Sun',
    };
  } else if (hour >= 17 && hour < 21) {
    return {
      id: 'evening',
      label: 'Evening / Food & Shopping Peak',
      timeRange: '05:00 PM – 09:00 PM (Asr to Isha)',
      focus: 'Food streets, shopping plazas, residential colony markets',
      icon: 'Sunset',
    };
  } else if ((hour >= 22 && hour <= 23) || (hour >= 0 && hour <= 1)) {
    return {
      id: 'night',
      label: 'Night / Transport & Medical Peak',
      timeRange: '10:00 PM – 01:00 AM',
      focus: 'Bus terminals, train stations, emergency healthcare centers',
      icon: 'Moon',
    };
  }

  // Off-peak hours default
  return {
    id: 'general',
    label: 'Standard Demand Window',
    timeRange: 'General Hours',
    focus: 'Main arterial roads, transit junctions & town centers',
    icon: 'Compass',
  };
};
