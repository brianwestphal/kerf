/**
 * `toast()` for `kerfjs/overlay` — a non-modal, auto-dismissing notification that
 * stacks in a shared body-level region. Split out of `overlay.ts` (KF-513) since
 * it's a distinct transient-UI concern from the modal dialogs; re-exported from
 * `overlay.ts` so the public `kerfjs/overlay` surface is unchanged. Structural
 * only — kerf ships no CSS; you style the region / toast / animations.
 */
import { type SafeHtml } from './jsx-runtime.js';
import { mount, type MountResult } from './mount.js';
import {
  modalDialogHost,
  openModalDialogs,
  openShadowRoots,
} from './overlay-core.js';
import { escapeHtml } from './utils/escapeHtml.js';

/** Content for a {@link toast}: an escaped text string, trusted `SafeHtml`, or a render function. */
export type ToastContent = string | SafeHtml | (() => MountResult);

/** Accent variant for a {@link toast} — mapped to a `${className}--${variant}` class. */
export type ToastVariant = 'info' | 'success' | 'warning';

/** Options for {@link toast}. */
export interface ToastOptions {
  /** Where toasts stack. Default: a lazily-created `<div class="kerf-toasts">` on `document.body`. */
  container?: Element;
  /** Class on the toast element. Default `'kerf-toast'`. */
  className?: string;
  /** Auto-dismiss after this many ms. `0` keeps it until dismissed by hand. Default `4000`. */
  duration?: number;
  /** ARIA role. Default `'status'`. */
  role?: string;
  /**
   * `'stack'` (default) shows toasts stacked in the region; `'replace'` dismisses
   * the region's current toast(s) first (collapse-to-latest for a rapid sequence).
   */
  mode?: 'stack' | 'replace';
  /**
   * How `mode: 'replace'` drops the prior toast(s): `'fade'` (default) runs their
   * full exit transition (nice for a STACKING region), or `'instant'` removes them
   * synchronously with no exit — what a single, exactly-centered toast slot wants,
   * so the outgoing and incoming messages never cross-fade in the same spot.
   */
  collapse?: 'fade' | 'instant';
  /** Accent variant — adds a `${className}--${variant}` class (kerf ships no CSS; you style it). */
  variant?: ToastVariant;
  /** Class added on the next animation frame after mount, so a CSS **entrance** transition can run. */
  enterClass?: string;
  /**
   * Class added when dismissing, so CSS owns the **exit**. On dismiss the
   * `enterClass` (if any) is also REMOVED, so `exitClass` doesn't have to
   * out-specify it — and a symmetric single-class fade (entrance = add
   * `enterClass`, exit = remove it) works by setting only `enterClass` +
   * `exitDuration`. The node is removed `exitDuration` ms later.
   */
  exitClass?: string;
  /** ms to wait before removing the node on dismiss — applies when `exitClass` is set OR when it's > 0 (to let a removed `enterClass` transition out). Default `0`. */
  exitDuration?: number;
}

/** Handle returned by {@link toast}. */
export interface ToastHandle {
  /** The toast element — inspect it, or run your own entrance/exit transitions. */
  el: HTMLElement;
  /**
   * Dismiss it early. Default runs the `exitClass` transition (removed after
   * `exitDuration`); pass `{ instant: true }` to remove it **synchronously** with
   * no exit — for an action button that immediately shows a replacement toast in a
   * single centered slot (no cross-fade). Idempotent.
   */
  dismiss(options?: { instant?: boolean }): void;
}

/** The region's active toasts live on the region element (in the DOM), not in module state. */
const TOAST_SET = Symbol('kerf.toasts');
/** The modal watch of a region kerf created, also kept on the region element. */
const MODAL_FOLLOW = Symbol('kerf.toastModalFollow');
/** Marks the region kerf created, the only one that follows modal dialogs. */
const OWNED_REGION = 'data-kerf-toast-region';
/** A dismiss function with an `.removeNow()` for instant (no-exit) teardown. */
type Dismisser = (() => void) & { removeNow: () => void };
interface ModalFollow {
  observer: MutationObserver;
  /** Dialogs in the order they were seen opening, so the last open one is topmost. */
  opened: Element[];
}
type ToastCarrier = HTMLElement & {
  [TOAST_SET]?: Set<Dismisser>;
  [MODAL_FOLLOW]?: ModalFollow;
};

