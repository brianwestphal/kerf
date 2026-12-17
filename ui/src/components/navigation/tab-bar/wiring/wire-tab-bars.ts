import type { TabActivation } from '../tab-bar.js';
import { type TabBarFit, trackTabBarFit } from './tab-bar-fit.js';

export type TabReorderSource = 'pointer' | 'keyboard';
export type TabDropPosition = 'before' | 'after';

export interface TabReorder {
  barId: string;
  sourceId: string;
  targetId: string;
  position: TabDropPosition;
  source: TabReorderSource;
}

export type { TabActivation } from '../tab-bar.js';
export type { TabBarFit } from './tab-bar-fit.js';

export interface WireTabBarsOptions {
  onReorder: (change: TabReorder) => void;
  /**
   * How arrow / Home / End keys activate tabs (default `'automatic'`):
   * - `'automatic'` moves roving focus **and** selects the focused tab (clicks it).
   * - `'manual'` moves roving focus only; the user selects with Enter / Space / click
   *   (the ARIA Tabs manual-activation pattern). Use this when activation is a heavy or
   *   side-effecting action (e.g. a tab that loads a project) so arrowing through the
   *   strip doesn't trigger it on every tab.
   *
   * A per-bar `data-tab-activation="manual" | "automatic"` attribute (see the `TabBar`
   * `activation` prop) overrides this option for that strip.
   */
  activation?: TabActivation;
  /**
   * Report how each bar's tabs fit their strip and how wide its `trailing` and
   * `end` zones are: once per bar after wiring (and for each bar rendered
   * later), then on the next frame after any rounded value changes (a resize, an added or removed tab, a swapped
   * action). Use it to adapt app-owned zone content, such as swapping a wide
   * `end` action for a compact one while the tabs overflow, instead of
   * measuring the bar's parts yourself.
   */
  onFitChange?: (fit: TabBarFit) => void;
}

type TabRoot = HTMLElement;
type TabBarRoot = HTMLElement;

const AUTO_SCROLL_EDGE_PX = 56;
const AUTO_SCROLL_MIN_PX_PER_SECOND = 180;
const AUTO_SCROLL_MAX_PX_PER_SECOND = 900;

export function reorderTabs<T>(
  items: readonly T[],
  getId: (item: T) => string,
  sourceId: string,
  targetId: string,
  position: TabDropPosition,
): T[] {
  if (sourceId === targetId) return [...items];
  const source = items.find((item) => getId(item) === sourceId);
  if (!source || !items.some((item) => getId(item) === targetId))
    return [...items];
  const remaining = items.filter((item) => getId(item) !== sourceId);
  const targetIndex = remaining.findIndex((item) => getId(item) === targetId);
  remaining.splice(targetIndex + (position === 'after' ? 1 : 0), 0, source);
  return remaining;
}

function tabRoot(target: EventTarget | null): TabRoot | undefined {
  return target instanceof Element
    ? (target.closest<TabRoot>('[data-component="tab-bar-item"]') ?? undefined)
    : undefined;
}

function tabBar(tab: TabRoot): TabBarRoot | undefined {
  return tab.closest<TabBarRoot>('[data-component="tab-bar"]') ?? undefined;
}

function tabId(tab: TabRoot): string | undefined {
  return tab.dataset.tabId || undefined;
}

function tabEnabled(tab: TabRoot): boolean {
  return (
    tab.querySelector<HTMLButtonElement>('[role="tab"]')?.disabled === false
  );
}

function barId(bar: TabBarRoot): string | undefined {
  return bar.dataset.tabBarId || undefined;
}

function positionFor(event: DragEvent, tab: TabRoot): TabDropPosition {
  const bounds = tab.getBoundingClientRect();
  return event.clientX < bounds.left + bounds.width / 2 ? 'before' : 'after';
}

function tabsIn(bar: TabBarRoot): HTMLButtonElement[] {
  return [
    ...bar.querySelectorAll<HTMLButtonElement>(
      '[data-kui-tab-list] [role="tab"]:not(:disabled)',
    ),
  ];
}

function scrollPaddingPixels(strip: HTMLElement, value: string): number {
  if (value.endsWith('px')) return Number.parseFloat(value);
  if (value.endsWith('%'))
    return (Number.parseFloat(value) * strip.clientWidth) / 100;
  if (!value || value === 'auto') return 0;

  // Mixed length/percentage expressions can survive computed-style
  // serialization. Resolve them against the scrollport's exact width.
  const { ownerDocument } = strip;
  const probe = ownerDocument.createElement('div');
  probe.style.cssText = `position:fixed;visibility:hidden;contain:strict;width:${strip.clientWidth}px;height:0`;
  const padding = ownerDocument.createElement('div');
  padding.style.width = value;
  probe.append(padding);
  ownerDocument.body.append(probe);
  const width = padding.getBoundingClientRect().width;
  probe.remove();
  return width;
}

function snapStartEdge(
  strip: HTMLElement,
  bounds: DOMRect,
  style: CSSStyleDeclaration,
): number {
  const left = bounds.left + strip.clientLeft;
  const padding = scrollPaddingPixels(
    strip,
    style.scrollPaddingInlineStart ?? '',
  );
  return style.direction === 'rtl'
    ? left + strip.clientWidth - padding
    : left + padding;
}

