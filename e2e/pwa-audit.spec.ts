import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
  '/Users/rrish/.gemini/antigravity/brain/6a5d4829-1e7f-4fa2-aef4-9c36d1ad50bf/scratch/audit-screenshots';

async function captureAuditShot(page: Page, testProject: string, filename: string) {
  if (testProject !== 'webkit-iphone-se') return;
  if (!existsSync(SCREENSHOT_DIR)) {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }
  await page.screenshot({ path: join(SCREENSHOT_DIR, filename) });
}

interface UxOptions {
  primaryButtonName?: RegExp | string;
  headingText?: RegExp | string;
  expectTimer?: boolean;
  expectImage?: boolean;
}

async function assertScreenUX(page: Page, options: UxOptions = {}) {
  const viewport = page.viewportSize();
  expect(viewport).toBeTruthy();

  if (options.expectImage) {
    const img = page.locator('img').first();
    await expect(img).toBeVisible();
    await expect
      .poll(async () =>
        img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)
      )
      .toBe(true);
  }

  const metrics = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docOverflowY = document.documentElement.scrollHeight - vh;
    const docOverflowX = document.documentElement.scrollWidth - vw;

    const buttons = Array.from(document.querySelectorAll('button'))
      .filter((btn) => {
        const rect = btn.getBoundingClientRect();
        const style = getComputedStyle(btn);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden';
      })
      .map((btn) => {
        const rect = btn.getBoundingClientRect();
        const style = getComputedStyle(btn);
        return {
          text: (btn.textContent || btn.getAttribute('aria-label') || '').trim(),
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          right: rect.right,
          bottom: rect.bottom,
          touchAction: style.touchAction,
        };
      });

    const images = Array.from(document.querySelectorAll('img'))
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .map((img) => {
        const rect = img.getBoundingClientRect();
        return {
          alt: img.alt,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          x: rect.x,
          y: rect.y,
          right: rect.right,
          bottom: rect.bottom,
        };
      });

    return { vw, vh, docOverflowY, docOverflowX, buttons, images };
  });

  expect(metrics.docOverflowY, 'Vertical overflow detected').toBeLessThanOrEqual(0);
  expect(metrics.docOverflowX, 'Horizontal overflow detected').toBeLessThanOrEqual(0);

  for (const btn of metrics.buttons) {
    expect(btn.x, `Button "${btn.text}" clipped left`).toBeGreaterThanOrEqual(-1);
    expect(btn.y, `Button "${btn.text}" clipped top`).toBeGreaterThanOrEqual(-1);
    expect(btn.right, `Button "${btn.text}" clipped right`).toBeLessThanOrEqual(metrics.vw + 1);
    expect(btn.bottom, `Button "${btn.text}" clipped bottom`).toBeLessThanOrEqual(metrics.vh + 1);
    expect(btn.height, `Button "${btn.text}" touch height < 44px`).toBeGreaterThanOrEqual(43.5);
    expect(btn.width, `Button "${btn.text}" touch width < 44px`).toBeGreaterThanOrEqual(43.5);
  }

  for (const img of metrics.images) {
    expect(img.complete && img.naturalWidth > 0, `Image "${img.alt}" failed to load`).toBe(true);
    for (const btn of metrics.buttons) {
      const overlaps =
        img.x < btn.right - 2 &&
        img.right > btn.x + 2 &&
        img.y < btn.bottom - 2 &&
        img.bottom > btn.y + 2;
      expect(overlaps, `Image "${img.alt}" overlaps button "${btn.text}"`).toBe(false);
    }
  }

  if (options.primaryButtonName) {
    const primaryBtn = page.getByRole('button', { name: options.primaryButtonName });
    await expect(primaryBtn).toBeVisible();
    const box = await primaryBtn.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.height, 'Primary CTA height < 60px').toBeGreaterThanOrEqual(60);
    const touchAction = await primaryBtn.evaluate((el) => getComputedStyle(el).touchAction);
    expect(touchAction).toContain('manipulation');
  }

  if (options.headingText) {
    const heading = page.locator('h1, h2', { hasText: options.headingText }).first();
    await expect(heading).toBeVisible();
    const fontSize = await heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize, 'Heading font size < 24px').toBeGreaterThanOrEqual(24);
  }

  if (options.expectTimer) {
    const timerDigits = page.locator('[aria-live="polite"]').first();
    await expect(timerDigits).toBeVisible();
    const timerFontSize = await timerDigits.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(timerFontSize, 'Timer digit font size < 56px').toBeGreaterThanOrEqual(56);
  }
}

