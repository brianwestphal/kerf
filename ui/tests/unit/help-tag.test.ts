import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// Every placement the tag asks for: its trigger, the text it showed there,
// and the placement options. Positions settle at once.
const placed = vi.hoisted(() => ({
  anchors: [] as Element[],
  text: new Map<Element, string>(),
  options: [] as { placement: string; padding: number }[],
}));

vi.mock('@floating-ui/dom', () => ({
  computePosition: (
    anchor: Element,
    popup: HTMLElement,
    options: { placement: string },
  ) => {
    placed.anchors.push(anchor);
    placed.text.set(anchor, popup.textContent);
    return Promise.resolve({ x: 0, y: 0, placement: options.placement });
  },
  autoUpdate: (_anchor: Element, _popup: HTMLElement, update: () => void) => {
    update();
    return () => {};
  },
  // The flip options derive from the middleware state (KF-449TPE).
  flip: (derive: (state: unknown) => { padding: number }) => {
    const options = derive({
      x: 0,
      y: 0,
      placement: 'bottom',
      rects: {
        reference: { x: 0, y: 0, width: 0, height: 0 },
        floating: { width: 0, height: 0 },
      },
    });
    placed.options.push({ placement: 'flip', padding: options.padding });
    return { name: 'flip', fn: () => ({}) };
  },
  shift: () => ({ name: 'shift', fn: () => ({}) }),
  size: () => ({ name: 'size', fn: () => ({}) }),
}));

import {
  HELP_TAG_SHOW_DELAY,
  HELP_TAG_STYLES,
  HELP_TAG_VIEWPORT_MARGIN,
  HELP_TAG_WARM_WINDOW,
  installHelpTags,
} from '../../src/wiring/help-tags.js';
import {
  installPopoverPolyfill,
  isShown,
  resetPopovers,
} from './helpers/popover.js';

// The help tags drive one light-DOM `.kui-help-tag` popover, placed under the
// trigger they name. The fixtures are light-DOM Select and PopupMenu roots and
// toolbar buttons; the browser suites (tests/browser/select-help-tag.spec.ts,
// tests/browser/toolbar-help-tag.spec.ts) cover the real elements.

/** The one tag element, while it is in the layer. */
const tagElement = () =>
  document.querySelector<HTMLElement>('.kui-help-tag-layer > .kui-help-tag');

/** What one trigger's tag looks like: shown there now, and its text. */
interface TagView {
  readonly open: boolean;
  readonly textContent: string;
  readonly anchor: Element;
}

const viewOf = (anchor: Element): TagView => ({
  get open() {
    const tag = tagElement();
    return Boolean(tag && isShown(tag) && placed.anchors.at(-1) === anchor);
  },
  // The live text while it shows here; otherwise what it last showed here.
  get textContent() {
    return this.open
      ? tagElement()!.textContent
      : (placed.text.get(anchor) ?? '');
  },
  anchor,
});

/** The tag shown for a trigger, or null when it never showed there. */
const tagAt = (anchor: Element | null): TagView | null =>
  anchor && placed.anchors.includes(anchor) ? viewOf(anchor) : null;

let keyboardFocus = true;
// Each test's fake clock starts past the previous one, so no warm window
// (which lives in the installed listeners) carries across tests.
let clock = Date.now();
function fakeTime() {
  if (!vi.isFakeTimers()) vi.useFakeTimers({ now: (clock += 60_000) });
}

beforeAll(() => {
  installPopoverPolyfill();
  installHelpTags(document, { focusVisible: () => keyboardFocus });
  // Idempotent: a second registration adds no second set of listeners.
  installHelpTags(document);
});

afterEach(() => {
  // Leave every trigger and let any warm window lapse.
  keyboardFocus = true;
  pointerOver(document.body);
  focusIn(document.body);
  if (vi.isFakeTimers()) vi.advanceTimersByTime(HELP_TAG_WARM_WINDOW + 1);
  vi.useRealTimers();
  resetPopovers();
  placed.anchors.length = 0;
  placed.text.clear();
  placed.options.length = 0;
  document.body.replaceChildren();
});

