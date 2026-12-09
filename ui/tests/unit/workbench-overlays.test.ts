import { mount, raw, type Signal, signal } from 'kerfjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { wireWorkbench } from '../../src/components/layout/workbench/wiring/wire-workbench.js';
import {
  Workbench,
  type WorkbenchResponsiveOverlayAt,
} from '../../src/components/layout/workbench/workbench.js';

const roots: HTMLElement[] = [];
const disposers: Array<() => void> = [];

/** Whether the fake Workbench container is below the `narrow` breakpoint. */
let narrow = false;
let workbenchWidth = 1200;
const observers: FakeResizeObserver[] = [];

/** happy-dom never lays out, so the tests drive container resizes. */
class FakeResizeObserver {
  readonly targets = new Set<Element>();
  constructor(private readonly callback: ResizeObserverCallback) {
    observers.push(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
  fire(entries: ResizeObserverEntry[] = []) {
    if (this.targets.size > 0)
      this.callback(entries, this as unknown as ResizeObserver);
  }
}

function notifyResize(toNarrow: boolean) {
  narrow = toNarrow;
  for (const observer of observers) observer.fire();
}

/** Deliver a fake resize and advance its scheduled layout frame. */
function resize(toNarrow: boolean) {
  const callbacks: FrameRequestCallback[] = [];
  const request = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => callbacks.push(callback));
  try {
    notifyResize(toNarrow);
  } finally {
    request.mockRestore();
  }
  for (const callback of callbacks) callback(0);
}

const flush = () => new Promise((resolve) => globalThis.setTimeout(resolve, 0));

beforeEach(() => {
  narrow = false;
  workbenchWidth = 1200;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      return {
        width: this.matches('.kui-workbench') ? workbenchWidth : 0,
      } as DOMRect;
    },
  );
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  // The container query, modeled: a responsive panel below its breakpoint and
  // a static overlay are out of flow.
  const real = globalThis.getComputedStyle;
  vi.spyOn(globalThis, 'getComputedStyle').mockImplementation(
    (element: Element, pseudo?: string | null) => {
      const style = real(element, pseudo);
      if (
        !(element instanceof HTMLElement) ||
        !element.matches('.kui-workbench__rail, .kui-workbench__drawer')
      )
        return style;
      const overlay =
        element.dataset.presentation === 'overlay' ||
        element.dataset.responsiveOverlayActive === 'true' ||
        (narrow &&
          ['narrow', 'compact'].includes(
            element.dataset.responsiveOverlayAt ?? '',
          ));
      return new Proxy(style, {
        get: (target, property) =>
          property === 'position'
            ? overlay
              ? 'absolute'
              : 'relative'
            : Reflect.get(target, property),
      });
    },
  );
});

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  for (const root of roots.splice(0)) root.remove();
  observers.splice(0);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('compact work-area navigation wiring', () => {
  it('wires a late-mounted stack, focuses the main area on rail removal, and restores the rail state', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    const active = signal(false);
    const left = signal(false);
    const right = signal(false);
    const rightOverlay = signal(false);
    const pushed = signal(false);
    const onBack = vi.fn(() => {
      pushed.value = false;
    });
    const dispose = wireWorkbench(root, {
      id: 'studio',
      panels: {
        leftRail: { collapsed: left },
        rightRail: { collapsed: right, overlay: rightOverlay },
      },
      compactNavigation: { at: 500, active, duration: 0, onBack },
    });
    disposers.push(dispose);
    const navigationObserver = observers.at(-1)!;
    workbenchWidth = 0;
    disposers.push(
      mount(root, () =>
        Workbench({
          id: 'studio',
          label: 'Studio',
          main: raw('<button>List</button>'),
          leftRail: {
            collapsed: left.value,
            responsiveOverlayAt: 'never',
            content: raw('<button>Projects</button>'),
          },
          rightRail: {
            collapsed: right.value,
            responsiveOverlayAt: 'never',
            content: raw('<button>Inspector</button>'),
          },
          compactNavigation: {
            active: active.value,
            views: pushed.value
              ? [{ key: 'detail', content: raw('<button>Detail</button>') }]
              : [],
          },
        }),
      ),
    );
    await flush();
    workbenchWidth = 520;
    navigationObserver.fire();
    expect(active.value).toBe(false);
    root.querySelector<HTMLButtonElement>('#studio-right-rail button')!.focus();
    rightOverlay.value = true;
    workbenchWidth = 500;
    navigationObserver.fire();
    await flush();

    expect(active.value).toBe(true);
    expect(root.querySelector('#studio-right-rail')).toBeNull();
    expect(document.activeElement).toBe(
      root.querySelector('[data-workbench-main]'),
    );
    expect(rightOverlay.value).toBe(false);
    expect(left.value).toBe(true);
    pushed.value = true;
    await flush();
    root.querySelector<HTMLButtonElement>('[data-nav-back]')!.click();
    expect(onBack).toHaveBeenCalledOnce();
    expect(pushed.value).toBe(false);

    workbenchWidth = 501;
    navigationObserver.fire();
    await flush();
    expect(active.value).toBe(false);
    expect(left.value).toBe(false);
    expect(
      root.querySelector('#studio-right-rail')?.getAttribute('data-collapsed'),
    ).toBe('false');
    dispose();
    expect(navigationObserver.targets.size).toBe(0);
  });

  it('updates the named breakpoint when the root font changes and unbinds a removed Workbench', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    const active = signal(false);
    const shown = signal(true);
    disposers.push(
      mount(root, () =>
        shown.value
          ? Workbench({
              id: 'studio',
              label: 'Studio',
              main: raw('<button>List</button>'),
              compactNavigation: { active: active.value, views: [] },
            })
          : null,
      ),
    );

    const html = document.documentElement;
    const originalFontSize = html.style.fontSize;
    try {
      html.style.fontSize = '16px';
      workbenchWidth = 500;
      expect(() =>
        wireWorkbench(root, {
          id: 'studio',
          panels: {},
          compactNavigation: { active, at: 0 },
        }),
      ).toThrow(RangeError);
      const observerIndex = observers.length;
      disposers.push(
        wireWorkbench(root, {
          id: 'studio',
          panels: {},
          compactNavigation: { active },
        }),
      );
      const observer = observers[observerIndex];
      expect(active.value).toBe(false);
      html.style.fontSize = '18px';
      observer.fire();
      expect(active.value).toBe(true);
      const workbench = root.querySelector('#studio')!;
      shown.value = false;
      await flush();
      expect(observer.targets.has(workbench)).toBe(false);
      expect(observer.targets.size).toBe(1);
      observer.fire();
      expect(active.value).toBe(true);
    } finally {
      html.style.fontSize = originalFontSize;
    }
  });
});

interface StudioOptions {
  at?: WorkbenchResponsiveOverlayAt;
  rightAt?: WorkbenchResponsiveOverlayAt;
  rightPresentation?: 'inline' | 'overlay';
  render?: boolean;
  /** Render the app's toggles with `aria-controls` naming their panels. */
  controls?: boolean;
  /** Render the console with no focusable control of its own. */
  bareConsole?: boolean;
}

