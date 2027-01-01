import { useEffect, useState } from 'react';
import { isPast, type Show, shows, sortShows, today } from '../shared/content';

export function Shows() {
  // The HTML is rendered at build time, when a show may still have been upcoming. Start from
  // that same day so hydration matches, then catch up to the visitor's.
  const [on, setOn] = useState(__BUILD_DATE__);

  useEffect(() => setOn(today()), []);

  return (
    <ul className="shows">
      {sortShows(shows, on).map((show) => (
        <li key={show.id}>
          <time dateTime={show.date}>{formatDate(show.date)}</time>
          <p>
            {show.venue}
            <br />
            {show.city}
          </p>
          {isPast(show, on) ? (
            <IWasThere show={show} />
          ) : (
            show.tickets && (
              <a className="button" href={show.tickets}>
                Tickets
              </a>
            )
          )}
        </li>
      ))}
    </ul>
  );
}

/** A toggle that only this visitor's browser remembers. */
function IWasThere({ show }: { show: Show }) {
  const key = `there:${show.id}`;
  const [there, setThere] = useState(false);

  useEffect(() => setThere(read(key)), [key]);

  return (
    <button
      className="button"
      aria-pressed={there}
      onClick={() => {
        setThere(!there);
        write(key, !there);
      }}
    >
      I was there
    </button>
  );
}

const formatDate = (date: string) =>
  new Date(`${date}T00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

// Storage throws when the visitor has blocked it. The button still works, it just forgets.
function read(key: string) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}
function write(key: string, there: boolean) {
  try {
    if (there) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {}
}
