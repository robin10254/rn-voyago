import type { PaymentMethod, PaymentStatus } from '@/features/bookings/types';
import type { Poisha } from '@/utils/money';

export type Payment = {
  id: string;
  bookingId: string;
  amount: Poisha;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string | null;
  createdAt: string;
};
