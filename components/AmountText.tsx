import type { ComponentProps } from 'react';

import { formatMoney, type Poisha } from '@/utils/money';

import { AppText } from './AppText';

type Props = Omit<ComponentProps<typeof AppText>, 'children'> & {
  amount: Poisha;
  /** Show +/− and green/red for transactions. */
  direction?: 'in' | 'out';
  hidden?: boolean;
};

/** Every amount on screen goes through here, so formatting is identical everywhere. */
export function AmountText({ amount, direction, hidden, tone, ...rest }: Props) {
  const sign = direction === 'in' ? '+ ' : direction === 'out' ? '− ' : '';
  const text = hidden ? '৳ • • • • •' : `${sign}${formatMoney(amount)}`;
  return (
    <AppText
      tone={tone ?? (direction === 'in' ? 'success' : 'default')}
      accessibilityLabel={hidden ? 'Balance hidden' : `${direction === 'out' ? 'minus ' : ''}${formatMoney(amount)}`}
      {...rest}
    >
      {text}
    </AppText>
  );
}
