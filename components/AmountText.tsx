import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const sign = direction === 'in' ? '+ ' : direction === 'out' ? '− ' : '';
  const text = hidden ? '৳ • • • • •' : `${sign}${formatMoney(amount)}`;
  return (
    <AppText
      tone={tone ?? (direction === 'in' ? 'success' : 'default')}
      accessibilityLabel={
        hidden
          ? t('a11y.balanceHidden')
          : direction === 'out'
            ? t('a11y.minus', { amount: formatMoney(amount) })
            : formatMoney(amount)
      }
      {...rest}
    >
      {text}
    </AppText>
  );
}
