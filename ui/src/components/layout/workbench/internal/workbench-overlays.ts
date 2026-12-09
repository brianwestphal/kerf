// The transient-overlay behavior `wireWorkbench` gives Workbench panels that
// present as overlays: a responsive overlay starts collapsed when its
// breakpoint begins to apply, an open overlay takes focus and keeps Tab inside
// it, and it closes on Escape or a press outside it. It mirrors `wireSidebar`'s
// compact overlay (the ARIA dialog pattern). Internal.

import { effect, type Signal } from 'kerfjs';

import { realmOf } from '../../../../shared/dom/realm.js';
import { moveTrappedTab } from '../../../../shared/dom/tab-trap.js';
import type { WorkbenchPanelKey } from '../model/workbench-resize.js';

/** A Workbench panel whose app-owned `collapsed` signal the wiring may write. */
export interface WorkbenchOverlayPanel {
  key: WorkbenchPanelKey;
  collapsed: Signal<boolean>;
  keepOpenOn?: (target: Node) => boolean;
  /** Stay open as the overlay when it holds focus as its breakpoint begins. */
  keepFocusedOpen?: boolean;
  /** Kept equal to whether the panel presents as an overlay. */
  overlay?: Signal<boolean>;
}

/** Each panel's own element, never a nested Workbench's. */
const PANEL_SELECTORS: Record<WorkbenchPanelKey, string> = {
  leftRail: ':scope > [data-workbench-rail="left"]',
  rightRail: ':scope > [data-workbench-rail="right"]',
  bottomDrawer: ':scope > .kui-workbench__center > [data-workbench-drawer]',
};

/** Any Workbench panel element: a rail or the bottom drawer. */
const PANEL_ELEMENT = '[data-workbench-rail], [data-workbench-drawer]';

const RESTORE_PANELS: Record<WorkbenchPanelKey, string> = {
  leftRail: 'left',
  rightRail: 'right',
  bottomDrawer: 'bottom',
};

/** The longest a toggle hand-off waits for the app's render, in ms. */
const HAND_OFF_MS = 250;

const FOCUSABLE =
  'a[href],area[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * The panel's focusable controls, in tab order. Only an open panel is ever
 * asked. The selector drops disabled controls and `tabindex="-1"`; a
 * rendered control the CSS hides (the separator of a panel whose responsive
 * overlay breakpoint applies is `display: none`) is dropped too, or Tab would
 * wrap from a control focus can never reach. Where `checkVisibility` is
 * missing, every matched control counts.
 */
const focusables = (element: HTMLElement): HTMLElement[] =>
  [...element.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (control) =>
      typeof control.checkVisibility !== 'function' ||
      control.checkVisibility(),
  );

/**
 * Wire transient overlay behavior for the given panels of the Workbench that
 * `findWorkbench` returns (looked up on use, so the Workbench may render after
 * wire-up). The app still owns each `collapsed` signal; this wiring only
 * writes it:
 *
 * - When a panel's `responsiveOverlayAt` breakpoint begins to apply (at
 *   wire-up, on first render, or on a crossing), its inline collapsed state is
 *   remembered and the panel collapses, so no overlay covers the work area
 *   until the user opens it — unless the panel sets `keepFocusedOpen` and
 *   holds focus: then it stays open as the overlay, keeping its focus. When the breakpoint stops applying (or on
 *   disposal) the remembered state comes back. These presentation changes
 *   skip the collapse motion.
 * - A panel that opens while it presents as an overlay takes focus: its
 *   first focusable control (else the panel itself) is focused, without
 *   scrolling its sliding content. While an overlay is open, Tab and
 *   Shift+Tab cycle through the controls of the overlay that holds focus
 *   (else the most recently opened one) and never reach the work area it
 *   covers — the ARIA dialog pattern `wireSidebar`'s compact overlay follows.
 *   Inline panels are left alone.
 * - Escape closes the open overlay panel that holds focus, else the most
 *   recently opened one; a press that starts and ends outside an open overlay
 *   panel closes it. Static `presentation: "overlay"` panels are included.
 * - Focus stranded in a panel that closes — however it closed, including
 *   through the app's own control inside it — returns to the control that
 *   had it when the panel opened, else to the panel's restore control, else
 *   to a control outside it whose `aria-controls` names the panel (or an
 *   element inside it). The last covers a panel that was already open at
 *   wire-up, which has no recorded opener. Focus a press inside the panel
 *   dropped to the body counts as stranded too: Safari and macOS WebKit
 *   never focus a clicked button, so pressing the panel's own close control
 *   blurs the focused control before the click closes the panel. Focus the
 *   user has since moved to any element is left where it is.
 * - With `exclusive`, a panel that opens while it presents as an overlay
 *   closes every other open overlay panel, so overlays never cover each
 *   other's controls. Inline panels are never closed by it.
 *
 * Returns a disposer.
 */
