/**
 * Real-browser spec for the input-under-morph guarantee (KF-462 / docs/4 §4.4):
 * a focused <input> / <textarea> / [contenteditable] keeps its value + caret
 * across (a) an unrelated signal re-render (morph), (b) a keyed each() reorder,
 * and (c) a bindList reorder that MOVES the row containing the field. happy-dom can't model focus/caret
 * truthfully (it blurs on insertBefore — the reason list-reconcile-focus.ts
 * exists), so only a real engine proves this. Runs on Chromium / Firefox / WebKit.
 */
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/browser/fixtures/index.html');
  await page.waitForFunction(
    () => (window as unknown as { kerfReady: boolean }).kerfReady === true,
  );
  // A list of three rows, each holding an <input>, a <textarea>, and a
  // [contenteditable], plus an unrelated counter that re-renders on its own.
  await page.evaluate(() => {
    const { mount, each, signal } = (window as any).kerf;
    const { jsx } = (window as any).jsxRuntime;
    const root = document.createElement('div');
    root.id = 'app';
    document.body.appendChild(root);

    const tick = signal(0);
    const a = { id: 'a' };
    const b = { id: 'b' };
    const c = { id: 'c' };
    const rows = signal([a, b, c]);
    (window as any)._tick = tick;
    (window as any)._rows = rows;
    (window as any)._order = { a, b, c };

    mount(root, () =>
      jsx('div', {
        children: [
          jsx('span', { class: 'counter', children: tick.value }), // unrelated re-render
          jsx('ul', {
            children: each(
              rows.value,
              (r: any) =>
                jsx('li', {
                  'data-key': r.id,
                  children: [
                    jsx('input', { class: 'inp' }),
                    jsx('textarea', { class: 'ta' }),
                    jsx('div', { class: 'ce', contenteditable: 'true' }),
                  ],
                }),
              (r: any) => r.id,
            ),
          }),
        ],
      }),
    );
  });
});

test('restoring a button after a static morph preserves its scroll position', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const result = await page.evaluate(async () => {
    const { mount, signal } = (window as any).kerf;
    const html = (window as any).kerfHtml;
    const scroller = document.getElementById('root')!;
    scroller.style.cssText =
      'height: 240px; overflow: auto; overflow-anchor: none';
    const reordered = signal(false);
    // More than morph's 16-node run limit sits before the control, so the
    // reorder must move the focused control itself (KF-N0WRW8 moves a short
    // run of preceding siblings past it instead, which never blurs it).
    const adjacent = Array.from(
      { length: 17 },
      (_, index) =>
        html`<div data-key=${`adjacent-${index}`}>Other group</div>`,
    );
    const control = html`<div data-key="focused">
      <button style="position: absolute; top: 245px; height: 44px">
        Group actions
      </button>
    </div>`;
    mount(
      scroller,
      () => html`<section style="position: relative; height: 950px">
        ${reordered.value ? [control, ...adjacent] : [...adjacent, control]}
      </section>`,
    );
    const group = scroller.firstElementChild!;
    // Exercise the insertBefore fallback even on engines with atomic moves.
    Object.defineProperty(group, 'moveBefore', { value: undefined });
    const button = group.querySelector('button')!;
    const insertBefore = group.insertBefore.bind(group);
    group.insertBefore = (node, reference) => {
      // Emulate the focus loss older engines can cause during reordering.
      if (node.contains(button)) button.blur();
      return insertBefore(node, reference);
    };
    let blurCount = 0;
    button.addEventListener('blur', () => blurCount++);
    scroller.scrollTop = 301;
    button.focus({ preventScroll: true });
    const before = scroller.scrollTop;
    reordered.value = true;
    // Allow an engine to apply any deferred focus scrolling.
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => resolve()),
      ),
    );
    return {
      before,
      scrollTop: scroller.scrollTop,
      blurCount,
      moved: group.firstElementChild?.getAttribute('data-key'),
      focused: document.activeElement === button,
    };
  });
  expect(result).toEqual({
    before: 301,
    scrollTop: 301,
    blurCount: 1,
    moved: 'focused',
    focused: true,
  });
});

test('focused <input> in a row keeps value + caret across an unrelated re-render and a keyed reorder', async ({
  page,
}) => {
  const input = page.locator('li[data-key="b"] .inp');
  await input.click();
  await input.pressSequentially('hello');
  await input.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(2, 4, 'backward'),
  );

  const assertIntact = async () => {
    const live = page.locator('li[data-key="b"] .inp');
    expect(await live.inputValue()).toBe('hello');
    expect(
      await live.evaluate((el: HTMLInputElement) => el.selectionStart),
    ).toBe(2);
    expect(await live.evaluate((el: HTMLInputElement) => el.selectionEnd)).toBe(
      4,
    );
    expect(
      await live.evaluate((el: HTMLInputElement) => el.selectionDirection),
    ).toBe('backward');
    expect(await live.evaluate((el) => document.activeElement === el)).toBe(
      true,
    );
  };

  await page.evaluate(() => {
    (window as any)._tick.value++;
  }); // unrelated morph
  await assertIntact();

  await page.evaluate(() => {
    // keyed reorder — row b moves to the middle-of-a-reverse
    const { a, b, c } = (window as any)._order;
    (window as any)._rows.value = [c, b, a];
  });
  await assertIntact();
});

