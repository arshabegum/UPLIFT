import { Types } from 'mongoose';
import { DailyMotivation } from '../models/DailyMotivation';
import { getLocalDateKey } from '../utils/dateUtils';

const MOTIVATIONAL_QUOTES: Array<{ quote: string; author: string }> = [
  {
    quote: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
  },
  {
    quote: 'Live as if you were to die tomorrow. Learn as if you were to live forever.',
    author: 'Mahatma Gandhi',
  },
  {
    quote: 'The expert in anything was once a beginner.',
    author: 'Helen Hayes',
  },
  {
    quote: 'Continuous improvement is better than delayed perfection.',
    author: 'Mark Twain',
  },
  {
    quote: 'Do not wait to strike till the iron is hot; make it hot by striking.',
    author: 'William Butler Yeats',
  },
  {
    quote: 'Quality is not an act, it is a habit.',
    author: 'Aristotle',
  },
  {
    quote: 'The only way to do great work is to love what you do.',
    author: 'Steve Jobs',
  },
  {
    quote: 'An investment in knowledge pays the best interest.',
    author: 'Benjamin Franklin',
  },
  {
    quote: 'Small daily improvements over time lead to stunning results.',
    author: 'Robin Sharma',
  },
  {
    quote: 'What we learn with pleasure we never forget.',
    author: 'Alfred Mercier',
  },
  {
    quote: 'Focus on being productive instead of busy.',
    author: 'Tim Ferriss',
  },
  {
    quote: 'Growth begins at the end of your comfort zone.',
    author: 'Roy T. Bennett',
  },
  {
    quote: 'Simplicity is prerequisite for reliability.',
    author: 'Edsger W. Dijkstra',
  },
  {
    quote: 'Consistency compounds faster than intensity.',
    author: 'Shane Parrish',
  },
];

export async function getDailyMotivationForEmployee(
  employeeId: Types.ObjectId,
  date: Date = new Date()
) {
  const dateKey = getLocalDateKey(date);

  const existing = await DailyMotivation.findOne({ employeeId, dateKey });
  if (existing) {
    return existing;
  }

  // Deterministic yet personalized per-employee + per-day index, avoiding yesterday's quote
  const seedInput = `${employeeId.toString()}:${dateKey}`;
  let hash = 0;
  for (let i = 0; i < seedInput.length; i++) {
    hash = (hash * 31 + seedInput.charCodeAt(i)) >>> 0;
  }

  let selected = MOTIVATIONAL_QUOTES[hash % MOTIVATIONAL_QUOTES.length];

  const latestPrev = await DailyMotivation.findOne({ employeeId }).sort({ dateKey: -1 });
  if (latestPrev && latestPrev.quote === selected.quote) {
    selected = MOTIVATIONAL_QUOTES[(hash + 1) % MOTIVATIONAL_QUOTES.length];
  }

  const created = await DailyMotivation.create({
    employeeId,
    dateKey,
    quote: selected.quote,
    author: selected.author,
  });

  return created;
}
