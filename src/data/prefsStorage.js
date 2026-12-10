// Small preferences, kept in localStorage. Records live in IndexedDB instead.
import { clone } from './compat.js';

const KEY = 'dp:prefs';

export const DEFAULT_PREFS = {
  name: '',
  setupDone: false,
  theme: 'system', // 'system' | 'light' | 'dark' | 'evening' (dark from evening to morning)
  areaColors: { home: '#c77b5a', work: '#6f86a6', personal: '#7d9a7e', shared: '#b49a6a' },
  // 0 = Sunday ... 6 = Saturday
  weekdaySchedule: { 0: 'personal', 1: 'work', 2: 'work', 3: 'work', 4: 'work', 5: 'work', 6: 'personal' },
  viewOverride: null, // { date: 'YYYY-MM-DD', view }
  palette: null,
  limeDay: null,
  limeHello: false,
  yearCardHidden: null,
  morningStart: '06:00',
  eveningStart: '17:00',
  // End-of-Day: { closedOn: 'YYYY-MM-DD', priorities: { for: 'YYYY-MM-DD', ids: [taskId] } }
  dayClose: null,
  weeklyReviewedOn: null,
  // Decide for me: your own option lists, by question. Missing = the starting options.
  decisions: {},
  // The newest patch notes this person has opened (for the "New" marker).
  lastSeenVersion: null,
  // 1.2: welcome tour, birthday mode, bedtime wind-down, seasonal accent, holidays.
  tourDone: false,
  birthday: null, // 'MM-DD', optional, for birthday mode
  confettiYear: null, // confetti plays once per birthday
  bedtime: null, // 'HH:MM' or null (off)
  seasonal: true,
  hemisphere: 'north',
  holidayCountry: null, // null = guess from the device language; 'none' = off
  lastBackupAt: null,
  lastGreetingId: null,
  // Weather is off until the person turns it on. Coordinates are rounded to ~10 km.
  weather: { enabled: false, lat: null, lon: null, place: '', units: 'auto' },
  // Heads-up timing for awareness (days).
  awareness: { upcomingDays: 2, birthdayDays: 7, billDays: 5, waitingDays: 7 },
  // Self-care cards. Only shown while the app is open: a web app can't alert when closed.
  selfCare: {
    mindful: true, // a mindful moment near the top of each hour
    nudges: true, // body nudges
    startHour: 9,
    endHour: 21,
    gapMinutes: 30, // never less than 20
    kinds: { water: true, meal: true, stretch: true, outside: true, moment: true },
    wins: true, // resurface a few wins on hard or busy days
    focusSound: true,
  },
};

// Works in browsers and in tests (where there is no localStorage).
const memory = new Map();
export const storage = globalThis.localStorage ?? {
  getItem: (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: (k) => memory.delete(k),
};

export function loadPrefs() {
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? '{}');
    const out = { ...clone(DEFAULT_PREFS), ...saved };
    // People who set up before the welcome tour existed don't need it now.
    if (saved.setupDone && saved.tourDone === undefined) out.tourDone = true;
    // Settings groups added later get their new keys filled in.
    out.selfCare = { ...DEFAULT_PREFS.selfCare, ...saved.selfCare, kinds: { ...DEFAULT_PREFS.selfCare.kinds, ...saved.selfCare?.kinds } };
    return out;
  } catch {
    return clone(DEFAULT_PREFS);
  }
}

export function savePrefs(p) {
  storage.setItem(KEY, JSON.stringify(p));
}
