/**
 * Time-Based Rush Demand Engine
 * Calculates high-demand passenger hotspots based on local time window, schedule, and category.
 */

import { getCurrentTimeWindow } from '../utils/formatters';

const DEMAND_DATABASE = {
  morning: [
    {
      id: 'm1',
      name: 'Liberty Market & Main Market Commercial Hub',
      category: 'Commercial & Bazaars',
      distanceKm: 1.4,
      demandLevel: 'VERY HIGH',
      surgeScore: 4.9,
      estWaitMins: '2-4 mins',
      avgFarePkr: 380,
      peakHours: '10:00 AM – 02:00 PM',
      tips: 'Position bike near Bank Square drop-off zone for rapid order pickups.',
      coordinates: { lat: 31.5102, lng: 74.3441 },
    },
    {
      id: 'm2',
      name: 'University of the Punjab (New Campus Gate 1 & 4)',
      category: 'University Gates',
      distanceKm: 2.1,
      demandLevel: 'HIGH',
      surgeScore: 4.7,
      estWaitMins: '3-5 mins',
      avgFarePkr: 320,
      peakHours: '10:30 AM – 01:30 PM',
      tips: 'Student class changeovers create surge spikes every hour on the dot.',
      coordinates: { lat: 31.4925, lng: 74.3012 },
    },
    {
      id: 'm3',
      name: 'Civil Secretariat & High Court Official District',
      category: 'Official Centers',
      distanceKm: 3.2,
      demandLevel: 'VERY HIGH',
      surgeScore: 4.8,
      estWaitMins: '1-3 mins',
      avgFarePkr: 420,
      peakHours: '10:00 AM – 01:00 PM',
      tips: 'High volume of short to mid-distance corporate rides to Gulberg & Model Town.',
      coordinates: { lat: 31.5611, lng: 74.3129 },
    },
    {
      id: 'm4',
      name: 'Ichhra Bazaar & Ferozepur Road Stop',
      category: 'Bazaars & Metro Bus',
      distanceKm: 1.8,
      demandLevel: 'HIGH',
      surgeScore: 4.5,
      estWaitMins: '4-6 mins',
      avgFarePkr: 290,
      peakHours: '11:00 AM – 02:00 PM',
      tips: 'Shoppers looking for quick short rides to nearby residential blocks.',
      coordinates: { lat: 31.5244, lng: 74.3211 },
    },
  ],

  evening: [
    {
      id: 'e1',
      name: 'MM Alam Road & Gulberg Galleria Food Street',
      category: 'Food Streets',
      distanceKm: 0.9,
      demandLevel: 'VERY HIGH',
      surgeScore: 5.0,
      estWaitMins: '1-2 mins',
      avgFarePkr: 490,
      peakHours: '06:00 PM – 09:30 PM',
      tips: 'Dine-in rush and weekend family outings create nonstop back-to-back rides.',
      coordinates: { lat: 31.5150, lng: 74.3510 },
    },
    {
      id: 'e2',
      name: 'Packages Mall & Emporium Mall Pick-Up Bay',
      category: 'Shopping Plazas',
      distanceKm: 2.8,
      demandLevel: 'EXTREME',
      surgeScore: 4.9,
      estWaitMins: '2-3 mins',
      avgFarePkr: 520,
      peakHours: '05:30 PM – 09:00 PM',
      tips: 'Wait near Gate 3 passenger exit area for rapid accepted fares.',
      coordinates: { lat: 31.4740, lng: 74.3580 },
    },
    {
      id: 'e3',
      name: 'Johar Town G1 & R1 Market Cluster',
      category: 'Residential Colony Markets',
      distanceKm: 3.5,
      demandLevel: 'HIGH',
      surgeScore: 4.6,
      estWaitMins: '3-6 mins',
      avgFarePkr: 360,
      peakHours: '05:00 PM – 08:30 PM',
      tips: 'High volume of office returnees heading to local home drops.',
      coordinates: { lat: 31.4690, lng: 74.2790 },
    },
    {
      id: 'e4',
      name: 'Fortress Stadium & Super Space Complex',
      category: 'Shopping & Entertainment',
      distanceKm: 3.1,
      demandLevel: 'HIGH',
      surgeScore: 4.6,
      estWaitMins: '2-4 mins',
      avgFarePkr: 410,
      peakHours: '06:30 PM – 09:00 PM',
      tips: 'Family rides and park visitors returning home.',
      coordinates: { lat: 31.5360, lng: 74.3790 },
    },
  ],

  night: [
    {
      id: 'n1',
      name: 'General Bus Stand (Badami Bagh & Kalma Chowk Stop)',
      category: 'Bus Terminals',
      distanceKm: 2.3,
      demandLevel: 'EXTREME',
      surgeScore: 5.0,
      estWaitMins: '1-3 mins',
      avgFarePkr: 580,
      peakHours: '10:00 PM – 01:00 AM',
      tips: 'Intercity night bus arrivals create long-distance lucrative fares across town.',
      coordinates: { lat: 31.5910, lng: 74.3180 },
    },
    {
      id: 'n2',
      name: 'Lahore Railway Station Main Gate',
      category: 'Train Stations',
      distanceKm: 3.8,
      demandLevel: 'VERY HIGH',
      surgeScore: 4.8,
      estWaitMins: '2-5 mins',
      avgFarePkr: 540,
      peakHours: '10:30 PM – 12:30 AM',
      tips: 'Night train arrivals (Tezgam & Karakoram Express) drop hundreds of passengers.',
      coordinates: { lat: 31.5790, lng: 74.3360 },
    },
    {
      id: 'n3',
      name: 'Mayo Hospital & Doctors Hospital Emergency Gates',
      category: 'Emergency Healthcare Centers',
      distanceKm: 1.7,
      demandLevel: 'HIGH',
      surgeScore: 4.5,
      estWaitMins: '3-5 mins',
      avgFarePkr: 390,
      peakHours: '10:00 PM – 01:00 AM',
      tips: 'Steady urgent rides to pharmacies and night residences.',
      coordinates: { lat: 31.5720, lng: 74.3110 },
    },
    {
      id: 'n4',
      name: 'Allama Iqbal International Airport Arrival Terminal',
      category: 'Airport & Transit',
      distanceKm: 6.5,
      demandLevel: 'EXTREME',
      surgeScore: 5.0,
      estWaitMins: '1-4 mins',
      avgFarePkr: 850,
      peakHours: '11:00 PM – 02:00 AM',
      tips: 'Highest earning long trips. Wait at taxi/rider holding lane near terminal.',
      coordinates: { lat: 31.5216, lng: 74.4036 },
    },
  ],
};

export const getDemandSpotsForTimeWindow = (overrideWindowId = null) => {
  const currentWindow = getCurrentTimeWindow();
  const targetId = overrideWindowId || currentWindow.id;

  if (targetId === 'morning') return DEMAND_DATABASE.morning;
  if (targetId === 'evening') return DEMAND_DATABASE.evening;
  if (targetId === 'night') return DEMAND_DATABASE.night;

  // General fallback combines top items from each schedule
  return [
    DEMAND_DATABASE.evening[0],
    DEMAND_DATABASE.night[0],
    DEMAND_DATABASE.morning[0],
    DEMAND_DATABASE.evening[1],
  ];
};

export const getTopNearbySpots = (limit = 3) => {
  const spots = getDemandSpotsForTimeWindow();
  return [...spots].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
};
