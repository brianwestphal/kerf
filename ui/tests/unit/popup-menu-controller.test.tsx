import { morph, raw } from 'kerfjs';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const floating = vi.hoisted(() => ({
  positions: [] as { anchor: unknown; popup: HTMLElement; placement: string }[],
  stops: 0,
  updates: [] as (() => void)[],
}));

vi.mock('@floating-ui/dom', () => ({
  computePosition: (
    anchor: unknown,
    popup: HTMLElement,
    options: { placement: string },
  ) => {
    floating.positions.push({ anchor, popup, placement: options.placement });
    return Promise.resolve({ x: 10, y: 20, placement: options.placement });
  },
  autoUpdate: (_anchor: unknown, _popup: HTMLElement, update: () => void) => {
    floating.updates.push(update);
    update();
    return () => {
      floating.stops += 1;
    };
  },
  flip: () => ({ name: 'flip', fn: () => ({}) }),
  shift: () => ({ name: 'shift', fn: () => ({}) }),
  size: () => ({ name: 'size', fn: () => ({}) }),
}));

import {
  POINTER_OPENED,
  SUBMENU_CLOSE_DELAY,
  TYPEAHEAD_RESET,
} from '../../src/components/actions/popup-menu/internal/popup-menu-controller.js';
import { POPUP_MENU_SELECT_EVENT } from '../../src/components/actions/popup-menu/internal/popup-menu-events.js';
import {
  closedPopupMenuRoot,
  closePopupMenu,
  isPopupMenuOpen,
  openPopupMenu,
  openPopupMenuAt,
  PopupMenu,
  type PopupMenuEntry,
  type PopupMenuProps,
} from '../../src/components/actions/popup-menu/popup-menu.js';
import { installPopupMenuElements } from '../../src/components/actions/popup-menu/register/popup-menu-registration.js';
import {
  installPopoverPolyfill,
  isShown,
  resetPopovers,
  setHovered,
} from './helpers/popover.js';

beforeAll(() => {
  installPopoverPolyfill();
  installPopupMenuElements();
  // Idempotent per document.
  installPopupMenuElements();
});

beforeEach(() => {
  floating.positions.length = 0;
  floating.updates.length = 0;
  floating.stops = 0;
});

afterEach(() => {
  resetPopovers();
  document.body.replaceChildren();
  document.body.removeAttribute('dir');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const flush = () =>
  new Promise<void>((resolve) => globalThis.setTimeout(resolve, 0));

const ENTRIES: PopupMenuEntry[] = [
  { label: 'Copy', action: 'copy', value: 'copy' },
  { label: 'Cut', action: 'cut' },
  { label: 'Delete', action: 'delete', disabled: true },
  {
    label: 'Share',
    submenu: [
      { label: 'Mail', action: 'mail' },
      { label: 'Message', action: 'message' },
    ],
  },
  { label: 'Pinned', action: 'pin', checked: false },
];

function setup(props: Partial<PopupMenuProps> = {}) {
  const host = document.createElement('div');
  host.innerHTML = String(
    PopupMenu({ text: 'Actions', items: ENTRIES, ...props } as PopupMenuProps),
  );
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  const trigger = root.querySelector<HTMLButtonElement>(
    ':scope > .kui-popup-menu__trigger, :scope > .kui-popup-menu__context-anchor',
  )!;
  const menu = root.querySelector<HTMLElement>(
    ':scope > .kui-popup-menu__menu',
  )!;
  const item = (name: string) =>
    [...root.querySelectorAll<HTMLElement>('.kui-popup-menu__item')].find(
      (element) =>
        element.querySelector('.kui-popup-menu__item-label')?.textContent ===
        name,
    )!;
  const submenu = root.querySelector<HTMLElement>('[data-submenu]');
  return { host, root, trigger, menu, item, submenu };
}

describe('closed PopupMenu trigger focus', () => {
  it('restores the trigger after morph changes just the closed menu items', async () => {
    const { host, root, trigger } = setup();
    trigger.focus();
    morph(host, PopupMenu({ text: 'Actions', items: [{ label: 'Cut' }] }));
    await flush();
    const replacement = host.firstElementChild!;
    expect(replacement).not.toBe(root);
    expect(document.activeElement).toBe(replacement.querySelector('button'));
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('false');
  });

  it('restores a direct replacement in the same slot', async () => {
    const { host, root, trigger } = setup();
    trigger.focus();
    const next = document.createElement('div');
    next.innerHTML = String(PopupMenu({ text: 'Actions', items: [] }));
    root.replaceWith(next.firstElementChild!);
    await flush();
    expect(document.activeElement).toBe(host.querySelector('button'));
  });

  it('leaves focus alone after the user moves to a different button', async () => {
    const { host, trigger } = setup();
    const outside = document.createElement('button');
    document.body.append(outside);
    trigger.focus();
    outside.focus();
    morph(host, PopupMenu({ text: 'Actions', items: [] }));
    await flush();
    expect(document.activeElement).toBe(outside);
  });

  it('restores a trigger whose name and icon reflect the choice (KF-FNRNAF)', async () => {
    const sort = (direction: 'ascending' | 'descending') =>
      PopupMenu({
        label: `Sort Tickets: Priority, ${direction}`,
        icon: raw(`<svg data-direction="${direction}"></svg>`),
        caret: false,
        rootAttributes: { 'data-sort-menu': '' },
        items: [
          {
            kind: 'radio',
            label: 'Priority',
            value: 'priority',
            checked: true,
          },
        ],
      });
    const host = document.createElement('div');
    host.innerHTML = String(sort('ascending'));
    document.body.append(host);
    const root = host.firstElementChild!;
    root.querySelector('button')!.focus();
    morph(host, sort('descending'));
    await flush();
    const replacement = host.firstElementChild!;
    expect(replacement).not.toBe(root);
    expect(document.activeElement).toBe(replacement.querySelector('button'));
    expect(
      document.activeElement?.querySelector('svg')?.dataset.direction,
    ).toBe('descending');
  });

  it('leaves focus alone when a menu with other root attributes replaces the slot', async () => {
    const { host, trigger } = setup({ rootAttributes: { 'data-menu': 'a' } });
    trigger.focus();
    morph(
      host,
      PopupMenu({
        text: 'Different Actions',
        items: [],
        rootAttributes: { 'data-menu': 'b' },
      }),
    );
    await flush();
    expect(document.activeElement).not.toBe(host.querySelector('button'));
  });

  it('leaves focus alone when a context menu replaces a button trigger', async () => {
    const { host, trigger } = setup();
    trigger.focus();
    morph(host, PopupMenu({ label: 'Actions', items: [], context: true }));
    await flush();
    expect(document.activeElement).not.toBe(host.querySelector('button'));
  });

  it('does not focus a same-named trigger inserted at another position', async () => {
    const { host, root, trigger } = setup();
    const divider = document.createElement('hr');
    host.append(divider);
    trigger.focus();
    root.remove();
    host.append(root.cloneNode(true));
    await flush();
    expect(document.activeElement).not.toBe(host.querySelector('button'));
  });

  it('ignores a button outside a PopupMenu root', async () => {
    const { host, trigger } = setup();
    const outside = trigger.cloneNode(true) as HTMLButtonElement;
    document.body.append(outside);
    outside.focus();
    morph(host, PopupMenu({ text: 'Actions', items: [] }));
    await flush();
    expect(document.activeElement).toBe(outside);
  });

  it('leaves another focused button alone even if its focusin cannot bubble', async () => {
    const { host, trigger } = setup();
    const outside = document.createElement('button');
    document.body.append(outside);
    trigger.focus();
    morph(host, PopupMenu({ text: 'Actions', items: [] }));
    document.addEventListener('focusin', (event) => event.stopPropagation(), {
      once: true,
      capture: true,
    });
    outside.focus();
    await flush();
    expect(document.activeElement).toBe(outside);
  });

  it('does not recover an opener after its whole host is removed', async () => {
    const { host, trigger } = setup();
    trigger.focus();
    trigger.blur();
    host.remove();
    await flush();
    expect(document.activeElement).toBe(document.body);
  });

  it('recovers when focusout arrives before the replacement mutation', async () => {
    const { host, trigger } = setup();
    trigger.focus();
    // Some browsers emit this while the focused button is still connected.
    trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    morph(host, PopupMenu({ text: 'Actions', items: [] }));
    await flush();
    expect(document.activeElement).toBe(host.querySelector('button'));
  });

  it('does not recover focus after the trigger is explicitly blurred', async () => {
    const { host, trigger } = setup();
    trigger.focus();
    trigger.blur();
    await flush();
    morph(host, PopupMenu({ text: 'Actions', items: [] }));
    await flush();
    expect(document.activeElement).not.toBe(host.querySelector('button'));
  });
});

const key = (target: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
};

const click = (target: Element, detail = 1) =>
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail }),
  );

