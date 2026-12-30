import { loginSchema } from '@/features/auth/schemas';
import { topUpSchema } from '@/features/wallet/schemas';
import { bn } from '@/locales/bn';
import { en } from '@/locales/en';
import i18n from '@/services/i18n';
import { getErrorMessage } from '@/utils/errors';

type Tree = { [key: string]: string | Tree };

/** { wallet: { send: 'Send' } } -> { 'wallet.send': 'Send' } */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((out, [k, v]) => {
    const key = prefix + k;
    return typeof v === 'string' ? { ...out, [key]: v } : { ...out, ...flatten(v, `${key}.`) };
  }, {});
}
const placeholders = (s: string) => [...new Set(s.match(/\{\{\w+\}\}/g) ?? [])].sort();

describe('translations', () => {
  afterEach(() => i18n.changeLanguage('en'));

  it('bn uses the same {{placeholders}} as en', () => {
    const bangla = flatten(bn);
    for (const [key, text] of Object.entries(flatten(en))) {
      expect({ key, vars: placeholders(bangla[key]) }).toEqual({ key, vars: placeholders(text) });
    }
  });

  it('validation messages follow the current language, not the one at startup', async () => {
    const phoneError = () => loginSchema.safeParse({ phone: '123' }).error?.issues[0].message;
    expect(phoneError()).toBe(en.validation.phone);
    await i18n.changeLanguage('bn');
    expect(phoneError()).toBe(bn.validation.phone);
    expect(topUpSchema.safeParse({ amount: '1' }).error?.issues[0].message).toBe('সর্বনিম্ন 50 টাকা');
  });

  it('the generic error message is translated', async () => {
    await i18n.changeLanguage('bn');
    expect(getErrorMessage(null)).toBe(bn.common.somethingWrong);
  });
});
