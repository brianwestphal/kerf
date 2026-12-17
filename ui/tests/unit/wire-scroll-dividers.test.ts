import { readFile } from 'node:fs/promises';

import { raw } from 'kerfjs';
import postcss from 'postcss';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toolbar } from '../../src/components/actions/toolbar/toolbar.js';
import { List } from '../../src/components/collections/list/list.js';
import { ChoiceChips } from '../../src/components/forms/choice-chips/choice-chips.js';
import { Pane } from '../../src/components/layout/pane/pane.js';
import { SplitView } from '../../src/components/layout/split-view/split-view.js';
import { NavStack } from '../../src/components/navigation/nav-stack/nav-stack.js';
import { PagedView } from '../../src/components/navigation/paged-view/paged-view.js';
import { TabBar } from '../../src/components/navigation/tab-bar/tab-bar.js';
import { TabBarItem } from '../../src/components/navigation/tab-bar-item/tab-bar-item.js';
import { TabNavigator } from '../../src/components/navigation/tab-navigator/tab-navigator.js';
import { wireScrollDividers } from '../../src/wiring/wire-scroll-dividers.js';
import { componentStylesheet } from './helpers/component-stylesheet.js';

/** Scroll geometry happy-dom does not lay out, set per element. */
interface Geometry {
  scrollTop: number;
  scrollLeft: number;
  scrollHeight: number;
  scrollWidth: number;
  clientHeight: number;
  clientWidth: number;
}

function geometry(element: Element, initial: Partial<Geometry> = {}) {
  const state: Geometry = {
    scrollTop: 0,
    scrollLeft: 0,
    scrollHeight: 100,
    scrollWidth: 100,
    clientHeight: 100,
    clientWidth: 100,
    ...initial,
  };
  for (const key of Object.keys(state) as (keyof Geometry)[])
    Object.defineProperty(element, key, {
      configurable: true,
      get: () => state[key],
      set: (value: number) => {
        state[key] = value;
      },
    });
  return state;
}

/** Move a scroller and fire the (non-bubbling) scroll event it would fire. */
function scrollTo(element: Element, state: Geometry, next: Partial<Geometry>) {
  Object.assign(state, next);
  element.dispatchEvent(new Event('scroll'));
}

/** A controllable ResizeObserver: tests fire it for the targets they resize. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed = new Set<Element>();
  /** The box each target was last observed with (`undefined`: content box). */
  readonly boxes = new Map<Element, ResizeObserverBoxOptions | undefined>();
  constructor(readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(target: Element, options?: ResizeObserverOptions) {
    this.observed.add(target);
    this.boxes.set(target, options?.box);
  }
  unobserve(target: Element) {
    this.observed.delete(target);
  }
  disconnect() {
    this.observed.clear();
  }
  fire(...targets: Element[]) {
    this.callback(
      targets.map((target) => ({ target }) as ResizeObserverEntry),
      this as unknown as ResizeObserver,
    );
  }
}

const body = raw('<p>content</p>');

const settle = () =>
  new Promise((resolve) => globalThis.setTimeout(resolve, 0));

const roots: HTMLElement[] = [];
const originalResizeObserver = window.ResizeObserver;

function mountHtml(html: string) {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  roots.push(root);
  return root;
}

function pane(options: { header?: boolean; footer?: boolean } = {}) {
  const root = mountHtml(
    String(
      Pane({
        header:
          options.header === false ? undefined : Toolbar({ label: 'Head' }),
        footer:
          options.footer === false ? undefined : Toolbar({ label: 'Foot' }),
        children: body,
      }),
    ),
  );
  const at = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  return {
    root,
    pane: at('.kui-pane'),
    header: root.querySelector<HTMLElement>('.kui-pane__header'),
    footer: root.querySelector<HTMLElement>('.kui-pane__footer'),
    content: at('.kui-pane__content'),
  };
}

const overflow = (element: Element | null) =>
  element?.getAttribute('data-scroll-overflow') ?? null;
const divider = (element: Element | null) =>
  element?.getAttribute('data-scroll-divider') ?? null;
/**
 * Let the observers run, then report the wiring's probe as the next frame's
 * layout would (a fake ResizeObserver reports nothing by itself).
 */
async function laidOut() {
  await settle();
  const marker = probe();
  if (!marker) return;
  for (const observer of FakeResizeObserver.instances)
    if (observer.observed.has(marker)) observer.fire(marker);
}
/** The wiring's post-layout probe, a direct child of the root element. */
const probe = () =>
  [...document.documentElement.children].find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.style.position === 'fixed',
  ) ?? null;

