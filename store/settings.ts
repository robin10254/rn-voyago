/**
 * User preferences shared across the app (theme, language, security toggles).
 * Persisted with zustand/persist + AsyncStorage: fine because none of it is
 * secret. (The PIN itself is hashed in SecureStore; only "is a PIN set" is here.)
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Language = 'en' | 'bn';

type SettingsState = {
  themeMode: ThemeMode;
  /** null = follow the phone's language */
  language: Language | null;
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
  pinSet: boolean;
  hasHydrated: boolean;
  setThemeMode: (m: ThemeMode) => void;
  setLanguage: (l: Language | null) => void;
  setBiometricEnabled: (v: boolean) => void;
  setNotificationsEnabled: (v: boolean) => void;
  setPinSet: (v: boolean) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      language: null,
      biometricEnabled: false,
      notificationsEnabled: true,
      pinSet: false,
      hasHydrated: false,
      setThemeMode: (themeMode) => set({ themeMode }),
      setLanguage: (language) => set({ language }),
      setBiometricEnabled: (biometricEnabled) => set({ biometricEnabled }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setPinSet: (pinSet) => set({ pinSet }),
    }),
    {
      name: 'voyago-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasHydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => useSettings.setState({ hasHydrated: true }),
    },
  ),
);
