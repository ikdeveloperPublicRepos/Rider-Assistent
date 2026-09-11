# Product Requirement Document (PRD)

## Project Title
Rider Assistant — Smart Demand Spotter & Shift Tracker

## Target Platform & Hardware
- **OS:** Android (Target API 33+, minimum API 24)
- **Target Device Optimization:** Redmi 10C (Xiaomi MIUI OS — strict background execution compatibility required)
- **Tech Stack Option:** Flutter or Native Android (Kotlin + Jetpack Compose)

---

## Executive Summary
An all-in-one background Android utility built for ride-hailing drivers. The app tracks shift distance from home-to-home, calculates fuel costs vs. earnings, provides a floating overlay button over third-party ride apps to suggest high-demand rush areas using local maps data, and integrates an AI chat assistant powered by the Gemini API.

---

## Key Features & Specifications

### 1. Home-to-Home Shift Tracker (Foreground Service)
- **Controls:** Simple "Start Shift" and "End Shift" toggle on the main app screen.
- **Background Execution:** Runs an Android `FOREGROUND_SERVICE` with a persistent notification ("Rider Assistant Active") to prevent MIUI from killing the background GPS.
- **GPS Distance Tracking:** Tracks total route distance traveled (in kilometers) during the active shift using Android's `FusedLocationProviderClient`.
- **Shift End Summary Screen:**
  - Total Distance Covered (KM)
  - Estimated Fuel Consumed (calculated from customizable bike mileage, e.g., 45 KM/L, and petrol price)
  - Gross Earnings (PKR)
  - Net Profit (Gross Earnings − Fuel Cost)
  - Average Earnings Per Kilometer (Gross Earnings / Total KM)

### 2. Floating Action Overlay (Demand Spotter & Fare/Distance Logger)
- **Overlay Window:** Uses `SYSTEM_ALERT_WINDOW` permission to display a floating widget on top of all other apps (e.g., inDrive, Google Maps).
- **Triggers:**
  - *Manual Mode:* Tapping the floating button anytime.
  - *Auto-Stationary Detection:* Optional background trigger if the bike is stationary (`STILL`) for 3–5 consecutive minutes after active driving.
- **Overlay Pop-up Features:**
  - **Nearby Rush Spot Suggestions:** Queries nearby commercial hubs, plazas, markets, and transport stands within a 2–4 KM radius (via Google Places API or local demand-mapping logic).
  - **Inline Fare & Distance Input:**
    - Input Field 1: `Fare Received (PKR)`
    - Input Field 2: `Ride Distance (KM)`
    - Button: `[ Log Ride & Get Spots ]`
  - **Ride Analytics:** Logs each individual ride to the local database to compute ride-by-ride profitability.

### 3. Time-Based Rush Demand Engine
Incorporates local time-of-day demand schedules:

| Time Window | Focus Areas |
|---|---|
| 10:00 AM – 02:00 PM | Commercial markets, official centers, bazaars, university gates |
| 05:00 PM – 09:00 PM (Asr to Isha) | Food streets, shopping plazas, residential colony markets |
| 10:00 PM – 01:00 AM | Bus terminals, train stations, emergency healthcare centers |

### 4. Embedded Gemini AI Assistant
- **API Integration:** Direct connection via Google Gemini 1.5 Flash API.
- **Context Memory:** Maintains a rolling window of up to 150–200 previous chat messages, stored locally in SQLite / Room Database.
- **Dynamic Context Injection:** Automatically attaches active shift context to system prompts:
  > "Current Location, Active Shift Distance: X km, Total Earnings Today: PKR Y, Rides Completed: Z."

---

## Data Storage & Privacy
- **Local Database:** SQLite / Room DB / Hive — stores shift history, logged rides, daily petrol rates, bike mileage settings, and chat logs.
- **100% local storage** for personal ride logs.

---

## Required Permissions (Android)
- `ACCESS_FINE_LOCATION` & `ACCESS_BACKGROUND_LOCATION`
- `FOREGROUND_SERVICE` & `FOREGROUND_SERVICE_LOCATION`
- `SYSTEM_ALERT_WINDOW` (display over other apps)
- `INTERNET` (for Gemini API and Google Places API queries)
- `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (crucial for MIUI / Redmi devices)

---

## Acceptance Criteria
1. The app must reliably track GPS distance in the background even when the screen is locked or inDrive is open.
2. The overlay button must remain visible over inDrive without crashing on MIUI devices.
3. Logging fare and distance inside the overlay must immediately update the total shift balance.
4. The Gemini assistant must remember up to 150 previous messages accurately in conversation.
