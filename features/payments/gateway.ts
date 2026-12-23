/**
 * Payment gateway (bKash / SSLCommerz / card) flow:
 *  1. Server creates the payment and returns `paymentUrl`.
 *  2. App opens it (WebView here; or the system browser with expo-web-browser).
 *  3. Gateway redirects to our return URL: voyago://payment/callback?paymentId=..
 *  4. App asks OUR server for the status (the server got the gateway's IPN).
 */
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { config } from '@/constants/config';
import { receiveGatewayIpn } from '@/services/mock/server';
import { formatMoney } from '@/utils/money';

export const MOCK_GATEWAY_HOST = 'https://sandbox.mockpay.local';

/** voyago://payment/callback (or exp://.../--/payment/callback in Expo Go). */
export const paymentReturnUrl = () => Linking.createURL('payment/callback');

export function isReturnUrl(url: string) {
  return url.includes('payment/callback');
}

export function parseReturnUrl(url: string): { paymentId?: string; status?: string } {
  const { queryParams } = Linking.parse(url);
  return {
    paymentId: typeof queryParams?.paymentId === 'string' ? queryParams.paymentId : undefined,
    status: typeof queryParams?.status === 'string' ? queryParams.status : undefined,
  };
}

/**
 * In mock mode there is no gateway server, so the gateway's IPN (server-to-
 * server webhook) is simulated here. With a real gateway this does nothing.
 */
export async function simulateGatewayIpnIfMock(paymentId: string, status: string | undefined) {
  if (!config.useMockApi) return;
  await receiveGatewayIpn(paymentId, status === 'success' ? 'success' : 'failed');
}

/** Alternative to the WebView: the system browser, which returns via deep link. */
export async function openGatewayInBrowser(paymentUrl: string) {
  const result = await WebBrowser.openAuthSessionAsync(paymentUrl, paymentReturnUrl());
  return result.type === 'success' ? parseReturnUrl(result.url) : null;
}

/** HTML for the fake gateway page shown in the WebView (mock mode only). */
export function mockGatewayHtml(opts: { paymentId: string; method: string; amount: number }) {
  const ret = paymentReturnUrl();
  const brand = opts.method === 'bkash' ? { name: 'bKash', color: '#E2136E' } : { name: 'Card', color: '#1A1F71' };
  const link = (status: string) => `${ret}?paymentId=${opts.paymentId}&status=${status}`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>body{font-family:-apple-system,Roboto,sans-serif;margin:0;background:#f4f4f6}
header{background:${brand.color};color:#fff;padding:20px;font-size:20px;font-weight:700}
main{padding:20px}.card{background:#fff;border-radius:12px;padding:20px;margin-bottom:16px}
.amt{font-size:28px;font-weight:700}a{display:block;text-align:center;padding:16px;border-radius:10px;
text-decoration:none;font-weight:700;margin-top:12px}.ok{background:${brand.color};color:#fff}
.bad{background:#fff;color:#c00;border:1px solid #c00}small{color:#666}</style></head>
<body><header>${brand.name} Sandbox</header><main><div class="card"><small>Merchant</small><div>Voyago Travels</div>
<br/><small>Amount</small><div class="amt">${formatMoney(opts.amount)}</div></div>
<small>This is a test gateway. No real money moves.</small>
<a class="ok" href="${link('success')}">Pay now</a><a class="bad" href="${link('failed')}">Simulate failure</a>
</main></body></html>`;
}