export function wireWorkbenchOverlays(
  root: HTMLElement,
  findWorkbench: () => HTMLElement | null,
  panels: readonly WorkbenchOverlayPanel[],
  exclusive = false,
): () => void {
  const ownerDocument = root.ownerDocument;
  const view = realmOf(root);
  const disposers: Array<() => void> = [];
  // Open panels, most recently opened last, and each one's opener: the
  // control that had focus when it opened.
  const openOrder: WorkbenchOverlayPanel[] = [];
  const openers = new Map<WorkbenchOverlayPanel, HTMLElement>();
  // The open panel the latest press started in while focus was inside it,
  // until focus next lands anywhere. Safari and macOS WebKit never focus a
  // clicked button, so pressing a panel's own close control blurs the focused
  // control to the body before the click closes the panel; this is how the
  // close still counts as leaving focus stranded in it.
  let pressedFocus: WorkbenchOverlayPanel | undefined;
  /**
   * The `aria-controls` control a click just activated, kept for a couple of
   * frames: the toggle a panel opens or closes from, even once the app's
   * render has removed it.
   */
  let activated: HTMLElement | undefined;
  /**
   * The panel a presentation-driven write is opening or closing right now
   * (see `adapt`). A layout change is not a person opening the panel, so the
   * focused element is not its opener and no hand-off follows (KF-SDRK72).
   */
  let adapting: WorkbenchOverlayPanel | undefined;

  const panelElement = (panel: WorkbenchOverlayPanel): HTMLElement | null =>
    findWorkbench()?.querySelector<HTMLElement>(PANEL_SELECTORS[panel.key]) ??
    null;
  /**
   * Each panel element's computed "out of flow" state, so a mutation or a
   * press does not force a document-wide style recalculation to read it. Its
   * inputs are the Workbench's inline size (the container queries), the root
   * font size (rem breakpoints), and the panel's own presentation attributes:
   * a ResizeObserver callback clears every entry, and a presentation attribute
   * change, whoever writes it, clears that panel's entry. A re-rendered panel
   * is a new element and is measured afresh. Without a ResizeObserver to
   * report a breakpoint crossing, nothing is cached.
   */
  let outOfFlow = new WeakMap<HTMLElement, boolean>();
  /** Whether the panel's responsive overlay breakpoint currently applies. */
  const responsive = (element: HTMLElement): boolean => {
    if (
      element.dataset.presentation !== 'inline' ||
      !element.hasAttribute('data-responsive-overlay-at')
    )
      return false;
    const cached = outOfFlow.get(element);
    if (cached !== undefined) return cached;
    const absolute =
      globalThis.getComputedStyle(element).position === 'absolute';
    if (resizeObserver) outOfFlow.set(element, absolute);
    return absolute;
  };
  const overlaid = (element: HTMLElement): boolean =>
    element.dataset.presentation === 'overlay' || responsive(element);

  /** Where focus goes when a panel it was in closes. */
  const restoreTarget = (
    panel: WorkbenchOverlayPanel,
    element: HTMLElement | null,
  ): HTMLElement | undefined => {
    const opener = openers.get(panel);
    // An opener inside another panel that has closed since (an exclusive
    // overlay closes the one it was opened from) would strand focus there too.
    if (
      opener?.isConnected &&
      !element?.contains(opener) &&
      !panels.some(
        (other) =>
          other.collapsed.peek() && panelElement(other)?.contains(opener),
      )
    )
      return opener;
    const side = RESTORE_PANELS[panel.key];
    const restore = findWorkbench()
      ?.querySelector<HTMLElement>(
        `.kui-workbench__restore[data-panel="${side}"]`,
      )
      ?.querySelector<HTMLElement>(FOCUSABLE);
    return restore ?? (element ? controller(element) : undefined);
  };
  /**
   * A control outside the panel that names it, or an element inside it, in
   * its `aria-controls`: the app's toggle for a panel with no opener.
   */
  const controller = (element: HTMLElement): HTMLElement | undefined => {
    const ids = new Set(
      [element, ...element.querySelectorAll('[id]')].map((node) => node.id),
    );
    ids.delete('');
    return [
      ...ownerDocument.querySelectorAll<HTMLElement>('[aria-controls]'),
    ].find(
      (control) =>
        !element.contains(control) &&
        control.matches(FOCUSABLE) &&
        control
          .getAttribute('aria-controls')!
          .split(/\s+/)
          .some((id) => ids.has(id)),
    );
  };
  /** Whether a control's `aria-controls` (always present) names panel `id`. */
  const namesPanel = (control: Element, id: string): boolean =>
    control.getAttribute('aria-controls')!.split(/\s+/).includes(id);
  /** The panel's own control for itself: its toggle inside it. */
  const controlInside = (element: HTMLElement): HTMLElement | undefined =>
    [...element.querySelectorAll<HTMLElement>('[aria-controls]')].find(
      (control) =>
        control.matches(FOCUSABLE) && namesPanel(control, element.id),
    );
  const rescueFocus = (panel: WorkbenchOverlayPanel): void => {
    const element = panelElement(panel);
    const target = restoreTarget(panel, element);
    if (target) {
      target.focus();
      return;
    }
    // An app that renders its restore control after this write has not
    // produced it yet; look again once the current batch settles.
    globalThis.queueMicrotask(() => {
      if (!panel.collapsed.peek()) return;
      const later = restoreTarget(panel, panelElement(panel));
      const active = ownerDocument.activeElement;
      if (later) later.focus();
      else if (active instanceof HTMLElement && element?.contains(active))
        active.blur();
    });
  };

  /**
   * A presentation-driven write: no collapse motion, because nothing the user
   * did moved the panel. The app's render has normally applied the new state
   * by the time the write returns, so the content's transition is suspended
   * across one style flush.
   */
  const adapt = (
    panel: WorkbenchOverlayPanel,
    element: HTMLElement,
    collapsed: boolean,
  ): void => {
    if (panel.collapsed.peek() === collapsed) return;
    const stranded = collapsed && element.contains(ownerDocument.activeElement);
    adapting = panel;
    try {
      panel.collapsed.value = collapsed;
    } finally {
      adapting = undefined;
    }
    // Every Workbench panel renders its content wrapper, and never with a
    // style of its own, so the attribute goes again once the flush is done.
    const content = element.querySelector<HTMLElement>(
      ':scope > .kui-workbench__panel-content',
    )!;
    content.style.transition = 'none';
    void globalThis.getComputedStyle(content).transform;
    content.removeAttribute('style');
    // The collapse effect has normally returned the focus already; on
    // disposal, after the effects are gone, this is what returns it.
    if (stranded && element.contains(ownerDocument.activeElement))
      rescueFocus(panel);
  };

  // The inline collapsed state of each panel whose responsive overlay
  // currently applies, restored when it stops applying.
  const inlineState = new Map<WorkbenchOverlayPanel, boolean>();
  // The Workbench's measured width, for numeric thresholds; cleared with the
  // presentation cache, and when the Workbench element changes.
  let measuredWidth: { workbench: HTMLElement; width: number } | undefined;
  let hasNumericOverlay = false;
  const workbenchWidth = (workbench: HTMLElement): number => {
    if (measuredWidth?.workbench === workbench) return measuredWidth.width;
    const width = workbench.getBoundingClientRect().width;
    if (resizeObserver) measuredWidth = { workbench, width };
    return width;
  };
  const sync = (): void => {
    const workbench = findWorkbench();
    let width: number | undefined;
    let numericOverlay = false;
    for (const panel of panels) {
      const element = panelElement(panel);
      if (!element) {
        if (
          panel.key === 'rightRail' &&
          workbench?.hasAttribute('data-compact-navigation-active') &&
          panel.overlay?.peek()
        )
          panel.overlay.value = false;
        continue;
      }
      // CSS container queries cannot take a runtime pixel value. For a
      // numeric threshold the same measured Workbench width drives the CSS
      // presentation hook and the collapsed-state transition below.
      const at = Number(element.dataset.responsiveOverlayAt);
      const numeric =
        Number.isFinite(at) &&
        at > 0 &&
        element.dataset.presentation === 'inline';
      numericOverlay ||= numeric;
      const customActive =
        numeric && (width ??= workbenchWidth(workbench!)) <= at;
      if (customActive) {
        if (element.dataset.responsiveOverlayActive !== 'true') {
          element.dataset.responsiveOverlayActive = 'true';
          outOfFlow.delete(element);
        }
      } else if (element.hasAttribute('data-responsive-overlay-active')) {
        element.removeAttribute('data-responsive-overlay-active');
        outOfFlow.delete(element);
      }
      const active =
        responsive(element) ||
        element.hasAttribute('data-compact-navigation-overlay');
      if (active && !inlineState.has(panel)) {
        inlineState.set(panel, panel.collapsed.peek());
        // A panel that opts in and holds focus (the user is working in it)
        // stays open as the overlay, so narrowing keeps the field in hand.
        adapt(
          panel,
          element,
          !(
            panel.keepFocusedOpen &&
            element.contains(ownerDocument.activeElement)
          ),
        );
      } else if (!active && inlineState.has(panel)) {
        const remembered = inlineState.get(panel)!;
        inlineState.delete(panel);
        adapt(panel, element, remembered);
      }
      // A signal write can patch or replace the panel synchronously. Preserve
      // the measured presentation marker on the rendered element too.
      const rendered = panelElement(panel);
      if (
        rendered &&
        customActive &&
        rendered.dataset.responsiveOverlayActive !== 'true'
      ) {
        rendered.dataset.responsiveOverlayActive = 'true';
        outOfFlow.delete(rendered);
      }
      // Last, after any collapse above, so a toggle that renders from it
      // reads the panel's settled presentation.
      if (panel.overlay && rendered) {
        const overlay = overlaid(rendered);
        if (panel.overlay.peek() !== overlay) panel.overlay.value = overlay;
      }
    }
    hasNumericOverlay = numericOverlay;
    if (!workbench) return;
    // A direct root attribute limits style invalidation to overlay changes.
    // Descendant :has() selectors on the Workbench caused every ordinary
    // work-area mutation to restyle the entire center subtree.
    const active = (key: WorkbenchPanelKey): HTMLElement | null => {
      const element = workbench.querySelector<HTMLElement>(
        PANEL_SELECTORS[key],
      );
      return element?.dataset.responsiveOverlayActive === 'true'
        ? element
        : null;
    };
    const left = active('leftRail');
    const right = active('rightRail');
    const drawer = active('bottomDrawer');
    const railOpen = [left, right].some(
      (element) => element && element.dataset.collapsed !== 'true',
    );
    const markers = [
      left && 'left',
      right && 'right',
      drawer && 'drawer',
      railOpen && 'rail-open',
      (railOpen || (drawer && drawer.dataset.collapsed !== 'true')) && 'open',
    ]
      .filter(Boolean)
      .join(' ');
    if (markers) {
      if (workbench.dataset.numericOverlays !== markers)
        workbench.dataset.numericOverlays = markers;
    } else if (workbench.hasAttribute('data-numeric-overlays'))
      workbench.removeAttribute('data-numeric-overlays');
  };

  // The Workbench is its own breakpoint container, so its size is what moves a
  // panel across the breakpoint. It may render after wire-up or be replaced,
  // and the app may change a presentation, so both are observed too.
  let observed: HTMLElement | null = null;
  let resizeFrame: number | undefined;
  const resizeObserver =
    typeof globalThis.ResizeObserver === 'function'
      ? new globalThis.ResizeObserver(() => {
          outOfFlow = new WeakMap();
          measuredWidth = undefined;
          if (!hasNumericOverlay) {
            sync();
            return;
          }
          // Numeric thresholds write presentation markers that can resize the
          // Workbench again. Named breakpoints are laid out by CSS already.
          resizeFrame ??= view.requestAnimationFrame(() => {
            resizeFrame = undefined;
            sync();
          });
        })
      : undefined;
  /** Observe the current Workbench; whether it changed. */
  const track = (): boolean => {
    const workbench = findWorkbench();
    if (workbench === observed) return false;
    if (observed) resizeObserver?.unobserve(observed);
    observed = workbench;
    if (workbench) resizeObserver?.observe(workbench);
    return true;
  };
  // Only a mutation that can change a panel's presentation re-syncs: a new
  // Workbench, a panel element added or removed, or a presentation attribute
  // change on a panel. Other renders below root (a CollapsiblePanel's
  // `data-collapsed`, a list's rows) are skipped, so they never force style.
  const isPanel = (node: Node): boolean =>
    node instanceof HTMLElement && node.matches(PANEL_ELEMENT);
  const hasPanel = (nodes: NodeList): boolean => {
    for (const node of nodes) if (isPanel(node)) return true;
    return false;
  };
  const mutationObserver = new view.MutationObserver((records) => {
    let relevant = track();
    for (const record of records) {
      if (record.type === 'attributes') {
        if (!isPanel(record.target)) continue;
        if (record.attributeName !== 'data-collapsed')
          outOfFlow.delete(record.target as HTMLElement);
        relevant = true;
      } else if (
        !relevant &&
        (hasPanel(record.addedNodes) || hasPanel(record.removedNodes))
      )
        relevant = true;
    }
    if (relevant) sync();
  });
  mutationObserver.observe(root, {
    attributes: true,
    attributeFilter: [
      'data-presentation',
      'data-compact-navigation-overlay',
      'data-responsive-overlay-at',
      'data-responsive-overlay-active',
      'data-collapsed',
    ],
    childList: true,
    subtree: true,
  });
  // The breakpoints are in rem, so a root font-size change (a text-size
  // setting applied after load) moves a panel across them without resizing
  // the Workbench. A 1rem probe outside the app's tree reports that change.
  const remProbe = ownerDocument.createElement('div');
  remProbe.setAttribute('aria-hidden', 'true');
  remProbe.style.cssText =
    'position:absolute;width:1rem;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  if (resizeObserver) {
    ownerDocument.body.append(remProbe);
    resizeObserver.observe(remProbe);
  }
  disposers.push(() => {
    mutationObserver.disconnect();
    resizeObserver?.disconnect();
    if (resizeFrame !== undefined) view.cancelAnimationFrame(resizeFrame);
    remProbe.remove();
  });
  track();
  sync();

  for (const panel of panels) {
    let previous = panel.collapsed.peek();
    if (!previous) openOrder.push(panel);
    disposers.push(
      effect(() => {
        const collapsed = panel.collapsed.value;
        if (collapsed === previous) return;
        previous = collapsed;
        const index = openOrder.indexOf(panel);
        if (index >= 0) openOrder.splice(index, 1);
        if (collapsed) {
          // Whatever closed the panel — Escape, an outside press, a
          // breakpoint, or the app's own control inside it — focus left in
          // it would be stranded in a hidden panel. So would focus that a
          // press inside it dropped to the body (see `pressedFocus`).
          const active = ownerDocument.activeElement;
          const element = panelElement(panel);
          if (
            element?.contains(active) ||
            // The panel's own control closed it (focused or not), so hand
            // focus to the control that reopens it.
            (activated !== undefined && element?.contains(activated)) ||
            (pressedFocus === panel &&
              (active === null || active === ownerDocument.body))
          )
            rescueFocus(panel);
          return;
        }
        openOrder.push(panel);
        const element = panelElement(panel);
        const active = ownerDocument.activeElement;
        // A breakpoint crossing that hands back the inline state reopens the
        // panel with nobody's control focused on purpose: record no opener
        // (the focused row is not one) and start no hand-off (KF-SDRK72).
        if (adapting === panel) {
          openers.delete(panel);
          return;
        }
        if (
          active instanceof HTMLElement &&
          active !== ownerDocument.body &&
          !element?.contains(active)
        )
          openers.set(panel, active);
        else openers.delete(panel);
        // A focused toggle the app's render removes as the panel opens — a
        // Workbench toolbar toggle leaves the work-area toolbar for the
        // panel's own — would drop focus to the body. Hand it to the panel's
        // own control for it, so a keyboard user keeps their place. The
        // render may land before this effect (the toggle is gone already, so
        // the activated control stands in for the opener) or after it, in a
        // microtask or a later frame.
        const toggle =
          openers.get(panel) ??
          (activated && element && namesPanel(activated, element.id)
            ? activated
            : undefined);
        if (toggle) {
          // The chain ends when its frames are spent or its time is, so an
          // engine that rarely runs frames while idle (headless Linux WebKit)
          // cannot keep it pending until much later (KF-SDRK72).
          const deadline = view.performance.now() + HAND_OFF_MS;
          const handOff = (frames: number): void => {
            const focused = ownerDocument.activeElement;
            if (panel.collapsed.peek() || view.performance.now() > deadline)
              return;
            if (toggle.isConnected) {
              if (toggle === focused && frames > 0)
                view.requestAnimationFrame(() => handOff(frames - 1));
              return;
            }
            if (focused !== null && focused !== ownerDocument.body) return;
            const current = panelElement(panel);
            if (current) controlInside(current)?.focus({ preventScroll: true });
          };
          globalThis.queueMicrotask(() => handOff(5));
        }
        if (!element || !overlaid(element)) return;
        // Opening an overlay closes the others. Their collapse effects run
        // after this one, by which time focus has moved into this panel, so
        // none of them hands it back to an opener.
        if (exclusive)
          for (const [other] of openOverlays())
            if (other !== panel) other.collapsed.value = true;
        // An overlay covers the work area, so focus moves in with it rather
        // than staying on a control it may cover. Without preventScroll the
        // browser scrolls the panel's clipped, still-sliding content to reveal
        // the target, which then unwinds as the slide finishes.
        (focusables(element)[0] ?? element).focus({ preventScroll: true });
        // The app's render may show the panel after this effect (its render
        // effect runs later, or in a later frame), so the focus above can
        // land on a still-hidden panel and do nothing. The Workbench's own
        // toggle recovers through the hand-off once it is removed; a
        // persistent toggle outside the Workbench never is, so retry for a
        // few frames until the overlay can take focus. Only focus left on
        // the opener or the body is moved, never focus the person moved.
        const opener = openers.get(panel);
        const focusIn = (frames: number): void => {
          const current = panelElement(panel);
          const focused = ownerDocument.activeElement;
          if (
            panel.collapsed.peek() ||
            !current ||
            current.contains(focused) ||
            !overlaid(current) ||
            (focused !== null &&
              focused !== ownerDocument.body &&
              focused !== opener)
          )
            return;
          focusables(current)[0]?.focus({ preventScroll: true });
          if (current.contains(ownerDocument.activeElement)) return;
          if (frames > 0) view.requestAnimationFrame(() => focusIn(frames - 1));
          else current.focus({ preventScroll: true });
        };
        if (!element.contains(ownerDocument.activeElement))
          view.requestAnimationFrame(() => focusIn(8));
      }),
    );
  }

  /** The open overlay panels with their elements, most recent last. */
  const openOverlays = (): Array<[WorkbenchOverlayPanel, HTMLElement]> =>
    openOrder.flatMap((panel): Array<[WorkbenchOverlayPanel, HTMLElement]> => {
      const element = panelElement(panel);
      return !panel.collapsed.peek() && element && overlaid(element)
        ? [[panel, element]]
        : [];
    });

  const inAllowedPortal = (
    panel: WorkbenchOverlayPanel,
    path: EventTarget[],
  ): boolean => {
    const keepOpenOn = panel.keepOpenOn;
    return Boolean(
      keepOpenOn &&
      path.some((target) => target instanceof Node && keepOpenOn(target)),
    );
  };

  const onKeydown = (event: KeyboardEvent): void => {
    if (
      (event.key !== 'Escape' && event.key !== 'Tab') ||
      event.defaultPrevented
    )
      return;
    const open = openOverlays();
    if (open.length === 0) return;
    // A dialog or menu launched from a panel owns its own keyboard handling.
    if (open.some(([panel]) => inAllowedPortal(panel, event.composedPath())))
      return;
    const active = ownerDocument.activeElement;
    const [panel, element] =
      open.find(([, candidate]) => candidate.contains(active)) ??
      open[open.length - 1]!;
    if (event.key === 'Escape') {
      event.preventDefault();
      // The collapse effect returns focus stranded inside it.
      panel.collapsed.value = true;
      return;
    }
    // Tab stays inside the open overlay: every press moves focus to the
    // next control itself, wrapping at either end, so an engine whose plain
    // Tab skips buttons (macOS WebKit) cannot leave it (KF-ZYWBMY). Focus
    // that is somewhere else (the app moved it, or the panel had no control
    // to take it when it opened) comes back in.
    moveTrappedTab(event, element, focusables(element));
  };

  // An outside press closes an open overlay when it both starts and ends
  // outside it. Deciding at the click lets an app toggle that closes the panel
  // run first, and a press that opens a panel never closes it.
  let pressed: WorkbenchOverlayPanel[] = [];
  const inside = (
    panel: WorkbenchOverlayPanel,
    element: HTMLElement,
    path: EventTarget[],
  ): boolean => path.includes(element) || inAllowedPortal(panel, path);
  const onPointerdown = (event: PointerEvent): void => {
    const path = event.composedPath();
    pressed = openOverlays()
      .filter(([panel, element]) => !inside(panel, element, path))
      .map(([panel]) => panel);
    // Before the press's default action moves focus: the open panel it
    // started in, when focus was inside that panel too.
    const active = ownerDocument.activeElement;
    pressedFocus = panels.find((panel) => {
      if (panel.collapsed.peek()) return false;
      const element = panelElement(panel);
      return !!element && path.includes(element) && element.contains(active);
    });
  };
  // Focus landing anywhere is a deliberate move the rescue must not undo.
  const onFocusin = (): void => {
    pressedFocus = undefined;
  };
  const onClick = (event: MouseEvent): void => {
    const candidates = pressed;
    pressed = [];
    const path = event.composedPath();
    for (const [panel, element] of openOverlays())
      if (candidates.includes(panel) && !inside(panel, element, path))
        panel.collapsed.value = true;
  };
  const onActivate = (event: MouseEvent): void => {
    const target = event.target;
    const control =
      target instanceof Element
        ? target.closest<HTMLElement>('[aria-controls]')
        : null;
    // Recorded whether or not it took focus: Safari and macOS WebKit never
    // focus a clicked button.
    if (!control) return;
    activated = control;
    // The collapse effect may run after the click's dispatch (the app can
    // batch its write), so keep the control for a couple of frames.
    view.requestAnimationFrame(() =>
      view.requestAnimationFrame(() => {
        if (activated === control) activated = undefined;
      }),
    );
  };
  ownerDocument.addEventListener('keydown', onKeydown);
  ownerDocument.addEventListener('pointerdown', onPointerdown, true);
  ownerDocument.addEventListener('click', onActivate, true);
  ownerDocument.addEventListener('click', onClick);
  ownerDocument.addEventListener('focusin', onFocusin, true);
  disposers.push(() => {
    ownerDocument.removeEventListener('keydown', onKeydown);
    ownerDocument.removeEventListener('pointerdown', onPointerdown, true);
    ownerDocument.removeEventListener('click', onActivate, true);
    ownerDocument.removeEventListener('click', onClick);
    ownerDocument.removeEventListener('focusin', onFocusin, true);
  });

  return () => {
    for (const dispose of disposers.splice(0)) dispose();
    for (const panel of panels)
      panelElement(panel)?.removeAttribute('data-responsive-overlay-active');
    // After every observer and effect is gone, so handing the inline state
    // back cannot re-enter the wiring.
    for (const [panel, remembered] of inlineState) {
      const element = panelElement(panel);
      if (element) adapt(panel, element, remembered);
      else panel.collapsed.value = remembered;
    }
    inlineState.clear();
  };
}
