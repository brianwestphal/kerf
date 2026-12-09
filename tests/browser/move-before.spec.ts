/**
 * Real-browser spec for state-preserving moves (KF-518 / docs/18): where the
 * engine supports `Node.prototype.moveBefore()`, a keyed reorder relocates a row
 * ATOMICALLY, so live state the focus snapshot can't restore survives too — the
 * differential proof here is a RUNNING CSS ANIMATION whose clock keeps ticking
 * across the move (an `insertBefore` reorder detaches + re-attaches the row,
 * which restarts its CSS animations from zero).
 *
 * The animation-continuity assertion is gated on `moveBefore` support (Chromium
 * as of early 2026; Firefox/WebKit fall back to `insertBefore`, where a restart
 * is expected and correct). Focus survival is asserted on every engine — the
 * fallback path (`list-reconcile-focus.ts`) covers engines without `moveBefore`,
 * and `input-preservation.spec.ts` exercises that promise across all three in
 * depth. Runs on Chromium / Firefox / WebKit.
 */
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/browser/fixtures/index.html');
  await page.waitForFunction(
    () => (window as unknown as { kerfReady: boolean }).kerfReady === true,
  );
  // Three keyed rows, each an <li> holding an animated bar + an <input>. The
  // animation is long (100s) so it can't finish during the test; its
  // `currentTime` is the clock we watch across the reorder.
  await page.evaluate(() => {
    const { mount, each, signal } = (window as any).kerf;
    const { jsx } = (window as any).jsxRuntime;

    const style = document.createElement('style');
    style.textContent =
      '@keyframes kf-move-test { from { opacity: 1 } to { opacity: 0 } }' +
      ' .bar { animation: kf-move-test 100s linear }';
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'app';
    document.body.appendChild(root);

    const a = { id: 'a' };
    const b = { id: 'b' };
    const c = { id: 'c' };
    const rows = signal([a, b, c]);
    (window as any)._rows = rows;
    (window as any)._order = { a, b, c };

    mount(root, () =>
      jsx('ul', {
        children: each(
          rows.value,
          (r: any) =>
            jsx('li', {
              'data-key': r.id,
              children: [
                jsx('div', { class: 'bar' }),
                jsx('input', { class: 'inp' }),
              ],
            }),
          (r: any) => r.id,
        ),
      }),
    );
  });
});

test('a keyed reorder preserves focus + caret in the moved row (all engines)', async ({
  page,
}) => {
  const input = page.locator('li[data-key="b"] .inp');
  await input.click();
  await input.pressSequentially('typed');
  await input.evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 3)); // "t[yp]ed"

  // Reorder so row `b` moves — [a,b,c] -> [c,b,a].
  await page.evaluate(() => {
    const { a, b, c } = (window as any)._order;
    (window as any)._rows.value = [c, b, a];
  });

  const live = page.locator('li[data-key="b"] .inp');
  expect(await live.inputValue()).toBe('typed');
  expect(await live.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(
    1,
  );
  expect(await live.evaluate((el: HTMLInputElement) => el.selectionEnd)).toBe(
    3,
  );
  expect(await live.evaluate((el) => document.activeElement === el)).toBe(true);
});

test('removing a stale prefix leaves a keyed host and its native popover connected', async ({
  page,
}, testInfo) => {
  expect(
    await page.evaluate(() => {
      const { morph } = (window as any).kerf;
      const root = document.createElement('div');
      root.innerHTML =
        '<header>Conditional</header><main data-key="page"><section popover>Editor</section></main><footer>Footer</footer>';
      document.body.append(root);
      const header = root.firstChild!;
      const host = root.querySelector('main')!;
      const footer = root.querySelector('footer')!;
      const popover = host.querySelector('section')!;
      popover.showPopover();
      const observer = new MutationObserver(() => {});
      observer.observe(root, { childList: true });
      morph(
        root,
        '<main data-key="page"><section popover>Editor</section></main><footer>Footer</footer>',
      );
      const records = observer.takeRecords();
      observer.disconnect();
      return {
        stayedOpen: popover.matches(':popover-open'),
        retained: root.firstChild === host && root.lastChild === footer,
        removedOnlyHeader:
          records.length === 1 &&
          records[0].removedNodes.length === 1 &&
          records[0].removedNodes[0] === header &&
          records[0].addedNodes.length === 0,
      };
    }),
  ).toEqual({ stayedOpen: true, retained: true, removedOnlyHeader: true });
  await page.locator('main[data-key="page"] > :popover-open').screenshot({
    path: testInfo.outputPath('morph-keyed-popover.png'),
  });
});

