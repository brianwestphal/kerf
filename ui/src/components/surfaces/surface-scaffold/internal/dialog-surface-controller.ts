import { watchOwnedStyles } from '../../../../shared/dom/owned-styles.js';
import { realmOf } from '../../../../shared/dom/realm.js';
import { syncSheetHandleValues, wireSheetHandle } from './sheet-handle.js';

/** What asked an open DialogSurface to close. */
export type DialogCloseSource = 'close-button' | 'escape' | 'backdrop';

/** The detail of a DialogSurface's cancelable `kui-request-close` event. */
export interface DialogRequestCloseDetail {
  readonly source: DialogCloseSource;
}

const SURFACE = 'dialog.kui-dialog-surface';

/** An embedded DialogSurface sits in flow, always shown: never opened or closed. */
const embedded = (dialog: HTMLDialogElement): boolean =>
  dialog.dataset.presentation === 'embedded';

/** The attribute marking a running enter, exit, or pulse animation. */
export const DIALOG_MOTION_ATTRIBUTE = 'data-kui-dialog-motion';

/** The panel variable a floating header's body clearance reads. */
export const HEADER_BLOCK_SIZE_PROPERTY =
  '--_kui-dialog-surface-header-block-size';

/** The panel variable a floating footer's body clearance reads. */
export const FOOTER_BLOCK_SIZE_PROPERTY =
  '--_kui-dialog-surface-footer-block-size';

/**
 * The panel variable a bottom sheet's companion room reads (KF-CZDFYS): the
 * docked companion card's block size, which the sheet's cap gives up.
 */
export const COMPANION_BLOCK_SIZE_PROPERTY =
  '--_kui-dialog-surface-companion-block-size';

/**
 * The panel variable a floating header's divider reads: set while content
 * is scrolled away beneath the header, unset (no divider) otherwise.
 */
export const HEADER_DIVIDER_PROPERTY = '--_kui-dialog-surface-header-divider';

/** The panel variable holding a resized sheet's visible height. */
export const SHEET_HEIGHT_PROPERTY = '--_kui-dialog-surface-sheet-height';

/** The panel variable holding the virtual keyboard's overlap. */
export const KEYBOARD_INSET_PROPERTY = '--_kui-dialog-surface-keyboard-inset';

/** The value published while the divider shows: the color the CSS owns. */
const DIVIDER_SHOWN = 'var(--_kui-dialog-surface-header-divider-color)';

/**
 * Scroll distance, in px, that counts as "away from the top": a scroller at
 * rest can report a fractional offset.
 */
const SCROLL_THRESHOLD = 1;

type Motion = 'enter' | 'exit' | 'pulse';

/** Allow the browser's animation clock to catch up with the wall-clock timer. */
const ENTER_EVENT_GRACE_MS = 100;

interface OpenState {
  /** Panel variables the controller owns while open, restored after a morph. */
  readonly owned: Map<string, string>;
  readonly stop: (() => void)[];
  stopMotion: (() => void) | undefined;
  closing: boolean;
}

const states = new WeakMap<HTMLDialogElement, OpenState>();
// Native close events scheduled before a re-open or by modality recovery.
const staleCloses = new WeakMap<HTMLDialogElement, number>();
const installed = new WeakSet<Document>();
const stackOrders = new WeakMap<ParentNode, HTMLDialogElement[]>();

const isSurface = (target: EventTarget | null): target is HTMLDialogElement =>
  target instanceof Element && target.matches(SURFACE);

/**
 * The layout viewport's bottom band a virtual keyboard covers: what the
 * visual viewport no longer shows below itself. Zero while pinch-zoomed (the
 * visual viewport then shrinks for another reason) and wherever the keyboard
 * resizes the layout viewport instead (`interactive-widget=resizes-content`).
 */
export function keyboardInset(
  viewport: Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>,
  layoutHeight: number,
): number {
  if (viewport.scale > 1.01) return 0;
  const inset = Math.round(layoutHeight - viewport.height - viewport.offsetTop);
  return inset > 0 ? inset : 0;
}

/** The longest running animation on the panel, in ms (0 when none runs). */
function motionDuration(style: CSSStyleDeclaration): number {
  if (!style.animationName || style.animationName === 'none') return 0;
  return Math.max(
    0,
    ...style.animationDuration.split(',').map((part) => {
      const value = parseFloat(part);
      return part.trim().endsWith('ms') ? value : value * 1000;
    }),
  );
}

