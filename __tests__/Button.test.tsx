import { fireEvent, render, screen } from '@testing-library/react-native';

import { AmountText } from '@/components/AmountText';
import { Button } from '@/components/Button';
import '@/services/i18n'; // components read their text from here (app/_layout.tsx does this in the app)

describe('components', () => {
  it('Button calls onPress and is accessible', async () => {
    const onPress = jest.fn();
    await render(<Button title="Pay" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('Button does nothing while loading', async () => {
    const onPress = jest.fn();
    await render(<Button title="Pay" onPress={onPress} loading />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('AmountText hides the balance', async () => {
    await render(<AmountText amount={250000} hidden />);
    expect(screen.queryByText(/2,500/)).toBeNull();
    expect(screen.getByLabelText('Balance hidden')).toBeTruthy();
  });
});
