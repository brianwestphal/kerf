import { expect, type Locator, type Page, test } from '@playwright/test';

async function openSearch(page: Page) {
  await page.goto('/?component=search-field');
  const demo = page.getByRole('region', { name: 'Collapsible', exact: true });
  await demo.getByRole('button', { name: 'Open find' }).click();
  const editor = demo.getByRole('searchbox', { name: 'Find Records' });
  await expect(editor).toBeFocused();
  return editor;
}

async function paste(editor: Locator, text: string) {
  // Supply clipboard contents without writing to the shared system clipboard.
  // The real browser still performs the edit and records its own Undo history.
  await editor.evaluate((element, plainText) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', plainText);
    clipboardData.setData('text/html', '<strong>Rich text</strong>');
    const event = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
    });
    // Firefox restricts reads on clipboard data supplied to the constructor.
    Object.defineProperty(event, 'clipboardData', { value: clipboardData });
    element.dispatchEvent(event);
  }, text);
}

function recordUndoSteps(editor: Locator) {
  return editor.evaluateHandle((element) => {
    const steps: string[] = [];
    element.addEventListener('input', (event) => {
      if ((event as InputEvent).inputType === 'historyUndo')
        steps.push(
          (element.textContent ?? '')
            .replaceAll('\u200b', '')
            .replaceAll('\u00a0', ' '),
        );
    });
    return steps;
  });
}

test('Undo separates a paste from subsequent typing', async ({ page }) => {
  const editor = await openSearch(page);
  await editor.pressSequentially('ab');
  await editor.press('ArrowLeft');
  const afterPaste = 'aBig title line twob';
  await paste(editor, 'Big title\nline two');
  await expect(editor).toHaveText(afterPaste);
  await expect(editor.locator('strong, br')).toHaveCount(0);
  await editor.pressSequentially('Z');
  await expect(editor).toHaveText('aBig title line twoZb');

  const steps = await recordUndoSteps(editor);
  await editor.press('ControlOrMeta+z');
  await expect.poll(async () => (await steps.jsonValue())[0]).toBe(afterPaste);
  // Playwright's macOS WebKit can run multiple native Undo steps on a single
  // keypress. Assert the intermediate values even if both steps already ran.
  if ((await steps.jsonValue()).length === 1) {
    await expect(editor).toHaveText(afterPaste);
    await editor.press('ControlOrMeta+z');
  }
  await expect.poll(async () => (await steps.jsonValue())[1]).toBe('ab');
});

test('Undo separates a paste from preceding typing', async ({ page }) => {
  const editor = await openSearch(page);
  await editor.pressSequentially('again!');
  await paste(editor, 'X');
  await expect(editor).toHaveText('again!X');

  const steps = await recordUndoSteps(editor);
  await editor.press('ControlOrMeta+z');
  await expect.poll(async () => (await steps.jsonValue())[0]).toBe('again!');
});
