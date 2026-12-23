import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/** Calls `onChange(next)` whenever the app goes background/foreground. */
export function useAppState(onChange: (next: AppStateStatus) => void) {
  // useRef keeps the latest callback without re-subscribing every render
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => cb.current(next));
    return () => sub.remove();
  }, []);
}
