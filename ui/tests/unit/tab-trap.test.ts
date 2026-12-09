import { afterEach, describe, expect, it } from 'vitest';

import { moveTrappedTab } from '../../src/shared/dom/tab-trap.js';

// KF-ZYWBMY: a focus trap moves every Tab itself, so an engine whose plain
// Tab skips buttons (macOS WebKit) cannot leave it.

function tab(shiftKey = false): KeyboardEvent {
  return new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
}

function setup(html: string): {
  container: HTMLElement;
  stops: () => HTMLElement[];
  get: (id: string) => HTMLElement;
} {
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  return {
    container,
    stops: () => [
      ...container.querySelectorAll<HTMLElement>(
        'button,input,[tabindex]:not([tabindex="-1"])',
      ),
    ],
    get: (id) => container.querySelector<HTMLElement>(`#${id}`)!,
  };
}

function press(
  container: HTMLElement,
  stops: HTMLElement[],
  shiftKey = false,
): KeyboardEvent {
  const event = tab(shiftKey);
  moveTrappedTab(event, container, stops);
  return event;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('moveTrappedTab', () => {
  it('steps through every stop in both directions and wraps at the ends', () => {
    const { container, stops, get } = setup(
      '<button id="a">A</button><button id="b">B</button><button id="c">C</button>',
    );
    get('a').focus();
    expect(press(container, stops()).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get('b'));
    press(container, stops());
    expect(document.activeElement).toBe(get('c'));
    press(container, stops());
    expect(document.activeElement).toBe(get('a'));
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('c'));
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('b'));
  });

  it('brings focus from outside in at the matching end', () => {
    const { container, stops, get } = setup(
      '<button id="a">A</button><button id="b">B</button>',
    );
    const outside = document.createElement('input');
    document.body.append(outside);
    outside.focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('a'));
    outside.focus();
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('b'));
    // Focus on the container itself counts as outside its stops.
    container.tabIndex = -1;
    container.focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('a'));
  });

  it('moves from a focused non-stop to the stops around it in document order', () => {
    const { container, stops, get } = setup(
      '<button id="a">A</button><div id="row" tabindex="-1">row</div><button id="b">B</button>',
    );
    get('row').focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('b'));
    get('row').focus();
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('a'));
  });

  it('wraps from a non-stop past the last or before the first stop', () => {
    const { container, stops, get } = setup(
      '<div id="before" tabindex="-1">x</div><button id="a">A</button><button id="b">B</button><div id="after" tabindex="-1">y</div>',
    );
    get('after').focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('a'));
    get('before').focus();
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('b'));
  });

  it('treats a named radio group as one stop: its checked radio, else its first', () => {
    const { container, stops, get } = setup(
      [
        '<button id="a">A</button>',
        '<input type="radio" name="size" id="s1"><input type="radio" name="size" id="s2" checked>',
        '<input type="radio" name="tone" id="t1"><input type="radio" name="tone" id="t2">',
        '<input type="radio" id="loose">',
      ].join(''),
    );
    get('a').focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('s2'));
    press(container, stops());
    expect(document.activeElement).toBe(get('t1'));
    press(container, stops());
    expect(document.activeElement).toBe(get('loose'));
    // From a radio that is not its group's stop, Tab moves past the group.
    get('s1').focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('t1'));
  });

  it('skips a stop that refuses focus', () => {
    const { container, stops, get } = setup(
      '<button id="a">A</button><button id="b">B</button><button id="c">C</button>',
    );
    get('b').focus = () => {};
    get('a').focus();
    press(container, stops());
    expect(document.activeElement).toBe(get('c'));
    // Shift+Tab skips it the other way.
    press(container, stops(), true);
    expect(document.activeElement).toBe(get('a'));
    // When no stop takes focus, focus stays where it was.
    for (const stop of stops()) stop.focus = () => {};
    press(container, stops());
    expect(document.activeElement).toBe(get('a'));
  });

  it('enters at the first stop when the document reports no active element', () => {
    const { container, stops, get } = setup(
      '<button id="a">A</button><button id="b">B</button>',
    );
    const own = Object.getOwnPropertyDescriptor(document, 'activeElement');
    let reportNone = true;
    let owner: object | null = Object.getPrototypeOf(document) as object;
    let inherited: PropertyDescriptor | undefined;
    while (owner && !inherited) {
      inherited = Object.getOwnPropertyDescriptor(owner, 'activeElement');
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get(this: Document) {
        if (reportNone) {
          reportNone = false;
          return null;
        }
        return inherited!.get!.call(this) as Element | null;
      },
    });
    try {
      press(container, stops());
      expect(document.activeElement).toBe(get('a'));
    } finally {
      if (own) Object.defineProperty(document, 'activeElement', own);
      else delete (document as { activeElement?: unknown }).activeElement;
    }
  });

  it('leaves Tab to the engine when there is no stop', () => {
    const { container } = setup('<p>text</p>');
    const event = tab();
    moveTrappedTab(event, container, []);
    expect(event.defaultPrevented).toBe(false);
  });
});
