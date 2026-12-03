import type { ClassCode, Train, TrainClass, TrainStop, TrainType } from '../types';
import { STATION_BY_CODE } from './stations';
import { durationBetween, roundFare } from '../lib/utils';

/**
 * ============================================================================
 * DEMO DATASET — NOT A LIVE RAILWAY FEED
 * ============================================================================
 * Timetables below are plausible reconstructions for a demo product. Train
 * numbers, names and station codes are real public identifiers so the UI feels
 * familiar, but timings, fares and availability are synthetic and must never be
 * presented as official. Every API response that uses this data is tagged
 * `source: "demo"`, and the UI shows a persistent demo banner.
 *
 * To go live, implement `RailwayDataProvider` against an authorised provider
 * (see services/provider.ts) — the rest of the application is unchanged.
 */

export const CLASS_META: Record<ClassCode, { name: string; ratePerKm: number; minFare: number; seats: number; coachPrefix: string; ac: boolean }> = {
  '1A': { name: 'AC First Class', ratePerKm: 4.2, minFare: 1100, seats: 24, coachPrefix: 'H', ac: true },
  '2A': { name: 'AC 2 Tier', ratePerKm: 2.65, minFare: 600, seats: 108, coachPrefix: 'A', ac: true },
  '3A': { name: 'AC 3 Tier', ratePerKm: 1.85, minFare: 350, seats: 384, coachPrefix: 'B', ac: true },
  SL: { name: 'Sleeper', ratePerKm: 0.78, minFare: 100, seats: 576, coachPrefix: 'S', ac: false },
  CC: { name: 'AC Chair Car', ratePerKm: 1.45, minFare: 200, seats: 468, coachPrefix: 'C', ac: true },
  EC: { name: 'Executive Chair Car', ratePerKm: 2.95, minFare: 700, seats: 112, coachPrefix: 'E', ac: true },
  '2S': { name: 'Second Sitting', ratePerKm: 0.62, minFare: 30, seats: 600, coachPrefix: 'D', ac: false },
};

export const CLASS_ORDER: ClassCode[] = ['1A', '2A', '3A', 'CC', 'EC', 'SL', '2S'];

type RouteRow = [code: string, arrival: string | null, departure: string | null, day: number, km: number, halt: number, platform: string];

interface TrainSeed {
  number: string;
  name: string;
  type: TrainType;
  runsOn: number[];
  classes: ClassCode[];
  route: RouteRow[];
}

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

