# badsoma.com

The band's one-page site. React and TypeScript, rendered to static HTML at build time and served by a
small Cloudflare Worker that also handles newsletter sign-ups.

## Everyday changes

**Shows, links, the bio, the EP, the video:** edit `shared/content.ts`. A show turns from "Tickets" to
"I was there" by itself the day after it happens. Never change or reuse a show's `id`;
visitors' browsers remember the button under it.

**Images:** replace the originals in `art/`, run `npm run images`, and commit what changes. The name
in the link preview and favicon is a text bitmap in `art/wordmark.txt`. Section icons are in `src/Icon.tsx`.

**Publishing:** merge to `main`. Cloudflare runs the type check, tests, and build, then deploys if they pass.
GitHub Actions runs the same checks on pull requests.

## Running it locally

Needs Node 22.19 or newer.

```sh
npm ci
npm run build     # once, so the Worker has files to serve
npm run dev       # page with live reload; the Worker runs alongside it
npm run preview   # the built site at localhost:8787, as Cloudflare serves it
npm test
```

To add or update dependencies use npm 11 (`npx npm@11 install ...`). npm 10 crashes on Vitest's peer
dependencies. `npm ci` works with either.

## First-time setup

### Cloudflare

Cloudflare builds straight from GitHub, so there are no tokens to create.

1. In the Cloudflare dashboard, open **Workers & Pages > Create application > GitHub**. Sign in to GitHub
   and give Cloudflare access to this repository only.
2. Choose the repository and use these settings:

   | Setting           | Value                                                |
   | ----------------- | ---------------------------------------------------- |
   | Worker name       | `badsoma` (must match `name` in `wrangler.jsonc`)    |
   | Production branch | `main`                                               |
   | Build command     | `npm run typecheck && npm test && npm run build`     |
   | Deploy command    | `npx wrangler deploy`                                |
   | Root directory    | leave as is                                          |

3. Select **Save and Deploy**. The site comes up at `badsoma.<your-subdomain>.workers.dev`, hidden from
   search engines. Nothing about badsoma.com changes.
4. Under **Settings > Build > Branch control**, turn off **Enable Preview Builds**, unless you want a test
   address for every branch. Previews have their own settings and don't get the Mailchimp secrets.

### Mailchimp

1. Create an API key under **Account & billing > Extras > API keys**.
2. Find the audience ID under **Audience > Settings > Audience name and defaults**.
3. In Cloudflare, open the `badsoma` Worker's **Settings > Variables and Secrets** and add both with the
   type **Secret**. They stay there across deploys. Don't use the build variables; the site can't see those.
   - `MAILCHIMP_API_KEY`
   - `MAILCHIMP_AUDIENCE_ID`
4. Sign up on the site with a real address and check that it reaches Mailchimp.

New sign-ups are added as "pending", and Mailchimp emails them a link to confirm. To try this locally, copy
`.dev.vars.example` to `.dev.vars`, fill it in, and run `npm run preview`.

## Switching the domain

Do this only once the `workers.dev` site looks right and a test sign-up has arrived in Mailchimp.

1. In Cloudflare, open **badsoma.com > DNS > Records** and export the records as a backup.
2. In `wrangler.jsonc`, add this next to `workers_dev` and merge it:

   ```jsonc
   "routes": [
     { "pattern": "badsoma.com", "custom_domain": true },
     { "pattern": "www.badsoma.com", "custom_domain": true }
   ]
   ```

   The deploy replaces the Squarespace records for those two names **without asking**. If it rejects `www`
   because of the existing CNAME, delete that one record and retry the build.
3. Check https://badsoma.com, https://www.badsoma.com (should redirect), and https://badsoma.com/shows
   (should open the shows section).
4. Check that the `MX` and `TXT` records are still there. They run the band's Microsoft 365 email and have
   nothing to do with Squarespace.
5. Cancel Squarespace after a few quiet days. The domain is registered at Cloudflare, so it isn't affected.

**To go back:** remove `routes`, delete the two custom domains under the Worker's **Settings > Domains &
Routes**, and re-create these records as DNS only:

| Type  | Name | Content                                                            |
| ----- | ---- | ------------------------------------------------------------------ |
| A     | @    | 198.185.159.144, 198.185.159.145, 198.49.23.144, 198.49.23.145     |
| CNAME | www  | ext-sq.squarespace.com                                             |
