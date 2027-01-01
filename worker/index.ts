import { isPast, shows, today } from '../shared/content';
import { Attendance } from './attendance';
import { subscribe } from './newsletter';

export { Attendance };

export interface Env {
  ASSETS: Fetcher;
  ATTENDANCE: DurableObjectNamespace<Attendance>;
  LIMITER: RateLimit;
  MAILCHIMP_API_KEY?: string;
  MAILCHIMP_AUDIENCE_ID?: string;
}

// Pages that existed on the Squarespace site, so old links keep working.
const MOVED: Record<string, string> = {
  '/home': '/',
  '/about': '/',
  '/shows': '/#shows',
  '/contact': '/#contact',
};

// YouTube refuses to play embeds that arrive without a referrer, so don't tighten Referrer-Policy.
const PAGE_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    'frame-src https://bandcamp.com https://www.youtube-nocookie.com',
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
};

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === 'www.badsoma.com') {
      url.hostname = 'badsoma.com';
      return Response.redirect(url.href, 301);
    }

    if (url.pathname.startsWith('/api/')) return api(request, env, url);

    const moved = MOVED[url.pathname.replace(/\/$/, '')];
    if (moved) return Response.redirect(new URL(moved, url).href, 301);

    if (url.pathname !== '/') return message(request, 404, "There's nothing at this address.");

    const page = await env.ASSETS.fetch(request);
    const response = new Response(page.body, page);
    for (const [name, value] of Object.entries(PAGE_HEADERS)) response.headers.set(name, value);
    // Keep the staging address out of search results.
    if (url.hostname.endsWith('.workers.dev')) response.headers.set('X-Robots-Tag', 'noindex');
    return response;
  },
} satisfies ExportedHandler<Env>;

async function api(request: Request, env: Env, url: URL): Promise<Response> {
  const attendance = env.ATTENDANCE.get(env.ATTENDANCE.idFromName('all'));

  if (url.pathname === '/api/attendance' && request.method === 'GET') {
    return Response.json(await attendance.counts(), { headers: { 'Cache-Control': 'no-store' } });
  }

  if (request.method !== 'POST') return message(request, 404, 'Not found.');

  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return message(request, 403, 'Wrong origin.');

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const { success } = await env.LIMITER.limit({ key: `${url.pathname}:${ip}` });
  if (!success) return message(request, 429, 'Too many tries. Wait a minute, then go again.');

  if (url.pathname === '/api/newsletter') {
    const form = await request.formData().catch(() => null);
    if (!form) return message(request, 400, 'That request was malformed.');
    const result = await subscribe(form, env);
    return message(request, result.status, result.message);
  }

  const showId = url.pathname.match(/^\/api\/attendance\/([\w-]+)$/)?.[1];
  const show = shows.find((s) => s.id === showId);
  if (show && isPast(show, today())) {
    return Response.json({ count: await attendance.add(show.id) });
  }

  return message(request, 404, 'Not found.');
}

/** JSON for the page's own requests, a bare page for anyone who lands here in a browser. */
function message(request: Request, status: number, text: string): Response {
  if (!request.headers.get('Accept')?.includes('text/html')) {
    return Response.json({ message: text }, { status });
  }
  return new Response(
    `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>badsoma</title>` +
      `<body bgcolor="#000" text="#fff" link="#fff" vlink="#fff"><pre>${text}\n\n<a href="/">Go to badsoma.com</a></pre>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}
