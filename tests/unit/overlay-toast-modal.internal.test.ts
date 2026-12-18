/**
 * KF-9NQ3Q6: the region kerf creates for `toast()` follows the topmost open
 * modal `<dialog>` into its host slot (a modal inerts everything outside it),
 * enters the top layer as a manual popover there, and returns to
 * `document.body` when no modal is open or its last toast goes. KF-MXX7J5: a
 * hosting modal removed from the document while open counts as a close. An app-placed
 * region or a `container` stays put. Real top-layer painting, clicks, and
 * focus are pinned in `ui/tests/browser/overlay-toast.spec.ts`.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';

import { raw } from '../../src/jsx-runtime.js';
import { overlay, toast } from '../../src/overlay.js';

const HOST = '[data-kerf-overlay-host]';
const cleanups: Array<() => void> = [];
const realMatches = Element.prototype.matches;
let modals: Set<Element>;
let matches: MockInstance<typeof Element.prototype.matches>;

beforeEach(() => {
  document.body.innerHTML = '';
  modals = new Set();
  // happy-dom has no `:modal`: report the dialogs a test opened as modal.
  matches = vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
    this: Element,
    selector: string,
  ) {
    return selector === ':modal'
      ? modals.has(this)
      : realMatches.call(this, selector);
  });
});
afterEach(async () => {
  cleanups.splice(0).forEach((fn) => fn());
  vi.useRealTimers();
  // A region still showing toasts in a modal follows that modal out of the
  // document (KF-MXX7J5) and comes back to the page; the second wipe takes it
  // out with no parent, which ends its watch.
  document.body.innerHTML = '';
  await settle();
  document.body.innerHTML = '';
  await settle();
  matches.mockRestore();
});

/** Let the region's `open` watch (a MutationObserver) run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function openAppDialog(id: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.innerHTML = '<p>content</p>';
  document.body.appendChild(dialog);
  dialog.showModal();
  modals.add(dialog);
  return dialog;
}
function closeAppDialog(dialog: HTMLDialogElement) {
  modals.delete(dialog);
  dialog.close();
}
const region = () => document.querySelector('.kerf-toasts') as HTMLElement;

describe('toast() over a modal <dialog>', () => {
  it('hosts a new toast in the open modal’s slot as a manual popover, and returns after close', async () => {
    const dialog = openAppDialog('d');
    const handle = toast('Saved', { duration: 0 });
    const slot = dialog.querySelector(HOST) as HTMLElement;
    expect(slot.hasAttribute('data-morph-skip')).toBe(true);
    expect(slot.hasAttribute('data-morph-preserve')).toBe(true);
    expect(region().parentElement).toBe(slot);
    expect(region().getAttribute('popover')).toBe('manual');
    expect(handle.el.parentElement).toBe(region());

    closeAppDialog(dialog);
    await settle();
    expect(region().parentElement).toBe(document.body);
    expect(region().hasAttribute('popover')).toBe(false);
    handle.dismiss({ instant: true });
  });

  it('moves toasts already showing into a modal that opens later, and back', async () => {
    toast('one', { duration: 0 });
    toast('two', { duration: 0 });
    expect(region().parentElement).toBe(document.body);
    const dialog = openAppDialog('d');
    await settle();
    expect(region().parentElement).toBe(dialog.querySelector(HOST));
    expect(region().querySelectorAll('.kerf-toast')).toHaveLength(2);
    closeAppDialog(dialog);
    await settle();
    expect(region().parentElement).toBe(document.body);
  });

  it('follows the topmost of several modals, then the one beneath it', async () => {
    toast('x', { duration: 0 });
    const first = openAppDialog('first');
    await settle();
    const second = openAppDialog('second');
    await settle();
    expect(region().closest('dialog')).toBe(second);
    closeAppDialog(second);
    await settle();
    expect(region().closest('dialog')).toBe(first);
    closeAppDialog(first);
    await settle();
    expect(region().parentElement).toBe(document.body);
  });

  it('uses document order for modals already open, after any kerf opened', () => {
    const app = openAppDialog('app');
    const kerf = overlay(raw('<p>kerf</p>'), {
      native: true,
      initialFocus: false,
    });
    cleanups.push(() => kerf.close());
    const later = openAppDialog('later');
    // `later` comes after `kerf` in the document, but kerf stacked its own
    // dialog, so it ranks above the app's two.
    toast('x', { duration: 0 });
    expect(region().closest('dialog')).toBe(kerf.el);
    expect(app.querySelector(HOST)).toBeNull();
    expect(later.querySelector(HOST)).toBeNull();
  });

  it('returns to the body and stops following once its last toast goes', async () => {
    const dialog = openAppDialog('d');
    const handle = toast('x', { duration: 0 });
    expect(region().closest('dialog')).toBe(dialog);
    handle.dismiss({ instant: true });
    expect(region().parentElement).toBe(document.body);
    expect(region().hasAttribute('popover')).toBe(false);
    closeAppDialog(dialog);
    const next = openAppDialog('next');
    await settle();
    expect(region().parentElement).toBe(document.body);
    expect(next.querySelector(HOST)).toBeNull();
  });

  it('returns to the page when its hosting modal is unmounted while open', async () => {
    const dialog = openAppDialog('d');
    const handle = toast('Saved', { duration: 0 });
    expect(region().closest('dialog')).toBe(dialog);
    const carried = region();
    modals.delete(dialog);
    dialog.remove();
    await settle();
    expect(handle.el.isConnected).toBe(true);
    expect(region()).toBe(carried);
    expect(region().parentElement).toBe(document.body);
    expect(region().hasAttribute('popover')).toBe(false);
    expect(handle.el.parentElement).toBe(region());
    handle.dismiss({ instant: true });
    expect(handle.el.isConnected).toBe(false);
    // Still following: a modal opened afterwards hosts the next toast.
    const next = openAppDialog('next');
    toast('Again', { duration: 0 });
    expect(region().closest('dialog')).toBe(next);
  });

  it('moves into the remaining open modal when the top one is unmounted', async () => {
    const handle = toast('x', { duration: 0 });
    // Opened after the watch started, so both are in its opening order.
    const first = openAppDialog('first');
    await settle();
    const second = openAppDialog('second');
    await settle();
    expect(region().closest('dialog')).toBe(second);
    modals.delete(second);
    second.remove();
    await settle();
    expect(handle.el.isConnected).toBe(true);
    expect(region().closest('dialog')).toBe(first);
    expect(region().getAttribute('popover')).toBe('manual');
  });

  it('follows a modal removed with its ancestor, and ignores DOM churn elsewhere', async () => {
    const dialog = openAppDialog('d');
    const handle = toast('x', { duration: 0 });
    const other = document.createElement('p');
    document.body.appendChild(other);
    other.remove();
    await settle();
    expect(region().closest('dialog')).toBe(dialog);
    const wrapper = document.createElement('section');
    document.body.appendChild(wrapper);
    wrapper.appendChild(dialog);
    await settle();
    expect(region().closest('dialog')).toBe(dialog);
    modals.delete(dialog);
    wrapper.remove();
    await settle();
    expect(handle.el.isConnected).toBe(true);
    expect(region().parentElement).toBe(document.body);
  });

  it('keeps a finite toast’s remaining time across the move', async () => {
    const dialog = openAppDialog('d');
    const handle = toast('x', { duration: 400 });
    await new Promise((resolve) => setTimeout(resolve, 250));
    modals.delete(dialog);
    dialog.remove();
    await settle();
    expect(handle.el.isConnected).toBe(true);
    // Not restarted: gone by the original 400 ms, well short of 250 + 400.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(handle.el.isConnected).toBe(false);
  });

  it('stops following when the app removes the region', async () => {
    toast('x', { duration: 0 });
    const removed = region();
    removed.remove();
    const dialog = openAppDialog('d');
    await settle();
    expect(removed.isConnected).toBe(false);
    expect(dialog.querySelector(HOST)).toBeNull();
  });

  it('leaves a container, and an app-placed region, where the app put them', async () => {
    const box = document.createElement('div');
    const placed = document.createElement('div');
    placed.className = 'kerf-toasts';
    document.body.append(box, placed);
    const dialog = openAppDialog('d');
    toast('in box', { duration: 0, container: box });
    toast('in placed', { duration: 0 });
    await settle();
    expect(box.parentElement).toBe(document.body);
    expect(placed.parentElement).toBe(document.body);
    expect(placed.hasAttribute('popover')).toBe(false);
    expect(dialog.querySelector(HOST)).toBeNull();
  });

  it('shows the popover in engines with the Popover API, once per placement', () => {
    const show = vi.fn(function (this: HTMLElement) {
      this.dataset.open = '';
    });
    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: show,
    });
    cleanups.push(() => {
      delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover;
    });
    matches.mockImplementation(function (this: Element, selector: string) {
      if (selector === ':modal') return modals.has(this);
      if (selector === ':popover-open')
        return (this as HTMLElement).dataset.open !== undefined;
      return realMatches.call(this, selector);
    });
    openAppDialog('d');
    toast('one', { duration: 0 });
    toast('two', { duration: 0 });
    expect(show).toHaveBeenCalledTimes(1);
  });
});

describe('toast() over a modal <dialog> in a shadow root (wa-dialog)', () => {
  beforeAll(() => {
    Object.defineProperty(Element.prototype, 'assignedSlot', {
      configurable: true,
      get(this: Element) {
        const slots = this.parentElement?.shadowRoot?.querySelectorAll('slot');
        return (
          Array.from(slots ?? []).find((slot) =>
            slot.assignedElements().includes(this),
          ) ?? null
        );
      },
    });
  });
  afterAll(() => {
    delete (Element.prototype as { assignedSlot?: unknown }).assignedSlot;
  });

  it('hosts the region in the shadow host’s light DOM, slotted into the dialog', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<dialog><slot></slot></dialog>';
    const inner = root.querySelector('dialog') as HTMLDialogElement;
    toast('x', { duration: 0 });
    inner.showModal();
    modals.add(inner);
    // The shadow root existed when the watch started, so it is watched too.
    await settle();
    const slot = host.querySelector(HOST) as HTMLElement;
    expect(slot.parentElement).toBe(host);
    expect(region().parentElement).toBe(slot);
    modals.delete(inner);
    inner.close();
    await settle();
    expect(region().parentElement).toBe(document.body);
  });
});
