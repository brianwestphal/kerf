import { expect, type Page, test } from '@playwright/test';

// KF-CZDFYS bottom-sheet companion: `companion` docks a separate card above a
// bottom sheet, at the sheet's width and inside the dialog's modal scope. The
// sheet's cap gives up the card's measured height plus an 8px gap, so neither
// covers the other; the card travels with the sheet's slide.

const DIALOG = '#catalog-companion-sheet';
const COMPANION = `${DIALOG} > .kui-dialog-surface__companion`;

async function openSheet(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/?component=surface-scaffold');
  await page.getByRole('button', { name: 'Show Permission Request' }).click();
  await expect(page.locator(DIALOG)).toHaveAttribute('open', '');
  await expect
    .poll(() =>
      page
        .locator(DIALOG)
        .evaluate(
          (element) =>
            !element.hasAttribute('data-kui-dialog-motion') &&
            element
              .getAnimations()
              .every((animation) => animation.playState === 'finished'),
        ),
    )
    .toBe(true);
}

function geometry(page: Page) {
  return page.locator(DIALOG).evaluate((element) => {
    const card = element
      .querySelector('.kui-dialog-surface__companion')
      ?.getBoundingClientRect();
    const panel = element.getBoundingClientRect();
    return {
      card: card && {
        top: card.top,
        bottom: card.bottom,
        left: card.left,
        width: card.width,
      },
      panel: {
        top: panel.top,
        bottom: panel.bottom,
        left: panel.left,
        width: panel.width,
      },
    };
  });
}

for (const [label, width, height] of [
  ['phone', 390, 844],
  ['desktop', 1280, 860],
] as const) {
  test(`a ${label} companion docks above the sheet at its width`, async ({
    page,
  }) => {
    await openSheet(page, width, height);
    const { card, panel } = await geometry(page);
    expect(card).toBeDefined();
    expect(card!.width).toBeCloseTo(panel.width, 0);
    expect(card!.left).toBeCloseTo(panel.left, 0);
    expect(panel.top - card!.bottom).toBeCloseTo(8, 0);
    expect(panel.bottom).toBeCloseTo(height, 0);
  });
}

test('on a short viewport the sheet gives up the companion room', async ({
  page,
}) => {
  // 560px tall: the 360px sheet would reach the card without the companion
  // room, so the cap shrinks it.
  await openSheet(page, 390, 560);
  const { card, panel } = await geometry(page);
  expect(panel.bottom).toBeCloseTo(560, 0);
  expect(panel.top - card!.bottom).toBeCloseTo(8, 0);
  expect(card!.top).toBeGreaterThanOrEqual(16 - 0.5);
  expect(panel.top - panel.bottom).toBeLessThan(0);
  expect(panel.bottom - panel.top).toBeLessThan(360);
});

test('answering the companion keeps the sheet open and gives the room back', async ({
  page,
}) => {
  await openSheet(page, 390, 560);
  const before = await geometry(page);
  await page.getByRole('button', { name: 'Allow', exact: true }).click();
  await expect(page.locator(COMPANION)).toHaveCount(0);
  await expect(page.locator(DIALOG)).toHaveAttribute('open', '');
  // Capped below its 360px height while the card was present, the sheet
  // returns to the full 360px.
  expect(560 - before.panel.top).toBeLessThan(360);
  await expect
    .poll(async () => Math.round((await geometry(page)).panel.top))
    .toBe(560 - 360);
  // Ask Again brings the card back, docked above the sheet once more.
  await page.getByRole('button', { name: 'Ask Again' }).click();
  await expect(page.locator(COMPANION)).toHaveCount(1);
  await expect
    .poll(async () => {
      const { card, panel } = await geometry(page);
      return card ? Math.round(panel.top - card.bottom) : -1;
    })
    .toBe(8);
});

test('the companion is inside the modal scope; the gap is backdrop', async ({
  page,
}) => {
  await openSheet(page, 390, 844);
  // Keyboard focus reaches the card's controls from inside the dialog.
  const allow = page.getByRole('button', { name: 'Allow', exact: true });
  await allow.focus();
  await expect(allow).toBeFocused();
  // A press inside the card is not a backdrop press.
  const { card, panel } = await geometry(page);
  await page.mouse.click(30, card!.top + 30);
  await expect(page.locator(DIALOG)).toHaveAttribute('open', '');
  // A press in the gap between the card and the sheet light-dismisses.
  await page.mouse.click(30, (card!.bottom + panel.top) / 2);
  await expect(page.locator(DIALOG)).not.toHaveAttribute('open', '');
});

test('the companion starts its slide fully off screen with the sheet', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openSheet(page, 390, 844);
  await page.keyboard.press('Escape');
  await expect(page.locator(DIALOG)).not.toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Show Permission Request' }).click();
  const top = await page.locator(DIALOG).evaluate((element) => {
    for (const animation of element.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    return element
      .querySelector('.kui-dialog-surface__companion')!
      .getBoundingClientRect().top;
  });
  expect(top).toBeGreaterThanOrEqual(844 - 1);
});