// KF-N0WRW8: WebKit has no moveBefore, so a keyed host the morph re-inserted
// lost its scroll offsets and focus. A closing menu host before the keyed work
// area now moves past it, and the work area never leaves the document.
test('a sibling leaving before a keyed host keeps its scroll and focus (all engines)', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => {
      const { morph } = (window as any).kerf;
      const rows = Array.from({ length: 60 }, (_, i) => `<p>Row ${i}</p>`).join(
        '',
      );
      const work = `<div data-key="work"><div class="list" style="height:200px;overflow:auto">${rows}</div><button>Menu</button></div>`;
      const root = document.createElement('main');
      root.innerHTML = `<span data-menu>open menu</span>${work}<span>status</span>`;
      document.body.append(root);
      const host = root.querySelector('[data-key="work"]')!;
      const list = host.querySelector<HTMLElement>('.list')!;
      const button = host.querySelector('button')!;
      list.scrollTop = 301;
      button.focus();
      const observer = new MutationObserver(() => {});
      observer.observe(root, { childList: true });
      morph(root, `${work}<span>status</span>`);
      const added = observer
        .takeRecords()
        .flatMap((record) => [...record.addedNodes]);
      observer.disconnect();
      return {
        hostStayed: !added.includes(host) && root.firstElementChild === host,
        scrollTop: list.scrollTop,
        focused: document.activeElement === button,
      };
    }),
  ).toEqual({ hostStayed: true, scrollTop: 301, focused: true });
});

test('a moved closed <details> keeps its content hidden and its summary focused (all engines)', async ({
  page,
}) => {
  // KF-497T4B: Chromium could leave a closed <details> that moveBefore
  // relocated painting its content. moveNode moves a subtree holding a
  // closed <details> with insertBefore, and puts focus back inside it.
  expect(
    await page.evaluate(() => {
      const { morph } = (window as any).kerf;
      const details = (key: string) =>
        `<div data-key="${key}"><details><summary>${key}</summary><input class="field"></details></div>`;
      const root = document.createElement('main');
      root.innerHTML = `${details('one')}${details('two')}${details('three')}`;
      document.body.append(root);
      const moved = root.querySelector<HTMLElement>('[data-key="three"]')!;
      const summary = moved.querySelector('summary')!;
      summary.tabIndex = 0;
      summary.focus();
      morph(root, `${details('three')}${details('one')}${details('two')}`);
      const field = moved.querySelector<HTMLInputElement>('.field')!;
      return {
        first: root.firstElementChild === moved,
        open: moved.querySelector('details')!.open,
        fieldVisible: field.checkVisibility(),
        focused: document.activeElement === summary,
      };
    }),
  ).toEqual({
    first: true,
    open: false,
    fieldVisible: false,
    focused: true,
  });
});