function select({
  name = 'Filter by Label',
  iconOnly = true,
  multipleSummary,
  choice,
}: {
  name?: string;
  iconOnly?: boolean;
  multipleSummary?: string;
  choice?: string;
} = {}) {
  fakeTime();
  const host = document.createElement('kui-select');
  host.dataset.component = 'select';
  host.dataset.selectedPresentation = iconOnly ? 'icon-only' : 'label';
  const trigger = document.createElement('button');
  trigger.className = 'kui-select__trigger';
  // A multiple icon trigger's name already ends with the chosen labels.
  if (name) trigger.setAttribute('aria-label', name + (multipleSummary ?? ''));
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  trigger.append(icon);
  if (choice !== undefined) {
    const value = document.createElement('span');
    value.className = 'kui-select__value';
    value.innerHTML = choice;
    trigger.append(value);
  }
  const listbox = document.createElement('div');
  listbox.className = 'kui-select__popup';
  const option = document.createElement('div');
  option.className = 'kui-select__option';
  listbox.append(option);
  host.append(trigger, listbox);
  document.body.append(host);
  return { host, combobox: trigger, input: trigger, listbox, option };
}

/** The Select's popup opening (or closing), as its controller does it. */
function openPopup(host: Element, listbox: Element, open = true) {
  host.toggleAttribute('open', open);
  if (open) toggle(listbox, 'open');
}

function popupMenu({ label = 'Sort Tickets' }: { label?: string | null } = {}) {
  fakeTime();
  const host = document.createElement('span');
  host.className = 'kui-popup-menu';
  host.dataset.component = 'popup-menu';
  const trigger = document.createElement('button');
  trigger.className = 'kui-popup-menu__trigger';
  trigger.setAttribute('aria-expanded', 'false');
  const text = document.createElement('span');
  if (label === null) {
    text.className = 'kui-popup-menu__text';
    text.textContent = 'Actions';
  } else {
    text.className = 'kui-popup-menu__label';
    text.textContent = label;
  }
  trigger.append(text);
  const menu = document.createElement('div');
  menu.className = 'kui-popup-menu__menu';
  const item = document.createElement('button');
  item.className = 'kui-popup-menu__item';
  menu.append(item);
  host.append(trigger, menu);
  document.body.append(host);
  return { host, trigger, item, menu };
}

/** A Select's or PopupMenu's tag, anchored to its trigger. */
const tagOf = (host: Element) =>
  tagAt(
    host.querySelector(
      ':scope > :is(.kui-popup-menu__trigger, .kui-select__trigger)',
    ),
  );

function toggle(menu: Element, newState: 'open' | 'closed') {
  const event = new Event('beforetoggle');
  Object.defineProperty(event, 'newState', { value: newState });
  menu.dispatchEvent(event);
}

function pointerOver(target: EventTarget, pointerType = 'mouse') {
  target.dispatchEvent(
    new PointerEvent('pointerover', {
      bubbles: true,
      composed: true,
      pointerType,
    }),
  );
}

function pointerOutOfWindow(target: EventTarget) {
  target.dispatchEvent(
    new PointerEvent('pointerout', {
      bubbles: true,
      composed: true,
      relatedTarget: null,
    }),
  );
}

function pointerDown(target: EventTarget) {
  target.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, composed: true }),
  );
}

function focusIn(target: EventTarget) {
  target.dispatchEvent(
    new FocusEvent('focusin', { bubbles: true, composed: true }),
  );
}

function focusOut(target: EventTarget, relatedTarget: EventTarget | null) {
  target.dispatchEvent(
    new FocusEvent('focusout', {
      bubbles: true,
      composed: true,
      relatedTarget,
    }),
  );
}

