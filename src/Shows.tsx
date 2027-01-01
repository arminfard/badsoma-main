import { useEffect, useState } from 'react';
import { isPast, type Show, shows, sortShows, today } from '../shared/content';

export function Shows() {
  // The HTML is rendered at build time, when a show may still have been upcoming. Start from
  // that same day so hydration matches, then catch up to the visitor's.
  const [on, setOn] = useState(__BUILD_DATE__);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    setOn(today());
    fetch('/api/attendance')
      .then((response) => (response.ok ? response.json() : {}))
      // A press that lands first already has the newer number.
      .then((loaded) => setCounts((current) => ({ ...loaded, ...current })))
      .catch(() => {});
  }, []);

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
            <IWasThere
              show={show}
              count={counts[show.id] ?? 0}
              onCount={(count) => setCounts((current) => ({ ...current, [show.id]: count }))}
            />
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

type Props = { show: Show; count: number; onCount: (count: number) => void };

function IWasThere({ show, count, onCount }: Props) {
  const key = `there:${show.id}`;
  const [state, setState] = useState<'idle' | 'sending' | 'there' | 'failed'>('idle');

  useEffect(() => {
    if (read(key)) setState('there');
  }, [key]);

  async function press() {
    setState('sending');
    try {
      const response = await fetch(`/api/attendance/${show.id}`, { method: 'POST' });
      if (!response.ok) throw new Error(String(response.status));
      onCount((await response.json()).count);
      write(key);
      setState('there');
    } catch {
      setState('failed');
    }
  }

  const there = state === 'there';
  return (
    <div className="there">
      <button
        className="button"
        aria-pressed={there}
        disabled={state === 'sending'}
        onClick={() => !there && press()}
      >
        {there ? 'You were there' : 'I was there'}
      </button>
      <p role="status">
        {state === 'failed'
          ? "That didn't save. Try again."
          : count > 0 && `${count} ${count === 1 ? 'person' : 'people'} so far`}
      </p>
    </div>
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
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string) {
  try {
    localStorage.setItem(key, '1');
  } catch {}
}