test.describe('Guided Home Fitness PWA — Timed Left/Right E2E & UX/UI Audit', () => {
  test('1. Complete 100% timed Day 1 walkthrough: Left/Right cues, video modal, compound #5, complete & rotation', async ({
    page,
  }, testInfo) => {
    await page.clock.install();
    await page.goto('/');

    // Screen 1: Home Screen (Day 1)
    await expect(page.getByText(/Today's Workout: Day 1/i)).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Start Today's Workout/i,
      headingText: /Chair & Standing/i,
    });
    await captureAuditShot(page, testInfo.project.name, '01-home-screen.png');

    // Start workout -> Get Ready for Seated Ankle Pumps and Circles
    await page.getByRole('button', { name: /Start Today's Workout/i }).click();
    await expect(page.getByText('Get Ready')).toBeVisible();
    await expect(page.getByText('Seated Ankle Pumps and Circles')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Skip/i,
      headingText: 'Seated Ankle Pumps and Circles',
      expectTimer: true,
      expectImage: true,
    });
    await captureAuditShot(page, testInfo.project.name, '03-get-ready.png');

    // Skip Get Ready -> Active 60s timed exercise
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('60 Seconds')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      headingText: 'Seated Ankle Pumps and Circles',
      expectTimer: true,
      expectImage: true,
    });
    await captureAuditShot(page, testInfo.project.name, '04-active-timed.png');

    // Verify timer ticks down
    await page.clock.runFor(2100);
    const afterTick = Number(await page.locator('[aria-live="polite"]').textContent());
    expect(afterTick).toBeLessThan(60);

    // Manual Pause preserves paused state across Watch Video modal
    await page.getByRole('button', { name: /Pause/i }).click();
    await expect(page.getByRole('button', { name: /Resume/i })).toBeVisible();
    await page.getByRole('button', { name: /Watch Video/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('iframe')).toHaveAttribute(
      'src',
      /youtube-nocookie\.com\/embed\/7l_r2LBD2t4/
    );
    await page.getByRole('button', { name: 'Close Video' }).click();
    await expect(page.getByRole('button', { name: /Resume/i })).toBeVisible();

    // Resume timer -> opening Watch Video auto-pauses, closing auto-resumes
    await page.getByRole('button', { name: /Resume/i }).click();
    await expect(page.getByRole('button', { name: /Pause/i })).toBeVisible();
    await page.getByRole('button', { name: /Watch Video/i }).click();
    await expect(page.getByRole('button', { name: /Resume/i })).toBeVisible();
    await page.getByRole('button', { name: 'Close Video' }).click();
    await expect(page.getByRole('button', { name: /Pause/i })).toBeVisible();

    // Complete Exercise 1 (60s) -> Rest (15s)
    await page.clock.fastForward(60_000);
    await expect(page.getByText('Take a Rest')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Skip Rest/i,
      expectTimer: true,
      expectImage: true,
    });

    // Test +15s rest extension
    const restBefore = Number(await page.locator('[aria-live="polite"]').textContent());
    await page.getByRole('button', { name: /15s/i }).click();
    const restAfter = Number(await page.locator('[aria-live="polite"]').textContent());
    expect(restAfter).toBeGreaterThanOrEqual(restBefore + 14);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 2: Seated Marching (Get Ready -> Skip -> 60s -> Rest -> Skip Rest)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Seated Marching')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, expectTimer: true });
    await page.clock.fastForward(61_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 3: Chair Sit-to-Stand (2 sets × 40s Slow Pace)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Chair Sit-to-Stand')).toBeVisible();
    await expect(page.getByText('Set 1 of 2')).toBeVisible();
    await expect(page.getByText('40 Seconds (Slow Pace)')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      headingText: 'Chair Sit-to-Stand',
      expectTimer: true,
      expectImage: true,
    });
    await captureAuditShot(page, testInfo.project.name, '05-active-timed-hint.png');
    await page.clock.fastForward(41_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Set 2 of Chair Sit-to-Stand
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Set 2 of 2')).toBeVisible();
    await page.clock.fastForward(41_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 4: Supported Standing Glute Kickbacks (2 sets × 20s Left / 20s Right)
    await expect(page.getByText('Left Side First')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Supported Standing Glute Kickbacks')).toBeVisible();
    await expect(page.getByText('20 Seconds • Left Side')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Pause/i, expectTimer: true });
    await page.clock.fastForward(21_000);
    await expect(page.getByText('Switch to Right Side')).toBeVisible();
    await expect(page.getByText('Prepare Right Side')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Skip/i, expectTimer: true });
    await captureAuditShot(page, testInfo.project.name, '06b-switch-to-right.png');
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('20 Seconds • Right Side')).toBeVisible();
    await page.clock.fastForward(21_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Set 2 of Kickbacks
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(21_000);
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(21_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 5: Compound (Supported Calf Raises 25s + Tandem Balance 15s Left / 15s Right)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Supported Calf Raises and Tandem Balance')).toBeVisible();
    await expect(page.getByText('Part 1: Calf Raises')).toBeVisible();
    await expect(page.getByText('25 Seconds')).toBeVisible();
    await page.clock.fastForward(26_000);

    // Step 2: Get Ready for Tandem Balance -> Left Side First -> 15s Left -> Switch to Right -> 15s Right
    await expect(page.getByText('Get Ready')).toBeVisible();
    await expect(page.getByText('Left Side First')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Left Side', { exact: true })).toBeVisible();
    await expect(page.getByText('15 Seconds • Left Side')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      headingText: 'Supported Calf Raises and Tandem Balance',
      expectTimer: true,
      expectImage: true,
    });
    await captureAuditShot(page, testInfo.project.name, '06-active-compound.png');
    await page.clock.fastForward(16_000);
    await expect(page.getByText('Switch to Right Side')).toBeVisible();
    await expect(page.getByText('Prepare Right Side')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Right Side', { exact: true })).toBeVisible();
    await expect(page.getByText('15 Seconds • Right Side')).toBeVisible();
    await page.clock.fastForward(16_000);
    await expect(page.getByText('Take a Rest')).toBeVisible();
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Set 2 of Compound #5
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Set 2 of 2')).toBeVisible();
    await page.clock.fastForward(26_000);
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(16_000);
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(16_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 6: Supported Calf Stretch (25s Left / 25s Right)
    await expect(page.getByText('Supported Calf Stretch')).toBeVisible();
    await expect(page.getByText('Left Side First')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await assertScreenUX(page, { expectImage: true, expectTimer: true });
    await page.clock.fastForward(26_000);
    await expect(page.getByText('Switch to Right Side')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(26_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Exercise 7: Slow Nasal Breathing (60s timed + BreathingVisual -> Complete Screen directly)
    await expect(page.getByText('Slow Nasal Breathing')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText(/Inhale Slowly/i)).toBeVisible();
    await expect(page.getByText('60 Seconds')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      headingText: 'Slow Nasal Breathing',
      expectTimer: true,
    });
    await captureAuditShot(page, testInfo.project.name, '07-active-breathing.png');
    await page.clock.fastForward(61_000);

    // Screen 5: Workout Complete
    await expect(page.getByText('Workout Complete!')).toBeVisible();
    await expect(page.getByText(/Queued for next time: Day 2/i)).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Back to Home/i,
      headingText: 'Workout Complete!',
    });
    await captureAuditShot(page, testInfo.project.name, '10-workout-complete.png');

    // Back to Home -> automatically rotated to Day 2
    await page.getByRole('button', { name: /Back to Home/i }).click();
    await expect(page.getByText(/Today's Workout: Day 2/i)).toBeVisible();
  });

  test('2. Back out of Exercise 1 returns cleanly to Start Today\'s Workout', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Switch to Day 2/i }).click();
    await expect(page.getByText(/Today's Workout: Day 2/i)).toBeVisible();
    await page.getByRole('button', { name: /Start Today's Workout/i }).click();

    await page.getByRole('button', { name: /Back/i }).click();
    await expect(page.getByRole('button', { name: /Start Today's Workout/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue Workout/i })).toHaveCount(0);
  });

  test('2b. Day 2 timed flow: Move to Firm Bed preview, Left/Right clamshells, all images & reload Continue Workout', async ({
    page,
  }, testInfo) => {
    await page.clock.install();
    await page.goto('/');

    await page.getByRole('button', { name: /Switch to Day 2/i }).click();
    await page.getByRole('button', { name: /Start Today's Workout/i }).click();

    // #1 Gentle Shoulder Rolls (60s)
    await page.getByRole('button', { name: /Skip/i }).click();
    await assertScreenUX(page, { expectImage: true, expectTimer: true });
    await page.clock.fastForward(61_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // #2 Seated Grow Tall Breathing (60s)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Seated Grow Tall Breathing')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Pause/i, expectTimer: true });
    await page.clock.fastForward(61_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // #3 Seated W Scapular Squeezes (2 sets × 45s)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Seated W Scapular Squeezes')).toBeVisible();
    await expect(page.getByText('45 Seconds (2s Squeeze)')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Pause/i, expectTimer: true });
    await page.clock.fastForward(46_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(46_000);

    // Rest before #4 must highlight "Move to Firm Bed"
    await expect(page.getByText('Move to Firm Bed')).toBeVisible();
    await expect(page.getByText('Bodyweight Bed Clamshells')).toBeVisible();
    await assertScreenUX(page, {
      primaryButtonName: /Skip Rest/i,
      expectTimer: true,
      expectImage: true,
    });
    await captureAuditShot(page, testInfo.project.name, '08-rest-move-to-bed.png');
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // #4 Bodyweight Bed Clamshells (8s Get Ready -> Left Side 30s) -> simulate app close/reload mid-workout
    await expect(page.getByText('Left Side First')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Bodyweight Bed Clamshells')).toBeVisible();
    await expect(page.getByText('30s • Left Side (2s Hold)')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Pause/i, expectTimer: true });

    await page.reload();
    await expect(page.getByRole('button', { name: /Continue Workout/i })).toBeVisible();
    await expect(page.getByText(/Paused at Exercise 4 of 7/i)).toBeVisible();
    await captureAuditShot(page, testInfo.project.name, '02-home-resume.png');

    await page.getByRole('button', { name: /Continue Workout/i }).click();
    await expect(page.getByText('Bodyweight Bed Clamshells')).toBeVisible();
    await expect(page.getByText('30s • Left Side (2s Hold)')).toBeVisible();
    await page.clock.fastForward(31_000);
    await expect(page.getByText('Switch to Right Side')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('30s • Right Side (2s Hold)')).toBeVisible();
    await page.clock.fastForward(31_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // Set 2 Clamshells
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(31_000);
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(31_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // #5 Bed Supine Marching (45s Alternate Slowly)
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page.getByText('Bed Supine Marching')).toBeVisible();
    await expect(page.getByText('45 Seconds (Alternate Slowly)')).toBeVisible();
    await assertScreenUX(page, { expectImage: true, primaryButtonName: /Pause/i, expectTimer: true });
    await page.clock.fastForward(46_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();
    await page.getByRole('button', { name: /Skip/i }).click();
    await page.clock.fastForward(46_000);
    await page.getByRole('button', { name: /Skip Rest/i }).click();

    // #6 Seated Hamstring Stretch (25s Left / 25s Right)
    await expect(page.getByText('Seated Hamstring Stretch')).toBeVisible();
    await expect(page.getByText('Left Side First')).toBeVisible();
    await page.getByRole('button', { name: /Skip/i }).click();
    await assertScreenUX(page, { expectImage: true, expectTimer: true });
  });

  test('3. Cramped Safari URL-bar viewport stress test (375x553)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 553 });
    await page.goto('/');
    await assertScreenUX(page, {
      primaryButtonName: /Start Today's Workout/i,
      headingText: /Chair & Standing/i,
    });

    await page.getByRole('button', { name: /Start Today's Workout/i }).click();
    await assertScreenUX(page, {
      primaryButtonName: /Skip/i,
      headingText: 'Seated Ankle Pumps and Circles',
      expectTimer: true,
      expectImage: true,
    });

    await page.getByRole('button', { name: /Skip/i }).click();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      headingText: 'Seated Ankle Pumps and Circles',
      expectTimer: true,
      expectImage: true,
    });
  });

  test('4. Service Worker offline (Airplane Mode) reload, cached images, and video fallback', async ({
    page,
    context,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'chromium-mobile',
      'Service Worker offline simulation runs on chromium-mobile'
    );

    await page.goto('/');

    // Wait for Service Worker to install and claim client
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    const hasController = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    expect(hasController).toBe(true);

    // Go offline (Airplane Mode) and reload page from Service Worker cache
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText(/Today's Workout: Day 1/i)).toBeVisible();

    // Start workout offline -> image loads from precache, video modal shows offline notice
    await page.getByRole('button', { name: /Start Today's Workout/i }).click();
    await page.getByRole('button', { name: /Skip/i }).click();
    await assertScreenUX(page, {
      primaryButtonName: /Pause/i,
      expectTimer: true,
      expectImage: true,
    });

    await page.getByRole('button', { name: /Watch Video/i }).click();
    await expect(page.getByText(/Connect to internet to watch video/i)).toBeVisible();

    await context.setOffline(false);
  });

  test('5. Capture offline video modal screenshot on iPhone SE viewport', async ({
    page,
    context,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'webkit-iphone-se', 'Capture on iPhone SE viewport');
    await page.goto('/');
    await page.getByRole('button', { name: /Start Today's Workout/i }).click();
    await page.getByRole('button', { name: /Skip/i }).click();
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.getByRole('button', { name: /Watch Video/i }).click();
    await expect(page.getByText(/Connect to internet to watch video/i)).toBeVisible();
    await captureAuditShot(page, testInfo.project.name, '09-video-offline.png');
    await context.setOffline(false);
  });
});
