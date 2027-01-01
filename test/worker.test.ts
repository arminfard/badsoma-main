import { SELF } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shows } from '../shared/content';

// Each test posts from its own address so the rate limit never carries over.
let visitor = 0;
const post = (path: string, fields?: Record<string, string>, headers = {}) => {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields ?? {})) body.set(name, value);
  return SELF.fetch(`https://badsoma.com${path}`, {
    method: 'POST',
    headers: { 'CF-Connecting-IP': `192.0.2.${++visitor}`, ...headers },
    body,
  });
};

/** Stands in for Mailchimp, answering each call in turn. */
const mailchimp = (...replies: [number, object][]) => {
  const spy = vi.spyOn(globalThis, 'fetch');
  // Build each response inside the call: Workers can't share one between requests.
  for (const [status, body] of replies) spy.mockImplementationOnce(async () => Response.json(body, { status }));
  return spy;
};
const sent = (spy: ReturnType<typeof mailchimp>, call: number) =>
  JSON.parse(String(spy.mock.calls[call]?.[1]?.body));

afterEach(() => vi.restoreAllMocks());

describe('newsletter', () => {
  it('asks Mailchimp to send a confirmation email', async () => {
    const spy = mailchimp([200, { status: 'pending' }]);
    const response = await post('/api/newsletter', { email: ' Fan@Example.com ' });
    expect(response.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(1);
    // md5("fan@example.com")
    expect(String(spy.mock.calls[0]?.[0])).toBe(
      'https://us21.api.mailchimp.com/3.0/lists/audience/members/b0215f672117e282a7b3bbcbb8157ba1?skip_merge_validation=true',
    );
    expect(sent(spy, 0)).toEqual({ email_address: 'Fan@Example.com', status_if_new: 'pending' });
  });

  it('lets someone who left come back', async () => {
    const spy = mailchimp([200, { status: 'unsubscribed' }], [200, { status: 'pending' }]);
    expect((await post('/api/newsletter', { email: 'fan@example.com' })).status).toBe(200);
    expect(sent(spy, 1).status).toBe('pending');
  });

  it('answers the same for new and existing subscribers', async () => {
    mailchimp([200, { status: 'pending' }], [200, { status: 'subscribed' }]);
    const first = await post('/api/newsletter', { email: 'new@example.com' });
    const second = await post('/api/newsletter', { email: 'old@example.com' });
    expect([first.status, second.status]).toEqual([200, 200]);
    expect(await first.json()).toEqual(await second.json());
  });

  it('never calls Mailchimp for bad addresses or bots', async () => {
    const spy = mailchimp();
    expect((await post('/api/newsletter', { email: 'nope' })).status).toBe(400);
    expect((await post('/api/newsletter', {})).status).toBe(400);
    expect((await post('/api/newsletter', { email: 'a@b.co', website: 'x' })).status).toBe(200);
    expect(spy).not.toHaveBeenCalled();
  });

  it('tells a rejected address apart from an outage', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mailchimp([400, { title: 'Invalid Resource' }], [401, { title: 'API Key Invalid' }]);
    expect((await post('/api/newsletter', { email: 'fake@example.com' })).status).toBe(400);
    expect((await post('/api/newsletter', { email: 'real@example.com' })).status).toBe(503);
  });

  it('rejects other sites and floods', async () => {
    mailchimp();
    const foreign = { Origin: 'https://evil.example' };
    expect((await post('/api/newsletter', { email: 'a@b.co' }, foreign)).status).toBe(403);
    const same = { 'CF-Connecting-IP': '198.51.100.7' };
    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await post('/api/newsletter', {}, same)).status);
    expect(statuses.at(0)).toBe(400);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('I was there', () => {
  const id = shows[0]!.id;

  it('counts presses and reports them', async () => {
    const before = (await (await SELF.fetch('https://badsoma.com/api/attendance')).json()) as Record<string, number>;
    await post(`/api/attendance/${id}`);
    const response = await post(`/api/attendance/${id}`);
    expect(await response.json()).toEqual({ count: (before[id] ?? 0) + 2 });
  });

  it('ignores shows that are not listed', async () => {
    expect((await post('/api/attendance/made-up')).status).toBe(404);
  });
});

describe('addresses', () => {
  const visit = (url: string) => SELF.fetch(url, { redirect: 'manual', headers: { Accept: 'text/html' } });

  it('sends www to the bare domain', async () => {
    const response = await visit('https://www.badsoma.com/?utm_source=x');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('https://badsoma.com/?utm_source=x');
  });

  it('keeps links to the old site working', async () => {
    expect((await visit('https://badsoma.com/shows')).headers.get('Location')).toBe('https://badsoma.com/#shows');
    expect((await visit('https://badsoma.com/about/')).headers.get('Location')).toBe('https://badsoma.com/');
  });

  it('answers unknown addresses with a 404 page', async () => {
    const response = await visit('https://badsoma.com/nope');
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('Go to badsoma.com');
  });
});