describe('icon-only trigger help tags', () => {
  it('show a multiple filter name and chosen labels after the hover delay', async () => {
    const { host, combobox, input } = select({
      multipleSummary: ': Bug, Docs',
    });
    pointerOver(input);
    expect(tagOf(host)).toBeNull();
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY - 1);
    expect(tagOf(host)).toBeNull();
    vi.advanceTimersByTime(1);
    const tag = tagOf(host)!;
    expect(tag.open).toBe(true);
    expect(tag.textContent).toBe('Filter by Label: Bug, Docs');
    expect(tag.anchor).toBe(combobox);
    // An aria-hidden manual popover with no relationship to the trigger, so
    // it never renames it; placed below it, clear of the viewport edge.
    const element = tagElement()!;
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.getAttribute('popover')).toBe('manual');
    expect(element.id).toBe('');
    expect(combobox.hasAttribute('aria-describedby')).toBe(false);
    await Promise.resolve();
    expect(element.getAttribute('data-placement')).toBe('bottom');
    expect(placed.options.at(-1)).toEqual({
      placement: 'flip',
      padding: HELP_TAG_VIEWPORT_MARGIN,
    });

    // Moving within the trigger keeps it; leaving hides it.
    pointerOver(combobox);
    expect(tag.open).toBe(true);
    pointerOver(document.body);
    expect(tag.open).toBe(false);
  });

  it('still shows, outside the top layer, without the Popover API', () => {
    const { host, input } = select({ multipleSummary: '' });
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const show = proto.showPopover;
    const hide = proto.hidePopover;
    delete proto.showPopover;
    delete proto.hidePopover;
    try {
      focusIn(input);
      expect(tagElement()!.textContent).toBe('Filter by Label');
      expect(tagOf(host)!.textContent).toBe('Filter by Label');
      focusIn(document.body);
      expect(tagElement()).toBeNull();
    } finally {
      proto.showPopover = show;
      proto.hidePopover = hide;
    }
  });

  it('looks the same whatever CSS the application loads', () => {
    // The install adopts the tag's own zero-specificity stylesheet.
    const sheet = document.adoptedStyleSheets.find((candidate) =>
      [...candidate.cssRules].some((rule) =>
        rule.cssText.includes('.kui-help-tag'),
      ),
    );
    expect(sheet).toBeDefined();
    expect(HELP_TAG_STYLES).toContain(':where(.kui-help-tag)');
    expect(HELP_TAG_STYLES).toContain('pointer-events: none');
    // Installing again adopts nothing more.
    const count = document.adoptedStyleSheets.length;
    installHelpTags(document);
    expect(document.adoptedStyleSheets).toHaveLength(count);
  });

  it('names a single Select and its current choice, and follows a change', () => {
    const { host, input } = select({
      name: 'Rendering Balance',
      choice: 'Balanced',
    });
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    const tag = tagOf(host)!;
    expect(tag.textContent).toBe('Rendering Balance: Balanced');
    const value = host.querySelector('.kui-select__value')!;
    value.textContent = 'Quiet';
    host.dispatchEvent(new Event('change', { bubbles: true }));
    expect(tag.textContent).toBe('Rendering Balance: Quiet');
    value.textContent = 'Explicit';
    host.dispatchEvent(new Event('input', { bubbles: true }));
    expect(tag.textContent).toBe('Rendering Balance: Explicit');
    // A change on another control leaves the tag alone.
    const other = select({ name: 'Other', choice: 'A' });
    other.host.dispatchEvent(new Event('change', { bubbles: true }));
    document.body.dispatchEvent(new Event('change', { bubbles: true }));
    expect(tag.textContent).toBe('Rendering Balance: Explicit');
  });

  it('collapses the value text and falls back to the bare name', () => {
    const fromText = select({
      name: 'Mode',
      choice: '  <span></span>\n  Quiet  ',
    });
    focusIn(fromText.input);
    expect(tagOf(fromText.host)!.textContent).toBe('Mode: Quiet');
    const same = select({ name: 'Mode', choice: 'Mode' });
    focusIn(same.input);
    expect(tagOf(same.host)!.textContent).toBe('Mode');
    const none = select({ name: 'Mode' });
    focusIn(none.input);
    expect(tagOf(none.host)!.textContent).toBe('Mode');
    const empty = select({ name: '', choice: '' });
    focusIn(empty.input);
    expect(tagOf(empty.host)).toBeNull();
  });

  it('ignores labeled Selects, text PopupMenus, the popup, and touch', () => {
    const labeled = select({ iconOnly: false });
    pointerOver(labeled.input);
    focusIn(labeled.input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(labeled.host)).toBeNull();

    const text = popupMenu({ label: null });
    pointerOver(text.trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(text.host)).toBeNull();

    // A content trigger (a Badge) shows its meaning itself.
    const content = popupMenu({ label: 'Status: Started' });
    content.host.dataset.trigger = 'content';
    pointerOver(content.trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(content.host)).toBeNull();

    const filter = select({ multipleSummary: '' });
    pointerOver(filter.listbox);
    pointerOver(filter.option);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(filter.host)).toBeNull();
    pointerOver(filter.input, 'touch');
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(filter.host)).toBeNull();
  });

  it('names an icon-only PopupMenu trigger in the body layer, in its color scheme', () => {
    const { host, trigger } = popupMenu();
    trigger.style.colorScheme = 'dark';
    pointerOver(trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    const tag = tagOf(host)!;
    expect(tag.textContent).toBe('Sort Tickets');
    expect(tag.anchor).toBe(trigger);
    expect(tagElement()!.parentElement?.className).toBe('kui-help-tag-layer');
    expect(tagElement()!.style.colorScheme).toBe('dark');

    // The menu itself is not the trigger.
    const other = popupMenu({ label: 'Other' });
    pointerOver(other.item);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(other.host)).toBeNull();

    const unnamed = popupMenu({ label: '' });
    pointerOver(unnamed.trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(unnamed.host)).toBeNull();
  });

  it('hides a PopupMenu tag when its menu opens and shows none while it is open', () => {
    const { host, trigger, menu } = popupMenu();
    focusIn(trigger);
    const tag = tagOf(host)!;
    expect(tag.open).toBe(true);
    // A closing toggle, another popover's toggle, or a submenu's is not it.
    toggle(menu, 'closed');
    const stray = document.createElement('div');
    stray.className = 'kui-popup-menu__menu';
    document.body.append(stray);
    toggle(stray, 'open');
    toggle(document.body, 'open');
    expect(tag.open).toBe(true);
    toggle(menu, 'open');
    expect(tag.open).toBe(false);
    // While it is open (aria-expanded), hovering the trigger shows nothing.
    trigger.setAttribute('aria-expanded', 'true');
    focusOut(trigger, document.body);
    focusIn(document.body);
    pointerOver(document.body);
    pointerOver(trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(false);
    trigger.setAttribute('aria-expanded', 'false');
    pointerOver(document.body);
    pointerOver(trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(host)!.open).toBe(true);
  });

  it('ignores a toggle on a menu whose root is not an icon-only PopupMenu', () => {
    const { host, trigger, menu } = popupMenu({ label: null });
    focusIn(trigger);
    toggle(menu, 'open');
    expect(tagOf(host)).toBeNull();
  });

  it('shows at once on keyboard focus, never on a click focus', () => {
    const { host, input, option } = select({ multipleSummary: ': Bug' });
    keyboardFocus = false;
    focusIn(input);
    expect(tagOf(host)).toBeNull();
    focusOut(input, null);
    keyboardFocus = true;
    focusIn(input);
    const tag = tagOf(host)!;
    expect(tag.open).toBe(true);
    // Re-focusing the same trigger changes nothing.
    focusIn(input);
    expect(tag.open).toBe(true);
    // Focus moving within the control is handled by focusin, not focusout.
    focusOut(input, option);
    expect(tag.open).toBe(true);
    // Focus leaving the trigger hides the tag.
    focusOut(input, document.body);
    expect(tag.open).toBe(false);
    focusOut(document.body, null);
  });

  it('keeps a focus tag while the pointer leaves, and a hover tag while focus leaves', () => {
    const { host, input } = select({ multipleSummary: '' });
    focusIn(input);
    const tag = tagOf(host)!;
    pointerOver(input);
    expect(tag.open).toBe(true);
    pointerOver(document.body);
    expect(tag.open).toBe(true);
    focusIn(document.body);
    expect(tag.open).toBe(false);

    vi.advanceTimersByTime(HELP_TAG_WARM_WINDOW + 1);
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(true);
    focusIn(input);
    focusOut(input, null);
    expect(tag.open).toBe(true);
    pointerOutOfWindow(input);
    expect(tag.open).toBe(false);
    // A pointerout to another element is not leaving the window.
    input.dispatchEvent(
      new PointerEvent('pointerout', {
        bubbles: true,
        composed: true,
        relatedTarget: document.body,
      }),
    );
    pointerOutOfWindow(document.body);
  });

  it('hovering another trigger replaces a focus tag', () => {
    const focused = popupMenu({ label: 'Sort' });
    const hovered = popupMenu({ label: 'More' });
    focusIn(focused.trigger);
    expect(tagOf(focused.host)!.open).toBe(true);
    pointerOver(hovered.trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(hovered.host)!.open).toBe(true);
    expect(tagOf(focused.host)!.open).toBe(false);
    // Hovering the focused trigger (whose tag the hover replaced) reopens it.
    pointerOver(focused.trigger);
    expect(tagOf(focused.host)!.open).toBe(true);
    expect(tagOf(hovered.host)!.open).toBe(false);
  });

  it('shows a neighbor at once while warm, after the delay once cold', () => {
    const first = popupMenu({ label: 'Sort' });
    const second = popupMenu({ label: 'More' });
    pointerOver(first.trigger);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    pointerOver(document.body);
    pointerOver(second.trigger);
    expect(tagOf(second.host)!.open).toBe(true);
    pointerOver(document.body);
    vi.advanceTimersByTime(HELP_TAG_WARM_WINDOW + 1);
    pointerOver(first.trigger);
    expect(tagOf(first.host)!.open).toBe(false);
    // Leaving before the delay cancels the pending tag.
    pointerOver(document.body);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(first.host)!.open).toBe(false);
  });

  it('hides for the open popup and stays hidden until the pointer moves elsewhere', () => {
    const { host, input, option, listbox } = select({ multipleSummary: '' });
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    const tag = tagOf(host)!;
    pointerDown(input);
    expect(tag.open).toBe(false);
    openPopup(host, listbox);
    // The pointer in the open popup, and back on the trigger, shows nothing.
    pointerOver(option);
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(false);
    openPopup(host, listbox, false);
    // Still on the trigger after the popup closes: still dismissed.
    pointerOver(input.parentElement!);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(false);
    pointerOver(document.body);
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(true);
    // An open popup never shows a tag.
    pointerOver(document.body);
    host.setAttribute('open', '');
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(false);
    host.removeAttribute('open');
  });

  it('hides a keyboard tag when its popup opens and not again when it closes', () => {
    const { host, input, option, listbox } = select({ multipleSummary: '' });
    focusIn(input);
    const tag = tagOf(host)!;
    openPopup(host, listbox);
    expect(tag.open).toBe(false);
    // Focus visits the popup and returns to the trigger on close.
    focusOut(input, host);
    focusIn(option);
    openPopup(host, listbox, false);
    focusIn(input);
    expect(tag.open).toBe(false);
    // Tabbing away ends the dismissal; returning shows it again.
    focusOut(input, document.body);
    focusIn(document.body);
    focusIn(input);
    expect(tag.open).toBe(true);
    // A toggle on something else inside the control is not the popup opening.
    toggle(option, 'open');
    expect(tag.open).toBe(true);
    toggle(document.body, 'open');
    expect(tag.open).toBe(true);
  });

  it('dismisses on Escape until focus leaves', () => {
    const { host, input } = select({ multipleSummary: '' });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    focusIn(input);
    const tag = tagOf(host)!;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(tag.open).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tag.open).toBe(false);
    pointerOver(input);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag.open).toBe(false);
    focusOut(input, null);
    focusIn(input);
    expect(tag.open).toBe(true);
  });

  it('does not show for a trigger removed before its hover delay', () => {
    const { host, input } = select({ multipleSummary: '' });
    pointerOver(input);
    host.remove();
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagOf(host)).toBeNull();
  });

  it('ignores a pointer press outside any trigger', () => {
    const { host, input } = select({ multipleSummary: '' });
    pointerDown(document.body);
    focusIn(input);
    expect(tagOf(host)!.open).toBe(true);
  });

  it('treats a Select without a trigger as having nothing to name', () => {
    fakeTime();
    const host = document.createElement('kui-select');
    host.dataset.component = 'select';
    host.dataset.selectedPresentation = 'icon-only';
    const inner = document.createElement('span');
    host.append(inner);
    document.body.append(host);
    focusIn(inner);
    pointerOver(inner);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(host.querySelector('wa-tooltip')).toBeNull();
    // A non-HTMLElement event target on the path is skipped.
    focusIn(document);
  });
});

