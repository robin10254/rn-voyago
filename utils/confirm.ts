import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  /** Red button on iOS (logout, cancel booking, delete). */
  destructive?: boolean;
};

/**
 * Yes/no question that works on every platform. Resolves true if the user confirms.
 *
 * Why: on react-native-web, Alert.alert() does NOTHING (no dialog, no button
 * callbacks), so "Log out?" never appeared and logout never ran. Web uses the
 * browser's window.confirm instead.
 *
 *   if (await confirm({ title: 'Log out?', confirmText: 'Log out', cancelText: 'Cancel', destructive: true })) logout();
 */
export function confirm({ title, message, confirmText, cancelText, destructive }: ConfirmOptions): Promise<boolean> {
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
      // Android: tapping outside the dialog closes it
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