/**
 * Wait for this enter's own panel and backdrop events. A matching start
 * keeps a queued end from a superseded motion out of the new enter.
 */
function followEnter(
  dialog: HTMLDialogElement,
  panelNames: string,
  backdropNames: string,
  finish: () => void,
): () => void {
  // The panel and backdrop use distinct keyframes. WebKit can report the
  // backdrop event on the dialog with an empty pseudoElement.
  const pending = new Set<string>();
  for (const names of [panelNames, backdropNames]) {
    for (const name of names.split(',').map((part) => part.trim())) {
      if (name && name !== 'none') pending.add(name);
    }
  }
  const started = new Set<string>();
  const onStart = (event: AnimationEvent) => {
    if (event.target !== dialog) return;
    if (pending.has(event.animationName)) started.add(event.animationName);
  };
  const onEnd = (event: AnimationEvent) => {
    if (event.target !== dialog) return;
    if (!started.delete(event.animationName)) return;
    pending.delete(event.animationName);
    if (pending.size === 0) finish();
  };
  dialog.addEventListener('animationstart', onStart);
  dialog.addEventListener('animationend', onEnd);
  return () => {
    dialog.removeEventListener('animationstart', onStart);
    dialog.removeEventListener('animationend', onEnd);
  };
}

/**
 * Enter normally completes on browser events. The deadline still settles
 * motions if a re-render drops the marker or an engine omits the events.
 */
function runMotion(
  dialog: HTMLDialogElement,
  motion: Motion,
  done?: () => void,
): void {
  const state = states.get(dialog);
  const view = realmOf(dialog);
  state?.stopMotion?.();
  dialog.setAttribute(DIALOG_MOTION_ATTRIBUTE, motion);
  const finish = () => {
    done?.();
    if (dialog.getAttribute(DIALOG_MOTION_ATTRIBUTE) === motion)
      dialog.removeAttribute(DIALOG_MOTION_ATTRIBUTE);
  };
  const panelStyle = globalThis.getComputedStyle(dialog);
  const panelDuration = motionDuration(panelStyle);
  const backdropStyle =
    motion === 'enter'
      ? globalThis.getComputedStyle(dialog, '::backdrop')
      : null;
  const backdropDuration = backdropStyle ? motionDuration(backdropStyle) : 0;
  const duration = Math.max(panelDuration, backdropDuration);
  if (duration === 0 || !state) {
    finish();
    return;
  }
  const complete = () => {
    if (state.stopMotion !== stop) return;
    stop();
    finish();
  };
  const unfollow = backdropStyle
    ? followEnter(
        dialog,
        panelDuration > 0 ? panelStyle.animationName : '',
        backdropDuration > 0 ? backdropStyle.animationName : '',
        complete,
      )
    : undefined;
  const timer = view.setTimeout(
    complete,
    duration + (backdropStyle ? ENTER_EVENT_GRACE_MS : 0),
  );
  const stop = () => {
    state.stopMotion = undefined;
    view.clearTimeout(timer);
    unfollow?.();
  };
  state.stopMotion = stop;
}

/** Set (or, with `null`, clear) a panel variable the controller owns. */
function own(
  dialog: HTMLDialogElement,
  property: string,
  value: string | null,
): void {
  const owned = states.get(dialog)?.owned;
  if (value === null) {
    owned?.delete(property);
    dialog.style.removeProperty(property);
    return;
  }
  owned?.set(property, value);
  if (dialog.style.getPropertyValue(property) !== value)
    dialog.style.setProperty(property, value);
}

