// Year in review: a cozy look back, built only from what's already on this device. Pure, so it's testable.
import { localDate } from '../../data/ids.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const live = (r) => !r.deletedAt;
const inYear = (date, y) => typeof date === 'string' && date.startsWith(`${y}-`);
const dayOfIso = (iso) => (iso ? localDate(new Date(iso)) : null);

/** Is it the time of year to offer the recap on Today? (15 December to 7 January, about the year just ending.) */
export function reviewSeason(now) {
  const m = now.getMonth() + 1, d = now.getDate();
  if (m === 12 && d >= 15) return now.getFullYear();
  if (m === 1 && d <= 7) return now.getFullYear() - 1;
  return null;
}

export function yearReview({ tasks = [], events = [], entries = [], habits = [], people = [] }, year, favoriteIds = []) {
  const y = String(year);
  const done = tasks.filter(live).filter((t) => inYear(dayOfIso(t.doneAt), y) || inYear(dayOfIso(t.lastDoneAt), y));
  const es = entries.filter(live);
  const wins = es.filter((e) => e.kind === 'win' && inYear(e.date, y)).sort((a, b) => a.date.localeCompare(b.date));
  const grateful = es.filter((e) => e.kind === 'gratitude' && inYear(e.date, y));
  const journal = es.filter((e) => e.kind === 'journal' && inYear(e.date, y));
  const moods = es.filter((e) => e.kind === 'mood' && inYear(e.date, y));

  // The most common mood in each month that has any.
  const moodByMonth = MONTHS.map((name, i) => {
    const mm = moods.filter((e) => Number(e.date.slice(5, 7)) === i + 1);
    if (!mm.length) return { month: name, mood: null };
    const counts = {};
    for (const e of mm) counts[e.mood] = (counts[e.mood] ?? 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    return { month: name, mood: Number(top) };
  });

  const yearEvents = events.filter(live).filter((e) => inYear(dayOfIso(e.start), y));
  const trips = yearEvents.filter((e) => e.kind === 'trip');
  const perMonth = MONTHS.map((name, i) => ({ name, n: yearEvents.filter((e) => new Date(e.start).getMonth() === i).length }));
  const busiest = perMonth.reduce((a, b) => (b.n > a.n ? b : a), { name: null, n: 0 });

  const habitDays = habits.filter(live).map((h) => ({ name: h.name, n: (h.days ?? []).filter((d) => inYear(d, y)).length }))
    .filter((h) => h.n > 0).sort((a, b) => b.n - a.n);

  const talkedTo = people.filter(live).filter((p) => inYear(dayOfIso(p.lastContactAt), y)).length;

  return {
    year: Number(year),
    tasksDone: done.length,
    wins,
    grateful: grateful.length,
    journal: journal.length,
    moodDays: moods.length,
    moodByMonth,
    events: yearEvents.length,
    trips: trips.map((t) => t.title),
    busiestMonth: busiest.n >= 2 ? busiest.name : null,
    habitDays,
    talkedTo,
    favorites: favoriteIds.length,
    empty: !done.length && !wins.length && !grateful.length && !journal.length && !moods.length && !yearEvents.length && !habitDays.length,
  };
}
