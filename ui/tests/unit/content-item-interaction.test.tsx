import { mount, signal } from 'kerfjs';
import { describe, expect, it } from 'vitest';

import { List } from '../../src/components/collections/list/list.js';
import { Grid } from '../../src/components/layout/grid/grid.js';
import { ContentItem } from '../../src/components/surfaces/content-item/content-item.js';
import {
  isContentItemActivation,
  wireContentItems,
} from '../../src/components/surfaces/content-item/wiring/wire-content-items.js';

describe('interactive ContentItem', () => {
  it('renders flush geometry and native title on static and interactive items', () => {
    const staticItem = String(
      ContentItem({ children: 'Preview', flush: true, title: 'Preview title' }),
    );
    expect(staticItem).toContain('kui-content-item--flush');
    expect(staticItem).toContain('title="Preview title"');
    const interactive = String(
      ContentItem({ interactive: true, action: 'open', title: 'Open title' }),
    );
    expect(interactive).toContain('title="Open title"');
    expect(interactive).not.toContain('kui-content-item--flush');
  });

  it('keeps static region and root metadata behavior', () => {
    const html = String(
      ContentItem({
        children: 'Details',
        ariaLabel: 'Details',
        focusTarget: true,
        rootAttributes: { 'data-action': 'existing-app-action' },
      }),
    );
    expect(html).toContain('role="region"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-action="existing-app-action"');
    expect(html).not.toContain('data-interactive');
  });

  it('maps selection modes and protects interactive metadata', () => {
    const toggle = String(
      // @ts-expect-error interactive data-action is component-owned; runtime also filters JS callers
      ContentItem({
        interactive: true,
        action: 'pick',
        itemId: 'row-1',
        selectionMode: 'toggle',
        selected: true,
        children: 'Pick',
        rootAttributes: { 'data-action': 'override', 'data-note': 'safe' },
      }),
    );
    expect(toggle).toContain('role="button"');
    expect(toggle).toContain('aria-pressed="true"');
    expect(toggle).toContain('data-action="pick"');
    expect(toggle).toContain('data-item-id="row-1"');
    expect(toggle).toContain('data-note="safe"');
    expect(toggle).not.toContain('override');
    expect(toggle).not.toContain('aria-selected');

    const single = String(
      ContentItem({
        interactive: true,
        action: 'choose',
        selectionMode: 'single',
        selected: false,
      }),
    );
    expect(single).toContain('role="option"');
    expect(single).toContain('aria-selected="false"');
    expect(single).not.toContain('aria-pressed');

    const multiple = String(
      ContentItem({
        interactive: true,
        action: 'select',
        selectionMode: 'multiple',
        selected: true,
        children: <button type="button">Approve</button>,
      }),
    );
    expect(multiple).toContain('role="row"');
    expect(multiple).toContain('aria-selected="true"');
    expect(multiple).toContain('<div role="gridcell"><button');
    expect(multiple).not.toContain('aria-pressed');

    const disabled = String(
      ContentItem({ interactive: true, action: 'pick', disabled: true }),
    );
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('tabindex="-1"');
    expect(disabled).not.toContain('data-action="pick"');
  });

  it('renders controlled drag styling and protects it on disabled cards', () => {
    const props = {
      interactive: true,
      action: 'pick',
      itemId: 'milestone',
      selectionMode: 'multiple',
      draggable: true,
      dragging: true,
      dropPosition: 'before',
    } as const;
    const current = String(ContentItem(props));
    expect(current).toContain('draggable="true"');
    expect(current).toContain('data-dragging="true"');
    expect(current).toContain('data-drop-position="before"');
    expect(current).toContain(
      'aria-keyshortcuts="Alt+Shift+ArrowUp Alt+Shift+ArrowDown"',
    );
    const disabled = String(
      ContentItem({
        ...props,
        disabled: true,
        rootAttributes: {
          // @ts-expect-error JS callers cannot override component-owned drag state
          'data-dragging': 'true',
          // @ts-expect-error JS callers cannot override component-owned insertion state
          'data-drop-position': 'after',
        },
      }),
    );
    expect(disabled).toContain('draggable="false"');
    expect(disabled).not.toMatch(
      /data-dragging|data-drop-position|aria-keyshortcuts/,
    );
  });

  it('rejects incomplete interactive configuration', () => {
    expect(() => ContentItem({ interactive: true, action: '' })).toThrow(
      'requires an action',
    );
    expect(() =>
      ContentItem({ interactive: true, action: 'pick', selected: true }),
    ).toThrow('requires a selectionMode');
  });
});

