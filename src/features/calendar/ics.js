// Calendar files (.ics, also called iCalendar). Google, Apple and Outlook calendars
// can all export and import them. Everything here runs on the device.
import { localDate } from '../../data/ids.js';
import { addDays } from '../../awareness/time.js';

// ---------- Reading ----------

const unescape = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

/** Lines of an .ics file, with folded (continued) lines joined back up. */
function unfold(text) {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

/** "DTSTART;TZID=Europe/London:20261210T090000" -> { name, params, value } */
function parseLine(line) {
  const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  if (colon < 0) return null;
  const [name, ...rawParams] = line.slice(0, colon).split(';');
  const params = Object.fromEntries(rawParams.map((p) => {
    const [k, ...v] = p.split('=');
    return [k.toUpperCase(), v.join('=').replace(/^"|"$/g, '')];
  }));
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

/** Minutes a time zone is ahead of UTC at a moment, using the browser's time zone data. */
function tzOffsetMinutes(ms, tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return (asUtc - ms) / 60000;
}

/** An .ics date or date-time -> { iso, allDay }, or null if it can't be read. */
export function parseIcsDate(value, params = {}) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s = '00', z] = m;
  if (params.VALUE === 'DATE' || h === undefined) {
    return { iso: new Date(+y, +mo - 1, +d).toISOString(), allDay: true, date: `${y}-${mo}-${d}` };
  }
  if (z) return { iso: new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)).toISOString(), allDay: false };
  if (params.TZID) {
    try {
      const guess = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
      let ms = guess - tzOffsetMinutes(guess, params.TZID) * 60000;
      ms = guess - tzOffsetMinutes(ms, params.TZID) * 60000; // settle around clock changes
      return { iso: new Date(ms).toISOString(), allDay: false };
    } catch { /* unknown zone: fall through to local time */ }
  }
  // "Floating" time: the same clock time wherever you are.
  return { iso: new Date(+y, +mo - 1, +d, +h, +mi, +s).toISOString(), allDay: false };
}

/**
 * Read an .ics file. Returns { events, skipped, repeating } where events are
 * plain objects ready to become records. Nothing is saved here.
 */
export function parseICS(text) {
  if (typeof text !== 'string' || !/BEGIN:VCALENDAR/i.test(text)) throw new Error("This doesn't look like a calendar (.ics) file.");
  const events = [];
  let cur = null;
  let skipped = 0;
  let repeating = 0;
  let depth = 0; // ignore VALARM etc. inside events
  for (const line of unfold(text)) {
    const p = parseLine(line.trim());
    if (!p) continue;
    if (p.name === 'BEGIN' && p.value.toUpperCase() === 'VEVENT') { cur = { props: {} }; depth = 0; continue; }
    if (!cur) continue;
    if (p.name === 'BEGIN') { depth++; continue; }
    if (p.name === 'END' && p.value.toUpperCase() !== 'VEVENT') { depth--; continue; }
    if (p.name === 'END') {
      const ev = toEvent(cur.props);
      if (ev) {
        events.push(ev);
        if (ev.repeats) repeating++;
      } else skipped++;
      cur = null;
      continue;
    }
    if (depth === 0 && !(p.name in cur.props)) cur.props[p.name] = p;
  }
  return { events, skipped, repeating };
}

function toEvent(props) {
  if (props.STATUS?.value?.toUpperCase() === 'CANCELLED') return null;
  const start = props.DTSTART && parseIcsDate(props.DTSTART.value, props.DTSTART.params);
  if (!start) return null;
  const endRaw = props.DTEND && parseIcsDate(props.DTEND.value, props.DTEND.params);
  const title = unescape(props.SUMMARY?.value ?? '').trim() || '(No title)';
  let end = null;
  if (!start.allDay && endRaw && !endRaw.allDay && endRaw.iso > start.iso) end = endRaw.iso;
  return {
    uid: props.UID?.value?.trim() || `${start.iso}|${title}`,
    title: title.slice(0, 200),
    start: start.iso,
    end,
    allDay: start.allDay,
    location: unescape(props.LOCATION?.value ?? '').trim().slice(0, 200),
    notes: unescape(props.DESCRIPTION?.value ?? '').trim().slice(0, 2000),
    repeats: !!props.RRULE,
  };
}

/**
 * Compare a parsed file with what's already saved. Re-importing the same file
 * changes nothing; an event that moved in the other calendar is updated.
 * Our own exports are recognised by their "<id>@daily-planner" UID.
 */
export function planImport(parsed, existing, { skipPastBefore = null } = {}) {
  const byUid = new Map();
  for (const e of existing) {
    if (e.icsUid) byUid.set(e.icsUid, e);
    byUid.set(`${e.id}@daily-planner`, e);
  }
  const toCreate = [];
  const toUpdate = [];
  let unchanged = 0;
  let past = 0;
  for (const ev of parsed) {
    if (skipPastBefore && localDate(new Date(ev.start)) < skipPastBefore) { past++; continue; }
    const have = byUid.get(ev.uid);
    if (!have) { toCreate.push(ev); continue; }
    // Something you removed here stays removed, even if it's still in the other calendar.
    if (have.deletedAt) { unchanged++; continue; }
    const changed = have.title !== ev.title || have.start !== ev.start || (have.end ?? null) !== ev.end || !!have.allDay !== ev.allDay
      || (have.location ?? '') !== ev.location;
    if (changed) toUpdate.push({ id: have.id, patch: { title: ev.title, start: ev.start, end: ev.end, allDay: ev.allDay, location: ev.location } });
    else unchanged++;
  }
  return { toCreate, toUpdate, unchanged, past };
}

// ---------- Writing ----------

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const ymdCompact = (ymd) => ymd.replaceAll('-', '');

/** Fold long lines at 74 characters, as the format asks. */
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}

/** One or more events as an .ics file's text. */
export function toICS(events, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    const uid = e.icsUid || `${e.id}@daily-planner`;
    lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${utc(now.toISOString())}`);
    if (e.allDay) {
      const day = localDate(new Date(e.start));
      lines.push(`DTSTART;VALUE=DATE:${ymdCompact(day)}`, `DTEND;VALUE=DATE:${ymdCompact(addDays(day, 1))}`);
    } else {
      lines.push(`DTSTART:${utc(e.start)}`);
      lines.push(`DTEND:${utc(e.end ?? new Date(Date.parse(e.start) + 3600000).toISOString())}`);
    }
    lines.push(`SUMMARY:${esc(e.title)}`);
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
    if (e.notes) lines.push(`DESCRIPTION:${esc(e.notes)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

/** A Google Calendar "add event" link. It opens Google with the event filled in; you press Save there. */
export function googleCalendarLink(e) {
  const dates = e.allDay
    ? `${ymdCompact(localDate(new Date(e.start)))}/${ymdCompact(addDays(localDate(new Date(e.start)), 1))}`
    : `${utc(e.start)}/${utc(e.end ?? new Date(Date.parse(e.start) + 3600000).toISOString())}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates });
  if (e.notes) q.set('details', e.notes);
  if (e.location) q.set('location', e.location);
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Save text as a file on the device (the browser's normal download). */
export function downloadText(text, filename, type = 'text/calendar') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const icsFileName = (title) => `${(title || 'event').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'event'}.ics`;
