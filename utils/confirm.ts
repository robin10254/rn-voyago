import type { Ionicons } from '@expo/vector-icons';
import { Alert, Platform } from 'react-native';
import { create } from 'zustand';

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  /** Red confirm button + warning icon (logout, cancel booking, delete). */
  destructive?: boolean;
  /** Icon on top of the dialog. Default: warning (destructive) or help. */
  icon?: keyof typeof Ionicons.glyphMap;
};

type ConfirmState = {
  /** True while <ConfirmHost/> is mounted (it is, in the root layout). */
  hostMounted: boolean;
  request: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null;
  setHostMounted: (v: boolean) => void;
  finish: (ok: boolean) => void;
};

/** Promise-based global dialog (same pattern as usePinPrompt): any code can await it. */
export const useConfirm = create<ConfirmState>((set, get) => ({
  hostMounted: false,
  request: null,
  setHostMounted: (hostMounted) => set({ hostMounted }),
  finish: (ok) => {
    get().request?.resolve(ok);
    set({ request: null });
  },
}));

/**
 * Yes/no question with the app's own design. Resolves true if the user confirms.
 *
 *   if (await confirm({ title: 'Log out?', confirmText: 'Log out', cancelText: 'Cancel', destructive: true })) logout();
 *
 * Fallback (host not mounted, e.g. in a unit test): native Alert, or window.confirm
 * on web, because Alert.alert() does nothing on react-native-web.
 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  const { hostMounted, request } = useConfirm.getState();

  if (hostMounted) {
    return new Promise((resolve) => {
      request?.resolve(false); // only one dialog at a time
      useConfirm.setState({ request: { ...options, resolve } });
    });
  }

  const { title, message, confirmText, cancelText, destructive } = options;
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
