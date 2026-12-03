import type {
  AuditLogRecord,
  Booking,
  ContactMessageRecord,
  NotificationRecord,
  PaymentRecord,
  RefundRecord,
  SavedPassengerRecord,
  Station,
  Train,
  UserRecord,
} from '../types';

export interface Repository {
  readonly kind: 'memory' | 'postgres';

  // Users ------------------------------------------------------------------
  createUser(input: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  deleteUser(id: string): Promise<boolean>;

  // Saved passengers -------------------------------------------------------
  listSavedPassengers(userId: string): Promise<SavedPassengerRecord[]>;
  addSavedPassenger(input: Omit<SavedPassengerRecord, 'id' | 'createdAt'>): Promise<SavedPassengerRecord>;
  removeSavedPassenger(userId: string, id: string): Promise<boolean>;

  // Catalogue --------------------------------------------------------------
  listStations(): Promise<Station[]>;
  listTrains(): Promise<Train[]>;
  getTrainById(id: string): Promise<Train | null>;
  getTrainByNumber(number: string): Promise<Train | null>;
  setTrainActive(id: string, active: boolean): Promise<boolean>;

  // Bookings ---------------------------------------------------------------
  createBooking(booking: Booking): Promise<Booking>;
  getBookingById(id: string): Promise<Booking | null>;
  getBookingByPnr(pnr: string): Promise<Booking | null>;
  listBookingsByUser(userId: string): Promise<Booking[]>;
  listBookings(): Promise<Booking[]>;
  updateBooking(id: string, patch: Partial<Booking>): Promise<Booking | null>;

  // Payments ---------------------------------------------------------------
  createPayment(payment: PaymentRecord): Promise<PaymentRecord>;
  getPaymentByOrderId(orderId: string): Promise<PaymentRecord | null>;
  updatePayment(id: string, patch: Partial<PaymentRecord>): Promise<PaymentRecord | null>;
  listPayments(): Promise<PaymentRecord[]>;

  // Refunds ----------------------------------------------------------------
  createRefund(refund: RefundRecord): Promise<RefundRecord>;
  listRefunds(): Promise<RefundRecord[]>;
  updateRefund(id: string, patch: Partial<RefundRecord>): Promise<RefundRecord | null>;

  // Notifications ----------------------------------------------------------
  createNotification(n: NotificationRecord): Promise<NotificationRecord>;
  listNotifications(userId: string): Promise<NotificationRecord[]>;
  markNotificationRead(userId: string, id: string): Promise<boolean>;
  markAllNotificationsRead(userId: string): Promise<number>;

  // Audit + contact --------------------------------------------------------
  createAuditLog(log: AuditLogRecord): Promise<AuditLogRecord>;
  listAuditLogs(limit?: number): Promise<AuditLogRecord[]>;
  createContactMessage(m: ContactMessageRecord): Promise<ContactMessageRecord>;
  listContactMessages(): Promise<ContactMessageRecord[]>;
}
