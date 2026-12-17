import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TabBar } from '../../src/components/navigation/tab-bar/tab-bar.js';
import {
  reorderTabs,
  wireTabBars,
} from '../../src/components/navigation/tab-bar/wiring/wire-tab-bars.js';
import { TabBarItem } from '../../src/components/navigation/tab-bar-item/tab-bar-item.js';

const roots: HTMLElement[] = [];
let originalScrollIntoView: typeof Element.prototype.scrollIntoView;

function bar(id = 'documents', snapTabs = false) {
  const root = document.createElement('div');
  root.innerHTML = String(
    TabBar({
      id,
      label: 'Documents',
      snapTabs,
      children: [
        TabBarItem({
          id: 'one',
          name: 'One',
          selected: true,
          draggable: true,
          rootAttributes: { 'data-domain-tab': 'one' },
        }),
        TabBarItem({
          id: 'two',
          name: 'Two',
          draggable: true,
          rootAttributes: { 'data-domain-tab': 'two' },
        }),
        TabBarItem({
          id: 'three',
          name: 'Three',
          draggable: true,
          rootAttributes: { 'data-domain-tab': 'three' },
        }),
      ],
    }),
  );
  document.body.append(root);
  roots.push(root);
  return root;
}

beforeEach(() => {
  originalScrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Element.prototype.scrollIntoView = originalScrollIntoView;
  for (const root of roots.splice(0)) root.remove();
});

