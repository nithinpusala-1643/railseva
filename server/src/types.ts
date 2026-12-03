export type ClassCode = '1A' | '2A' | '3A' | 'SL' | 'CC' | 'EC' | '2S';
export type Quota = 'GENERAL' | 'LADIES' | 'SENIOR_CITIZEN' | 'TATKAL' | 'DIVYAANG';
export type TrainType =
  | 'Rajdhani'
  | 'Shatabdi'
  | 'Vande Bharat'
  | 'Duronto'
  | 'Tejas'
  | 'Superfast'
  | 'Express'
  | 'Passenger';
export type BookingStatus = 'CONFIRMED' | 'RAC' | 'WAITLIST' | 'CANCELLED' | 'COMPLETED';
export type AvailabilityStatus = 'AVAILABLE' | 'RAC' | 'WAITLIST' | 'NOT_AVAILABLE';
export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type BerthPreference =
  | 'LOWER'
  | 'MIDDLE'
  | 'UPPER'
  | 'SIDE_LOWER'
  | 'SIDE_UPPER'
  | 'NO_PREFERENCE';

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

export interface TrainClass {
  code: ClassCode;
  name: string;
  baseFare: number;
  seats: number;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  type: TrainType;
  sourceCode: string;
  destCode: string;
  sourceName: string;
  destName: string;
  runsOn: number[];
  distanceKm: number;
  durationMin: number;
  classes: TrainClass[];
  stops: TrainStop[];
  active: boolean;
}

export interface AvailabilityRow {
  classCode: ClassCode;
  className: string;
  quota: Quota;
  availableSeats: number;
  racSeats: number;
  waitlistSeats: number;
  status: AvailabilityStatus;
  fare: number;
  source: 'demo' | 'provider';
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

export interface PassengerInput {
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  nationality: string;
  seniorCitizen: boolean;
}

export interface BookingPassenger extends PassengerInput {
  status: BookingStatus | 'RAC' | 'WAITLIST';
  coach: string | null;
  berth: string | null;
  berthType: string | null;
}

export interface Booking {
  id: string;
  pnr: string;
  userId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  trainType: TrainType;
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

export interface PaymentRecord {
  id: string;
  bookingId: string;
  orderId: string;
  provider: string;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentStatus;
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

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
  otpCode: string | null;
  otpExpiresAt: string | null;
  resetToken: string | null;
  resetTokenExpires: string | null;
  preferredLanguage: string;
  createdAt: string;
  updatedAt: string;
}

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

export interface SavedPassengerRecord {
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

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'INFO' | 'BOOKING' | 'PAYMENT' | 'REFUND' | 'ALERT';
  read: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  actorRole: string;
  action: string;
  entity: string;
  entityId: string | null;
  meta: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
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
  timeline: Array<TrainStop & { actualArrival: string | null; actualDeparture: string | null; state: 'DEPARTED' | 'CURRENT' | 'UPCOMING'; delayMin: number }>;
}