beforeEach(() => {
  FakeResizeObserver.instances = [];
  window.ResizeObserver =
    FakeResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(() => {
  window.ResizeObserver = originalResizeObserver;
  for (const root of roots.splice(0)) root.remove();
});

describe('scroll-divider components', () => {
  it('Toolbar draws no divider by default and keeps explicit dividerSides', () => {
    expect(String(Toolbar({ label: 'Plain' }))).not.toContain('divider-sides');
    expect(String(Toolbar({ label: 'Lined', dividerSides: 'b' }))).toContain(
      'divider-sides="b"',
    );
  });

  it('Pane defaults to scroll for plain chrome and always for sunken chrome', () => {
    expect(String(Pane({ children: body }))).not.toContain(
      'data-chrome-dividers',
    );
    expect(
      String(Pane({ children: body, chromeDividers: 'scroll' })),
    ).not.toContain('data-chrome-dividers');
    expect(
      String(Pane({ children: body, chromeDividers: 'always' })),
    ).toContain('data-chrome-dividers="always"');
    expect(String(Pane({ children: body, chromeDividers: 'none' }))).toContain(
      'data-chrome-dividers="none"',
    );
    expect(String(Pane({ children: body, appearance: 'sunken' }))).toContain(
      'data-chrome-dividers="always"',
    );
    expect(
      String(
        Pane({
          children: body,
          appearance: 'sunken',
          chromeDividers: 'scroll',
        }),
      ),
    ).not.toContain('data-chrome-dividers');
    expect(
      String(
        Pane({ children: body, appearance: 'sunken', chromeDividers: 'none' }),
      ),
    ).toContain('data-chrome-dividers="none"');
    // Application metadata cannot claim the Pane-owned attribute.
    expect(
      String(
        Pane({
          children: body,
          rootAttributes: {
            'data-chrome-dividers': 'always',
          } as unknown as Record<`data-${string}`, string>,
        }),
      ),
    ).not.toContain('data-chrome-dividers');
  });
});

describe('NavStack and TabScaffold chromeDividers', () => {
  const stack = (chromeDividers?: 'scroll' | 'always' | 'none') =>
    String(
      NavStack({
        id: 'stack',
        label: 'Stack',
        views: [{ key: 'root', toolbar: { title: 'Root' }, content: body }],
        bottomToolbar: { label: 'Actions' },
        chromeDividers,
      }),
    );
  const scaffold = (chromeDividers?: 'scroll' | 'always' | 'none') =>
    String(
      TabNavigator({
        id: 'tabs',
        label: 'Sections',
        active: 'a',
        tabs: [{ id: 'a', label: 'A', content: body }],
        chromeDividers,
      }),
    );

  it('renders the attribute on the layout root only when it departs from the scroll default', () => {
    for (const render of [stack, scaffold]) {
      expect(render()).not.toContain('data-chrome-dividers');
      expect(render('scroll')).not.toContain('data-chrome-dividers');
      expect(render('always')).toContain('data-chrome-dividers="always"');
      expect(render('none')).toContain('data-chrome-dividers="none"');
      expect(render('always').match(/data-chrome-dividers/g)).toHaveLength(1);
    }
    expect(stack('always')).toMatch(
      /<section class="kui-nav-stack"[^>]*data-chrome-dividers="always"/,
    );
    expect(scaffold('none')).toMatch(
      /<section class="kui-tab-scaffold"[^>]*data-chrome-dividers="none"/,
    );
  });

  it("leaves the top Toolbar's own dividerSides alone", () => {
    for (const chromeDividers of ['always', 'none'] as const) {
      const html = String(
        NavStack({
          id: 'stack',
          label: 'Stack',
          views: [{ key: 'root', toolbar: { title: 'Root' }, content: body }],
          chromeDividers,
        }),
      );
      expect(html).not.toContain('divider-sides');
    }
    expect(
      String(
        NavStack({
          id: 'stack',
          label: 'Stack',
          views: [{ key: 'root', toolbar: { title: 'Root' }, content: body }],
          toolbarConfig: { dividerSides: 'b' },
          chromeDividers: 'none',
        }),
      ),
    ).toContain('divider-sides="b"');
  });

  it('SplitView forwards compactStack.chromeDividers to its compact NavStack', () => {
    const html = String(
      SplitView({
        id: 'split',
        label: 'Mail',
        list: body,
        detail: body,
        compact: true,
        listTitle: 'Inbox',
        detailTitle: 'Message',
        compactStack: { chromeDividers: 'always' },
      }),
    );
    expect(html).toMatch(
      /<section class="kui-nav-stack"[^>]*data-chrome-dividers="always"/,
    );
  });

  it('draws the scroll state only without the attribute, and always without the wiring', async () => {
    const drawing = async (file: string, marker: RegExp) => {
      const path = await componentStylesheet(file);
      const css = postcss.parse(await readFile(path, 'utf8'), { from: path });
      const selectors: string[] = [];
      css.walkRules((rule) => {
        for (const selector of rule.selectors)
          // A clear bar's scroll-edge material reads the same state but
          // paints material, not a divider (tests/unit/clear-chrome.test.tsx).
          if (marker.test(selector) && !selector.includes('data-scroll-edge'))
            selectors.push(selector.replace(/\s+/g, ' '));
      });
      return selectors;
    };
    // Every selector that draws a layout chrome divider is gated on the
    // layout root's chromeDividers: the scroll state only for the default,
    // `always` unconditionally, and never for `none`. Both layouts also
    // require their separator to remain enabled, and a clear bar draws none.
    expect(
      await drawing(
        'nav-stack.css',
        /data-scroll-divider|data-chrome-dividers/,
      ),
    ).toEqual([
      '.kui-nav-stack[data-separator="auto"]:not( [data-chrome-dividers], [data-chrome-material="clear"] ) > .kui-nav-stack__chrome[data-scroll-divider*="b"]::after',
      '.kui-nav-stack[data-separator="auto"][data-chrome-dividers="always"] > .kui-nav-stack__chrome::after',
      '.kui-nav-stack[data-separator="auto"]:not( [data-chrome-dividers], [data-bottom-toolbar-material="clear"] ) > .kui-nav-stack__bottom[data-scroll-divider*="t"]',
      '.kui-nav-stack[data-separator="auto"][data-chrome-dividers="always"] > .kui-nav-stack__bottom',
    ]);
    expect(
      await drawing(
        'tab-navigator.css',
        /data-scroll-divider|data-chrome-dividers/,
      ),
    ).toEqual([
      '.kui-tab-scaffold[data-separator="auto"]:not( [data-chrome-dividers], [data-bar-material="clear"] ) > .kui-tab-scaffold__bar[data-scroll-divider*="t"]',
      '.kui-tab-scaffold[data-separator="auto"][data-chrome-dividers="always"] > .kui-tab-scaffold__bar',
    ]);
  });

  it('still reports scroll state under none, which the layout does not draw', () => {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    root.innerHTML = stack('none');
    const view = root.querySelector<HTMLElement>('.kui-nav-stack__view')!;
    geometry(view, { scrollHeight: 300, clientHeight: 100, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    expect(
      root
        .querySelector('.kui-nav-stack__chrome')!
        .getAttribute('data-scroll-divider'),
    ).toBe('b');
    expect(
      root
        .querySelector('.kui-nav-stack__bottom')!
        .getAttribute('data-scroll-divider'),
    ).toBe('t');
    dispose();
  });

  it('keys the chrome on a view with several children, which is itself the scroller', () => {
    const root = document.createElement('div');
    document.body.append(root);
    roots.push(root);
    root.innerHTML = String(
      NavStack({
        id: 'stack',
        label: 'Stack',
        views: [
          {
            key: 'root',
            toolbar: { title: 'Root' },
            content: raw('<p>first</p><p>second</p>'),
          },
        ],
      }),
    );
    const view = root.querySelector<HTMLElement>('.kui-nav-stack__view')!;
    expect(view.children.length).toBeGreaterThan(1);
    geometry(view, { scrollHeight: 300, clientHeight: 100, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    expect(
      root
        .querySelector('.kui-nav-stack__chrome')!
        .getAttribute('data-scroll-divider'),
    ).toBe('b');
    dispose();
  });
});

describe('wireScrollDividers — Pane chrome (vertical transition matrix)', () => {
  it('pairs only a sole PagedView’s selected page and follows replacement', async () => {
    const { root, header, footer, content } = pane();
    content.innerHTML = String(
      PagedView({
        id: 'pages',
        label: 'Pages',
        page: 'first',
        pages: [
          { id: 'first', label: 'First', content: body },
          { id: 'next', label: 'Next', content: body },
        ],
      }),
    );
    const paged = content.firstElementChild as HTMLElement;
    const viewport = paged.firstElementChild!;
    const [first, next] = [...viewport.children];
    const firstState = geometry(first!, { scrollHeight: 300 });
    const nextState = geometry(next!, { scrollHeight: 300, scrollTop: 200 });
    geometry(content, { scrollHeight: 500, scrollTop: 5 });
    const dispose = wireScrollDividers(root);
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBe('t');
    expect(overflow(content)).toBeNull();
    expect(overflow(next!)).toBeNull();

    scrollTo(first!, firstState, { scrollTop: 50 });
    expect(divider(header)).toBe('b');
    paged.dataset.page = 'next';
    await laidOut();
    expect(divider(header)).toBe('b');
    expect(divider(footer)).toBeNull();
    expect(overflow(first!)).toBeNull();
    scrollTo(first!, firstState, { scrollTop: 0 });
    expect(divider(footer)).toBeNull();
    scrollTo(first!, firstState, { scrollTop: 50 });
    expect(overflow(first!)).toBeNull();

    paged.dataset.page = 'first';
    await laidOut();
    expect(firstState.scrollTop).toBe(50);
    expect(divider(footer)).toBe('t');
    expect(nextState.scrollTop).toBe(200);
    const replacement = first!.cloneNode(true) as HTMLElement;
    const replacementState = geometry(replacement);
    first!.replaceWith(replacement);
    await laidOut();
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBeNull();
    replacementState.scrollHeight = 222;
    FakeResizeObserver.instances[0]!.fire(replacement);
    expect(divider(footer)).toBe('t');

    const sibling = document.createElement('p');
    content.append(sibling);
    await laidOut();
    expect(overflow(content)).toBe('tb');
    expect(overflow(replacement)).toBeNull();
    sibling.remove();
    replacement.dataset.pagedViewPage = 'other';
    await laidOut();
    expect(overflow(content)).toBe('tb');
    dispose();
  });

  it('walks fits → overflows → middle → end → start → fits → grows again', () => {
    const { root, header, footer, content } = pane();
    const state = geometry(content, { scrollHeight: 100, clientHeight: 100 });
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;

    // Content fits: no divider anywhere.
    expect(overflow(content)).toBeNull();
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBeNull();
    expect(observer.observed.has(content)).toBe(true);

    // Content grows past the scroller: only the footer divider shows.
    state.scrollHeight = 400;
    observer.fire(content);
    expect(overflow(content)).toBe('b');
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBe('t');

    // Scrolled into the middle: both.
    scrollTo(content, state, { scrollTop: 150 });
    expect(overflow(content)).toBe('tb');
    expect(divider(header)).toBe('b');
    expect(divider(footer)).toBe('t');

    // At the end: only the header divider.
    scrollTo(content, state, { scrollTop: 300 });
    expect(overflow(content)).toBe('t');
    expect(divider(header)).toBe('b');
    expect(divider(footer)).toBeNull();

    // Back to the start: only the footer divider.
    scrollTo(content, state, { scrollTop: 0 });
    expect(overflow(content)).toBe('b');
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBe('t');

    // Scrolled to the end, then the content shrinks to fit: nothing.
    scrollTo(content, state, { scrollTop: 300 });
    state.scrollHeight = 100;
    state.scrollTop = 0;
    observer.fire(content.firstElementChild ?? content);
    expect(overflow(content)).toBeNull();
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBeNull();

    // Empty, then refilled.
    state.scrollHeight = 250;
    observer.fire(content);
    expect(divider(footer)).toBe('t');
    dispose();
  });

  it('treats sub-pixel residue at either edge as that edge', () => {
    const { root, header, footer, content } = pane();
    const state = geometry(content, { scrollHeight: 300, clientHeight: 100 });
    const dispose = wireScrollDividers(root);
    scrollTo(content, state, { scrollTop: 0.5 });
    expect(divider(header)).toBeNull();
    scrollTo(content, state, { scrollTop: 199.5 });
    expect(divider(header)).toBe('b');
    expect(divider(footer)).toBeNull();
    // Overflow of under a pixel is no overflow.
    state.scrollHeight = 100.5;
    state.scrollTop = 0;
    FakeResizeObserver.instances[0]!.fire(content);
    expect(overflow(content)).toBeNull();
    dispose();
  });

  it('pairs a header-only and a footer-only pane, and skips a pane without chrome', () => {
    const top = pane({ footer: false });
    const bottom = pane({ header: false });
    const bare = pane({ header: false, footer: false });
    const topState = geometry(top.content, {
      scrollHeight: 300,
      scrollTop: 50,
    });
    geometry(bottom.content, { scrollHeight: 300 });
    geometry(bare.content, { scrollHeight: 300, scrollTop: 50 });
    const disposers = [top, bottom, bare].map(({ root }) =>
      wireScrollDividers(root),
    );
    expect(divider(top.header)).toBe('b');
    expect(divider(bottom.footer)).toBe('t');
    expect(overflow(bare.content)).toBeNull();
    scrollTo(top.content, topState, { scrollTop: 0 });
    expect(divider(top.header)).toBeNull();
    for (const dispose of disposers) dispose();
  });

  it('wires a root that is itself a pane, and ignores scroll events from elsewhere', () => {
    const { pane: paneRoot, header, content } = pane();
    const state = geometry(content, { scrollHeight: 300 });
    const dispose = wireScrollDividers(paneRoot);
    scrollTo(content, state, { scrollTop: 40 });
    expect(divider(header)).toBe('b');
    // A scroll that changes nothing, and a scroll of an unpaired element,
    // leave the attributes alone.
    scrollTo(content, state, { scrollTop: 41 });
    header!.dispatchEvent(new Event('scroll'));
    expect(divider(header)).toBe('b');
    dispose();
  });
});

describe('wireScrollDividers — horizontal edges', () => {
  function strip(direction?: 'rtl') {
    const root = mountHtml(
      String(
        TabBar({
          id: 'docs',
          label: 'Documents',
          children: [
            TabBarItem({ id: 'one', name: 'One', selected: true }),
            TabBarItem({ id: 'two', name: 'Two' }),
          ],
        }),
      ),
    );
    if (direction) root.setAttribute('dir', direction);
    const tabs = root.querySelector<HTMLElement>('[data-kui-tab-list]')!;
    if (direction) tabs.style.direction = direction;
    return { root, tabs };
  }

  it('reports the sides of a TabBar strip whose tabs are scrolled out of view', () => {
    const { root, tabs } = strip();
    const state = geometry(tabs, { scrollWidth: 100, clientWidth: 100 });
    const dispose = wireScrollDividers(root);
    expect(overflow(tabs)).toBeNull();
    state.scrollWidth = 300;
    FakeResizeObserver.instances[0]!.fire(tabs.firstElementChild!);
    expect(overflow(tabs)).toBe('r');
    scrollTo(tabs, state, { scrollLeft: 100 });
    expect(overflow(tabs)).toBe('rl');
    scrollTo(tabs, state, { scrollLeft: 200 });
    expect(overflow(tabs)).toBe('l');
    dispose();
  });

  // KF-0Q7Q3D: a one-row scrolling ChoiceChips group is a scroll strip too.
  it('reports the sides of a scrolling ChoiceChips group', () => {
    const root = mountHtml(
      String(
        ChoiceChips({
          name: 'section',
          label: 'Section',
          overflow: 'scroll',
          choices: [
            { value: 'all', label: 'All' },
            { value: 'news', label: 'News' },
          ],
        }),
      ),
    );
    const group = root.querySelector<HTMLElement>('.kui-choice-chips')!;
    const state = geometry(group, { scrollWidth: 300, clientWidth: 100 });
    const dispose = wireScrollDividers(root);
    expect(overflow(group)).toBe('r');
    scrollTo(group, state, { scrollLeft: 200 });
    expect(overflow(group)).toBe('l');
    dispose();
  });

  it('keeps physical sides in a right-to-left strip, whose scrollLeft runs negative', () => {
    const { root, tabs } = strip('rtl');
    const state = geometry(tabs, { scrollWidth: 300, clientWidth: 100 });
    const dispose = wireScrollDividers(root);
    // Scrolled to the start (the right edge): content hidden on the left.
    expect(overflow(tabs)).toBe('l');
    scrollTo(tabs, state, { scrollLeft: -100 });
    expect(overflow(tabs)).toBe('rl');
    scrollTo(tabs, state, { scrollLeft: -200 });
    expect(overflow(tabs)).toBe('r');
    dispose();
  });

  // KF-CKRP1A: a direction change neither scrolls nor resizes the strip.
  it('re-measures a strip after an ancestor dir change, without a scroll', async () => {
    const { root, tabs } = strip();
    geometry(tabs, { scrollWidth: 300, clientWidth: 100 });
    const dispose = wireScrollDividers(root);
    expect(overflow(tabs)).toBe('r');
    // happy-dom does not inherit direction, so the strip carries it inline;
    // only the dir attribute is observed.
    tabs.style.direction = 'rtl';
    root.setAttribute('dir', 'rtl');
    await laidOut();
    expect(overflow(tabs)).toBe('l');
    tabs.style.direction = '';
    root.setAttribute('dir', 'ltr');
    await laidOut();
    expect(overflow(tabs)).toBe('r');
    dispose();
  });
});

describe('wireScrollDividers — app-owned targets', () => {
  function arrangement() {
    const root = mountHtml(`
      <header id="top"></header>
      <nav id="left"></nav>
      <div id="scroller"><p>content</p></div>
      <aside id="right"></aside>
      <footer id="bottom"></footer>`);
    const at = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    return {
      root,
      top: at('top'),
      left: at('left'),
      scroller: at('scroller'),
      right: at('right'),
      bottom: at('bottom'),
    };
  }

  // A Toolbar and List take an id, so the components themselves (not
  // hand-written elements) can be paired: the toolbar is the scrolling
  // list's chrome and draws its bottom divider once the list scrolls.
  it('pairs a Toolbar named by id as chrome above a List named by id', () => {
    const root = mountHtml(
      String(Toolbar({ id: 'topics-toolbar', label: 'Topics' })) +
        String(List({ id: 'topics-list', scrollable: true, children: body })),
    );
    const toolbar = root.querySelector<HTMLElement>('#topics-toolbar')!;
    const list = root.querySelector<HTMLElement>('#topics-list')!;
    expect(toolbar.classList.contains('kui-toolbar')).toBe(true);
    expect(list.classList.contains('kui-list')).toBe(true);
    const state = geometry(list, { scrollHeight: 300 });
    const dispose = wireScrollDividers(root, {
      targets: [{ scroller: 'topics-list', top: 'topics-toolbar' }],
    });
    expect(divider(toolbar)).toBe(null);
    scrollTo(list, state, { scrollTop: 100 });
    expect(divider(toolbar)).toBe('b');
    dispose();
  });

  it('shows each named chrome element its facing divider in every scroll state', () => {
    const { root, top, left, scroller, right, bottom } = arrangement();
    const state = geometry(scroller, {
      scrollHeight: 300,
      scrollWidth: 300,
    });
    const dispose = wireScrollDividers(root, {
      targets: [
        {
          scroller: 'scroller',
          top: 'top',
          right: 'right',
          bottom: 'bottom',
          left: 'left',
        },
      ],
    });
    expect([
      divider(top),
      divider(right),
      divider(bottom),
      divider(left),
    ]).toEqual([null, 'l', 't', null]);
    scrollTo(scroller, state, { scrollTop: 100, scrollLeft: 100 });
    expect([
      divider(top),
      divider(right),
      divider(bottom),
      divider(left),
    ]).toEqual(['b', 'l', 't', 'r']);
    scrollTo(scroller, state, { scrollTop: 200, scrollLeft: 200 });
    expect([
      divider(top),
      divider(right),
      divider(bottom),
      divider(left),
    ]).toEqual(['b', null, null, 'r']);
    dispose();
  });

  it('skips a target whose scroller is missing and tolerates missing chrome', () => {
    const { root, top, scroller } = arrangement();
    geometry(scroller, { scrollHeight: 300, scrollTop: 10 });
    const dispose = wireScrollDividers(root, {
      targets: [
        { scroller: 'nowhere', top: 'top' },
        { scroller: 'scroller', top: 'top', bottom: 'missing' },
      ],
    });
    expect(divider(top)).toBe('b');
    dispose();
  });

  it('unions the sides of chrome shared by two scrollers', () => {
    const root = mountHtml(`
      <div id="upper"></div><div id="bar"></div><div id="lower"></div>`);
    const [upper, bar, lower] = ['upper', 'bar', 'lower'].map((id) =>
      root.querySelector<HTMLElement>(`#${id}`)!,
    );
    geometry(upper!, { scrollHeight: 300 });
    geometry(lower!, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root, {
      targets: [
        { scroller: 'upper', bottom: 'bar' },
        { scroller: 'lower', top: 'bar' },
      ],
    });
    expect(divider(bar!)).toBe('tb');
    dispose();
  });

  it("lets one element be a scroller and another scroller's chrome, and a pane content a target scroller", async () => {
    const root = mountHtml(`
      <div id="upper"></div>
      <div id="lower"></div>
      ${String(Pane({ header: Toolbar({ label: 'Head' }), children: body }))}`);
    const upper = root.querySelector<HTMLElement>('#upper')!;
    const lower = root.querySelector<HTMLElement>('#lower')!;
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const header = root.querySelector<HTMLElement>('.kui-pane__header')!;
    content.id = 'pane-content';
    header.id = 'pane-header';
    geometry(upper, { scrollHeight: 300 });
    geometry(lower, { scrollHeight: 300, scrollTop: 20 });
    geometry(content, { scrollHeight: 300, scrollTop: 20 });
    const dispose = wireScrollDividers(root, {
      targets: [
        { scroller: 'upper', bottom: 'lower' },
        { scroller: 'lower' },
        { scroller: 'pane-content', top: 'pane-header' },
      ],
    });
    expect(overflow(lower)).toBe('tb');
    expect(divider(lower)).toBe('t');
    expect(overflow(content)).toBe('tb');
    expect(divider(header)).toBe('b');

    // The lower scroller stops being chrome: it keeps only its overflow.
    upper.id = 'retired';
    await settle();
    expect(divider(lower)).toBeNull();
    expect(overflow(lower)).toBe('tb');
    expect(overflow(upper)).toBeNull();

    // A resize reported for an element no scroller owns changes nothing.
    FakeResizeObserver.instances[0]!.fire(document.body);
    expect(overflow(lower)).toBe('tb');
    dispose();
  });

  it('follows a re-render that replaces the chrome or moves its id', async () => {
    const { root, top, scroller } = arrangement();
    geometry(scroller, { scrollHeight: 300, scrollTop: 10 });
    const dispose = wireScrollDividers(root, {
      targets: [{ scroller: 'scroller', top: 'top' }],
    });
    expect(divider(top)).toBe('b');

    // The morph replaces the chrome element: the new one is paired.
    const replacement = document.createElement('header');
    replacement.id = 'top';
    top.replaceWith(replacement);
    await settle();
    expect(divider(replacement)).toBe('b');

    // The id moves to another element: the old one loses its attribute.
    replacement.id = 'old-top';
    const next = document.createElement('div');
    next.id = 'top';
    root.prepend(next);
    await settle();
    expect(divider(replacement)).toBeNull();
    expect(divider(next)).toBe('b');
    dispose();
  });
});

describe('wireScrollDividers — lifecycle', () => {
  it('shares one writer for duplicate and overlapping roots through disposal transitions', async () => {
    const { root, header, content } = pane();
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const first = wireScrollDividers(root);
    const second = wireScrollDividers(root);
    const enclosing = wireScrollDividers(document);
    expect(FakeResizeObserver.instances).toHaveLength(1);
    expect(divider(header)).toBe('b');
    await settle();
    expect(divider(header)).toBe('b');

    second();
    expect(divider(header)).toBe('b');
    scrollTo(content, state, { scrollTop: 0 });
    expect(divider(header)).toBeNull();
    first();
    scrollTo(content, state, { scrollTop: 50 });
    expect(divider(header)).toBe('b');
    enclosing();
    expect(divider(header)).toBeNull();
    enclosing();

    const restarted = wireScrollDividers(root);
    expect(FakeResizeObserver.instances).toHaveLength(2);
    expect(divider(header)).toBe('b');
    restarted();
  });

  it('combines app-owned targets and removes only a disposed registration’s chrome', async () => {
    const root = mountHtml(
      '<div id="top"></div><div id="scroller"></div><div id="bottom"></div>',
    );
    const scroller = root.querySelector<HTMLElement>('#scroller')!;
    geometry(scroller, { scrollHeight: 300, scrollTop: 50 });
    const first = wireScrollDividers(root, {
      targets: [{ scroller: 'scroller', top: 'top' }],
    });
    const second = wireScrollDividers(root, {
      targets: [{ scroller: 'scroller', bottom: 'bottom' }],
    });
    const top = root.querySelector('#top');
    const bottom = root.querySelector('#bottom');
    expect(divider(top)).toBe('b');
    expect(divider(bottom)).toBe('t');
    await settle();
    first();
    expect(divider(top)).toBeNull();
    expect(divider(bottom)).toBe('t');
    second();
    expect(divider(bottom)).toBeNull();
  });

  it('restores attributes a re-render dropped, before paint and without re-measuring', async () => {
    const { root, header, footer, content } = pane();
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    expect(divider(header)).toBe('b');
    // The morph strips attributes its template does not carry.
    header!.removeAttribute('data-scroll-divider');
    content.removeAttribute('data-scroll-overflow');
    footer!.setAttribute('data-scroll-divider', 'x');
    state.scrollTop = 0; // unobserved: restoring does not re-measure
    await settle();
    expect(divider(header)).toBe('b');
    expect(overflow(content)).toBe('tb');
    expect(divider(footer)).toBe('t');
    dispose();
  });

  it('re-measures, without re-reading pairings, after mutations inside scrolled content', async () => {
    const root = mountHtml(
      String(
        Pane({
          header: Toolbar({ label: 'Head' }),
          children: raw(
            '<ul data-list><li class="row">a</li><li class="row">b</li></ul>',
          ),
        }),
      ),
    );
    const header = root.querySelector('.kui-pane__header');
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const list = root.querySelector('[data-list]')!;
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    const collects = vi.spyOn(root, 'querySelectorAll');
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    expect(divider(header)).toBe('b');
    expect(probe()).toBeNull();
    // Content that grows or shrinks without resizing a direct child (an
    // absolutely positioned popup): the scrollers' own observations never
    // report it.
    state.scrollTop = 0;
    list.firstElementChild!.classList.add('selected');
    list.firstElementChild!.setAttribute('data-active', 'true');
    list.append(Object.assign(document.createElement('li'), { id: 'row-c' }));
    list.lastElementChild!.remove();
    list.firstElementChild!.textContent = 'renamed';
    await settle();
    // Nothing is read before the frame lays out: the probe outside the app
    // tree is resized instead, and no animation frame is requested.
    expect(divider(header)).toBe('b');
    const marker = probe()!;
    expect(marker.parentElement).toBe(document.documentElement);
    expect(marker.style.width).toBe('1px');
    expect(observer.observed.has(marker)).toBe(true);
    expect(frame).not.toHaveBeenCalled();
    // Its report, after layout, re-measures every scroller.
    observer.fire(marker);
    expect(divider(header)).toBeNull();
    expect(collects).not.toHaveBeenCalled();
    expect(observer.observed).toEqual(new Set([content, list, marker]));

    // Dropping an owned attribute in the same batch still restores it at
    // once; the re-measure follows the probe's next report.
    state.scrollTop = 50;
    list.firstElementChild!.classList.remove('selected');
    header!.removeAttribute('data-scroll-divider');
    await settle();
    expect(divider(header)).toBeNull();
    expect(marker.style.width).toBe('0px');
    observer.fire(marker);
    expect(divider(header)).toBe('b');
    expect(collects).not.toHaveBeenCalled();

    // A report that measures nothing new writes nothing.
    list.firstElementChild!.classList.add('selected');
    await settle();
    const writes = vi.spyOn(header!, 'setAttribute');
    observer.fire(marker);
    expect(divider(header)).toBe('b');
    expect(writes).not.toHaveBeenCalled();

    // Batches before the report share one toggle: a second toggle would undo
    // the size change and lose the report.
    list.firstElementChild!.classList.remove('selected');
    await Promise.resolve();
    list.firstElementChild!.classList.add('selected');
    await Promise.resolve();
    expect(marker.style.width).toBe('0px');
    // An app that removed the probe gets it back with the next toggle.
    observer.fire(marker);
    marker.remove();
    list.firstElementChild!.classList.remove('selected');
    await settle();
    expect(marker.parentElement).toBe(document.documentElement);
    expect(marker.style.width).toBe('1px');

    // Disposal removes the probe, and a late report changes nothing.
    state.scrollTop = 0;
    dispose();
    expect(marker.isConnected).toBe(false);
    observer.fire(marker);
    expect(divider(header)).toBeNull();
    expect(frame).not.toHaveBeenCalled();
    writes.mockRestore();
    frame.mockRestore();
    collects.mockRestore();
  });

  it('reads no layout in the mutation callback for structure either, until the frame reports', async () => {
    const root = mountHtml(
      String(
        Pane({
          header: Toolbar({ label: 'Head' }),
          children: raw('<div data-slot><p class="row">a</p></div>'),
        }),
      ),
    );
    const header = root.querySelector('.kui-pane__header');
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const slot = root.querySelector('[data-slot]')!;
    let reads = 0;
    const counted = (element: Element, values: Partial<Geometry>) => {
      const own = geometry(element, values);
      Object.defineProperty(element, 'scrollHeight', {
        configurable: true,
        get: () => {
          reads++;
          return own.scrollHeight;
        },
      });
      return own;
    };
    const state = counted(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    expect(divider(header)).toBe('b');
    expect(reads).toBeGreaterThan(0);

    // A nested Pane rendered into the content re-reads the pairings, but
    // measures nothing until the frame has laid out.
    reads = 0;
    slot.insertAdjacentHTML(
      'beforeend',
      String(Pane({ header: Toolbar({ label: 'Inner' }), children: body })),
    );
    const innerHeader = slot.querySelector('.kui-pane .kui-pane__header');
    const inner = slot.querySelector('.kui-pane .kui-pane__content')!;
    counted(inner, { scrollHeight: 300, scrollTop: 10 });
    await settle();
    expect(reads).toBe(0);
    expect(divider(header)).toBe('b');
    expect(divider(innerHeader)).toBeNull();
    expect(observer.observed.has(inner)).toBe(true);
    observer.fire(probe()!);
    expect(reads).toBeGreaterThan(0);
    expect(divider(innerHeader)).toBe('b');
    expect(divider(header)).toBe('b');

    // Repeated structural batches before the report share one toggle.
    const width = probe()!.style.width;
    slot.querySelector('.row')!.classList.add('kui-pane__toolbar');
    await Promise.resolve();
    slot.querySelector('.row')!.classList.remove('kui-pane__toolbar');
    await Promise.resolve();
    expect(probe()!.style.width).not.toBe(width);
    observer.fire(probe()!);

    // Removing the nested Pane releases its chrome at once, and the outer
    // pairing keeps its last measurement until the report.
    reads = 0;
    slot.querySelector('.kui-pane')!.remove();
    await settle();
    expect(reads).toBe(0);
    expect(divider(innerHeader)).toBeNull();
    expect(divider(header)).toBe('b');
    state.scrollTop = 0;
    observer.fire(probe()!);
    expect(divider(header)).toBeNull();

    // Emptied, then refilled: the outer header follows each report.
    slot.replaceChildren();
    state.scrollHeight = 100;
    await laidOut();
    expect(overflow(content)).toBeNull();
    slot.insertAdjacentHTML('beforeend', '<p class="row">b</p>');
    state.scrollHeight = 300;
    state.scrollTop = 40;
    await laidOut();
    expect(overflow(content)).toBe('tb');
    expect(divider(header)).toBe('b');
    dispose();
    expect(probe()).toBeNull();
  });

  it('re-measures in the next frame where ResizeObserver is missing', async () => {
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    const root = mountHtml(
      String(
        Pane({
          header: Toolbar({ label: 'Head' }),
          children: raw('<p class="row">a</p>'),
        }),
      ),
    );
    const header = root.querySelector('.kui-pane__header');
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    const row = root.querySelector('.row')!;
    expect(divider(header)).toBe('b');

    // Batches before the frame share it, and no probe is made.
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    state.scrollTop = 0;
    row.classList.add('selected');
    await Promise.resolve();
    row.classList.remove('selected');
    await Promise.resolve();
    expect(frame).toHaveBeenCalledTimes(1);
    expect(probe()).toBeNull();
    await settle();
    expect(divider(header)).toBeNull();

    // A frame that measures nothing new writes nothing.
    row.classList.add('selected');
    await settle();
    expect(divider(header)).toBeNull();

    // Disposal cancels a pending frame.
    row.classList.remove('selected');
    await Promise.resolve();
    state.scrollTop = 50;
    dispose();
    await settle();
    expect(divider(header)).toBeNull();
    frame.mockRestore();
  });

  it('skips the frame re-measure where ResizeObserver and requestAnimationFrame are missing', async () => {
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    const root = mountHtml(
      String(
        Pane({
          header: Toolbar({ label: 'Head' }),
          children: raw('<p class="row">a</p>'),
        }),
      ),
    );
    const header = root.querySelector('.kui-pane__header');
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const original = window.requestAnimationFrame;
    window.requestAnimationFrame =
      undefined as unknown as typeof window.requestAnimationFrame;
    try {
      const dispose = wireScrollDividers(root);
      state.scrollTop = 0;
      root.querySelector('.row')!.classList.add('selected');
      await settle();
      expect(divider(header)).toBe('b');
      dispose();
    } finally {
      window.requestAnimationFrame = original;
    }
  });

  it('still re-reads pairings when content mutations add, re-class, or rename structure', async () => {
    const root = mountHtml(
      String(
        Pane({
          header: Toolbar({ label: 'Head' }),
          children: raw('<div data-slot><p class="plain">x</p></div>'),
        }),
      ),
    );
    const header = root.querySelector('.kui-pane__header');
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const slot = root.querySelector('[data-slot]')!;
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root, {
      targets: [{ scroller: 'late-scroller', top: 'late-top' }],
    });
    const observer = FakeResizeObserver.instances[0]!;
    // Every refresh re-collects pairings below the root; a frame
    // re-measure of skipped content mutations does not.
    const collects = vi.spyOn(root, 'querySelectorAll');
    const remeasuredBy = async (mutate: () => void) => {
      collects.mockClear();
      // Flip the unobserved geometry against what is drawn now, so the
      // refresh's re-measure changes the divider.
      const before = divider(header);
      state.scrollTop = before ? 0 : 50;
      mutate();
      await laidOut();
      if (collects.mock.calls.length > 0)
        expect(divider(header)).not.toBe(before);
      return collects.mock.calls.length > 0;
    };

    // A child-list change of the scroller itself (its child count and
    // observed children).
    expect(
      await remeasuredBy(() => content.append(document.createElement('hr'))),
    ).toBe(true);
    expect(observer.observed.has(content.lastElementChild!)).toBe(true);
    // A nested structural element added deep in the content.
    expect(
      await remeasuredBy(() =>
        slot.insertAdjacentHTML(
          'beforeend',
          String(Pane({ header: Toolbar({ label: 'Inner' }), children: body })),
        ),
      ),
    ).toBe(true);
    const inner = slot.querySelector<HTMLElement>(
      '.kui-pane .kui-pane__content',
    )!;
    expect(observer.observed.has(inner)).toBe(true);
    // Its removal.
    expect(
      await remeasuredBy(() => slot.querySelector('.kui-pane')!.remove()),
    ).toBe(true);
    expect(observer.observed.has(inner)).toBe(false);
    // A plain element gaining, then losing, a structural class.
    const plain = slot.querySelector('.plain')!;
    expect(
      await remeasuredBy(() => plain.classList.add('kui-tab-scaffold')),
    ).toBe(true);
    expect(
      await remeasuredBy(() => plain.classList.remove('kui-tab-scaffold')),
    ).toBe(true);
    expect(await remeasuredBy(() => plain.classList.add('other'))).toBe(false);
    // A plain element gaining, then losing, a target id.
    expect(await remeasuredBy(() => (plain.id = 'late-top'))).toBe(true);
    expect(await remeasuredBy(() => (plain.id = 'renamed'))).toBe(true);
    expect(await remeasuredBy(() => (plain.id = 'again'))).toBe(false);
    expect(await remeasuredBy(() => plain.removeAttribute('id'))).toBe(false);
    // A detached subtree holding a target id, added and removed.
    const holder = document.createElement('section');
    holder.innerHTML = '<div id="late-scroller"></div>';
    expect(await remeasuredBy(() => slot.append(holder))).toBe(true);
    expect(await remeasuredBy(() => holder.remove())).toBe(true);
    collects.mockRestore();
    dispose();
  });

  it('pairs panes added later and releases panes that leave', async () => {
    const root = mountHtml('<div data-host></div>');
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    const host = root.querySelector('[data-host]')!;
    host.innerHTML = String(
      Pane({ header: Toolbar({ label: 'Late' }), children: body }),
    );
    const content = host.querySelector<HTMLElement>('.kui-pane__content')!;
    geometry(content, { scrollHeight: 300, scrollTop: 30 });
    await laidOut();
    const header = host.querySelector('.kui-pane__header');
    expect(divider(header)).toBe('b');
    expect(observer.observed.has(content)).toBe(true);

    host.replaceChildren();
    await laidOut();
    expect(observer.observed.has(content)).toBe(false);
    // Only the post-layout probe stays observed.
    expect([...observer.observed]).toEqual([probe()]);
    dispose();
  });

  it('disposes idempotently: attributes removed, scroll and observers released', async () => {
    const { root, header, footer, content } = pane();
    const state = geometry(content, { scrollHeight: 300, scrollTop: 50 });
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    dispose();
    expect(divider(header)).toBeNull();
    expect(divider(footer)).toBeNull();
    expect(overflow(content)).toBeNull();
    expect(observer.observed.size).toBe(0);
    scrollTo(content, state, { scrollTop: 0 });
    observer.fire(content);
    header!.setAttribute('data-scroll-divider', 'b');
    await laidOut();
    expect(divider(footer)).toBeNull();
    expect(divider(header)).toBe('b');
    dispose();
  });

  it('wires a Document root and works without ResizeObserver or MutationObserver', () => {
    const { header, content } = pane();
    const state = geometry(content, { scrollHeight: 300 });
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    const originalMutationObserver = window.MutationObserver;
    window.MutationObserver = undefined as unknown as typeof MutationObserver;
    try {
      const dispose = wireScrollDividers(document);
      scrollTo(content, state, { scrollTop: 20 });
      expect(divider(header)).toBe('b');
      dispose();
      expect(divider(header)).toBeNull();
    } finally {
      window.MutationObserver = originalMutationObserver;
    }
  });
});

/** A Pane with an overlay header whose border-box height the test controls. */
function overlayPane(
  options: { chromePlacement?: 'fixed' | 'auto'; height?: number } = {},
) {
  const root = mountHtml(
    String(
      Pane({
        header: Toolbar({ label: 'Head' }),
        headerPresentation: 'overlay',
        chromePlacement: options.chromePlacement,
        children: body,
      }),
    ),
  );
  const pane = root.querySelector<HTMLElement>('.kui-pane')!;
  const header = root.querySelector<HTMLElement>('.kui-pane__header')!;
  const size = { height: options.height ?? 44 };
  header.getBoundingClientRect = () =>
    ({ height: size.height }) as unknown as DOMRect;
  return { root, pane, header, size };
}

const clearance = (pane: HTMLElement) =>
  pane.style.getPropertyValue('--kui-scroll-clearance-block-start');
const measured = (pane: HTMLElement) =>
  pane.getAttribute('data-header-overlay');
const scrollbarInset = (pane: HTMLElement) =>
  pane.style.getPropertyValue('--kui-pane-scrollbar-inline-size');

describe('wireScrollDividers — overlay Pane headers', () => {
  it('publishes the header block size as block-start clearance and follows it as the header resizes', () => {
    const { root, pane, header, size } = overlayPane();
    const dispose = wireScrollDividers(root);
    expect(clearance(pane)).toBe('44px');
    expect(measured(pane)).toBe('measured');
    const observer = FakeResizeObserver.instances[0]!;
    expect(observer.observed.has(header)).toBe(true);
    // The clearance is the border box, so a border-only change (the
    // forced-colors edge) must report too; scrollers keep the content box.
    expect(observer.boxes.get(header)).toBe('border-box');
    const content = pane.querySelector('.kui-pane__content')!;
    expect(observer.observed.has(content)).toBe(true);
    expect(observer.boxes.get(content)).toBeUndefined();

    // A wrapped title or larger text grows the header; the border box wins.
    observer.callback(
      [
        {
          target: header,
          borderBoxSize: [{ blockSize: 72.5, inlineSize: 300 }],
        } as unknown as ResizeObserverEntry,
      ],
      observer as unknown as ResizeObserver,
    );
    expect(clearance(pane)).toBe('72.5px');
    size.height = 40;
    observer.fire(header);
    expect(clearance(pane)).toBe('40px');

    dispose();
    expect(clearance(pane)).toBe('');
    expect(pane.hasAttribute('style')).toBe(false);
    expect(measured(pane)).toBeNull();
    // Still docked chrome for the divider pairing after disposal: nothing left.
    expect(divider(header)).toBeNull();
  });

  it('keeps a docked header, an auto-placed header, and a header-less pane unmeasured', () => {
    const docked = pane({ footer: false });
    const auto = overlayPane({ chromePlacement: 'auto' });
    const dispose = wireScrollDividers(document.body);
    expect(docked.pane.hasAttribute('data-header-overlay')).toBe(false);
    expect(docked.pane.hasAttribute('style')).toBe(false);
    expect(measured(auto.pane)).toBeNull();
    expect(clearance(auto.pane)).toBe('');
    dispose();
  });

  it('restores the clearance and gate a re-render strips, before paint', async () => {
    const { root, pane } = overlayPane();
    const dispose = wireScrollDividers(root);
    pane.removeAttribute('style');
    pane.removeAttribute('data-header-overlay');
    await settle();
    expect(clearance(pane)).toBe('44px');
    expect(measured(pane)).toBe('measured');
    // An app style on the same root survives the wiring's writes.
    pane.style.setProperty('color', 'red');
    await settle();
    expect(pane.style.getPropertyValue('color')).toBe('red');
    expect(clearance(pane)).toBe('44px');
    dispose();
    expect(pane.getAttribute('style')).toBe('color: red;');
  });

  it('walks docked → overlay → auto → overlay → removed through re-reads', async () => {
    const { root, pane, header } = overlayPane();
    pane.removeAttribute('data-header-presentation');
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    expect(measured(pane)).toBeNull();

    pane.setAttribute('data-header-presentation', 'overlay');
    await settle();
    // A re-read after a mutation waits for the observer's post-layout report.
    expect(measured(pane)).toBeNull();
    expect(observer.observed.has(header)).toBe(true);
    observer.fire(header);
    expect(clearance(pane)).toBe('44px');

    pane.setAttribute('data-chrome-placement', 'auto');
    await settle();
    expect(measured(pane)).toBeNull();
    expect(clearance(pane)).toBe('');
    expect(observer.observed.has(header)).toBe(false);

    pane.removeAttribute('data-chrome-placement');
    await settle();
    observer.fire(header);
    expect(clearance(pane)).toBe('44px');

    header.remove();
    await settle();
    expect(measured(pane)).toBeNull();
    dispose();
  });

  it('measures at once where ResizeObserver is missing', () => {
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    const { root, pane } = overlayPane({ height: 52 });
    const dispose = wireScrollDividers(root);
    expect(clearance(pane)).toBe('52px');
    expect(measured(pane)).toBe('measured');
    dispose();
    expect(measured(pane)).toBeNull();
  });

  // KF-ZZAVRW: a classic (space-taking) scrollbar is left uncovered by the
  // header; an overlay scrollbar (no inline size) publishes nothing.
  it('publishes a classic scrollbar inline size and follows it as the scrollbar comes and goes', async () => {
    const { root, pane, header } = overlayPane();
    const content = pane.querySelector<HTMLElement>('.kui-pane__content')!;
    const box = { offset: 300, client: 285 };
    Object.defineProperty(content, 'offsetWidth', { get: () => box.offset });
    Object.defineProperty(content, 'clientWidth', { get: () => box.client });
    content.style.borderLeft = '1px solid';
    content.style.borderRight = '1px solid';
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;
    expect(scrollbarInset(pane)).toBe('13px');

    // The content stops overflowing: the scrollbar goes, and so does the inset.
    box.client = 298;
    observer.fire(content);
    expect(scrollbarInset(pane)).toBe('');
    expect(clearance(pane)).toBe('44px');

    // It overflows again; a header resize alone does not re-read it.
    box.client = 283;
    observer.fire(header);
    expect(scrollbarInset(pane)).toBe('');
    observer.fire(content);
    expect(scrollbarInset(pane)).toBe('15px');

    // A re-render that strips the root's style gets both values back.
    pane.removeAttribute('style');
    await settle();
    expect(scrollbarInset(pane)).toBe('15px');
    expect(clearance(pane)).toBe('44px');

    // After a structural re-read, the post-layout probe re-reads it.
    pane.setAttribute('data-chrome-placement', 'fixed');
    await settle();
    box.client = 290;
    const probe = [...observer.observed].find(
      (element) => !root.contains(element),
    )!;
    observer.fire(probe);
    expect(scrollbarInset(pane)).toBe('8px');

    // Back to auto placement: the header is docked, so nothing is published.
    pane.setAttribute('data-chrome-placement', 'auto');
    await settle();
    expect(scrollbarInset(pane)).toBe('');

    dispose();
    expect(scrollbarInset(pane)).toBe('');
  });

  it('publishes no scrollbar inset for an overlay header over no content element', () => {
    const { root, pane } = overlayPane();
    pane.querySelector('.kui-pane__content')!.remove();
    const dispose = wireScrollDividers(root);
    expect(clearance(pane)).toBe('44px');
    expect(scrollbarInset(pane)).toBe('');
    dispose();
  });

  it('re-reads the scrollbar in the next frame where ResizeObserver is missing', async () => {
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    const { root, pane } = overlayPane();
    const content = pane.querySelector<HTMLElement>('.kui-pane__content')!;
    const box = { client: 300 };
    Object.defineProperty(content, 'offsetWidth', { get: () => 300 });
    Object.defineProperty(content, 'clientWidth', { get: () => box.client });
    const dispose = wireScrollDividers(root);
    expect(scrollbarInset(pane)).toBe('');
    // Rows arrive and the content overflows into a classic scrollbar.
    box.client = 285;
    content.append(document.createElement('p'));
    await settle();
    await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
    expect(scrollbarInset(pane)).toBe('15px');
    // A nonstructural change schedules a frame without rebuilding pairings.
    box.client = 290;
    content.querySelector('p')!.classList.add('changed');
    await settle();
    await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
    expect(scrollbarInset(pane)).toBe('10px');
    // A frame with no change leaves it alone.
    content.append(document.createElement('p'));
    await settle();
    await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
    expect(scrollbarInset(pane)).toBe('10px');
    dispose();
  });
});

function navStack(
  views: { key: string; content?: ReturnType<typeof raw> }[],
  options: { bottom?: boolean; hideToolbar?: boolean } = {},
) {
  return String(
    NavStack({
      id: `stack-${String(roots.length)}`,
      label: 'Stack',
      views: views.map(({ key, content }) => ({
        key,
        toolbar: { title: key },
        content: content ?? body,
      })),
      bottomToolbar: options.bottom === false ? undefined : { label: 'Bottom' },
      hideToolbar: options.hideToolbar,
    }),
  );
}

function stackParts(root: ParentNode) {
  const stack = root.querySelector<HTMLElement>('.kui-nav-stack')!;
  return {
    stack,
    chrome: stack.querySelector<HTMLElement>(':scope > .kui-nav-stack__chrome'),
    bottom: stack.querySelector<HTMLElement>(':scope > .kui-nav-stack__bottom'),
    view: (key: string) =>
      stack.querySelector<HTMLElement>(`[data-nav-key="${key}"]`)!,
  };
}

/** What NavStack re-renders on push/pop: the shown view moves by attribute. */
function activate(views: HTMLElement[], active: HTMLElement) {
  for (const view of views)
    view.setAttribute('data-nav-active', String(view === active));
}

describe('wireScrollDividers — NavStack chrome around the active view', () => {
  it('walks fits → overflows → middle → end → start → fits for the top chrome and bottom toolbar', () => {
    const root = mountHtml(navStack([{ key: 'home' }]));
    const { chrome, bottom, view } = stackParts(root);
    const scroller = view('home');
    const state = geometry(scroller);
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;

    expect(observer.observed.has(scroller)).toBe(true);
    expect(overflow(scroller)).toBeNull();
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBeNull();

    state.scrollHeight = 500;
    observer.fire(scroller);
    expect(overflow(scroller)).toBe('b');
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBe('t');

    scrollTo(scroller, state, { scrollTop: 200 });
    expect(divider(chrome)).toBe('b');
    expect(divider(bottom)).toBe('t');

    scrollTo(scroller, state, { scrollTop: 400 });
    expect(divider(chrome)).toBe('b');
    expect(divider(bottom)).toBeNull();

    scrollTo(scroller, state, { scrollTop: 0 });
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBe('t');

    state.scrollHeight = 100;
    observer.fire(scroller.firstElementChild ?? scroller);
    expect(overflow(scroller)).toBeNull();
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBeNull();
    dispose();
  });

  it('swaps the scroller on push and pop, ignoring a view sliding out', async () => {
    const root = mountHtml(navStack([{ key: 'list' }, { key: 'detail' }]));
    const { stack, chrome, bottom, view } = stackParts(root);
    const list = view('list');
    const detail = view('detail');
    const listState = geometry(list, { scrollHeight: 600, scrollTop: 250 });
    const detailState = geometry(detail, { scrollHeight: 100 });
    const dispose = wireScrollDividers(root);

    // The pushed detail fits even though the list beneath it is scrolled.
    expect(overflow(list)).toBeNull();
    expect(overflow(detail)).toBeNull();
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBeNull();

    // Pop: the detail slides out (re-inserted, exiting) over the list.
    activate([list, detail], list);
    detail.setAttribute('data-nav-exiting', 'true');
    await laidOut();
    expect(overflow(list)).toBe('tb');
    expect(overflow(detail)).toBeNull();
    expect(divider(chrome)).toBe('b');
    expect(divider(bottom)).toBe('t');
    detail.remove();
    await laidOut();
    expect(divider(chrome)).toBe('b');

    // Scroll state follows the list while it is shown…
    scrollTo(list, listState, { scrollTop: 500 });
    expect(divider(bottom)).toBeNull();

    // …and push a long detail over it: the chrome keys on the detail now.
    detailState.scrollHeight = 300;
    detail.removeAttribute('data-nav-exiting');
    stack.querySelector('.kui-nav-stack__viewport')!.append(detail);
    activate([list, detail], detail);
    await laidOut();
    expect(overflow(list)).toBeNull();
    expect(overflow(detail)).toBe('b');
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBe('t');
    scrollTo(list, listState, { scrollTop: 0 }); // hidden view: no effect
    expect(divider(bottom)).toBe('t');
    dispose();
  });

  it('keys on a sole Pane content where the Pane has no chrome on that edge', () => {
    const root = mountHtml(
      navStack([
        {
          key: 'pane',
          content: raw(
            String(Pane({ header: Toolbar({ label: 'Own' }), children: body })),
          ),
        },
      ]),
    );
    const { chrome, bottom, view } = stackParts(root);
    const scroller = view('pane');
    geometry(scroller);
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const paneHeader = root.querySelector<HTMLElement>('.kui-pane__header')!;
    const state = geometry(content, { scrollHeight: 500 });
    const dispose = wireScrollDividers(root);

    // The Pane's header meets its content, so it draws that line; the stack's
    // bottom toolbar meets the Pane's content directly.
    scrollTo(content, state, { scrollTop: 100 });
    expect(divider(paneHeader)).toBe('b');
    expect(divider(chrome)).toBeNull();
    expect(divider(bottom)).toBe('t');
    scrollTo(content, state, { scrollTop: 400 });
    expect(divider(bottom)).toBeNull();
    dispose();
  });

  it('pairs a Pane without chrome on both edges, and pairs nothing without chrome', () => {
    const root = mountHtml(
      navStack([
        { key: 'bare', content: raw(String(Pane({ children: body }))) },
      ]),
    );
    const { chrome, bottom } = stackParts(root);
    const content = root.querySelector<HTMLElement>('.kui-pane__content')!;
    const state = geometry(content, { scrollHeight: 500, scrollTop: 100 });
    const dispose = wireScrollDividers(root);
    expect(divider(chrome)).toBe('b');
    expect(divider(bottom)).toBe('t');
    scrollTo(content, state, { scrollTop: 0 });
    expect(divider(chrome)).toBeNull();
    dispose();

    const bare = mountHtml(
      navStack([{ key: 'plain' }], { bottom: false, hideToolbar: true }),
    );
    const plain = stackParts(bare).view('plain');
    geometry(plain, { scrollHeight: 500, scrollTop: 100 });
    const disposeBare = wireScrollDividers(bare);
    expect(overflow(plain)).toBeNull();
    disposeBare();
  });

  it('leaves a cross-fading chrome copy alone', async () => {
    const root = mountHtml(navStack([{ key: 'home' }]));
    const { stack, chrome, view } = stackParts(root);
    geometry(view('home'), { scrollHeight: 500, scrollTop: 100 });
    const dispose = wireScrollDividers(root);
    const copy = chrome!.cloneNode(true) as HTMLElement;
    copy.dataset.navChromeCopy = '';
    copy.removeAttribute('data-scroll-divider');
    stack.append(copy);
    await laidOut();
    expect(divider(chrome)).toBe('b');
    expect(divider(copy)).toBeNull();
    dispose();
  });
});

describe('wireScrollDividers — TabScaffold bar over the active scene', () => {
  function scaffold(content: (id: string) => string) {
    const root = mountHtml(
      String(
        TabNavigator({
          id: `tabs-${String(roots.length)}`,
          label: 'Sections',
          active: 'one',
          tabs: ['one', 'two'].map((id) => ({
            id,
            label: id,
            content: raw(content(id)),
          })),
        }),
      ),
    );
    const scene = (id: string) =>
      root.querySelector<HTMLElement>(`[data-tab-scaffold-scene="${id}"]`)!;
    return {
      root,
      bar: root.querySelector<HTMLElement>('.kui-tab-scaffold__bar'),
      scene,
      select(id: string) {
        for (const other of ['one', 'two'])
          scene(other).setAttribute('data-active', String(other === id));
      },
    };
  }

  it('walks the bar through fits → middle → end → fits and follows the selected scene', async () => {
    const { root, bar, scene, select } = scaffold(() => '<p>scene</p>');
    const one = geometry(scene('one'), { scrollHeight: 500 });
    const two = geometry(scene('two'));
    const dispose = wireScrollDividers(root);
    const observer = FakeResizeObserver.instances[0]!;

    expect(divider(bar)).toBe('t');
    scrollTo(scene('one'), one, { scrollTop: 200 });
    expect(divider(bar)).toBe('t');
    scrollTo(scene('one'), one, { scrollTop: 400 });
    expect(divider(bar)).toBeNull();

    // The second tab fits; switching back restores the first tab's state.
    select('two');
    await laidOut();
    expect(overflow(scene('one'))).toBeNull();
    expect(divider(bar)).toBeNull();
    two.scrollHeight = 300;
    observer.fire(scene('two'));
    expect(divider(bar)).toBe('t');
    select('one');
    await laidOut();
    expect(overflow(scene('one'))).toBe('t');
    expect(divider(bar)).toBeNull();
    dispose();
    expect(overflow(scene('one'))).toBeNull();
  });

  it('keys on the active view of a nested NavStack, and stops at its bottom toolbar', async () => {
    const nested = scaffold((id) =>
      navStack([{ key: `${id}-home` }], { bottom: false }),
    );
    const view = nested.root.querySelector<HTMLElement>(
      '[data-nav-key="one-home"]',
    )!;
    geometry(nested.scene('one'));
    const state = geometry(view, { scrollHeight: 500, scrollTop: 100 });
    const dispose = wireScrollDividers(nested.root);
    const chrome = nested.root.querySelector('.kui-nav-stack__chrome');
    expect(divider(nested.bar)).toBe('t');
    expect(divider(chrome)).toBe('b');
    scrollTo(view, state, { scrollTop: 400 });
    expect(divider(nested.bar)).toBeNull();
    dispose();

    const withBottom = scaffold((id) => navStack([{ key: `${id}-home` }]));
    const inner = withBottom.root.querySelector<HTMLElement>(
      '[data-nav-key="one-home"]',
    )!;
    geometry(inner, { scrollHeight: 500, scrollTop: 100 });
    const disposeBottom = wireScrollDividers(withBottom.root);
    expect(divider(withBottom.bar)).toBeNull();
    expect(
      divider(withBottom.root.querySelector('.kui-nav-stack__bottom')),
    ).toBe('t');
    disposeBottom();
  });

  it('keys an outer NavStack chrome on a nested TabScaffold scene, but not its bar edge', () => {
    const inner = String(
      TabNavigator({
        id: 'inner-tabs',
        label: 'Inner',
        active: 'a',
        tabs: [{ id: 'a', label: 'A', content: body }],
      }),
    );
    const root = mountHtml(navStack([{ key: 'outer', content: raw(inner) }]));
    const { chrome, bottom } = stackParts(root);
    const scene = root.querySelector<HTMLElement>('.kui-tab-scaffold__scene')!;
    geometry(scene, { scrollHeight: 500, scrollTop: 100 });
    const dispose = wireScrollDividers(root);
    expect(divider(chrome)).toBe('b');
    expect(divider(bottom)).toBeNull();
    expect(divider(root.querySelector('.kui-tab-scaffold__bar'))).toBe('t');
    dispose();
  });
});

describe('scroll-edge progress', () => {
  const progress = (element: Element) =>
    (element as HTMLElement).style.getPropertyValue(
      '--kui-scroll-edge-progress',
    );

  it('publishes how far content has scrolled beneath a clear bar, over its distance', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(
      Pane({
        header: raw('<span>Title</span>'),
        headerPresentation: 'clear',
        scrollEdge: 'material',
        scrollEdgeDistance: 100,
        footer: raw('<span>Footer</span>'),
        children: raw('<span>Rows</span>'),
      }),
    );
    const content = root.querySelector('.kui-pane__content')!;
    const header = root.querySelector('.kui-pane__header')!;
    const footer = root.querySelector('.kui-pane__footer')!;
    const state = geometry(content, { scrollHeight: 500, clientHeight: 100 });
    const dispose = wireScrollDividers(root);
    expect(progress(header)).toBe('0');
    // The footer measures toward the scroll end (400px below: fully in);
    // only clear bars draw a layer from it.
    expect(progress(footer)).toBe('1');
    scrollTo(content, state, { scrollTop: 50 });
    expect(progress(header)).toBe('0.5');
    scrollTo(content, state, { scrollTop: 250 });
    expect(progress(header)).toBe('1');
    scrollTo(content, state, { scrollTop: 0 });
    expect(progress(header)).toBe('0');
    dispose();
    expect(progress(header)).toBe('');
    expect(header.hasAttribute('style')).toBe(false);
    root.remove();
  });

  it('fades a bottom bar toward the scroll end, over the default 60px', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(
      NavStack({
        id: 'stack',
        label: 'Music',
        bottomToolbarPresentation: 'clear',
        scrollEdge: 'surface',
        bottomToolbar: {
          label: 'Player',
          center: raw('<span>Now Playing</span>'),
        },
        views: [{ key: 'home', content: raw('<span>Home</span>') }],
      }),
    );
    const view = root.querySelector('.kui-nav-stack__view')!;
    const bottom = root.querySelector(
      '.kui-nav-stack__bottom:not(.kui-nav-stack__chrome-copy)',
    )!;
    const state = geometry(view, { scrollHeight: 400, clientHeight: 100 });
    const dispose = wireScrollDividers(root);
    // 300px of content still lies below: fully faded in.
    expect(progress(bottom)).toBe('1');
    scrollTo(view, state, { scrollTop: 270 });
    expect(progress(bottom)).toBe('0.5');
    scrollTo(view, state, { scrollTop: 300 });
    expect(progress(bottom)).toBe('0');
    dispose();
    root.remove();
  });
});
