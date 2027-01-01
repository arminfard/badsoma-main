// Everything the band is likely to edit lives in this file.

export type Show = {
  /** Permanent. Browsers remember "I was there" under it, so never change or reuse one. */
  id: string;
  /** YYYY-MM-DD, local to the venue. */
  date: string;
  venue: string;
  city: string;
  /** Ticket link, used while the show is still upcoming. */
  tickets?: string;
};

export const shows: Show[] = [
  {
    id: 'the-smell-2026-11',
    date: '2026-11-28',
    venue: 'The Smell',
    city: 'Los Angeles',
  },
];

export const ep = {
  title: 'badsoma',
  player:
    'https://bandcamp.com/EmbeddedPlayer/album=3429866438/size=large/bgcol=ffffff/linkcol=000000/transparent=true/',
};

export const video = { id: 'wGjBgmTX1iE', title: 'Coffee Pot' };

export const streaming = [
  { name: 'Apple Music', url: 'https://music.apple.com/us/artist/badsoma/1573197090' },
  { name: 'Spotify', url: 'https://open.spotify.com/artist/449mtrP6n550JPy5IA1Utw' },
];

export const bio =
  'badsoma is a collaborative indie rock band from Los Angeles. Their self-titled EP, supported by TigerBomb, debuted at #114 on the NACC Top 200.';

export const contact = {
  email: 'info@badsoma.com',
  instagram: { handle: '@badsomamusic', url: 'https://www.instagram.com/badsomamusic' },
};

/** Today's date where the band plays, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
}

/** A show counts as past from the morning after it. */
export function isPast(show: Show, on: string): boolean {
  return show.date < on;
}

/** Upcoming shows soonest first, then past shows most recent first. */
export function sortShows(list: Show[], on: string): Show[] {
  const upcoming = list.filter((s) => !isPast(s, on)).sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter((s) => isPast(s, on)).sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...past];
}
