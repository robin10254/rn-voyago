/**
 * "Ask for Face ID or PIN before moving money."
 *   const authorize = useAuthorize();
 *   if (!(await authorize('Send 500 tk to Rahim'))) return;
 *
 * Biometric first (if the user turned it on); if that fails or is cancelled,
 * our PIN sheet opens. The PIN sheet is a promise-based global modal: any
 * screen can await it, and <PinPromptHost/> (mounted once) renders it.
 */
import { useCallback } from 'react';
import { create } from 'zustand';

import { biometrics } from '@/services/biometrics';
import { useSettings } from '@/store/settings';

type PinPromptState = {
  request: { reason: string; resolve: (ok: boolean) => void } | null;
  ask: (reason: string) => Promise<boolean>;
  finish: (ok: boolean) => void;
};

export const usePinPrompt = create<PinPromptState>((set, get) => ({
  request: null,
  ask: (reason) =>
    new Promise<boolean>((resolve) => {
      get().request?.resolve(false); // only one prompt at a time
      set({ request: { reason, resolve } });
    }),
  finish: (ok) => {
    get().request?.resolve(ok);
    set({ request: null });
  },
}));

export function useAuthorize() {
  const biometricEnabled = useSettings((s) => s.biometricEnabled);
  const ask = usePinPrompt((s) => s.ask);

  return useCallback(
    async (reason: string): Promise<boolean> => {
      if (biometricEnabled && (await biometrics.isAvailable())) {
        if (await biometrics.authenticate(reason)) return true;
      }
      return ask(reason);
    },
    [biometricEnabled, ask],
  );
}