describe('wireContentItems', () => {
  it('navigates the rendered tile geometry and skips disabled tiles', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <Grid columns={3} selectionMode="multiple" ariaLabel="Documents">
        {['one', 'two', 'three', 'four', 'five', 'six'].map((id) => (
          <ContentItem
            interactive
            action="pick"
            itemId={id}
            selectionMode="multiple"
            disabled={id === 'two'}
          >
            {id}
          </ContentItem>
        ))}
      </Grid>,
    );
    document.body.append(root);
    const items = Array.from(
      root.querySelectorAll<HTMLElement>('[data-item-id]'),
    );
    items.forEach((item, index) => {
      item.getBoundingClientRect = () =>
        ({
          left: (index % 3) * 100,
          top: Math.floor(index / 3) * 100,
          width: 80,
          height: 80,
        }) as DOMRect;
    });
    const [one, , three, four, five, six] = items as HTMLElement[];
    const stop = wireContentItems(root);
    const press = (item: HTMLElement, key: string) =>
      item.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
    one!.focus();
    expect(press(one!, 'ArrowRight')).toBe(false);
    expect(document.activeElement).toBe(three);
    expect(press(three!, 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(six);
    expect(press(six!, 'ArrowLeft')).toBe(false);
    expect(document.activeElement).toBe(five);
    expect(press(five!, 'ArrowUp')).toBe(false);
    expect(document.activeElement).toBe(one);
    expect(press(one!, 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(four);
    expect(press(four!, 'ArrowRight')).toBe(false);
    expect(document.activeElement).toBe(five);
    expect(press(five!, 'ArrowLeft')).toBe(false);
    expect(document.activeElement).toBe(four);
    expect(press(four!, 'Home')).toBe(false);
    expect(document.activeElement).toBe(one);
    expect(press(one!, 'End')).toBe(false);
    expect(document.activeElement).toBe(six);
    expect(press(six!, 'ArrowDown')).toBe(true);
    stop();
    root.remove();
  });

  it('distinguishes card clicks from nested control clicks for app delegates', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <ContentItem interactive action="pick" selectionMode="multiple">
        <span>Copy</span>
        <button type="button">Open menu</button>
      </ContentItem>,
    );
    document.body.append(root);
    const card = root.firstElementChild as HTMLElement;
    const button = card.querySelector('button')!;
    const activations: boolean[] = [];
    root.addEventListener('click', (event) => {
      activations.push(isContentItemActivation(event, card));
    });
    card.click();
    button.click();
    expect(activations).toEqual([true, false]);
    root.remove();
  });

  it('moves focus between enabled multi-select rows without changing selection', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <div role="grid" aria-multiselectable="true">
        <ContentItem
          interactive
          action="pick"
          selectionMode="multiple"
          itemId="one"
        >
          One
        </ContentItem>
        <ContentItem
          interactive
          action="pick"
          selectionMode="multiple"
          itemId="two"
          disabled
        >
          Two
        </ContentItem>
        <ContentItem
          interactive
          action="pick"
          selectionMode="multiple"
          itemId="three"
        >
          <button type="button">Nested</button>
        </ContentItem>
      </div>,
    );
    document.body.append(root);
    const first = root.querySelector<HTMLElement>('[data-item-id="one"]')!;
    const last = root.querySelector<HTMLElement>('[data-item-id="three"]')!;
    const nested = last.querySelector('button')!;
    const stop = wireContentItems(root);
    const arrow = (target: Element, key: string) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
    first.focus();
    expect(arrow(first, 'ArrowRight')).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(arrow(first, 'ArrowUp')).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(arrow(first, 'Home')).toBe(false);
    expect(arrow(first, 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(last);
    expect(last.getAttribute('aria-selected')).toBe('false');
    expect(arrow(last, 'Home')).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(arrow(first, 'End')).toBe(false);
    expect(document.activeElement).toBe(last);
    expect(arrow(last, 'ArrowDown')).toBe(true);
    expect(arrow(last, 'ArrowUp')).toBe(false);
    expect(document.activeElement).toBe(first);
    last.focus();
    nested.focus();
    expect(arrow(nested, 'ArrowUp')).toBe(true);
    expect(document.activeElement).toBe(nested);
    stop();
    root.remove();

    const isolated = document.createElement('div');
    isolated.innerHTML = String(
      <ContentItem interactive action="pick" selectionMode="multiple">
        Isolated
      </ContentItem>,
    );
    document.body.append(isolated);
    const stopIsolated = wireContentItems(isolated);
    const orphan = isolated.firstElementChild!;
    expect(arrow(orphan, 'ArrowDown')).toBe(true);
    stopIsolated();
    isolated.remove();
  });

  it('handles Enter and Space, cancellation, disabled state, and disposal', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <>
        <ContentItem interactive action="pick" itemId="one">
          One
        </ContentItem>
        <ContentItem interactive action="pick" itemId="two" disabled>
          Two
        </ContentItem>
        <button type="button">Outside</button>
      </>,
    );
    document.body.append(root);
    const first = root.querySelector<HTMLElement>('[data-item-id="one"]')!;
    const disabled = root.querySelector<HTMLElement>('[data-item-id="two"]')!;
    const outside = root.querySelector<HTMLButtonElement>('button')!;
    const activated: string[] = [];
    root.addEventListener('click', (event) => {
      const item = (event.target as Element).closest('[data-action="pick"]');
      if (item) activated.push(item.getAttribute('data-item-id') ?? '');
    });
    const stop = wireContentItems(root);
    const key = (
      target: Element,
      type: 'keydown' | 'keyup',
      value: string,
      repeat = false,
    ) =>
      target.dispatchEvent(
        new KeyboardEvent(type, { key: value, bubbles: true, repeat }),
      );

    first.focus();
    key(first, 'keydown', 'Enter');
    expect(activated).toEqual(['one']);
    key(first, 'keydown', ' ');
    key(first, 'keydown', ' ', true);
    expect(first.dataset.kuiPressed).toBe('true');
    expect(activated).toEqual(['one']);
    key(first, 'keyup', ' ');
    expect(activated).toEqual(['one', 'one']);
    expect(first.dataset.kuiPressed).toBeUndefined();

    key(first, 'keydown', ' ');
    outside.focus();
    key(first, 'keyup', ' ');
    expect(activated).toEqual(['one', 'one']);
    expect(first.dataset.kuiPressed).toBeUndefined();

    disabled.focus();
    key(disabled, 'keydown', 'Enter');
    key(disabled, 'keydown', ' ');
    key(disabled, 'keyup', ' ');
    expect(activated).toEqual(['one', 'one']);

    first.focus();
    stop();
    key(first, 'keydown', 'Enter');
    expect(activated).toEqual(['one', 'one']);
    root.remove();
  });

  it('ignores Alt-modified keys, nested controls, and unrelated events', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <ContentItem interactive action="pick" itemId="card">
        <span>Copy</span>
        <button type="button">Nested action</button>
      </ContentItem>,
    );
    document.body.append(root);
    const item = root.querySelector<HTMLElement>('[data-item-id="card"]')!;
    const nested = root.querySelector<HTMLButtonElement>('button')!;
    const copy = root.querySelector<HTMLElement>('span')!;
    let clicks = 0;
    item.addEventListener('click', () => clicks++);
    const stop = wireContentItems(root);
    item.focus();

    item.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        altKey: true,
      }),
    );
    const prevented = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    item.dispatchEvent(prevented);
    nested.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    copy.firstChild?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    item.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    item.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(clicks).toBe(0);

    item.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Spacebar', bubbles: true }),
    );
    expect(item.dataset.kuiPressed).toBe('true');
    item.dispatchEvent(
      new KeyboardEvent('keyup', { key: 'Spacebar', bubbles: true }),
    );
    expect(clicks).toBe(1);
    stop();
    root.remove();
  });

  it('roves, moves, and activates single-select options in a List listbox', async () => {
    const root = document.createElement('div');
    const selected = signal('two');
    const options = () => (
      <List selectionMode="single" ariaLabel="Saved Views">
        {['one', 'two', 'three', 'four'].map((id) => (
          <ContentItem
            interactive
            action="choose-view"
            itemId={id}
            selectionMode="single"
            selected={selected.value === id}
            disabled={id === 'three'}
          >
            {id === 'four' ? <button type="button">Nested</button> : id}
          </ContentItem>
        ))}
      </List>
    );
    document.body.append(root);
    const dispose = mount(root, options);
    const listbox = root.querySelector<HTMLElement>('[role="listbox"]')!;
    expect(listbox.getAttribute('aria-label')).toBe('Saved Views');
    expect(listbox.hasAttribute('aria-multiselectable')).toBe(false);
    const option = (id: string) =>
      listbox.querySelector<HTMLElement>(`[data-item-id="${id}"]`)!;
    const stops = () =>
      [...listbox.querySelectorAll('[role="option"]')].map(
        (node) =>
          `${node.getAttribute('data-item-id')}:${node.getAttribute('tabindex')}`,
      );
    // Unwired, every enabled option is its own Tab stop.
    expect(stops()).toEqual(['one:0', 'two:0', 'three:-1', 'four:0']);
    // The app owns selection: an activation dispatches the option's action.
    root.addEventListener('click', (event) => {
      const id = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-action="choose-view"]',
      )?.dataset.itemId;
      if (id) selected.value = id;
    });
    const stop = wireContentItems(root);
    // Wired, the listbox is one Tab stop on the selected option.
    expect(stops()).toEqual(['one:-1', 'two:0', 'three:-1', 'four:-1']);
    const key = (target: Element, name: string, init: KeyboardEventInit = {}) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: name,
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    option('two').focus();
    // Up/Down/Home/End move focus (skipping the disabled option) without
    // selecting; the stop follows focus.
    expect(key(option('two'), 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(option('four'));
    expect(stops()).toEqual(['one:-1', 'two:-1', 'three:-1', 'four:0']);
    expect(option('two').getAttribute('aria-selected')).toBe('true');
    expect(key(option('four'), 'ArrowDown')).toBe(true);
    expect(key(option('four'), 'Home')).toBe(false);
    expect(document.activeElement).toBe(option('one'));
    expect(key(option('one'), 'ArrowUp')).toBe(true);
    expect(key(option('one'), 'End')).toBe(false);
    expect(document.activeElement).toBe(option('four'));
    expect(key(option('four'), 'ArrowUp')).toBe(false);
    expect(document.activeElement).toBe(option('two'));
    // A listbox is vertical: Left/Right and Ctrl/Meta-modified keys stay native.
    expect(key(option('two'), 'ArrowRight')).toBe(true);
    expect(key(option('two'), 'ArrowDown', { metaKey: true })).toBe(true);
    expect(document.activeElement).toBe(option('two'));
    // A nested control keeps the arrow keys.
    const nested = option('four').querySelector('button')!;
    nested.focus();
    expect(key(nested, 'ArrowUp')).toBe(true);
    expect(document.activeElement).toBe(nested);
    // Enter and Space select the focused option through its click.
    option('one').focus();
    key(option('one'), 'Enter');
    expect(option('one').getAttribute('aria-selected')).toBe('true');
    expect(option('two').getAttribute('aria-selected')).toBe('false');
    option('two').focus();
    key(option('two'), ' ');
    option('two').dispatchEvent(
      new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }),
    );
    expect(option('two').getAttribute('aria-selected')).toBe('true');
    // A re-render resets template tabindex; the wiring restores the stop.
    await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
    expect(stops()).toEqual(['one:-1', 'two:0', 'three:-1', 'four:-1']);
    stop();
    dispose();
    root.remove();
  });

  it('lets an app intercept any grid or listbox key with preventDefault', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <div>
        <List selectionMode="multiple" ariaLabel="Rows">
          {['a', 'b'].map((id) => (
            <ContentItem
              interactive
              action="pick"
              itemId={id}
              selectionMode="multiple"
            >
              {id}
            </ContentItem>
          ))}
        </List>
        <List selectionMode="single" ariaLabel="Options">
          {['c', 'd'].map((id) => (
            <ContentItem
              interactive
              action="pick"
              itemId={id}
              selectionMode="single"
            >
              {id}
            </ContentItem>
          ))}
        </List>
      </div>,
    );
    document.body.append(root);
    const clicks: string[] = [];
    root.addEventListener('click', (event) => {
      clicks.push((event.target as HTMLElement).dataset.itemId!);
    });
    // The app's own handler, registered before wiring, claims every key on
    // item "a" and "c"; Kerf leaves a prevented event alone.
    const claimed = new Set(['a', 'c']);
    root.addEventListener('keydown', (event) => {
      if (claimed.has((event.target as HTMLElement).dataset.itemId!))
        event.preventDefault();
    });
    const stop = wireContentItems(root);
    const item = (id: string) =>
      root.querySelector<HTMLElement>(`[data-item-id="${id}"]`)!;
    for (const id of ['a', 'c']) {
      item(id).focus();
      for (const name of ['ArrowDown', 'End', 'Enter', ' ']) {
        item(id).dispatchEvent(
          new KeyboardEvent('keydown', {
            key: name,
            bubbles: true,
            cancelable: true,
          }),
        );
        expect(document.activeElement).toBe(item(id));
      }
      item(id).dispatchEvent(
        new KeyboardEvent('keyup', { key: ' ', bubbles: true }),
      );
      expect(item(id).hasAttribute('data-kui-pressed')).toBe(false);
    }
    expect(clicks).toEqual([]);
    // Unclaimed items keep Kerf's behavior: grid and listbox alike.
    for (const [from, to] of [
      ['b', 'a'],
      ['d', 'c'],
    ] as const) {
      item(from).focus();
      item(from).dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowUp',
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(document.activeElement).toBe(item(to));
    }
    stop();
    root.remove();
  });

  it('forwards the activating key modifiers on the activation click', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <List selectionMode="multiple" ariaLabel="Messages">
        <ContentItem
          interactive
          action="pick"
          itemId="one"
          selectionMode="multiple"
        >
          One
        </ContentItem>
        <ContentItem
          interactive
          action="pick"
          itemId="two"
          selectionMode="multiple"
        >
          Two
        </ContentItem>
      </List>,
    );
    document.body.append(root);
    const first = root.querySelector<HTMLElement>('[data-item-id="one"]')!;
    const second = root.querySelector<HTMLElement>('[data-item-id="two"]')!;
    const clicks: string[] = [];
    root.addEventListener('click', (event) => {
      const id = (event.target as HTMLElement).dataset.itemId;
      const flags = (['shiftKey', 'ctrlKey', 'metaKey', 'altKey'] as const)
        .filter((flag) => event[flag])
        .join('+');
      clicks.push(`${id}:${flags || 'plain'}:${event instanceof MouseEvent}`);
    });
    const stop = wireContentItems(root);
    const press = (
      target: HTMLElement,
      type: 'keydown' | 'keyup',
      key: string,
      init: KeyboardEventInit = {},
    ) =>
      target.dispatchEvent(
        new KeyboardEvent(type, {
          key,
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );

    first.focus();
    press(first, 'keydown', 'Enter');
    press(first, 'keydown', 'Enter', { shiftKey: true });
    press(first, 'keydown', 'Enter', { ctrlKey: true });
    press(first, 'keydown', 'Enter', { metaKey: true });
    // Space activates on release with the modifiers held at press, even if
    // the modifier is released first.
    press(first, 'keydown', ' ', { shiftKey: true });
    press(first, 'keyup', ' ');
    press(first, 'keydown', ' ', { metaKey: true });
    press(first, 'keyup', ' ', { metaKey: true });
    press(first, 'keydown', 'Spacebar', { ctrlKey: true, shiftKey: true });
    press(first, 'keyup', 'Spacebar');
    expect(clicks).toEqual([
      'one:plain:true',
      'one:shiftKey:true',
      'one:ctrlKey:true',
      'one:metaKey:true',
      'one:shiftKey:true',
      'one:metaKey:true',
      'one:shiftKey+ctrlKey:true',
    ]);

    // Shift+Arrow still moves focus for range extension; Cmd/Ctrl+Arrow and
    // Alt-modified activation keys are left to the platform.
    expect(press(first, 'keydown', 'ArrowDown', { shiftKey: true })).toBe(
      false,
    );
    expect(document.activeElement).toBe(second);
    expect(press(second, 'keydown', 'ArrowUp', { metaKey: true })).toBe(true);
    expect(press(second, 'keydown', 'Home', { ctrlKey: true })).toBe(true);
    expect(document.activeElement).toBe(second);
    expect(press(second, 'keydown', 'Enter', { altKey: true })).toBe(true);
    expect(press(second, 'keydown', ' ', { altKey: true })).toBe(true);
    expect(second.dataset.kuiPressed).toBeUndefined();
    expect(clicks).toHaveLength(7);
    stop();
    root.remove();
  });

  it('does not activate the card for a native control inside a custom-element shadow root', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <ContentItem interactive action="pick" itemId="card">
        Card
      </ContentItem>,
    );
    document.body.append(root);
    const item = root.querySelector<HTMLElement>('[data-item-id="card"]')!;
    const host = document.createElement('x-card-action');
    const shadow = host.attachShadow({ mode: 'open' });
    const button = document.createElement('button');
    button.textContent = 'Nested action';
    shadow.append(button);
    item.append(host);
    let cardClicks = 0;
    item.addEventListener('click', (event) => {
      if (event.target === item) cardClicks++;
    });
    const stop = wireContentItems(root);
    for (const key of ['Enter', ' ']) {
      button.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
      button.dispatchEvent(
        new KeyboardEvent('keyup', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
    }
    expect(cardClicks).toBe(0);
    expect(item.dataset.kuiPressed).toBeUndefined();

    item.focus();
    item.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    expect(cardClicks).toBe(1);
    stop();
    root.remove();
  });

  it('cancels pending Space when the target changes or leaves the wired root', () => {
    const outer = document.createElement('div');
    outer.innerHTML = String(
      <>
        <ContentItem interactive action="pick" itemId="first">
          First
        </ContentItem>
        <ContentItem interactive action="pick" itemId="second">
          Second
        </ContentItem>
      </>,
    );
    document.body.append(outer);
    const first = outer.querySelector<HTMLElement>('[data-item-id="first"]')!;
    const second = outer.querySelector<HTMLElement>('[data-item-id="second"]')!;
    const ids: string[] = [];
    outer.addEventListener('click', (event) => {
      ids.push((event.target as HTMLElement).dataset.itemId ?? '');
    });
    const stop = wireContentItems(outer);
    first.focus();
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', bubbles: true }),
    );
    second.dispatchEvent(
      new KeyboardEvent('keyup', { key: ' ', bubbles: true }),
    );
    expect(ids).toEqual([]);
    expect(first.dataset.kuiPressed).toBeUndefined();

    stop();

    const inner = document.createElement('div');
    first.append(inner);
    const stopInner = wireContentItems(inner);
    inner.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    expect(ids).toEqual([]);
    stopInner();
    outer.remove();
  });
});

