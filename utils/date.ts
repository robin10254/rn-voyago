/**
 * Dates: the API sends ISO strings in UTC. A flight time must be shown in the
 * AIRPORT's time zone (a 07:30 departure from Dhaka is 07:30 in Dhaka, even if
 * the phone is set to London). dayjs + utc/timezone plugins do that.
 */
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

export { dayjs };

/** "07:30" in the given IANA zone, e.g. "Asia/Dhaka". */
export function formatTimeInZone(iso: string, tz: string): string {
  return dayjs.utc(iso).tz(tz).format('HH:mm');
}

/** "Mon, 28 Dec" in the given zone. */
export function formatDateInZone(iso: string, tz: string): string {
  return dayjs.utc(iso).tz(tz).format('ddd, D MMM');
}

export function formatDate(iso: string): string {
  return dayjs(iso).format('D MMM YYYY');
}

export function formatDateTime(iso: string): string {
  return dayjs(iso).format('D MMM YYYY, h:mm A');
}

/** "YYYY-MM-DD" used in API query params and search state. */
export function toIsoDate(d: Date): string {
  return dayjs(d).format('YYYY-MM-DD');
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m.toString().padStart(2, '0')}m`;
}

/** Section title for grouped lists: "Today", "Yesterday", or "12 Dec 2026". */
export function daySectionTitle(iso: string, labels: { today: string; yesterday: string }): string {
  const d = dayjs(iso);
  if (d.isSame(dayjs(), 'day')) return labels.today;
  if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return labels.yesterday;
  return d.format('D MMM YYYY');
}
