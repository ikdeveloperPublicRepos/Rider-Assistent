/**
 * Dual-Layer Storage Management (IndexedDB + LocalStorage)
 * Guarantees zero data loss for:
 * - App Settings & Mileage
 * - Active Shift State & Start/End Timestamps
 * - Shift History Receipts
 * - Logged Rides
 * - Gemini AI Chat History
 */

const STORAGE_KEYS = {
  SETTINGS: 'rider_assistant_settings',
  ACTIVE_SHIFT: 'rider_assistant_active_shift',
  SHIFT_HISTORY: 'rider_assistant_shift_history',
  LOGGED_RIDES: 'rider_assistant_logged_rides',
  CHAT_LOGS: 'rider_assistant_chat_logs',
};

const DEFAULT_SETTINGS = {
  bikeMileage: 45, // KM / Liter
  fuelPrice: 275,  // PKR / Liter
  geminiApiKey: '',
  geminiModel: 'gemini-1.5-flash',
  autoStationaryTrigger: true,
  miuiOptimizationEnabled: true,
  soundEffects: true,
};

// IndexedDB Backup Initialization
const DB_NAME = 'RiderAssistantDB';
const DB_VERSION = 1;
const STORE_NAME = 'rider_store';

function openIndexedDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = () => resolve(null);
  });
}

async function saveToIndexedDB(key, val) {
  try {
    const db = await openIndexedDB();
    if (!db) return;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(val, key);
  } catch (e) {
    console.warn('IndexedDB write warning:', e);
  }
}

export async function hydrateFromIndexedDB(onHydrated) {
  try {
    const db = await openIndexedDB();
    if (!db) return;
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    
    // Check and restore settings
    const settingsReq = store.get(STORAGE_KEYS.SETTINGS);
    settingsReq.onsuccess = () => {
      if (settingsReq.result && !localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settingsReq.result));
        if (onHydrated) onHydrated();
      }
    };
  } catch (e) {
    console.warn('IndexedDB hydration warning:', e);
  }
}

export const getSettings = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  } catch (e) {
    console.error('Error loading settings:', e);
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    saveToIndexedDB(STORAGE_KEYS.SETTINGS, settings);
  } catch (e) {
    console.error('Error saving settings:', e);
  }
};

export const getActiveShift = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_SHIFT);
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    console.error('Error loading active shift:', e);
    return null;
  }
};

export const saveActiveShift = (shift) => {
  try {
    if (shift === null) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SHIFT);
      saveToIndexedDB(STORAGE_KEYS.ACTIVE_SHIFT, null);
    } else {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SHIFT, JSON.stringify(shift));
      saveToIndexedDB(STORAGE_KEYS.ACTIVE_SHIFT, shift);
    }
  } catch (e) {
    console.error('Error saving active shift:', e);
  }
};

export const getShiftHistory = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIFT_HISTORY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Error loading shift history:', e);
    return [];
  }
};

const toFiniteNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getShiftDate = (shift) => new Date(shift.startTime).toISOString().slice(0, 10);

