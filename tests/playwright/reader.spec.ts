import { expect, test } from '@playwright/test';

test.setTimeout(60_000);

async function openReader(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'تخطي الجولة' }).click();
  await page.getByRole('button', { name: /ابدأ مراجعة اليوم/ }).click();
  await expect(page.getByTestId('medina-page')).toBeVisible({ timeout: 15_000 });
}

test('reader replaces its page immediately and ignores swipe gestures', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openReader(page);
  await page.getByRole('button', { name: 'اختيار موضع القراءة', exact: true }).click();
  await page.getByTestId('page-select-dropdown').selectOption('2');
  await expect(page.getByTestId('medina-page')).toHaveAttribute('data-page-number', '2');
  await expect(page.getByTestId('medina-page')).toHaveCount(1);
  await page.getByRole('button', { name: 'بدء القراءة', exact: true }).click();
  await page.mouse.move(320, 350);
  await page.mouse.down();
  await page.mouse.move(30, 350, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByTestId('medina-page')).toHaveAttribute('data-page-number', '2');
  await expect(page.getByTestId('next-page-btn')).toHaveCount(0);
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
});

test('reader settings support keyboard dismissal and both color modes', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openReader(page);
  const settings = page.getByRole('button', { name: 'إعدادات المصحف', exact: true });
  await settings.click();
  await expect(page.getByRole('dialog', { name: 'إعدادات المصحف' })).toBeVisible();
  await page.getByRole('button', { name: 'تفعيل الوضع الليلي' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(settings).toBeFocused();
  await settings.click();
  await page.getByRole('button', { name: 'تفعيل الوضع النهاري' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'إغلاق القائمة' }).click();
  await expect(settings).toBeFocused();
});

test('the reader dialog exposes a named component to browser agents', async ({ page }) => {
  await page.addInitScript(() => {
    const tools = new Map<string, { execute: (args: object) => Promise<unknown> }>();
    Object.assign(window, { readerTestTools: tools });
    Object.defineProperty(document, 'modelContext', { value: {
      registerTool: async (tool: { name: string; execute: (args: object) => Promise<unknown> }) => { tools.set(tool.name, tool); },
      unregisterTool: async (name: string) => { tools.delete(name); },
    } });
  });
  await openReader(page);
  await page.getByRole('button', { name: 'إعدادات المصحف', exact: true }).click();
  const snapshot = await page.evaluate(async () => {
    const tools = (window as typeof window & { readerTestTools: Map<string, { execute: (args: object) => Promise<unknown> }> }).readerTestTools;
    const snapshotTool = [...tools.entries()].find(([name]) => name.includes('snapshot'))?.[1];
    if (!snapshotTool) throw new Error('Reader agent snapshot is not registered');
    return snapshotTool.execute({});
  });
  expect(JSON.stringify(snapshot)).toContain('إعدادات المصحف');
});
