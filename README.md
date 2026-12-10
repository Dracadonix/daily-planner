# Daily Planner

**A calm daily companion: part planner, part memory keeper, part gentle encouragement.**

[**Open the app →**](https://dracadonix.github.io/daily-planner/)

<p>
  <img src="docs/today.png" alt="The Today screen: pinned note, greeting, a little perspective, and what's next" width="300">
  &nbsp;
  <img src="docs/heads-ups.png" alt="Heads-ups: an overdue task, a coffee date, a birthday and an umbrella day" width="300">
</p>

## What it does

- **Today at a glance.** A pinned note, a greeting (with special-day hellos, a daily "you showed up" line, and a quote about patience you can tap for another), a calm message to start the day, what's next, and today's schedule.
- **Gentle heads-ups.** Overdue tasks, follow-ups, double bookings, birthdays, bills and unusual days tomorrow, sorted into *Needs attention*, *Coming up*, *Waiting on* and *Looking ahead*. Each can be snoozed, dismissed or marked handled. The app only suggests: it never changes your plans for you.
- **Tasks (Circle back).** Today, Waiting on someone, and Later. Due dates, follow-ups, priority, and repeating tasks (daily, weekly, monthly) that move to their next date when you tick them off. Nothing is ever deleted for you.
- **Calendar, People and Bills.** Plans, trips and holidays day by day, with .ics import and export (Google, Apple, Outlook) and an optional "add to my phone's calendar" after saving; birthdays, gift ideas and "talked today"; bills and yearly renewals with a "mark paid" button. No bank connections.
- **Care.** A one-tap mood check with a gentle weekly view, a Wins Jar you can shake, one good thing a day, a daily journal prompt, and a focus timer. Gentle reminders (mindful moments, water, a real meal, stretching, fresh air) show on Today, one at a time, while the app is open.
- **Your morning, your evening.** Choose when your morning and evening start. The greeting follows your times, and evening mode lasts until your next morning.
- **End of day and evening.** A short reset (set thoughts down, look over what's left, pick tomorrow's top three, close the day). After your evening time the day folds under "✓ Done for today" and *Your evening* appears with cozy, social and just-for-you ideas. Tomorrow's top three show first in the morning.
- **Tools.** Lists and notes (share any as text), a weekly meal plan that builds a grocery list, kindly tracked habits (no streaks), fill-in-the-blank message templates (copy or open in Mail; the app never sends), a "Decide for me" picker, and a get-together planner you can share.
- **Weekly review.** On Sundays, a look back (done, wins, moods) and ahead (plans, birthdays, bills), with two optional questions.
- **Year in review.** A cozy recap of your wins, moods by month, things done, trips, habits and favourite messages. It's always under *Your year*, and offered on Today from mid-December to early January.
- **A little perspective.** 166 short messages in eight categories, from encouragement and humor to philosophy and Japanese and Chinese proverbs. Favorite the ones you like.
- **Home, Work and Personal.** Switch views to see just one part of life. Each has its own color.
- **Weather where you are** (optional). Today's forecast and an umbrella nudge, for your location or a city you choose.
- **Special days.** Public holidays for 24 countries (worked out offline, with your country guessed from your time zone), countdowns to events you care about, and a little celebration on your birthday.
- **Calm touches.** Five colour themes (Sage, Sea, Lavender, Rose, Clay) in light, dark or "dark in the evening", a seasonal accent colour, an optional bedtime wind-down card, and a short welcome tour.
- **Quick capture.** Jot something down in one tap and sort it later. On phones that support it, press and hold the app icon for Quick capture, Tasks, Calendar and Care.
- **Backups.** Save everything to a single file and restore it any time.
- **Works offline** and installs like an app.

## Install it on your phone

1. Open **[dracadonix.github.io/daily-planner](https://dracadonix.github.io/daily-planner/)**.
2. **iPhone:** tap Share, then **Add to Home Screen**. **Android:** tap the menu, then **Install app**.
3. Type your name, pick when your morning and evening start, and that's it.

It works on iPhone, iPad and Android, in any language or time zone, including older phones back to about iOS 14.

## Privacy

- Everything you add stays **on your device only**. There are no accounts, servers, tracking or analytics.
- Weather is off until you turn it on. When it's on, only a rough location (about 10 km) is sent to the free [Open-Meteo](https://open-meteo.com/en/terms) service.
- Reminders only show while the app is open, so use a phone alarm for anything important.
- Moving to a new phone? Export a backup in Settings and restore it there.

See [CHANGELOG.md](CHANGELOG.md) for patch notes (also in the app under *What's new*).

## Roadmap

| | Milestone | Status |
| --- | --- | --- |
| ✅ | **Foundation:** Today screen, areas, A Little Perspective, backups, offline | Live |
| ✅ | **Gentle Awareness:** heads-ups, bell, Next up, weather | Live |
| ✅ | **Tools and self-care:** tasks, calendar, people, bills, repeating tasks, Wins Jar, mood, journal prompts, focus timer, nudges, end of day, evening mode, weekly review, lists, meals, habits, templates, decide for me, plan with friends, calendar import/export | Live (v1.1) |
| ✅ | **Special days and calm touches:** public holidays, birthday mode, countdowns, seasonal accent, bedtime wind-down, welcome tour, home-screen shortcuts, accessibility pass | Live (v1.2) |
| ✅ | **Works everywhere:** older phones, iPad fixes, morning start time, a friendly message instead of a blank page | Live (v1.2.2) |
| ✅ | **Around the world:** holidays for 24 countries, calm colour themes | Live (v1.3) |
| ✅ | **Your year:** year in review, special-day greetings, daily "you showed up", dark in the evening | Live (v1.4.2) |
| ⏳ | **Real-device testing** on more phones | In progress |

---

## For developers

<details>
<summary><strong>Run it locally</strong></summary>

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install        # once
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run test:e2e   # browser tests against the production build
npm run build      # production files in dist/
```

Browser tests use Playwright's Chromium (`npx playwright install chromium`), or an installed Chrome via `CHROMIUM_PATH=/path/to/chrome npm run test:e2e`.

</details>

<details>
<summary><strong>Publish a new version</strong></summary>

Go to **Actions → Deploy to GitHub Pages → Run workflow**. It runs the tests, builds the app and pushes the result to the `gh-pages` branch. It only runs when started by hand.

**One-time setup:** in **Settings → Pages**, set the source to *Deploy from a branch*, branch **`gh-pages`**, folder **`/ (root)`**. If it points at `main`, GitHub serves the unbuilt source files and visitors get a blank page (or the "couldn't start" message).

When you release, bump the version in `package.json` and `src/backup/backup.js`, and add the notes to both `CHANGELOG.md` and `src/content/changelog.js` (the in-app *What's new*).

</details>

<details>
<summary><strong>How the code is organized</strong></summary>

Built with **Svelte 5 + Vite**: each screen is one readable file, and it compiles to small, plain JavaScript.

```
src/
  app/          shell, router, area views, theme, first-run setup (index.html also has a
                plain-JavaScript "couldn't start" message for when the app can't load)
  awareness/    heads-up rules (one file per kind), engine, alert memory
  backup/       export, validate, restore, safety snapshots, undo
  components/   shared UI
  content/      Perspective messages, greeting quotes, pinned note
  data/         IndexedDB, record shapes, the read/write API, area filtering, preferences
  features/     dashboard, perspective, inbox, alerts, record view, weather, settings
  styles/       design tokens, light and dark
tests/unit      Vitest
tests/e2e       Playwright
```

**One rule keeps things safe:** features never touch storage directly; everything goes through `data/repo.js`. The awareness engine gets a frozen copy of the data, so it can read everything and change nothing. The only thing it saves is what you did with each alert.

</details>

<details>
<summary><strong>Storage and migrations</strong></summary>

- **IndexedDB** holds records (`captures`, `tasks`, `events`, `people`, `bills`, `entries` for self-care, `templates`, `lists`, `habits`, `meals`, `plans`) plus `perspectiveLog`, `alertState`, `snapshots` and `meta`.
- **localStorage** holds small preferences: name, theme and colour theme, area colors, weekday default view, morning and evening times, birthday, bedtime, holiday country, seasonal accent and hemisphere, weather place and heads-up timing.
- Every record has `id`, `area` (`home`, `work`, `personal`, `shared`), `createdAt`, `updatedAt`, `deletedAt` (soft delete) and `links`.
- Switching area views only filters; it never moves or edits records. Shared items show in every view.
- `SCHEMA_VERSION` lives in `src/data/db.js`. To change the data shape, bump it, add a numbered step to `MIGRATIONS`, and add a matching step to `BACKUP_MIGRATIONS` in `backup.js` so older backup files still restore.

</details>

<details>
<summary><strong>Gentle Awareness rules</strong></summary>

| Rule | Shows when (default, adjustable in Settings) | Section |
| --- | --- | --- |
| Overdue task | due date has passed, not done | Needs attention |
| Follow-up | follow-up date is today or earlier | Needs attention |
| Double booking | two timed events overlap in the next 14 days | Needs attention |
| Upcoming event | in the next 2 days | Coming up |
| Birthday | in the next 7 days | Coming up |
| Bill | due in the next 5 days | Coming up |
| Waiting too long | a waiting-on task is 7+ days old | Waiting on |
| Check in | longer than that person's check-in interval | Waiting on |
| Unusual tomorrow | a trip, holiday, public holiday, flagged event or a start before 8 AM | Looking ahead |
| Umbrella day | 50%+ chance of rain tomorrow (weather on) | Looking ahead |

- Each alert has a stable key, so there are no duplicates.
- A dismissal holds until the record changes in a way that matters, such as a new due date.
- Snooze options are later today, tomorrow morning and next week.
- Three or more alerts of the same kind fold into one line, and the briefing shows at most 5 items.

</details>

<details>
<summary><strong>Backups</strong></summary>

- **Export** saves `daily-planner-backup-YYYY-MM-DD.json` with every record, the preferences, counts, the schema version and a SHA-256 checksum.
- **Restore** validates first (right app, known version, checksum, valid records), previews, then **merges** (newest version of each item wins) or **replaces** (you must type `REPLACE`).
- A safety snapshot is taken before every restore, and **Undo restore** puts things back.

</details>

<details>
<summary><strong>Content</strong></summary>

- `content/perspective.js` has 166 messages, each with a short note. Philosophy quotes use public-domain translations with chapter and verse, and each comes with a "Think about today" question. Proverbs show the original characters and a reading.
- `content/greetings.js` holds sourced quotes about patience with difficult people.
- `content/days.js` holds the special-day greetings and the daily "you showed up" lines.
- `data/holidays.js` works out public holidays for 24 countries from rules such as "fourth Thursday of November" and the date of Easter, so no internet is needed. Add a country by adding its rules there, plus its time zones to `ZONES` and a line to `COUNTRIES` (with a `note` if some holidays can't be worked out ahead of time). Dates that are set each year, such as Eid or Chinese New Year, are left out rather than guessed.
- `data/palettes.js` holds the colour themes. A unit test checks each one for readable contrast.
- Commonly misattributed quotes are left out on purpose. If you add a quote, cite its exact source.

</details>
