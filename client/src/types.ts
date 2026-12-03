export type ClassCode = '1A' | '2A' | '3A' | 'SL' | 'CC' | 'EC' | '2S';
export type Quota = 'GENERAL' | 'LADIES' | 'SENIOR_CITIZEN' | 'TATKAL' | 'DIVYAANG';
export type BookingStatus = 'CONFIRMED' | 'RAC' | 'WAITLIST' | 'CANCELLED' | 'COMPLETED';
export type AvailabilityStatus = 'AVAILABLE' | 'RAC' | 'WAITLIST' | 'NOT_AVAILABLE';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type BerthPreference = 'LOWER' | 'MIDDLE' | 'UPPER' | 'SIDE_LOWER' | 'SIDE_UPPER' | 'NO_PREFERENCE';
export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
  preferredLanguage: string;
  createdAt: string;
}

export interface Station {
  code: string;
  name: string;
  city: string;
  state: string;
  zone: string;
  lat: number;
  lng: number;
}

export interface TrainStop {
  seq: number;
  stationCode: string;
  stationName: string;
  city: string;
  arrival: string | null;
  departure: string | null;
  day: number;
  distanceKm: number;
  haltMin: number;
  platform: string | null;
}

export interface TrainClassInfo {
  code: ClassCode;
  name: string;
  baseFare: number;
  seats: number;
  fare?: number;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  type: string;
  sourceCode: string;
  destCode: string;
  sourceName: string;
  destName: string;
  runsOn: number[];
  distanceKm: number;
  durationMin: number;
  classes: TrainClassInfo[];
  stops: TrainStop[];
  active: boolean;
}

export interface FareBreakdown {
  baseFare: number;
  reservationFee: number;
  superfastFee: number;
  gst: number;
  convenienceFee: number;
  totalFare: number;
  currency: 'INR';
  perPassenger: number;
}

export interface SearchClassRow {
  classCode: ClassCode;
  className: string;
  quota: Quota;
  availableSeats: number;
  racSeats: number;
  waitlistSeats: number;
  status: AvailabilityStatus;
  fare: number;
  totalFare: number;
  seatsForParty: boolean;
  source: 'demo' | 'provider';
}

export interface SearchResult {
  id: string;
  number: string;
  name: string;
  type: string;
  runsOn: number[];
  source: 'demo' | 'provider';
  from: { code: string; name: string; city: string; departure: string | null; day: number; platform: string | null };
  to: { code: string; name: string; city: string; arrival: string | null; day: number; platform: string | null };
  durationMin: number;
  distanceKm: number;
  classes: SearchClassRow[];
  cheapestFare: number;
}

export interface SearchResponse {
  query: {
    from: { code: string; name: string };
    to: { code: string; name: string };
    date: string;
    class: ClassCode | null;
    quota: Quota;
    passengers: number;
  };
  count: number;
  trains: SearchResult[];
  quotas: Array<{ code: Quota; label: string; description: string }>;
  source: 'demo' | 'provider';
  disclaimer: string;
}

export interface AvailabilityRow extends SearchClassRow {
  fareBreakdown: FareBreakdown;
  canBook: boolean;
}

export interface AvailabilityResponse {
  train: { id: string; number: string; name: string; type: string };
  journeyDate: string;
  quota: Quota;
  runsOnDate: boolean;
  from: TrainStop;
  to: TrainStop;
  classes: AvailabilityRow[];
  conditions: string[];
  source: 'demo' | 'provider';
}

export interface PassengerInput {
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  nationality: string;
  seniorCitizen: boolean;
}

export interface BookingPassenger extends PassengerInput {
  status: string;
  coach: string | null;
  berth: string | null;
  berthType: string | null;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  orderId: string;
  provider: string;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  providerPaymentId: string | null;
  signatureVerified: boolean;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  bookingId: string;
  paymentId: string | null;
  amount: number;
  status: 'PENDING' | 'PROCESSED' | 'FAILED';
  reason: string;
  processedAt: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  pnr: string;
  userId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  trainType: string;
  journeyDate: string;
  fromCode: string;
  toCode: string;
  fromName: string;
  toName: string;
  departure: string | null;
  arrival: string | null;
  durationMin: number;
  distanceKm: number;
  classCode: ClassCode;
  className: string;
  quota: Quota;
  status: BookingStatus;
  coach: string | null;
  boardingPoint: string;
  passengers: BookingPassenger[];
  fare: FareBreakdown;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  chartPrepared: boolean;
  refundAmount: number;
  cancelledAt: string | null;
  createdAt: string;
  payment?: PaymentRecord | null;
}

export interface SavedPassenger {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  nationality: string;
  seniorCitizen: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'INFO' | 'BOOKING' | 'PAYMENT' | 'REFUND' | 'ALERT';
  read: boolean;
  createdAt: string;
}

export interface PnrPassengerStatus {
  passenger: number;
  bookingStatus: string;
  currentStatus: string;
  coach: string | null;
  berth: string | null;
  berthType: string | null;
}

export interface PnrEnquiry {
  pnr: string;
  trainNumber: string;
  trainName: string;
  trainType: string;
  journeyDate: string;
  fromCode: string;
  toCode: string;
  fromName: string;
  toName: string;
  classCode: ClassCode;
  className: string;
  quota: string;
  chartPrepared: boolean;
  bookingStatus: string;
  passengers: PnrPassengerStatus[];
  boardingPoint?: string;
  source: 'demo' | 'provider';
  disclaimer: string;
  found?: boolean;
}

export interface LiveStatus {
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  currentStationCode: string | null;
  currentStationName: string | null;
  previousStation: TrainStop | null;
  nextStation: TrainStop | null;
  delayMin: number;
  lastUpdated: string;
  statusText: string;
  source: 'demo' | 'provider';
  timeline: Array<TrainStop & {
    actualArrival: string | null;
    actualDeparture: string | null;
    state: 'DEPARTED' | 'CURRENT' | 'UPCOMING';
    delayMin: number;
  }>;
}

export interface Order {
  orderId: string;
  bookingId: string;
  amount: number;
  currency: string;
  provider: 'simulated' | 'razorpay-test';
  keyId: string | null;
  receipt: string;
  demo: boolean;
  notes: string;
}

export interface AppMeta {
  appName: string;
  tagline: string;
  provider: string;
  demo: boolean;
  mode: string;
  liveDataConfigured: boolean;
  payments: { provider: string; demo: boolean };
  otpEnabled: boolean;
  disclaimer: string;
}

export interface Faq {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface Policy {
  slug: string;
  title: string;
  updated: string;
  summary: string;
  sections: Array<{ heading: string; body: string[] }>;
}

export interface AdminStats {
  totalUsers: number;
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  revenue: number;
  refunded: number;
  netRevenue: number;
  activeTrains: number;
  totalTrains: number;
  pendingRefunds: number;
}

export interface AdminDashboard {
  stats: AdminStats;
  trend: Array<{ date: string; bookings: number; revenue: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
  topRoutes: Array<{ route: string; count: number }>;
  recentBookings: Booking[];
  recentAudit: Array<{ id: string; action: string; entity: string; createdAt: string; actorRole: string }>;
  provider: { provider: string; demo: boolean; mode: string; liveDataConfigured: boolean };
  generatedAt: string;
}
