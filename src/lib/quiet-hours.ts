/**
 * Overnight (21:00–07:00 UK time) screens left open stop polling, so the database can go to sleep.
 * On the free database plan, a page that checks in every few seconds all night uses up the month's allowance.
 */
export function isQuietHours(now = new Date()) {
  const hour = Number(now.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/London' }));
  return hour >= 21 || hour < 7;
}
