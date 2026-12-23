import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { isReturnUrl, MOCK_GATEWAY_HOST, mockGatewayHtml } from '@/features/payments/gateway';
import { useTheme } from '@/hooks/useTheme';

type Props = {
  paymentUrl: string;
  paymentId: string;
  method: string;
  amount: number;
  /** Called when the gateway redirects to our return URL. */
  onReturn: (url: string) => void;
};

/**
 * Opens the gateway's page (bKash / SSLCommerz / card) inside the app.
 * We watch every navigation: when the gateway sends the user to our return
 * URL, we stop the WebView and hand control back to the app.
 */
export function GatewayWebView({ paymentUrl, paymentId, method, amount, onReturn }: Props) {
  const { c } = useTheme();
  const isMock = paymentUrl.startsWith(MOCK_GATEWAY_HOST);

  const intercept = (req: WebViewNavigation) => {
    if (isReturnUrl(req.url)) {
      onReturn(req.url);
      return false; // don't load it in the WebView
    }
    return true;
  };

  return (
    <WebView
      source={isMock ? { html: mockGatewayHtml({ paymentId, method, amount }) } : { uri: paymentUrl }}
      originWhitelist={['https://*', 'voyago://*', 'exp://*']}
      onShouldStartLoadWithRequest={intercept}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={c.primary} />
        </View>
      )}
      // Security: no file access, no mixed content, nothing shared with Safari/Chrome
      allowFileAccess={false}
      mixedContentMode="never"
      incognito
      style={styles.flex}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