/** A mounted Workbench whose panels' collapsed flags are app-owned signals. */
function studio({
  at = 'narrow',
  rightAt,
  rightPresentation = 'inline',
  render = true,
  controls = false,
  bareConsole = false,
}: StudioOptions = {}) {
  const root = document.createElement('div');
  document.body.append(root);
  roots.push(root);
  const left = signal(false);
  const right = signal(true);
  const drawer = signal(false);
  const shown = signal(render);
  const rightMode = signal(rightPresentation);
  const toggle = (name: string, collapsed: boolean) =>
    `<button type="button" data-toggle="${name}"${controls && name === 'nav' ? ' aria-controls="studio-left-rail"' : ''}>${collapsed ? 'Show' : 'Hide'} ${name}</button>`;
  // A console toggle that names an element inside the drawer (and an id
  // that matches nothing), plus a disabled one that must be skipped.
  const consoleToggles = controls
    ? '<button type="button" disabled aria-controls="console-body">Off</button><button type="button" aria-controls="elsewhere console-body">Console</button>'
    : '';
  // Each panel carries its own close control, as a panel header would.
  const panelContent = (name: string) =>
    raw(
      `<div id="${name}-body"><button type="button" data-toggle="${name}">Close ${name}</button><button type="button">${name} item</button></div>`,
    );
  const stopMount = mount(root, () =>
    shown.value
      ? Workbench({
          id: 'studio',
          label: 'Studio',
          main: raw(
            `<div>${toggle('nav', left.value)}${toggle('inspector', right.value)}${consoleToggles}<button type="button" data-plain>Plain</button></div>`,
          ),
          leftRail: {
            content: panelContent('nav'),
            label: 'Navigator',
            collapsed: left.value,
            responsiveOverlayAt: at,
          },
          rightRail: {
            content: panelContent('inspector'),
            label: 'Inspector',
            collapsed: right.value,
            presentation: rightMode.value,
            responsiveOverlayAt: rightAt,
            restoreControl: raw(
              '<div><button type="button" data-restore>Show inspector</button></div>',
            ),
          },
          bottomDrawer: {
            content: bareConsole
              ? raw('<div id="console-body">Build log</div>')
              : panelContent('console'),
            label: 'Console',
            collapsed: drawer.value,
            responsiveOverlayAt: at,
          },
        })
      : raw('<p>Loading</p>'),
  );
  disposers.push(stopMount);
  // The app's own toggles, delegated on its root like a real app's.
  const onClick = (event: Event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      '[data-toggle]',
    );
    if (button?.dataset.toggle === 'nav') left.value = !left.value;
    if (button?.dataset.toggle === 'inspector') right.value = !right.value;
  };
  root.addEventListener('click', onClick);
  const panel = (selector: string) =>
    root.querySelector<HTMLElement>(`#studio ${selector}`)!;
  return {
    root,
    left,
    right,
    drawer,
    shown,
    rightMode,
    leftRail: () => panel('[data-workbench-rail="left"]'),
    rightRail: () => panel('[data-workbench-rail="right"]'),
    drawerPanel: () => panel('[data-workbench-drawer]'),
    button: (text: string) =>
      [...root.querySelectorAll<HTMLButtonElement>('button')].find(
        (button) => button.textContent === text,
      )!,
    wire: (
      options: {
        dismissOverlays?: boolean;
        exclusiveOverlays?: boolean;
        keepOpenOn?: (target: Node) => boolean;
        keepFocusedOpen?: boolean;
        leftOverlay?: Signal<boolean>;
        rightOverlay?: Signal<boolean>;
      } = {},
    ) => {
      const {
        keepOpenOn,
        keepFocusedOpen,
        leftOverlay,
        rightOverlay,
        ...wireOptions
      } = options;
      const dispose = wireWorkbench(root, {
        id: 'studio',
        panels: {
          leftRail: {
            collapsed: left,
            keepOpenOn,
            keepFocusedOpen,
            overlay: leftOverlay,
          },
          rightRail: { collapsed: right, overlay: rightOverlay },
          bottomDrawer: { collapsed: drawer },
        },
        ...wireOptions,
      });
      disposers.push(dispose);
      return dispose;
    },
  };
}

const press = (target: Element) => {
  target.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, composed: true }),
  );
  (target as HTMLElement).click();
};

const escape = (target: Element = document.body) => {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
};