test('focused <textarea> in a moved row keeps its in-progress edit + caret', async ({
  page,
}) => {
  const ta = page.locator('li[data-key="b"] .ta');
  await ta.click();
  await ta.pressSequentially('line one');
  await ta.evaluate((el: HTMLTextAreaElement) =>
    el.setSelectionRange(4, 7, 'backward'),
  );

  await page.evaluate(() => {
    (window as any)._tick.value++;
  });
  await page.evaluate(() => {
    const { a, b, c } = (window as any)._order;
    (window as any)._rows.value = [c, b, a];
  });

  const live = page.locator('li[data-key="b"] .ta');
  expect(await live.inputValue()).toBe('line one');
  expect(
    await live.evaluate((el: HTMLTextAreaElement) => el.selectionStart),
  ).toBe(4);
  expect(
    await live.evaluate((el: HTMLTextAreaElement) => el.selectionEnd),
  ).toBe(7);
  expect(
    await live.evaluate((el: HTMLTextAreaElement) => el.selectionDirection),
  ).toBe('backward');
  expect(await live.evaluate((el) => document.activeElement === el)).toBe(true);
});

test('morph copies a focused textarea’s backward selection to the template', async ({
  page,
}) => {
  const result = await page.evaluate(() => {
    const { morph } = (window as any).kerf;
    const root = document.getElementById('root')!;
    const template = document.createElement('div');
    root.innerHTML = '<textarea></textarea>';
    template.innerHTML = '<textarea title="updated">stale</textarea>';
    const live = root.querySelector('textarea')!;
    live.value = 'draft text';
    live.focus();
    live.setSelectionRange(2, 6, 'backward');

    morph(root, template);

    const target = template.querySelector('textarea')!;
    return {
      retained: root.querySelector('textarea') === live,
      focused: document.activeElement === live,
      title: live.title,
      value: live.value,
      liveSelection: [
        live.selectionStart,
        live.selectionEnd,
        live.selectionDirection,
      ],
      targetSelection: [
        target.selectionStart,
        target.selectionEnd,
        target.selectionDirection,
      ],
    };
  });
  expect(result).toEqual({
    retained: true,
    focused: true,
    title: 'updated',
    value: 'draft text',
    liveSelection: [2, 6, 'backward'],
    targetSelection: [2, 6, 'backward'],
  });
});

test('focused [contenteditable] in a moved row keeps its typed content + caret', async ({
  page,
}) => {
  const ce = page.locator('li[data-key="b"] .ce');
  await ce.click();
  await ce.pressSequentially('rich text');

  await ce.evaluate((el) => {
    const range = document.createRange();
    range.setStart(el.firstChild!, 4);
    range.collapse(true);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  });

  const assertIntact = async () => {
    const live = page.locator('li[data-key="b"] .ce');
    expect((await live.textContent())?.trim()).toBe('rich text');
    expect(await live.evaluate((el) => document.activeElement === el)).toBe(
      true,
    );
    expect(
      await live.evaluate((el) => {
        const selection = window.getSelection();
        return (
          selection !== null &&
          selection.rangeCount === 1 &&
          selection.isCollapsed &&
          selection.anchorNode === el.firstChild &&
          selection.anchorOffset === 4 &&
          selection.focusNode === el.firstChild &&
          selection.focusOffset === 4
        );
      }),
    ).toBe(true);
  };

  await page.evaluate(() => {
    (window as any)._tick.value++;
  });
  await assertIntact();

  await page.evaluate(() => {
    const { a, b, c } = (window as any)._order;
    (window as any)._rows.value = [c, b, a];
  });

  await assertIntact();
});

test('bindList preserves an exact contenteditable caret through a keyed move', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { signal } = (window as any).kerf;
    const { bindList } = (window as any).kerfList;
    const root = document.createElement('div');
    root.id = 'bind-list';
    document.body.appendChild(root);

    const a = { id: 'a' };
    const b = { id: 'b' };
    const c = { id: 'c' };
    const rows = signal([a, b, c]);
    (window as any)._bindRows = rows;
    (window as any)._bindOrder = { a, b, c };
    bindList(root, rows, {
      key: (row: { id: string }) => row.id,
      render: (row: { id: string }) => {
        const el = document.createElement('div');
        el.dataset.key = row.id;
        const editable = document.createElement('div');
        editable.className = 'bind-ce';
        editable.contentEditable = 'true';
        el.appendChild(editable);
        return el;
      },
    });
  });

  const ce = page.locator('#bind-list [data-key="b"] .bind-ce');
  await ce.click();
  await ce.pressSequentially('bind text');
  await ce.evaluate((el) => {
    const range = document.createRange();
    range.setStart(el.firstChild!, 3);
    range.collapse(true);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  });

  await page.evaluate(() => {
    const { a, b, c } = (window as any)._bindOrder;
    (window as any)._bindRows.value = [c, b, a];
  });

  const live = page.locator('#bind-list [data-key="b"] .bind-ce');
  expect(await live.textContent()).toBe('bind text');
  expect(await live.evaluate((el) => document.activeElement === el)).toBe(true);
  expect(
    await live.evaluate((el) => {
      const selection = window.getSelection();
      return (
        selection !== null &&
        selection.isCollapsed &&
        selection.anchorNode === el.firstChild &&
        selection.anchorOffset === 3
      );
    }),
  ).toBe(true);
});