/** Watch an open dialog: owned state, chrome sizes, divider, and sheet. */
function follow(dialog: HTMLDialogElement, state: OpenState): void {
  const sheet = dialog.getAttribute('data-presentation') === 'bottom-sheet';
  // Layout sizes, not boxes: the panel opens scaled while its enter motion
  // runs. A resize observation reports the exact border box; until the first
  // one, `offsetHeight` stands in.
  const blockSizes = new WeakMap<Element, number>();
  const sizes = new (realmOf(dialog).ResizeObserver)((entries) => {
    for (const entry of entries) {
      const box = entry.borderBoxSize?.[0];
      if (box) blockSizes.set(entry.target, box.blockSize);
    }
    measure();
  });
  const blockSize = (element: HTMLElement) =>
    `${blockSizes.get(element) ?? element.offsetHeight}px`;
  let header: HTMLElement | null = null;
  let footer: HTMLElement | null = null;
  let companion: HTMLElement | null = null;
  let handle: HTMLElement | null = null;
  let unwireHandle: (() => void) | undefined;
  const measure = () => {
    own(dialog, HEADER_BLOCK_SIZE_PROPERTY, header ? blockSize(header) : null);
    own(dialog, FOOTER_BLOCK_SIZE_PROPERTY, footer ? blockSize(footer) : null);
    own(
      dialog,
      COMPANION_BLOCK_SIZE_PROPERTY,
      companion ? blockSize(companion) : null,
    );
  };
  const child = (part: string) =>
    dialog.querySelector<HTMLElement>(`:scope > .kui-dialog-surface__${part}`);
  // The header, footer, companion, and grabber the template renders; a
  // re-render may replace them.
  const track = () => {
    const nextHeader = child('header');
    const nextFooter = child('footer');
    const nextCompanion = child('companion');
    if (
      nextHeader !== header ||
      nextFooter !== footer ||
      nextCompanion !== companion
    ) {
      sizes.disconnect();
      header = nextHeader;
      footer = nextFooter;
      companion = nextCompanion;
      for (const element of [header, footer, companion])
        if (element) sizes.observe(element);
      measure();
    }
    const nextHandle = child('sheet-handle');
    if (nextHandle !== handle) {
      unwireHandle?.();
      unwireHandle = undefined;
      handle = nextHandle;
      if (handle) {
        unwireHandle = wireSheetHandle(handle, {
          panel: dialog,
          host: dialog,
          property: SHEET_HEIGHT_PROPERTY,
          enabled: () => true,
          publish: (value) => own(dialog, SHEET_HEIGHT_PROPERTY, value),
        });
        syncSheetHandleValues(handle, dialog);
      }
    } else if (handle) {
      // KF-M9V59M: a morph that strips the kept grabber's values and
      // rewrites the panel's style in one task lets the grabber's own
      // restore observer (created first, so notified first) measure the
      // panel before its owned height is back. Re-read once it is.
      syncSheetHandleValues(handle, dialog);
    }
  };
  track();
  // An application re-render morphs the panel back to its rendered
  // attributes and may replace its chrome: restore the owned variables and
  // follow the new elements.
  const restore = watchOwnedStyles(dialog, state.owned, {
    childList: true,
    afterRestore: track,
  });
  // A floating header's divider shows while a scroller reaching beneath it
  // is scrolled away from its top. `scroll` does not bubble: capture it.
  const scrolled = new Set<Element>();
  const onScroll = (event: Event) => {
    const scroller = event.target as Element;
    const floating =
      dialog.getAttribute('data-header-presentation') === 'floating';
    if (
      floating &&
      header &&
      scroller.scrollTop > SCROLL_THRESHOLD &&
      scroller.getBoundingClientRect().top <=
        header.getBoundingClientRect().bottom
    )
      scrolled.add(scroller);
    else scrolled.delete(scroller);
    for (const element of scrolled)
      if (!element.isConnected) scrolled.delete(element);
    own(
      dialog,
      HEADER_DIVIDER_PROPERTY,
      scrolled.size > 0 ? DIVIDER_SHOWN : null,
    );
  };
  dialog.addEventListener('scroll', onScroll, { capture: true, passive: true });
  state.stop.push(() => {
    sizes.disconnect();
    restore.disconnect();
    unwireHandle?.();
    dialog.removeEventListener('scroll', onScroll, { capture: true });
  });
  // A bottom sheet keeps its content above a virtual keyboard.
  const viewport = dialog.ownerDocument.defaultView?.visualViewport;
  if (sheet && viewport) {
    const publish = () => {
      const inset = keyboardInset(viewport, globalThis.innerHeight);
      own(dialog, KEYBOARD_INSET_PROPERTY, inset > 0 ? `${inset}px` : null);
    };
    viewport.addEventListener('resize', publish);
    viewport.addEventListener('scroll', publish);
    state.stop.push(() => {
      viewport.removeEventListener('resize', publish);
      viewport.removeEventListener('scroll', publish);
    });
    publish();
  }
}

/** Stop following a closed dialog and drop the state it owned. */
function settle(dialog: HTMLDialogElement): void {
  const state = states.get(dialog);
  if (!state) return;
  states.delete(dialog);
  state.stopMotion?.();
  for (const stop of state.stop) stop();
  for (const property of state.owned.keys())
    dialog.style.removeProperty(property);
  dialog.removeAttribute(DIALOG_MOTION_ATTRIBUTE);
}

