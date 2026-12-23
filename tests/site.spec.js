import { test, expect } from '@playwright/test';

const pages = [
  '/', '/index.html', '/about.html', '/services.html', '/portfolio.html',
  '/testimonials.html', '/blog.html', '/contact.html', '/consult.html',
  '/blog-b2b-brand-scaling.html', '/blog-digital-marketing-blueprint.html',
  '/blog-real-estate-leads-nigeria.html', '/blog-seo-vs-sem-nigeria.html',
  '/blog-social-media-branding-nigeria.html', '/blog-web-platform-ecommerce.html',
];

test('all original routes include content and metadata', async ({ request }) => {
  for (const path of pages) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const body = await response.text();
    expect(body, path).toMatch(/<title>[^<]+<\/title>/);
    expect(body, path).toMatch(/<h1(?:\s|>)/);
  }
});

test.describe('mobile without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 480 } });
  test('navigation and contact fallback remain available', async ({ page }) => {
    await page.goto('/');
    await page.locator('#nav-toggle').click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page.locator('.form-notice a[href^="https://wa.me/"]')).toBeVisible();
    await expect(page.locator('form[data-type] button[type="submit"]')).toBeHidden();
  });

  test('statistics retain their final values', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.stat-num [aria-hidden="true"]')).toHaveText(['100+', '5+', '10+', '100%']);
  });
});

test('mobile menu closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.locator('#nav-toggle').click();
  await expect(page.locator('#mobile-navigation')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-navigation')).not.toHaveAttribute('open', '');
  await expect(page.locator('#nav-toggle')).toBeFocused();
});

test('tablet navigation does not crowd the logo', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto('/');
  await expect(page.locator('.nav-links')).toBeHidden();
  await page.locator('#nav-toggle').click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
});

for (const formType of ['contact', 'consult']) {
  test(`${formType} form opens WhatsApp and keeps entered values`, async ({ page }) => {
    await page.addInitScript(() => { window.open = url => { window.whatsAppUrl = url; return null; }; });
    await page.goto(`/${formType}.html`);
    if (formType === 'contact') {
      await page.locator('#name').fill('Test Client');
      await page.locator('#email').fill('test@example.com');
      await page.locator('#subject').selectOption({ index: 1 });
      await page.locator('#message').fill('Sample request');
    } else {
      await page.locator('#fullName').fill('Test Client');
      await page.locator('#company').fill('Test Company');
      await page.locator('#email').fill('test@example.com');
      await page.locator('#phone').fill('+2348000000000');
      await page.locator('#revenue').selectOption({ index: 1 });
      await page.locator('#challenge').fill('Sample challenge');
    }
    await page.locator(`form[data-type="${formType}"] button`).click();
    const opened = await page.evaluate(() => window.whatsAppUrl);
    expect(opened).toContain('https://wa.me/2348054666622?text=');
    const message = new URL(opened).searchParams.get('text');
    expect(message).toContain('Test Client');
    expect(message).toContain('test@example.com');
    expect(message).toContain(formType === 'contact' ? 'Sample request' : 'Sample challenge');
    await expect(page.locator(formType === 'contact' ? '#name' : '#fullName')).toHaveValue('Test Client');
    await expect(page.locator('.form-notice')).toContainText('not sent until you send it');
  });
}

test('reduced motion stops decorative animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const originalAnimate = Element.prototype.animate;
    window.revealAnimations = [];
    Element.prototype.animate = function (...args) {
      window.revealAnimations.push(this.className);
      return originalAnimate.apply(this, args);
    };
  });
  await page.goto('/');
  await expect(page.locator('.wa-float')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.map-pin-anim')).toHaveCSS('animation-name', 'none');
  await page.locator('#services-preview .s-header').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.revealAnimations)).toEqual([]);
});

test('page heading and scroll content reveal once', async ({ page }) => {
  await page.addInitScript(() => {
    const originalAnimate = Element.prototype.animate;
    window.revealAnimations = [];
    Element.prototype.animate = function (...args) {
      window.revealAnimations.push(this);
      return originalAnimate.apply(this, args);
    };
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.revealAnimations.includes(document.querySelector('h1')))).toBe(true);
  const section = page.locator('#services-preview .s-header');
  expect(await section.evaluate(element => window.revealAnimations.includes(element))).toBe(false);
  await section.scrollIntoViewIfNeeded();
  await expect.poll(() => section.evaluate(element => window.revealAnimations.filter(target => target === element).length)).toBeGreaterThan(0);
  const count = await section.evaluate(element => window.revealAnimations.filter(target => target === element).length);
  await page.evaluate(() => window.scrollTo(0, 0));
  await section.scrollIntoViewIfNeeded();
  expect(await section.evaluate(element => window.revealAnimations.filter(target => target === element).length)).toBe(count);
});

test('reveals resume when reduced motion is turned off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const originalAnimate = Element.prototype.animate;
    window.revealAnimations = [];
    Element.prototype.animate = function (...args) {
      window.revealAnimations.push(this);
      return originalAnimate.apply(this, args);
    };
  });
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const section = page.locator('#services-preview .s-header');
  await section.scrollIntoViewIfNeeded();
  await expect.poll(() => section.evaluate(element => window.revealAnimations.includes(element))).toBe(true);
});

test('content stays visible without intersection support', async ({ page }) => {
  await page.addInitScript(() => { delete window.IntersectionObserver; });
  await page.goto('/');
  await expect(page.locator('#services-preview .s-header')).toHaveCSS('opacity', '1');
  await expect(page.locator('.stat-num [aria-hidden="true"]').first()).toHaveText('100+');
});

test('homepage statistics count from zero when scrolled into view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const values = page.locator('.stat-num [aria-hidden="true"]');
  await expect(values.first()).toHaveText('0+');
  await page.locator('.stats-bar').scrollIntoViewIfNeeded();
  await expect.poll(async () => Number.parseInt(await values.first().innerText(), 10)).toBeGreaterThan(0);
  await expect(values).toHaveText(['100+', '5+', '10+', '100%']);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.stats-bar').scrollIntoViewIfNeeded();
  await expect(values).toHaveText(['100+', '5+', '10+', '100%']);
});

test('statistics show their final values with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.stat-num [aria-hidden="true"]')).toHaveText(['100+', '5+', '10+', '100%']);
});

test('turning on reduced motion finishes active counters', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const values = page.locator('.stat-num [aria-hidden="true"]');
  await page.locator('.stats-bar').scrollIntoViewIfNeeded();
  await expect.poll(async () => Number.parseInt(await values.first().innerText(), 10)).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(values).toHaveText(['100+', '5+', '10+', '100%']);
});

test('keyboard focus immediately reveals a pending card', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const card = page.locator('#services-preview .svc-card').first();
  await expect(card).toHaveClass(/motion-pending/);
  await card.locator('a').focus();
  await expect(card).not.toHaveClass(/motion-pending/);
  await expect(card).toHaveCSS('opacity', '1');
});