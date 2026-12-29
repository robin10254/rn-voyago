import { summarizeBudget, useTripBudgets, type Expense } from '@/store/tripBudgets';

const exp = (category: Expense['category'], amount: number): Expense => ({
  id: `${category}-${amount}`,
  category,
  amount,
  note: '',
  createdAt: '2027-01-01T00:00:00Z',
});

describe('trip budget', () => {
  it('counts the booking even without a budget', () => {
    const s = summarizeBudget(800000, { budget: null, expenses: [] });
    expect(s).toMatchObject({ spent: 800000, remaining: null, ratio: null, status: 'none' });
  });

  it('adds expenses per category and computes what is left', () => {
    const s = summarizeBudget(800000, {
      budget: 2000000,
      expenses: [exp('food', 50000), exp('food', 25000), exp('transport', 100000)],
    });
    expect(s.spent).toBe(975000);
    expect(s.remaining).toBe(1025000);
    expect(s.status).toBe('ok');
    expect(s.slices).toEqual([
      { key: 'booking', amount: 800000 },
      { key: 'food', amount: 75000 },
      { key: 'transport', amount: 100000 },
    ]);
  });

  it('warns at 80% and flags going over', () => {
    expect(summarizeBudget(800000, { budget: 1000000, expenses: [] }).status).toBe('warn');
    const over = summarizeBudget(800000, { budget: 1000000, expenses: [exp('shopping', 300000)] });
    expect(over.status).toBe('over');
    expect(over.remaining).toBe(-100000);
  });

  it('store keeps one entry per booking', () => {
    const { setBudget, addExpense, removeExpense } = useTripBudgets.getState();
    setBudget('bk_1', 500000);
    addExpense('bk_1', { category: 'food', amount: 20000, note: 'Lunch' });
    const [e] = useTripBudgets.getState().trips.bk_1.expenses;
    expect(e).toMatchObject({ category: 'food', amount: 20000, note: 'Lunch' });
    removeExpense('bk_1', e.id);
    expect(useTripBudgets.getState().trips.bk_1).toEqual({ budget: 500000, expenses: [] });
    expect(useTripBudgets.getState().trips.bk_2).toBeUndefined();
  });
});
