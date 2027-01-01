import { type FormEvent, useState } from 'react';

export function Mail() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState('sending');
    setMessage('');
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      setMessage((await response.json()).message);
      setState(response.ok ? 'sent' : 'failed');
      if (response.ok) form.reset();
    } catch {
      setMessage("That didn't go through. Check your connection and try again.");
      setState('failed');
    }
  }

  return (
    <form className="mail" action="/api/newsletter" method="post" onSubmit={submit}>
      <p>One email a month from the band.</p>
      <label htmlFor="email">Email address</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        maxLength={254}
        autoComplete="email"
        spellCheck={false}
        aria-describedby="mail-status"
      />
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="button" disabled={state === 'sending'}>
        {state === 'sending' ? 'Signing up...' : 'Sign up'}
      </button>
      <p id="mail-status" role="status">
        {message}
      </p>
    </form>
  );
}
