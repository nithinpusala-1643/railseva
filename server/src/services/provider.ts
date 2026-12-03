import type { AvailabilityRow, ClassCode, LiveStatus, Quota, Train } from '../types';
import type { PnrEnquiry } from './pnr';
import { TRAINS, TRAIN_BY_ID, TRAIN_BY_NUMBER } from '../data/trains';
import { availabilityForTrain } from './availability';
import { demoLiveStatus } from './liveStatus';
import { mockPnrEnquiry } from './pnr';
import { config } from '../config';

/**
 * The single seam between RailSeva and railway data.
 *
 * Demo mode ships a deterministic provider over the seeded dataset. Going live
 * means implementing this interface against an *authorised* provider (an
 * official railway API, an aggregator with a licence, or your own reservation
 * backend) and returning it from `getRailwayProvider()`. Nothing else in the
 * app needs to change, and every response keeps its `source` tag so the UI can
 * distinguish demo data from real data.
 */
export interface RailwayDataProvider {
  readonly name: string;
  readonly isDemo: boolean;
  listTrains(): Promise<Train[]>;
  getTrain(id: string): Promise<Train | null>;
  getTrainByNumber(number: string): Promise<Train | null>;
  getAvailability(train: Train, journeyDate: string, quota?: Quota): Promise<AvailabilityRow[]>;
  getLiveStatus(train: Train, journeyDate: string): Promise<LiveStatus>;
  getPnrStatus(pnr: string): Promise<PnrEnquiry | null>;
}

export const demoProvider: RailwayDataProvider = {
  name: 'railseva-demo-dataset',
  isDemo: true,
  async listTrains() { return TRAINS; },
  async getTrain(id) { return TRAIN_BY_ID[id] ?? null; },
  async getTrainByNumber(number) { return TRAIN_BY_NUMBER[number] ?? null; },
  async getAvailability(train, journeyDate, quota = 'GENERAL') {
    return availabilityForTrain(train, journeyDate, quota);
  },
  async getLiveStatus(train, journeyDate) {
    return demoLiveStatus(train, journeyDate);
  },
  async getPnrStatus(pnr) {
    return mockPnrEnquiry(pnr);
  },
};

/**
 * Adapter for an authorised provider. It is intentionally a thin, honest shell:
 * fill in the endpoint contract from your provider's documentation. Until then
 * `getRailwayProvider()` keeps returning the demo provider, so the app never
 * silently presents fabricated data as live.
 */
export class AuthorisedProvider implements RailwayDataProvider {
  readonly name: string;
  readonly isDemo = false;
  constructor(private readonly baseUrl: string, private readonly apiKey: string, name = 'authorised') {
    this.name = name;
  }

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${this.apiKey}`, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Railway provider error ${res.status} for ${path}`);
    return (await res.json()) as T;
  }

  async listTrains(): Promise<Train[]> { return this.get<Train[]>('/trains'); }
  async getTrain(id: string): Promise<Train | null> { return this.get<Train | null>(`/trains/${id}`); }
  async getTrainByNumber(number: string): Promise<Train | null> { return this.get<Train | null>(`/trains/by-number/${number}`); }
  async getAvailability(train: Train, journeyDate: string, quota: Quota = 'GENERAL'): Promise<AvailabilityRow[]> {
    return this.get<AvailabilityRow[]>(`/trains/${train.id}/availability?date=${journeyDate}&quota=${quota}`);
  }
  async getLiveStatus(train: Train, journeyDate: string): Promise<LiveStatus> {
    return this.get<LiveStatus>(`/trains/${train.id}/live?date=${journeyDate}`);
  }
  async getPnrStatus(pnr: string): Promise<PnrEnquiry | null> {
    return this.get<PnrEnquiry | null>(`/pnr/${pnr}`);
  }
}

export function getRailwayProvider(): RailwayDataProvider {
  if (config.railwayApi.configured && config.mode === 'live') {
    return new AuthorisedProvider(config.railwayApi.baseUrl, config.railwayApi.key, config.railwayApi.provider);
  }
  return demoProvider;
}

export const providerInfo = () => {
  const p = getRailwayProvider();
  return {
    provider: p.name,
    demo: p.isDemo,
    mode: config.mode,
    liveDataConfigured: config.railwayApi.configured,
  };
};

export type { ClassCode };