const pointer = (target: Element, type: string, init: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerType: 'mouse', ...init }),
  );

describe('PopupMenu register: opening and closing', () => {
  it('returns context-menu focus to the explicit opener, or to the previously focused control', () => {
    const { root, item } = setup({ context: true, label: 'Context' });
    const opener = document.createElement('button');
    const other = document.createElement('input');
    document.body.append(opener, other);
    other.focus();

    openPopupMenuAt(root, 25, 35, { opener });
    expect(document.activeElement).toBe(item('Copy'));
    key(item('Copy'), 'Escape');
    expect(document.activeElement).toBe(opener);

    openPopupMenuAt(root, 40, 50);
    key(item('Copy'), 'Escape');
    expect(document.activeElement).toBe(opener);
  });

  it('leaves outside focus alone and skips a detached context opener', async () => {
    const { root, item } = setup({ context: true, label: 'Context' });
    const opener = document.createElement('button');
    const outside = document.createElement('input');
    document.body.append(opener, outside);
    const restore = vi.spyOn(opener, 'focus');

    openPopupMenuAt(root, 25, 35, { opener });
    pointer(outside, 'pointerdown');
    outside.focus();
    await flush();
    expect(isPopupMenuOpen(root)).toBe(false);
    expect(document.activeElement).toBe(outside);
    expect(restore).not.toHaveBeenCalled();

    openPopupMenuAt(root, 25, 35, { opener });
    opener.remove();
    key(item('Copy'), 'Escape');
    await flush();
    expect(isPopupMenuOpen(root)).toBe(false);
    expect(restore).not.toHaveBeenCalled();
  });

  it('reports root state and closed root toggles without counting submenu closure', async () => {
    const { root, menu, submenu } = setup();
    const closed: HTMLElement[] = [];
    const onToggle = (event: Event) => {
      const owner = closedPopupMenuRoot(event);
      if (owner) closed.push(owner);
    };
    document.addEventListener('toggle', onToggle, true);
    try {
      expect(isPopupMenuOpen(root)).toBe(false);
      openPopupMenu(root);
      expect(isPopupMenuOpen(root)).toBe(true);
      submenu!.showPopover();
      submenu!.hidePopover();
      expect(closed).toEqual([]);
      expect(isPopupMenuOpen(root)).toBe(true);
      closePopupMenu(root);
      expect(closed).toEqual([root]);
      expect(isPopupMenuOpen(root)).toBe(false);
      openPopupMenu(root);
      expect(isPopupMenuOpen(root)).toBe(true);
      menu.hidePopover();
      expect(closed).toEqual([root, root]);
      expect(isPopupMenuOpen(root)).toBe(false);
      await flush();
    } finally {
      document.removeEventListener('toggle', onToggle, true);
    }
  });

  it('reads context-anchor state and ignores unrelated toggle events', () => {
    const { root, menu } = setup({ context: true, label: 'Context' });
    expect(isPopupMenuOpen(root)).toBe(false);
    openPopupMenuAt(root, 25, 35);
    expect(isPopupMenuOpen(root)).toBe(true);
    expect(closedPopupMenuRoot(new Event('toggle'))).toBeUndefined();
    const unrelated = new Event('toggle');
    Object.defineProperty(unrelated, 'newState', { value: 'closed' });
    document.body.dispatchEvent(unrelated);
    expect(closedPopupMenuRoot(unrelated)).toBeUndefined();
    closePopupMenu(root);
    expect(isPopupMenuOpen(root)).toBe(false);
    expect(isShown(menu)).toBe(false);
  });

  it('opens from its trigger, focuses the first item, and places the menu', async () => {
    const { trigger, menu, item } = setup();
    click(trigger);
    expect(isShown(menu)).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('Copy'));
    await flush();
    expect(floating.positions[0]).toMatchObject({
      anchor: trigger,
      popup: menu,
      placement: 'bottom-start',
    });
    expect(menu.style.left).toBe('10px');
    expect(menu.style.top).toBe('20px');
    expect(menu.getAttribute('data-placement')).toBe('bottom-start');

    // A second click closes it and keeps focus on the trigger.
    click(trigger);
    expect(isShown(menu)).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    expect(floating.stops).toBe(1);
  });

  it('falls back to bottom-start when the root has no placement', async () => {
    const { root, trigger } = setup({ placement: 'top-end' });
    root.removeAttribute('data-placement');
    click(trigger);
    await flush();
    expect(floating.positions[0]!.placement).toBe('bottom-start');
    // Closing a menu twice is harmless.
    closePopupMenu(root);
    closePopupMenu(root);
  });

  it('stays closed when the browser refuses to show the menu', () => {
    const { trigger, menu } = setup();
    vi.spyOn(menu, 'showPopover').mockImplementation(() => {
      throw new DOMException('no', 'InvalidStateError');
    });
    click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('honors the rendered placement', async () => {
    const { trigger } = setup({ placement: 'top-end' });
    click(trigger);
    await flush();
    expect(floating.positions[0]!.placement).toBe('top-end');
  });

  it('closes on a press outside, but not on a press on its trigger or inside it', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const { trigger, menu, item } = setup();
    click(trigger);
    pointer(trigger, 'pointerdown');
    pointer(item('Copy'), 'pointerdown');
    expect(isShown(menu)).toBe(true);
    // The trigger's own click still toggles it closed.
    click(trigger);
    expect(isShown(menu)).toBe(false);
    click(trigger);
    expect(document.activeElement).toBe(item('Copy'));
    outside.focus();
    item('Copy').focus();
    pointer(outside, 'pointerdown');
    expect(isShown(menu)).toBe(false);
    // A press outside leaves focus where the press puts it.
    await flush();
    expect(document.activeElement).not.toBe(trigger);
  });

  it('forgets open menus that left the document or were closed directly', () => {
    const first = setup();
    click(first.trigger);
    first.menu.hidePopover();
    const second = setup();
    click(second.trigger);
    second.root.remove();
    resetPopovers();
    pointer(document.body, 'pointerdown');
    expect(isShown(first.menu)).toBe(false);
  });

  it('opens with ArrowDown on the first item and ArrowUp on the last', () => {
    const { trigger, menu, item } = setup();
    expect(key(trigger, 'ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item('Copy'));
    menu.hidePopover();
    key(trigger, 'ArrowUp');
    expect(document.activeElement).toBe(item('Pinned'));
    menu.hidePopover();
    // Other keys on the trigger are left to the button.
    expect(key(trigger, 'x').defaultPrevented).toBe(false);
    expect(isShown(menu)).toBe(false);
  });

  it('keeps a disabled trigger closed', () => {
    const { trigger, menu, root } = setup({ disabled: true });
    click(trigger);
    openPopupMenu(root);
    expect(isShown(menu)).toBe(false);
  });

  it('focuses the menu itself when it has nothing to focus', () => {
    const { trigger, menu } = setup({
      items: [{ label: 'Off', disabled: true }],
    });
    click(trigger);
    expect(document.activeElement).toBe(menu);
  });

  it('opens and closes through the component helpers', async () => {
    const { root, menu, trigger } = setup();
    openPopupMenu(root);
    expect(isShown(menu)).toBe(true);
    closePopupMenu(root);
    expect(isShown(menu)).toBe(false);
    // A point anchors one opening bottom-start, even over a top placement.
    root.dataset.placement = 'top-end';
    openPopupMenuAt(root, 30, 40);
    await flush();
    const position = floating.positions.at(-1)!;
    expect(position.placement).toBe('bottom-start');
    expect(position.anchor).not.toBe(trigger);
    expect(
      (
        position.anchor as { getBoundingClientRect(): DOMRect }
      ).getBoundingClientRect(),
    ).toMatchObject({ x: 30, y: 40, width: 0, height: 0 });
    // Opening again (another point) reopens the open menu.
    openPopupMenuAt(root, 50, 60);
    expect(isShown(menu)).toBe(true);
    closePopupMenu(root);
    // The next ordinary opening uses the trigger and its placement again.
    openPopupMenu(root);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'top-end',
    });
  });

  it('opens a button-triggered menu at a point with an explicit placement for that opening only', async () => {
    const { root, menu, trigger } = setup();
    root.dataset.placement = 'bottom-end';
    openPopupMenuAt(root, 30, 40, { placement: 'top-start' });
    expect(isShown(menu)).toBe(true);
    await flush();
    const position = floating.positions.at(-1)!;
    expect(position.placement).toBe('top-start');
    expect(position.anchor).not.toBe(trigger);
    expect(
      (
        position.anchor as { getBoundingClientRect(): DOMRect }
      ).getBoundingClientRect(),
    ).toMatchObject({ x: 30, y: 40, width: 0, height: 0 });
    closePopupMenu(root);
    // The next point opening without one returns to bottom-start.
    openPopupMenuAt(root, 30, 40);
    await flush();
    expect(floating.positions.at(-1)!.placement).toBe('bottom-start');
    closePopupMenu(root);
    // And the next trigger opening uses the trigger and its own placement.
    openPopupMenu(root);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'bottom-end',
    });
  });

  it('uses the explicit opener as the anchor for this opening only', async () => {
    const { root, trigger } = setup();
    const opener = document.createElement('button');
    document.body.append(opener);
    openPopupMenuAt(root, 12, 24, {
      opener,
      anchorTo: 'opener',
      placement: 'top-end',
    });
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: opener,
      placement: 'top-end',
    });
    closePopupMenu(root);
    openPopupMenu(root);
    await flush();
    expect(floating.positions.at(-1)?.anchor).toBe(trigger);
    closePopupMenu(root);

    opener.remove();
    openPopupMenuAt(root, 12, 24, { opener, anchorTo: 'opener' });
    await flush();
    expect(
      (
        floating.positions.at(-1)?.anchor as {
          getBoundingClientRect(): DOMRect;
        }
      ).getBoundingClientRect(),
    ).toMatchObject({ x: 12, y: 24, width: 0, height: 0 });
  });

  it('opens a context menu at a point with an explicit placement over its own', async () => {
    const { root, trigger } = setup({
      context: true,
      label: 'Row',
      text: undefined,
    } as Partial<PopupMenuProps>);
    root.dataset.placement = 'top-end';
    openPopupMenuAt(root, 5, 6, { placement: 'bottom' });
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'bottom',
    });
    closePopupMenu(root);
    openPopupMenu(root);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'top-end',
    });
  });

  it('opens a context menu from its anchor at its placement', async () => {
    const { root, trigger, menu } = setup({
      context: true,
      label: 'Row',
      text: undefined,
    } as Partial<PopupMenuProps>);
    // The default is bottom-start at the point.
    openPopupMenuAt(root, 5, 6);
    expect(isShown(menu)).toBe(true);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'bottom-start',
    });
    closePopupMenu(root);
    // A context menu's anchor is its point, so its placement applies there,
    // whether it opens at a pointer point or at its rendered anchor.
    root.dataset.placement = 'top-end';
    openPopupMenuAt(root, 5, 6);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'top-end',
    });
    closePopupMenu(root);
    openPopupMenu(root);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: trigger,
      placement: 'top-end',
    });
  });

  it('ignores requests on elements that are not menu roots and menus that cannot show', () => {
    const stray = document.createElement('div');
    document.body.append(stray);
    openPopupMenu(stray);
    closePopupMenu(stray);
    const { root, menu } = setup();
    root.remove();
    // A disconnected menu cannot show; the request does nothing.
    openPopupMenu(root);
    expect(isShown(menu)).toBe(false);
    // A trigger whose root holds no menu does nothing.
    const bare = document.createElement('span');
    bare.className = 'kui-popup-menu';
    bare.innerHTML = '<button class="kui-popup-menu__trigger"></button>';
    document.body.append(bare);
    click(bare.firstElementChild!);
    // A root without a menu or opener does nothing either.
    const empty = document.createElement('span');
    empty.className = 'kui-popup-menu';
    document.body.append(empty);
    openPopupMenu(empty);
    closePopupMenu(empty);
  });

  it('stops following a menu that leaves the document while open', () => {
    const { root, trigger, menu } = setup();
    click(trigger);
    root.remove();
    resetPopovers();
    floating.updates.at(-1)!();
    expect(floating.stops).toBe(1);
    void menu;
  });

  it('returns focus to the opener when a closing menu took focus with it', async () => {
    const { trigger, menu, item } = setup();
    click(trigger);
    expect(document.activeElement).toBe(item('Copy'));
    // Closed by the browser (Escape or light dismiss) with focus inside.
    menu.hidePopover();
    (document.activeElement as HTMLElement).blur();
    await flush();
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus that already moved elsewhere', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const { trigger, menu } = setup();
    click(trigger);
    menu.hidePopover();
    outside.focus();
    await flush();
    expect(document.activeElement).toBe(outside);
  });

  it('ignores toggles of other popovers, and of a menu panel outside any root', () => {
    const other = document.createElement('div');
    other.setAttribute('popover', 'auto');
    document.body.append(other);
    other.showPopover();
    other.hidePopover();
    expect(isShown(other)).toBe(false);
    const stray = document.createElement('div');
    stray.className = 'kui-popup-menu__menu';
    document.body.append(stray);
    stray.showPopover();
    stray.hidePopover();
    expect(isShown(stray)).toBe(false);
  });
});

