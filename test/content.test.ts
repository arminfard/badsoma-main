import { describe, expect, it } from 'vitest';
import { isPast, type Show, sortShows, today } from '../shared/content';

const show = (id: string, date: string): Show => ({ id, date, venue: '', city: '' });

describe('shows', () => {
  it('uses the date in Los Angeles, not UTC', () => {
    expect(today(new Date('2026-11-27T05:00:00Z'))).toBe('2026-11-26');
  });

  it('is still upcoming on the day itself', () => {
    expect(isPast(show('a', '2026-11-26'), '2026-11-26')).toBe(false);
    expect(isPast(show('a', '2026-11-26'), '2026-11-27')).toBe(true);
  });

  it('lists upcoming soonest first, then past most recent first', () => {
    const list = ['2026-01-01', '2026-09-01', '2026-03-01', '2026-07-01'].map((d) => show(d, d));
    expect(sortShows(list, '2026-06-01').map((s) => s.id)).toEqual([
      '2026-07-01',
      '2026-09-01',
      '2026-03-01',
      '2026-01-01',
    ]);
  });
});