export const TRAIN_SEEDS: TrainSeed[] = [
  {
    number: '12951', name: 'Mumbai Rajdhani Express', type: 'Rajdhani', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A'],
    route: [
      ['MMCT', null, '17:00', 1, 0, 0, '5'],
      ['BRC', '20:52', '21:02', 1, 392, 10, '4'],
      ['RTM', '00:35', '00:45', 2, 668, 10, '3'],
      ['KOTA', '04:05', '04:15', 2, 1032, 10, '2'],
      ['NDLS', '08:32', null, 2, 1384, 0, '16'],
    ],
  },
  {
    number: '12952', name: 'New Delhi Rajdhani Express', type: 'Rajdhani', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A'],
    route: [
      ['NDLS', null, '16:25', 1, 0, 0, '16'],
      ['KOTA', '21:40', '21:50', 1, 465, 10, '2'],
      ['RTM', '01:15', '01:25', 2, 829, 10, '3'],
      ['BRC', '04:35', '04:45', 2, 1105, 10, '4'],
      ['MMCT', '08:35', null, 2, 1384, 0, '5'],
    ],
  },
  {
    number: '12002', name: 'Bhopal Shatabdi Express', type: 'Shatabdi', runsOn: [1, 2, 3, 4, 6, 7], classes: ['EC', 'CC'],
    route: [
      ['NDLS', null, '06:00', 1, 0, 0, '1'],
      ['AGC', '07:55', '07:57', 1, 195, 2, '1'],
      ['GWL', '09:15', '09:17', 1, 313, 2, '1'],
      ['JHS', '10:25', '10:30', 1, 403, 5, '2'],
      ['BPL', '13:25', '13:30', 1, 702, 5, '3'],
      ['RKMP', '13:45', null, 1, 707, 0, '1'],
    ],
  },
  {
    number: '12001', name: 'Bhopal Shatabdi Express', type: 'Shatabdi', runsOn: [1, 2, 3, 4, 5, 6], classes: ['EC', 'CC'],
    route: [
      ['RKMP', null, '15:15', 1, 0, 0, '1'],
      ['BPL', '15:35', '15:40', 1, 5, 5, '3'],
      ['JHS', '18:30', '18:35', 1, 309, 5, '2'],
      ['GWL', '19:40', '19:42', 1, 394, 2, '1'],
      ['AGC', '21:05', '21:07', 1, 512, 2, '1'],
      ['NDLS', '23:10', null, 1, 707, 0, '1'],
    ],
  },
  {
    number: '22436', name: 'Vande Bharat Express', type: 'Vande Bharat', runsOn: [1, 2, 3, 5, 6, 7], classes: ['EC', 'CC'],
    route: [
      ['NDLS', null, '06:00', 1, 0, 0, '14'],
      ['CNB', '10:08', '10:12', 1, 440, 4, '1'],
      ['PRYJ', '11:50', '11:55', 1, 634, 5, '5'],
      ['BSB', '14:00', null, 1, 759, 0, '1'],
    ],
  },
  {
    number: '22435', name: 'Vande Bharat Express', type: 'Vande Bharat', runsOn: [1, 2, 3, 4, 6, 7], classes: ['EC', 'CC'],
    route: [
      ['BSB', null, '15:00', 1, 0, 0, '1'],
      ['PRYJ', '17:10', '17:15', 1, 125, 5, '5'],
      ['CNB', '19:05', '19:10', 1, 320, 5, '1'],
      ['NDLS', '23:00', null, 1, 759, 0, '14'],
    ],
  },
  {
    number: '12627', name: 'Karnataka Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['NDLS', null, '21:15', 1, 0, 0, '9'],
      ['AGC', '23:25', '23:30', 1, 195, 5, '3'],
      ['JHS', '02:05', '02:15', 2, 403, 10, '1'],
      ['BPL', '05:25', '05:35', 2, 702, 10, '2'],
      ['NGP', '11:05', '11:15', 2, 1092, 10, '1'],
      ['BZA', '21:40', '21:50', 2, 1562, 10, '4'],
      ['SBC', '06:45', null, 3, 2444, 0, '7'],
    ],
  },
  {
    number: '12621', name: 'Tamil Nadu Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['NDLS', null, '22:30', 1, 0, 0, '12'],
      ['AGC', '00:35', '00:40', 2, 195, 5, '3'],
      ['JHS', '03:15', '03:25', 2, 403, 10, '2'],
      ['BPL', '06:35', '06:45', 2, 702, 10, '4'],
      ['NGP', '12:20', '12:30', 2, 1092, 10, '2'],
      ['BZA', '22:55', '23:05', 2, 1562, 10, '5'],
      ['MAS', '07:15', null, 3, 2175, 0, '9'],
    ],
  },
  {
    number: '12622', name: 'Tamil Nadu Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['MAS', null, '22:00', 1, 0, 0, '9'],
      ['BZA', '07:00', '07:10', 2, 424, 10, '5'],
      ['NGP', '16:40', '16:50', 2, 1093, 10, '2'],
      ['BPL', '22:20', '22:30', 2, 1483, 10, '4'],
      ['JHS', '02:00', '02:10', 3, 1782, 10, '2'],
      ['AGC', '04:05', '04:10', 3, 1990, 5, '3'],
      ['NDLS', '11:45', null, 3, 2175, 0, '12'],
    ],
  },
  {
    number: '12841', name: 'Coromandel Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['SHM', null, '14:50', 1, 0, 0, '1'],
      ['KGP', '16:40', '16:45', 1, 116, 5, '2'],
      ['BBS', '20:20', '20:25', 1, 437, 5, '3'],
      ['VSKP', '02:05', '02:15', 2, 887, 10, '4'],
      ['BZA', '07:10', '07:20', 2, 1237, 10, '6'],
      ['MAS', '13:00', null, 2, 1661, 0, '5'],
    ],
  },
  {
    number: '12839', name: 'Howrah Chennai Mail', type: 'Express', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL', '2S'],
    route: [
      ['HWH', null, '23:55', 1, 0, 0, '8'],
      ['KGP', '01:45', '01:50', 2, 116, 5, '4'],
      ['BBS', '06:15', '06:20', 2, 437, 5, '2'],
      ['VSKP', '12:00', '12:10', 2, 887, 10, '6'],
      ['BZA', '17:20', '17:30', 2, 1237, 10, '3'],
      ['MAS', '23:45', null, 2, 1661, 0, '7'],
    ],
  },
  {
    number: '12615', name: 'Grand Trunk Express', type: 'Express', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['MAS', null, '19:15', 1, 0, 0, '11'],
      ['BZA', '01:35', '01:45', 2, 424, 10, '6'],
      ['NGP', '10:20', '10:30', 2, 1093, 10, '1'],
      ['BPL', '16:05', '16:15', 2, 1483, 10, '3'],
      ['JHS', '19:55', '20:05', 2, 1782, 10, '1'],
      ['AGC', '22:05', '22:10', 2, 1990, 5, '2'],
      ['NDLS', '06:30', null, 3, 2175, 0, '11'],
    ],
  },
  {
    number: '12616', name: 'Grand Trunk Express', type: 'Express', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['NDLS', null, '18:40', 1, 0, 0, '11'],
      ['AGC', '20:45', '20:50', 1, 195, 5, '2'],
      ['JHS', '23:20', '23:30', 1, 403, 10, '1'],
      ['BPL', '02:40', '02:50', 2, 702, 10, '3'],
      ['NGP', '08:25', '08:35', 2, 1092, 10, '1'],
      ['BZA', '18:50', '19:00', 2, 1562, 10, '6'],
      ['MAS', '02:40', null, 3, 2175, 0, '11'],
    ],
  },
  {
    number: '12137', name: 'Punjab Mail', type: 'Express', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL', '2S'],
    route: [
      ['CSMT', null, '19:35', 1, 0, 0, '18'],
      ['BSL', '02:20', '02:25', 2, 449, 5, '3'],
      ['BPL', '06:50', '07:00', 2, 839, 10, '1'],
      ['JHS', '11:05', '11:15', 2, 1138, 10, '4'],
      ['AGC', '13:40', '13:45', 2, 1346, 5, '2'],
      ['NDLS', '18:10', '18:25', 2, 1541, 15, '8'],
      ['LDH', '22:45', '22:50', 2, 1851, 5, '1'],
      ['FZR', '02:45', null, 3, 1976, 0, '2'],
    ],
  },
  {
    number: '12138', name: 'Punjab Mail', type: 'Express', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL', '2S'],
    route: [
      ['FZR', null, '04:10', 1, 0, 0, '2'],
      ['LDH', '07:40', '07:45', 1, 125, 5, '1'],
      ['NDLS', '12:25', '12:40', 1, 435, 15, '8'],
      ['AGC', '15:20', '15:25', 1, 630, 5, '2'],
      ['JHS', '17:50', '18:00', 1, 838, 10, '4'],
      ['BPL', '22:15', '22:25', 1, 1137, 10, '1'],
      ['BSL', '02:45', '02:50', 2, 1527, 5, '3'],
      ['CSMT', '09:40', null, 2, 1976, 0, '18'],
    ],
  },
  {
    number: '12007', name: 'Mysuru Shatabdi Express', type: 'Shatabdi', runsOn: [1, 3, 4, 5, 6, 7], classes: ['EC', 'CC'],
    route: [
      ['MAS', null, '06:00', 1, 0, 0, '6'],
      ['SBC', '10:50', '10:55', 1, 362, 5, '1'],
      ['MYS', '13:00', null, 1, 500, 0, '3'],
    ],
  },
  {
    number: '12626', name: 'Kerala Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['NDLS', null, '20:45', 1, 0, 0, '10'],
      ['AGC', '23:00', '23:05', 1, 195, 5, '1'],
      ['JHS', '01:40', '01:50', 2, 403, 10, '3'],
      ['BPL', '05:00', '05:10', 2, 702, 10, '2'],
      ['NGP', '10:40', '10:50', 2, 1092, 10, '3'],
      ['BZA', '21:15', '21:25', 2, 1562, 10, '7'],
      ['MAS', '03:55', '04:05', 3, 2175, 10, '4'],
      ['CBE', '09:30', '09:35', 3, 2671, 5, '2'],
      ['ERS', '13:10', '13:15', 3, 3037, 5, '1'],
      ['TVC', '16:55', null, 3, 3231, 0, '4'],
    ],
  },
  {
    number: '12295', name: 'Sanghamitra Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL'],
    route: [
      ['SBC', null, '09:00', 1, 0, 0, '6'],
      ['SC', '19:20', '19:30', 1, 715, 10, '4'],
      ['NGP', '03:40', '03:50', 2, 1152, 10, '5'],
      ['JHS', '12:20', '12:30', 2, 1802, 10, '3'],
      ['PRYJ', '17:40', '17:50', 2, 2055, 10, '6'],
      ['DDU', '20:30', '20:40', 2, 2205, 10, '2'],
      ['PNBE', '00:40', null, 3, 2445, 0, '5'],
    ],
  },
  {
    number: '12559', name: 'Shiv Ganga Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A', 'SL'],
    route: [
      ['BSB', null, '18:15', 1, 0, 0, '3'],
      ['PRYJ', '21:40', '21:45', 1, 125, 5, '7'],
      ['CNB', '01:45', '01:50', 2, 320, 5, '4'],
      ['NDLS', '07:00', null, 2, 759, 0, '9'],
    ],
  },
  {
    number: '22119', name: 'Tejas Express', type: 'Tejas', runsOn: [1, 2, 4, 5, 6, 7], classes: ['EC', 'CC'],
    route: [
      ['CSMT', null, '05:50', 1, 0, 0, '18'],
      ['RN', '12:05', '12:10', 1, 330, 5, '2'],
      ['KRMI', '16:10', '16:15', 1, 552, 5, '1'],
      ['MAO', '17:15', null, 1, 588, 0, '2'],
    ],
  },
  {
    number: '12301', name: 'Howrah Rajdhani Express', type: 'Rajdhani', runsOn: ALL_DAYS, classes: ['1A', '2A', '3A'],
    route: [
      ['HWH', null, '16:50', 1, 0, 0, '9'],
      ['GAYA', '21:35', '21:45', 1, 458, 10, '1'],
      ['DDU', '00:05', '00:15', 2, 653, 10, '3'],
      ['CNB', '05:15', '05:20', 2, 1093, 5, '1'],
      ['NDLS', '10:00', null, 2, 1451, 0, '16'],
    ],
  },
  {
    number: '12273', name: 'Howrah Duronto Express', type: 'Duronto', runsOn: [1, 3, 5], classes: ['1A', '2A', '3A'],
    route: [
      ['HWH', null, '12:40', 1, 0, 0, '9'],
      ['NDLS', '06:25', null, 2, 1451, 0, '16'],
    ],
  },
  {
    number: '12009', name: 'Mumbai Ahmedabad Shatabdi Express', type: 'Shatabdi', runsOn: [1, 2, 3, 4, 5, 6], classes: ['EC', 'CC'],
    route: [
      ['MMCT', null, '06:25', 1, 0, 0, '1'],
      ['ST', '09:20', '09:23', 1, 263, 3, '2'],
      ['BRC', '11:00', '11:05', 1, 392, 5, '1'],
      ['ADI', '13:20', null, 1, 493, 0, '4'],
    ],
  },
  {
    number: '12925', name: 'Paschim Express', type: 'Superfast', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL'],
    route: [
      ['MMCT', null, '11:35', 1, 0, 0, '4'],
      ['ST', '15:05', '15:10', 1, 263, 5, '1'],
      ['BRC', '16:50', '16:55', 1, 392, 5, '2'],
      ['RTM', '21:00', '21:10', 1, 666, 10, '1'],
      ['KOTA', '01:20', '01:30', 2, 1030, 10, '3'],
      ['NDLS', '06:40', '06:55', 2, 1443, 15, '7'],
      ['LDH', '10:35', '10:40', 2, 1753, 5, '2'],
      ['JUC', '11:40', '11:45', 2, 1813, 5, '1'],
      ['ASR', '14:05', null, 2, 1884, 0, '3'],
    ],
  },
  {
    number: '11013', name: 'Coimbatore Express', type: 'Express', runsOn: ALL_DAYS, classes: ['2A', '3A', 'SL', '2S'],
    route: [
      ['LTT', null, '22:35', 1, 0, 0, '2'],
      ['PUNE', '01:45', '01:50', 2, 180, 5, '3'],
      ['SUR', '05:10', '05:15', 2, 455, 5, '1'],
      ['SBC', '13:30', '13:45', 2, 1030, 15, '8'],
      ['CBE', '21:15', null, 2, 1430, 0, '4'],
    ],
  },
  {
    number: '12027', name: 'Pune Shatabdi Express', type: 'Shatabdi', runsOn: [1, 2, 3, 4, 5, 6], classes: ['EC', 'CC'],
    route: [
      ['CSMT', null, '17:10', 1, 0, 0, '8'],
      ['PUNE', '20:25', null, 1, 192, 0, '1'],
    ],
  },
  {
    number: '12123', name: 'Deccan Queen', type: 'Superfast', runsOn: ALL_DAYS, classes: ['CC', '2S'],
    route: [
      ['CSMT', null, '17:15', 1, 0, 0, '18'],
      ['PUNE', '20:40', null, 1, 192, 0, '1'],
    ],
  },
];

