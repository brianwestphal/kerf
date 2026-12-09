import { afterEach, describe, expect, it, vi } from 'vitest';

interface Middleware {
  name: string;
  options?: unknown;
  fn: (state: {
    x: number;
    y: number;
    placement: string;
  }) => { x?: number; y?: number } | Promise<unknown>;
}

const calls = vi.hoisted(() => ({
  compute: [] as {
    anchor: unknown;
    options: { placement: string; strategy: string; middleware: Middleware[] };
  }[],
  auto: [] as unknown[][],
}));

vi.mock('@floating-ui/dom', () => ({
  computePosition: (
    anchor: unknown,
    _popup: HTMLElement,
    options: { placement: string; strategy: string; middleware: Middleware[] },
  ) => {
    calls.compute.push({ anchor, options });
    return Promise.resolve({
      x: 12,
      y: 34,
      placement: `${options.placement}-used`,
    });
  },
  autoUpdate: (...args: unknown[]) => {
    calls.auto.push(args);
    return () => undefined;
  },
  flip: (options: unknown) => ({ name: 'flip', options, fn: () => ({}) }),
  shift: (options: unknown) => ({ name: 'shift', options, fn: () => ({}) }),
  size: (options: {
    apply(state: { availableHeight: number; availableWidth: number }): void;
  }) => ({
    name: 'size',
    options,
    fn: () => ({}),
  }),
}));

import {
  followAnchor,
  overflowsOnlyAtAlignedEdge,
  pointAnchor,
  POPUP_VIEWPORT_PADDING,
  positionPopup,
} from '../../src/shared/popup/position-popup.js';

afterEach(() => {
  calls.compute.length = 0;
  calls.auto.length = 0;
});

const offsetOf = () =>
  calls.compute.at(-1)!.options.middleware.find((m) => m.name === 'offset')!;

describe('positionPopup', () => {
  it('positions fixed against the anchor and records the placement used', async () => {
    const root = document.documentElement;
    Object.defineProperty(root, 'clientWidth', {
      value: 1024,
      configurable: true,
    });
    Object.defineProperty(root, 'clientHeight', {
      value: 768,
      configurable: true,
    });
    const anchor = document.createElement('button');
    const popup = document.createElement('div');
    popup.style.maxHeight = '10px';
    popup.style.setProperty('--_kui-popup-available-width', '10px');
    const done = positionPopup(anchor, popup, { placement: 'bottom-start' });
    // The earlier cap is cleared so the natural size steers the flip.
    expect(popup.style.maxHeight).toBe('');
    expect(popup.style.getPropertyValue('--_kui-popup-available-width')).toBe(
      '',
    );
    await done;
    const { anchor: used, options } = calls.compute[0]!;
    expect(used).toBe(anchor);
    expect(options.strategy).toBe('fixed');
    expect(options.placement).toBe('bottom-start');
    expect(options.middleware.map((m) => m.name)).toEqual([
      'offset',
      'flip',
      'shift',
      'size',
    ]);
    // Only the viewport bounds a top-layer popup, as a rectangle in viewport
    // coordinates (KF-GRNDW5: the document element's client rect moves up
    // as the page scrolls, which flipped and capped a scrolled page's popup).
    const boundary = { x: 0, y: 0, width: 1024, height: 768 };
    // KF-449TPE: the flip options derive from the state, so an overflow at
    // the aligned edge only is left to the shift.
    const flipOptions = options.middleware[1]!.options as (
      state: unknown,
    ) => unknown;
    const inside = {
      x: 100,
      y: 100,
      placement: 'bottom-start',
      rects: {
        reference: { x: 100, y: 60, width: 60, height: 40 },
        floating: { width: 158, height: 200 },
      },
    };
    expect(flipOptions(inside)).toEqual({
      fallbackStrategy: 'bestFit',
      padding: POPUP_VIEWPORT_PADDING,
      boundary,
      crossAxis: true,
    });
    expect(
      flipOptions({
        ...inside,
        x: 8,
        rects: {
          ...inside.rects,
          reference: { ...inside.rects.reference, x: 8 },
        },
      }),
    ).toMatchObject({ crossAxis: false });
    // The shift stays along the anchor's edge: it never moves the popup
    // across (over) its anchor.
    expect(options.middleware[2]!.options).toEqual({
      padding: POPUP_VIEWPORT_PADDING,
      boundary,
    });
    expect(popup.style.left).toBe('12px');
    expect(popup.style.top).toBe('34px');
    expect(popup.getAttribute('data-placement')).toBe('bottom-start-used');
    delete (root as { clientWidth?: number }).clientWidth;
    delete (root as { clientHeight?: number }).clientHeight;
  });

  it('caps the popup to the room its side has, never below zero', async () => {
    const popup = document.createElement('div');
    await positionPopup(document.body, popup, { placement: 'top', padding: 4 });
    const size = calls.compute[0]!.options.middleware[3]!.options as {
      padding: number;
      apply(state: { availableHeight: number; availableWidth: number }): void;
    };
    expect(size.padding).toBe(4);
    size.apply({ availableHeight: 120, availableWidth: 300 });
    expect([
      popup.style.maxHeight,
      popup.style.getPropertyValue('--_kui-popup-available-width'),
    ]).toEqual(['120px', '300px']);
    size.apply({ availableHeight: -5, availableWidth: -1 });
    expect([
      popup.style.maxHeight,
      popup.style.getPropertyValue('--_kui-popup-available-width'),
    ]).toEqual(['0px', '0px']);
  });

  it('offsets along the main axis by the gap and across it by the cross offset', async () => {
    await positionPopup(document.body, document.createElement('div'), {
      placement: 'bottom-start',
      gap: 4,
      crossOffset: -5,
    });
    const offset = offsetOf();
    expect(offset.fn({ x: 100, y: 200, placement: 'bottom-start' })).toEqual({
      x: 95,
      y: 204,
    });
    // An end alignment shifts the other way.
    expect(offset.fn({ x: 100, y: 200, placement: 'top-end' })).toEqual({
      x: 105,
      y: 196,
    });
    expect(offset.fn({ x: 100, y: 200, placement: 'right-start' })).toEqual({
      x: 104,
      y: 195,
    });
    expect(offset.fn({ x: 100, y: 200, placement: 'left-start' })).toEqual({
      x: 96,
      y: 195,
    });
    expect(offset.fn({ x: 100, y: 200, placement: 'right-end' })).toEqual({
      x: 104,
      y: 205,
    });
  });

  it('adds no offset by default', async () => {
    await positionPopup(document.body, document.createElement('div'), {
      placement: 'right-start',
    });
    expect(offsetOf().fn({ x: 1, y: 2, placement: 'right-start' })).toEqual({
      x: 1,
      y: 2,
    });
  });
});