describe('multi-select grid rows', () => {
  const flush = () =>
    new Promise((resolve) => globalThis.setTimeout(resolve, 0));

  it('renders a non-selectable gridRow with a gridcell and no tab stop', () => {
    const host = document.createElement('div');
    host.innerHTML = String(
      <ContentItem gridRow>
        <button type="button">Expand</button>
      </ContentItem>,
    );
    const row = host.firstElementChild as HTMLElement;
    expect(row.getAttribute('role')).toBe('row');
    expect(row.dataset.gridRow).toBe('true');
    expect(row.hasAttribute('aria-selected')).toBe(false);
    expect(row.hasAttribute('tabindex')).toBe(false);
    expect(row.firstElementChild?.getAttribute('role')).toBe('gridcell');
    expect(row.querySelector('button')?.textContent).toBe('Expand');
  });

  it('roves one tab stop across selectable rows and restores it after a re-render', async () => {
    const selected = signal<string[]>(['b']);
    const showC = signal(true);
    const root = document.createElement('div');
    document.body.append(root);
    const dispose = mount(root, () => (
      <List selectionMode="multiple" ariaLabel="Messages">
        {(['a', 'b', ...(showC.value ? ['c'] : [])] as string[]).map((id) => (
          <ContentItem
            interactive
            action="pick"
            itemId={id}
            selectionMode="multiple"
            selected={selected.value.includes(id)}
          >
            {id}
          </ContentItem>
        ))}
        <ContentItem gridRow>
          <button type="button">Show activity</button>
        </ContentItem>
        <ContentItem
          interactive
          action="pick"
          itemId="d"
          selectionMode="multiple"
          disabled
        >
          d
        </ContentItem>
      </List>
    ));
    const stop = wireContentItems(root);
    const row = (id: string) =>
      root.querySelector<HTMLElement>(`[data-item-id="${id}"]`)!;
    const stops = () =>
      ['a', 'b', 'c', 'd']
        .filter((id) => root.querySelector(`[data-item-id="${id}"]`))
        .map((id) => `${id}:${row(id).getAttribute('tabindex')}`);
    // The first selected row is the only tab stop; disabled stays out.
    expect(stops()).toEqual(['a:-1', 'b:0', 'c:-1', 'd:-1']);
    // Focus moves the stop.
    row('c').focus();
    expect(stops()).toEqual(['a:-1', 'b:-1', 'c:0', 'd:-1']);
    // A re-render resets template tabindex; the wiring restores the stop.
    selected.value = ['a'];
    await flush();
    expect(stops()).toEqual(['a:-1', 'b:-1', 'c:0', 'd:-1']);
    // Removing the active row falls back to the first selected row.
    showC.value = false;
    await flush();
    expect(stops()).toEqual(['a:0', 'b:-1', 'd:-1']);
    // Arrow keys still move focus and carry the stop with them.
    row('a').focus();
    row('a').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    expect(document.activeElement).toBe(row('b'));
    expect(stops()).toEqual(['a:-1', 'b:0', 'd:-1']);
    // Disposal stops managing the stop.
    stop();
    selected.value = [];
    await flush();
    expect(row('a').getAttribute('tabindex')).toBe('0');
    dispose();
    root.remove();
  });

  it('ignores focus outside a multi-select grid', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <ContentItem interactive action="pick" itemId="solo">
        Solo
      </ContentItem>,
    );
    document.body.append(root);
    const stop = wireContentItems(root);
    const solo = root.querySelector<HTMLElement>('[data-item-id="solo"]')!;
    solo.focus();
    expect(solo.getAttribute('tabindex')).toBe('0');
    stop();
    root.remove();
  });
});
