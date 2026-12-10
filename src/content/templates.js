// Built-in message templates. {curly words} are blanks to fill in.
// They can be edited; your version is saved on your device.
export const BUILTIN_TEMPLATES = [
  { builtinId: 'thanks', name: 'Thank you', subject: 'Thank you',
    body: 'Hi {name},\n\nThank you so much for {what}. It really meant a lot, and {why}.\n\nThanks again,\n{me}' },
  { builtinId: 'late', name: 'Running late', subject: 'Running a little late',
    body: "Hi {name}, so sorry, I'm running about {minutes} minutes late. I'll be there as soon as I can!" },
  { builtinId: 'reschedule', name: 'Reschedule', subject: 'Could we move our {thing}?',
    body: "Hi {name},\n\nI'm really sorry, but something's come up and I can't make our {thing} on {day}. Would {new time} work for you instead?\n\nThanks for understanding,\n{me}" },
  { builtinId: 'checkin', name: 'Check in on a friend', subject: 'Thinking of you',
    body: "Hey {name}, I was just thinking about you. How are you doing, really? No need to reply fast, I just wanted you to know I'm here." },
  { builtinId: 'congrats', name: 'Congratulations', subject: 'Congratulations!',
    body: 'Congratulations on {news}, {name}! You worked so hard for this and it shows. So happy for you.' },
  { builtinId: 'no', name: 'A polite no', subject: 'Re: {thing}',
    body: "Hi {name},\n\nThank you for thinking of me for {thing}. I'm not able to take it on right now, but I really appreciate you asking.\n\nBest,\n{me}" },
  { builtinId: 'birthday', name: 'Happy birthday', subject: 'Happy birthday!',
    body: 'Happy birthday, {name}! I hope today is full of {something} and that this year is a really good one.' },
];

/** The blanks in a template, in order, without repeats: "Hi {name}" -> ["name"]. */
export const blanksIn = (...texts) => [...new Set(texts.join('\n').match(/\{([^{}\n]{1,30})\}/g)?.map((m) => m.slice(1, -1)) ?? [])];

/** Fill blanks; empty ones stay as {blank} so you can see what's missing. */
export const fillTemplate = (text, values) =>
  text.replace(/\{([^{}\n]{1,30})\}/g, (m, k) => (values[k]?.trim() ? values[k].trim() : m));