describe('TabBar wiring', () => {
  it('exposes the disabled close reason and skips close shortcuts without disabling reorder', () => {
    const root = bar();
    const strip = root.querySelector('[data-kui-tab-list]')!;
    strip.firstElementChild!.outerHTML = String(
      TabBarItem({
        id: 'one',
        name: 'One',
        description: 'Workspace',
        closeDisabledReason: ' Read-only access. ',
        draggable: true,
      }),
    );
    const tab = strip.firstElementChild!;
    const button = tab.querySelector<HTMLButtonElement>('[role="tab"]')!;
    const close = tab.querySelector<HTMLButtonElement>(
      '.kui-tab-bar-item__close',
    )!;
    expect(close.disabled).toBe(true);
    expect(close.getAttribute('aria-disabled')).toBe('true');
    expect(close.getAttribute('aria-description')).toBe('Read-only access.');
    expect(close.title).toBe('Read-only access.');
    expect(close.hasAttribute('data-action')).toBe(false);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-description')).toBe(
      'Workspace\nRead-only access.',
    );
    expect(button.getAttribute('aria-keyshortcuts')).toBe(
      'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight',
    );
    expect(tab.getAttribute('draggable')).toBe('true');

    const stop = wireTabBars(root, { onReorder: vi.fn() });
    const click = vi.spyOn(close, 'click');
    for (const key of ['Delete', 'Backspace']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      });
      button.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    expect(click).not.toHaveBeenCalled();
    stop();
  });

  it.each([
    { pending: true },
    { pending: true, draggable: true, disabled: true },
    { pending: true, draggable: true, placeholder: true },
  ])(
    'keeps unavailable or non-opted-in pending tabs undraggable (%j)',
    (props) => {
      const root = bar();
      const strip = root.querySelector('[data-kui-tab-list]')!;
      strip.firstElementChild!.outerHTML = String(
        TabBarItem({ id: 'one', name: 'One', ...props }),
      );
      const tab = strip.firstElementChild!;
      const button = tab.querySelector<HTMLButtonElement>('[role="tab"]')!;
      expect(tab.getAttribute('draggable')).toBe('false');
      expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);

      const onReorder = vi.fn();
      const stop = wireTabBars(root, { onReorder });
      button.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          altKey: true,
          shiftKey: true,
          bubbles: true,
        }),
      );
      expect(onReorder).not.toHaveBeenCalled();
      stop();
    },
  );

  it('reorders immutably before and after and leaves invalid requests unchanged', () => {
    const items = ['one', 'two', 'three'];
    expect(
      reorderTabs(items, (item) => item, 'three', 'one', 'before'),
    ).toEqual(['three', 'one', 'two']);
    expect(reorderTabs(items, (item) => item, 'one', 'two', 'after')).toEqual([
      'two',
      'one',
      'three',
    ]);
    expect(reorderTabs(items, (item) => item, 'one', 'one', 'after')).toEqual(
      items,
    );
    expect(
      reorderTabs(items, (item) => item, 'missing', 'two', 'after'),
    ).toEqual(items);
    expect(
      reorderTabs(items, (item) => item, 'one', 'missing', 'after'),
    ).toEqual(items);
    expect(reorderTabs(items, (item) => item, 'one', 'two', 'before')).not.toBe(
      items,
    );
  });

  it('restores automatic activation focus after a controlled strip replacement', async () => {
    const root = bar();
    const other = bar('other');
    const stop = wireTabBars(document, { onReorder: vi.fn() });
    root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (!target.matches('[role="tab"]')) return;
      const id = target.closest<HTMLElement>('[data-component="tab-bar-item"]')!
        .dataset.tabId;
      for (const button of root.querySelectorAll('[role="tab"]'))
        button.setAttribute('aria-selected', String(button === target));
      root.replaceChildren(
        ...Array.from(root.childNodes, (node) => node.cloneNode(true)),
      );
      expect(
        root.querySelector(
          `[data-component="tab-bar-item"][data-tab-id="${id}"] [role="tab"]`,
        ),
      ).not.toBe(target);
    });
    root.querySelector<HTMLElement>('[role="tab"]')!.focus();
    for (const [key, id] of [
      ['ArrowRight', 'two'],
      ['End', 'three'],
      ['ArrowRight', 'one'],
      ['ArrowLeft', 'three'],
      ['Home', 'one'],
      ['ArrowRight', 'two'],
    ]) {
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );
      await Promise.resolve();
      const replacement = root.querySelector<HTMLElement>(
        `[data-component="tab-bar-item"][data-tab-id="${id}"] [role="tab"]`,
      )!;
      expect(document.activeElement).toBe(replacement);
      expect(replacement.getAttribute('aria-selected')).toBe('true');
      expect(other.contains(document.activeElement)).toBe(false);
    }
    stop();
  });

  it.each(['automatic-activation', 'keyboard-reorder'] as const)(
    'does not restore focus after disposal with pending %s',
    async (transition) => {
      const root = bar();
      const outside = document.createElement('button');
      document.body.append(outside);
      const stop = wireTabBars(root, {
        onReorder: () => {
          root.replaceChildren(
            ...Array.from(root.childNodes, (node) => node.cloneNode(true)),
          );
        },
      });
      if (transition === 'automatic-activation') {
        root.addEventListener('click', (event) => {
          if (!(event.target as Element).matches('[role="tab"]')) return;
          root.replaceChildren(
            ...Array.from(root.childNodes, (node) => node.cloneNode(true)),
          );
        });
      }
      const source = root.querySelector<HTMLButtonElement>('[role="tab"]')!;
      source.focus();
      source.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          altKey: transition === 'keyboard-reorder',
          shiftKey: transition === 'keyboard-reorder',
          bubbles: true,
        }),
      );
      stop();
      outside.focus();
      await Promise.resolve();
      expect(document.activeElement).toBe(outside);
    },
  );

  it('navigates, closes, and reports keyboard reorder while preserving tab focus', async () => {
    const root = bar();
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[1]);
    tabs[1]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[0]);
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[2]);
    const close = vi.spyOn(
      root.querySelector<HTMLButtonElement>(
        '[data-tab-id="three"].kui-tab-bar-item__close',
      )!,
      'click',
    );
    tabs[2]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }),
    );
    expect(close).toHaveBeenCalledOnce();
    tabs[1]!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        altKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
    expect(onReorder).toHaveBeenCalledWith({
      barId: 'documents',
      sourceId: 'two',
      targetId: 'three',
      position: 'after',
      source: 'keyboard',
    });
    tabs[2]!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
    expect(onReorder).toHaveBeenCalledWith({
      barId: 'documents',
      sourceId: 'three',
      targetId: 'two',
      position: 'before',
      source: 'keyboard',
    });
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[2]);
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await Promise.resolve();
    expect(document.activeElement).toBe(tabs[2]);
    stop();
  });

  it('skips disabled tabs through disable, empty, refill, and controlled selection', async () => {
    const root = bar();
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    let tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    tabs[1]!.disabled = true;
    tabs[1]!.tabIndex = -1;
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[2]);
    tabs[2]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[0]);
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[2]);
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        altKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
    expect(onReorder).toHaveBeenCalledWith(
      expect.objectContaining({ targetId: 'three' }),
    );

    tabs.forEach((tab) => {
      tab.disabled = true;
      tab.tabIndex = -1;
    });
    const unchanged = document.activeElement;
    tabs[2]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(document.activeElement).toBe(unchanged);
    root.querySelector('[data-component="tab-bar"]')!.remove();
    root.innerHTML = String(
      TabBar({
        id: 'documents',
        label: 'Documents',
        children: [
          TabBarItem({
            id: 'one',
            name: 'One',
            disabled: true,
            selected: true,
          }),
          TabBarItem({ id: 'two', name: 'Two', selected: false }),
        ],
      }),
    );
    tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    expect(tabs[0]!.disabled).toBe(true);
    tabs[1]!.focus();
    tabs[1]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[1]);
    tabs[0]!.disabled = false;
    tabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    tabs[1]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(document.activeElement).toBe(tabs[0]);
    await Promise.resolve();
    stop();
  });

  it('rejects pointer reordering when a source or target becomes disabled', () => {
    const root = bar();
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    const source = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="one"]',
    )!;
    const target = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="two"]',
    )!;
    const third = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="three"]',
    )!;
    const sourceButton =
      source.querySelector<HTMLButtonElement>('[role="tab"]')!;
    const targetButton =
      target.querySelector<HTMLButtonElement>('[role="tab"]')!;
    sourceButton.disabled = true;
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    expect(source.hasAttribute('data-tab-dragging')).toBe(false);
    sourceButton.disabled = false;
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    targetButton.disabled = true;
    target.dispatchEvent(
      new Event('dragover', { bubbles: true, cancelable: true }),
    );
    expect(target.hasAttribute('data-tab-drop-position')).toBe(false);
    target.dispatchEvent(
      new Event('drop', { bubbles: true, cancelable: true }),
    );
    expect(onReorder).not.toHaveBeenCalled();
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    sourceButton.disabled = true;
    third.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
    expect(onReorder).not.toHaveBeenCalled();
    // A drag over bare text in the bar (not an element) offers no drop.
    const text = document.createTextNode('gap');
    root.append(text);
    const overText = new Event('dragover', { bubbles: true, cancelable: true });
    text.dispatchEvent(overText);
    expect(overText.defaultPrevented).toBe(false);
    stop();
  });

  function activationBar(id: string, activation?: 'automatic' | 'manual') {
    const root = document.createElement('div');
    root.innerHTML = String(
      TabBar({
        id,
        label: id,
        activation,
        children: [
          TabBarItem({ id: 'one', name: 'One', selected: true }),
          TabBarItem({ id: 'two', name: 'Two' }),
        ],
      }),
    );
    document.body.append(root);
    roots.push(root);
    return [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  }

  it('activates on arrow by default but only moves roving focus in manual mode', () => {
    const autoTabs = activationBar('auto');
    const stopAuto = wireTabBars(document.body, { onReorder: vi.fn() });
    const autoClick = vi.spyOn(autoTabs[1]!, 'click');
    autoTabs[0]!.focus();
    autoTabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(autoTabs[1]); // focus moved
    expect(autoClick).toHaveBeenCalledOnce(); // AND selected
    stopAuto();

    const manualTabs = activationBar('manual');
    const stopManual = wireTabBars(document.body, {
      onReorder: vi.fn(),
      activation: 'manual',
    });
    const manualClick = vi.spyOn(manualTabs[1]!, 'click');
    manualTabs[0]!.focus();
    manualTabs[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(manualTabs[1]); // focus moved
    expect(manualClick).not.toHaveBeenCalled(); // but NOT selected
    // Enter / Space activate natively on the tab <button>; an explicit click still selects.
    manualTabs[1]!.click();
    expect(manualClick).toHaveBeenCalledOnce();
    stopManual();
  });

  it('lets a per-bar data-tab-activation attribute override the wireTabBars option', () => {
    // Bar attribute forces manual even though the option is the default automatic.
    const manualBar = activationBar('manual-attr', 'manual');
    expect(
      manualBar[0]!
        .closest('[data-component="tab-bar"]')!
        .getAttribute('data-tab-activation'),
    ).toBe('manual');
    const stopA = wireTabBars(document.body, { onReorder: vi.fn() });
    const manualClick = vi.spyOn(manualBar[1]!, 'click');
    manualBar[0]!.focus();
    manualBar[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(manualBar[1]);
    expect(manualClick).not.toHaveBeenCalled();
    stopA();

    // Bar attribute forces automatic even though the option is manual.
    const autoBar = activationBar('auto-attr', 'automatic');
    const stopB = wireTabBars(document.body, {
      onReorder: vi.fn(),
      activation: 'manual',
    });
    const autoClick = vi.spyOn(autoBar[1]!, 'click');
    autoBar[0]!.focus();
    autoBar[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(autoClick).toHaveBeenCalledOnce();
    stopB();
  });

  it('reports only same-bar pointer drops and clears transient markers', () => {
    const root = bar();
    const other = bar('other');
    root.append(...other.childNodes);
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    const source = root.querySelector<HTMLElement>(
      '[data-tab-bar-id="documents"] .kui-tab-bar-item[data-tab-id="one"]',
    )!;
    const target = root.querySelector<HTMLElement>(
      '[data-tab-bar-id="documents"] .kui-tab-bar-item[data-tab-id="two"]',
    )!;
    const crossBar = root.querySelector<HTMLElement>(
      '[data-tab-bar-id="other"] .kui-tab-bar-item[data-tab-id="two"]',
    )!;
    Object.defineProperty(target, 'getBoundingClientRect', {
      value: () => ({
        left: 0,
        width: 100,
        right: 100,
        top: 0,
        bottom: 32,
        height: 32,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    const transfer = { effectAllowed: '', dropEffect: '', setData: vi.fn() };
    const start = new Event('dragstart', { bubbles: true });
    Object.defineProperty(start, 'dataTransfer', { value: transfer });
    source.dispatchEvent(start);
    expect(source.dataset.domainTab).toBe('one');
    expect(source.dataset.tabDragging).toBe('true');
    expect(transfer.effectAllowed).toBe('move');
    expect(transfer.setData).toHaveBeenCalledWith(
      'application/x-kerf-tab',
      'documents:one',
    );
    crossBar.dispatchEvent(
      new Event('dragover', { bubbles: true, cancelable: true }),
    );
    expect(crossBar.hasAttribute('data-tab-drop-position')).toBe(false);
    const over = new Event('dragover', { bubbles: true, cancelable: true });
    Object.defineProperty(over, 'clientX', { value: 75 });
    Object.defineProperty(over, 'dataTransfer', { value: transfer });
    target.dispatchEvent(over);
    expect(target.getAttribute('data-tab-drop-position')).toBe('after');
    expect(target.dataset.domainTab).toBe('two');
    expect(transfer.dropEffect).toBe('move');
    const third = root.querySelector<HTMLElement>(
      '[data-tab-bar-id="documents"] .kui-tab-bar-item[data-tab-id="three"]',
    )!;
    Object.defineProperty(third, 'getBoundingClientRect', {
      value: () => ({
        left: 0,
        width: 100,
        right: 100,
        top: 0,
        bottom: 32,
        height: 32,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    const overBefore = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(overBefore, 'clientX', { value: 25 });
    third.dispatchEvent(overBefore);
    expect(target.hasAttribute('data-tab-drop-position')).toBe(false);
    expect(third.getAttribute('data-tab-drop-position')).toBe('before');
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'clientX', { value: 75 });
    target.dispatchEvent(drop);
    expect(onReorder).toHaveBeenCalledWith({
      barId: 'documents',
      sourceId: 'one',
      targetId: 'two',
      position: 'after',
      source: 'pointer',
    });
    expect(
      root.querySelector('[data-tab-dragging], [data-tab-drop-position]'),
    ).toBeNull();
    expect(source.dataset.domainTab).toBe('one');
    const startBefore = new Event('dragstart', { bubbles: true });
    source.dispatchEvent(startBefore);
    const dropBefore = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(dropBefore, 'clientX', { value: 25 });
    target.dispatchEvent(dropBefore);
    expect(onReorder).toHaveBeenCalledWith({
      barId: 'documents',
      sourceId: 'one',
      targetId: 'two',
      position: 'before',
      source: 'pointer',
    });
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    crossBar.dispatchEvent(
      new Event('drop', { bubbles: true, cancelable: true }),
    );
    expect(
      root.querySelector('[data-tab-dragging], [data-tab-drop-position]'),
    ).toBeNull();
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    const disposeOver = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(disposeOver, 'clientX', { value: 75 });
    target.dispatchEvent(disposeOver);
    expect(source.dataset.tabDragging).toBe('true');
    expect(target.dataset.tabDropPosition).toBe('after');
    stop();
    expect(
      root.querySelector('[data-tab-dragging], [data-tab-drop-position]'),
    ).toBeNull();
    expect(source.dataset.domainTab).toBe('one');
    expect(target.dataset.domainTab).toBe('two');
  });

  it('continuously scrolls a dragged tab toward either visible strip edge', () => {
    const root = bar();
    const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
    const source = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="one"]',
    )!;
    Object.defineProperties(strip, {
      clientWidth: { configurable: true, value: 200 },
      scrollWidth: { configurable: true, value: 600 },
    });
    Object.defineProperty(strip, 'getBoundingClientRect', {
      value: () => ({
        left: 0,
        width: 200,
        right: 200,
        top: 0,
        bottom: 40,
        height: 40,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    strip.scrollLeft = 100;
    let frame: FrameRequestCallback | undefined;
    let frameId = 0;
    const request = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        frame = callback;
        return ++frameId;
      });
    const cancel = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
    const stop = wireTabBars(root, { onReorder: vi.fn() });
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));

    const towardEnd = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(towardEnd, 'clientX', { value: 198 });
    strip.dispatchEvent(towardEnd);
    expect(towardEnd.defaultPrevented).toBe(true);
    expect(strip.dataset.tabAutoscroll).toBe('end');
    expect(request).toHaveBeenCalledOnce();
    const endFrame = frame!;
    endFrame(16);
    expect(strip.scrollLeft).toBeGreaterThan(100);
    expect(request).toHaveBeenCalledTimes(2);

    const boundaryFrame = frame!;
    strip.scrollLeft = 400;
    boundaryFrame(32);
    expect(strip.hasAttribute('data-tab-autoscroll')).toBe(false);

    strip.scrollLeft = 100;
    strip.dispatchEvent(towardEnd);
    strip.dispatchEvent(towardEnd);

    const centered = new Event('dragover', { bubbles: true, cancelable: true });
    Object.defineProperty(centered, 'clientX', { value: 100 });
    strip.dispatchEvent(centered);
    expect(strip.hasAttribute('data-tab-autoscroll')).toBe(false);
    expect(cancel).toHaveBeenCalledOnce();

    const towardStart = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(towardStart, 'clientX', { value: 2 });
    strip.scrollLeft = 0;
    strip.dispatchEvent(towardStart);
    expect(strip.hasAttribute('data-tab-autoscroll')).toBe(false);
    strip.scrollLeft = 100;
    strip.dispatchEvent(towardStart);
    expect(strip.dataset.tabAutoscroll).toBe('start');
    const startFrame = frame!;
    startFrame(32);
    expect(strip.scrollLeft).toBeLessThan(100);
    strip.remove();
    const missingStrip = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(missingStrip, 'clientX', { value: 100 });
    root
      .querySelector('[data-component="tab-bar"]')!
      .dispatchEvent(missingStrip);
    root.dispatchEvent(new Event('dragend', { bubbles: true }));
    expect(strip.hasAttribute('data-tab-autoscroll')).toBe(false);
    stop();
  });

  it('clears drag state when a re-render detaches the dragged tab before dragend (KF-XJPZJ3)', () => {
    const root = bar();
    const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
    const source = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="one"]',
    )!;
    const target = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="three"]',
    )!;
    Object.defineProperties(strip, {
      clientWidth: { configurable: true, value: 200 },
      scrollWidth: { configurable: true, value: 600 },
    });
    Object.defineProperty(strip, 'getBoundingClientRect', {
      value: () => ({
        left: 0,
        width: 200,
        right: 200,
        top: 0,
        bottom: 40,
        height: 40,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    strip.scrollLeft = 100;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    const cancel = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    source.dispatchEvent(new Event('dragstart', { bubbles: true }));
    const nearEnd = new Event('dragover', { bubbles: true, cancelable: true });
    Object.defineProperty(nearEnd, 'clientX', { value: 198 });
    target.dispatchEvent(nearEnd);
    expect(strip.dataset.tabAutoscroll).toBe('end');
    expect(target.dataset.tabDropPosition).toBeDefined();

    // A controlled re-render replaces the dragged tab; the browser then fires
    // dragend on the detached source, which never reaches the root.
    const replacement = source.cloneNode(true) as HTMLElement;
    source.replaceWith(replacement);
    source.dispatchEvent(new Event('dragend', { bubbles: true }));

    expect(strip.hasAttribute('data-tab-autoscroll')).toBe(false);
    expect(cancel).toHaveBeenCalled();
    expect(root.querySelector('[data-tab-drop-position]')).toBeNull();
    expect(root.querySelector('[data-tab-dragging]')).toBeNull();
    // No drag is underway any more: a stray dragover is not claimed.
    const stray = new Event('dragover', { bubbles: true, cancelable: true });
    Object.defineProperty(stray, 'clientX', { value: 100 });
    target.dispatchEvent(stray);
    expect(stray.defaultPrevented).toBe(false);
    stop();
  });

  it('starts each drag fresh even when the previous one never ended (KF-XJPZJ3)', () => {
    const root = bar();
    const [one, two, three] =
      root.querySelectorAll<HTMLElement>('.kui-tab-bar-item');
    const stop = wireTabBars(root, { onReorder: vi.fn() });
    one.dispatchEvent(new Event('dragstart', { bubbles: true }));
    expect(one.dataset.tabDragging).toBe('true');
    // The first drag's dragend was lost; a new drag begins from another tab.
    two.dispatchEvent(new Event('dragstart', { bubbles: true }));
    expect(one.hasAttribute('data-tab-dragging')).toBe(false);
    expect(two.dataset.tabDragging).toBe('true');
    expect(three.hasAttribute('data-tab-dragging')).toBe(false);
    stop();
  });

  it('titles a tab with its full name only while the name is ellipsized (KF-VQ1Z8H)', () => {
    const root = bar();
    const dispose = wireTabBars(root, { onReorder: () => {} });
    const tab = root.querySelector<HTMLElement>('[data-tab-id="two"]')!;
    const button = tab.querySelector<HTMLElement>('[role="tab"]')!;
    const name = tab.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
    let scrollWidth = 40;
    let clientWidth = 40;
    Object.defineProperty(name, 'scrollWidth', { get: () => scrollWidth });
    Object.defineProperty(name, 'clientWidth', { get: () => clientWidth });
    const hover = (target: Element) =>
      target.dispatchEvent(new Event('pointerover', { bubbles: true }));

    // Fits: no title.
    hover(name);
    expect(button.hasAttribute('title')).toBe(false);
    // Narrowed: the tab gains its full name, and keeps it on another hover.
    clientWidth = 24;
    hover(name);
    expect(button.getAttribute('title')).toBe('Two');
    hover(button);
    expect(button.getAttribute('title')).toBe('Two');
    // A re-render that drops the attribute gets it back on the next hover.
    button.removeAttribute('title');
    hover(tab);
    expect(button.getAttribute('title')).toBe('Two');
    // Widened again: the title goes, but an application's own title stays.
    clientWidth = 40;
    hover(name);
    expect(button.hasAttribute('title')).toBe(false);
    button.setAttribute('title', 'Application hint');
    hover(name);
    expect(button.getAttribute('title')).toBe('Application hint');
    button.removeAttribute('title');

    // A visually hidden (icon-only) name is never truncated text.
    clientWidth = 1;
    name.style.position = 'absolute';
    hover(name);
    expect(button.hasAttribute('title')).toBe(false);
    name.style.position = '';
    // Hovering outside any tab does nothing.
    hover(root.querySelector('[role="tablist"]')!);

    dispose();
    hover(name);
    expect(button.hasAttribute('title')).toBe(false);
  });

  // KF-SDNA0Z: a middle-truncated name ellipsizes its head, not its box.
  it('titles a tab whose middle-truncated head is ellipsized', () => {
    const root = bar();
    const dispose = wireTabBars(root, { onReorder: () => {} });
    const tab = root.querySelector<HTMLElement>('[data-tab-id="two"]')!;
    const button = tab.querySelector<HTMLElement>('[role="tab"]')!;
    const name = tab.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
    name.innerHTML =
      '<span class="kui-tab-bar-item__name-head">src/lib</span><span class="kui-tab-bar-item__name-tail">/two.ts</span>';
    const head = name.firstElementChild as HTMLElement;
    let headClient = 60;
    Object.defineProperty(name, 'scrollWidth', { get: () => 40 });
    Object.defineProperty(name, 'clientWidth', { get: () => 40 });
    Object.defineProperty(head, 'scrollWidth', { get: () => 60 });
    Object.defineProperty(head, 'clientWidth', { get: () => headClient });
    const hover = () =>
      head.dispatchEvent(new Event('pointerover', { bubbles: true }));
    hover();
    expect(button.hasAttribute('title')).toBe(false);
    headClient = 20;
    hover();
    expect(button.getAttribute('title')).toBe('src/lib/two.ts');
    dispose();
  });

  it('titles both lines when only a tab description is clipped', () => {
    const root = bar();
    const dispose = wireTabBars(root, { onReorder: () => {} });
    const tab = root.querySelector<HTMLElement>('[data-tab-id="two"]')!;
    const button = tab.querySelector<HTMLElement>('[role="tab"]')!;
    const detail = document.createElement('span');
    detail.className = 'kui-tab-bar-item__description-text';
    detail.textContent = 'Remote workspace';
    button.setAttribute('aria-label', 'Two');
    button.setAttribute('aria-description', 'Remote workspace');
    button.append(detail);
    let width = 24;
    Object.defineProperty(detail, 'scrollWidth', { get: () => 90 });
    Object.defineProperty(detail, 'clientWidth', { get: () => width });
    const hover = () =>
      detail.dispatchEvent(new Event('pointerover', { bubbles: true }));
    hover();
    expect(button.getAttribute('title')).toBe('Two\nRemote workspace');
    width = 90;
    hover();
    expect(button.hasAttribute('title')).toBe(false);
    dispose();
  });

  it('ignores malformed and non-draggable tabs and removes listeners on disposal', () => {
    const root = bar();
    const onReorder = vi.fn();
    const stop = wireTabBars(root, { onReorder });
    const tab = root.querySelector<HTMLElement>(
      '.kui-tab-bar-item[data-tab-id="one"]',
    )!;
    tab.setAttribute('draggable', 'false');
    tab.dispatchEvent(new Event('dragstart', { bubbles: true }));
    root.insertAdjacentHTML(
      'beforeend',
      '<button role="tab">Malformed</button>',
    );
    root.lastElementChild!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    root.lastElementChild!.dispatchEvent(
      new FocusEvent('focusin', { bubbles: true }),
    );
    root.insertAdjacentHTML(
      'beforeend',
      '<div data-component="tab-bar-item" draggable="true" data-tab-id="orphan"><button role="tab">Orphan</button></div>',
    );
    root.lastElementChild!.dispatchEvent(
      new Event('dragstart', { bubbles: true }),
    );
    const tabs = root.querySelector('[data-kui-tab-list]')!;
    tabs.insertAdjacentHTML(
      'beforeend',
      '<div data-component="tab-bar-item" draggable="true"><button role="tab">No id</button></div>',
    );
    tabs.lastElementChild!.dispatchEvent(
      new Event('dragstart', { bubbles: true }),
    );
    const barRoot = root.querySelector<HTMLElement>(
      '[data-component="tab-bar"]',
    )!;
    barRoot.insertAdjacentHTML(
      'beforeend',
      '<div data-component="tab-bar-item" data-tab-id="outside" draggable="true"><button role="tab">Outside list</button></div>',
    );
    barRoot
      .lastElementChild!.querySelector('[role="tab"]')!
      .dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
    const savedBarId = barRoot.dataset.tabBarId;
    delete barRoot.dataset.tabBarId;
    root
      .querySelector('.kui-tab-bar-item')!
      .dispatchEvent(new Event('dragstart', { bubbles: true }));
    barRoot.dataset.tabBarId = savedBarId!;
    const fixedMarkup = String(
      TabBarItem({ id: 'fixed', name: 'Fixed', closable: false }),
    );
    tabs.insertAdjacentHTML('beforeend', fixedMarkup);
    tabs
      .lastElementChild!.querySelector('[role="tab"]')!
      .dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }),
      );
    tabs.lastElementChild!.querySelector('[role="tab"]')!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
    stop();
    root.querySelector('[role="tab"]')!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        altKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
    expect(onReorder).not.toHaveBeenCalled();

    const documentStop = wireTabBars(document, { onReorder });
    document.dispatchEvent(new Event('dragstart'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    document.dispatchEvent(new FocusEvent('focusin'));
    documentStop();
  });

  describe('revealing an application-driven selection', () => {
    // These cases read each settled position synchronously; reduced motion
    // settles instantly instead of gliding (see "settling a snap strip").
    beforeEach(() => {
      vi.stubGlobal(
        'matchMedia',
        (query: string) =>
          ({ matches: query.includes('reduce') }) as MediaQueryList,
      );
    });

    it.each(['ltr', 'rtl'])(
      'keeps an oversized tab scrollable within its snap range in %s',
      async (direction) => {
        const root = bar('content-width', true);
        const barRoot = root.querySelector<HTMLElement>('[data-tab-bar-id]')!;
        const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
        const [first, selected, last] = [...strip.children] as HTMLElement[];
        const button = selected!.querySelector('[role="tab"]')!;
        barRoot.dataset.allocation = 'content';
        strip.style.direction = direction;
        strip.dataset.wholeTabs = '';
        first!.dataset.selected = 'false';
        first!
          .querySelector('[role="tab"]')!
          .setAttribute('aria-selected', 'false');
        selected!.dataset.selected = 'true';
        button.setAttribute('aria-selected', 'true');
        let width = 100;
        Object.defineProperties(strip, {
          clientWidth: { get: () => width },
          scrollWidth: { value: 350 },
        });
        vi.spyOn(strip, 'getBoundingClientRect').mockImplementation(
          () => new DOMRect(0, 0, width, 40),
        );
        const sign = direction === 'rtl' ? -1 : 1;
        const setRect = (tab: HTMLElement, start: number, tabWidth: number) =>
          vi
            .spyOn(tab, 'getBoundingClientRect')
            .mockImplementation(
              () =>
                new DOMRect(
                  (sign < 0 ? width - start - tabWidth : start) -
                    strip.scrollLeft,
                  0,
                  tabWidth,
                  40,
                ),
            );
        setRect(first!, 0, 70);
        setRect(selected!, 70, 220);
        setRect(last!, 290, 60);
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        expect(strip.scrollLeft).toBe(sign * 70);
        expect(selected!.hasAttribute('data-tab-clipped')).toBe(false);

        // Settling follows the direction of travel (KF-AR6BVR): back from
        // the selected tab's start to the first tab, a stop inside the
        // oversized tab's range stays, forward past its end to the last tab,
        // and back from there to the end of the oversized tab's range.
        for (const [position, expected] of [
          [40, 0],
          [120, 120],
          [235, 290],
          [235, 190],
        ]) {
          strip.scrollLeft = sign * position!;
          strip.dispatchEvent(new Event('scrollend'));
          expect(Math.abs(strip.scrollLeft)).toBe(expected);
          expect(selected!.hasAttribute('data-tab-clipped')).toBe(false);
        }
        strip.scrollLeft = sign * 300;
        strip.dispatchEvent(new Event('scroll'));
        expect(selected!.hasAttribute('data-tab-clipped')).toBe(true);

        width = 320;
        strip.dataset.wholeTabs = 'whole';
        await Promise.resolve();
        width = 100;
        delete strip.dataset.snapTabs;
        await Promise.resolve();
        expect(strip.scrollLeft).toBe(sign * 70);

        // Focusing a content-width tab also reveals its start without snapping.
        delete strip.dataset.wholeTabs;
        await Promise.resolve();
        strip.scrollLeft = 0;
        (button as HTMLElement).focus();
        expect(strip.scrollLeft).toBe(sign * 70);

        const lastButton = last!.querySelector<HTMLElement>('[role="tab"]')!;
        lastButton.focus();
        selected!.dataset.selected = 'false';
        button.setAttribute('aria-selected', 'false');
        last!.dataset.selected = 'true';
        lastButton.setAttribute('aria-selected', 'true');
        await Promise.resolve();
        expect(document.activeElement).toBe(lastButton);
        expect(strip.scrollLeft).toBe(sign * 250);
        stop();
      },
    );

    it('updates whole-tab visibility on scroll, focus, morph, and mode changes', async () => {
      const root = bar('whole-tabs', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const tabs = [
        ...strip.querySelectorAll<HTMLElement>('.kui-tab-bar-item'),
      ];
      const buttons = [...strip.querySelectorAll<HTMLElement>('[role="tab"]')];
      const clipped = () =>
        tabs.map((tab) => tab.hasAttribute('data-tab-clipped'));
      const rect = (left: number, right: number) =>
        ({ left, right }) as DOMRect;
      strip.setAttribute('data-whole-tabs', '');
      Object.defineProperties(strip, {
        clientWidth: { value: 160 },
        scrollWidth: { value: 240 },
      });
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 160));
      tabs.forEach((tab, index) => {
        vi.spyOn(tab, 'getBoundingClientRect').mockImplementation(() =>
          rect(
            80 * index - strip.scrollLeft,
            80 * (index + 1) - strip.scrollLeft,
          ),
        );
      });
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      expect(clipped()).toEqual([false, false, true]);

      strip.scrollLeft = 40;
      strip.dispatchEvent(new Event('scroll'));
      expect(clipped()).toEqual([true, false, true]);
      buttons[1]!.focus();
      expect(strip.scrollLeft).toBe(40);
      buttons[2]!.focus();
      expect(strip.scrollLeft).toBe(160);
      expect(clipped()).toEqual([true, true, false]);

      const focusFirst = buttons[0]!.focus.bind(buttons[0]);
      const keyboardFocus = vi.spyOn(buttons[0]!, 'focus');
      keyboardFocus.mockImplementationOnce(() => {
        expect(strip.scrollLeft).toBe(0);
        focusFirst();
      });
      buttons[2]!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
      );
      expect(keyboardFocus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(buttons[0]);
      expect(clipped()).toEqual([false, false, true]);

      buttons[2]!.focus();
      tabs[0]!.removeAttribute('data-tab-clipped');
      await Promise.resolve();
      expect(clipped()).toEqual([true, true, false]);
      strip.removeAttribute('data-whole-tabs');
      await Promise.resolve();
      expect(clipped()).toEqual([false, false, false]);
      strip.setAttribute('data-whole-tabs', '');
      await Promise.resolve();
      expect(clipped()).toEqual([true, true, false]);
      stop();
      expect(clipped()).toEqual([false, false, false]);
    });

    it.each([
      ['4px', 4],
      ['2%', 4],
      ['calc(1% + 2px)', 4],
      ['auto', 0],
    ] as const)(
      'reserves end room with inline scroll padding %s',
      (padding, pixels) => {
        const root = bar('padded-snap', true);
        const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
        const last = strip.querySelector<HTMLElement>(
          '.kui-tab-bar-item:last-child',
        )!;
        strip.style.scrollPaddingInlineStart = padding;
        Object.defineProperties(strip, {
          scrollWidth: { value: 260 },
          clientWidth: { value: 200 },
        });
        const append = document.body.append.bind(document.body);
        const measure = vi
          .spyOn(document.body, 'append')
          .mockImplementation((...nodes) => {
            for (const node of nodes) {
              const child =
                node instanceof HTMLElement ? node.firstElementChild : null;
              if (
                child instanceof HTMLElement &&
                child.style.width === 'calc(1% + 2px)'
              )
                vi.spyOn(child, 'getBoundingClientRect').mockReturnValue({
                  width: 4,
                } as DOMRect);
            }
            append(...nodes);
          });
        vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue({
          left: 0,
          right: 200,
        } as DOMRect);
        vi.spyOn(last, 'getBoundingClientRect').mockReturnValue({
          left: 180,
          right: 260,
        } as DOMRect);
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        try {
          expect(
            strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
          ).toBe(`${120 - pixels}px`);
        } finally {
          stop();
          measure.mockRestore();
        }
      },
    );

    it('keeps mouse focus stationary and refreshes snap room for later focus', async () => {
      const root = bar('focus-after-resize', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const last = strip.querySelector<HTMLElement>(
        '.kui-tab-bar-item:last-child',
      )!;
      const button = last.querySelector<HTMLButtonElement>('[role="tab"]')!;
      const extra = () =>
        Number.parseFloat(
          strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
        ) || 0;
      let width = 180;
      let scroll = 0;
      Object.defineProperties(strip, {
        clientWidth: { get: () => width },
        scrollWidth: { get: () => 260 + extra() },
        scrollLeft: {
          get: () => scroll,
          set: (next: number) => {
            scroll = Math.min(next, 260 + extra() - width);
          },
        },
      });
      vi.spyOn(strip, 'getBoundingClientRect').mockImplementation(
        () => ({ left: 0, right: width }) as DOMRect,
      );
      vi.spyOn(last, 'getBoundingClientRect').mockImplementation(
        () =>
          ({ left: 180 - scroll, right: 260 - scroll, width: 80 }) as DOMRect,
      );
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      try {
        expect(extra()).toBe(100);
        width = 230;
        const press = (target: Element, mouseButton = 0) =>
          target.dispatchEvent(
            new MouseEvent('mousedown', { bubbles: true, button: mouseButton }),
          );
        const label = button.querySelector('.kui-tab-bar-item__name')!;
        press(label);
        button.focus();
        expect(extra()).toBe(100);
        expect(scroll).toBe(0);

        // KF-A0JF2K: a context-menu press focuses the tab too and must keep
        // it under the pointer so `contextmenu` reaches the tab.
        button.blur();
        press(label, 2);
        button.focus();
        expect(extra()).toBe(100);
        expect(scroll).toBe(0);

        // A press which does not move focus must not suppress later focus.
        button.blur();
        press(label);
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
        press(root);
        press(label, 1);
        button.focus();
        expect(extra()).toBe(150);
        expect(scroll).toBe(180);
      } finally {
        stop();
      }
    });

    it('updates snap geometry after resize and releases observers when a strip is removed', async () => {
      let frame: FrameRequestCallback | undefined;
      const requestFrame = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => {
          frame = callback;
          return 42;
        });
      const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame');
      const observed: Element[] = [];
      const unobserved: Element[] = [];
      const disconnected = vi.fn();
      let resized: ((entries: Array<{ target: Element }>) => void) | undefined;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: (entries: Array<{ target: Element }>) => void) {
            resized = callback;
          }
          observe(element: Element) {
            observed.push(element);
          }
          unobserve(element: Element) {
            unobserved.push(element);
          }
          disconnect() {
            disconnected();
          }
        },
      );
      const root = bar('resizing', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const tabs = [
        ...strip.querySelectorAll<HTMLElement>('.kui-tab-bar-item'),
      ];
      Object.defineProperty(strip, 'scrollWidth', {
        get: () =>
          260 +
          (Number.parseFloat(
            strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
          ) || 0),
      });
      Object.defineProperty(strip, 'clientWidth', { value: 180 });
      const rect = (left: number, right: number) =>
        ({ left, right }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 180));
      vi.spyOn(tabs[0]!, 'getBoundingClientRect').mockReturnValue(rect(0, 60));
      let lastLeft = 180;
      vi.spyOn(tabs[2]!, 'getBoundingClientRect').mockImplementation(() =>
        rect(lastLeft, lastLeft + 80),
      );
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      expect(observed).toEqual([strip, ...tabs]);
      expect(strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra')).toBe(
        '100px',
      );
      lastLeft = 200;
      resized?.([{ target: strip }]);
      resized?.([{ target: strip }]);
      expect(requestFrame).toHaveBeenCalledOnce();
      expect(strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra')).toBe(
        '100px',
      );
      frame?.(0);
      expect(strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra')).toBe(
        '120px',
      );
      // A resize leaves a frame pending across the removal; disposal cancels it.
      resized?.([{ target: strip }]);
      expect(requestFrame).toHaveBeenCalledTimes(2);
      strip.remove();
      await Promise.resolve();
      expect(unobserved).toEqual([strip, ...tabs]);
      expect(strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra')).toBe(
        '',
      );
      // A report for the released strip schedules nothing more.
      resized?.([{ target: strip }]);
      expect(requestFrame).toHaveBeenCalledTimes(2);
      stop();
      expect(cancelFrame).toHaveBeenCalledWith(42);
      expect(disconnected).toHaveBeenCalledOnce();
    });

    // KF-NNSAT8: an application morph drops the strip's inline style, end
    // room included; the wiring restores the room and the scroll position.
    it('restores snap end room and scroll a morph removes', async () => {
      const root = bar('morphed-snap', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const tabs = [
        ...strip.querySelectorAll<HTMLElement>('.kui-tab-bar-item'),
      ];
      Object.defineProperty(strip, 'scrollWidth', { value: 260 });
      Object.defineProperty(strip, 'clientWidth', { value: 180 });
      const rect = (left: number, right: number) =>
        ({ left, right }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 180));
      vi.spyOn(tabs[2]!, 'getBoundingClientRect').mockReturnValue(
        rect(180, 260),
      );
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const extra = () =>
        strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra');
      expect(extra()).toBe('100px');

      // A morph before the strip ever reported a scroll restores the room.
      strip.removeAttribute('style');
      await Promise.resolve();
      expect(extra()).toBe('100px');

      strip.scrollLeft = 180;
      strip.dispatchEvent(new Event('scroll'));
      // A scroll elsewhere in the root is not a strip position.
      root.dispatchEvent(new Event('scroll'));
      // The morph removes the style and layout clamps the scroll.
      strip.removeAttribute('style');
      strip.scrollLeft = 80;
      await Promise.resolve();
      expect(extra()).toBe('100px');
      expect(strip.scrollLeft).toBe(180);

      // A style change that keeps the room, and a clamp-free morph, move
      // nothing.
      strip.style.color = 'red';
      strip.scrollLeft = 120;
      await Promise.resolve();
      expect(strip.scrollLeft).toBe(120);
      strip.dispatchEvent(new Event('scroll'));
      strip.removeAttribute('style');
      await Promise.resolve();
      expect(extra()).toBe('100px');
      expect(strip.scrollLeft).toBe(120);

      // A strip that leaves snap mode, and a disposed wiring, restore nothing.
      strip.dataset.snapTabs = 'false';
      await Promise.resolve();
      expect(extra()).toBe('');
      strip.setAttribute('style', 'color: red');
      await Promise.resolve();
      expect(extra()).toBe('');
      strip.dataset.snapTabs = 'true';
      await Promise.resolve();
      expect(extra()).not.toBe('');
      stop();
      expect(extra()).toBe('');
      strip.setAttribute('style', 'color: blue');
      await Promise.resolve();
      expect(extra()).toBe('');
    });

    it('aligns RTL snap tabs and handles an empty strip', async () => {
      const root = bar('rtl-snap', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const tabs = [
        ...strip.querySelectorAll<HTMLElement>('.kui-tab-bar-item'),
      ];
      const buttons = root.querySelectorAll<HTMLElement>('[role="tab"]');
      strip.style.direction = 'rtl';
      Object.defineProperty(strip, 'scrollWidth', { value: 220 });
      Object.defineProperty(strip, 'clientWidth', { value: 180 });
      const rect = (left: number, right: number) =>
        ({ left, right }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 180));
      vi.spyOn(tabs[0]!, 'getBoundingClientRect').mockImplementation(() =>
        rect(120 - strip.scrollLeft, 180 - strip.scrollLeft),
      );
      vi.spyOn(tabs[1]!, 'getBoundingClientRect').mockImplementation(() =>
        rect(40 - strip.scrollLeft, 120 - strip.scrollLeft),
      );
      vi.spyOn(tabs[2]!, 'getBoundingClientRect').mockImplementation(() =>
        rect(-40 - strip.scrollLeft, 40 - strip.scrollLeft),
      );
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      expect(strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra')).toBe(
        '100px',
      );
      buttons[0]!.setAttribute('aria-selected', 'false');
      buttons[2]!.setAttribute('aria-selected', 'true');
      await Promise.resolve();
      expect(strip.scrollLeft).toBe(-140);
      strip.scrollLeft = -127;
      strip.dispatchEvent(new Event('scrollend'));
      expect(strip.scrollLeft).toBe(-140);
      strip.scrollLeft = 0;
      strip.dispatchEvent(new Event('scrollend'));
      expect(strip.scrollLeft).toBe(0);
      buttons[2]!.setAttribute('aria-selected', 'false');
      buttons[1]!.setAttribute('aria-selected', 'true');
      await Promise.resolve();
      buttons[1]!.setAttribute('aria-selected', 'false');
      buttons[2]!.setAttribute('aria-selected', 'true');
      await Promise.resolve();
      strip.scrollLeft = -10;
      strip.dispatchEvent(new Event('scrollend'));
      strip.replaceChildren();
      await Promise.resolve();
      strip.dispatchEvent(new Event('scrollend'));
      stop();
    });

    it('snaps LTR tabs without a ResizeObserver', async () => {
      vi.stubGlobal('ResizeObserver', undefined);
      const root = bar('no-resize-observer', true);
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const tabs = [
        ...strip.querySelectorAll<HTMLElement>('.kui-tab-bar-item'),
      ];
      Object.defineProperty(strip, 'scrollWidth', { value: 260 });
      Object.defineProperty(strip, 'clientWidth', { value: 180 });
      const rect = (left: number, right: number) =>
        ({ left, right }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 180));
      vi.spyOn(tabs[2]!, 'getBoundingClientRect').mockImplementation(() =>
        rect(180 - strip.scrollLeft, 260 - strip.scrollLeft),
      );
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const buttons = root.querySelectorAll<HTMLElement>('[role="tab"]');
      buttons[0]!.setAttribute('aria-selected', 'false');
      buttons[2]!.setAttribute('aria-selected', 'true');
      await Promise.resolve();
      expect(strip.scrollLeft).toBe(180);
      strip.dispatchEvent(new Event('scrollend'));
      stop();
    });

    /** Lay the strip out 100px wide with 80px tabs side by side. */
    function layout(root: HTMLElement) {
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      Object.defineProperty(strip, 'scrollWidth', { value: 240 });
      Object.defineProperty(strip, 'clientWidth', { value: 100 });
      const rect = (left: number, width: number) =>
        ({ left, right: left + width, width }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 100));
      root
        .querySelectorAll<HTMLElement>('[role="tab"]')
        .forEach((tab, index) =>
          vi
            .spyOn(tab, 'getBoundingClientRect')
            .mockImplementation(() => rect(index * 80 - strip.scrollLeft, 80)),
        );
      return strip;
    }
    const select = (root: HTMLElement, id: string) =>
      root.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab) => {
        tab.setAttribute('aria-selected', String(tab.dataset.tabId === id));
      });
    const settle = () =>
      new Promise((resolve) => globalThis.setTimeout(resolve, 0));

    it.each([false, true])(
      'reveals an initially clipped selection without moving the page (snap: %s)',
      (snap) => {
        const root = bar('offscreen-bar', snap);
        const strip = layout(root);
        const third = strip.querySelector<HTMLElement>(
          '.kui-tab-bar-item:last-child',
        )!;
        vi.spyOn(third, 'getBoundingClientRect').mockImplementation(
          () => new DOMRect(160 - strip.scrollLeft, 0, 80, 32),
        );
        select(root, 'three');
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        expect(strip.scrollLeft).toBe(snap ? 160 : 140);
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
        stop();
      },
    );

    it('reveals the first selected tab and the same tab after clearing selection', async () => {
      const root = bar('project-grid', true);
      const strip = layout(root);
      const second = strip.querySelector<HTMLElement>('[data-tab-id="two"]')!;
      vi.spyOn(second, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(80 - strip.scrollLeft, 0, 80, 32),
      );
      select(root, '');
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      expect(strip.scrollLeft).toBe(0);

      const button = second.querySelector<HTMLElement>('[role="tab"]')!;
      button.focus();
      expect(strip.scrollLeft).toBe(80);
      expect(button.getAttribute('aria-selected')).toBe('false');

      button.blur();
      strip.scrollLeft = 0;
      select(root, 'two');
      await settle();
      expect(strip.scrollLeft).toBe(80);

      select(root, '');
      await settle();
      strip.scrollLeft = 0;
      select(root, 'two');
      await settle();
      expect(strip.scrollLeft).toBe(80);
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      stop();
    });

    it('scrolls only the strip to a tab the application selects', async () => {
      const root = bar();
      const strip = layout(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      vi.mocked(Element.prototype.scrollIntoView).mockClear();
      select(root, 'three');
      await settle();
      // Tab three spans 160–240: the strip scrolls 140px to show it whole.
      expect(strip.scrollLeft).toBe(140);
      // The page itself never scrolls toward the bar.
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      // Back to the first tab, the strip returns to its start.
      select(root, 'one');
      await settle();
      expect(strip.scrollLeft).toBe(0);
      stop();
    });

    for (const direction of ['ltr', 'rtl']) {
      it(`keeps an already visible controlled selection in place (${direction})`, async () => {
        const root = bar();
        const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
        strip.style.direction = direction;
        Object.defineProperties(strip, {
          scrollWidth: { value: 600 },
          clientWidth: { value: 300 },
        });
        vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue({
          left: 0,
          right: 300,
        } as DOMRect);
        root
          .querySelectorAll<HTMLElement>('[role="tab"]')
          .forEach((tab, index) =>
            vi.spyOn(tab, 'getBoundingClientRect').mockReturnValue({
              left: index * 80,
              right: index * 80 + 80,
              width: 80,
            } as DOMRect),
          );
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        select(root, 'two');
        await settle();
        expect(strip.scrollLeft).toBe(0);
        stop();
      });
    }

    it('reveals both edges of a right-to-left strip', async () => {
      const root = bar();
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const second = root.querySelector<HTMLElement>(
        '.kui-tab-bar-item[data-tab-id="two"] [role="tab"]',
      )!;
      const third = root.querySelector<HTMLElement>(
        '.kui-tab-bar-item[data-tab-id="three"] [role="tab"]',
      )!;
      strip.style.direction = 'rtl';
      Object.defineProperty(strip, 'scrollWidth', { value: 300 });
      Object.defineProperty(strip, 'clientWidth', { value: 180 });
      const rect = (left: number, width: number) =>
        ({ left, right: left + width, width }) as DOMRect;
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(rect(0, 180));
      vi.spyOn(second, 'getBoundingClientRect').mockReturnValue(rect(130, 60));
      vi.spyOn(third, 'getBoundingClientRect').mockReturnValue(rect(-30, 60));
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      strip.scrollLeft = -100;
      select(root, 'two');
      await settle();
      expect(strip.scrollLeft).toBe(-90);
      select(root, 'three');
      await settle();
      expect(strip.scrollLeft).toBe(-120);
      stop();
    });

    it('leaves a strip the user scrolled alone when the selection is unchanged', async () => {
      const root = bar();
      const strip = layout(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      strip.scrollLeft = 120;
      // A re-render that rewrites the same selection is not a new selection.
      select(root, 'one');
      root
        .querySelector('[data-kui-tab-list]')!
        .append(document.createElement('span'));
      await settle();
      expect(strip.scrollLeft).toBe(120);
      stop();
    });

    it('leaves a focused selection to focus handling and stops after disposal', async () => {
      const root = bar();
      const strip = layout(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const two = root.querySelector<HTMLElement>('[data-tab-id="two"]')!;
      const twoButton = two.querySelector<HTMLElement>('[role="tab"]')!;
      twoButton.focus();
      strip.scrollLeft = 0;
      select(root, 'two');
      await settle();
      expect(strip.scrollLeft).toBe(0);
      stop();
      select(root, 'three');
      await settle();
      expect(strip.scrollLeft).toBe(0);
    });

    it('aligns a focused selection to its own snap point', async () => {
      const root = bar('focused-snap', true);
      const strip = layout(root);
      const two = root.querySelector<HTMLElement>(
        '.kui-tab-bar-item[data-tab-id="two"]',
      )!;
      vi.spyOn(two, 'getBoundingClientRect').mockImplementation(
        () =>
          ({
            left: 80 - strip.scrollLeft,
            right: 160 - strip.scrollLeft,
          }) as DOMRect,
      );
      const button = two.querySelector<HTMLElement>('[role="tab"]')!;
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      button.focus();
      select(root, 'two');
      await settle();
      expect(document.activeElement).toBe(button);
      expect(strip.scrollLeft).toBe(80);

      strip.scrollLeft = 0;
      select(root, 'two');
      await settle();
      expect(strip.scrollLeft).toBe(0);
      stop();
    });

    it('does not scroll a strip that fits', async () => {
      const root = bar();
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      select(root, 'three');
      await settle();
      expect(strip.scrollLeft).toBe(0);
      stop();
    });

    it.each(['ltr', 'rtl'])(
      'snaps a prioritized final tab to the native scroll end (%s)',
      async (direction) => {
        const root = bar('prioritized-snap', true);
        const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
        const last = strip.lastElementChild as HTMLElement;
        const unit = direction === 'rtl' ? -1 : 1;
        strip.dir = direction;
        strip.style.direction = direction;
        strip.setAttribute('data-prioritize-selected-tab', '');
        strip.firstElementChild!.setAttribute('data-selected', 'false');
        last.setAttribute('data-selected', 'true');
        select(root, 'three');

        let scroll = 0;
        let stripWidth = 100;
        const maximum = () =>
          240 -
          stripWidth +
          (Number.parseFloat(
            strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
          ) || 0);
        Object.defineProperties(strip, {
          clientWidth: { get: () => stripWidth },
          scrollWidth: { get: () => stripWidth + maximum() },
          scrollLeft: {
            get: () => scroll,
            set: (value: number) => {
              scroll = unit * Math.min(Math.abs(value), maximum());
            },
          },
        });
        const rect = (left: number, right: number) =>
          ({ left, right }) as DOMRect;
        vi.spyOn(strip, 'getBoundingClientRect').mockImplementation(() =>
          rect(0, stripWidth),
        );
        [...strip.children].forEach((tab, index) => {
          vi.spyOn(tab, 'getBoundingClientRect').mockImplementation(() =>
            direction === 'rtl'
              ? rect(
                  stripWidth - 80 - index * 80 - scroll,
                  stripWidth - index * 80 - scroll,
                )
              : rect(index * 80 - scroll, (index + 1) * 80 - scroll),
          );
        });
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        expect(scroll).toBe(unit * 140);
        expect(
          strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
        ).toBe('');

        scroll = unit * 131;
        strip.dispatchEvent(new Event('scrollend'));
        expect(scroll).toBe(unit * 140);

        // The last tab can settle at a different edge after width changes.
        last.querySelector<HTMLElement>('[role="tab"]')!.focus();
        stripWidth = 90;
        scroll = unit * 80;
        strip.setAttribute('dir', direction);
        await settle();
        expect(scroll).toBe(unit * 150);

        last.querySelector<HTMLElement>('[role="tab"]')!.blur();
        strip.dispatchEvent(new Event('scroll'));
        stripWidth = 100;
        strip.setAttribute('dir', direction);
        await settle();
        expect(scroll).toBe(unit * 140);

        last.setAttribute('data-selected', 'false');
        strip.firstElementChild!.setAttribute('data-selected', 'true');
        select(root, 'one');
        await settle();
        expect(Math.abs(scroll)).toBe(0);
        expect(
          strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
        ).toBe('20px');
        stop();
      },
    );
  });

  // KF-AR6BVR: native mandatory snapping returned a partial scroll to the
  // tab start behind it. The wiring now settles after the scroll ends, in
  // the direction of travel, with a smooth glide unless motion is reduced.
  describe('settling a snap strip after a scroll', () => {
    /** A 100px strip of three 80px tabs, items laid out side by side. */
    function strip(root: HTMLElement) {
      const element = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      Object.defineProperty(element, 'scrollWidth', { value: 260 });
      Object.defineProperty(element, 'clientWidth', { value: 100 });
      vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 100, 40),
      );
      element
        .querySelectorAll<HTMLElement>('.kui-tab-bar-item')
        .forEach((item, index) =>
          vi
            .spyOn(item, 'getBoundingClientRect')
            .mockImplementation(
              () => new DOMRect(index * 80 - element.scrollLeft, 0, 80, 40),
            ),
        );
      return element;
    }
    const scrollTo = (element: HTMLElement, position: number) => {
      element.scrollLeft = position;
      element.dispatchEvent(new Event('scroll'));
      element.dispatchEvent(new Event('scrollend'));
    };
    const motion = (reduce: boolean) =>
      vi.stubGlobal(
        'matchMedia',
        (query: string) =>
          ({
            matches: reduce && query.includes('reduce'),
          }) as MediaQueryList,
      );

    it('settles a partial scroll on the next tab in its direction', () => {
      motion(true);
      const root = bar('directional', true);
      const element = strip(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      expect(element.scrollLeft).toBe(0);

      // A third of the way forward goes on to the next tab, not back.
      scrollTo(element, 30);
      expect(element.scrollLeft).toBe(80);
      // A quarter of the way back goes on to the previous tab.
      scrollTo(element, 60);
      expect(element.scrollLeft).toBe(0);
      // Past several tabs, the next start ahead wins over the one behind.
      scrollTo(element, 130);
      expect(element.scrollLeft).toBe(160);
      // A scroll that ends near a tab start settles on it either way.
      scrollTo(element, 82);
      expect(element.scrollLeft).toBe(80);
      // A nudge within the slop returns to where the strip rested.
      scrollTo(element, 83);
      expect(element.scrollLeft).toBe(80);
      scrollTo(element, 77);
      expect(element.scrollLeft).toBe(80);
      // Past the last tab start there is none ahead: the nearest one wins.
      scrollTo(element, 160);
      scrollTo(element, 175);
      expect(element.scrollLeft).toBe(160);
      stop();
    });

    it('leaves a plain strip alone and settles one that just opted in', () => {
      motion(true);
      const root = bar('plain', false);
      const element = strip(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      scrollTo(element, 30);
      expect(element.scrollLeft).toBe(30);
      // Snapping turned on before the wiring has measured the strip: the
      // scroll has no recorded origin, so it settles on the nearest start.
      element.dataset.snapTabs = 'true';
      scrollTo(element, 50);
      expect(element.scrollLeft).toBe(80);
      stop();
    });

    it('glides to the settled tab unless motion is reduced', () => {
      motion(false);
      const root = bar('smooth', true);
      const element = strip(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const scrollBy = vi.spyOn(element, 'scrollBy');
      scrollTo(element, 30);
      expect(scrollBy).toHaveBeenLastCalledWith({
        left: 50,
        behavior: 'smooth',
      });
      stop();
    });

    it('settles after a quiet period where scrollend is unsupported', () => {
      vi.useFakeTimers();
      motion(true);
      let owner: object | null = window;
      while (owner && !Object.hasOwn(owner, 'onscrollend'))
        owner = Object.getPrototypeOf(owner) as object | null;
      const descriptor = Object.getOwnPropertyDescriptor(
        owner!,
        'onscrollend',
      )!;
      Reflect.deleteProperty(owner!, 'onscrollend');
      try {
        const root = bar('quiet', true);
        const element = strip(root);
        const stop = wireTabBars(root, { onReorder: vi.fn() });
        element.scrollLeft = 20;
        element.dispatchEvent(new Event('scroll'));
        element.scrollLeft = 30;
        element.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(149);
        expect(element.scrollLeft).toBe(30);
        vi.advanceTimersByTime(1);
        expect(element.scrollLeft).toBe(80);
        // Disposal cancels a pending settle.
        element.scrollLeft = 100;
        element.dispatchEvent(new Event('scroll'));
        stop();
        vi.advanceTimersByTime(200);
        expect(element.scrollLeft).toBe(100);
      } finally {
        Object.defineProperty(owner!, 'onscrollend', descriptor);
        vi.useRealTimers();
      }
    });
  });

  describe('scoping mutation work to the tab bars it touches', () => {
    function snapStrip(root: HTMLElement) {
      const strip = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
      strip.dataset.snapTabs = 'true';
      Object.defineProperties(strip, {
        scrollWidth: { configurable: true, value: 600 },
        clientWidth: { configurable: true, value: 300 },
      });
      vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        right: 300,
      } as DOMRect);
      return strip;
    }
    it('reads no layout for a mutation outside every tab bar', async () => {
      const root = bar();
      const strip = snapStrip(root);
      const log = document.createElement('pre');
      root.append(log);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const style = vi.spyOn(window, 'getComputedStyle');
      const measure = vi.mocked(strip.getBoundingClientRect);
      measure.mockClear();
      for (let n = 0; n < 5; n++) log.append(document.createElement('div'));
      log.firstElementChild!.remove();
      await Promise.resolve();
      expect(style).not.toHaveBeenCalled();
      expect(measure).not.toHaveBeenCalled();
      strip
        .querySelector('[data-tab-id="two"]')!
        .append(document.createElement('span'));
      await Promise.resolve();
      expect(measure).toHaveBeenCalled();
      stop();
    });
    it('re-syncs every snap strip below an ancestor whose dir changes', async () => {
      const root = bar();
      const strip = snapStrip(root);
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const measure = vi.mocked(strip.getBoundingClientRect);
      measure.mockClear();
      root.setAttribute('dir', 'rtl');
      await Promise.resolve();
      expect(measure).toHaveBeenCalled();
      stop();
    });
    it('syncs a bar inserted after wiring', async () => {
      const root = bar('first');
      const stop = wireTabBars(root, { onReorder: vi.fn() });
      const later = bar('second');
      const strip = snapStrip(later);
      root.append(later.querySelector('[data-component="tab-bar"]')!);
      await Promise.resolve();
      expect(strip.getBoundingClientRect).toHaveBeenCalled();
      stop();
    });
  });
});
