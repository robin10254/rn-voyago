import { act, renderHook } from '@testing-library/react-native';

import { useDebounce } from '@/hooks/useDebounce';

jest.useFakeTimers();

it('only updates after the user stops typing', async () => {
  const { result, rerender } = await renderHook(({ v }: { v: string }) => useDebounce(v, 300), { initialProps: { v: 'd' } });
  await rerender({ v: 'dh' });
  await rerender({ v: 'dha' });
  await act(async () => jest.advanceTimersByTime(299));
  expect(result.current).toBe('d');
  await act(async () => jest.advanceTimersByTime(1));
  expect(result.current).toBe('dha');
});
