import { weekends } from './weekends';
import { addDaysISO } from '../lib/date';
import type { Session } from '../types';

export interface CourseEvent {
  uid: string;
  title: string;
  /** Inclusive ISO start date. */
  start: string;
  /** Inclusive ISO end date (same as start for single-day events). */
  end: string;
  weekendId: string;
  weekendNumber: number;
  note?: string;
}

/** One row of a weekend's agenda as a timed event, Europe/Zurich time. */
export interface SessionEvent {
  uid: string;
  title: string;
  /** ISO date of the day. */
  date: string;
  /** `HH:MM`. */
  start: string;
  /** `HH:MM`: the start of the next row, or the end of the day. */
  end: string;
  note?: string;
}

/** Weekend events, derived from the weekend data (Friday plus Saturday). */
export const weekendEvents: CourseEvent[] = weekends.map((w) => ({
  uid: `aip-${w.id}`,
  title: `AIP Weekend ${w.number}: ${w.title}`,
  start: w.startISO,
  end: addDaysISO(w.startISO, 1),
  weekendId: w.id,
  weekendNumber: w.number,
  note: w.theme,
}));

export const allEvents: CourseEvent[] = [...weekendEvents].sort((a, b) =>
  a.start < b.start ? -1 : a.start > b.start ? 1 : 0,
);

/** The end of each day, from the weekend template: Friday 08:00 to 17:00, Saturday 08:00 to 13:00. */
const DAY_END = { friday: '17:00', saturday: '13:00' } as const;

/** A row's title as the agenda shows it: a coding exercise with "CX" in front. */
const rowTitle = (s: Session): string => (s.type === 'exercise' ? `CX ${s.title}` : s.title);

/**
 * The rows of every agenda that is out, as timed events: each row ends where the
 * next begins, the last at the end of its day. Rows still to be announced are
 * left out.
 */
export const sessionEvents: SessionEvent[] = weekends.flatMap((w) =>
  (['friday', 'saturday'] as const).flatMap((day, offset) => {
    const rows = w[day].filter((s) => s.type !== 'tba' && /^\d{1,2}:\d\d$/.test(s.time));
    const date = addDaysISO(w.startISO, offset);
    return rows.map((s, i) => ({
      uid: `aip-${w.id}-${date}-${s.time.replace(':', '')}`,
      title: `AIP WE${w.number}: ${rowTitle(s)}`,
      date,
      start: s.time,
      end: i + 1 < rows.length ? rows[i + 1].time : DAY_END[day],
      note: s.who,
    }));
  }),
);

/** Months the weekends span (year, 0-based month), in order. */
export const calendarMonths: { year: number; month0: number }[] = [
  ...new Set(
    allEvents.flatMap((e) => [e.start, e.end]).map((iso) => iso.slice(0, 7)),
  ),
]
  .sort()
  .map((ym) => ({ year: Number(ym.slice(0, 4)), month0: Number(ym.slice(5, 7)) - 1 }));

/** All events overlapping a given ISO day. */
export function eventsOnDay(iso: string): CourseEvent[] {
  return allEvents.filter((e) => iso >= e.start && iso <= e.end);
}
