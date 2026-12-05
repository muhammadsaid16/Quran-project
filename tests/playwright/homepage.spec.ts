import { expect, test } from '@playwright/test';

test('home dashboard is readable and navigation opens the Mushaf', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const tourSkip = page.getByRole('button', { name: 'تخطي الجولة' });
  await expect(tourSkip).toBeVisible();
  await tourSkip.click();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('كل آيةٍ تثبُت');
  await expect(page.getByRole('heading', { name: 'وردٌ صغير، أثرٌ كبير' })).toBeVisible();
  await expect(page.getByRole('button', { name: /ابدأ مراجعة اليوم/ })).toBeVisible();

  await page.getByRole('navigation', { name: 'التنقل الرئيسي' }).getByRole('button', { name: 'المصحف' }).click();
  await expect(page.getByRole('button', { name: 'اختيار موضع القراءة', exact: true })).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'قائمة المصحف', exact: true }).click();
  await page.getByRole('button', { name: 'العودة إلى الرئيسية — باب الإتقان' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('كل آيةٍ تثبُت');
});

test('dashboard fits a phone viewport without horizontal scrolling', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const tourSkip = page.getByRole('button', { name: 'تخطي الجولة' });
  await expect(tourSkip).toBeVisible();
  await tourSkip.click();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('كل آيةٍ تثبُت');
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);

  await expect(page.getByRole('navigation', { name: 'التنقل السريع' })).toBeVisible();
  await page.getByRole('button', { name: /ابدأ مراجعة اليوم/ }).click();
  await expect(page.getByRole('button', { name: 'اختيار موضع القراءة', exact: true })).toBeVisible({ timeout: 15_000 });
  const recitationHud = page.getByTestId('recitation-hud');
  await expect(recitationHud).toBeVisible();
  await expect.poll(() => recitationHud.evaluate((element) => element.getBoundingClientRect().height)).toBeLessThanOrEqual(112);
});

test('Mushaf clips the offscreen page and the light theme ignores the OS dark preference', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1920, height: 944 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');

  const tourSkip = page.getByRole('button', { name: 'تخطي الجولة' });
  await expect(tourSkip).toBeVisible();
  await tourSkip.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('كل آيةٍ تثبُت');

  await page.getByRole('navigation', { name: 'التنقل الرئيسي' }).getByRole('button', { name: 'المصحف' }).click();
  await expect(page.getByTestId('medina-page')).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(1920);

  await page.getByRole('button', { name: 'قائمة المصحف', exact: true }).click();
  await page.getByRole('navigation', { name: 'قائمة المصحف' }).getByRole('button', { name: 'الذاكرة' }).click();
  await expect(page.locator('[class~="dark:bg-darkMushaf-card"]').first()).toBeVisible();
  const theme = await page.evaluate(() => {
    const darkSurface = document.querySelector('[class~="dark:bg-darkMushaf-card"]');
    return {
      isDark: document.documentElement.classList.contains('dark'),
      background: darkSurface ? getComputedStyle(darkSurface).backgroundColor : '',
    };
  });
  expect(theme.isDark).toBe(false);
  expect(theme.background).not.toBe('rgb(32, 43, 39)');

  await page.getByRole('button', { name: 'الوضع النهاري — اضغط للتبديل' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
});