function suppressNextClose(dialog: HTMLDialogElement): void {
  staleCloses.set(dialog, (staleCloses.get(dialog) ?? 0) + 1);
}

/**
 * Open a DialogSurface as a modal dialog: in the top layer, the rest of the
 * page inert, focus on its `autofocus` element or else the panel. It plays
 * its enter motion and, with the controller installed here, keeps its
 * measured chrome, sheet height, and keyboard clearance across application
 * re-renders. An already-open dialog that lost modality rejoins the top
 * layer without playing enter motion. An `embedded` dialog stays in flow.
 */
export function openDialog(dialog: HTMLDialogElement): void {
  if (embedded(dialog)) return;
  installDialogSurfaces(dialog.ownerDocument);
  const current = states.get(dialog);
  if (dialog.open && (!dialog.isConnected || dialog.matches(':modal'))) {
    if (current?.closing) {
      // The latest request wins: reopening during exit keeps it open.
      current.closing = false;
      runMotion(dialog, 'enter');
    }
    return;
  }
  const restoring = dialog.open;
  const focused = restoring ? dialog.ownerDocument.activeElement : null;
  if (restoring) {
    // An insertBefore move can leave the open attribute in place after the
    // browser drops modality. showModal() needs the native dialog closed.
    if (current) {
      current.closing = false;
      current.stopMotion?.();
      dialog.removeAttribute(DIALOG_MOTION_ATTRIBUTE);
    }
    suppressNextClose(dialog);
    dialog.close();
  } else if (current?.closing) {
    // KF-C0RV1G: the exit motion already closed it, but the browser has not
    // yet delivered its close event. Drop that state and open afresh; the
    // close listener stops the stale event.
    settle(dialog);
    suppressNextClose(dialog);
  }
  dialog.showModal();
  if (!dialog.open) {
    settle(dialog);
    return;
  }
  const state: OpenState = (restoring ? current : undefined) ?? {
    owned: new Map(),
    stop: [],
    stopMotion: undefined,
    closing: false,
  };
  states.set(dialog, state);
  if (
    focused instanceof realmOf(dialog).HTMLElement &&
    dialog.contains(focused)
  )
    focused.focus({ preventScroll: true });
  else if (!dialog.querySelector('[autofocus]'))
    dialog.focus({ preventScroll: true });
  if (state !== current) follow(dialog, state);
  if (!restoring) runMotion(dialog, 'enter');
}

/**
 * Close an open DialogSurface after its exit motion. The application's own
 * close is never refused: no `kui-request-close` is dispatched. The native
 * `close` event fires once it has closed. An `embedded` one never closes.
 */
export function closeDialog(dialog: HTMLDialogElement): void {
  const state = states.get(dialog);
  if (!dialog.open || embedded(dialog)) return;
  if (!state) {
    dialog.close();
    return;
  }
  if (state.closing) return;
  state.closing = true;
  runMotion(dialog, 'exit', () => dialog.close());
}

/**
 * Reconcile one controlled stack after rendering its DialogSurface layers.
 * Opening back-to-front establishes native top-layer order; unchanged layers
 * keep their DOM nodes and focus. The application owns `stack.open` and handles
 * `kui-request-close` to update that state before calling this again.
 */
export function syncDialogStack(root: ParentNode): void {
  const layers = [
    ...root.querySelectorAll<HTMLDialogElement>(
      'dialog.kui-dialog-surface[data-stack-position]',
    ),
  ];
  const desired = layers
    .filter((dialog) => dialog.getAttribute('data-stack-open') === 'true')
    .sort(
      (a, b) =>
        Number(a.getAttribute('data-stack-position')) -
        Number(b.getAttribute('data-stack-position')),
    );
  const positions = desired.map((dialog) =>
    Number(dialog.getAttribute('data-stack-position')),
  );
  const active = desired.filter(
    (dialog) => dialog.getAttribute('data-stack-active') === 'true',
  );
  if (
    positions.some(
      (position, index) =>
        !Number.isInteger(position) ||
        position < 1 ||
        (index > 0 && position === positions[index - 1]),
    ) ||
    (desired.length > 0 &&
      (active.length !== 1 || active[0] !== desired[desired.length - 1]))
  )
    throw new RangeError(
      'DialogSurface stack needs one frontmost active layer and unique positions',
    );

  const previous = stackOrders.get(root) ?? [];
  let prefix = 0;
  while (
    prefix < previous.length &&
    prefix < desired.length &&
    previous[prefix] === desired[prefix] &&
    desired[prefix]!.open
  )
    prefix += 1;
  for (const dialog of previous.slice(prefix).reverse()) {
    if (dialog.open) dialog.close();
    settle(dialog);
  }
  for (const dialog of desired.slice(prefix)) openDialog(dialog);
  stackOrders.set(root, desired);
  const top = desired[desired.length - 1];
  if (top && !top.contains(top.ownerDocument.activeElement))
    top.focus({ preventScroll: true });
}

