import type { AvailabilityStatus, BerthPreference, BookingStatus, ClassCode, Gender } from '../types';

export const inr = (amount: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

export const inrPlain = (amount: number): string => `₹${(amount || 0).toLocaleString('en-IN')}`;

export const duration = (mins: number): string => {
  if (!mins || mins < 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const time12 = (time: string | null): string => {
  if (!time) return '—';
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${mStr} ${suffix}`;
};

export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const runsOnLabel = (days: number[]): string => {
  if (days.length === 7) return 'Daily';
  if (days.length === 0) return 'Not running';
  return days.map((d) => DAY_SHORT[d - 1]).join(', ');
};

export const isoDate = (d: Date): string => {
  const copy = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return copy.toISOString().slice(0, 10);
};

export const today = (): string => isoDate(new Date());

export const addDays = (iso: string, days: number): string => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return isoDate(d);
};

export const prettyDate = (iso: string, opts?: Intl.DateTimeFormatOptions): string => {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  return d.toLocaleDateString('en-IN', opts ?? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

export const prettyDateTime = (isoDateTime: string): string => {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

export const relativeTime = (isoDateTime: string): string => {
  const diff = Date.now() - new Date(isoDateTime).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return prettyDate(isoDateTime);
};

export const dayOffsetLabel = (day: number): string => (day > 1 ? `Day ${day}` : '');

export const CLASS_LABEL: Record<ClassCode, string> = {
  '1A': 'AC First Class',
  '2A': 'AC 2 Tier',
  '3A': 'AC 3 Tier',
  SL: 'Sleeper',
  CC: 'AC Chair Car',
  EC: 'Executive Chair Car',
  '2S': 'Second Sitting',
};

export const QUOTA_LABEL: Record<string, string> = {
  GENERAL: 'General',
  LADIES: 'Ladies',
  SENIOR_CITIZEN: 'Senior Citizen',
  TATKAL: 'Tatkal',
  DIVYAANG: 'Divyaang',
};

export const GENDER_LABEL: Record<Gender, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

export const BERTH_LABEL: Record<BerthPreference, string> = {
  LOWER: 'Lower',
  MIDDLE: 'Middle',
  UPPER: 'Upper',
  SIDE_LOWER: 'Side Lower',
  SIDE_UPPER: 'Side Upper',
  NO_PREFERENCE: 'No preference',
};

export const statusTone = (
  status: BookingStatus | AvailabilityStatus | string,
): 'green' | 'amber' | 'red' | 'blue' | 'slate' => {
  switch (status) {
    case 'CONFIRMED':
    case 'AVAILABLE':
    case 'PAID':
    case 'PROCESSED':
      return 'green';
    case 'RAC':
    case 'PENDING':
      return 'amber';
    case 'WAITLIST':
    case 'NOT_AVAILABLE':
    case 'CANCELLED':
    case 'FAILED':
      return 'red';
    case 'COMPLETED':
    case 'REFUNDED':
      return 'blue';
    default:
      return 'slate';
  }
};

export const statusLabel = (status: string): string => {
  const map: Record<string, string> = {
    CONFIRMED: 'Confirmed',
    RAC: 'RAC',
    WAITLIST: 'Waitlist',
    CANCELLED: 'Cancelled',
    COMPLETED: 'Completed',
    AVAILABLE: 'Available',
    NOT_AVAILABLE: 'Not available',
    PAID: 'Paid',
    PENDING: 'Pending',
    FAILED: 'Failed',
    REFUNDED: 'Refunded',
    PROCESSED: 'Processed',
  };
  return map[status] ?? status;
};

export const availabilityText = (row: {
  status: AvailabilityStatus;
  availableSeats: number;
  racSeats: number;
  waitlistSeats: number;
}): string => {
  if (row.status === 'AVAILABLE') return `${row.availableSeats} available`;
  if (row.status === 'RAC') return `RAC ${row.racSeats}`;
  if (row.status === 'WAITLIST') return `WL ${row.waitlistSeats}`;
  return 'Not available';
};

export const initials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
