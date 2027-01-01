import { createHash } from 'node:crypto';

type Config = { MAILCHIMP_API_KEY?: string; MAILCHIMP_AUDIENCE_ID?: string };
type Result = { status: number; message: string };

// The same reply whether or not the address is already subscribed, so the form can't be used to
// find out who is on the list.
const SENT: Result = {
  status: 200,
  message: "Check your inbox and confirm. If you're already on the list, you're set.",
};
const INVALID: Result = { status: 400, message: "That address didn't work. Check it and try again." };
const DOWN: Result = {
  status: 503,
  message: "Sign-up isn't working right now. Email info@badsoma.com and we'll add you.",
};

export async function subscribe(form: FormData, config: Config): Promise<Result> {
  // Hidden field. People never see it; bots fill it in.
  if (form.get('website')) return SENT;

  const email = String(form.get('email') ?? '').trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return INVALID;

  // Mailchimp keys end in the data center that hosts the account, e.g. "...-us21".
  const dataCenter = config.MAILCHIMP_API_KEY?.match(/-([a-z]+\d+)$/)?.[1];
  if (!dataCenter || !config.MAILCHIMP_AUDIENCE_ID) {
    console.error('newsletter: MAILCHIMP_API_KEY or MAILCHIMP_AUDIENCE_ID is missing or malformed');
    return DOWN;
  }

  const hash = createHash('md5').update(email.toLowerCase()).digest('hex');
  const member =
    `https://${dataCenter}.api.mailchimp.com/3.0/lists/${config.MAILCHIMP_AUDIENCE_ID}` +
    `/members/${hash}?skip_merge_validation=true`;
  const put = (body: object) =>
    fetch(member, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${config.MAILCHIMP_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email_address: email, ...body }),
    });

  try {
    // "pending" makes Mailchimp send its confirmation email.
    let response = await put({ status_if_new: 'pending' });
    if (response.ok) {
      const { status } = await response.json<{ status: string }>();
      if (status === 'subscribed' || status === 'pending') return SENT;
      // They left before and are asking to come back.
      response = await put({ status: 'pending', status_if_new: 'pending' });
      if (response.ok) return SENT;
    }
    // Mailchimp answers 400 when it rejects the address itself.
    if (response.status === 400) return INVALID;
    console.error(`newsletter: Mailchimp answered ${response.status}`);
  } catch (error) {
    console.error('newsletter: could not reach Mailchimp', error);
  }
  return DOWN;
}
