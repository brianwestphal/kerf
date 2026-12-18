/**
 * Shared overlay lifecycle and document arbitration implementation.
 *
 * Every real kerf app hand-rolls this: `toElement → body.appendChild → mount →
 * wire dismissal → remove`, plus the fiddly parts (Escape, backdrop / outside
 * click, focus trap, restoring focus on close). `window.confirm` is a no-op in
 * Tauri WKWebViews, so a hand-built overlay is mandatory there. This subpath
 * blesses the pattern through `overlay()`, with anchored surfaces and dialog
 * helpers building on it. No per-instance framework state: each call owns its
 * DOM + listeners in a closure and returns a handle.
 *
 *   import { overlay, confirm, toast } from 'kerfjs/overlay';
 *
 *   const ok = await confirm('Delete this file?', { danger: true });
 *   toast('Saved');
 *   const dialog = overlay(<Settings />, { dismiss: ['escape', 'backdrop'] });
 *   // …later: dialog.close();  or  await dialog.result;
 *
 * Structural only — kerf ships no CSS. The wrapper gets your `className`; style
 * the backdrop / centering / animation yourself.
 */
import { attach } from './attach.js';
import { devHooks } from './dev-hooks.js';
import type { SafeHtml } from './jsx-runtime.js';
import { mount, type MountResult } from './mount.js';
import { OVERLAY_HOST_SELECTOR } from './utils/overlay-host.js';

/** A user-initiated dismissal trigger. */
export type DismissTrigger = 'escape' | 'backdrop' | 'outside';

/** Content for an overlay: static `SafeHtml`, or a render function `mount()` drives reactively. */
export type OverlayContent = SafeHtml | (() => MountResult);

/**
 * How an overlay is presented. `'modal'` (the default) adds nothing.
 * `'bottom-sheet'` marks the wrapper `data-presentation="bottom-sheet"` and,
 * while open, publishes the virtual keyboard's overlap as the inline custom
 * property `--kerf-keyboard-inset`. kerf ships no CSS: the bottom-edge
 * geometry, safe-area padding, and motion are the app's (or `@kerfjs/ui`'s).
 */
export type OverlayPresentation = 'modal' | 'bottom-sheet';

/** Options for {@link overlay}. */
export interface OverlayOptions {
  /**
   * Where to append the overlay wrapper. Default `document.body`. A container
   * inside an open modal `<dialog>` (including one slotted into a shadow-root
   * modal such as Web Awesome's `wa-dialog`) is already interactive, so the
   * surface is not lifted, and it closes when that dialog closes.
   */
  container?: Element;
  /** Class on the wrapper element (you style it — kerf ships no CSS). Default `'kerf-overlay'`. */
  className?: string;
  /**
   * Which user actions dismiss the overlay. Default `['escape', 'backdrop']`.
   * `'backdrop'` = a click on the wrapper itself (not its content); `'outside'`
   * = a click anywhere outside the wrapper (for anchored popovers). `false`
   * disables user dismissal (close it programmatically).
   */
  dismiss?: DismissTrigger | DismissTrigger[] | false;
  /**
   * Where focus lands on open: a selector, `true` (first focusable element, or
   * the wrapper if none), or `false` (leave focus alone). Default `true`.
   */
  initialFocus?: string | boolean;
  /**
   * Trap Tab / Shift+Tab within the overlay while open and mark it
   * `role="dialog"` / `aria-modal="true"`. Default `true`. Set `false` for a
   * non-modal popover.
   */
  trap?: boolean;
  /** ARIA role for the wrapper when `trap` is on. Default `'dialog'`. */
  role?: string;
  /** Called on any user-initiated dismissal (before `close()` runs). */
  onDismiss?: () => void;
  /** For `'outside'` dismissal: clicks on these elements do NOT count as outside (e.g. the trigger button). */
  outsideIgnore?: Element | readonly Element[];
  /**
   * Opt into the browser **top layer** (`docs/19-native-overlay-backing.md`).
   * When `true` and the engine supports it, a modal overlay (`trap: true`) is
   * hosted in a `<dialog>` opened with `.showModal()` — real inerting of the rest
   * of the document + guaranteed stacking above any `z-index` — and a non-modal
   * one (`trap: false`) uses the Popover API (`[popover]` + `showPopover()`).
   * Feature-detected; falls back to today's plain `<div>` where unsupported.
   *
   * The `render` slot + promise API are unchanged — kerf just hosts your markup
   * in a `<dialog>` / `[popover]` instead of a `<div>`. Two caveats: native
   * `<dialog>` / `[popover]` carry **UA default styles** (a `::backdrop`,
   * centering, border, padding) that kerf does not reset — style the element (and
   * its `::backdrop`) via `className`; and `container` is effectively a **no-op**
   * for visual position, since the top layer ignores where the element lives in
   * the DOM. Default `false`.
   */
  native?: boolean;
  /**
   * `'bottom-sheet'` marks the wrapper `data-presentation="bottom-sheet"` (on
   * both the plain `<div>` and the `native` `<dialog>` / `[popover]` hosts) and,
   * while the overlay is open, follows `visualViewport` to publish the virtual
   * keyboard's overlap as `--kerf-keyboard-inset: <px>` on the wrapper (removed
   * when there is none, while pinch-zoomed, and on close). Style the sheet with
   * those hooks — rest it on the bottom edge and add
   * `max(env(safe-area-inset-bottom), var(--kerf-keyboard-inset, 0px))` to its
   * block-end padding. kerf
   * sets no geometry of its own. Default `'modal'` (nothing added).
   */
  presentation?: OverlayPresentation;
  /**
   * Class added when the overlay closes, so CSS owns the **exit** (mirrors
   * `toast()`'s `exitClass`). Everything else happens at once — `result`
   * settles, the overlay leaves the stack, a native host leaves the top layer,
   * the wrapper turns `inert`, focus is restored — and only the node's removal
   * waits: until the CSS animations / transitions then running in the wrapper
   * finish, or `exitDuration` ms pass, whichever is first. Skipped under
   * `prefers-reduced-motion: reduce`. A closed native `<dialog>` / `[popover]`
   * is `display: none` unless your CSS keeps it shown during the exit.
   */
  exitClass?: string;
  /**
   * The exit's hard cap in ms (see `exitClass`). Also opts into an exit on its
   * own — e.g. a native `<dialog>`'s `display` / `overlay` `allow-discrete`
   * transition. Default `0`.
   */
  exitDuration?: number;
}