describe('PopupMenu register: keyboard navigation', () => {
  it('moves with the arrows, wraps, skips disabled items, and jumps with Home and End', () => {
    const { trigger, item } = setup();
    click(trigger);
    const at = () => document.activeElement;
    key(at()!, 'ArrowDown');
    expect(at()).toBe(item('Cut'));
    key(at()!, 'ArrowDown');
    // Delete is disabled and skipped.
    expect(at()).toBe(item('Share'));
    key(at()!, 'End');
    expect(at()).toBe(item('Pinned'));
    key(at()!, 'ArrowDown');
    expect(at()).toBe(item('Copy'));
    key(at()!, 'ArrowUp');
    expect(at()).toBe(item('Pinned'));
    key(at()!, 'Home');
    expect(at()).toBe(item('Copy'));
  });

  it('moves up from the middle of the menu', () => {
    const { trigger, item } = setup();
    click(trigger);
    item('Share').focus();
    key(item('Share'), 'ArrowUp');
    expect(document.activeElement).toBe(item('Cut'));
  });

  it('claims arrow keys in a menu with nothing to move to', () => {
    const { trigger, menu } = setup({
      items: [{ label: 'Off', disabled: true }],
    });
    click(trigger);
    expect(key(menu, 'ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(menu);
  });

  it('moves from the menu itself when no item has focus', () => {
    const { trigger, menu, item } = setup();
    click(trigger);
    menu.focus();
    key(menu, 'ArrowDown');
    expect(document.activeElement).toBe(item('Copy'));
    menu.focus();
    key(menu, 'ArrowUp');
    expect(document.activeElement).toBe(item('Pinned'));
  });

  it('closes with Escape, claiming the key, and returns focus to the trigger', () => {
    const { trigger, menu } = setup();
    const outer = vi.fn();
    trigger.parentElement!.parentElement!.addEventListener('keydown', outer);
    click(trigger);
    const event = key(document.activeElement!, 'Escape');
    expect(event.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    expect(isShown(menu)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('closes with Tab and continues from the trigger', () => {
    const { trigger, menu } = setup();
    click(trigger);
    const event = key(document.activeElement!, 'Tab');
    // The browser's own Tab then moves on from the trigger.
    expect(event.defaultPrevented).toBe(false);
    expect(isShown(menu)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('finds items by typed prefix, continues a query across a space, and resets it', () => {
    vi.useFakeTimers();
    const { trigger, item } = setup({
      items: [
        { label: 'Copy' },
        { label: 'Copy link' },
        { label: 'Cut' },
        { label: 'Delete' },
      ],
    });
    click(trigger);
    expect(key(document.activeElement!, 'd').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item('Delete'));
    vi.advanceTimersByTime(TYPEAHEAD_RESET);
    key(document.activeElement!, 'c');
    key(document.activeElement!, 'o');
    key(document.activeElement!, 'p');
    key(document.activeElement!, 'y');
    expect(document.activeElement).toBe(item('Copy'));
    // With a query underway, a space extends it instead of choosing.
    expect(key(document.activeElement!, ' ').defaultPrevented).toBe(true);
    key(document.activeElement!, 'l');
    expect(document.activeElement).toBe(item('Copy link'));
    // A query that matches nothing leaves focus and the key alone.
    expect(key(document.activeElement!, 'z').defaultPrevented).toBe(false);
    vi.advanceTimersByTime(TYPEAHEAD_RESET);
    // Without a query, Space is left to the button (which chooses).
    expect(key(document.activeElement!, ' ').defaultPrevented).toBe(false);
  });

  it('keeps an open menu and focused item across a content-key rebuild (KF-EVZJ11)', async () => {
    const items: PopupMenuEntry[] = [
      { label: 'Copy', action: 'copy' },
      { label: 'Cut', action: 'cut' },
      { label: 'Paste', action: 'paste' },
    ];
    const { host, trigger, menu, item, root } = setup({ items });
    click(trigger);
    key(document.activeElement!, 'ArrowDown');
    expect(document.activeElement).toBe(item('Cut'));
    // Same items: the morph skips the menu's children, so the open menu and
    // its focused item survive.
    morph(host, PopupMenu({ text: 'Actions', items } as PopupMenuProps));
    await flush();
    expect(host.firstElementChild).toBe(root);
    expect(isShown(menu)).toBe(true);
    expect(document.activeElement).toBe(item('Cut'));
    // Changed items replace the root, while the controller carries its open
    // state and the focused command to the replacement.
    morph(
      host,
      PopupMenu({
        text: 'Actions',
        items: items.slice(0, 2),
      } as PopupMenuProps),
    );
    await flush();
    const rebuilt = host.firstElementChild as HTMLElement;
    expect(rebuilt).not.toBe(root);
    expect(root.isConnected).toBe(false);
    const nextMenu = rebuilt.querySelector<HTMLElement>(
      ':scope > .kui-popup-menu__menu',
    )!;
    expect(isShown(nextMenu)).toBe(true);
    expect(document.activeElement?.textContent).toBe('Cut');
    expect(
      rebuilt
        .querySelector('.kui-popup-menu__trigger')
        ?.getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it.each([true, false])(
    'restores surviving levels after a cancelled choice (keep parent: %s)',
    async (keepParent) => {
      const showAll = {
        label: 'Show All Projects',
        action: 'toggle',
        checked: false,
      };
      const entries = (children: PopupMenuEntry[]): PopupMenuEntry[] => [
        { label: 'Sites', submenu: children },
      ];
      const add = (children: PopupMenuEntry[]) => ({
        label: 'Add a Site',
        submenu: children,
      });
      const { host, root, trigger, item } = setup({
        items: entries([add([showAll])]),
      });
      click(trigger);
      key(item('Sites'), 'ArrowRight');
      key(item('Add a Site'), 'ArrowRight');
      const toggle = item('Show All Projects');
      root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
        event.preventDefault();
        const choices = [
          { label: 'Project Two' },
          { ...showAll, checked: true },
        ];
        const items = entries(
          keepParent ? [add(choices)] : [{ label: 'Back to sites' }],
        );
        morph(host, PopupMenu({ text: 'Actions', items }));
      });
      click(toggle);
      await flush();
      const open = [
        ...host.querySelectorAll<HTMLElement>('[data-submenu]'),
      ].filter(isShown);
      expect(open).toHaveLength(keepParent ? 2 : 1);
      expect(document.activeElement?.textContent).toBe(
        keepParent ? showAll.label : 'Back to sites',
      );
      if (keepParent)
        expect(document.activeElement?.getAttribute('aria-checked')).toBe(
          'true',
        );
    },
  );

  it('restores a pointer choice by value when matching labels and actions are reordered', async () => {
    const option = (value: string) => ({
      label: 'Open',
      action: 'open',
      value,
    });
    const entries = (values: string[]) => [
      { label: 'Projects', submenu: values.map(option) },
    ];
    const { host, root, trigger, item } = setup({ items: entries(['a', 'b']) });
    click(trigger);
    key(item('Projects'), 'ArrowRight');
    const choice = root.querySelector<HTMLElement>('[value="b"]')!;
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) =>
      event.preventDefault(),
    );
    click(choice);
    // A pointer choice can receive focus after dispatch and before the next render.
    choice.focus();
    morph(
      host,
      PopupMenu({ text: 'Actions', items: entries(['c', 'b', 'a']) }),
    );
    await flush();
    expect(isShown(host.querySelector('[data-submenu]'))).toBe(true);
    expect(document.activeElement?.getAttribute('value')).toBe('b');
  });

  it('allows a cancelled selection handler to remove the root menu immediately', async () => {
    const { root, trigger, item, menu } = setup();
    click(trigger);
    key(item('Share'), 'ArrowRight');
    await flush();
    const positioned = floating.positions.length;
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
      event.preventDefault();
      root.remove();
      root.replaceChildren();
    });
    click(item('Mail'));
    await flush();
    expect(root.contains(menu)).toBe(false);
    expect(floating.positions).toHaveLength(positioned);
  });

  it('focuses the parent if the replacement submenu cannot open', async () => {
    const { host, root, trigger, item } = setup();
    click(trigger);
    key(item('Share'), 'ArrowRight');
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
      event.preventDefault();
      const next = root.cloneNode(true) as HTMLElement;
      const sub = next.querySelector<HTMLElement>('[data-submenu]')!;
      vi.spyOn(sub, 'showPopover').mockImplementation(() => {
        throw new Error('cannot open');
      });
      root.replaceWith(next);
    });
    click(item('Mail'));
    await flush();
    expect(document.activeElement?.textContent).toBe('Share');
    expect(isShown(host.querySelector('[data-submenu]'))).toBe(false);
  });

  it('forgets a cancelled choice after its submenu closes', async () => {
    const { host, root, trigger, item, submenu } = setup();
    click(trigger);
    key(item('Share'), 'ArrowRight');
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) =>
      event.preventDefault(),
    );
    click(item('Mail'));
    submenu!.hidePopover();
    await flush();
    morph(
      host,
      PopupMenu({ text: 'Actions', items: [...ENTRIES, { label: 'More' }] }),
    );
    await flush();
    expect(isShown(host.querySelector('[data-submenu]'))).toBe(false);
  });

  it('falls back to the root if the detached submenu lost its opener', async () => {
    const { host, root, trigger, item } = setup();
    click(trigger);
    key(item('Share'), 'ArrowRight');
    const mail = item('Mail');
    const opener = item('Share');
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
      event.preventDefault();
      const replacement = root.cloneNode(true) as HTMLElement;
      root.replaceWith(replacement);
      opener.remove();
    });
    click(mail);
    await flush();
    expect(isShown(host.querySelector('[data-submenu]'))).toBe(false);
    expect(document.activeElement?.textContent).toBe('Copy');
  });

  it('focuses the first surviving item when a rebuild removes the focused command', async () => {
    const items: PopupMenuEntry[] = [
      { label: 'Copy', action: 'copy' },
      { label: 'Cut', action: 'cut' },
    ];
    const { host, trigger, item } = setup({ items });
    click(trigger);
    key(document.activeElement!, 'End');
    expect(document.activeElement).toBe(item('Cut'));
    morph(
      host,
      PopupMenu({
        text: 'Actions',
        items: items.slice(0, 1),
      } as PopupMenuProps),
    );
    await flush();
    const nextMenu = host.querySelector<HTMLElement>('.kui-popup-menu__menu')!;
    expect(isShown(nextMenu)).toBe(true);
    expect(document.activeElement?.textContent).toBe('Copy');
  });

  it('keeps a context menu open at its rendered anchor across a rebuild', async () => {
    const items: PopupMenuEntry[] = [{ label: 'Open', action: 'open' }];
    const props = {
      context: true,
      label: 'Row',
      text: undefined,
      anchor: { x: 24, y: 35 },
      items,
    } as PopupMenuProps;
    const { host, root } = setup(props);
    openPopupMenu(root);
    morph(
      host,
      PopupMenu({
        ...props,
        items: [...items, { label: 'Rename', action: 'rename' }],
      }),
    );
    await flush();
    const rebuilt = host.firstElementChild as HTMLElement;
    const nextMenu = rebuilt.querySelector<HTMLElement>(
      '.kui-popup-menu__menu',
    )!;
    expect(isShown(nextMenu)).toBe(true);
    expect(document.activeElement?.textContent).toBe('Open');
    // KF-7PEMC6: placed against the rendered viewport point itself, not the
    // fixed anchor's rectangle, which a transformed ancestor would offset.
    const anchor = floating.positions.at(-1)!.anchor as {
      getBoundingClientRect(): DOMRect;
    };
    expect(anchor).not.toBeInstanceOf(Element);
    const rect = anchor.getBoundingClientRect();
    expect([rect.x, rect.y]).toEqual([24, 35]);
  });

  it('does not reopen a rebuilt menu after focus has left it or its trigger becomes disabled', async () => {
    const items: PopupMenuEntry[] = [{ label: 'Copy', action: 'copy' }];
    const { host, trigger } = setup({ items });
    const outside = document.createElement('button');
    document.body.append(outside);
    click(trigger);
    outside.focus();
    morph(
      host,
      PopupMenu({
        text: 'Actions',
        items: [...items, { label: 'Cut', action: 'cut' }],
      } as PopupMenuProps),
    );
    await flush();
    expect(isShown(host.querySelector('.kui-popup-menu__menu')!)).toBe(false);
    expect(document.activeElement).toBe(outside);

    click(host.querySelector('.kui-popup-menu__trigger')!);
    morph(
      host,
      PopupMenu({ text: 'Actions', items, disabled: true } as PopupMenuProps),
    );
    await flush();
    expect(isShown(host.querySelector('.kui-popup-menu__menu')!)).toBe(false);
  });

  it('matches a label when a direct replacement has no action, and focuses an empty replacement menu', async () => {
    const items: PopupMenuEntry[] = [{ label: 'Alpha' }];
    const { host, root, trigger, menu } = setup({ items });
    click(trigger);
    host.append(document.createElement('i'));
    await flush();
    expect(isShown(menu)).toBe(true);

    const replacement = root.cloneNode(true) as HTMLElement;
    replacement
      .querySelector('.kui-popup-menu__menu')
      ?.insertAdjacentHTML(
        'beforeend',
        '<button class="kui-popup-menu__item" role="menuitem"><span class="kui-popup-menu__item-label">Beta</span></button>',
      );
    root.replaceWith(replacement);
    await flush();
    expect(isShown(replacement.querySelector('.kui-popup-menu__menu')!)).toBe(
      true,
    );
    expect(document.activeElement?.textContent).toBe('Alpha');

    morph(host, PopupMenu({ text: 'Actions', items: [] } as PopupMenuProps));
    await flush();
    const empty = host.querySelector<HTMLElement>('.kui-popup-menu__menu')!;
    expect(isShown(empty)).toBe(true);
    expect(document.activeElement).toBe(empty);
  });

  it('cleans up a removed open menu without reopening an unrelated sibling', async () => {
    const { host, root, trigger, menu } = setup();
    click(trigger);
    root.remove();
    host.append(document.createElement('div'));
    await flush();
    expect(floating.stops).toBeGreaterThan(0);
    expect(isShown(menu)).toBe(false);
  });

  it('leaves focus in an open submenu when its parent menu mutates', async () => {
    const { trigger, item, menu, submenu } = setup();
    click(trigger);
    click(item('Share'), 0);
    expect(isShown(submenu!)).toBe(true);
    const focused = document.activeElement;
    menu.append(document.createElement('span'));
    await flush();
    expect(document.activeElement).toBe(focused);
  });

  it('refocuses the menu when only its focused item is removed (KF-XJPZJ3)', async () => {
    const { trigger, menu, item } = setup({
      items: [{ label: 'Copy' }, { label: 'Cut' }, { label: 'Paste' }],
    });
    click(trigger);
    key(document.activeElement!, 'End');
    item('Paste').remove();
    await flush();
    expect(menu.contains(document.activeElement)).toBe(true);
    expect(key(document.activeElement!, 'ArrowDown').defaultPrevented).toBe(
      true,
    );
    expect(menu.contains(document.activeElement)).toBe(true);
  });

  it('backs up a query with Backspace, as Select does (KF-NF65PK)', () => {
    vi.useFakeTimers();
    const { trigger, item } = setup({
      items: [{ label: 'Copy' }, { label: 'Cut' }, { label: 'Delete' }],
    });
    click(trigger);
    key(document.activeElement!, 'c');
    key(document.activeElement!, 'u');
    expect(document.activeElement).toBe(item('Cut'));
    expect(key(document.activeElement!, 'Backspace').defaultPrevented).toBe(
      true,
    );
    expect(document.activeElement).toBe(item('Copy'));
  });

  it('finds an item that lacks its label span instead of throwing (KF-NF65PK)', () => {
    const { trigger, root } = setup({
      items: [{ label: 'Copy' }, { label: 'Paste' }],
    });
    const paste = [
      ...root.querySelectorAll<HTMLElement>('.kui-popup-menu__item'),
    ][1];
    // Hand-authored markup: the label is the item's own text.
    paste.textContent = 'Paste';
    click(trigger);
    expect(() => key(document.activeElement!, 'p')).not.toThrow();
    expect(document.activeElement).toBe(paste);
  });

  it('ignores modified keys, keys outside an open menu, and non-character keys', () => {
    const { trigger, menu, item } = setup();
    click(trigger);
    key(document.activeElement!, 'ArrowDown', { ctrlKey: true });
    expect(document.activeElement).toBe(item('Copy'));
    expect(key(document.activeElement!, 'F5').defaultPrevented).toBe(false);
    menu.hidePopover();
    key(item('Copy'), 'ArrowDown');
    expect(isShown(menu)).toBe(false);
    // Text events from outside any menu are ignored.
    const text = document.createTextNode('x');
    document.body.append(text);
    text.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'a', bubbles: true }),
    );
  });
});