/** The singleton toast region lives in the DOM (queried, not held in a module variable). */
function toastRegion(container?: Element): Element {
  if (container !== undefined) return container;
  const existing = document.querySelector('.kerf-toasts');
  if (existing !== null) return existing;
  const region = document.createElement('div');
  region.className = 'kerf-toasts';
  region.setAttribute('aria-live', 'polite');
  region.setAttribute(OWNED_REGION, '');
  document.body.appendChild(region);
  return region;
}

// KF-9NQ3Q6: a modal `<dialog>` inerts everything outside it, so a body-level
// toast would sit under the dialog with buttons nobody can press. While the
// region kerf created holds toasts, it lives in the topmost open modal's host
// slot (the `popover()` / `tooltip()` rule) and enters the top layer as a
// manual popover, which escapes a dialog's `transform` or `backdrop-filter`
// (either would otherwise capture its `position: fixed`). A watch on `open`
// moves it when a modal opens or closes later, toasts already shown included,
// and it returns to `document.body` when no modal is open or its last toast
// goes. A hosting modal removed while open counts as a close (KF-MXX7J5). An app-placed region or `container` stays where the app put it.
function placeRegion(region: ToastCarrier, dialog: Element | undefined): void {
  const target =
    dialog === undefined ? region.ownerDocument.body : modalDialogHost(dialog);
  // A move takes a popover out of the top layer; it is shown again below.
  if (region.parentElement !== target) target.appendChild(region);
  if (dialog === undefined) {
    region.removeAttribute('popover');
    return;
  }
  region.setAttribute('popover', 'manual');
  if (
    typeof region.showPopover === 'function' &&
    !region.matches(':popover-open')
  )
    region.showPopover();
}

function topmostModal(follow: ModalFollow, doc: Document): Element | undefined {
  const open = openModalDialogs(doc);
  return follow.opened.filter((d) => open.includes(d)).at(-1) ?? open.at(-1);
}

function followModals(region: ToastCarrier, active: Set<Dismisser>): void {
  if (!region.hasAttribute(OWNED_REGION)) return;
  let follow = region[MODAL_FOLLOW];
  if (active.size === 0) {
    follow?.observer.disconnect();
    delete region[MODAL_FOLLOW];
    placeRegion(region, undefined);
    return;
  }
  const doc = region.ownerDocument;
  if (follow === undefined) {
    const opened: Element[] = [];
    const observer = new MutationObserver((records) => {
      if (!region.isConnected) {
        // KF-MXX7J5: the hosting modal left the document while open (unmounted,
        // never closed) and carried the region away in its host slot. Follow on,
        // as for a close, so the showing toasts survive. A region with no parent
        // was taken out by the app itself: stop following.
        if (region.parentElement === null || !region.hasAttribute('popover')) {
          observer.disconnect();
          delete region[MODAL_FOLLOW];
          return;
        }
      } else if (records.every(({ type }) => type === 'childList')) return;
      for (const { type, target } of records) {
        if (type !== 'attributes') continue;
        const at = opened.indexOf(target as Element);
        if (at >= 0) opened.splice(at, 1);
        if ((target as HTMLDialogElement).open) opened.push(target as Element);
      }
      for (let i = opened.length - 1; i >= 0; i--)
        if (!opened[i].isConnected) opened.splice(i, 1);
      placeRegion(region, topmostModal(follow!, doc));
    });
    // The open shadow roots too: Web Awesome's `wa-dialog` keeps its modal
    // `<dialog>` in one. `childList` notices a hosting modal removed while open.
    for (const root of [doc, ...openShadowRoots(doc)])
      observer.observe(root, {
        attributes: true,
        attributeFilter: ['open'],
        childList: true,
        subtree: true,
      });
    follow = region[MODAL_FOLLOW] = { observer, opened };
  }
  placeRegion(region, topmostModal(follow, doc));
}

