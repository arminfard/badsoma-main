import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Tests run inside the real Workers runtime, with a real (throwaway) Durable Object.
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: { MAILCHIMP_API_KEY: 'test-us21', MAILCHIMP_AUDIENCE_ID: 'audience' },
      },
    }),
  ],
});