describe('PopupMenu register: choosing', () => {
  it('dispatches kui-menu-select, closes, and returns focus to the trigger', () => {
    const { host, root, trigger, menu, item } = setup();
    const chosen: unknown[] = [];
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
      const { detail } = event as CustomEvent;
      chosen.push([detail.item, detail.value, detail.checked]);
    });
    const actions: string[] = [];
    host.addEventListener('click', (event) => {
      const action = (event.target as Element).closest('[data-action]');
      if (action) actions.push(action.getAttribute('data-action')!);
    });
    click(trigger);
    click(item('Copy'));
    expect(chosen).toEqual([[item('Copy'), 'copy', undefined]]);
    // The click still reaches the application's delegated data-action.
    expect(actions).toEqual(['copy']);
    expect(isShown(menu)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('reports the state a checkbox choice asks for without changing it', () => {
    const { root, trigger, item } = setup({
      items: [
        { label: 'Pinned', action: 'pin', checked: false },
        { label: 'Starred', action: 'star', checked: true },
      ],
    });
    const states: unknown[] = [];
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) =>
      states.push((event as CustomEvent).detail.checked),
    );
    click(trigger);
    click(item('Pinned'));
    click(trigger);
    click(item('Starred'));
    expect(states).toEqual([true, false]);
    // The application renders the state; the items keep theirs until then.
    expect(item('Pinned').getAttribute('aria-checked')).toBe('false');
    expect(item('Starred').getAttribute('aria-checked')).toBe('true');
  });

  it('requests true from both checked and unchecked radios without mutating the group', () => {
    const { root, trigger, item } = setup({
      items: [
        { kind: 'radio', label: 'Date', value: 'date', checked: true },
        { kind: 'radio', label: 'Priority', value: 'priority', checked: false },
      ],
    });
    const requests: unknown[] = [];
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) => {
      const { checked, value } = (event as CustomEvent).detail;
      requests.push([value, checked]);
    });
    for (const option of ['Date', 'Priority']) {
      click(trigger);
      click(item(option));
    }
    expect(requests).toEqual([
      ['date', true],
      ['priority', true],
    ]);
    expect(item('Date').getAttribute('aria-checked')).toBe('true');
    expect(item('Priority').getAttribute('aria-checked')).toBe('false');
  });

  it('keeps the menu open when the choice event is canceled', () => {
    const { root, trigger, menu, item } = setup();
    const closed: HTMLElement[] = [];
    const onToggle = (event: Event) => {
      const owner = closedPopupMenuRoot(event);
      if (owner) closed.push(owner);
    };
    document.addEventListener('toggle', onToggle, true);
    root.addEventListener(POPUP_MENU_SELECT_EVENT, (event) =>
      event.preventDefault(),
    );
    click(trigger);
    click(item('Cut'));
    expect(isShown(menu)).toBe(true);
    expect(isPopupMenuOpen(root)).toBe(true);
    expect(closed).toEqual([]);
    document.removeEventListener('toggle', onToggle, true);
  });

  it('blocks a disabled command before the application sees its click', () => {
    const { host, trigger, menu, item } = setup();
    click(trigger);
    const seen = vi.fn();
    host.addEventListener('click', seen);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    item('Delete').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(seen).not.toHaveBeenCalled();
    expect(isShown(menu)).toBe(true);
  });

  it('ignores clicks outside menus and on non-elements', () => {
    setup();
    const plain = document.createElement('button');
    document.body.append(plain);
    click(plain);
    const text = document.createTextNode('x');
    document.body.append(text);
    for (const type of ['click', 'pointerdown', 'pointerover'])
      text.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    // A trigger-looking button outside a menu root is not a trigger.
    const loose = document.createElement('button');
    loose.className = 'kui-popup-menu__trigger';
    document.body.append(loose);
    click(loose);
    pointer(loose, 'pointerdown');
  });
});

