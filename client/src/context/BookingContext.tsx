import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Booking, ClassCode, PassengerInput, Quota } from '../types';

export interface SearchDraft {
  from: string;
  to: string;
  date: string;
  classCode: ClassCode | '';
  quota: Quota;
  passengers: number;
}

export interface SelectionDraft {
  trainId: string;
  trainNumber: string;
  trainName: string;
  fromCode: string;
  toCode: string;
  fromName: string;
  toName: string;
  departure: string | null;
  arrival: string | null;
  durationMin: number;
  journeyDate: string;
  classCode: ClassCode;
  className: string;
  quota: Quota;
  farePerPassenger: number;
}

export interface PassengerDraft {
  passengers: PassengerInput[];
  contact: { name: string; email: string; phone: string };
  boardingPoint: string;
}

interface BookingValue {
  search: SearchDraft;
  setSearch: (patch: Partial<SearchDraft>) => void;
  selection: SelectionDraft | null;
  setSelection: (s: SelectionDraft | null) => void;
  draft: PassengerDraft;
  setDraft: (patch: Partial<PassengerDraft>) => void;
  booking: Booking | null;
  setBooking: (b: Booking | null) => void;
  reset: () => void;
}

const STORAGE_KEY = 'railseva_booking_draft';

const defaultPassenger = (): PassengerInput => ({
  name: '',
  age: 0,
  gender: 'MALE',
  berthPreference: 'NO_PREFERENCE',
  nationality: 'Indian',
  seniorCitizen: false,
});

const todayIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
};

const initialSearch = (): SearchDraft => ({
  from: 'NDLS',
  to: 'BSB',
  date: todayIso(),
  classCode: '',
  quota: 'GENERAL',
  passengers: 1,
});

const initialDraft = (): PassengerDraft => ({
  passengers: [defaultPassenger()],
  contact: { name: '', email: '', phone: '' },
  boardingPoint: '',
});

interface Persisted {
  search: SearchDraft;
  selection: SelectionDraft | null;
  draft: PassengerDraft;
  bookingId: string | null;
}

const readPersisted = (): Persisted | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
};

const BookingContext = createContext<BookingValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const persisted = readPersisted();
  const [search, setSearchState] = useState<SearchDraft>(persisted?.search ?? initialSearch());
  const [selection, setSelectionState] = useState<SelectionDraft | null>(persisted?.selection ?? null);
  const [draft, setDraftState] = useState<PassengerDraft>(persisted?.draft ?? initialDraft());
  const [booking, setBookingState] = useState<Booking | null>(null);

  // The draft survives a refresh so a reload mid-flow never loses passenger data.
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ search, selection, draft, bookingId: booking?.id ?? null }),
      );
    } catch {
      /* storage disabled */
    }
  }, [search, selection, draft, booking]);

  const setSearch = useCallback((patch: Partial<SearchDraft>) => {
    setSearchState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setSelection = useCallback((s: SelectionDraft | null) => {
    setSelectionState(s);
  }, []);

  const setDraft = useCallback((patch: Partial<PassengerDraft>) => {
    setDraftState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setBooking = useCallback((b: Booking | null) => {
    setBookingState(b);
  }, []);

  const reset = useCallback(() => {
    setSelectionState(null);
    setDraftState(initialDraft());
    setBookingState(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage disabled */
    }
  }, []);

  const value = useMemo<BookingValue>(
    () => ({ search, setSearch, selection, setSelection, draft, setDraft, booking, setBooking, reset }),
    [search, setSearch, selection, setSelection, draft, setDraft, booking, setBooking, reset],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking(): BookingValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used inside BookingProvider');
  return ctx;
}
