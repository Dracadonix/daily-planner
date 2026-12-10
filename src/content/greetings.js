// Short reminders about patience and grace toward difficult people.
// Shown under the greeting, a different one each time the app opens.
// Sources use public-domain translations: Marcus Aurelius (George Long),
// Epictetus (T. W. Higginson), Seneca (Aubrey Stewart), Confucius (James Legge,
// using Legge's chapter numbers), Laozi (James Legge), Proverbs (King James Version).
// Every text was checked word for word against those translations (December 2026).

export const GREETING_QUOTES = [
  {
    id: 'g-marcus-2-1',
    text: 'Begin the morning by saying to thyself, I shall meet with the busy-body, the ungrateful, arrogant, deceitful, envious, unsocial. All these things happen to them by reason of their ignorance of what is good and evil.',
    source: 'Marcus Aurelius, Meditations 2.1',
  },
  {
    id: 'g-marcus-8-59',
    text: 'Men exist for the sake of one another. Teach them then or bear with them.',
    source: 'Marcus Aurelius, Meditations 8.59',
  },
  {
    id: 'g-marcus-6-6',
    text: 'The best way of avenging thyself is not to become like the wrong doer.',
    source: 'Marcus Aurelius, Meditations 6.6',
  },
  {
    id: 'g-marcus-11-18',
    text: 'Consider how much more pain is brought on us by the anger and vexation caused by such acts than by the acts themselves.',
    source: 'Marcus Aurelius, Meditations 11.18',
  },
  {
    id: 'g-marcus-10-4',
    text: 'If a man is mistaken, instruct him kindly and show him his error.',
    source: 'Marcus Aurelius, Meditations 10.4',
  },
  {
    id: 'g-epictetus-42',
    text: 'When any person does ill by you, or speaks ill of you, remember that he acts or speaks from an impression … it is not possible that he should follow what appears right to you, but only what appears so to himself.',
    source: 'Epictetus, Enchiridion 42',
  },
  {
    id: 'g-epictetus-20',
    text: 'Remember that it is not he who gives abuse or blows, who affronts, but the view we take of these things as insulting.',
    source: 'Epictetus, Enchiridion 20',
  },
  {
    id: 'g-seneca-delay',
    text: 'The greatest remedy for anger is delay.',
    source: 'Seneca, On Anger, Book 2, chapter 29',
  },
  {
    id: 'g-seneca-benefit',
    text: 'Wherever there is a human being, there is an opportunity for a benefit.',
    source: 'Seneca, On the Happy Life 24',
  },
  {
    id: 'g-confucius-15-23',
    text: 'What you do not want done to yourself, do not do to others.',
    source: 'Confucius, Analects 15.23',
  },
  {
    id: 'g-confucius-4-17',
    text: 'When we see men of worth, we should think of equalling them; when we see men of a contrary character, we should turn inwards and examine ourselves.',
    source: 'Confucius, Analects 4.17',
  },
  {
    id: 'g-confucius-15-14',
    text: 'He who requires much from himself and little from others, will keep himself from being the object of resentment.',
    source: 'Confucius, Analects 15.14',
  },
  {
    id: 'g-marcus-7-22',
    text: 'It is peculiar to man to love even those who do wrong.',
    source: 'Marcus Aurelius, Meditations 7.22',
  },
  {
    id: 'g-marcus-7-26',
    text: 'When a man has done thee any wrong, immediately consider with what opinion about good or evil he has done wrong.',
    source: 'Marcus Aurelius, Meditations 7.26',
  },
  {
    id: 'g-marcus-9-42',
    text: "When thou art offended with any man's shameless conduct, immediately ask thyself, Is it possible, then, that shameless men should not be in the world? It is not possible.",
    source: 'Marcus Aurelius, Meditations 9.42',
  },
  {
    id: 'g-confucius-1-16',
    text: "I will not be afflicted at men's not knowing me; I will be afflicted that I do not know men.",
    source: 'Confucius, Analects 1.16',
  },
  {
    id: 'g-confucius-15-20',
    text: 'What the superior man seeks, is in himself. What the mean man seeks, is in others.',
    source: 'Confucius, Analects 15.20',
  },
  {
    id: 'g-laozi-63',
    text: 'Recompense injury with kindness.',
    source: 'Laozi, Tao Te Ching 63',
  },
  {
    id: 'g-proverbs-15-1',
    text: 'A soft answer turneth away wrath: but grievous words stir up anger.',
    source: 'Proverbs 15:1',
  },
  {
    id: 'g-proverbs-19-11',
    text: 'The discretion of a man deferreth his anger; and it is his glory to pass over a transgression.',
    source: 'Proverbs 19:11',
  },
];

/** Pick a quote, never the same one twice in a row. */
export function pickGreetingQuote(lastId, rng = Math.random) {
  const pool = GREETING_QUOTES.filter((q) => q.id !== lastId);
  return pool[Math.floor(rng() * pool.length)];
}
