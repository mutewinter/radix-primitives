import { expect, test } from '@playwright/test';
import { visitStory } from './helpers';

test.describe('ScrollArea', () => {
  test.beforeEach(async ({ page }) => {
    await visitStory(page, 'scrollarea--cypress');
  });

  // Regression test for https://github.com/radix-ui/primitives/issues/2383
  test.describe('given both scrollbars were visible and one becomes hidden', () => {
    test('resets the corner size CSS variables back to zero', async ({ page }) => {
      const root = page.getByTestId('root');

      // Both scrollbars overflow, so the corner appears and exposes its size.
      await expect
        .poll(async () =>
          root.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--radix-scroll-area-corner-width').trim(),
          ),
        )
        .toBe('8px');
      await expect
        .poll(async () =>
          root.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--radix-scroll-area-corner-height').trim(),
          ),
        )
        .toBe('8px');

      // Remove the horizontal overflow so the horizontal scrollbar goes away.
      await page.getByTestId('toggle-horizontal-overflow').click();

      // The corner variables should now be reset so the remaining vertical
      // scrollbar doesn't leave a gap at the bottom.
      await expect
        .poll(async () =>
          root.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--radix-scroll-area-corner-width').trim(),
          ),
        )
        .toBe('0px');
      await expect
        .poll(async () =>
          root.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--radix-scroll-area-corner-height').trim(),
          ),
        )
        .toBe('0px');
    });
  });

  test('keeps the thumb under the pointer while dragging under CSS zoom', async ({ page }) => {
    await page.addStyleTag({ content: 'body { zoom: 1.5; }' });
    const thumb = page.getByTestId('root').locator('[data-orientation="vertical"] > div');
    const before = await thumb.boundingBox();
    const x = before!.x + before!.width / 2;
    const y = before!.y + before!.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 60, { steps: 6 });

    await expect
      .poll(async () => Math.abs((await thumb.boundingBox())!.y - before!.y - 60))
      .toBeLessThan(2);
    await page.mouse.up();
  });

  test('centers the thumb on the pointer when pressing the track under CSS zoom', async ({
    page,
  }) => {
    await page.addStyleTag({ content: 'body { zoom: 1.5; }' });
    const scrollbar = page.getByTestId('root').locator('[data-orientation="horizontal"]').first();
    const thumb = scrollbar.locator('> div');
    // The thumb only renders once the scroll area has measured itself.
    await expect(thumb).toBeVisible();
    const track = await scrollbar.boundingBox();
    const x = track!.x + track!.width / 2;

    await page.mouse.click(x, track!.y + track!.height / 2);

    await expect
      .poll(async () => {
        const box = await thumb.boundingBox();
        return Math.abs(box!.x + box!.width / 2 - x);
      })
      .toBeLessThan(2);
  });
});