describe('wireWorkbench transient overlays', () => {
  it('remeasures restore clearance on resize and keeps it outside inline styles', async () => {
    const app = studio();
    const main = app.root.querySelector<HTMLElement>('[data-workbench-main]')!;
    const control = app.root.querySelector<HTMLElement>(
      '.kui-workbench__restore button',
    )!;
    let cornerBox = new DOMRect(320, 330, 44, 44);
    Object.defineProperty(main, 'getBoundingClientRect', {
      value: () => new DOMRect(0, 0, 400, 400),
    });
    Object.defineProperty(control, 'getBoundingClientRect', {
      value: () => cornerBox,
    });
    const before = [...document.adoptedStyleSheets];
    app.wire({ dismissOverlays: false });
    const observer = observers.at(-1)!;
    const notify = () => {
      const size = [
        { inlineSize: cornerBox.width, blockSize: cornerBox.height },
      ];
      observer.fire([
        {
          target: control,
          contentRect: cornerBox,
          borderBoxSize: size,
          contentBoxSize: size,
          devicePixelContentBoxSize: size,
        },
      ]);
    };
    const property = '--_kui-workbench-restore-block-end';
    const clearance = () => {
      const sheet = document.adoptedStyleSheets.find(
        (candidate) => !before.includes(candidate),
      );
      const rule = sheet?.cssRules[0] as CSSStyleRule | undefined;
      return rule?.style.getPropertyValue(property) ?? '';
    };
    expect(clearance()).toBe('70px');

    cornerBox = new DOMRect(320, 300, 44, 74);
    notify();
    expect(clearance()).toBe('70px');
    await expect.poll(clearance).toBe('100px');

    main.setAttribute('style', 'color: red');
    main.removeAttribute('style');
    expect(clearance()).toBe('100px');

    cornerBox = new DOMRect(320, 360, 44, 40);
    app.root.style.direction = 'rtl';
    await expect.poll(clearance).toBe('40px');

    cornerBox = new DOMRect(410, 360, 44, 40);
    notify();
    await expect.poll(clearance).toBe('');

    cornerBox = new DOMRect(320, 360, 44, 40);
    notify();
    await expect.poll(clearance).toBe('40px');
  });

  it('keeps the named CSS breakpoint resize path synchronous', () => {
    const app = studio();
    app.wire();
    const request = vi.spyOn(window, 'requestAnimationFrame');

    notifyResize(true);
    expect(app.left.value).toBe(true);
    expect(request).not.toHaveBeenCalled();

    notifyResize(false);
    expect(app.left.value).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });

  it('coalesces resize writes and cancels the pending frame on disposal', () => {
    const app = studio({ at: 1024 });
    const dispose = app.wire();
    const callbacks: FrameRequestCallback[] = [];
    const request = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => callbacks.push(callback));
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');

    workbenchWidth = 1000;
    notifyResize(true);
    workbenchWidth = 1010;
    notifyResize(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(app.left.value).toBe(false);
    callbacks[0]!(0);
    expect(app.left.value).toBe(true);

    workbenchWidth = 1200;
    notifyResize(false);
    expect(request).toHaveBeenCalledTimes(2);
    expect(app.left.value).toBe(true);
    dispose();
    expect(cancel).toHaveBeenCalledWith(2);
    expect(app.left.value).toBe(false);
    expect(app.leftRail().dataset.responsiveOverlayActive).toBeUndefined();
  });

  it('uses an app pixel threshold for presentation and inline-state crossings', async () => {
    const app = studio({ at: 1024 });
    const workbench = () =>
      app.root.querySelector<HTMLElement>('.kui-workbench')!;
    const markers = () => workbench().dataset.numericOverlays?.split(' ') ?? [];
    app.wire();
    expect(app.leftRail().dataset.responsiveOverlayAt).toBe('1024');
    expect(app.leftRail().dataset.responsiveOverlayActive).toBeUndefined();
    expect(app.left.value).toBe(false);

    workbenchWidth = 1024;
    expect(
      app.root.querySelector('.kui-workbench')?.getBoundingClientRect().width,
    ).toBe(1024);
    resize(false);
    await flush();
    expect(app.left.value).toBe(true);
    expect(app.leftRail().dataset.responsiveOverlayActive).toBe('true');
    expect(app.drawerPanel().dataset.responsiveOverlayActive).toBe('true');
    expect(markers()).toContain('left');
    expect(markers()).toContain('drawer');
    expect(markers()).not.toContain('open');
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(true);

    // Leaving before opening also removes the live marker from the panel.
    workbenchWidth = 1025;
    resize(false);
    expect(app.leftRail().dataset.responsiveOverlayActive).toBeUndefined();
    expect(markers()).not.toContain('left');
    expect(markers()).not.toContain('drawer');
    expect(app.left.value).toBe(false);
    workbenchWidth = 1024;
    resize(false);
    await flush();
    expect(app.leftRail().dataset.responsiveOverlayActive).toBe('true');

    app.left.value = false;
    await flush();
    expect(markers()).toContain('open');
    expect(markers()).toContain('rail-open');
    workbenchWidth = 1025;
    resize(false);
    await flush();
    expect(app.leftRail().dataset.responsiveOverlayActive).toBeUndefined();
    expect(app.left.value).toBe(false);
    expect(app.drawer.value).toBe(false);
    expect(markers()).not.toContain('open');
  });
  it('does not measure layout for a Workbench without a numeric breakpoint', async () => {
    const app = studio({ at: 'never' });
    const measure = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
    app.wire();
    const workbench = app.root.querySelector<HTMLElement>('.kui-workbench')!;
    workbench.dataset.numericOverlays = 'stale';
    measure.mockClear();

    app.leftRail().dataset.presentation = 'inline';
    await flush();
    expect(measure).not.toHaveBeenCalled();
    expect(workbench.dataset.numericOverlays).toBeUndefined();
  });
  it('tracks a numeric right rail and an open numeric drawer independently', async () => {
    const app = studio({ at: 1024, rightAt: 1024 });
    const markers = () =>
      app.root.querySelector<HTMLElement>('.kui-workbench')!.dataset
        .numericOverlays ?? '';
    app.wire();
    workbenchWidth = 1024;
    resize(false);
    await flush();
    expect(markers()).toContain('right');
    expect(markers()).toContain('drawer');

    app.drawer.value = false;
    await flush();
    expect(markers()).toContain('open');
    expect(markers()).not.toContain('rail-open');

    app.right.value = false;
    await flush();
    expect(markers()).toContain('rail-open');
  });
  it('collapses responsive overlays when the breakpoint applies and restores them when it stops', () => {
    const app = studio();
    narrow = true;
    app.wire();
    // Wire-up on a narrow container: both responsive panels start collapsed.
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(true);
    expect(app.leftRail().dataset.collapsed).toBe('true');
    // The presentation change skips the collapse motion and leaves no style.
    expect(
      app
        .leftRail()
        .querySelector('.kui-workbench__panel-content')!
        .getAttribute('style'),
    ).toBeNull();
    // The static right rail is the app's to present.
    expect(app.right.value).toBe(true);

    // The user opens the navigator overlay; a crossing to wide restores the
    // inline states remembered at entry, not the overlay's state.
    app.left.value = false;
    app.drawer.value = false;
    app.drawer.value = true;
    resize(false);
    expect(app.left.value).toBe(false);
    expect(app.drawer.value).toBe(false);

    // Collapsed inline, then a crossing to narrow and back: still collapsed.
    app.left.value = true;
    resize(true);
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(true);
    app.left.value = false;
    resize(false);
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(false);

    // Repeated resizes on one side of the breakpoint change nothing.
    resize(false);
    expect(app.left.value).toBe(true);
    app.left.value = false;
    resize(true);
    resize(true);
    expect(app.left.value).toBe(true);
  });

  it('hands the remembered inline state back on disposal', () => {
    const app = studio();
    narrow = true;
    const dispose = app.wire();
    expect(app.left.value).toBe(true);
    dispose();
    expect(app.left.value).toBe(false);
    expect(app.drawer.value).toBe(false);
    // Nothing is wired afterwards.
    app.left.value = false;
    resize(true);
    escape();
    expect(app.left.value).toBe(false);
  });

  it('picks up a Workbench that renders after wire-up and an app presentation change', async () => {
    const app = studio({ render: false });
    narrow = true;
    app.wire();
    app.shown.value = true;
    await flush();
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(true);

    // A static overlay the app switches in is left alone; switching back to a
    // responsive-only inline panel is observed through its attributes.
    app.rightMode.value = 'overlay';
    await flush();
    expect(app.right.value).toBe(true);

    // Replacing the Workbench observes the new one.
    app.shown.value = false;
    await flush();
    app.left.value = false;
    app.shown.value = true;
    await flush();
    resize(false);
    resize(true);
    expect(app.left.value).toBe(true);
  });

  it('rescues focus a collapse would strand inside a panel', () => {
    const app = studio();
    app.wire();
    app.button('Hide nav').focus();
    app.button('nav item').focus();
    resize(true);
    expect(app.left.value).toBe(true);
    // No opener was recorded (the panel was open at wire-up) and it has no
    // restore control: focus leaves the hidden panel.
    return Promise.resolve().then(() => {
      expect(app.leftRail().contains(document.activeElement)).toBe(false);
    });
  });

  it('keeps a keepFocusedOpen panel open as the overlay while it holds focus', () => {
    const app = studio();
    app.wire({ keepFocusedOpen: true });
    // KF-EGNN3J: narrowing while working in the panel keeps it, and its
    // focus, as the overlay.
    app.button('nav item').focus();
    resize(true);
    expect(app.left.value).toBe(false);
    expect(document.activeElement?.textContent).toBe('nav item');
    // Widening gives back its inline state, still open.
    resize(false);
    expect(app.left.value).toBe(false);
    // Without focus inside, it collapses as any panel does.
    app.button('Plain').focus();
    resize(true);
    expect(app.left.value).toBe(true);
  });

  it('keeps each overlay signal equal to its panel presentation', async () => {
    // KF-9H30XE: the app renders this as the panel's `overlaid`, so its
    // toggle can name its return while it is an overlay.
    const app = studio();
    const leftOverlay = signal(true);
    const rightOverlay = signal(true);
    app.wire({ leftOverlay, rightOverlay });
    expect(leftOverlay.value).toBe(false);
    expect(rightOverlay.value).toBe(false);
    // A breakpoint crossing, open or collapsed.
    resize(true);
    expect(leftOverlay.value).toBe(true);
    expect(app.left.value).toBe(true);
    app.left.value = false;
    expect(leftOverlay.value).toBe(true);
    resize(false);
    expect(leftOverlay.value).toBe(false);
    // A static overlay presentation, whoever renders it, once the
    // presentation mutation is observed.
    app.rightMode.value = 'overlay';
    await flush();
    expect(rightOverlay.value).toBe(true);
    app.rightMode.value = 'inline';
    await flush();
    expect(rightOverlay.value).toBe(false);
  });

  it('returns focus to an aria-controls toggle for a panel open at wire-up', () => {
    const app = studio({ controls: true });
    app.wire();
    // Both panels were open at wire-up, so neither has a recorded opener.
    app.button('Close nav').focus();
    app.button('Close nav').click();
    expect(app.left.value).toBe(true);
    // The toggle whose aria-controls names the rail takes the focus.
    expect(document.activeElement?.getAttribute('aria-controls')).toBe(
      'studio-left-rail',
    );

    // A token naming an element inside the panel counts too, and a disabled
    // control is skipped.
    app.button('console item').focus();
    app.drawer.value = true;
    expect(document.activeElement?.textContent).toBe('Console');

    // A recorded opener still wins over the aria-controls toggle.
    app.button('Plain').focus();
    app.left.value = false;
    app.button('nav item').focus();
    app.left.value = true;
    expect(document.activeElement?.textContent).toBe('Plain');
  });

  it("returns focus when the app's own control inside a panel closes it", () => {
    const app = studio();
    narrow = true;
    app.wire();

    // An overlay opened from the toolbar and closed from its own header.
    const showNav = app.button('Show nav');
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    app.button('Close nav').focus();
    app.button('Close nav').click();
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(showNav);

    // The same holds inline: a collapsed track must not keep the focus.
    resize(false);
    app.left.value = true;
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    app.button('Close nav').focus();
    app.button('Close nav').click();
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(showNav);

    // A close with focus elsewhere leaves the focus alone.
    app.left.value = false;
    app.button('Plain').focus();
    app.left.value = true;
    expect(document.activeElement?.textContent).toBe('Plain');
  });

  it('returns focus a press on its own close control dropped to the body', () => {
    const app = studio();
    narrow = true;
    app.wire();
    // Safari and macOS WebKit never focus a clicked button: the press blurs
    // the focused control to the body before the click closes the panel.
    const safariPress = (target: HTMLElement) => {
      target.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, composed: true }),
      );
      (document.activeElement as HTMLElement | null)?.blur();
      target.click();
    };

    // An overlay opened from the toolbar takes focus; its header's close
    // control closes it by pointer and focus returns to the opener.
    const showNav = app.button('Show nav');
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    expect(app.leftRail().contains(document.activeElement)).toBe(true);
    safariPress(app.button('Close nav'));
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(showNav);

    // Inline too: the collapsed track must not leave focus on the body.
    resize(false);
    app.left.value = true;
    showNav.focus();
    showNav.click();
    app.button('nav item').focus();
    safariPress(app.button('Close nav'));
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(showNav);

    // Focus the user moves anywhere after the press is left alone.
    showNav.click();
    app.button('nav item').focus();
    app
      .button('Close nav')
      .dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, composed: true }),
      );
    app.button('Plain').focus();
    app.left.value = true;
    expect(document.activeElement?.textContent).toBe('Plain');

    // A press inside with focus already outside it rescues nothing.
    showNav.click();
    (document.activeElement as HTMLElement).blur();
    safariPress(app.button('Close nav'));
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(document.body);

    // Neither does a press outside the panel that drops focus to the body.
    resize(true);
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    safariPress(document.body);
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });

  it('returns focus stranded in an open overlay when disposal collapses it', () => {
    const app = studio();
    app.left.value = true;
    narrow = true;
    const dispose = app.wire();
    // The inline state was collapsed; the user opens the overlay from its
    // toggle and moves into it.
    const showNav = app.button('Show nav');
    showNav.focus();
    showNav.click();
    app.button('nav item').focus();
    dispose();
    expect(app.left.value).toBe(true);
    expect(document.activeElement).toBe(showNav);
  });

  it('closes the focused, else the most recent, overlay on Escape and returns focus', () => {
    const app = studio({ rightPresentation: 'overlay' });
    narrow = true;
    // Non-exclusive, so two overlays can be open at once.
    app.wire({ exclusiveOverlays: false });

    // Open the navigator from its toggle: the toggle becomes its opener.
    const showNav = app.button('Show nav');
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    app.button('nav item').focus();
    expect(escape().defaultPrevented).toBe(true);
    expect(app.left.value).toBe(true);
    expect(document.activeElement?.textContent).toBe('Show nav');

    // Two open overlays with focus outside both: the most recent closes.
    app.left.value = false;
    app.right.value = false;
    escape();
    expect(app.right.value).toBe(true);
    expect(app.left.value).toBe(false);
    escape();
    expect(app.left.value).toBe(true);

    // With focus in the older one, that one closes first.
    app.left.value = false;
    app.right.value = false;
    app.button('nav item').focus();
    escape();
    expect(app.left.value).toBe(true);
    expect(app.right.value).toBe(false);
    escape();
    expect(app.right.value).toBe(true);

    // Nothing open: Escape passes through untouched.
    expect(escape().defaultPrevented).toBe(false);
  });

  it('keeps overlays exclusive: opening one closes the other open overlays', async () => {
    const app = studio({ rightPresentation: 'overlay' });
    narrow = true;
    app.wire();

    // A keyboard open has no press, so only exclusivity closes the other.
    const showNav = app.button('Show nav');
    showNav.focus();
    showNav.click();
    expect(app.left.value).toBe(false);
    app.button('Show inspector').focus();
    app.button('Show inspector').click();
    expect(app.right.value).toBe(false);
    expect(app.left.value).toBe(true);
    // The drawer too: opening it closes the inspector, and back again.
    app.drawer.value = false;
    expect(app.right.value).toBe(true);
    app.right.value = false;
    expect(app.drawer.value).toBe(true);
    expect(app.left.value).toBe(true);

    // Focus moves into the overlay that opens, so none is left in the one
    // that closed; closing the new one skips an opener inside the closed one.
    const opener = app.button('Show nav');
    opener.focus();
    app.left.value = false;
    expect(app.right.value).toBe(true);
    app.button('nav item').focus();
    app.right.value = false;
    expect(app.left.value).toBe(true);
    expect(document.activeElement?.textContent).toBe('Close inspector');
    app.right.value = true;
    await Promise.resolve();
    expect(document.activeElement?.hasAttribute('data-restore')).toBe(true);

    // Inline panels are never closed by it: wide, the navigator and drawer
    // are inline and stay open while the static overlay inspector opens.
    app.right.value = true;
    resize(false);
    app.left.value = false;
    app.drawer.value = false;
    app.right.value = false;
    expect(app.left.value).toBe(false);
    expect(app.drawer.value).toBe(false);
    // And an inline panel opening leaves the open overlay alone.
    app.left.value = true;
    app.left.value = false;
    expect(app.right.value).toBe(false);
  });

  it('moves focus into an overlay that opens, never into an inline panel', () => {
    const app = studio({ rightPresentation: 'overlay', bareConsole: true });
    app.wire();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    // Wide: the navigator opens inline and focus stays on its toggle.
    app.left.value = true;
    const hideNav = app.button('Show nav');
    hideNav.focus();
    hideNav.click();
    expect(app.left.value).toBe(false);
    expect(document.activeElement).toBe(hideNav);

    // The static overlay inspector takes focus on its first control, without
    // scrolling its sliding content, and Escape hands it back to the toggle.
    const showInspector = app.button('Show inspector');
    showInspector.focus();
    focus.mockClear();
    showInspector.click();
    expect(document.activeElement?.textContent).toBe('Close inspector');
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    escape();
    expect(document.activeElement).toBe(showInspector);

    // Narrow: the responsive navigator is an overlay now, so it takes focus.
    resize(true);
    expect(app.left.value).toBe(true);
    app.button('Show nav').focus();
    app.button('Show nav').click();
    expect(document.activeElement?.textContent).toBe('Close nav');

    // A panel with no control of its own is focused itself.
    app.left.value = true;
    app.button('Plain').focus();
    focus.mockClear();
    app.drawer.value = false;
    expect(focus.mock.contexts.at(-1)).toBe(app.drawerPanel());
  });

  it('keeps Tab inside the open overlay, wrapping at either end', () => {
    const app = studio({ rightPresentation: 'overlay', bareConsole: true });
    narrow = true;
    app.wire({ exclusiveOverlays: false });
    const tab = (shiftKey = false) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      });
      (document.activeElement ?? document.body).dispatchEvent(event);
      return event;
    };

    // Nothing open: Tab passes through.
    app.button('Plain').focus();
    expect(tab().defaultPrevented).toBe(false);

    app.button('Show nav').click();
    expect(document.activeElement?.textContent).toBe('Close nav');
    // KF-ZYWBMY: inside the panel every Tab moves focus itself (an engine
    // whose plain Tab skips buttons would otherwise leave it), wrapping from
    // the last control to the first and, with Shift, from the first to the
    // last.
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('nav item');
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('Close nav');
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('nav item');
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('Close nav');

    // Focus the app moved outside comes back in, at the matching end.
    app.button('Plain').focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('Close nav');
    app.button('Plain').focus();
    tab(true);
    expect(document.activeElement?.textContent).toBe('nav item');

    // Two open overlays: Tab stays in the one holding focus, else it goes to
    // the most recently opened one.
    app.right.value = false;
    expect(document.activeElement?.textContent).toBe('Close inspector');
    app.button('nav item').focus();
    tab();
    expect(document.activeElement?.textContent).toBe('Close nav');
    app.button('Plain').focus();
    tab();
    expect(document.activeElement?.textContent).toBe('Close inspector');

    // A Tab another handler took is left alone.
    app.button('inspector item').focus();
    const handled = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    handled.preventDefault();
    document.activeElement!.dispatchEvent(handled);
    expect(document.activeElement?.textContent).toBe('inspector item');

    // An overlay with no focusable control does not trap.
    app.right.value = true;
    app.left.value = true;
    app.drawer.value = false;
    app.button('Plain').focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('skips a control the CSS hides when it wraps Tab', () => {
    const app = studio();
    narrow = true;
    app.wire();
    app.button('Show nav').click();
    // A trailing control that is rendered but not displayed, like the
    // separator of a responsive overlay.
    const hidden = document.createElement('button');
    hidden.textContent = 'hidden';
    hidden.style.display = 'none';
    app.leftRail().append(hidden);
    const tab = () => {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      document.activeElement!.dispatchEvent(event);
      return event;
    };
    app.button('nav item').focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement?.textContent).toBe('Close nav');

    // Without checkVisibility every matched control counts, and Tab still
    // stays inside the panel.
    for (const button of app.leftRail().querySelectorAll('button'))
      Object.defineProperty(button, 'checkVisibility', { value: undefined });
    app.button('nav item').focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(app.leftRail().contains(document.activeElement)).toBe(true);
  });

  it('with exclusiveOverlays false lets overlays stay open together', () => {
    const app = studio({ rightPresentation: 'overlay' });
    narrow = true;
    app.wire({ exclusiveOverlays: false });
    app.left.value = false;
    app.right.value = false;
    app.drawer.value = false;
    expect(app.left.value).toBe(false);
    expect(app.right.value).toBe(false);
    expect(app.drawer.value).toBe(false);
  });

  it('leaves Escape to whoever already handled it, and to inline panels', () => {
    const app = studio();
    app.wire();
    // Wide: the navigator is inline, so Escape is not an overlay dismissal.
    expect(escape().defaultPrevented).toBe(false);
    expect(app.left.value).toBe(false);

    resize(true);
    app.left.value = false;
    const handled = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    handled.preventDefault();
    document.body.dispatchEvent(handled);
    expect(app.left.value).toBe(false);
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    expect(app.left.value).toBe(false);
  });

  it('closes an open overlay on a press outside it, never on its own opening press', () => {
    const app = studio();
    narrow = true;
    app.wire();

    // The press that opens the navigator does not close it.
    press(app.button('Show nav'));
    expect(app.left.value).toBe(false);
    // A press inside it keeps it open.
    press(app.button('nav item'));
    expect(app.left.value).toBe(false);
    // A press outside it closes it.
    press(app.button('Plain'));
    expect(app.left.value).toBe(true);

    // The app's own toggle closes it once, and it stays closed.
    press(app.button('Show nav'));
    expect(app.left.value).toBe(false);
    press(app.button('Hide nav'));
    expect(app.left.value).toBe(true);

    // A keyboard click has no press, so it does not dismiss.
    app.left.value = false;
    app.button('Plain').click();
    expect(app.left.value).toBe(false);
    // A press that starts outside but ends inside keeps it open.
    app
      .button('Plain')
      .dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, composed: true }),
      );
    app.button('nav item').click();
    expect(app.left.value).toBe(false);
    // A press outside the whole Workbench closes it too.
    press(document.body);
    expect(app.left.value).toBe(true);
  });

  it('keeps a panel open when either end of a press is in its allowed portal', () => {
    const app = studio();
    narrow = true;
    const portal = document.createElement('div');
    portal.innerHTML = '<button type="button">Menu action</button>';
    document.body.append(portal);
    try {
      app.wire({ keepOpenOn: (target) => target === portal });
      press(app.button('Show nav'));
      const action = portal.querySelector('button')!;
      press(action);
      expect(app.left.value).toBe(false);
      action.focus();
      const tab = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      action.dispatchEvent(tab);
      expect(tab.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(action);
      const portalEscape = escape(action);
      expect(portalEscape.defaultPrevented).toBe(false);
      expect(app.left.value).toBe(false);

      action.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, composed: true }),
      );
      app.button('Plain').click();
      expect(app.left.value).toBe(false);

      app
        .button('Plain')
        .dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, composed: true }),
        );
      action.click();
      expect(app.left.value).toBe(false);

      press(app.button('Plain'));
      expect(app.left.value).toBe(true);
    } finally {
      portal.remove();
    }
  });

  it('returns stranded focus to the restore control when there is no opener', async () => {
    const app = studio({ rightPresentation: 'overlay' });
    app.wire();
    app.right.value = false;
    app.button('inspector item').focus();
    escape();
    expect(app.right.value).toBe(true);
    // The restore control renders with the collapsed panel.
    await Promise.resolve();
    expect(document.activeElement?.hasAttribute('data-restore')).toBe(true);

    // A press outside never has focus to rescue.
    app.right.value = false;
    press(app.button('Plain'));
    expect(app.right.value).toBe(true);
  });

  it('looks for a restore control the app renders a moment later', async () => {
    const app = studio();
    narrow = true;
    app.wire();
    const workbench = app.root.querySelector<HTMLElement>('#studio')!;
    const lateRestore = () => {
      const late = document.createElement('div');
      late.className = 'kui-workbench__restore';
      late.dataset.panel = 'bottom';
      late.innerHTML = '<button type="button" data-late>Show console</button>';
      workbench.append(late);
      return late;
    };

    // The console had no opener and has no restore control yet.
    app.drawer.value = false;
    app.button('console item').focus();
    escape();
    expect(app.drawer.value).toBe(true);
    const late = lateRestore();
    await Promise.resolve();
    expect(document.activeElement?.hasAttribute('data-late')).toBe(true);
    late.remove();

    // Reopened before the look: focus stays in the reopened panel.
    (document.activeElement as HTMLElement | null)?.blur();
    app.drawer.value = false;
    app.button('console item').focus();
    escape();
    app.drawer.value = false;
    lateRestore();
    await Promise.resolve();
    expect(document.activeElement?.textContent).toBe('Close console');
    workbench.querySelector('[data-late]')!.parentElement!.remove();

    // Nothing to return to: focus leaves the hidden panel.
    escape();
    expect(app.drawer.value).toBe(true);
    await Promise.resolve();
    expect(app.drawerPanel().contains(document.activeElement)).toBe(false);

    // Focus the user already moved elsewhere is left there.
    app.drawer.value = false;
    app.button('console item').focus();
    escape();
    app.button('Plain').focus();
    await Promise.resolve();
    expect(document.activeElement?.textContent).toBe('Plain');
  });

  it('with dismissOverlays false leaves every collapsed write to the app', () => {
    const app = studio();
    narrow = true;
    app.wire({ dismissOverlays: false });
    expect(app.left.value).toBe(false);
    escape();
    press(app.button('Plain'));
    expect(app.left.value).toBe(false);
  });

  it('accepts the Workbench itself as the wiring root', () => {
    const app = studio();
    narrow = true;
    const workbench = app.root.querySelector<HTMLElement>('#studio')!;
    disposers.push(
      wireWorkbench(workbench, {
        id: 'studio',
        panels: { leftRail: { collapsed: app.left } },
      }),
    );
    expect(app.left.value).toBe(true);
  });

  it('hands the inline state back on disposal after the Workbench is gone', async () => {
    const app = studio();
    narrow = true;
    const dispose = app.wire();
    expect(app.left.value).toBe(true);
    app.shown.value = false;
    dispose();
    expect(app.left.value).toBe(false);
  });

  it('works without ResizeObserver, from wire-up and presentation changes', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const app = studio();
    narrow = true;
    app.wire();
    expect(app.left.value).toBe(true);
  });

  it('never touches a nested Workbench or a panel without a collapsed signal', () => {
    const app = studio();
    // A nested Workbench inside the navigator, with its own responsive rail.
    const inner = document.createElement('div');
    inner.innerHTML = String(
      Workbench({
        id: 'inner',
        label: 'Inner',
        main: raw('<div>inner</div>'),
        leftRail: {
          content: raw('<div>inner nav</div>'),
          responsiveOverlayAt: 'narrow',
        },
      }),
    );
    app
      .leftRail()
      .querySelector('.kui-workbench__panel-content')!
      .append(inner);
    narrow = true;
    disposers.push(
      wireWorkbench(app.root, {
        id: 'studio',
        panels: { leftRail: { collapsed: app.left }, rightRail: {} },
      }),
    );
    expect(app.left.value).toBe(true);
    expect(
      inner
        .querySelector('[data-workbench-rail="left"]')!
        .getAttribute('data-collapsed'),
    ).toBe('false');
    expect(app.right.value).toBe(true);
    // Only its own drawer wiring: the drawer was not given a signal.
    expect(app.drawer.value).toBe(false);
  });
});

