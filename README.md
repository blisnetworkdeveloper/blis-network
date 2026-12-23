# BLIS Network Astro Site

Static website built with Astro, Tailwind CSS, and vanilla JavaScript. The original HTML site remains in the parent directory.

## Development

Use a Node version supported by the installed Astro release, then run:

```sh
npm install
npm run dev
```

Run `npm run build` to generate the static site in `dist/`, or `npm run preview` to preview the build. The build preserves the existing `.html` page paths. Confirm that these paths work on the chosen host before replacing the original site.

## Testing

Install Playwright's browser with `npx playwright install chromium`, then run `npm test`. The smoke-test server uses Python 3. To use an existing Chrome installation instead, set `CHROME_PATH` to its executable before running the tests.

## Content and deployment

Page content is in `src/content/`, page metadata is in `src/data/pages.json`, and the shared navigation and layout are in `src/components/` and `src/layouts/`. The one-time migration script reads the original site and overwrites these migrated content files; do not rerun it after editing content unless overwriting those changes is intended.

Forms hand inquiries to WhatsApp; they do not store submissions or confirm that messages were sent. Configure the production domain, canonical URLs, sitemap, hosting cache headers, and any redirects after the hosting details are confirmed. The existing source contains corrupted characters that require editorial review. A privacy policy and captions for the testimonial video must be supplied before launch.