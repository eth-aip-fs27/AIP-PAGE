import { addDaysISO } from './date';
import type { CourseEvent, SessionEvent } from '../data/calendar';

/** ISO `YYYY-MM-DD` to `YYYYMMDD` (for all-day VALUE=DATE fields). */
const icsDate = (iso: string): string => iso.replace(/-/g, '');

/** ISO date and `HH:MM` to `YYYYMMDDTHHMM00` (local time, for TZID fields). */
const icsLocal = (iso: string, time: string): string => {
  const [h, m] = time.split(':');
  return `${icsDate(iso)}T${h.padStart(2, '0')}${m}00`;
};

/** Escape text per RFC 5545. */
const esc = (s: string): string =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const stamp = (): string =>
  new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

/** Folds a content line at 75 octets, as RFC 5545 requires: CRLF and a space before each continuation. */
const fold = (line: string): string => {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join('\r\n ');
};

/** The time zone of the timed events: Central European Time, summer time from the last Sunday of March. */
const ZURICH = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Zurich',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

/**
 * Build a VCALENDAR string. The weekends are all-day events, and `end` is
 * inclusive in our data, so DTEND is set to the day after (DTEND is exclusive in
 * iCalendar). The rows of the agendas are timed events in Europe/Zurich.
 */
export function buildICS(events: CourseEvent[], sessions: SessionEvent[] = []): string {
  const now = stamp();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AIP FS27//AI Project//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:AIP FS27',
    'X-WR-TIMEZONE:Europe/Zurich',
  ];
  if (sessions.length > 0) lines.push(...ZURICH);

  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}@aipfs27`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${icsDate(ev.start)}`,
      `DTEND;VALUE=DATE:${icsDate(addDaysISO(ev.end, 1))}`,
      `SUMMARY:${esc(ev.title)}`,
    );
    if (ev.note) lines.push(`DESCRIPTION:${esc(ev.note)}`);
    lines.push('CATEGORIES:Weekend', 'END:VEVENT');
  }

  for (const s of sessions) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${s.uid}@aipfs27`,
      `DTSTAMP:${now}`,
      `DTSTART;TZID=Europe/Zurich:${icsLocal(s.date, s.start)}`,
      `DTEND;TZID=Europe/Zurich:${icsLocal(s.date, s.end)}`,
      `SUMMARY:${esc(s.title)}`,
    );
    if (s.note) lines.push(`DESCRIPTION:${esc(s.note)}`);
    lines.push('CATEGORIES:Session', 'END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  // RFC 5545 requires CRLF line endings.
  return lines.map(fold).join('\r\n');
}

/** Trigger a download of the events as an .ics file. */
export function downloadICS(events: CourseEvent[], sessions: SessionEvent[] = [], filename = 'aip-fs27.ics'): void {
  const blob = new Blob([buildICS(events, sessions)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** "Add to Google Calendar" template URL for a single event. */
export function googleCalendarUrl(ev: CourseEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${icsDate(ev.start)}/${icsDate(addDaysISO(ev.end, 1))}`,
  });
  if (ev.note) params.set('details', ev.note);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