describe('wireWorkbench toolbar toggle focus', () => {
  const frame = () =>
    new Promise<void>((resolve) =>
      globalThis.requestAnimationFrame(() => resolve()),
    );

  /** A Workbench whose navigator toggle moves between its toolbars. */
  function toolbarStudio() {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    const collapsed = signal(true);
    const stopMount = mount(root, () =>
      Workbench({
        id: 'tools',
        label: 'Tools',
        main: raw('<p>Editor</p>'),
        mainToolbar: {
          label: 'Editor',
          leading: raw(
            '<div data-component="toolbar-control-group"><button type="button" data-plain>Plain</button></div>',
          ),
        },
        leftRail: {
          label: 'Navigator',
          content: raw('<p>Files</p>'),
          collapsed: collapsed.value,
          toolbar: {
            label: 'Navigator',
            toggle: { action: 'toggle-nav', name: 'Navigator' },
          },
        },
      }),
    );
    disposers.push(stopMount);
    root.addEventListener('click', (event) => {
      if ((event.target as Element).closest('[data-action="toggle-nav"]'))
        collapsed.value = !collapsed.value;
    });
    disposers.push(
      wireWorkbench(root, {
        id: 'tools',
        panels: { leftRail: { collapsed } },
      }),
    );
    const toggle = () =>
      root.querySelector<HTMLButtonElement>(
        '[data-workbench-main] [data-workbench-toggle="left"]',
      );
    const railToggle = () =>
      root.querySelector<HTMLButtonElement>(
        '[data-workbench-rail="left"] [data-workbench-toggle="left"]',
      )!;
    return { root, collapsed, toggle, railToggle, stopMount };
  }

  it("follows a focused toggle the render removes into the opened panel's toolbar", async () => {
    const app = toolbarStudio();
    const toggle = app.toggle()!;
    toggle.focus();
    toggle.click();
    expect(app.collapsed.value).toBe(false);
    // The render already moved the toggle into the rail.
    expect(app.toggle()).toBeNull();
    await flush();
    expect(document.activeElement).toBe(app.railToggle());
    expect(app.railToggle().getAttribute('aria-label')).toBe('Hide Navigator');
    // Closing from the rail hands focus back to the relocated toggle.
    app.railToggle().click();
    await flush();
    expect(document.activeElement).toBe(app.toggle());
    // A second activation before the first is forgotten replaces it, and a
    // click on no element is ignored.
    const moved = app.toggle()!;
    moved.focus();
    moved.click();
    app.railToggle().focus();
    app.railToggle().click();
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    // The activated control is forgotten after a couple of frames.
    await frame();
    await frame();
    await flush();
    expect(app.collapsed.value).toBe(true);
  });

  it('hands focus to the relocated toggle when an unfocused click on the panel toggle closes it (WebKit never focuses a clicked button)', async () => {
    const app = toolbarStudio();
    app.collapsed.value = false;
    await flush();
    (document.activeElement as HTMLElement | null)?.blur();
    // A click with no focus on the button, as Safari and macOS WebKit send it.
    app.railToggle().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(app.collapsed.value).toBe(true);
    await flush();
    expect(document.activeElement).toBe(app.toggle());
  });

  it('gives up the hand-off when the Workbench is gone before the render lands', async () => {
    const app = toolbarStudio();
    const toggle = app.toggle()!;
    toggle.focus();
    toggle.click();
    expect(app.collapsed.value).toBe(false);
    // The app tears the Workbench down in the same turn.
    app.stopMount();
    app.root.replaceChildren();
    await flush();
    await frame();
    expect(
      document.activeElement === null ||
        document.activeElement === document.body,
    ).toBe(true);
  });

  it('focuses an overlay opened from a persistent external toggle once it can take focus', async () => {
    // The panel shows a frame after it opens (the app's render runs after
    // this wiring), so the opening focus lands on a hidden panel and does
    // nothing; the toggle stays connected, so the opener hand-off never
    // fires either. Hidden elements refuse focus here as a browser's do.
    let hidden = false;
    const realFocus = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
      this: HTMLElement,
      options?: FocusOptions,
    ) {
      if (hidden && this.closest('[data-workbench-rail]')) return;
      realFocus.call(this, options);
    });
    vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockImplementation(
      function (this: HTMLElement) {
        return !(hidden && this.closest('[data-workbench-rail]'));
      },
    );
    const app = studio();
    app.wire();
    resize(true);
    const toggle = document.createElement('button');
    toggle.setAttribute('aria-controls', 'studio-left-rail');
    document.body.append(toggle);
    disposers.push(() => toggle.remove());
    const rail = app.leftRail();

    // Opens hidden; once the panel shows, its first control takes focus.
    toggle.focus();
    hidden = true;
    app.left.value = false;
    expect(document.activeElement).toBe(toggle);
    await frame();
    hidden = false;
    await frame();
    expect(document.activeElement?.textContent).toBe('Close nav');
    expect(rail.contains(document.activeElement)).toBe(true);

    // Focus the person moves elsewhere before the panel shows stays put.
    app.left.value = true;
    toggle.focus();
    hidden = true;
    app.left.value = false;
    const other = app.button('Plain');
    other.focus();
    hidden = false;
    await frame();
    await frame();
    expect(document.activeElement).toBe(other);

    // A panel that never shows a control is focused itself once the frames
    // run out, rather than leaving focus behind the overlay.
    app.left.value = true;
    toggle.focus();
    hidden = true;
    const focus = vi.mocked(HTMLElement.prototype.focus);
    focus.mockClear();
    app.left.value = false;
    for (let step = 0; step < 10; step += 1) await frame();
    expect(focus.mock.contexts.at(-1)).toBe(app.leftRail());
    hidden = false;
  });

  it('waits for a render that removes the opener a frame later, and never steals moved focus', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    const collapsed = signal(true);
    const stopMount = mount(root, () =>
      Workbench({
        id: 'late',
        label: 'Late',
        main: raw(
          '<p><button type="button" id="late-toggle" aria-controls="late-left-rail">Show</button><button type="button" id="late-other">Other</button></p>',
        ),
        leftRail: {
          label: 'Navigator',
          content: raw(
            '<p><button type="button" aria-controls="late-left-rail">Hide</button></p>',
          ),
          collapsed: collapsed.value,
        },
      }),
    );
    disposers.push(stopMount);
    disposers.push(
      wireWorkbench(root, { id: 'late', panels: { leftRail: { collapsed } } }),
    );
    const opener = root.querySelector<HTMLButtonElement>('#late-toggle')!;
    const own = () =>
      root.querySelector<HTMLButtonElement>(
        '[data-workbench-rail="left"] [aria-controls="late-left-rail"]',
      )!;

    // The app removes its toggle a frame after the panel opens.
    opener.focus();
    collapsed.value = false;
    await Promise.resolve();
    expect(document.activeElement).toBe(opener);
    globalThis.requestAnimationFrame(() => opener.remove());
    await frame();
    await frame();
    await frame();
    expect(document.activeElement).toBe(own());

    // Focus the user has moved elsewhere stays put.
    collapsed.value = true;
    const other = root.querySelector<HTMLButtonElement>('#late-other')!;
    const second = document.createElement('button');
    document.body.append(second);
    second.focus();
    collapsed.value = false;
    other.focus();
    second.remove();
    await frame();
    await frame();
    expect(document.activeElement).toBe(other);

    // An opener that is never removed keeps focus once the frames run out.
    // (Outside the mount root, which each render's morph would otherwise
    // clear of an element its template lacks.)
    collapsed.value = true;
    const kept = document.createElement('button');
    kept.setAttribute('aria-controls', 'late-left-rail');
    document.body.append(kept);
    disposers.push(() => kept.remove());
    kept.focus();
    collapsed.value = false;
    for (let step = 0; step < 7; step += 1) await frame();
    expect(document.activeElement).toBe(kept);

    // A panel closed again before the render lands is left alone.
    collapsed.value = true;
    const quick = document.createElement('button');
    document.body.append(quick);
    disposers.push(() => quick.remove());
    quick.focus();
    collapsed.value = false;
    collapsed.value = true;
    await flush();
    expect(document.activeElement).toBe(quick);
  });

  /** A Workbench with a row in its work area and a responsive left rail. */
  function shiftStudio() {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    const collapsed = signal(false);
    const stopMount = mount(root, () =>
      Workbench({
        id: 'shift',
        label: 'Shift',
        main: raw(
          '<ul><li><button type="button" id="shift-row">Row</button></li></ul>',
        ),
        leftRail: {
          label: 'Navigator',
          content: raw(
            '<p><button type="button" aria-controls="shift-left-rail">Hide</button></p>',
          ),
          collapsed: collapsed.value,
          responsiveOverlayAt: 'narrow',
        },
      }),
    );
    disposers.push(stopMount);
    disposers.push(
      wireWorkbench(root, { id: 'shift', panels: { leftRail: { collapsed } } }),
    );
    return { root, collapsed };
  }

  it('records no opener and hands off nothing when a layout change reopens a rail (KF-SDRK72)', async () => {
    const { root, collapsed } = shiftStudio();
    const row = root.querySelector<HTMLButtonElement>('#shift-row')!;
    row.focus();
    // Narrow, then wide again: the rail collapses into its overlay and the
    // crossing back hands its inline (open) state back.
    resize(true);
    expect(collapsed.value).toBe(true);
    resize(false);
    expect(collapsed.value).toBe(false);
    expect(document.activeElement).toBe(row);
    // The app redraws the focused row a frame later, so focus falls to the
    // body: the rail's own control must not take it.
    await frame();
    row.remove();
    for (let step = 0; step < 7; step += 1) await frame();
    expect(document.activeElement).toBe(document.body);
  });

  it('ends a pending toggle hand-off once its time is spent, even with frames left (KF-SDRK72)', async () => {
    const { root, collapsed } = shiftStudio();
    collapsed.value = true;
    const toggle = document.createElement('button');
    toggle.setAttribute('aria-controls', 'shift-left-rail');
    document.body.append(toggle);
    disposers.push(() => toggle.remove());
    // Frames that never run on their own, like an idle headless engine.
    const callbacks: FrameRequestCallback[] = [];
    const request = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => callbacks.push(callback));
    let now = 1000;
    const clock = vi
      .spyOn(window.performance, 'now')
      .mockImplementation(() => now);
    try {
      toggle.focus();
      collapsed.value = false;
      await Promise.resolve();
      expect(callbacks.length).toBeGreaterThan(0);
      // Long after the toggle opened the rail, the app removes it.
      toggle.remove();
      now += 5000;
      for (const callback of callbacks.splice(0)) callback(now);
    } finally {
      request.mockRestore();
      clock.mockRestore();
    }
    expect(document.activeElement).toBe(document.body);
    expect(
      root
        .querySelector('[data-workbench-rail="left"]')!
        .contains(document.activeElement),
    ).toBe(false);
  });
});

