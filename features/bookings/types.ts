import type { Poisha } from '@/utils/money';

export type BookingKind = 'flight' | 'hotel' | 'package';
export type BookingStatus = 'awaiting_payment' | 'confirmed' | 'cancelled';
export type PaymentStatus = 'pending' | 'success' | 'failed' | 'refunded';
export type PaymentMethod = 'wallet' | 'bkash' | 'card';

export type Passenger = {
  name: string;
  phone: string;
  email: string;
  /** The server returns this masked (e.g. "XXXX1234") so the offline cache holds no full ID. */
  passport: string;
};

/** A price computed by the SERVER. The app never sends an amount for a booking. */
export type Quote = {
  id: string;
  kind: BookingKind;
  itemId: string;
  title: string;
  subtitle: string;
  quantity: number;
  base: Poisha;
  tax: Poisha;
  fee: Poisha;
  /** Flights only: the seats picked on the seat map, and their extra cost (front rows). */
  seats?: string[];
  seatFee?: Poisha;
  total: Poisha;
  expiresAt: string;
};

export type BookingPayment = {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string | null;
};

export type Booking = {
  id: string;
  pnr: string;
  kind: BookingKind;
  itemId: string;
  title: string;
  subtitle: string;
  /** ISO UTC */
  startAt: string;
  endAt: string;
  /** Time zone of the place where the trip starts. */
  tz: string;
  location: string;
  contactPhone: string;
  passenger: Passenger;
  base: Poisha;
  tax: Poisha;
  fee: Poisha;
  seats?: string[];
  seatFee?: Poisha;
  total: Poisha;
  status: BookingStatus;
  payment: BookingPayment;
  createdAt: string;
};

export type CreateQuoteRequest = { kind: BookingKind; itemId: string; quantity: number; seats?: string[] };
export type CreateBookingRequest = {
  quoteId: string;
  passenger: Passenger;
  paymentMethod: PaymentMethod;
};
export type CreateBookingResponse = {
  booking: Booking;
  /** Present for gateway payments (bKash / card): open it in a WebView. */
  paymentUrl?: string;
};