/** Follow a controlled stack's render updates until the returned stop runs. */
export function wireDialogStack(root: ParentNode): () => void {
  const observer = new (realmOf(root as Node).MutationObserver)(() =>
    syncDialogStack(root),
  );
  observer.observe(root as Node, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'data-stack-open',
      'data-stack-active',
      'data-stack-position',
      'data-stack-count',
    ],
  });
  syncDialogStack(root);
  return () => {
    observer.disconnect();
    for (const dialog of (stackOrders.get(root) ?? []).reverse()) {
      if (dialog.open) dialog.close();
      settle(dialog);
    }
    stackOrders.delete(root);
  };
}

/**
 * A person asked to close the dialog: dispatch the cancelable
 * `kui-request-close`; refused, the panel pulses, otherwise it closes.
 */
function requestClose(
  dialog: HTMLDialogElement,
  source: DialogCloseSource,
): void {
  const allowed = dialog.dispatchEvent(
    new CustomEvent<DialogRequestCloseDetail>('kui-request-close', {
      bubbles: true,
      cancelable: true,
      detail: { source },
    }),
  );
  if (allowed) {
    if (!dialog.hasAttribute('data-stack-position')) closeDialog(dialog);
  } else runMotion(dialog, 'pulse');
}

const outside = (dialog: HTMLElement, event: MouseEvent): boolean => {
  const box = dialog.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
};

/**
 * Wire every DialogSurface in `doc`: the close button and any element with
 * `data-dialog-close`, Escape, and a press on the backdrop (closing with
 * `lightDismiss`, pulsing without) ask to close through `kui-request-close`;
 * a closed dialog stops being followed. `openDialog` installs this itself;
 * the `surface-scaffold/register` entry installs it for the document.
 * Idempotent per document.
 */
export function installDialogSurfaces(doc: Document = document): void {
  if (installed.has(doc)) return;
  installed.add(doc);
  // A backdrop press starts and ends outside the panel; a drag out of the
  // panel (a text selection) is not one.
  let pressedOutside: HTMLDialogElement | null = null;
  doc.addEventListener(
    'pointerdown',
    (event) => {
      pressedOutside =
        isSurface(event.target) && outside(event.target, event)
          ? event.target
          : null;
    },
    true,
  );
  doc.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element;
      const dialog = target.closest?.<HTMLDialogElement>(SURFACE);
      if (!dialog?.open || embedded(dialog)) return;
      if (target === dialog) {
        if (pressedOutside !== dialog || !outside(dialog, event)) return;
        if (dialog.hasAttribute('data-light-dismiss'))
          requestClose(dialog, 'backdrop');
        else runMotion(dialog, 'pulse');
        return;
      }
      const closer = target.closest('[data-dialog-close]');
      if (closer && closer.closest(SURFACE) === dialog) {
        event.preventDefault();
        requestClose(dialog, 'close-button');
      }
    },
    true,
  );
  // Escape fires `cancel`; the dialog closes through the same request.
  doc.addEventListener(
    'cancel',
    (event) => {
      if (!isSurface(event.target)) return;
      event.preventDefault();
      requestClose(event.target, 'escape');
    },
    true,
  );
  // However it closed (including an engine closing it past a refused
  // Escape), stop following it. Suppress close events from superseded exits
  // and modality recovery so the application keeps the reopened dialog.
  doc.addEventListener(
    'close',
    (event) => {
      if (!isSurface(event.target)) return;
      const stale = staleCloses.get(event.target);
      if (stale !== undefined) {
        if (stale === 1) staleCloses.delete(event.target);
        else staleCloses.set(event.target, stale - 1);
        event.stopImmediatePropagation();
        return;
      }
      settle(event.target);
    },
    true,
  );
}
