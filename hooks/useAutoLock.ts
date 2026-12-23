import { useRef } from 'react';

import { config } from '@/constants/config';
import { useLock } from '@/store/lock';
import { useSettings } from '@/store/settings';

import { useAppState } from './useAppState';

/** Lock the app if it stayed in the background longer than the limit. */
export function useAutoLock() {
  const backgroundedAt = useRef<number | null>(null);
  const lock = useLock((s) => s.lock);
  const pinSet = useSettings((s) => s.pinSet);

  useAppState((next) => {
    if (next === 'background') backgroundedAt.current = Date.now();
    if (next === 'active' && backgroundedAt.current !== null) {
      const away = Date.now() - backgroundedAt.current;
      backgroundedAt.current = null;
      if (pinSet && away > config.autoLockAfterMs) lock();
    }
  });
}
