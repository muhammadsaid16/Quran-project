import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Feed a known recitation through the same MediaStream/AudioWorklet path as a
// microphone. Starting after model initialization avoids dropping the fixture
// while the model is downloading.
test.use({
  viewport: { width: 390, height: 844 },
  launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
});

test('recognizes and evaluates a complete basmala through live audio capture', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript((base64) => {
    const state = window as typeof window & { recitationFixtureEnded?: boolean };
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
      const source = context.createBufferSource();
      source.buffer = await context.decodeAudioData(bytes.buffer);
      source.connect(destination);
      const timer = setInterval(() => {
        const hud = document.querySelector('[data-testid="recitation-hud"]');
        if (hud?.textContent?.includes('استماع...')) {
          clearInterval(timer);
          source.onended = () => { state.recitationFixtureEnded = true; };
          source.start();
        }
      }, 50);
      return destination.stream;
    };
  }, readFileSync('fixtures/001001_16k.wav').toString('base64'));

  await page.goto('/');
  await page.getByRole('button', { name: 'تخطي الجولة' }).click();
  await page.getByRole('navigation', { name: 'التنقل السريع' }).getByRole('button', { name: 'المصحف' }).click();
  await page.evaluate(() => {
    const state = window as typeof window & { blurredRecitationWords?: string[]; observedRecitationWords?: number };
    state.blurredRecitationWords = [];
    state.observedRecitationWords = 0;
    const observer = new MutationObserver(() => {
      for (const word of document.querySelectorAll<HTMLElement>('[data-ghost-state="visible"]')) {
        state.observedRecitationWords!++;
        if (getComputedStyle(word).filter !== 'none') {
          state.blurredRecitationWords!.push(word.textContent ?? '');
        }
      }
    });
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class', 'data-ghost-state'] });
  });
  await page.getByTestId('mic-toggle-btn').click();
  await expect(page.getByRole('button', { name: 'اختيار موضع القراءة', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'البحث عن سورة أو صفحة' })).toBeDisabled();
  await page.waitForFunction(() => (
    window as typeof window & { recitationFixtureEnded?: boolean }
  ).recitationFixtureEnded, undefined, { timeout: 90_000 });
  // Let the recognizer consume trailing silence before ending the session.
  await page.waitForTimeout(900);
  await page.getByTestId('mic-toggle-btn').click();
  await expect(page.getByTestId('recitation-status-badge')).toContainText('متقن 100%', { timeout: 15_000 });
  await expect(page.getByText('تفاصيل مشكلة التسميع')).toHaveCount(0);
  const reveal = await page.evaluate(() => {
    const state = window as typeof window & { blurredRecitationWords?: string[]; observedRecitationWords?: number };
    return { blurred: state.blurredRecitationWords, observed: state.observedRecitationWords };
  });
  expect(reveal.observed).toBeGreaterThan(0);
  expect(reveal.blurred).toEqual([]);
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
});