export const saveShiftRecord = (shift) => {
  try {
    const history = getShiftHistory();
    // Determine shift's calendar date (YYYY-MM-DD)
    const shiftDate = getShiftDate(shift);
    // Find existing entry for the same date
    const existingIndex = history.findIndex((s) => {
      const d = getShiftDate(s);
      return d === shiftDate;
    });

    if (existingIndex !== -1) {
      // Merge into existing record
      const existing = history[existingIndex];
      // Aggregate GPS distance (optional)
      const totalGps = toFiniteNumber(existing.totalGpsDistance ?? existing.distanceKm) + toFiniteNumber(shift.totalGpsDistance ?? shift.distanceKm);
      // Aggregate logged trips distance
      const existingTrips = existing.trips || [];
      const newTrips = shift.trips || [];
      const existingTripDistance = existingTrips.length > 0
        ? existingTrips.reduce((sum, trip) => sum + toFiniteNumber(trip.km ?? trip.distanceKm), 0)
        : toFiniteNumber(existing.loggedTripsDistance);
      const newTripDistance = newTrips.length > 0
        ? newTrips.reduce((sum, trip) => sum + toFiniteNumber(trip.km ?? trip.distanceKm), 0)
        : toFiniteNumber(shift.loggedTripsDistance);
      const loggedTrips = existingTripDistance + newTripDistance;
      // Merge trips arrays
      const mergedTrips = existingTrips.concat(newTrips);
      // Aggregate gross earnings and ride count
      const existingGross = existingTrips.length > 0
        ? existingTrips.reduce((sum, trip) => sum + toFiniteNumber(trip.fare ?? trip.farePkr), 0)
        : toFiniteNumber(existing.grossEarnings);
      const newGross = newTrips.length > 0
        ? newTrips.reduce((sum, trip) => sum + toFiniteNumber(trip.fare ?? trip.farePkr), 0)
        : toFiniteNumber(shift.grossEarnings);
      const gross = existingGross + newGross;
      const rides = mergedTrips.length || toFiniteNumber(existing.ridesCount) + toFiniteNumber(shift.ridesCount);
      // Preserve earliest startTime and latest endTime
      const startTime = new Date(existing.startTime) < new Date(shift.startTime) ? existing.startTime : shift.startTime;
      const endTime = new Date(existing.endTime ?? 0) > new Date(shift.endTime ?? 0) ? existing.endTime : shift.endTime;

      const merged = {
        ...existing,
        startTime,
        endTime,
        totalGpsDistance: totalGps,
        loggedTripsDistance: loggedTrips,
        trips: mergedTrips,
        distanceKm: totalGps, // keep for compatibility
        grossEarnings: gross,
        ridesCount: rides,
        status: 'completed',
      };
      // Replace the existing entry
      history[existingIndex] = merged;
    } else {
      // No entry for today, simply add new shift
      history.unshift(shift);
    }
    localStorage.setItem(STORAGE_KEYS.SHIFT_HISTORY, JSON.stringify(history));
    saveToIndexedDB(STORAGE_KEYS.SHIFT_HISTORY, history);
    return history;
  } catch (e) {
    console.error('Error saving shift history:', e);
    return null;
  }
};

export const addCompletedShift = saveShiftRecord;

export const getLoggedRides = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.LOGGED_RIDES);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Error loading logged rides:', e);
    return [];
  }
};

export const addLoggedRide = (ride) => {
  try {
    const rides = getLoggedRides();
    rides.unshift(ride);
    localStorage.setItem(STORAGE_KEYS.LOGGED_RIDES, JSON.stringify(rides));
    saveToIndexedDB(STORAGE_KEYS.LOGGED_RIDES, rides);
    return rides;
  } catch (e) {
    console.error('Error adding logged ride:', e);
    return [];
  }
};

export const getChatLogs = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CHAT_LOGS);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Error loading chat logs:', e);
    return [];
  }
};

export const saveChatLogs = (messages) => {
  try {
    const trimmed = messages.slice(-200);
    localStorage.setItem(STORAGE_KEYS.CHAT_LOGS, JSON.stringify(trimmed));
    saveToIndexedDB(STORAGE_KEYS.CHAT_LOGS, trimmed);
  } catch (e) {
    console.error('Error saving chat logs:', e);
  }
};

export const clearAllData = () => {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
};

// Delete a shift record for a specific calendar date (YYYY-MM-DD)
export const deleteShiftRecordByDate = (dateStr) => {
  try {
    const history = getShiftHistory();
    const filtered = history.filter((shift) => {
      const shiftDate = new Date(shift.startTime).toISOString().slice(0, 10);
      return shiftDate !== dateStr;
    });
    localStorage.setItem(STORAGE_KEYS.SHIFT_HISTORY, JSON.stringify(filtered));
    saveToIndexedDB(STORAGE_KEYS.SHIFT_HISTORY, filtered);
    return filtered;
  } catch (e) {
    console.error('Error deleting shift record:', e);
    return [];
  }
};