/** Options for {@link OverlayHandle.close}. */
export interface OverlayCloseOptions {
  /** Skip the exit and remove the node now — or end an exit already running. */
  instant?: boolean;
}

/** Handle returned by {@link overlay}. Holds no framework state — it's a closure. */
export interface OverlayHandle {
  /** The wrapper element (mounted into, appended to `container`). */
  el: HTMLElement;
  /**
   * Tear down: dispose the mount, remove listeners, restore focus, resolve
   * `result`, and remove the node — after the exit, when one is configured
   * (`{ instant: true }` skips or ends it). Idempotent.
   */
  close(result?: unknown, options?: OverlayCloseOptions): void;
  /** Resolves with the value passed to `close()` (or `undefined` on user dismissal). */
  result: Promise<unknown>;
}

const FOCUSABLE =
  'a[href],area[href],button:not([disabled]),input:not([disabled]),' +
  'select:not([disabled]),textarea:not([disabled]),iframe,' +
  '[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

function focusable(root: Element): HTMLElement[] {
  const items = Array.from(
    root.querySelectorAll<HTMLElement>(FOCUSABLE),
  ).filter((el) => !el.hasAttribute('hidden') && el.tabIndex >= 0);
  // WebKit on macOS follows the system's keyboard-navigation preference and
  // may omit implicitly tabbable controls from sequential focus navigation.
  // A focus trap promises stable traversal through every eligible control, so
  // make those implicit stops explicit while preserving authored tabindexes.
  for (const el of items) if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  return items;
}

// Native top-layer feature detection (KF-526). Modal → `<dialog>.showModal()`;
// non-modal → the Popover API. Each is independent — an engine may ship one
// without the other — and both fall back to the plain `<div>` where absent.
function supportsDialog(): boolean {
  return (
    typeof HTMLDialogElement !== 'undefined' &&
    typeof HTMLDialogElement.prototype.showModal === 'function'
  );
}
function supportsPopover(): boolean {
  return (
    typeof HTMLElement !== 'undefined' &&
    typeof HTMLElement.prototype.showPopover === 'function'
  );
}

/**
 * Internal: a teardown with no exit — construction rollback, or a node (or an
 * anchored surface's anchor) already gone. Not re-exported from `kerfjs/overlay`.
 */
export const INSTANT: OverlayCloseOptions = { instant: true };

/**
 * Internal: normalize a "one, many, or none" option (`dismiss`,
 * `outsideIgnore`) to a fresh array. Always copies, so a caller mutating the
 * array it passed cannot change an open surface's behavior.
 */
export function toArray<T>(value: T | readonly T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? [...(value as readonly T[])] : [value as T];
}

/** The wrapper's custom property carrying a bottom sheet's keyboard overlap. */
const KEYBOARD_INSET = '--kerf-keyboard-inset';

// A bottom sheet rests on the layout viewport's bottom edge, which a virtual
// keyboard overlays: publish that overlap (layout height minus the visual
// viewport's height and top offset; nothing while pinch-zoomed, when the
// difference is zoom, not a keyboard) on `el` until the returned disposer
// runs. Engines without `visualViewport` publish nothing. A page whose
// viewport meta resizes content shrinks the layout viewport instead, so the
// overlap is zero there and the sheet simply follows the viewport.
function followKeyboardInset(
  el: HTMLElement,
  removers: Array<() => void>,
): void {
  const viewport = globalThis.visualViewport;
  if (viewport == null) return;
  const publish = (): void => {
    const inset =
      viewport.scale > 1.01
        ? 0
        : Math.round(
            globalThis.innerHeight - viewport.height - viewport.offsetTop,
          );
    if (inset > 0) el.style.setProperty(KEYBOARD_INSET, `${inset}px`);
    else el.style.removeProperty(KEYBOARD_INSET);
  };
  viewport.addEventListener('resize', publish);
  viewport.addEventListener('scroll', publish);
  removers.push(() => {
    viewport.removeEventListener('resize', publish);
    viewport.removeEventListener('scroll', publish);
    el.style.removeProperty(KEYBOARD_INSET);
  });
  publish();
}