/**
 * Show a non-modal, auto-dismissing notification. Stacks in a shared body-level
 * region (or your `container`). Returns a {@link ToastHandle} (`{ el, dismiss }`)
 * so you can run entrance/exit transitions, wire an action button, or inspect the
 * node. `mode: 'replace'` collapses a rapid sequence to the latest; `variant`
 * adds an accent class; `enterClass`/`exitClass` let CSS own the animation.
 */
export function toast(
  content: ToastContent,
  options: ToastOptions = {},
): ToastHandle {
  const {
    container,
    className = 'kerf-toast',
    duration = 4000,
    role = 'status',
    mode = 'stack',
    collapse = 'fade',
    variant,
    enterClass,
    exitClass,
    exitDuration = 0,
  } = options;

  const region = toastRegion(container) as ToastCarrier;
  const active = (region[TOAST_SET] ??= new Set<Dismisser>());
  // collapse-to-latest: 'instant' removes priors synchronously (no cross-fade in a
  // centered single slot); 'fade' runs their exit transition (nice for a stack).
  if (mode === 'replace') {
    for (const d of [...active]) {
      if (collapse === 'instant') d.removeNow();
      else d();
    }
  }

  const el = document.createElement('div');
  el.className = className;
  if (variant !== undefined) el.classList.add(`${className}--${variant}`);
  el.setAttribute('role', role);
  region.appendChild(el);

  const render =
    typeof content === 'function'
      ? content
      : () => (typeof content === 'string' ? escapeHtml(content) : content);
  const disposeMount = mount(el, render);
  const state: {
    dismissed: boolean;
    removed: boolean;
    timer: ReturnType<typeof setTimeout> | undefined;
    exitTimer: ReturnType<typeof setTimeout> | undefined;
  } = {
    dismissed: false,
    removed: false,
    timer: undefined,
    exitTimer: undefined,
  };

  if (enterClass !== undefined) {
    globalThis.requestAnimationFrame(() => {
      if (!state.dismissed) el.classList.add(enterClass);
    });
  }

  const remove = (): void => {
    if (state.removed) return;
    state.removed = true;
    state.dismissed = true; // once removed, a later dismiss() is a clean no-op
    if (state.exitTimer !== undefined) clearTimeout(state.exitTimer);
    disposeMount();
    el.remove();
    active.delete(dismiss as Dismisser);
    if (active.size === 0) followModals(region, active);
  };

  // Force synchronous teardown NOW, with no exit transition — even if a fade is
  // already in flight (so `mode:'replace'` collapse can clean up a mid-exit toast,
  // and `dismiss({ instant: true })` drops it immediately).
  const removeNow = (): void => {
    if (state.timer !== undefined) clearTimeout(state.timer);
    remove();
  };

  const fadeOut = (): void => {
    if (state.dismissed) return;
    state.dismissed = true;
    if (state.timer !== undefined) clearTimeout(state.timer);
    // Reverse the entrance (drop enterClass so exitClass needn't out-specify it),
    // add exitClass, and delay removal for the transition — including the
    // single-class idiom (enterClass removed + exitDuration, no exitClass).
    if (enterClass !== undefined) el.classList.remove(enterClass);
    if (exitClass !== undefined) el.classList.add(exitClass);
    if (exitClass !== undefined || exitDuration > 0) {
      state.exitTimer = setTimeout(remove, exitDuration);
    } else {
      remove();
    }
  };

  function dismiss(options?: { instant?: boolean }): void {
    if (options?.instant === true) removeNow();
    else fadeOut();
  }
  (dismiss as Dismisser).removeNow = removeNow;

  active.add(dismiss as Dismisser);
  followModals(region, active);
  if (duration > 0) state.timer = setTimeout(fadeOut, duration);
  return { el, dismiss };
}