function toolbarControl({
  label = 'Pin View' as string | null,
  element = 'button',
  href = '#pin' as string | null,
  text = '',
  title,
  id,
  inGroup = true,
}: {
  label?: string | null;
  element?: 'button' | 'a';
  href?: string | null;
  text?: string;
  title?: string;
  id?: string;
  inGroup?: boolean;
} = {}) {
  fakeTime();
  const group = document.createElement('div');
  if (inGroup) group.className = 'kui-toolbar-control-group';
  const control = document.createElement(element);
  if (element === 'a' && href !== null) control.setAttribute('href', href);
  if (label !== null) control.setAttribute('aria-label', label);
  if (title !== undefined) control.title = title;
  if (id) control.id = id;
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  control.append(icon);
  if (text) control.append(text);
  group.append(control);
  document.body.append(group);
  return { group, control, icon };
}

const layerOf = () =>
  document.body.querySelector<HTMLElement>(':scope > .kui-help-tag-layer');
/** The toolbar controls a tag has shown at, in the order it first did. */
const buttonTags = () =>
  [...new Set(placed.anchors)]
    .filter((anchor) => anchor.matches('button, a'))
    .map(viewOf);

describe('icon-only toolbar button help tags', () => {
  it('show for a standalone icon-only Button outside any group', () => {
    const { group, control, icon } = toolbarControl({
      label: 'Open conversation',
      inGroup: false,
    });
    control.className = 'kui-button';
    control.setAttribute('data-icon-only', '');
    pointerOver(icon);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    const [tag] = buttonTags();
    expect(tag!.textContent).toBe('Open conversation');
    expect(tag!.anchor).toBe(control);
    group.remove();
  });

  it('show the aria-label after the hover delay in a body-level layer', () => {
    const { control, icon } = toolbarControl();
    pointerOver(icon);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY - 1);
    expect(buttonTags()).toEqual([]);
    vi.advanceTimersByTime(1);
    const [tag] = buttonTags();
    expect(tag!.open).toBe(true);
    expect(tag!.textContent).toBe('Pin View');
    expect(tag!.anchor).toBe(control);
    const element = tagElement()!;
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.getAttribute('popover')).toBe('manual');
    expect(element.style.colorScheme).toBe(
      window.getComputedStyle(control).colorScheme,
    );
    // The layer is aria-hidden, skipped by a morph, and out of the body's flow.
    const layer = layerOf()!;
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.hasAttribute('data-morph-skip')).toBe(true);
    expect(layer.style.position).toBe('fixed');
    // The button keeps its own name and gains no relationship to the tag.
    expect(control.getAttribute('aria-label')).toBe('Pin View');
    expect(control.hasAttribute('aria-labelledby')).toBe(false);
    expect(control.hasAttribute('aria-describedby')).toBe(false);

    pointerOver(document.body);
    expect(tag!.open).toBe(false);
    // Once hidden, the tag leaves the layer; the next hover shows it again.
    expect(element.isConnected).toBe(false);
    expect(isShown(element)).toBe(false);
    vi.advanceTimersByTime(HELP_TAG_WARM_WINDOW + 1);
    pointerOver(control);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tagElement()).toBe(element);
    expect(tag!.open).toBe(true);
  });

  it('hides at once and shows again when focus returns', () => {
    const { control } = toolbarControl();
    focusIn(control);
    const [tag] = buttonTags();
    focusIn(document.body);
    expect(tag!.open).toBe(false);
    expect(tagElement()).toBeNull();
    focusIn(control);
    expect(tag!.open).toBe(true);
    expect(buttonTags()).toHaveLength(1);
  });

  it('keeps a moved anchor and clears its tag when the anchor is removed', async () => {
    const { group, control } = toolbarControl({ label: 'Show Files' });
    pointerOver(control);
    focusIn(control);
    expect(tagElement()?.textContent).toBe('Show Files');

    group.remove();
    document.body.append(group);
    await vi.advanceTimersByTimeAsync(1);
    expect(tagElement()?.textContent).toBe('Show Files');

    control.remove();
    await vi.advanceTimersByTimeAsync(1);
    expect(tagElement()).toBeNull();

    const replacement = toolbarControl({ label: 'Hide Files' });
    focusIn(replacement.control);
    expect(tagElement()?.textContent).toBe('Hide Files');
  });

  it('shows at once on keyboard focus, never on a click focus', () => {
    const { control } = toolbarControl();
    keyboardFocus = false;
    focusIn(control);
    expect(buttonTags()).toEqual([]);
    focusIn(document.body);
    keyboardFocus = true;
    focusIn(control);
    expect(buttonTags()[0]!.open).toBe(true);
  });

  it('hides on a press and on Escape until the pointer or focus moves on', () => {
    const { control } = toolbarControl();
    pointerOver(control);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    const [tag] = buttonTags();
    pointerDown(control);
    expect(tag!.open).toBe(false);
    // Keyboard focus from the press does not bring it back.
    focusIn(control);
    expect(tag!.open).toBe(false);
    pointerOver(document.body);
    focusOut(control, null);
    focusIn(document.body);
    vi.advanceTimersByTime(HELP_TAG_WARM_WINDOW + 1);

    focusIn(control);
    expect(tag!.open).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tag!.open).toBe(false);
    pointerOver(control);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(tag!.open).toBe(false);
  });

  it('moves along a toolbar at once while warm, across buttons and Selects', () => {
    const pin = toolbarControl();
    const share = toolbarControl({ label: 'Share' });
    const filter = select({ multipleSummary: '' });
    pointerOver(pin.control);
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    pointerOver(share.control);
    const tags = buttonTags();
    expect(tags.map((tag) => [tag.textContent, tag.open])).toEqual([
      ['Pin View', false],
      ['Share', true],
    ]);
    pointerOver(filter.input);
    expect(tagOf(filter.host)!.open).toBe(true);
    expect(tags[1]!.open).toBe(false);
    pointerOver(pin.control);
    expect(tags[0]!.open).toBe(true);
  });

  it('names an icon-only link and re-attaches a layer a body morph dropped', () => {
    const first = toolbarControl({ element: 'a', label: '  Open\n docs ' });
    focusIn(first.control);
    expect(buttonTags()[0]!.textContent).toBe('Open docs');
    focusIn(document.body);
    const layer = layerOf()!;
    layer.remove();
    const second = toolbarControl({ label: 'Share' });
    focusIn(second.control);
    expect(layerOf()).toBe(layer);
    expect(buttonTags().at(-1)!.textContent).toBe('Share');
  });

  it('ignores controls with visible text, a title, their own tooltip, or no toolbar', () => {
    const skipped = [
      toolbarControl({ text: 'Pin' }),
      toolbarControl({ title: 'Pin View' }),
      toolbarControl({ label: null }),
      toolbarControl({ label: '   ' }),
      toolbarControl({ inGroup: false }),
      toolbarControl({ element: 'a', href: null }),
      toolbarControl({ id: 'pin:view' }),
    ];
    const own = document.createElement('wa-tooltip');
    own.setAttribute('for', 'pin:view');
    document.body.append(own);
    for (const { control } of skipped) {
      focusIn(control);
      pointerOver(control);
      vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    }
    expect(buttonTags()).toEqual([]);
    // An id with no tooltip `for` it still gets a tag.
    const named = toolbarControl({ id: 'share' });
    focusIn(named.control);
    expect(buttonTags()).toHaveLength(1);
  });

  it('touch never shows a tag', () => {
    const { control } = toolbarControl();
    pointerOver(control, 'touch');
    vi.advanceTimersByTime(HELP_TAG_SHOW_DELAY);
    expect(buttonTags()).toEqual([]);
  });
});

describe('focus-visible default', () => {
  it('reads :focus-visible and treats an unsupported selector as not visible', async () => {
    vi.resetModules();
    const { installHelpTags: install } =
      await import('../../src/wiring/help-tags.js');
    const doc = document.implementation.createHTMLDocument('help');
    install(doc);
    const host = doc.createElement('span');
    host.dataset.component = 'popup-menu';
    const trigger = doc.createElement('button');
    trigger.className = 'kui-popup-menu__trigger';
    trigger.innerHTML = '<span class="kui-popup-menu__label">Sort</span>';
    host.append(trigger);
    doc.body.append(host);
    const matches = vi
      .spyOn(trigger, 'matches')
      .mockImplementationOnce(() => {
        throw new SyntaxError('unsupported');
      })
      .mockImplementationOnce(() => false);
    focusIn(trigger);
    focusIn(doc.body);
    focusIn(trigger);
    expect(matches).toHaveBeenCalledWith(':focus-visible');
    expect(doc.querySelector('.kui-help-tag')).toBeNull();
  });
});
