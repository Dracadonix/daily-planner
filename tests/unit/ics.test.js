import { describe, it, expect } from 'vitest';
import { parseICS, parseIcsDate, planImport, toICS, googleCalendarLink, icsFileName } from '../../src/features/calendar/ics.js';

const GOOGLE = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN',
  'BEGIN:VEVENT', 'DTSTART:20261212T180000Z', 'DTEND:20261212T190000Z', 'UID:abc123@google.com',
  'SUMMARY:Dinner with Jo\\, Ana', 'LOCATION:Cafe Rosa\; upstairs', 'DESCRIPTION:Bring the book\\nand the', ' umbrella',
  'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20261224', 'DTEND;VALUE=DATE:20261225', 'UID:xmas@google.com', 'SUMMARY:Christmas Eve', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;TZID=America/New_York:20260706T090000', 'UID:ny@x', 'SUMMARY:Standup', 'RRULE:FREQ=WEEKLY', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART:20261201T100000Z', 'UID:gone@x', 'SUMMARY:Cancelled thing', 'STATUS:CANCELLED', 'END:VEVENT',
  'BEGIN:VEVENT', 'SUMMARY:No date', 'UID:nodate@x', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('reading .ics files', () => {
  it('reads timed, all-day, time-zoned and repeating events, and skips broken or cancelled ones', () => {
    const { events, skipped, repeating } = parseICS(GOOGLE);
    expect(events.map((e) => e.title)).toEqual(['Dinner with Jo, Ana', 'Christmas Eve', 'Standup']);
    expect(skipped).toBe(2);
    expect(repeating).toBe(1);
    const [dinner, xmas, standup] = events;
    expect(dinner.start).toBe('2026-12-12T18:00:00.000Z');
    expect(dinner.end).toBe('2026-12-12T19:00:00.000Z');
    expect(dinner.location).toBe('Cafe Rosa; upstairs');
    expect(dinner.notes).toBe('Bring the book\nand theumbrella'); // folded line joined
    expect(xmas.allDay).toBe(true);
    expect(new Date(xmas.start).getDate()).toBe(24);
    expect(standup.start).toBe('2026-07-06T13:00:00.000Z'); // 9am New York in summer = 13:00 UTC
  });
  it('rejects files that are not calendars', () => {
    expect(() => parseICS('hello')).toThrow(/calendar/);
  });
  it('handles a winter time zone date too', () => {
    expect(parseIcsDate('20261210T090000', { TZID: 'Europe/London' }).iso).toBe('2026-12-10T09:00:00.000Z');
    expect(parseIcsDate('20260710T090000', { TZID: 'Europe/London' }).iso).toBe('2026-07-10T08:00:00.000Z');
    expect(parseIcsDate('garbage')).toBeNull();
  });
});

describe('importing twice', () => {
  const { events } = parseICS(GOOGLE);
  it('a second import of the same file makes no copies', () => {
    const first = planImport(events, []);
    expect(first.toCreate).toHaveLength(3);
    const saved = first.toCreate.map((e, i) => ({ id: `r${i}`, icsUid: e.uid, title: e.title, start: e.start, end: e.end, allDay: e.allDay, location: e.location }));
    const again = planImport(events, saved);
    expect(again.toCreate).toHaveLength(0);
    expect(again.toUpdate).toHaveLength(0);
    expect(again.unchanged).toBe(3);
  });
  it('an event that moved is updated, a removed one stays removed, and past ones can be skipped', () => {
    const saved = [
      { id: 'a', icsUid: 'abc123@google.com', title: 'Dinner with Jo, Ana', start: '2026-12-12T17:00:00.000Z', end: null, allDay: false, location: '' },
      { id: 'b', icsUid: 'xmas@google.com', title: 'Christmas Eve', start: 'x', allDay: true, deletedAt: '2026-12-01T00:00:00Z' },
    ];
    const p = planImport(events, saved, { skipPastBefore: '2026-12-01' });
    expect(p.toUpdate.map((u) => u.id)).toEqual(['a']);
    expect(p.past).toBe(1); // the July standup
    expect(p.toCreate).toHaveLength(0);
  });
});

describe('writing .ics files', () => {
  const evs = [
    { id: 'e1', title: 'Dentist, room 4', start: '2026-12-12T09:30:00.000Z', end: '2026-12-12T10:00:00.000Z', allDay: false, notes: 'Line one\nLine two', location: 'Main St' },
    { id: 'e2', title: 'Trip', start: new Date(2026, 11, 20).toISOString(), end: null, allDay: true, notes: '', location: '' },
  ];
  it('exports events that read back the same (round trip)', () => {
    const text = toICS(evs, new Date('2026-12-10T00:00:00Z'));
    expect(text).toContain('UID:e1@daily-planner');
    expect(text).toContain('SUMMARY:Dentist\\, room 4');
    expect(text).toContain('DTSTART;VALUE=DATE:20261220');
    expect(text.split('\r\n').every((l) => l.length <= 75)).toBe(true);
    const back = parseICS(text).events;
    expect(back.map((e) => [e.title, e.start, e.allDay])).toEqual([['Dentist, room 4', evs[0].start, false], ['Trip', evs[1].start, true]]);
    expect(back[0].notes).toBe('Line one\nLine two');
    // Re-importing our own export matches the originals.
    expect(planImport(back, evs).toCreate).toHaveLength(0);
  });
  it('Google Calendar link and file names', () => {
    const url = new URL(googleCalendarLink(evs[0]));
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('dates')).toBe('20261212T093000Z/20261212T100000Z');
    expect(url.searchParams.get('text')).toBe('Dentist, room 4');
    expect(icsFileName('Dentist, room 4!')).toBe('Dentist-room-4.ics');
  });
});