// Stacked-surface arbitration (KF-CW7GJ8: a tooltip inside a modal used to
// become "topmost" and disable the modal's Escape, backdrop, and focus trap).
// Every open overlay — native or fallback — is recorded, in open order, on a
// per-document stack. An input kind (Escape, a backdrop / outside click, Tab
// for the trap) belongs to the topmost surface that HANDLES that kind; a
// surface that doesn't handle it is transparent, except that a modal surface
// is a barrier nothing beneath it sees past. A tooltip (or any overlay with no
// dismiss trigger and no trap) handles nothing, so it never intercepts. The
// `handled` set marks an event a surface already acted on, so one click that is
// both "outside" a popover and on the modal backdrop closes only the popover.
const OVERLAY_ARBITRATION = Symbol('kerf.overlayArbitration');

/** An arbitration input: a dismiss trigger, or Tab for the focus trap. */
type ArbitrationKind = DismissTrigger | 'trap';

interface OverlaySurface {
  el: HTMLElement;
  triggers: readonly DismissTrigger[];
  modal: boolean;
  /** Where focus returns on close; re-pointed when the surface holding it closes first. */
  restoreTo: Element | null;
  /** Non-modal only: move (or re-show) into the top layer above a newly opened modal `<dialog>`. */
  liftAbove?: () => void;
  /** An anchored surface's anchor (see {@link anchorOverlay}). */
  anchor?: Element;
  /**
   * Close as cleanup because the surface this one renders in, or its anchor
   * renders in, is closing: `instant` when that host's node goes now.
   */
  leave: (instant: boolean) => void;
}

interface OverlayArbitration {
  stack: OverlaySurface[];
  handled: WeakSet<Event>;
  /** Document capture listener, installed only while the stack is non-empty. */
  onToggle: (event: Event) => void;
  /** Open shadow roots carrying `onToggle` too (a shadow `toggle` never reaches the document). */
  shadowRoots: Set<ShadowRoot>;
}

type ArbitratedDocument = Document & {
  [OVERLAY_ARBITRATION]?: OverlayArbitration;
};

function overlayArbitration(doc: Document): OverlayArbitration {
  const arbitrated = doc as ArbitratedDocument;
  return (arbitrated[OVERLAY_ARBITRATION] ??= {
    stack: [],
    handled: new WeakSet(),
    // KF-AHY6H4: an app-owned modal `<dialog>` opened outside kerf would leave
    // the kerf surfaces already showing inert beneath it. A dialog fires
    // `toggle` after it opens (it does not bubble, so listen in the capture
    // phase); re-host above it exactly as kerf does for its own dialogs, which
    // are skipped here because `overlay()` already re-hosted synchronously.
    onToggle: (event) => {
      const dialog = event.target as Element;
      const arbitration = arbitrated[OVERLAY_ARBITRATION] as OverlayArbitration;
      if (
        dialog.tagName === 'DIALOG' &&
        !arbitration.stack.some(({ el }) => el === dialog) &&
        isOpenModal(dialog, arbitration)
      )
        rehostAbove(arbitration, dialog);
    },
    shadowRoots: new Set(),
  });
}

// Every open shadow root in `root`, nested ones included (KF-1FGTX1: Web
// Awesome's `wa-dialog` / `wa-drawer` keep their modal `<dialog>` in one, where
// neither `querySelectorAll` nor a document `toggle` listener can see it). A
// closed shadow root is invisible by design. One element walk per `overlay()`
// open — a user-paced event — so the cost stays off every render path.
export function openShadowRoots(
  root: Document | ShadowRoot,
  found: ShadowRoot[] = [],
): ShadowRoot[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const shadow = (node as Element).shadowRoot;
    if (shadow !== null) {
      found.push(shadow);
      openShadowRoots(shadow, found);
    }
  }
  return found;
}

// Install the `toggle` watch on every open shadow root not yet watched, so an
// app-owned modal `<dialog>` opening inside one re-hosts the surfaces showing.
function watchShadowRoots(
  arbitration: OverlayArbitration,
  roots: readonly ShadowRoot[],
): void {
  for (const root of roots)
    if (!arbitration.shadowRoots.has(root)) {
      arbitration.shadowRoots.add(root);
      root.addEventListener('toggle', arbitration.onToggle, true);
    }
}

// Is `el` inside `dialog` in the flat tree — the rendered tree, where content
// slotted into a shadow host renders inside the host's shadow `<dialog>`?
function renderedInside(el: Element, dialog: Element): boolean {
  for (let node: Element | null = el; node !== null;) {
    if (node === dialog) return true;
    const root = node.getRootNode();
    node =
      node.assignedSlot ??
      node.parentElement ??
      (root instanceof ShadowRoot ? root.host : null);
  }
  return false;
}

// Every non-modal kerf surface already open is blocked beneath a modal
// `<dialog>` that just opened: lift (or re-show) it above (KF-FJ9VD8). One
// rendered inside that dialog — including a slot-hosted one in a shadow
// host's light DOM — is part of its subtree already.
function rehostAbove(arbitration: OverlayArbitration, dialog: Element): void {
  for (const { el, liftAbove } of arbitration.stack)
    if (el !== dialog && el.isConnected && !renderedInside(el, dialog))
      liftAbove?.();
}

// Is `dialog` an open modal `<dialog>`? kerf's own are known from the stack;
// an app-owned one is found through `:modal`, which an older engine may not
// parse (then only kerf's own count).
function isOpenModal(
  dialog: Element,
  arbitration: OverlayArbitration,
): boolean {
  if (!dialog.isConnected || (dialog as HTMLDialogElement).open !== true)
    return false;
  if (arbitration.stack.some(({ el, modal }) => modal && el === dialog))
    return true;
  try {
    return dialog.matches(':modal');
  } catch {
    return false; // `:modal` unsupported
  }
}

