import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const languages = ['en', 'es', 'zh', 'ja', 'ko', 'de'];
const strings = Object.fromEntries(languages.map(lang => [lang, JSON.parse(readFileSync(new URL(`../site/i18n/${lang}.json`, import.meta.url)))]));

test('project directory has accurate destinations and readable layout', async ({ page }) => {
  await page.goto('/');
  const projects = ['failure-lab', 'incident-desk', 'referral-tracker', 'drift-chat', 'api-contract-watch'];
  const cards = page.locator('.project');
  await expect(cards).toHaveCount(5);
  for (let i = 0; i < projects.length; i++) {
    await expect(cards.nth(i).getByRole('link', { name: 'Open demo' })).toHaveAttribute('href', `https://ogdevhq.com/${projects[i]}/`);
    await expect(cards.nth(i).getByRole('link', { name: 'Source code' })).toHaveAttribute('href', `https://github.com/ogdevhq/${projects[i]}`);
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daniel Oliveros');
  await expect(page.locator('.lab, .marquee, #approach')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
});

test('preview has a full-page fallback, closes by keyboard and restores focus', async ({ page }) => {
  // Keep this UI test independent of external demo availability.
  await page.route('https://ogdevhq.com/**', route => route.fulfill({ body: '<html lang="en"><title>Demo fixture</title><p>Interactive demo fixture</p></html>', contentType: 'text/html' }));
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Preview here' }).first();
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('iframe')).toHaveAttribute('title', 'Failure Lab interactive demo');
  await expect(page.getByRole('link', { name: 'Open full page' })).toHaveAttribute('href', 'https://ogdevhq.com/failure-lab/');
  await expect(page.getByRole('button', { name: 'Close project preview' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('contact section offers email, LinkedIn and GitHub', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' }).click();
  const contact = page.locator('#contact');
  await expect(contact).toBeInViewport();
  await expect(contact.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:donog98@gmail.com');
  await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\/in\/[\w-]+\/?$/);
  await expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/ogdevhq');
});

test('experience section shows resume roles, skills and education', async ({ page }) => {
  await page.goto('/');
  const exp = page.locator('#experience');
  await expect(exp.getByRole('heading', { level: 3 })).toHaveText(['TreviPay', 'Cerner Corporation (Oracle)', 'University of Missouri–Kansas City']);
  await expect(exp).toContainText('355,000 invoices every 30 days');
  await expect(exp.locator('.skills dt')).toHaveCount(6);
  await expect(page.locator('.lede')).toHaveCount(0);
});

test('terminal project names jump to their project cards', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('#term a[href="#drift-chat"]');
  await expect(link).toBeVisible();
  await expect(page.locator('#term a[href="#projects"]')).toBeVisible();
  await expect(page.locator('#term a[href="https://www.linkedin.com/in/djo446/"]')).toHaveText('Daniel Oliveros Guerra');
  await expect(page.locator('#term a[href="#experience"]')).toHaveText('stack.txt');
  await link.click();
  await expect(page).toHaveURL(/#drift-chat$/);
  await expect(page.locator('#drift-chat')).toBeInViewport();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
});

test('theme toggle switches to light, stays readable and remembers the choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
});

test('first visit follows the system light setting', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('every translation file has exactly the English keys, all filled in', () => {
  const keys = Object.keys(strings.en).sort();
  for (const lang of languages) {
    expect(Object.keys(strings[lang]).sort(), lang).toEqual(keys);
    for (const key of keys) expect(strings[lang][key].trim(), `${lang} ${key}`).not.toBe('');
  }
});

test('en.json matches the English in the page and covers every tagged string', async ({ page }) => {
  await page.goto('/');
  const tagged = await page.evaluate(() => ({
    text: [...document.querySelectorAll('[data-i18n]')].map(el => [el.dataset.i18n, el.textContent]),
    attrs: [...document.querySelectorAll('[data-i18n-attr]')].map(el => { const [attr, key] = el.dataset.i18nAttr.split(':'); return [key, el.getAttribute(attr)]; })
  }));
  for (const [key, value] of [...tagged.text, ...tagged.attrs]) expect(value, key).toBe(strings.en[key]);
});

for (const [locale, lang, htmlLang] of [['es-MX', 'es', 'es'], ['zh-TW', 'zh', 'zh-Hans'], ['ja-JP', 'ja', 'ja'], ['ko-KR', 'ko', 'ko'], ['de-DE', 'de', 'de'], ['fr-FR', 'en', 'en']]) {
  test.describe(`browser locale ${locale}`, () => {
    test.use({ locale });
    test(`shows ${lang}, stays accessible and fits the screen`, async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', htmlLang);
      const nav = page.locator('header nav');
      await expect(nav.locator('a[href="#experience"]')).toHaveText(strings[lang]['nav.experience']);
      await expect(page.locator('#contact h2')).toHaveText(strings[lang]['cta.title']);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
    });
  });
}

test('language menu switches the page, remembers the choice and closes with Escape', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Language' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: '日本語' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('header nav a[href="#experience"]')).toHaveText('経歴');
  await expect(page.locator('#lang-menu')).toBeHidden();
  await expect(page.getByRole('button', { name: '言語' })).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await page.getByRole('button', { name: '言語' }).click();
  await expect(page.getByRole('button', { name: '日本語' })).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#lang-menu')).toBeHidden();
  await page.getByRole('button', { name: '言語' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('header nav a[href="#experience"]')).toHaveText('Experience');
  await expect(page.getByRole('button', { name: /Switch to (light|dark) theme/ })).toBeVisible();
});

test.describe('slow translation file', () => {
  test.use({ locale: 'ja-JP' });
  test('a language picked while the automatic one loads is not overridden', async ({ page }) => {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route('**/i18n/ja.json', async route => { await held; await route.continue(); });
    await page.goto('/');
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    release();
    await page.waitForResponse('**/i18n/ja.json');
    await page.waitForTimeout(300);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('header nav a[href="#experience"]')).toHaveText('Erfahrung');
  });
});