function buildClasses(seed: TrainSeed, distanceKm: number): TrainClass[] {
  return seed.classes
    .slice()
    .sort((a, b) => CLASS_ORDER.indexOf(a) - CLASS_ORDER.indexOf(b))
    .map((code) => {
      const meta = CLASS_META[code];
      return {
        code,
        name: meta.name,
        baseFare: roundFare(Math.max(meta.minFare, meta.ratePerKm * distanceKm)),
        seats: meta.seats,
      };
    });
}

function buildStops(seed: TrainSeed): TrainStop[] {
  return seed.route.map(([code, arrival, departure, day, km, halt, platform], i) => {
    const station = STATION_BY_CODE[code];
    return {
      seq: i + 1,
      stationCode: code,
      stationName: station?.name ?? code,
      city: station?.city ?? code,
      arrival,
      departure,
      day,
      distanceKm: km,
      haltMin: halt,
      platform,
    };
  });
}

export const TRAINS: Train[] = TRAIN_SEEDS.map((seed) => {
  const stops = buildStops(seed);
  const first = stops[0];
  const last = stops[stops.length - 1];
  const durationMin = durationBetween(
    { time: first.departure ?? '00:00', day: first.day },
    { time: last.arrival ?? '00:00', day: last.day },
  );
  return {
    id: `tr-${seed.number}`,
    number: seed.number,
    name: seed.name,
    type: seed.type,
    sourceCode: first.stationCode,
    destCode: last.stationCode,
    sourceName: first.stationName,
    destName: last.stationName,
    runsOn: seed.runsOn,
    distanceKm: last.distanceKm,
    durationMin,
    classes: buildClasses(seed, last.distanceKm),
    stops,
    active: true,
  };
});

export const TRAIN_BY_NUMBER: Record<string, Train> = Object.fromEntries(TRAINS.map((t) => [t.number, t]));
export const TRAIN_BY_ID: Record<string, Train> = Object.fromEntries(TRAINS.map((t) => [t.id, t]));

export const TRAIN_TYPES: TrainType[] = [
  'Rajdhani', 'Shatabdi', 'Vande Bharat', 'Duronto', 'Tejas', 'Superfast', 'Express', 'Passenger',
];