describe('PopupMenu register: submenus', () => {
  it('opens with ArrowRight onto its first item and closes with ArrowLeft back to its item', async () => {
    const { trigger, item, submenu } = setup();
    click(trigger);
    item('Share').focus();
    expect(key(item('Share'), 'ArrowRight').defaultPrevented).toBe(true);
    expect(isShown(submenu)).toBe(true);
    expect(item('Share').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('Mail'));
    expect(submenu!.hasAttribute(POINTER_OPENED)).toBe(false);
    await flush();
    expect(floating.positions.at(-1)).toMatchObject({
      anchor: item('Share'),
      popup: submenu,
      placement: 'right-start',
    });
    // ArrowRight on an item without a submenu does nothing.
    expect(key(item('Mail'), 'ArrowRight').defaultPrevented).toBe(false);
    expect(key(item('Mail'), 'ArrowLeft').defaultPrevented).toBe(true);
    expect(isShown(submenu)).toBe(false);
    expect(item('Share').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(item('Share'));
    // ArrowLeft in the top level does nothing.
    expect(key(item('Share'), 'ArrowLeft').defaultPrevented).toBe(false);
  });

  it('mirrors the arrows and placement in right-to-left text', async () => {
    const { trigger, root, item, submenu } = setup();
    root.style.direction = 'rtl';
    for (const element of root.querySelectorAll<HTMLElement>('*'))
      element.style.direction = 'rtl';
    click(trigger);
    item('Share').focus();
    key(item('Share'), 'ArrowLeft');
    expect(isShown(submenu)).toBe(true);
    await flush();
    expect(floating.positions.at(-1)!.placement).toBe('left-start');
    key(document.activeElement!, 'ArrowRight');
    expect(isShown(submenu)).toBe(false);
  });

  it('closes only the submenu with Escape', () => {
    const { trigger, menu, item, submenu } = setup();
    click(trigger);
    item('Share').focus();
    key(item('Share'), 'ArrowRight');
    key(document.activeElement!, 'Escape');
    expect(isShown(submenu)).toBe(false);
    expect(isShown(menu)).toBe(true);
    expect(document.activeElement).toBe(item('Share'));
  });

  it('opens from a keyboard click into its first item, and from a pointer click without focus', () => {
    const { trigger, item, submenu } = setup();
    click(trigger);
    item('Share').focus();
    click(item('Share'), 0);
    expect(isShown(submenu)).toBe(true);
    expect(document.activeElement).toBe(item('Mail'));
    submenu!.hidePopover();
    item('Share').focus();
    click(item('Share'));
    expect(isShown(submenu)).toBe(true);
    expect(submenu!.hasAttribute(POINTER_OPENED)).toBe(true);
    expect(document.activeElement).toBe(item('Share'));
  });

  it('opens on hover, and closes after a grace period once the pointer moves to a sibling', () => {
    vi.useFakeTimers();
    const { trigger, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    expect(isShown(submenu)).toBe(true);
    expect(submenu!.hasAttribute(POINTER_OPENED)).toBe(true);
    // Hovering the same item again keeps it.
    pointer(item('Share'), 'pointerover');
    pointer(item('Copy'), 'pointerover');
    // A second leave while one close is pending schedules nothing new.
    pointer(item('Cut'), 'pointerover');
    expect(isShown(submenu)).toBe(true);
    vi.advanceTimersByTime(SUBMENU_CLOSE_DELAY);
    expect(isShown(submenu)).toBe(false);
  });

  it('stays open while the pointer is over the submenu, its safe triangle, or its item', () => {
    vi.useFakeTimers();
    const { trigger, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    pointer(item('Copy'), 'pointerover');
    // Reaching the submenu (or its ::before triangle) cancels the close.
    pointer(submenu!, 'pointerover');
    vi.advanceTimersByTime(SUBMENU_CLOSE_DELAY);
    expect(isShown(submenu)).toBe(true);
    // A close that fires while the pointer is back over the item keeps it.
    pointer(item('Copy'), 'pointerover');
    setHovered(item('Share'), true);
    vi.advanceTimersByTime(SUBMENU_CLOSE_DELAY);
    expect(isShown(submenu)).toBe(true);
    setHovered(item('Share'), false);
    pointer(item('Cut'), 'pointerover');
    setHovered(submenu!, true);
    vi.advanceTimersByTime(SUBMENU_CLOSE_DELAY);
    expect(isShown(submenu)).toBe(true);
  });

  it('ignores touch hovers, hovers outside open menus, and disabled submenu items', () => {
    const { trigger, item, submenu, menu } = setup({
      items: [
        { label: 'Copy' },
        { label: 'Share', disabled: true, submenu: [{ label: 'Mail' }] },
      ],
    });
    pointer(item('Share'), 'pointerover');
    expect(isShown(submenu)).toBe(false);
    click(trigger);
    pointer(item('Share'), 'pointerover', { pointerType: 'touch' });
    pointer(item('Share'), 'pointerover');
    expect(isShown(submenu)).toBe(false);
    // Hovering the menu's padding (no item) changes nothing.
    pointer(menu, 'pointerover');
  });

  it('publishes the safe triangle from the pointer to a pointer-opened submenu', () => {
    const { trigger, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    vi.spyOn(submenu!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(200, 100, 120, 80),
    );
    pointer(item('Share'), 'pointermove', { clientX: 150, clientY: 400 });
    const value = (name: string) =>
      submenu!.style.getPropertyValue(`--_kui-popup-menu-safe-${name}`);
    expect([
      value('x'),
      value('y'),
      value('edge'),
      value('top'),
      value('bottom'),
    ]).toEqual(['152px', '180px', '200px', '100px', '180px']);
    // Past the submenu's edge the point is held at the edge.
    pointer(item('Share'), 'pointermove', { clientX: 260, clientY: 120 });
    expect(value('x')).toBe('200px');
    // A closed submenu keeping the marker is skipped.
    resetPopovers();
    pointer(item('Share'), 'pointermove', { clientX: 1, clientY: 1 });
    expect(value('x')).toBe('200px');
  });

  it('holds the safe triangle at the left edge in right-to-left text', () => {
    const { trigger, root, item, submenu } = setup();
    for (const element of [root, ...root.querySelectorAll<HTMLElement>('*')])
      element.style.direction = 'rtl';
    click(trigger);
    pointer(item('Share'), 'pointerover');
    vi.spyOn(submenu!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(200, 100, 120, 80),
    );
    pointer(item('Share'), 'pointermove', { clientX: 400, clientY: 120 });
    expect(submenu!.style.getPropertyValue('--_kui-popup-menu-safe-x')).toBe(
      '398px',
    );
    expect(submenu!.style.getPropertyValue('--_kui-popup-menu-safe-edge')).toBe(
      '320px',
    );
    pointer(item('Share'), 'pointermove', { clientX: 250, clientY: 120 });
    expect(submenu!.style.getPropertyValue('--_kui-popup-menu-safe-x')).toBe(
      '320px',
    );
  });

  it('places a phone-width submenu above or below its parent menu', () => {
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ matches: true } as MediaQueryList);
    const { trigger, menu, item, submenu } = setup();
    vi.spyOn(menu, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(30, 100, 180, 180),
    );
    vi.spyOn(submenu!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 160, 120),
    );
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(
      390,
    );
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(
      844,
    );
    click(trigger);
    pointer(item('Share'), 'pointerover');
    expect(submenu!.style.left).toBe('30px');
    expect(submenu!.style.top).toBe('284px');
    expect(submenu!.style.maxHeight).toBe('552px');
    expect(submenu!.style.maxWidth).toBe('374px');
    expect(submenu!.getAttribute('data-placement')).toBe('bottom-start');
    expect(matchMedia).toHaveBeenCalledWith('(max-width: 480px)');
  });

  it('falls back to the window size when the root reports no client box', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
    } as MediaQueryList);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(0);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(
      0,
    );
    const { trigger, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    expect(submenu!.getAttribute('data-placement')).toMatch(
      /^(bottom|top)-start$/,
    );
  });

  it('shows one submenu per level, closing a sibling as another opens', () => {
    const { trigger, item, root } = setup({
      items: [
        { label: 'Share', submenu: [{ label: 'Mail' }] },
        { label: 'Move', submenu: [{ label: 'Inbox' }] },
      ],
    });
    const [share, move] = root.querySelectorAll<HTMLElement>('[data-submenu]');
    click(trigger);
    pointer(item('Share'), 'pointerover');
    expect(isShown(share!)).toBe(true);
    item('Move').focus();
    key(item('Move'), 'ArrowRight');
    expect(isShown(share!)).toBe(false);
    expect(isShown(move!)).toBe(true);
    expect(item('Share').getAttribute('aria-expanded')).toBe('false');
  });

  it('closes its submenus along with the menu', () => {
    const { trigger, menu, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    menu.hidePopover();
    expect(isShown(submenu)).toBe(false);
    expect(item('Share').getAttribute('aria-expanded')).toBe('false');
    expect(submenu!.hasAttribute(POINTER_OPENED)).toBe(false);
  });

  it('does not show a submenu that cannot show', () => {
    const { trigger, item, submenu } = setup();
    click(trigger);
    vi.spyOn(submenu!, 'showPopover').mockImplementation(() => {
      throw new DOMException('no', 'InvalidStateError');
    });
    pointer(item('Share'), 'pointerover');
    expect(item('Share').getAttribute('aria-expanded')).toBe('false');
  });

  it('treats a submenu whose item was removed as having no opener', () => {
    const { trigger, item, submenu } = setup();
    click(trigger);
    pointer(item('Share'), 'pointerover');
    item('Share').remove();
    submenu!.hidePopover();
    expect(isShown(submenu)).toBe(false);
  });
});

describe('PopupMenu register: robustness', () => {
  it('survives hidePopover throwing', () => {
    const { trigger, menu } = setup();
    click(trigger);
    vi.spyOn(menu, 'hidePopover').mockImplementation(() => {
      throw new DOMException('no', 'InvalidStateError');
    });
    click(trigger);
    expect(document.activeElement).not.toBe(trigger);
  });

  it('treats a selector engine without :popover-open as closed', () => {
    const { trigger, menu } = setup();
    const matches = menu.matches.bind(menu);
    vi.spyOn(menu, 'matches').mockImplementation((selector: string) => {
      if (selector === ':popover-open') throw new SyntaxError('unsupported');
      return matches(selector);
    });
    click(trigger);
    key(menu, 'ArrowDown');
  });
});
