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

Forms hand inquiries to WhatsApp; they do not store submissions or confirm that messages were sent. The existing source contains corrupted characters that require editorial review. A privacy policy and captions for the testimonial video must be supplied before launch.

## GitHub Pages

The deployment workflow builds the site on pushes to `main`. A repository administrator must enable GitHub Pages with **GitHub Actions** as the source and configure `blisnetwork.com` as the custom domain. The repository's GitHub plan must support Pages for its visibility. Do not change the domain's existing DNS until the Pages site is configured and the migration is ready; the domain currently serves a live website.

After configuring Pages, set the domain's Cloudflare DNS records to GitHub Pages and verify HTTPS. Configure canonical URLs, a sitemap, and any required redirects before launch.