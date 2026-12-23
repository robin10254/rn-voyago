import { useEffect, useState } from 'react';

/** Returns `value` only after it stopped changing for `delay` ms (search boxes). */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t); // cleanup: cancel when value changes again
  }, [value, delay]);
  return debounced;
}
