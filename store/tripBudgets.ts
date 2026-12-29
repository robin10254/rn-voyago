/**
 * Trip budgets, kept on this device only (zustand persist + AsyncStorage).
 * One entry per booking: a budget and the expenses the traveller adds.
 * The booking's own price always counts as spent, so the bar is never empty.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Poisha } from '@/utils/money';

export const EXPENSE_CATEGORIES = ['food', 'transport', 'activities', 'shopping', 'other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type Expense = {
  id: string;
  category: ExpenseCategory;
  amount: Poisha;
  note: string;
  createdAt: string;
};

export type TripBudget = { budget: Poisha | null; expenses: Expense[] };

const EMPTY: TripBudget = { budget: null, expenses: [] };

export type BudgetStatus = 'none' | 'ok' | 'warn' | 'over';
export type BudgetSummary = {
  spent: Poisha;
  remaining: Poisha | null;
  /** 0..1+ of the budget used; null when no budget is set. */
  ratio: number | null;
  status: BudgetStatus;
  /** Spent per slice: the booking first, then each category that has money in it. */
  slices: { key: 'booking' | ExpenseCategory; amount: Poisha }[];
};

/** Pure: everything the screen shows, from the booking price + the saved entry. */
export function summarizeBudget(bookingTotal: Poisha, entry: TripBudget): BudgetSummary {
  const byCategory = new Map<ExpenseCategory, Poisha>();
  for (const e of entry.expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  const slices: BudgetSummary['slices'] = [{ key: 'booking', amount: bookingTotal }];
  for (const cat of EXPENSE_CATEGORIES) {
    const amount = byCategory.get(cat);
    if (amount) slices.push({ key: cat, amount });
  }
  const spent = slices.reduce((sum, s) => sum + s.amount, 0);
  if (!entry.budget) return { spent, remaining: null, ratio: null, status: 'none', slices };
  const ratio = spent / entry.budget;
  const status: BudgetStatus = ratio > 1 ? 'over' : ratio >= 0.8 ? 'warn' : 'ok';
  return { spent, remaining: entry.budget - spent, ratio, status, slices };
}

type State = {
  trips: Record<string, TripBudget>;
  setBudget: (bookingId: string, budget: Poisha | null) => void;
  addExpense: (bookingId: string, e: Omit<Expense, 'id' | 'createdAt'>) => void;
  removeExpense: (bookingId: string, expenseId: string) => void;
};

export const useTripBudgets = create<State>()(
  persist(
    (set) => {
      const update = (bookingId: string, fn: (t: TripBudget) => TripBudget) =>
        set((s) => ({ trips: { ...s.trips, [bookingId]: fn(s.trips[bookingId] ?? EMPTY) } }));
      return {
        trips: {},
        setBudget: (bookingId, budget) => update(bookingId, (t) => ({ ...t, budget })),
        addExpense: (bookingId, e) =>
          update(bookingId, (t) => ({
            ...t,
            expenses: [{ ...e, id: Crypto.randomUUID(), createdAt: new Date().toISOString() }, ...t.expenses],
          })),
        removeExpense: (bookingId, expenseId) =>
          update(bookingId, (t) => ({ ...t, expenses: t.expenses.filter((x) => x.id !== expenseId) })),
      };
    },
    { name: 'voyago-trip-budgets', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Select one trip's entry (stable EMPTY object when there is none, so no extra re-renders). */
export const useTripBudget = (bookingId: string) => useTripBudgets((s) => s.trips[bookingId] ?? EMPTY);