describe('wireWorkbench presentation reads', () => {
  /** Computed-style reads of the Workbench's own panels since the last reset. */
  const panelStyleReads = () =>
    vi
      .mocked(globalThis.getComputedStyle)
      .mock.calls.filter(
        ([element]) =>
          element instanceof HTMLElement &&
          element.matches('[data-workbench-rail], [data-workbench-drawer]'),
      ).length;
  const resetReads = () => vi.mocked(globalThis.getComputedStyle).mockClear();

  it('reads no style for renders that cannot change panel presentation', async () => {
    const app = studio();
    app.wire();
    const main = app.root.querySelector<HTMLElement>('.kui-workbench__main')!;
    resetReads();

    // A large content render: rows added and removed, a nested section's
    // collapsed state and presentation flipped, all inside the work area.
    const section = document.createElement('section');
    section.dataset.collapsed = 'false';
    section.dataset.presentation = 'inline';
    main.append(section);
    for (let round = 0; round < 3; round++) {
      section.replaceChildren(
        ...Array.from({ length: 50 }, (_, index) => {
          const row = document.createElement('div');
          row.textContent = `Row ${round}-${index}`;
          return row;
        }),
      );
      section.dataset.collapsed = String(round % 2 === 0);
      section.dataset.presentation = round % 2 === 0 ? 'overlay' : 'inline';
      await flush();
    }
    expect(panelStyleReads()).toBe(0);

    // Presses and clicks with the responsive navigator open reuse the
    // measured presentation instead of forcing style on the fresh render.
    for (let round = 0; round < 3; round++) {
      press(app.button('Plain'));
      app.button('Plain').click();
    }
    expect(app.left.value).toBe(false);
    expect(panelStyleReads()).toBe(0);
  });

  it('re-reads once per crossing, in both directions, and not for repeats', async () => {
    const app = studio();
    app.wire();
    resetReads();

    narrow = true;
    resize(true);
    expect(app.left.value).toBe(true);
    expect(app.drawer.value).toBe(true);
    const crossing = panelStyleReads();
    expect(crossing).toBeGreaterThan(0);

    // Repeated mutations and clicks while the breakpoint applies: no reads,
    // and the overlay still behaves as one.
    resetReads();
    app.left.value = false;
    await flush();
    expect(app.leftRail().contains(document.activeElement)).toBe(true);
    app.leftRail().dataset.collapsed = 'false';
    app.root
      .querySelector('.kui-workbench__main')!
      .append(document.createElement('div'));
    await flush();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(true);
    app.left.value = false;
    await flush();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(true);
    expect(panelStyleReads()).toBe(0);

    // The breakpoint stops applying: the remembered inline state returns and
    // a click no longer closes the inline navigator.
    narrow = false;
    resize(false);
    expect(app.left.value).toBe(false);
    expect(app.drawer.value).toBe(false);
    expect(panelStyleReads()).toBeGreaterThan(0);
    resetReads();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(false);
    expect(panelStyleReads()).toBe(0);

    // And applies again: collapsed once more, then a further edit opens it.
    narrow = true;
    resize(true);
    expect(app.left.value).toBe(true);
    app.left.value = false;
    await flush();
    expect(app.leftRail().contains(document.activeElement)).toBe(true);
  });

  it('re-reads a panel whose presentation attributes change', async () => {
    const app = studio();
    app.wire();
    // Cache the inline answer for the navigator.
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(false);
    resetReads();

    // The container query now applies, but no resize reports it: only a
    // presentation attribute change on the panel can make it re-read.
    narrow = true;
    app.root
      .querySelector('.kui-workbench__main')!
      .append(document.createElement('div'));
    await flush();
    expect(app.left.value).toBe(false);
    expect(panelStyleReads()).toBe(0);
    app.leftRail().dataset.responsiveOverlayAt = 'compact';
    await flush();
    expect(app.left.value).toBe(true);
    expect(panelStyleReads()).toBeGreaterThan(0);
    // The app's re-render puts its own breakpoint back; still an overlay.
    expect(app.leftRail().dataset.responsiveOverlayAt).toBe('narrow');

    // And the other way: the cached overlay answer is not reused either.
    narrow = false;
    app.leftRail().dataset.responsiveOverlayAt = 'compact';
    await flush();
    expect(app.left.value).toBe(false);

    // A static overlay needs no read at all.
    resetReads();
    app.rightMode.value = 'overlay';
    await flush();
    app.right.value = false;
    await flush();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.right.value).toBe(true);
    expect(
      vi
        .mocked(globalThis.getComputedStyle)
        .mock.calls.some(([element]) => element === app.rightRail()),
    ).toBe(false);
  });

  it('measures a replaced panel element afresh', async () => {
    const app = studio();
    app.wire();
    narrow = true;
    resize(true);
    expect(app.left.value).toBe(true);
    await flush();
    const before = app.leftRail();

    // A re-render that swaps the rail element for a new one is a new
    // measurement, and the replacement keeps the overlay behaviour.
    const replacement = before.cloneNode(true) as HTMLElement;
    resetReads();
    before.replaceWith(replacement);
    await flush();
    // The panel's own childList change re-synced and measured it.
    expect(
      vi
        .mocked(globalThis.getComputedStyle)
        .mock.calls.some(([element]) => element === replacement),
    ).toBe(true);
    app.left.value = false;
    await flush();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(true);
  });

  it('measures a numeric threshold on every sync without ResizeObserver', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const app = studio({ at: 1024 });
    app.wire();
    expect(app.left.value).toBe(false);
    // No observer reports width changes, so each relevant sync measures.
    workbenchWidth = 1024;
    app.leftRail().dataset.presentation = 'inline';
    await flush();
    expect(app.leftRail().dataset.responsiveOverlayActive).toBe('true');
    expect(app.left.value).toBe(true);
    workbenchWidth = 1025;
    app.leftRail().dataset.presentation = 'inline';
    app.leftRail().dataset.collapsed = 'true';
    await flush();
    expect(app.leftRail().dataset.responsiveOverlayActive).toBeUndefined();
    expect(app.left.value).toBe(false);
  });

  it('re-reads on every use without ResizeObserver', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const app = studio();
    app.wire();
    resetReads();
    narrow = true;
    // No observer reports the crossing, so nothing may be cached: the next
    // presentation-relevant change sees the breakpoint.
    app.leftRail().dataset.presentation = 'inline';
    await flush();
    expect(app.left.value).toBe(true);
    app.left.value = false;
    await flush();
    const reads = panelStyleReads();
    press(app.button('Plain'));
    app.button('Plain').click();
    expect(app.left.value).toBe(true);
    expect(panelStyleReads()).toBeGreaterThan(reads);
  });
});