test('keyed reorders keep the scroll offsets of moved scroll containers (all engines)', async ({
  page,
}) => {
  // KF-F3Z229: a genuine reorder must move a keyed node. Without moveBefore
  // (WebKit) insertBefore detaches it and resets its scrollers; kerf saves and
  // restores their offsets around the move.
  expect(
    await page.evaluate(async () => {
      const { morph, mount, each, signal } = (window as any).kerf;
      const { jsx } = (window as any).jsxRuntime;
      const lines = Array.from(
        { length: 60 },
        (_, i) => `<p>Line ${i}</p>`,
      ).join('');
      const pane = (key: string) =>
        `<section data-key="${key}"><div class="list" style="height:120px;overflow:auto">${lines}</div></section>`;
      const scrollTo = (el: HTMLElement, top: number) =>
        new Promise<void>((resolve) => {
          el.addEventListener('scroll', () => resolve(), { once: true });
          el.scrollTop = top;
        });
      const frame = () =>
        new Promise((resolve) => globalThis.requestAnimationFrame(resolve));

      const root = document.createElement('main');
      root.innerHTML = pane('one') + pane('two');
      document.body.append(root);
      const [one, two] = root.querySelectorAll<HTMLElement>('.list');
      await scrollTo(one, 150);
      await scrollTo(two, 260);
      morph(root, pane('two') + pane('one'));

      const listHost = document.createElement('div');
      document.body.append(listHost);
      const items = { a: { id: 'a' }, b: { id: 'b' }, c: { id: 'c' } };
      const rows = signal([items.a, items.b, items.c]);
      mount(listHost, () =>
        jsx('ul', {
          children: each(
            rows.value,
            ({ id }: { id: string }) =>
              jsx('li', {
                'data-key': id,
                children: jsx('div', {
                  class: 'row-list',
                  style: 'height:60px;overflow:auto',
                  children: jsx('div', { style: 'height:600px', children: id }),
                }),
              }),
            ({ id }: { id: string }) => id,
          ),
        }),
      );
      const rowList = listHost.querySelector<HTMLElement>(
        '[data-key="a"] .row-list',
      )!;
      await scrollTo(rowList, 90);
      rows.value = [items.c, items.b, items.a];
      await frame();

      return {
        order: [...root.children].map((el) => el.getAttribute('data-key')),
        one: one.scrollTop,
        two: two.scrollTop,
        rowMoved: listHost.querySelector('li')!.getAttribute('data-key'),
        row: rowList.scrollTop,
      };
    }),
  ).toEqual({
    order: ['two', 'one'],
    one: 150,
    two: 260,
    rowMoved: 'c',
    row: 90,
  });
});

test('where moveBefore is supported, a running CSS animation survives the reorder without restarting', async ({
  page,
}) => {
  const supportsMoveBefore = await page.evaluate(
    () =>
      typeof (Element.prototype as { moveBefore?: unknown }).moveBefore ===
      'function',
  );
  test.skip(
    !supportsMoveBefore,
    'engine has no Node.prototype.moveBefore — insertBefore fallback restarts animations by design',
  );

  // Let the animation run so its clock is well past zero: poll the clock
  // itself rather than sleeping a fixed interval.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const bar = document.querySelector('li[data-key="b"] .bar');
        return Number(bar?.getAnimations()[0]?.currentTime ?? 0);
      }),
    )
    .toBeGreaterThan(250);

  const before = await page.evaluate(() => {
    const bar = document.querySelector('li[data-key="b"] .bar') as HTMLElement;
    const anim = bar.getAnimations()[0];
    return {
      currentTime: Number(anim.currentTime),
      startTime: Number(anim.startTime),
    };
  });
  expect(before.currentTime).toBeGreaterThan(0);

  // Reorder — row `b` moves. With moveBefore the animation clock keeps ticking;
  // with insertBefore it would reset to ~0 (a fresh Animation, new startTime).
  await page.evaluate(() => {
    const { a, b, c } = (window as any)._order;
    (window as any)._rows.value = [c, b, a];
  });

  const after = await page.evaluate(() => {
    const bar = document.querySelector('li[data-key="b"] .bar') as HTMLElement;
    const anim = bar.getAnimations()[0];
    return {
      currentTime: Number(anim.currentTime),
      startTime: Number(anim.startTime),
    };
  });

  // The animation did NOT restart: its clock is at or beyond where it was, and
  // its startTime (the moment it began on the timeline) is unchanged.
  expect(after.currentTime).toBeGreaterThanOrEqual(before.currentTime - 1);
  expect(after.startTime).toBeCloseTo(before.startTime, 0);
});
