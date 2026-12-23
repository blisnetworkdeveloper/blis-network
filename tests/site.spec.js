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

test('mobile menu slides in from the right', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const positions = await page.evaluate(() => {
    document.querySelector('#nav-toggle').click();
    const menu = document.querySelector('#mobile-menu');
    const animation = menu.getAnimations().find(item => item.effect?.target === menu);
    if (!animation) return null;
    animation.pause();
    return [0, 210, 419].map(time => {
      animation.currentTime = time;
      return new DOMMatrix(getComputedStyle(menu).transform).m41;
    });
  });
  expect(positions).not.toBeNull();
  expect(positions[0]).toBeGreaterThan(300);
  expect(positions[1]).toBeLessThan(positions[0]);
  expect(positions[2]).toBeLessThan(positions[1]);
  expect(positions[2]).toBeLessThan(1);
});

test('mobile menu slides out to the right when closed', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#nav-toggle').click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await page.evaluate(() => document.querySelector('#mobile-menu').getAnimations().forEach(animation => animation.finish()));
  await expect.poll(() => page.locator('#mobile-menu').evaluate(menu => menu.getAnimations().length)).toBe(0);
  const positions = await page.evaluate(() => {
    document.querySelector('#nav-toggle').click();
    const menu = document.querySelector('#mobile-menu');
    const animation = menu.getAnimations().find(item => item.effect?.target === menu);
    if (!animation) return null;
    animation.pause();
    const values = [0, 140, 279].map(time => {
      animation.currentTime = time;
      return new DOMMatrix(getComputedStyle(menu).transform).m41;
    });
    animation.finish();
    return values;
  });
  expect(positions).not.toBeNull();
  expect(positions[0]).toBeLessThan(1);
  expect(positions[1]).toBeGreaterThan(positions[0]);
  expect(positions[2]).toBeGreaterThan(300);
  await expect(page.locator('#mobile-navigation')).not.toHaveAttribute('open', '');
});

test('mobile menu reverses smoothly when toggled quickly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const result = await page.evaluate(() => {
    const button = document.querySelector('#nav-toggle');
    const menu = document.querySelector('#mobile-menu');
    button.click();
    let animation = menu.getAnimations().find(item => item.effect?.target === menu);
    animation.pause();
    animation.currentTime = 180;
    const beforeClose = new DOMMatrix(getComputedStyle(menu).transform).m41;
    button.click();
    animation = menu.getAnimations().find(item => item.effect?.target === menu);
    animation.pause();
    animation.currentTime = 0;
    const afterClose = new DOMMatrix(getComputedStyle(menu).transform).m41;
    animation.currentTime = 100;
    const beforeReopen = new DOMMatrix(getComputedStyle(menu).transform).m41;
    button.click();
    animation = menu.getAnimations().find(item => item.effect?.target === menu);
    animation.pause();
    animation.currentTime = 0;
    const afterReopen = new DOMMatrix(getComputedStyle(menu).transform).m41;
    animation.finish();
    return { beforeClose, afterClose, beforeReopen, afterReopen };
  });
  expect(Math.abs(result.beforeClose - result.afterClose)).toBeLessThan(1);
  expect(Math.abs(result.beforeReopen - result.afterReopen)).toBeLessThan(1);
  await expect(page.locator('#mobile-navigation')).toHaveAttribute('open', '');
});

test('mobile menu slides on repeated open and close cycles', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  for (let cycle = 0; cycle < 3; cycle++) {
    const opening = await page.evaluate(() => {
      document.querySelector('#nav-toggle').click();
      const menu = document.querySelector('#mobile-menu');
      const animation = menu.getAnimations().find(item => item.effect?.target === menu);
      if (!animation) return null;
      animation.pause();
      animation.currentTime = 0;
      const start = new DOMMatrix(getComputedStyle(menu).transform).m41;
      animation.finish();
      return start;
    });
    expect(opening).toBeGreaterThan(300);
    await expect.poll(() => page.locator('#mobile-menu').evaluate(menu => menu.getAnimations().length)).toBe(0);
    const closing = await page.evaluate(() => {
      document.querySelector('#nav-toggle').click();
      const menu = document.querySelector('#mobile-menu');
      const animation = menu.getAnimations().find(item => item.effect?.target === menu);
      if (!animation) return false;
      animation.finish();
      return true;
    });
    expect(closing).toBe(true);
    await expect(page.locator('#mobile-navigation')).not.toHaveAttribute('open', '');
  }
});

test('mobile menu preserves its position when JavaScript loads mid-opening', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let releaseScript;
  const scriptGate = new Promise(resolve => { releaseScript = resolve; });
  await page.route('**/_astro/*.js', async route => {
    await scriptGate;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const before = await page.locator('#nav-toggle').evaluate(button => {
    button.click();
    const menu = document.querySelector('#mobile-menu');
    const animation = menu.getAnimations().find(item => item.animationName === 'mobile-menu-enter');
    animation.pause();
    animation.currentTime = 120;
    return new DOMMatrix(getComputedStyle(menu).transform).m41;
  });
  releaseScript();
  await expect(page.locator('#mobile-navigation')).toHaveAttribute('data-motion-controlled', '');
  const start = await page.locator('#mobile-menu').evaluate(menu => {
    const animation = menu.getAnimations().find(item => item.effect?.target === menu);
    return animation ? new DOMMatrix(animation.effect.getKeyframes()[0].transform).m41 : null;
  });
  expect(start).not.toBeNull();
  expect(Math.abs(start - before)).toBeLessThan(1);
});

test('mobile menu opens without sliding when reduced motion is enabled', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#nav-toggle').click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await expect(page.locator('#mobile-menu')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('#nav-toggle span').first()).toHaveCSS('transition-duration', '0s');
  await page.locator('#nav-toggle').click();
  await expect(page.locator('#mobile-navigation')).not.toHaveAttribute('open', '');
});

test('mobile menu remains keyboard accessible without the animation API', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => { Element.prototype.animate = undefined; });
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