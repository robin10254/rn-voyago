import { alertStatus, applyPrice, suggestTarget, usePriceAlerts, type PriceAlert } from '@/store/priceAlerts';
import { dayjs } from '@/utils/date';

const base: PriceAlert = {
  id: 'a1',
  from: { code: 'DAC', city: 'Dhaka' },
  to: { code: 'CXB', city: "Cox's Bazar" },
  date: dayjs().add(10, 'day').format('YYYY-MM-DD'),
  target: 400000,
  createdAt: '2027-01-01T00:00:00Z',
  lastPrice: 450000,
  lastCheckedAt: null,
  triggeredAt: null,
};

describe('price alerts', () => {
  it('fires once when the price reaches the target', () => {
    const above = applyPrice(base, 420000, 't1');
    expect(above.fired).toBe(false);
    expect(above.alert.lastPrice).toBe(420000);

    const hit = applyPrice(above.alert, 400000, 't2');
    expect(hit.fired).toBe(true);
    expect(hit.alert.triggeredAt).toBe('t2');

    const again = applyPrice(hit.alert, 380000, 't3');
    expect(again.fired).toBe(false); // no second notification
    expect(again.alert.triggeredAt).toBe('t2');
  });

  it('knows watching / triggered / expired', () => {
    expect(alertStatus(base)).toBe('watching');
    expect(alertStatus({ ...base, triggeredAt: 'x' })).toBe('triggered');
    expect(alertStatus({ ...base, date: dayjs().subtract(1, 'day').format('YYYY-MM-DD') })).toBe('expired');
  });

  it('suggests 10% under the cheapest fare, in whole 100 tk', () => {
    expect(suggestTarget(523000)).toBe(470000); // 5,230 tk -> 4,707 -> 4,700 tk
  });

  it('keeps one alert per route and date', () => {
    const { add } = usePriceAlerts.getState();
    const trip = { from: base.from, to: base.to, date: base.date, lastPrice: 450000 };
    add({ ...trip, target: 400000 });
    add({ ...trip, target: 350000 });
    add({ ...trip, date: dayjs(base.date).add(1, 'day').format('YYYY-MM-DD'), target: 400000 });
    const { alerts } = usePriceAlerts.getState();
    expect(alerts).toHaveLength(2);
    expect(alerts.find((a) => a.date === base.date)?.target).toBe(350000);
  });
});