function scrollportBounds(strip: HTMLElement) {
  const left = strip.getBoundingClientRect().left + strip.clientLeft;
  return { left, right: left + strip.clientWidth };
}

function snapEndEdge(
  strip: HTMLElement,
  style: CSSStyleDeclaration,
  left: number,
  right: number,
): number {
  const padding = scrollPaddingPixels(
    strip,
    style.scrollPaddingInlineEnd ?? '',
  );
  return style.direction === 'rtl' ? left + padding : right - padding;
}

function keepsContentWidth(strip: HTMLElement): boolean {
  return strip.parentElement?.dataset.allocation === 'content';
}

function clippedTab(
  tab: HTMLElement,
  left: number,
  right: number,
  panWidth?: number,
): boolean {
  const box = tab.getBoundingClientRect();
  // An overwide content tab keeps painting its visible portion. There is no
  // position in which it could satisfy the whole-tab visibility rule.
  if (panWidth !== undefined && box.width > panWidth + 0.5)
    return box.right <= left + 0.5 || box.left >= right - 0.5;
  return box.left < left - 0.5 || box.right > right + 0.5;
}

const TAB_ITEMS = ':scope > .kui-tab-bar-item';
const CLIPPED_TAB = 'data-tab-clipped';
const PRIORITIZE_SELECTED_TAB = 'data-prioritize-selected-tab';

function prioritizedLastTab(strip: HTMLElement): Element | null {
  const last = strip.lastElementChild;
  return strip.hasAttribute(PRIORITIZE_SELECTED_TAB) &&
    last?.matches('.kui-tab-bar-item[data-selected="true"]')
    ? last
    : null;
}

function paintWholeTabs(strip: HTMLElement): void {
  const { left, right } = scrollportBounds(strip);
  let panWidth: number | undefined;
  if (keepsContentWidth(strip)) {
    const style = strip.ownerDocument.defaultView!.getComputedStyle(strip);
    panWidth = Math.abs(
      snapStartEdge(strip, strip.getBoundingClientRect(), style) -
        snapEndEdge(strip, style, left, right),
    );
  }
  const tabs = [...strip.querySelectorAll<HTMLElement>(TAB_ITEMS)];
  const clipped = tabs.map((tab) => clippedTab(tab, left, right, panWidth));
  tabs.forEach((tab, index) =>
    tab.toggleAttribute(CLIPPED_TAB, clipped[index]),
  );
}

function clearClippedTabs(strip: HTMLElement): void {
  strip
    .querySelectorAll(`${TAB_ITEMS}[${CLIPPED_TAB}]`)
    .forEach((tab) => tab.removeAttribute(CLIPPED_TAB));
}

