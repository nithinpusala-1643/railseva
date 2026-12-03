import type { LiveStatus, Train, TrainStop } from '../types';
import { addMinutes, durationBetween, seededRandom, timeToMinutes, todayIso } from '../lib/utils';

/**
 * DEMO live running status.
 * The position is derived from the timetable and the current clock, with a
 * deterministic delay per (train, date) so refreshes look stable. No real GPS
 * or control-office feed is used — the response is tagged `source: "demo"`.
 */
export function demoLiveStatus(train: Train, journeyDate = todayIso(), now = new Date()): LiveStatus {
  const rnd = seededRandom(`live|${train.id}|${journeyDate}`);
  const delayMin = rnd() > 0.65 ? Math.round(rnd() * 55) : 0;

  // Minutes elapsed since the train's departure on day 1 of the journey.
  const nowMinutesUtc = now.getUTCHours() * 60 + now.getUTCMinutes();
  const nowMinutesIst = (nowMinutesUtc + 330) % 1440;

  const stops = train.stops;
  const firstDep = timeToMinutes(stops[0]!.departure ?? '00:00');
  const elapsed = ((nowMinutesIst - firstDep) % 1440 + 1440) % 1440;

  let currentIndex = 0;
  for (let i = 0; i < stops.length; i += 1) {
    const stop = stops[i]!;
    const arrivalAbs = stop.arrival ? durationBetween({ time: stops[0]!.departure!, day: 1 }, { time: stop.arrival, day: stop.day }) : 0;
    if (elapsed >= arrivalAbs) currentIndex = i;
  }

  const timeline = stops.map((stop, i) => {
    const baseArrival = stop.arrival ?? stop.departure ?? '00:00';
    const baseDeparture = stop.departure ?? stop.arrival ?? '00:00';
    const stopDelay = i <= currentIndex ? delayMin : delayMin;
    return {
      ...stop,
      actualArrival: stop.arrival ? addMinutes(baseArrival, stopDelay) : null,
      actualDeparture: stop.departure ? addMinutes(baseDeparture, stopDelay) : null,
      state: (i < currentIndex ? 'DEPARTED' : i === currentIndex ? 'CURRENT' : 'UPCOMING') as
        | 'DEPARTED'
        | 'CURRENT'
        | 'UPCOMING',
      delayMin: stopDelay,
    };
  });

  const current = stops[currentIndex] ?? stops[0]!;
  const next: TrainStop | null = stops[currentIndex + 1] ?? null;
  const previous: TrainStop | null = stops[currentIndex - 1] ?? null;

  const statusText = delayMin > 0
    ? `Running ${delayMin} min late. ${next ? `Expected at ${next.stationName} at ${addMinutes(next.arrival ?? next.departure ?? '00:00', delayMin)}.` : 'Approaching destination.'}`
    : `Running on time. ${next ? `Next halt ${next.stationName}.` : 'Approaching destination.'}`;

  return {
    trainNumber: train.number,
    trainName: train.name,
    journeyDate,
    currentStationCode: current.stationCode,
    currentStationName: current.stationName,
    previousStation: previous,
    nextStation: next,
    delayMin,
    lastUpdated: now.toISOString(),
    statusText,
    source: 'demo',
    timeline,
  };
}
