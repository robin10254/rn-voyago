/**
 * Device actions for a booking: PDF e-ticket (expo-print + expo-sharing),
 * add to calendar (expo-calendar), share as text, copy PNR.
 * Each asks for permission first and handles "no" without crashing.
 */
import * as Calendar from 'expo-calendar';
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';
import Toast from 'react-native-toast-message';

import i18n from '@/services/i18n';
import { formatDateTime } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import type { Booking } from './types';

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function ticketHtml(b: Booking) {
  const row = (k: string, v: string) => `<tr><td>${k}</td><td><b>${escape(v)}</b></td></tr>`;
  return `<html><body style="font-family:Helvetica;padding:24px">
  <h1 style="color:#1882FF">Voyago e-ticket</h1>
  <h2>${escape(b.title)}</h2><p>${escape(b.subtitle)}</p>
  <table cellpadding="8" style="border-collapse:collapse;width:100%">
  ${row('PNR', b.pnr)}${row('Passenger', b.passenger.name)}${row('Passport', b.passenger.passport)}
  ${row('Starts', formatDateTime(b.startAt))}${row('Location', b.location)}
  ${row('Total paid', formatMoney(b.total))}${row('Payment', `${b.payment.method} · ${b.payment.status}`)}
  ${row('Transaction ID', b.payment.transactionId ?? '-')}
  </table><p style="color:#666;margin-top:32px">Show this ticket and a photo ID at check-in.</p></body></html>`;
}

export async function shareTicketPdf(b: Booking) {
  const html = ticketHtml(b);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: i18n.t('bookings.shareDialog', { pnr: b.pnr }) });
  } else {
    Toast.show({ type: 'info', text1: i18n.t('bookings.shareUnavailable') });
  }
}

export async function shareTripText(b: Booking) {
  await Share.share({
    message: i18n.t('bookings.shareText', { title: b.title, date: formatDateTime(b.startAt), pnr: b.pnr }),
  });
}

export async function copyPnr(b: Booking) {
  await Clipboard.setStringAsync(b.pnr);
  Toast.show({ type: 'success', text1: i18n.t('bookings.pnrCopied'), text2: b.pnr });
}

/** Returns true when the event was added. */
export async function addTripToCalendar(b: Booking): Promise<boolean> {
  if (Platform.OS === 'web') {
    Toast.show({ type: 'info', text1: i18n.t('bookings.calendarWeb') });
    return false;
  }
  const { granted } = await Calendar.requestCalendarPermissions(true);
  if (!granted) {
    Toast.show({ type: 'error', text1: i18n.t('bookings.calendarDenied'), text2: i18n.t('bookings.calendarDeniedHint') });
    return false;
  }
  // iOS has a default calendar; on Android pick a writable one (prefer primary).
  let calendar: Calendar.ExpoCalendar | undefined;
  if (Platform.OS === 'ios') {
    calendar = Calendar.getDefaultCalendarSync();
  } else {
    const all = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
    const writable = all.filter((c) => c.allowsModifications);
    calendar = writable.find((c) => c.isPrimary) ?? writable[0];
  }
  if (!calendar) {
    Toast.show({ type: 'error', text1: i18n.t('bookings.calendarNone') });
    return false;
  }
  await calendar.createEvent({
    title: `${b.title} (${b.pnr})`,
    startDate: new Date(b.startAt),
    endDate: new Date(b.endAt),
    location: b.location,
    notes: `${b.subtitle}\n${i18n.t('bookings.calendarNote')}`,
    timeZone: b.tz,
    alarms: [{ relativeOffset: -180 }], // 3 hours before
  });
  Toast.show({ type: 'success', text1: i18n.t('bookings.calendarAdded') });
  return true;
}
