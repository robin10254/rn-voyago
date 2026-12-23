/**
 * Bangla + English with i18next. Starts in the phone's language
 * (expo-localization); the user can override it in Profile.
 * Usage in components: const { t } = useTranslation(); t('wallet.send')
 */
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { bn } from '@/locales/bn';
import { en } from '@/locales/en';
import type { Language } from '@/store/settings';

export function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'bn' ? 'bn' : 'en';
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, bn: { translation: bn } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

export default i18n;
