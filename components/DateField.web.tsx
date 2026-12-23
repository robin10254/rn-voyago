import { useTheme } from '@/hooks/useTheme';
import { toIsoDate } from '@/utils/date';

import { AppText } from './AppText';

type Props = { label: string; value: string; onChange: (isoDate: string) => void; minimumDate?: Date };

/** Web version: the community date picker has no web support, the browser's own input does. */
export function DateField({ label, value, onChange, minimumDate = new Date() }: Props) {
  const { c } = useTheme();
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <input
        type="date"
        aria-label={label}
        value={value}
        min={toIsoDate(minimumDate)}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        style={{
          padding: 12,
          borderRadius: 12,
          border: `1px solid ${c.border}`,
          background: c.card,
          color: c.text,
          fontSize: 16,
        }}
      />
    </label>
  );
}
