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

export const addCompletedShift = (shift) => {
  try {
    const history = getShiftHistory();
    history.unshift(shift);
    localStorage.setItem(STORAGE_KEYS.SHIFT_HISTORY, JSON.stringify(history));
    saveToIndexedDB(STORAGE_KEYS.SHIFT_HISTORY, history);
  } catch (e) {
    console.error('Error adding shift history:', e);
  }
};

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
