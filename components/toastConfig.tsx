import type { ToastConfig } from 'react-native-toast-message';
import { ErrorToast, InfoToast, SuccessToast } from 'react-native-toast-message';
import { StyleSheet } from 'react-native';

/**
 * The library's toasts have a FIXED width of 340px. On a 320px-wide phone
 * (iPhone SE, small Android) that is wider than the screen: on web the page
 * gets a horizontal scrollbar even while the toast is hidden. Make it fluid.
 */
const styles = StyleSheet.create({
  base: { width: '92%', maxWidth: 400 },
  success: { borderLeftColor: '#69C779' },
  error: { borderLeftColor: '#FE6301' },
  info: { borderLeftColor: '#87CEFA' },
});

// The library components spread {...props} AFTER their own style, so pass the full style here.
export const toastConfig: ToastConfig = {
  success: (props) => <SuccessToast {...props} style={[styles.base, styles.success]} />,
  error: (props) => <ErrorToast {...props} style={[styles.base, styles.error]} />,
  info: (props) => <InfoToast {...props} style={[styles.base, styles.info]} />,
};