function reveal(tab: HTMLElement | null | undefined, stripOnly = false): void {
  if (!tab) return;
  const strip = tab.closest<HTMLElement>(TAB_LIST);
  if (strip && prioritizedLastTab(strip) === tabRoot(tab)) {
    revealInStrip(tab);
    return;
  }
  if (
    !strip ||
    (!stripOnly &&
      strip.dataset.snapTabs !== 'true' &&
      !strip.hasAttribute('data-whole-tabs') &&
      !keepsContentWidth(strip))
  ) {
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const { left, right } = scrollportBounds(strip);
  if (clippedTab(tabRoot(tab) ?? tab, left, right)) revealInStrip(tab);
  if (strip.hasAttribute('data-whole-tabs')) paintWholeTabs(strip);
}

/**
 * Scroll a tab's own strip to show the tab, aligning an overwide tab at its
 * logical start. Used for controlled selection changes. Unlike `scrollIntoView`, it never
 * scrolls the page to a bar that is out of view.
 */
function revealInStrip(tab: HTMLElement): void {
  const strip = tab.closest<HTMLElement>('[data-kui-tab-list]');
  if (!strip || strip.scrollWidth <= strip.clientWidth) return;
  const bounds = strip.getBoundingClientRect();
  const style = strip.ownerDocument.defaultView!.getComputedStyle(strip);
  const snap = strip.dataset.snapTabs === 'true';
  const contentSized = keepsContentWidth(strip);
  const box = (
    snap || contentSized ? (tabRoot(tab) ?? tab) : tab
  ).getBoundingClientRect();
  const rtl = style.direction === 'rtl';
  if (snap || (contentSized && box.width > strip.clientWidth + 0.5)) {
    if (prioritizedLastTab(strip) === tabRoot(tab)) {
      strip.scrollLeft = rtl ? -strip.scrollWidth : strip.scrollWidth;
    } else {
      const { left, right } = scrollportBounds(strip);
      const edge = snap
        ? snapStartEdge(strip, bounds, style)
        : rtl
          ? right
          : left;
      strip.scrollLeft += (rtl ? box.right : box.left) - edge;
    }
    if (strip.hasAttribute('data-whole-tabs')) paintWholeTabs(strip);
    return;
  }
  // Measure against the padded scrollport, not the border box (KF-6YXHHD: a
  // revealed tab stopped under the strip's border with its padding scrolled
  // away). The padding scrolls with the content, so the first and last tabs
  // land at the scroll range's ends.
  const port = scrollportBounds(strip);
  const left = port.left + (Number.parseFloat(style.paddingLeft) || 0);
  const right = port.right - (Number.parseFloat(style.paddingRight) || 0);
  if (rtl) {
    if (box.right > right) strip.scrollLeft += box.right - right;
    else if (box.left < left)
      strip.scrollLeft -= Math.min(left - box.left, right - box.right);
    return;
  }
  if (box.left < left) strip.scrollLeft -= left - box.left;
  else if (box.right > right)
    strip.scrollLeft += Math.min(box.right - right, box.left - left);
}

const TAB_BAR = '[data-component="tab-bar"]';
const TAB_LIST = '[data-kui-tab-list]';

/**
 * Give a tab button its full label as a `title` while either visible line
 * is ellipsized. Icon-only tabs skip the title.
 */
function syncTruncatedTitle(
  view: Window,
  button: HTMLElement,
  name: HTMLElement,
) {
  // A start- or middle-truncated tab names itself with aria-label, since its
  // visible name carries direction marks or split parts.
  const fullName =
    button.getAttribute('aria-label') ?? name.textContent?.trim() ?? '';
  const detail = button.getAttribute('aria-description');
  const full = detail ? `${fullName}\n${detail}` : fullName;
  // A middle-truncated name ellipsizes its head, not the name box itself.
  const clipped = (box: HTMLElement | null) =>
    box !== null && box.scrollWidth > box.clientWidth;
  const truncated =
    fullName !== '' &&
    (clipped(name) ||
      clipped(
        name.querySelector<HTMLElement>('.kui-tab-bar-item__name-head'),
      ) ||
      clipped(
        button.querySelector<HTMLElement>(
          '.kui-tab-bar-item__description-text',
        ),
      )) &&
    view.getComputedStyle(name).position !== 'absolute';
  if (truncated) {
    if (button.getAttribute('title') !== full)
      button.setAttribute('title', full);
  } else if (button.getAttribute('title') === full)
    button.removeAttribute('title');
}

/** `node` itself when it matches `selector`, plus its matching descendants. */
function selfAndBelow<T extends Element>(node: Node, selector: string): T[] {
  if (!(node instanceof Element)) return [];
  const found = [...node.querySelectorAll<T>(selector)];
  if (node.matches(selector)) found.unshift(node as T);
  return found;
}

/**
 * The tab bars a batch of mutation records can have changed. A mutation
 * inside a bar touches that bar; an inserted subtree touches the bars it
 * brings; a `dir` change touches every bar below its element. Mutations
 * elsewhere in the root — terminal output, list morphs, streamed content —
 * touch nothing and cost one `closest` per record.
 */
function touchedBars(records: readonly MutationRecord[]) {
  const bars = new Set<TabBarRoot>();
  for (const record of records) {
    const target =
      record.target instanceof Element
        ? record.target
        : record.target.parentElement;
    const owner = target?.closest<TabBarRoot>(TAB_BAR);
    if (owner) bars.add(owner);
    else if (record.attributeName === 'dir' && target)
      for (const bar of selfAndBelow<TabBarRoot>(target, TAB_BAR))
        bars.add(bar);
    record.addedNodes.forEach((node) => {
      for (const bar of selfAndBelow<TabBarRoot>(node, TAB_BAR)) bars.add(bar);
    });
  }
  return bars;
}

const SNAP_END_EXTRA = '--kui-tab-bar-snap-end-extra';
/** Scroll travel and snap distances within this many pixels count as none. */
const SETTLE_SLOP_PX = 4;
/** Quiet period that ends a scroll in an engine without `scrollend`. */
const SETTLE_QUIET_MS = 150;

/** Wire reordering and keyboard navigation while leaving controlled state in the application. */
export function wireTabBars(
  root: HTMLElement | Document,
  { onReorder, activation = 'automatic', onFitChange }: WireTabBarsOptions,
): () => void {
  const ownerDocument = (
    root.nodeType === 9 ? (root as Document) : root.ownerDocument
  )!;
  const view = ownerDocument.defaultView!;
  const snapExtras = new WeakMap<HTMLElement, number>();
  const selectedEndPositions = new WeakMap<HTMLElement, number>();
  const snapStrips = new Set<HTMLElement>();
  const snapObserved = new Set<HTMLElement>();
  // KF-NNSAT8: the end room lives in the strip's inline style, which TabBar
  // never renders, so an application re-render's morph removes it. Watch the
  // style of each snap strip, put the room back, and return a scroll position
  // the shorter content clamped to the last position the strip reported.
  const snapScroll = new WeakMap<HTMLElement, number>();
  const styleObserver = new view.MutationObserver((records) => {
    for (const { target } of records) {
      const strip = target as HTMLElement;
      const extra = snapExtras.get(strip);
      if (!snapStrips.has(strip) || extra === undefined) continue;
      const value = `${extra}px`;
      if (strip.style.getPropertyValue(SNAP_END_EXTRA) === value) continue;
      strip.style.setProperty(SNAP_END_EXTRA, value);
      const scroll = snapScroll.get(strip);
      if (scroll !== undefined && Math.abs(strip.scrollLeft - scroll) >= 1)
        strip.scrollLeft = scroll;
    }
  });
  // KF-AR6BVR: where each snap strip last came to rest, so a settle follows
  // the direction the person scrolled instead of returning to the nearest
  // tab start behind them.
  const restingScroll = new WeakMap<HTMLElement, number>();
  const quietTimers = new Map<HTMLElement, number>();
  const settlesOnScrollEnd = Reflect.has(view, 'onscrollend');
  const onStripScroll = (event: Event) => {
    const strip = event.target as HTMLElement;
    if (!snapStrips.has(strip)) return;
    snapScroll.set(strip, strip.scrollLeft);
    if (strip.hasAttribute('data-whole-tabs')) paintWholeTabs(strip);
    if (settlesOnScrollEnd) return;
    view.clearTimeout(quietTimers.get(strip));
    quietTimers.set(
      strip,
      view.setTimeout(() => {
        quietTimers.delete(strip);
        settleStrip(strip);
      }, SETTLE_QUIET_MS),
    );
  };
  let snapFrame: number | undefined;
  const scheduleSnapSync = () => {
    if (disposed || snapFrame !== undefined) return;
    snapFrame = view.requestAnimationFrame(() => {
      snapFrame = undefined;
      if (!disposed) syncSnapInRoot();
    });
  };
  const resizeObserver = view.ResizeObserver
    ? new view.ResizeObserver((entries: ResizeObserverEntry[]) => {
        if (disposed) return;
        let snap = false;
        for (const { target } of entries) {
          if (snapObserved.has(target as HTMLElement)) snap = true;
        }
        if (snap) scheduleSnapSync();
      })
    : undefined;
  const observeSnap = (element: HTMLElement) => {
    if (snapObserved.has(element)) return;
    resizeObserver?.observe(element);
    snapObserved.add(element);
  };
  const overwideSelection = new WeakMap<HTMLElement, string>();
  const syncContentReveal = (strip: HTMLElement) => {
    if (!keepsContentWidth(strip)) {
      overwideSelection.delete(strip);
      return;
    }
    observeSnap(strip);
    const tab = strip.querySelector<HTMLElement>(
      `${TAB_ITEMS}[data-selected="true"]`,
    );
    const id = tab && tabId(tab);
    if (tab) observeSnap(tab);
    if (
      !tab ||
      !id ||
      tab.getBoundingClientRect().width <= strip.clientWidth + 0.5
    ) {
      overwideSelection.delete(strip);
      return;
    }
    // A resize can make a previously fitting selection too wide. Reveal it
    // once at that boundary, preserving subsequent intra-tab scrolling.
    if (overwideSelection.get(strip) !== id) {
      const button = tab.querySelector<HTMLElement>('[role="tab"]');
      if (button) revealInStrip(button);
      overwideSelection.set(strip, id);
    }
  };
  const syncSnap = (strip: HTMLElement) => {
    syncContentReveal(strip);
    const previousExtra = snapExtras.get(strip) ?? 0;
    if (strip.dataset.snapTabs !== 'true') {
      strip.style.removeProperty(SNAP_END_EXTRA);
      snapExtras.delete(strip);
      selectedEndPositions.delete(strip);
      clearClippedTabs(strip);
      snapStrips.delete(strip);
      return;
    }
    if (!snapStrips.has(strip)) {
      snapStrips.add(strip);
      if (!restingScroll.has(strip)) restingScroll.set(strip, strip.scrollLeft);
      styleObserver.observe(strip, {
        attributes: true,
        attributeFilter: ['style'],
      });
    }
    observeSnap(strip);
    const tabs = [...strip.querySelectorAll<HTMLElement>(TAB_ITEMS)];
    tabs.forEach(observeSnap);
    const last = tabs.at(-1);
    const bounds = strip.getBoundingClientRect();
    const style = view.getComputedStyle(strip);
    const rtl = style.direction === 'rtl';
    const endTab = prioritizedLastTab(strip);
    const baseMaximum = Math.max(
      0,
      strip.scrollWidth - strip.clientWidth - previousExtra,
    );
    let extra = 0;
    if (baseMaximum > 0 && last && !endTab) {
      const lastBox = last.getBoundingClientRect();
      const edge = snapStartEdge(strip, bounds, style);
      const desired = rtl
        ? -(strip.scrollLeft + lastBox.right - edge)
        : strip.scrollLeft + lastBox.left - edge;
      extra = Math.max(0, desired - baseMaximum);
    }
    if (Math.abs(extra - previousExtra) >= 0.5) {
      strip.style.setProperty(SNAP_END_EXTRA, `${extra}px`);
      snapExtras.set(strip, extra);
      // The room is scroll content after the last tab, so writing it never
      // resizes the strip and no ResizeObserver notification follows. A room
      // measured during layout is re-measured next frame until it holds.
      scheduleSnapSync();
    }
    if (endTab) {
      // A resize can put a previously revealed final tab beyond the nearest
      // old snap point. Keep the end pinned while it has focus or was at end.
      const end = (rtl ? -1 : 1) * (strip.scrollWidth - strip.clientWidth);
      const previous = selectedEndPositions.get(strip);
      const scrolled = snapScroll.get(strip) ?? strip.scrollLeft;
      if (
        previous !== undefined &&
        end !== previous &&
        (endTab.contains(ownerDocument.activeElement) ||
          Math.abs(scrolled - previous) <= 1)
      )
        strip.scrollLeft = end;
      selectedEndPositions.set(strip, end);
    } else selectedEndPositions.delete(strip);
    if (strip.hasAttribute('data-whole-tabs')) paintWholeTabs(strip);
    else clearClippedTabs(strip);
  };
  /** Release observers and inline geometry of strips that left the root. */
  const releaseDetached = () => {
    for (const element of snapObserved)
      if (!root.contains(element)) {
        resizeObserver?.unobserve(element);
        snapObserved.delete(element);
      }
    for (const strip of snapStrips)
      if (!root.contains(strip)) {
        strip.style.removeProperty(SNAP_END_EXTRA);
        clearClippedTabs(strip);
        selectedEndPositions.delete(strip);
        snapStrips.delete(strip);
      }
  };
  const syncSnapInRoot = () => {
    releaseDetached();
    root.querySelectorAll<HTMLElement>(TAB_LIST).forEach(syncSnap);
  };
  // KF-AR6BVR: the wiring, not CSS scroll snapping, settles a snap strip once
  // a scroll ends. Native mandatory snapping re-targets the nearest snap
  // point when a gesture ends, so a partial trackpad scroll toward the next
  // tab returned to the previous one, and WebKit's momentum fought the snap.
  // The strip now scrolls freely and then glides to a whole-tab start in the
  // direction of travel; a scroll that barely moved, or that already ends
  // near a tab start, settles on the nearest one.
  const settleStrip = (strip: HTMLElement) => {
    const origin = restingScroll.get(strip) ?? strip.scrollLeft;
    restingScroll.set(strip, strip.scrollLeft);
    if (Math.abs(strip.scrollLeft) < 0.5) return;
    const peers = [...strip.querySelectorAll<HTMLElement>(TAB_ITEMS)];
    if (!peers.length) return;
    const bounds = strip.getBoundingClientRect();
    const style = view.getComputedStyle(strip);
    const rtl = style.direction === 'rtl';
    const edge = snapStartEdge(strip, bounds, style);
    const endTab = prioritizedLastTab(strip);
    const { left, right } = scrollportBounds(strip);
    const farEdge = keepsContentWidth(strip)
      ? snapEndEdge(strip, style, left, right)
      : undefined;
    const distances = peers.map((peer) => {
      if (peer === endTab)
        return (
          (rtl ? -1 : 1) * (strip.scrollWidth - strip.clientWidth) -
          strip.scrollLeft
        );
      const box = peer.getBoundingClientRect();
      const start = (rtl ? box.right : box.left) - edge;
      if (farEdge === undefined || box.width <= Math.abs(farEdge - edge) + 0.5)
        return start;
      // An oversized tab supplies a snap range from its start to its end.
      // Keep positions within that range, including user access to its close.
      const end = (rtl ? box.left : box.right) - farEdge;
      const min = Math.min(start, end);
      return min > 0 ? min : Math.min(0, Math.max(start, end));
    });
    const nearer = (best: number, distance: number) =>
      Math.abs(distance) < Math.abs(best) ? distance : best;
    const closest = distances.reduce(nearer);
    if (Math.abs(closest) <= 0.5) return;
    const travel = strip.scrollLeft - origin;
    let target = closest;
    if (
      Math.abs(travel) > SETTLE_SLOP_PX &&
      Math.abs(closest) > SETTLE_SLOP_PX
    ) {
      const ahead = distances.filter((distance) => distance * travel > 0);
      if (ahead.length) target = ahead.reduce(nearer);
    }
    restingScroll.set(strip, strip.scrollLeft + target);
    const reduceMotion = view.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    strip.scrollBy({
      left: target,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  };
  const onStripScrollEnd = (event: Event) => {
    const strip = event.target;
    if (
      strip instanceof HTMLElement &&
      strip.matches('[data-kui-tab-list][data-snap-tabs="true"]')
    )
      settleStrip(strip);
  };
  let autoScroll:
    | {
        strip: HTMLElement;
        velocity: number;
        frame: number | undefined;
        previousTime: number | undefined;
      }
    | undefined;
  const stopAutoScroll = () => {
    if (!autoScroll) return;
    if (autoScroll.frame !== undefined)
      view.cancelAnimationFrame(autoScroll.frame);
    delete autoScroll.strip.dataset.tabAutoscroll;
    autoScroll = undefined;
  };
  const runAutoScroll = (time: number) => {
    const current = autoScroll;
    if (!current) return;
    current.frame = undefined;
    const elapsed =
      current.previousTime === undefined
        ? 1000 / 60
        : Math.min(40, Math.max(1, time - current.previousTime));
    current.previousTime = time;
    const maximum = Math.max(
      0,
      current.strip.scrollWidth - current.strip.clientWidth,
    );
    const previous = current.strip.scrollLeft;
    current.strip.scrollLeft = Math.max(
      0,
      Math.min(maximum, previous + (current.velocity * elapsed) / 1000),
    );
    if (current.strip.scrollLeft === previous) {
      stopAutoScroll();
      return;
    }
    current.frame = view.requestAnimationFrame(runAutoScroll);
  };
  const updateAutoScroll = (event: DragEvent, strip: HTMLElement) => {
    if (strip.scrollWidth <= strip.clientWidth) {
      stopAutoScroll();
      return;
    }
    const bounds = strip.getBoundingClientRect();
    const edge = Math.min(AUTO_SCROLL_EDGE_PX, bounds.width / 3);
    const startDistance = event.clientX - bounds.left;
    const endDistance = bounds.right - event.clientX;
    let direction = 0;
    let strength = 0;
    if (startDistance >= 0 && startDistance < edge) {
      direction = -1;
      strength = 1 - startDistance / edge;
    } else if (endDistance >= 0 && endDistance < edge) {
      direction = 1;
      strength = 1 - endDistance / edge;
    }
    if (direction === 0) {
      stopAutoScroll();
      return;
    }
    const maximum = Math.max(0, strip.scrollWidth - strip.clientWidth);
    if (
      (direction < 0 && strip.scrollLeft <= 0) ||
      (direction > 0 && strip.scrollLeft >= maximum)
    ) {
      stopAutoScroll();
      return;
    }
    const speed =
      AUTO_SCROLL_MIN_PX_PER_SECOND +
      (AUTO_SCROLL_MAX_PX_PER_SECOND - AUTO_SCROLL_MIN_PX_PER_SECOND) *
        strength *
        strength;
    if (autoScroll?.strip !== strip) stopAutoScroll();
    autoScroll ??= {
      strip,
      velocity: 0,
      frame: undefined,
      previousTime: undefined,
    };
    autoScroll.velocity = direction * speed;
    strip.dataset.tabAutoscroll = direction < 0 ? 'start' : 'end';
    autoScroll.frame ??= view.requestAnimationFrame(runAutoScroll);
  };
  let dragged: { barId: string; tabId: string; tab: TabRoot } | undefined;
  const clearDropPositions = () =>
    root
      .querySelectorAll<HTMLElement>('[data-tab-drop-position]')
      .forEach((tab) => delete tab.dataset.tabDropPosition);
  const clear = () => {
    stopAutoScroll();
    dragged = undefined;
    root
      .querySelectorAll<HTMLElement>(
        '[data-tab-dragging], [data-tab-drop-position]',
      )
      .forEach((tab) => {
        delete tab.dataset.tabDragging;
        delete tab.dataset.tabDropPosition;
      });
  };
  let disposed = false;
  const afterControlledRender = (sourceBarId: string, sourceTabId: string) =>
    globalThis.queueMicrotask(() => {
      if (disposed) return;
      const tab = [
        ...root.querySelectorAll<TabRoot>('[data-component="tab-bar-item"]'),
      ].find((candidate) => {
        const candidateBar = tabBar(candidate);
        return (
          tabId(candidate) === sourceTabId &&
          candidateBar !== undefined &&
          barId(candidateBar) === sourceBarId
        );
      });
      const button = tab?.querySelector<HTMLButtonElement>('[role="tab"]');
      if (button && !button.disabled) {
        button.focus();
        reveal(button);
      }
    });

  const onDragStart = (event: Event) => {
    // KF-XJPZJ3: a new drag ends any previous one whose dragend was lost.
    clear();
    const dragEvent = event as DragEvent;
    const tab = tabRoot(event.target);
    const bar = tab && tabBar(tab);
    const sourceId = tab && tabId(tab);
    const sourceBarId = bar && barId(bar);
    if (
      !tab ||
      !tabEnabled(tab) ||
      tab.getAttribute('draggable') !== 'true' ||
      !sourceId ||
      !sourceBarId
    )
      return;
    dragged = { barId: sourceBarId, tabId: sourceId, tab };
    tab.dataset.tabDragging = 'true';
    // KF-XJPZJ3: dragend fires on the source node. A controlled re-render
    // that replaces the dragged tab detaches it, so the event never bubbles
    // to `root`; listening on the source itself still ends the drag.
    tab.addEventListener(
      'dragend',
      () => {
        if (dragged?.tab === tab) clear();
      },
      { once: true },
    );
    if (dragEvent.dataTransfer) {
      dragEvent.dataTransfer.effectAllowed = 'move';
      dragEvent.dataTransfer.setData(
        'application/x-kerf-tab',
        `${sourceBarId}:${sourceId}`,
      );
    }
  };
  const onDragOver = (event: Event) => {
    const dragEvent = event as DragEvent;
    const tab = tabRoot(event.target);
    const bar =
      event.target instanceof Element
        ? (event.target.closest<TabBarRoot>('[data-component="tab-bar"]') ??
          undefined)
        : undefined;
    const targetId = tab && tabId(tab);
    const targetBarId = bar && barId(bar);
    if (!dragged || !bar || targetBarId !== dragged.barId) {
      stopAutoScroll();
      clearDropPositions();
      return;
    }
    dragEvent.preventDefault();
    const strip = bar.querySelector<HTMLElement>('[data-kui-tab-list]');
    if (strip) updateAutoScroll(dragEvent, strip);
    else stopAutoScroll();
    clearDropPositions();
    if (!tab || !tabEnabled(tab) || !targetId || targetId === dragged.tabId)
      return;
    tab.dataset.tabDropPosition = positionFor(dragEvent, tab);
    if (dragEvent.dataTransfer) dragEvent.dataTransfer.dropEffect = 'move';
  };
  const onDrop = (event: Event) => {
    const dragEvent = event as DragEvent;
    const tab = tabRoot(event.target);
    const bar = tab && tabBar(tab);
    const targetId = tab && tabId(tab);
    const targetBarId = bar && barId(bar);
    if (
      !dragged ||
      !dragged.tab.isConnected ||
      !tabEnabled(dragged.tab) ||
      !tab ||
      !tabEnabled(tab) ||
      !targetId ||
      targetId === dragged.tabId ||
      targetBarId !== dragged.barId
    ) {
      clear();
      return;
    }
    dragEvent.preventDefault();
    const change: TabReorder = {
      barId: dragged.barId,
      sourceId: dragged.tabId,
      targetId,
      position: positionFor(dragEvent, tab),
      source: 'pointer',
    };
    clear();
    onReorder(change);
    afterControlledRender(change.barId, change.sourceId);
  };
  const onKeyDown = (event: Event) => {
    const keyboardEvent = event as KeyboardEvent;
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('[role="tab"]')
        : null;
    const tab = button && tabRoot(button);
    const bar = tab && tabBar(tab);
    if (!button || button.disabled || !tab || !bar) return;
    if (keyboardEvent.key === 'Delete' || keyboardEvent.key === 'Backspace') {
      const close = tab.querySelector<HTMLButtonElement>(
        '.kui-tab-bar-item__close',
      );
      if (!close) return;
      keyboardEvent.preventDefault();
      if (!close.disabled) close.click();
      return;
    }
    const tabs = tabsIn(bar);
    const current = tabs.indexOf(button);
    if (current < 0) return;
    if (
      keyboardEvent.altKey &&
      keyboardEvent.shiftKey &&
      (keyboardEvent.key === 'ArrowLeft' || keyboardEvent.key === 'ArrowRight')
    ) {
      const target =
        tabs[current + (keyboardEvent.key === 'ArrowLeft' ? -1 : 1)];
      const sourceId = tabId(tab);
      const targetRoot = target && tabRoot(target);
      const targetId = targetRoot && tabId(targetRoot);
      const sourceBarId = barId(bar);
      if (
        !target ||
        !sourceId ||
        !targetId ||
        !sourceBarId ||
        tab.getAttribute('draggable') !== 'true'
      )
        return;
      keyboardEvent.preventDefault();
      onReorder({
        barId: sourceBarId,
        sourceId,
        targetId,
        position: keyboardEvent.key === 'ArrowLeft' ? 'before' : 'after',
        source: 'keyboard',
      });
      afterControlledRender(sourceBarId, sourceId);
      return;
    }
    let next: number | undefined;
    if (keyboardEvent.key === 'ArrowRight') next = (current + 1) % tabs.length;
    else if (keyboardEvent.key === 'ArrowLeft')
      next = (current - 1 + tabs.length) % tabs.length;
    else if (keyboardEvent.key === 'Home') next = 0;
    else if (keyboardEvent.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;
    keyboardEvent.preventDefault();
    // A per-bar data-tab-activation attribute overrides the wireTabBars option.
    const perBar = bar.dataset.tabActivation;
    const mode: TabActivation =
      perBar === 'manual' || perBar === 'automatic' ? perBar : activation;
    const target = tabs[next]!;
    // In whole-tab mode, reveal before native focus can scroll just enough
    // to fit the button and snap the strip to a different tab.
    if (target.closest(TAB_LIST)!.hasAttribute('data-whole-tabs'))
      reveal(target);
    target.focus();
    // Manual activation moves roving focus only; the user selects with Enter / Space
    // (native on the tab <button>) or click. Automatic also selects the focused tab.
    if (mode === 'automatic') {
      target.click();
      // Activation can synchronously replace the controlled strip. Resolve the
      // logical tab again after rendering instead of leaving focus on a dead node.
      if (!target.isConnected)
        afterControlledRender(
          bar.dataset.tabBarId!,
          tabRoot(target)!.dataset.tabId!,
        );
    }
    reveal(target);
  };
  let pressedTab: Element | undefined;
  let mouseFocusTimer: number | undefined;
  const onMouseDown = (event: MouseEvent) => {
    // The primary and context-menu buttons both focus the tab on press (a
    // macOS ctrl-click is button 0). A right press that scrolled the tab would
    // send `contextmenu` to the strip instead of the tab (KF-A0JF2K).
    if (
      (event.button !== 0 && event.button !== 2) ||
      !(event.target instanceof Element)
    )
      return;
    const tab = event.target.closest('[role="tab"]');
    if (tab?.closest<HTMLElement>(TAB_LIST)?.dataset.snapTabs !== 'true')
      return;
    // The native mousedown action focuses the button before mouseup. Scrolling
    // it then can move the click target. Only suppress this press's focus.
    pressedTab = tab;
    view.clearTimeout(mouseFocusTimer);
    mouseFocusTimer = view.setTimeout(() => {
      pressedTab = undefined;
      mouseFocusTimer = undefined;
    }, 0);
  };
  const onFocusIn = (event: Event) => {
    const tab =
      event.target instanceof HTMLElement &&
      event.target.matches('[role="tab"]')
        ? event.target
        : undefined;
    if (tab && tab === pressedTab) {
      pressedTab = undefined;
      return;
    }
    const strip = tab?.closest<HTMLElement>(TAB_LIST);
    // Focus can arrive before the resize observer updates the strip's snap
    // room. Make the focused tab's snap position reachable before scrolling.
    if (strip?.dataset.snapTabs === 'true') syncSnap(strip);
    reveal(tab);
  };

  // The pointer reaching a tab checks for any clipped label line, including
  // after a re-render or resize.
  const onPointerOver = (event: Event) => {
    const tab = tabRoot(event.target);
    const button = tab?.querySelector<HTMLElement>('[role="tab"]');
    const name = tab?.querySelector<HTMLElement>('.kui-tab-bar-item__name');
    if (!tab || !button || !name) return;
    syncTruncatedTitle(view, button, name);
  };
  root.addEventListener('pointerover', onPointerOver);
  root.addEventListener('dragstart', onDragStart);
  root.addEventListener('dragover', onDragOver);
  root.addEventListener('drop', onDrop);
  root.addEventListener('dragend', clear);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('mousedown', onMouseDown as EventListener, true);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('scrollend', onStripScrollEnd, true);
  root.addEventListener('scroll', onStripScroll, true);
  syncSnapInRoot();
  const fit = onFitChange && trackTabBarFit(view, root, onFitChange);
  const initialBars = root.querySelectorAll<HTMLElement>(TAB_BAR);
  fit?.update(initialBars);

  // A fresh bar or a strip that had no selection both start with no previous
  // id. Unchanged selections leave the user's scroll position alone.
  const selectedIds = new WeakMap<TabBarRoot, string>();
  const changedSelection = (bar: TabBarRoot): HTMLElement | undefined => {
    const button = bar.querySelector<HTMLElement>(
      `:scope > ${TAB_LIST} > .kui-tab-bar-item > [role="tab"][aria-selected="true"]`,
    );
    const id = button?.dataset.tabId;
    if (!id) {
      selectedIds.delete(bar);
      return;
    }
    const previous = selectedIds.get(bar);
    selectedIds.set(bar, id);
    return previous === id ? undefined : button;
  };
  for (const bar of initialBars) reveal(changedSelection(bar), true);
  // Only the bars the records touched are re-measured: this observer watches
  // the whole application root, so most of its batches are unrelated content.
  const selectionObserver = new view.MutationObserver((records) => {
    if (disposed) return;
    // A removal anywhere may have taken a strip with it; releasing walks only
    // the few strips and tabs this wiring tracks.
    if (records.some((record) => record.removedNodes.length)) {
      releaseDetached();
      fit?.release();
    }
    const bars = touchedBars(records);
    if (!bars.size) return;
    fit?.update(bars);
    const strips = [...bars].flatMap((bar) =>
      selfAndBelow<HTMLElement>(bar, TAB_LIST),
    );
    strips.forEach(syncSnap);
    for (const bar of bars) {
      const button = changedSelection(bar);
      if (!button) continue;
      const strip = button.closest<HTMLElement>(TAB_LIST)!;
      // Native focus can settle at the prior snap point and leave the
      // selected tab clipped. Align changed snap selections explicitly.
      if (
        ownerDocument.activeElement !== button ||
        strip.dataset.snapTabs === 'true' ||
        keepsContentWidth(strip)
      )
        revealInStrip(button);
    }
  });
  selectionObserver.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    // `data-tab-bar-id`: a morph that renames a bar re-reports its fit.
    attributeFilter: [
      'aria-selected',
      'data-selected',
      'data-kui-tab-name',
      'data-allocation',
      'dir',
      'data-snap-tabs',
      'data-whole-tabs',
      PRIORITIZE_SELECTED_TAB,
      CLIPPED_TAB,
      'data-tab-bar-id',
    ],
  });

  return () => {
    disposed = true;
    if (snapFrame !== undefined) view.cancelAnimationFrame(snapFrame);
    selectionObserver.disconnect();
    styleObserver.disconnect();
    resizeObserver?.disconnect();
    fit?.dispose();
    for (const strip of snapStrips) {
      strip.style.removeProperty(SNAP_END_EXTRA);
      clearClippedTabs(strip);
    }
    snapStrips.clear();
    snapObserved.clear();
    clear();
    root.removeEventListener('pointerover', onPointerOver);
    root.removeEventListener('dragstart', onDragStart);
    root.removeEventListener('dragover', onDragOver);
    root.removeEventListener('drop', onDrop);
    root.removeEventListener('dragend', clear);
    root.removeEventListener('keydown', onKeyDown);
    root.removeEventListener('mousedown', onMouseDown as EventListener, true);
    view.clearTimeout(mouseFocusTimer);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('scrollend', onStripScrollEnd, true);
    root.removeEventListener('scroll', onStripScroll, true);
    for (const timer of quietTimers.values()) view.clearTimeout(timer);
    quietTimers.clear();
  };
}