// Is a modal `<dialog>` open (KF-0V9RTE: a plain surface opened in that state
// is inert and painted beneath the dialog's top layer)?
// The open shadow roots count too (KF-1FGTX1: a `wa-dialog`'s modal).
function modalDialogOpen(
  doc: Document,
  arbitration: OverlayArbitration,
  shadowRoots: readonly ShadowRoot[],
): boolean {
  return (
    arbitration.stack.some(({ el }) => isOpenModal(el, arbitration)) ||
    [doc, ...shadowRoots].some((root) =>
      Array.from(root.querySelectorAll('dialog[open]')).some((dialog) =>
        isOpenModal(dialog, arbitration),
      ),
    )
  );
}

// The modal context `el` renders in, resolved across shadow boundaries
// (KF-F52T5D: Web Awesome's `wa-dialog` / `wa-drawer` keep their modal
// `<dialog>` in a shadow root, so `closest('dialog')` from slotted light-DOM
// content found nothing and the surface landed, inert, in `document.body`).
// Walks the light-DOM ancestors, continuing from a shadow tree to its host.
// The nearest `<dialog>` decides, as before; so does a shadow host whose slot
// for the walked-from child sits inside a `<dialog>` in its shadow root. Only
// an OPEN MODAL dialog yields a context: `dialog` is that element, `root` the
// light-DOM element a host slot belongs in — the dialog itself, or the shadow
// host (content appended to it is slotted into the dialog).
interface ModalContext {
  dialog: Element;
  root: Element;
}
function modalContext(
  el: Element,
  arbitration: OverlayArbitration,
): ModalContext | undefined {
  let child: Element | undefined;
  for (let node: Element | null = el; node !== null;) {
    const dialog =
      node.localName === 'dialog'
        ? node
        : child?.assignedSlot?.closest('dialog');
    if (dialog != null)
      return isOpenModal(dialog, arbitration)
        ? { dialog, root: node }
        : undefined;
    child = node;
    const root = node.getRootNode();
    node =
      node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return undefined;
}

// The in-dialog host slot (KF-FBHQEP: a surface lifted over a modal
// `<dialog>` is visible but inert, because every engine inerts content outside
// the modal). A `popover()` / `tooltip()` whose anchor renders inside an open
// modal `<dialog>` (see `modalContext`) renders into that context's
// `[data-kerf-overlay-host]` element instead, so it is part of the modal
// subtree and fully interactive. An app-owned native dialog opts in by marking
// an element; a dialog kerf opened itself, and a shadow-hosted modal (whose
// author cannot reach inside the shadow root), get one on demand —
// `display: contents` so it adds no layout box, and `data-morph-skip` +
// `data-morph-preserve` so the content's own `mount()` neither re-renders nor
// removes it (`utils/overlay-host.ts` makes the slot a nested-mount boundary).
export function overlayHost(anchor: Element): Element | undefined {
  const arbitration = overlayArbitration(document);
  const context = modalContext(anchor, arbitration);
  return context === undefined
    ? undefined
    : contextHost(context, arbitration, false);
}

// The host slot of one modal context: found, or (when `create`, or for a
// context whose author cannot mark one) appended on demand.
function contextHost(
  { dialog, root }: ModalContext,
  arbitration: OverlayArbitration,
  create: boolean,
): Element | undefined {
  let host = Array.from(root.querySelectorAll(OVERLAY_HOST_SELECTOR)).find(
    (el) => modalContext(el, arbitration)?.root === root,
  );
  if (
    host === undefined &&
    (create ||
      root !== dialog ||
      arbitration.stack.some(({ el }) => el === dialog))
  ) {
    root.insertAdjacentHTML(
      'beforeend',
      '<div data-kerf-overlay-host data-morph-skip data-morph-preserve style="display:contents"></div>',
    );
    host = root.lastElementChild as Element;
  }
  return host;
}

/**
 * Every open modal `<dialog>` in `doc`, its open shadow roots included, best
 * known stacking order last: the engine does not expose top-layer order, so
 * the dialogs kerf opened follow the others in the order kerf stacked them,
 * and the rest keep document order. Used by `toast()` to follow the topmost
 * modal (KF-9NQ3Q6). Internal.
 */
export function openModalDialogs(doc: Document): Element[] {
  const arbitration = overlayArbitration(doc);
  const rank = (dialog: Element) =>
    arbitration.stack.findIndex(({ el }) => el === dialog);
  return [doc, ...openShadowRoots(doc)]
    .flatMap((root) => Array.from(root.querySelectorAll('dialog[open]')))
    .filter((dialog) => isOpenModal(dialog, arbitration))
    .sort((a, b) => rank(a) - rank(b));
}

/**
 * The host slot for content shown over the open modal `dialog`, created when
 * missing: in the dialog, or for a dialog in a shadow root, in its host's
 * light DOM (slotted into the dialog). Used by `toast()` (KF-9NQ3Q6), whose
 * region belongs to no anchor. Internal.
 */
export function modalDialogHost(dialog: Element): Element {
  const root = dialog.getRootNode();
  return contextHost(
    { dialog, root: root instanceof ShadowRoot ? root.host : dialog },
    overlayArbitration(dialog.ownerDocument),
    true,
  ) as Element;
}

// `self` is on the stack and handles `kind` (its callers are exactly the
// handlers it installed for that kind), so it owns `kind` unless some surface
// above it handles `kind` too or is modal.
function ownsInput(
  stack: readonly OverlaySurface[],
  self: OverlaySurface,
  kind: ArbitrationKind,
): boolean {
  for (let i = stack.indexOf(self) + 1; i < stack.length; i++) {
    const above = stack[i];
    if (above.modal || (kind !== 'trap' && above.triggers.includes(kind)))
      return false;
  }
  return true;
}

// Validate a string `initialFocus` BEFORE any DOM mutation: `querySelector`
// throws a generic `SyntaxError` DOMException on a malformed selector, and the
// focus pass runs last — after the wrapper, mount, listeners, and stack entry
// already exist — so an unvalidated selector would strand all of them with no
// handle to close. An inert fragment parses the selector without matching.
function assertInitialFocusSelector(selector: string): void {
  try {
    document.createDocumentFragment().querySelector(selector);
  } catch (cause) {
    throw new Error(
      `overlay(): invalid initialFocus selector ${JSON.stringify(selector)}`,
      { cause },
    );
  }
}

/**
 * Open an overlay: append a wrapper to `container`, `mount()` `content` inside
 * it, wire the requested dismissals + (optionally) a focus trap, and return a
 * handle. Concurrent fallback overlays dismiss from the top down. See
 * {@link OverlayOptions}.
 *
 * Construction is transactional: a malformed `initialFocus` selector throws a
 * descriptive error before anything is touched, and if a later setup phase
 * throws (the content's first render, `showModal()` / `showPopover()`), every
 * piece already installed — wrapper node, mount, listeners, fallback-stack
 * entry, top-layer state, moved focus — is rolled back before the original
 * error is rethrown.
 */
export function overlay(
  content: OverlayContent,
  options: OverlayOptions = {},
): OverlayHandle {
  const {
    container = document.body,
    className = 'kerf-overlay',
    dismiss = ['escape', 'backdrop'],
    initialFocus = true,
    trap = true,
    role = 'dialog',
    onDismiss,
    outsideIgnore,
    native = false,
    presentation = 'modal',
    exitClass,
    exitDuration = 0,
  } = options;

  if (typeof initialFocus === 'string')
    assertInitialFocusSelector(initialFocus);

  const triggers: readonly DismissTrigger[] =
    dismiss === false ? [] : toArray(dismiss);

  // Native top-layer backing (KF-526), feature-detected: a modal overlay
  // (`trap`) → `<dialog>.showModal()`; a non-modal one → `[popover]`. Each falls
  // back to the plain `<div>` where the API is missing, so behavior is unchanged
  // on unsupporting engines. A surface opened while a modal `<dialog>` is open
  // is lifted the same way even without `native` (KF-0V9RTE), because a plain
  // `<div>` would be inert and painted beneath the dialog.
  const arbitration = overlayArbitration(document);
  // A surface placed inside an open modal `<dialog>` (its host slot, or an
  // explicit `container` there, including one slotted into a shadow-root
  // modal) is already part of the modal subtree: no lift.
  const containerContext = modalContext(container, arbitration);
  const shadowRoots = openShadowRoots(document);
  const liftOverModal =
    !native &&
    containerContext === undefined &&
    modalDialogOpen(document, arbitration, shadowRoots);
  const topLayer = native || liftOverModal;
  const useDialog = topLayer && trap && supportsDialog();
  const usePopover = topLayer && !trap && supportsPopover();

  const wrapper: HTMLElement = useDialog
    ? document.createElement('dialog')
    : document.createElement('div');
  wrapper.className = className;
  if (usePopover) wrapper.setAttribute('popover', 'manual');
  const bottomSheet = presentation === 'bottom-sheet';
  if (bottomSheet) wrapper.setAttribute('data-presentation', 'bottom-sheet');
  // `<dialog>.showModal()` conveys modality natively (role + inert), so the ARIA
  // attributes are only needed on the plain-`<div>` fallback.
  if (trap && !useDialog) {
    wrapper.setAttribute('role', role);
    wrapper.setAttribute('aria-modal', 'true');
  }
  const surface: OverlaySurface = {
    el: wrapper,
    triggers,
    modal: trap,
    restoreTo: document.activeElement,
    leave: (now) => close(undefined, now ? INSTANT : undefined),
  };

  // Does this surface own `kind` right now (and has no surface acted on `event`)?
  const owns = (kind: ArbitrationKind, event?: Event): boolean =>
    !(event !== undefined && arbitration.handled.has(event)) &&
    ownsInput(arbitration.stack, surface, kind);

  const removers: Array<() => void> = [];
  // Run at the node's removal — after the exit, when one runs — not at close().
  const finalizers: Array<() => void> = [];
  const resultBox: { resolve?: (value: unknown) => void } = {};
  const result = new Promise<unknown>((resolve) => {
    resultBox.resolve = resolve;
  });
  const state = { closed: false, removed: false };
  let disposeMount: (() => void) | undefined;
  let nativeOpened = false;
  let exitTimer: ReturnType<typeof setTimeout> | undefined;

  // KF-FJ9VD8: a modal `<dialog>` kerf opens later would leave this non-modal
  // surface inert beneath it, so the opener calls this to move it into the top
  // layer — or, if it is already a `[popover]`, re-show it so it stacks above
  // the new dialog (the top layer orders by most recent show).
  if (!trap)
    surface.liftAbove = () => {
      if (!supportsPopover()) {
        devHooks.overlayBlockedByModal?.('hidden');
        return;
      }
      const el = wrapper as HTMLElement & {
        showPopover(): void;
        hidePopover(): void;
      };
      if (nativeOpened) el.hidePopover();
      else {
        wrapper.setAttribute('popover', 'manual');
        // Neutralize the UA `[popover] { inset: 0 }` only on the sides the
        // surface has not been positioned on: a shown tooltip or popover
        // already carries the anchored `top`/`left` (or `bottom`), and
        // clearing them dropped it to its static position until a later
        // reposition moved it back (KF-F7H5FJ: the lifted tooltip jumped).
        for (const side of ['top', 'right', 'bottom', 'left'] as const)
          if (wrapper.style[side] === '') wrapper.style[side] = 'auto';
      }
      el.showPopover();
      nativeOpened = true;
      if (wrapper.querySelector(FOCUSABLE) !== null)
        devHooks.overlayBlockedByModal?.('inert');
    };

  // Remove the node, ending the exit if one is running. Idempotent.
  function finish(): void {
    if (state.removed) return;
    state.removed = true;
    clearTimeout(exitTimer);
    for (const end of finalizers) end();
    wrapper.remove();
  }

  // Also the construction rollback (see the transaction below): every step
  // tolerates a phase that never ran — no mount yet, no stack entry, never
  // appended, never shown.
  //
  // The exit (KF-WAK1TW: CSS could animate an overlay in but never out) defers
  // ONLY the node's removal. Everything observable happens now: the stack entry
  // goes (a surface opened during the exit is topmost), listeners + the mount
  // are disposed, a native host leaves the top layer (so the page is no longer
  // inert and focus can return), the wrapper turns `inert` (no clicks, no
  // focus, hidden from assistive tech), focus is restored, `result` settles.
  function close(value?: unknown, closeOptions?: OverlayCloseOptions): void {
    const instant = closeOptions?.instant === true;
    if (state.closed) {
      if (instant) finish();
      return;
    }
    state.closed = true;
    const { stack } = arbitration;
    const stackIndex = stack.indexOf(surface);
    if (stackIndex !== -1) stack.splice(stackIndex, 1);
    if (stack.length === 0) {
      document.removeEventListener('toggle', arbitration.onToggle, true);
      for (const root of arbitration.shadowRoots)
        root.removeEventListener('toggle', arbitration.onToggle, true);
      arbitration.shadowRoots.clear();
    }
    // A surface opened from inside this one would restore focus into a node
    // that is about to be detached: hand it this surface's own restore target.
    for (const other of stack)
      if (other.restoreTo !== null && wrapper.contains(other.restoreTo))
        other.restoreTo = surface.restoreTo;
    const exit =
      !instant &&
      (exitClass !== undefined || exitDuration > 0) &&
      !globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // KF-XNEK58: a surface rendered inside this one, or anchored to content
    // inside it, leaves with it now — not when the node is finally removed
    // (an exit can keep the inert node for `exitDuration` ms). It follows this
    // surface: its own exit alongside an exiting host, gone at once otherwise.
    for (const other of [...stack])
      if (
        stack.includes(other) &&
        (renderedInside(other.el, wrapper) ||
          (other.anchor !== undefined && renderedInside(other.anchor, wrapper)))
      )
        other.leave(!exit);
    const active = document.activeElement;
    for (const remove of removers) remove();
    disposeMount?.();
    // Exit the top layer before removing the node, so the native close steps run
    // (restore inert, fire the dialog's `close`). `<dialog>` also restores focus
    // itself; kerf's manual restore below stays as the fallback path's behavior.
    if (nativeOpened) {
      nativeOpened = false;
      if (useDialog) (wrapper as HTMLDialogElement).close();
      else (wrapper as HTMLElement & { hidePopover(): void }).hidePopover();
    }
    if (exit) {
      wrapper.inert = true;
      if (exitClass !== undefined) wrapper.classList.add(exitClass);
    } else finish();
    restoreFocus(active);
    resultBox.resolve?.(value);
    if (exit) {
      // `exitDuration` caps the exit; the finite animations running in the
      // wrapper once `exitClass` applies (reading them flushes style, so the
      // exit's own are included) end it early — at once when none run.
      exitTimer = setTimeout(finish, exitDuration);
      if ('getAnimations' in wrapper)
        void Promise.allSettled(
          wrapper
            .getAnimations({ subtree: true })
            .filter((animation) =>
              Number.isFinite(
                animation.effect?.getComputedTiming().endTime ?? Infinity,
              ),
            )
            .map((animation) => animation.finished),
        ).then(finish);
    }
  }

  // Closing a surface that doesn't hold focus (an out-of-order close beneath
  // another open surface) must not pull focus out of the surface that does;
  // otherwise focus returns to where it was when this surface opened.
  function restoreFocus(active: Element | null): void {
    if (
      active instanceof HTMLElement &&
      active.isConnected &&
      arbitration.stack.some((other) => other.el.contains(active))
    ) {
      if (document.activeElement !== active) active.focus();
      return;
    }
    const { restoreTo } = surface;
    if (restoreTo instanceof HTMLElement && restoreTo.isConnected)
      restoreTo.focus();
  }

  function userDismiss(): void {
    onDismiss?.();
    close();
  }

  // One transaction: if any phase below throws (the content's first render,
  // `showModal()` / `showPopover()`, …), roll back whatever the earlier phases
  // installed via `close()` and rethrow the original error. No handle is
  // returned on failure, so nothing may outlive the call.
  try {
    container.appendChild(wrapper);
    disposeMount = mount(
      wrapper,
      typeof content === 'function' ? content : () => content,
    );
    // Before the top-layer show, so the first painted frame already clears
    // a keyboard that is up when the sheet opens.
    if (bottomSheet) followKeyboardInset(wrapper, finalizers);
    // Watch for app-owned modal dialogs while any kerf surface is open.
    // Shadow roots are refreshed on every open; one attached after the latest
    // open is not watched until the next.
    if (arbitration.stack.push(surface) === 1)
      document.addEventListener('toggle', arbitration.onToggle, true);
    watchShadowRoots(arbitration, shadowRoots);

    // Enter the top layer after the content is mounted + connected.
    // `showModal()` moves focus into the dialog by default; kerf's
    // `initialFocus` pass below runs afterward and wins.
    if (useDialog) {
      (wrapper as HTMLDialogElement).showModal();
      nativeOpened = true;
      rehostAbove(arbitration, wrapper);
    } else if (usePopover) {
      (wrapper as HTMLElement & { showPopover(): void }).showPopover();
      nativeOpened = true;
      // Neutralize the UA `[popover] { inset: 0; margin: auto }` anchoring so
      // `positionAnchored` (which sets `top`/`left`) controls placement —
      // otherwise the retained `right`/`bottom` insets would stretch/center it.
      wrapper.style.inset = 'auto';
    }

    installDismissal();
    if (container.closest(OVERLAY_HOST_SELECTOR) !== null) {
      makeTabReachable();
      // KF-WZ9KQM: a slot-hosted surface leaves with its dialog even when its
      // anchor (moved out of the dialog) stays connected, so the anchor watch
      // never fires. Watch the wrapper itself: close as cleanup (no
      // `onDismiss`) and leave the open-order stack.
      removers.push(attach(wrapper, () => () => close(undefined, INSTANT)));
    }
    // KF-F52T5D: a surface inside a modal context leaves when that dialog
    // closes, as cleanup (no `onDismiss`). Closing an app-owned or
    // shadow-hosted dialog removes nothing, and a shadow dialog's `close`
    // never reaches a light-DOM listener, so a caller could not watch it.
    if (containerContext !== undefined) {
      const { dialog } = containerContext;
      const onDialogClose = (): void => close();
      dialog.addEventListener('close', onDialogClose);
      removers.push(() => dialog.removeEventListener('close', onDialogClose));
    }
    applyInitialFocus();
  } catch (error) {
    close(undefined, INSTANT);
    throw error;
  }

  // What the lift cannot repair: no top-layer API at all, or a lifted
  // non-modal surface whose controls the modal still inerts.
  if (liftOverModal) {
    if (!useDialog && !usePopover) devHooks.overlayBlockedByModal?.('hidden');
    else if (usePopover && wrapper.querySelector(FOCUSABLE) !== null)
      devHooks.overlayBlockedByModal?.('inert');
  }

  return { el: wrapper, close, result };

  function installDismissal(): void {
    const wantEscape = triggers.includes('escape');
    if (useDialog) {
      // A native modal `<dialog>` confines Tab focus itself and surfaces Escape as
      // a `cancel` event. Take that over: `preventDefault` so kerf owns teardown
      // (and so Escape is swallowed when it isn't a dismiss trigger), then dismiss.
      // A surface stacked above that handles Escape (or is modal) owns it; a
      // stray `cancel` then leaves this dialog open.
      const onCancel = (event: Event): void => {
        event.preventDefault();
        if (wantEscape && owns('escape')) userDismiss();
      };
      wrapper.addEventListener('cancel', onCancel);
      removers.push(() => wrapper.removeEventListener('cancel', onCancel));
    } else if (wantEscape || trap) {
      const onKeydown = (event: KeyboardEvent): void => {
        if (wantEscape && event.key === 'Escape') {
          if (!owns('escape', event)) return;
          // `preventDefault` also withholds the close request from a native
          // `<dialog>` beneath, so one Escape closes exactly one surface.
          event.stopPropagation();
          event.preventDefault();
          arbitration.handled.add(event);
          userDismiss();
          return;
        }
        if (trap && event.key === 'Tab' && owns('trap')) {
          const items = focusable(wrapper);
          if (items.length === 0) {
            event.preventDefault();
            return;
          }
          const first = items[0];
          const last = items[items.length - 1];
          const active = document.activeElement;
          const outside = !wrapper.contains(active);
          if (event.shiftKey && (active === first || outside)) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (active === last || outside)) {
            event.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener('keydown', onKeydown, true);
      removers.push(() =>
        document.removeEventListener('keydown', onKeydown, true),
      );
    }

    if (triggers.includes('backdrop')) {
      const onClick = (event: Event): void => {
        if (event.target !== wrapper || !owns('backdrop', event)) return;
        arbitration.handled.add(event);
        userDismiss();
      };
      wrapper.addEventListener('click', onClick);
      removers.push(() => wrapper.removeEventListener('click', onClick));
    }

    if (triggers.includes('outside')) {
      const ignore = toArray(outsideIgnore);
      // Capture phase: the click that opened this overlay already passed
      // document's capture phase, so this never fires for that opening click.
      const onDocClick = (event: Event): void => {
        const target = event.target as Node | null;
        /* c8 ignore next — a document click always has an EventTarget node. */
        if (target === null) return;
        if (wrapper.contains(target)) return;
        if (ignore.some((el) => el === target || el.contains(target))) return;
        if (!owns('outside', event)) return;
        arbitration.handled.add(event);
        userDismiss();
      };
      document.addEventListener('click', onDocClick, true);
      removers.push(() =>
        document.removeEventListener('click', onDocClick, true),
      );
    }
  }

  // KF-QZ9SFG (slot-hosted controls unreachable by Tab in macOS WebKit): a
  // surface in an overlay host slot sits in the modal dialog's own Tab order,
  // not behind a kerf trap, so WebKit's system keyboard-navigation preference
  // would skip its implicitly tabbable controls. Make those stops explicit, as
  // the trap does — now, and again before each Tab so a control a re-render
  // added (or whose tabindex the morph dropped) is reachable too.
  function makeTabReachable(): void {
    focusable(wrapper);
    const onTab = (event: KeyboardEvent): void => {
      if (event.key === 'Tab') focusable(wrapper);
    };
    document.addEventListener('keydown', onTab, true);
    removers.push(() => document.removeEventListener('keydown', onTab, true));
  }

  function focusWrapper(): void {
    wrapper.tabIndex = -1;
    wrapper.focus();
  }

  function applyInitialFocus(): void {
    if (initialFocus === false) return;
    const target =
      typeof initialFocus === 'string'
        ? wrapper.querySelector<HTMLElement>(initialFocus)
        : (focusable(wrapper)[0] ?? null);
    if (target === null) {
      if (initialFocus === true) focusWrapper();
      return;
    }
    if (tryFocus(target) || !isCustomElement(target)) return;
    // A custom element that is not defined or has not rendered yet (a Web
    // Awesome `wa-button` whose `focus()` reaches into a shadow root it has
    // not built) cannot take focus now, and may throw trying. Hold focus on
    // the overlay itself, then hand it over once the element renders — unless
    // the overlay closed or the user moved focus in the meantime.
    focusWrapper();
    void whenRendered(target).then(() => {
      if (!state.closed && activeIn(wrapper) === wrapper) tryFocus(target);
    });
  }
}

function isCustomElement(el: Element): boolean {
  return el.localName.includes('-');
}

// Focus `el`; true when it now holds focus. A custom element's `focus()`
// override may throw before it has rendered.
function tryFocus(el: HTMLElement): boolean {
  try {
    el.focus();
  } catch {
    return false;
  }
  return activeIn(el) === el;
}

// The focused element as `el`'s own tree sees it (a shadow root retargets).
function activeIn(el: Element): Element | null {
  return (el.getRootNode() as Document | ShadowRoot).activeElement;
}

// Settles once a custom element is defined, its update cycle (Lit's
// `updateComplete`) has settled, and a frame has passed.
async function whenRendered(el: HTMLElement): Promise<void> {
  await globalThis.customElements.whenDefined(el.localName);
  await (el as { updateComplete?: unknown }).updateComplete;
  await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
}

/**
 * Internal: mark the just-opened `handle` as anchored to `anchor`, so it
 * leaves (closes as cleanup, no `onDismiss`) the moment an overlay holding the
 * anchor closes — even while that overlay's node lingers for its exit. `leave`
 * replaces the default `handle.close()` (with `{ instant }` when the host goes
 * at once). Not re-exported from `kerfjs/overlay`.
 */
export function anchorOverlay(
  handle: OverlayHandle,
  anchor: Element,
  leave?: (instant: boolean) => void,
): void {
  const surface = overlayArbitration(document).stack.find(
    ({ el }) => el === handle.el,
  ) as OverlaySurface;
  surface.anchor = anchor;
  if (leave !== undefined) surface.leave = leave;
}

/**
 * Internal: run a promise-dialog helper's post-open wiring (required-slot
 * lookups, `delegate()` handlers, key listeners) as the tail of `overlay()`'s
 * construction transaction. `wire` registers a disposer for every listener it
 * installs via `track`; if any step throws, those listeners are removed, the
 * just-opened overlay is closed (node, mount, dismissal listeners, stack
 * entry, top-layer state, focus), and the original error is rethrown — so a
 * failed helper call returns no promise and leaves no open overlay behind.
 *
 * After construction, `guard` wraps a user-action handler (OK click, Enter).
 * KF-B0CFQP (a throwing `validate` callback): a throw inside a guarded action
 * is a programming error, so it closes the dialog (full teardown, focus
 * restored) and the returned promise REJECTS with the original error, instead
 * of the error escaping the event handler and stranding an open dialog whose
 * OK can never succeed. Otherwise the returned promise settles with
 * `settle(handle.result's value)`. Not re-exported from `kerfjs/overlay`.
 */
export function wireDialog<T>(
  handle: OverlayHandle,
  wire: (
    track: (dispose: () => void) => void,
    guard: (action: () => void) => () => void,
  ) => void,
  settle: (value: unknown) => T,
): Promise<T> {
  const disposers: Array<() => void> = [];
  // Holds a guarded action's error AND is the close() value that marks the
  // failure, so only a throw that actually settles the dialog rejects it.
  const failure: unknown[] = [];
  try {
    wire(
      (dispose) => void disposers.push(dispose),
      (action) => () => {
        try {
          action();
        } catch (error) {
          failure[0] = error;
          handle.close(failure);
        }
      },
    );
  } catch (error) {
    disposers.forEach((dispose) => dispose());
    handle.close(undefined, INSTANT);
    throw error;
  }
  // One hop, not a chain: `settle` maps the value in the same reaction, so a
  // helper's promise settles as soon after `close()` as it always has.
  return handle.result.then((value) => {
    if (value === failure) throw failure[0];
    return settle(value);
  });
}
