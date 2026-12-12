import { expect, test } from '@playwright/test';

// KF-C0RV1G: browsers deliver a dialog's native `close` event as a later
// task. A DialogSurface reopened after its exit motion closed it, but before
// that event arrived, used to stay closed: openDialog took the "cancel the
// exit" path for a dialog that was no longer open, and the late event then
// settled the reopened one. A MutationObserver sees `open` go away inside the
// closing task and reopens from a microtask, which deterministically lands in
// that window.

const DIALOG = '#catalog-thread-dialog';

test('a reopened DialogSurface finishes both enter animations', async ({
  browserName,
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?component=surface-scaffold');
  const open = page.getByRole('button', { name: 'Open Bounded Dialog' });
  const dialog = page.locator('#catalog-bounded-dialog');
  await open.click();
  await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');
  await dialog.getByRole('button', { name: /close/i }).first().click();
  await expect(dialog).not.toHaveAttribute('open');

  await dialog.evaluate((element, slowBackdrop) => {
    const node = element as HTMLDialogElement;
    const record = {
      ended: [] as string[],
      canceled: [] as string[],
      slowed: false,
    };
    (globalThis as { enterMotionRecord?: typeof record }).enterMotionRecord =
      record;
    node.addEventListener('animationstart', (event) => {
      if (
        !slowBackdrop ||
        event.target !== node ||
        event.pseudoElement !== '::backdrop'
      )
        return;
      const animation = node
        .getAnimations({ subtree: true })
        .find(
          (candidate) =>
            'animationName' in candidate &&
            candidate.animationName === event.animationName,
        );
      if (animation) {
        // Make the backdrop finish later than the computed CSS duration,
        // as in the consumer's measured restore.
        animation.updatePlaybackRate(0.8);
        record.slowed = true;
      }
    });
    node.addEventListener('animationend', (event) => {
      if (event.target === node) record.ended.push(event.animationName);
    });
    node.addEventListener('animationcancel', (event) => {
      if (event.target === node) record.canceled.push(event.animationName);
    });
  }, browserName === 'chromium');

  await open.click();
  await expect(dialog).toHaveAttribute('open', '');
  await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');
  const result = await page.evaluate(() => {
    const record = (
      globalThis as {
        enterMotionRecord?: {
          ended: string[];
          canceled: string[];
          slowed: boolean;
        };
      }
    ).enterMotionRecord!;
    return { ...record, ended: record.ended.slice().sort() };
  });
  expect(result).toEqual({
    ended: ['kui-dialog-surface-backdrop', 'kui-dialog-surface-show'],
    canceled: [],
    slowed: browserName === 'chromium',
  });
  if (browserName === 'chromium') {
    for (const [index, width] of [1280, 900, 390, 1280].entries()) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        dialog.getByRole('heading', { name: 'Close Workspace' }),
      ).toBeVisible();
      await page.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath(`kf-326mm2-restored-${index}-${width}.png`),
      });
    }
  }
});

for (const setup of ['nonmodal', 'moved'] as const) {
  test(`openDialog restores modality to a ${setup} open surface`, async ({
    browserName,
    page,
  }) => {
    await page.goto('/?component=surface-scaffold');
    const open = page.getByRole('button', { name: 'Open Release Thread' });
    const dialog = page.locator(DIALOG);
    if (setup === 'moved') {
      await open.click();
      await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');
      await expect(page.locator(`${DIALOG}:modal`)).toHaveCount(1);
    }

    const before = await dialog.evaluate((element, arrangement) => {
      const node = element as HTMLDialogElement;
      node.addEventListener('close', () => {
        node.dataset.closeEvents = String(
          Number(node.dataset.closeEvents ?? 0) + 1,
        );
      });
      node.addEventListener('kui-request-close', (event) => {
        node.dataset.closeSource = (
          event as CustomEvent<{ source: string }>
        ).detail.source;
      });
      if (arrangement === 'nonmodal') node.show();
      else
        node.parentElement!.insertBefore(node, node.parentElement!.firstChild);
      return { open: node.open, modal: node.matches(':modal') };
    }, setup);
    expect(before.open).toBe(true);
    if (setup === 'nonmodal' || browserName === 'webkit')
      expect(before.modal).toBe(false);

    // An app can repeat its open request even if the native modal still makes
    // the trigger inert to direct user interaction.
    await open.evaluate((element) => (element as HTMLElement).click());
    await expect(page.locator(`${DIALOG}:modal`)).toHaveCount(1);
    await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveAttribute('data-close-source', 'escape');
    await expect(dialog).not.toHaveAttribute('open');
    await expect(dialog).toHaveAttribute('data-close-events', '1');
  });
}

test('a DialogSurface reopened before its close event arrives stays open', async ({
  page,
}) => {
  await page.goto('/?component=surface-scaffold');
  const open = page.getByRole('button', { name: 'Open Release Thread' });
  const dialog = page.locator(DIALOG);
  await open.click();
  await expect(dialog).toHaveAttribute('open', '');
  await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');

  await dialog.evaluate((element) => {
    const record = { reopenedBeforeClose: false, closeEvents: 0 };
    (globalThis as { reopenRecord?: typeof record }).reopenRecord = record;
    element.ownerDocument.body.addEventListener(
      'close',
      (event) => {
        if (event.target === element) record.closeEvents += 1;
      },
      true,
    );
    const trigger = element.ownerDocument.querySelector<HTMLElement>(
      '[data-action="show-dialog"][data-dialog-id="catalog-thread-dialog"]',
    )!;
    const observer = new MutationObserver(() => {
      if ((element as HTMLDialogElement).open) return;
      observer.disconnect();
      // Still before the queued close event: it has not reached the body.
      record.reopenedBeforeClose = record.closeEvents === 0;
      trigger.click();
    });
    observer.observe(element, { attributes: true, attributeFilter: ['open'] });
  });

  await dialog.getByRole('button', { name: /close/i }).first().click();

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (globalThis as { reopenRecord?: { reopenedBeforeClose: boolean } })
            .reopenRecord?.reopenedBeforeClose,
      ),
    )
    .toBe(true);
  // Well past the enter motion and the stale close event, it is still open,
  // its enter motion finished, and the application never saw that event.
  await page.waitForFunction(
    (selector) =>
      document
        .querySelector(selector)!
        .getAnimations()
        .every((animation) => animation.playState === 'finished'),
    DIALOG,
  );
  await expect(dialog).toHaveAttribute('open', '');
  await expect(dialog).not.toHaveAttribute('data-kui-dialog-motion');
  expect(
    await page.evaluate(
      () =>
        (globalThis as { reopenRecord?: { closeEvents: number } }).reopenRecord
          ?.closeEvents,
    ),
  ).toBe(0);

  // It still closes normally afterward, and that close reaches the app.
  await dialog.getByRole('button', { name: /close/i }).first().click();
  await expect(dialog).not.toHaveAttribute('open');
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (globalThis as { reopenRecord?: { closeEvents: number } })
            .reopenRecord?.closeEvents,
      ),
    )
    .toBe(1);
});
