// KF-PMN1CZ: PopupMenu item details size only their direct icon as a row
// icon. An SVG nested inside app content, such as a status badge that draws
// its own progress ring at 100% of the badge, keeps its geometry.
import { expect, test } from '@playwright/test';

test('details size a direct icon but leave nested app SVG alone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?component=popup-menu');
  const demo = page.locator('[data-demo="popup-menu"]');
  await expect(demo).toBeVisible();

  const sizes = await demo.evaluate((root) => {
    const probe = document.createElement('div');
    probe.className = 'kui-popup-menu';
    probe.innerHTML = `
      <span class="kui-popup-menu__details">
        <svg data-direct viewBox="0 0 24 24" width="40" height="40"></svg>
        <span data-badge style="position: relative; display: inline-block; width: 20px; height: 20px">
          <svg data-ring viewBox="0 0 20 20" style="position: absolute; inset: 0; width: 100%; height: 100%"></svg>
        </span>
      </span>`;
    root.append(probe);
    const box = (selector: string) => {
      const rect = probe.querySelector(selector)!.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    };
    return {
      direct: box('[data-direct]'),
      badge: box('[data-badge]'),
      ring: box('[data-ring]'),
    };
  });

  // The direct icon takes the 16px row icon size.
  expect(sizes.direct.width).toBeCloseTo(16, 0);
  expect(sizes.direct.height).toBeCloseTo(16, 0);
  // The nested ring fills its 20px badge, centered on it.
  expect(sizes.ring).toEqual(sizes.badge);
  expect(sizes.ring.width).toBeCloseTo(20, 0);
});