describe('overflowsOnlyAtAlignedEdge (KF-449TPE)', () => {
  const state = (
    placement: string,
    at: number,
    ref: { x: number; y: number; width: number; height: number },
    floating = { width: 158, height: 120 },
  ) => ({
    x:
      placement.startsWith('top') || placement.startsWith('bottom')
        ? at
        : ref.x + ref.width,
    y:
      placement.startsWith('top') || placement.startsWith('bottom')
        ? ref.y + ref.height
        : at,
    placement: placement as 'bottom-start',
    rects: { reference: ref, floating },
  });
  const opener = { x: 8, y: 40, width: 211, height: 28 };

  it('leaves a start edge a few pixels inside the padding to the shift', () => {
    expect(
      overflowsOnlyAtAlignedEdge(
        state('bottom-start', 8, opener),
        1280,
        800,
        10,
      ),
    ).toBe(true);
  });

  it('leaves an end edge a few pixels inside the padding to the shift (RTL or -end)', () => {
    const ref = { x: 1100, y: 40, width: 174, height: 28 };
    expect(
      overflowsOnlyAtAlignedEdge(
        state('bottom-end', 1274 - 158, ref),
        1280,
        800,
        10,
      ),
    ).toBe(true);
  });

  it('still flips the alignment when the far edge overflows', () => {
    const ref = { x: 1200, y: 40, width: 60, height: 28 };
    expect(
      overflowsOnlyAtAlignedEdge(
        state('bottom-start', 1200, ref),
        1280,
        800,
        10,
      ),
    ).toBe(false);
  });

  it('flips when the popup fits, overflows both edges, or has no alignment', () => {
    const ref = { x: 100, y: 40, width: 60, height: 28 };
    expect(
      overflowsOnlyAtAlignedEdge(
        state('bottom-start', 100, ref),
        1280,
        800,
        10,
      ),
    ).toBe(false);
    expect(
      overflowsOnlyAtAlignedEdge(
        state('bottom-start', 4, opener, { width: 1300, height: 10 }),
        1280,
        800,
        10,
      ),
    ).toBe(false);
    expect(
      overflowsOnlyAtAlignedEdge(state('bottom', 4, opener), 1280, 800, 10),
    ).toBe(false);
  });

  it('applies along the block axis for a submenu beside its item', () => {
    const item = { x: 200, y: 6, width: 180, height: 32 };
    expect(
      overflowsOnlyAtAlignedEdge(state('right-start', 6, item), 1280, 800, 10),
    ).toBe(true);
    const low = { x: 200, y: 760, width: 180, height: 32 };
    expect(
      overflowsOnlyAtAlignedEdge(state('right-start', 760, low), 1280, 800, 10),
    ).toBe(false);
  });
});

describe('pointAnchor and followAnchor', () => {
  it('anchors at a zero-size viewport point', () => {
    expect(pointAnchor(30, 40).getBoundingClientRect()).toMatchObject({
      x: 30,
      y: 40,
      width: 0,
      height: 0,
    });
  });

  it('follows through floating-ui autoUpdate', () => {
    const anchor = document.createElement('button');
    const popup = document.createElement('div');
    const place = () => undefined;
    const stop = followAnchor(anchor, popup, place);
    expect(calls.auto[0]).toEqual([anchor, popup, place]);
    expect(typeof stop).toBe('function');
  });
});
