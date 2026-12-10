// Words for the self-care features. Short, kind, and never bossy.

export const MOODS = [
  { value: 1, emoji: '🌧️', label: 'Rough' },
  { value: 2, emoji: '☁️', label: 'Low' },
  { value: 3, emoji: '⛅', label: 'Okay' },
  { value: 4, emoji: '🌤️', label: 'Good' },
  { value: 5, emoji: '☀️', label: 'Great' },
];

// Mindful moments: shown near the top of the hour, during the hours you choose.
export const MINDFUL = [
  'Three slow breaths. In through the nose, out through the mouth.',
  'Drop your shoulders. They were probably up near your ears.',
  'Look out a window for a moment. Find something far away.',
  'Unclench your jaw. Let your tongue rest.',
  'Notice five things you can see right now.',
  'Put both feet flat on the floor. Feel the ground hold you up.',
  'Roll your neck slowly, one way and then the other.',
  'Close your eyes for ten seconds. That is the whole task.',
  'Breathe in for four, hold for four, out for six.',
  'Notice one sound you had tuned out.',
  'Soften your eyes and your forehead.',
  'Put a hand on your chest and take one slow breath.',
  'Stretch your fingers wide, then let them go loose.',
  'Ask yourself: what do I need right now?',
  'Sit back in your chair. Let it do the work.',
];

// Body nudges. `every` is the minimum minutes before the same nudge comes back.
// `from`/`to` limit it to part of the day (minutes after midnight).
export const NUDGES = {
  water: {
    label: 'Water', every: 120,
    lines: ['A glass of water would be lovely right about now.', 'Water check. A few sips count.', 'Your future self says thanks for the water.'],
  },
  meal: {
    label: 'A real meal', every: 240, windows: [[11 * 60 + 30, 14 * 60], [17 * 60 + 30, 20 * 60]],
    lines: ['Have you eaten something real? Not just coffee?', 'Meal time. Something warm, if you can.', 'Food is fuel and also a nice break. Go eat.'],
  },
  stretch: {
    label: 'Stretch', every: 90,
    lines: ['Stand up and stretch for thirty seconds.', 'Reach for the ceiling, then let your arms drop.', 'Your back would like a little stretch.'],
  },
  outside: {
    label: 'Step outside', every: 300, from: 10 * 60, to: 17 * 60,
    lines: ['A few minutes of fresh air, if you can.', 'Step outside and look at the sky for a minute.', 'A short walk, even around the block, resets a lot.'],
  },
  moment: {
    label: 'A moment for yourself', every: 24 * 60, from: 14 * 60,
    lines: ['Take a moment for yourself. Nothing productive. Just you.', 'You have been busy. Take five minutes that are only yours.'],
  },
};

// One prompt per day, the same all day. "Another prompt" moves to the next one.
export const JOURNAL_PROMPTS = [
  'What made you smile today, even a little?',
  'What is one thing you handled better than you expected?',
  'Who made your day easier recently?',
  'What are you looking forward to this week?',
  'What would you like to let go of tonight?',
  'What is something small you are proud of?',
  'What did you learn today?',
  'What felt heavy today, and what helped carry it?',
  'Describe a good moment from today in three words.',
  'What is something you are curious about lately?',
  'What would make tomorrow ten percent easier?',
  'What is a kind thing someone said to you recently?',
  'What is one thing you would tell yourself from a year ago?',
  'Where did you feel most like yourself today?',
  'What could you say no to, so you can say yes to something better?',
  'What is a comfort you could give yourself this week?',
  'What is a place that always calms you down?',
  'What is a small thing you are grateful for that you usually overlook?',
  'What did your body need today? Did it get it?',
  'What is a song that matches your mood right now?',
  'What is something you are waiting for, and how are you doing with the waiting?',
  'Who would you like to check in on?',
  'What is one thing you did today just for fun?',
  'What is a worry you can put down for tonight?',
  'What is something you are getting better at?',
  'If today had a title, what would it be?',
  'What is a moment you want to remember from this week?',
  'What did you do today that was kind?',
  'What drained you today, and what filled you back up?',
  'What would a perfect lazy Sunday look like?',
  'What is one thing you want to do more of?',
  'What surprised you today?',
  'What is a habit that has been good for you?',
  'What is a memory that still makes you laugh?',
  'What is something you are allowed to stop worrying about?',
  'What do you appreciate about where you live?',
  'What is one thing you would like to try this month?',
  'How did you take care of yourself today?',
  'What is enough, today?',
  'What are three things that went right?',
];

export const promptFor = (ymd, offset = 0) => {
  const n = Number(ymd.replaceAll('-', '')) % 9973;
  return JOURNAL_PROMPTS[(n + offset) % JOURNAL_PROMPTS.length];
};
