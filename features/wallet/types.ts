import type { PaymentStatus } from '@/features/bookings/types';
import type { Poisha } from '@/utils/money';

export type Wallet = {
  balance: Poisha;
  currency: 'BDT';
  holderName: string;
  phone: string;
  /** Per-day send limit, enforced by the server. */
  dailyLimit: Poisha;
};

export type TransactionType = 'send' | 'receive' | 'payment' | 'topup' | 'refund';

export type Transaction = {
  id: string;
  type: TransactionType;
  direction: 'in' | 'out';
  amount: Poisha;
  title: string;
  counterparty: string | null;
  note: string | null;
  status: PaymentStatus;
  /** Shown on every receipt. */
  reference: string;
  createdAt: string;
};

export type TransferRequest = { toPhone: string; amount: Poisha; note?: string };
export type TopUpRequest = { amount: Poisha };
