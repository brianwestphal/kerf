import { mount, signal } from 'kerfjs';
import { delegateActions } from 'kerfjs/actions';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { installPopupMenus } from '../../src/components/actions/popup-menu/internal/popup-menu-controller.js';
import { POPUP_MENU_OPEN_EVENT } from '../../src/components/actions/popup-menu/internal/popup-menu-events.js';
import { ListTreeItem } from '../../src/components/collections/list-item/parts/tree-item.js';
import {
  type TreeListSelectionChange,
  wireTreeList,
  type WireTreeListOptions,
} from '../../src/components/collections/tree-list/wiring/wire-tree-list.js';
import {
  installPopoverPolyfill,
  isShown,
  resetPopovers,
} from './helpers/popover.js';

const disposers: (() => void)[] = [];

beforeAll(() => {
  installPopoverPolyfill();
  installPopupMenus();
});

afterEach(() => {
  disposers
    .splice(0)
    .reverse()
    .forEach((dispose) => dispose());
  resetPopovers();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

interface FixtureOptions {
  readonly selected?: readonly string[];
  readonly anchor?: string;
  readonly apple?: boolean;
  readonly multiple?: boolean;
  readonly wire?: boolean;
  readonly replaceTree?: boolean;
  readonly lastMenuDisabled?: boolean;
}

function fixture({
  selected = [],
  anchor,
  apple = false,
  multiple = true,
  wire = true,
  replaceTree = false,
  lastMenuDisabled = false,
}: FixtureOptions = {}) {
  vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue(
    apple ? 'MacIntel' : 'Linux',
  );
  const root = document.createElement('div');
  document.body.append(root);
  const selection = signal({ selected, anchor });
  const revision = signal(0);
  const rows = ['first', 'disabled', 'middle', 'last', 'plain'];
  const liveTree = () => root.querySelector<HTMLElement>('[role="tree"]')!;
  const row = (id: string) =>
    root.querySelector<HTMLElement>(`[role="treeitem"][data-item-id="${id}"]`)!;
  const stopMount = mount(root, () => {
    const state = selection.value;
    return (
      <div
        class="kui-tree-list"
        role="tree"
        data-tree-list-id="test-tree"
        data-key={String(revision.value)}
        aria-multiselectable={multiple ? 'true' : undefined}
        data-kui-tree-selected-ids={JSON.stringify(state.selected)}
        data-kui-tree-selection-anchor={state.anchor}
      >
        {rows.map((id) => (
          <ListTreeItem
            itemId={id}
            label={id}
            action="choose"
            toggleAction="expand"
            level={1}
            position={rows.indexOf(id) + 1}
            setSize={rows.length}
            density="default"
            expandable={id === 'first'}
            expanded={false}
            selected={state.selected.includes(id)}
            focusable={id === (state.selected[0] ?? 'first')}
            disabled={id === 'disabled'}
            trailing={
              id === 'first' ? (
                <span data-action="nested">Info</span>
              ) : undefined
            }
            menu={
              id === 'plain'
                ? undefined
                : {
                    label: `Actions for ${id}`,
                    icon: <span>…</span>,
                    disabled: id === 'last' && lastMenuDisabled,
                    primaryId: `primary-${id}`,
                    items: [{ label: 'Open', action: 'open' }],
                  }
            }
          />
        ))}
      </div>
    );
  });
  const legacy = vi.fn();
  const expand = vi.fn();
  const nested = vi.fn();
  const actions = delegateActions(root, 'click', {
    choose: legacy,
    expand,
    nested,
  });
  const changed = vi.fn((change: TreeListSelectionChange) => {
    selection.value = { selected: change.selected, anchor: change.anchor };
    if (replaceTree) revision.value++;
  });
  const options: WireTreeListOptions = wire
    ? { onSelectionChange: changed }
    : {};
  const stopWire = wireTreeList(root, options);
  disposers.push(stopMount, actions, stopWire);
  const mouse = (
    target: Element,
    init: MouseEventInit = {},
    type = 'click',
  ) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  };
  const primary = (id: string) =>
    row(id).querySelector('.kui-list-item__tree-primary') ?? row(id);
  const key = (
    value: string,
    init: KeyboardEventInit = {},
    target = document.activeElement!,
  ) => {
    const event = new KeyboardEvent('keydown', {
      key: value,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  };
  const trigger = (id: string) =>
    row(id).querySelector<HTMLButtonElement>(
      '[data-kui-tree-row-menu] > button',
    )!;
  const panel = (id: string) =>
    row(id).querySelector<HTMLElement>(
      '[data-kui-tree-row-menu] > [role="menu"]',
    )!;
  return {
    root,
    row,
    primary,
    key,
    mouse,
    changed,
    legacy,
    expand,
    nested,
    selection,
    liveTree,
    trigger,
    panel,
    stopWire,
  };
}

describe('wireTreeList multiple selection', () => {
  it.each([
    { apple: true, toggle: { metaKey: true }, otherKey: { ctrlKey: true } },
    { apple: false, toggle: { ctrlKey: true }, otherKey: { metaKey: true } },
  ])(
    'normalizes desktop modifiers and covers the legacy primary action ($apple)',
    ({ apple, toggle, otherKey }) => {
      const { row, primary, mouse, changed, legacy, expand, nested, key } =
        fixture({ apple, selected: ['hidden', 'first'], anchor: 'first' });
      mouse(primary('middle'), toggle);
      expect(changed).toHaveBeenLastCalledWith({
        treeId: 'test-tree',
        selected: ['first', 'middle', 'hidden'],
        anchor: 'middle',
        gesture: 'toggle',
      });
      mouse(primary('first'), toggle);
      expect(changed).toHaveBeenLastCalledWith({
        treeId: 'test-tree',
        selected: ['middle', 'hidden'],
        anchor: 'first',
        gesture: 'toggle',
      });
      mouse(primary('last'), { shiftKey: true });
      expect(changed).toHaveBeenLastCalledWith({
        treeId: 'test-tree',
        selected: ['first', 'middle', 'last'],
        anchor: 'first',
        gesture: 'extend',
      });
      mouse(primary('first'), otherKey);
      expect(changed).toHaveBeenLastCalledWith({
        treeId: 'test-tree',
        selected: ['first'],
        anchor: 'first',
        gesture: 'replace',
      });
      expect(key('a', toggle).defaultPrevented).toBe(true);
      expect(changed).toHaveBeenLastCalledWith({
        treeId: 'test-tree',
        selected: ['first', 'middle', 'last', 'plain'],
        anchor: 'first',
        gesture: 'all',
      });
      const disabled = primary('disabled');
      mouse(disabled);
      mouse(primary('last'), { button: 1 });
      const ignored = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      ignored.preventDefault();
      primary('last').dispatchEvent(ignored);
      expect(legacy).toHaveBeenCalledTimes(2);
      legacy.mockClear();
      mouse(row('first').querySelector('.kui-list-item__disclosure')!);
      mouse(row('first').querySelector('[data-action="nested"]')!);
      expect(expand).toHaveBeenCalledOnce();
      expect(nested).toHaveBeenCalledOnce();
      expect(changed).toHaveBeenCalledTimes(5);
      expect(legacy).not.toHaveBeenCalled();
    },
  );

  it('moves focus separately and extends from the focused row when no visible anchor survives', () => {
    const { row, key, changed, legacy, selection } = fixture({
      selected: ['hidden'],
      anchor: 'hidden',
    });
    row('first').focus();
    key('ArrowDown');
    expect(document.activeElement).toBe(row('disabled'));
    key('ArrowUp');
    expect(document.activeElement).toBe(row('first'));
    expect(changed).not.toHaveBeenCalled();
    expect(key('ArrowDown', { shiftKey: true }).defaultPrevented).toBe(true);
    expect(selection.value).toEqual({
      selected: ['first', 'middle'],
      anchor: 'first',
    });
    expect(document.activeElement).toBe(row('middle'));
    expect(row('middle').tabIndex).toBe(0);
    expect(row('first').tabIndex).toBe(-1);
    key('End', { shiftKey: true });
    expect(selection.value.selected).toEqual([
      'first',
      'middle',
      'last',
      'plain',
    ]);
    key('ArrowUp', { shiftKey: true });
    expect(selection.value.selected).toEqual(['first', 'middle', 'last']);
    key('Home', { shiftKey: true });
    expect(selection.value.selected).toEqual(['first']);
    key('ArrowUp', { shiftKey: true });
    expect(changed).toHaveBeenCalledTimes(4);
    key('End');
    expect(selection.value.selected).toEqual(['first']);
    key('Enter');
    expect(selection.value.selected).toEqual(['plain']);
    key(' ', { repeat: true });
    expect(changed).toHaveBeenCalledTimes(5);
    key(' ', { ctrlKey: true });
    expect(selection.value.selected).toEqual([]);
    row('disabled').focus();
    expect(key('Enter').defaultPrevented).toBe(true);
    key('a', { ctrlKey: true });
    expect(selection.value).toEqual({
      selected: ['first', 'middle', 'last', 'plain'],
      anchor: 'plain',
    });
    expect(legacy).not.toHaveBeenCalled();
  });

  it('keeps focus and a roving tab stop when the controlled callback replaces the tree', () => {
    const { row, primary, mouse, liveTree, key } = fixture({
      replaceTree: true,
    });
    const original = liveTree();
    mouse(primary('last'));
    expect(liveTree()).not.toBe(original);
    expect(document.activeElement).toBe(row('last'));
    expect(row('last').tabIndex).toBe(0);
    row('disabled').focus();
    key('a', { ctrlKey: true });
    expect(document.activeElement).toBe(row('disabled'));
    expect(row('disabled').tabIndex).toBe(0);
  });

  it('scopes a trailing trigger before the popover opens, preserving the active group', () => {
    const { trigger, panel, changed, selection, mouse, key, row } = fixture({
      selected: ['first', 'middle'],
      anchor: 'first',
    });
    const first = trigger('first');
    mouse(first);
    expect(isShown(panel('first'))).toBe(true);
    expect(changed).not.toHaveBeenCalled();
    expect(selection.value.selected).toEqual(['first', 'middle']);
    const last = trigger('last');
    const openedWith: string[][] = [];
    panel('last').addEventListener('beforetoggle', (event) => {
      if ((event as ToggleEvent).newState === 'open')
        openedWith.push([...selection.value.selected]);
    });
    mouse(last);
    expect(openedWith).toEqual([['last']]);
    expect(isShown(panel('last'))).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
    expect(row('last').tabIndex).toBe(0);
    key('ArrowDown', {}, trigger('middle'));
    expect(selection.value.selected).toEqual(['middle']);
    expect(isShown(panel('middle'))).toBe(true);
    mouse(trigger('middle'));
    expect(isShown(panel('middle'))).toBe(false);
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('scopes context actions before the request and opens the replacement row menu', () => {
    const { root, row, trigger, panel, changed, selection, key, mouse } =
      fixture({
        selected: ['first', 'middle'],
        anchor: 'first',
        replaceTree: true,
      });
    const requests: string[][] = [];
    root.addEventListener(
      POPUP_MENU_OPEN_EVENT,
      () => requests.push([...selection.value.selected]),
      true,
    );
    expect(
      mouse(row('middle'), { clientX: 9, clientY: 10 }, 'contextmenu')
        .defaultPrevented,
    ).toBe(true);
    expect(requests).toEqual([['first', 'middle']]);
    expect(changed).not.toHaveBeenCalled();
    expect(isShown(panel('middle'))).toBe(true);
    expect(mouse(trigger('last'), {}, 'contextmenu').defaultPrevented).toBe(
      false,
    );
    expect(mouse(row('last'), {}, 'contextmenu').defaultPrevented).toBe(true);
    expect(requests.at(-1)).toEqual(['last']);
    expect(isShown(panel('last'))).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
    row('first').focus();
    expect(key('F10', { shiftKey: true }).defaultPrevented).toBe(true);
    expect(requests.at(-1)).toEqual(['first']);
    expect(isShown(panel('first'))).toBe(true);
    expect(changed).toHaveBeenCalledTimes(2);
    const observed = vi.fn(() => selection.value.selected);
    root.addEventListener('contextmenu', observed);
    expect(mouse(row('plain'), {}, 'contextmenu').defaultPrevented).toBe(false);
    expect(observed).toHaveLastReturnedWith(['first']);
    expect(mouse(row('disabled'), {}, 'contextmenu').defaultPrevented).toBe(
      false,
    );
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('leaves the selection alone when the invoked row has no enabled menu', () => {
    const { row, trigger, mouse, key, changed, selection } = fixture({
      selected: ['first', 'middle'],
      lastMenuDisabled: true,
    });
    for (const id of ['plain', 'last']) {
      expect(mouse(row(id), {}, 'contextmenu').defaultPrevented).toBe(false);
      row(id).focus();
      expect(key('F10', { shiftKey: true }).defaultPrevented).toBe(false);
      expect(key('ContextMenu').defaultPrevented).toBe(false);
    }
    expect(trigger('last').disabled).toBe(true);
    expect(changed).not.toHaveBeenCalled();
    expect(selection.value.selected).toEqual(['first', 'middle']);
  });

  it.each([true, false])(
    'leaves context activation unhandled when the selection update removes its menu (remove tree: %s)',
    (removeTree) => {
      const { row, liveTree, mouse, changed } = fixture();
      changed.mockImplementationOnce(() => {
        const tree = liveTree();
        if (removeTree) tree.remove();
        else {
          const replacement = tree.cloneNode(true) as HTMLElement;
          replacement
            .querySelector('[data-item-id="last"] > [data-kui-tree-row-menu]')!
            .remove();
          tree.replaceWith(replacement);
        }
      });
      expect(mouse(row('last'), {}, 'contextmenu').defaultPrevented).toBe(
        false,
      );
      expect(changed).toHaveBeenCalledOnce();
    },
  );

  it('reopens the replacement trailing popup when the app rebuilds its tree', () => {
    const { trigger, panel, mouse, changed } = fixture({ replaceTree: true });
    const former = trigger('last');
    mouse(former);
    expect(trigger('last')).not.toBe(former);
    expect(isShown(panel('last'))).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('honors a prevented key and only selects enabled rows when selecting all', () => {
    const { liveTree, row, key, changed, selection } = fixture({
      selected: ['hidden'],
      anchor: 'hidden',
    });
    row('first').focus();
    const prevented = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    row('first').dispatchEvent(prevented);
    expect(changed).not.toHaveBeenCalled();
    row('disabled').focus();
    key('a', { ctrlKey: true });
    expect(selection.value.anchor).toBe('first');
    const locked = row('disabled');
    liveTree().replaceChildren(locked);
    locked.focus();
    expect(key('a', { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('lets an application remove the tree during a trailing menu selection', () => {
    const { liveTree, trigger, mouse, changed } = fixture();
    changed.mockImplementationOnce(() => liveTree().remove());
    mouse(trigger('last'));
    expect(changed).toHaveBeenCalledOnce();
    expect(liveTree()).toBeNull();
  });

  it.each([{ multiple: false }, { wire: false }])(
    'leaves the legacy path available without the multiple-selection contract (%j)',
    (options) => {
      const { primary, row, key, mouse, legacy, changed, stopWire, panel } =
        fixture(options);
      mouse(primary('middle'));
      row('last').focus();
      key('Enter');
      expect(mouse(row('last'), {}, 'contextmenu').defaultPrevented).toBe(true);
      expect(isShown(panel('last'))).toBe(true);
      stopWire();
      mouse(primary('first'));
      expect(legacy).toHaveBeenCalledTimes(3);
      expect(changed).not.toHaveBeenCalled();
    },
  );

  it('reads only string ids and tolerates unavailable selection metadata', () => {
    const { liveTree, mouse, primary, selection, stopWire, changed, legacy } =
      fixture();
    delete liveTree().dataset.kuiTreeSelectedIds;
    mouse(primary('first'), { ctrlKey: true });
    expect(selection.value.selected).toEqual(['first']);
    liveTree().dataset.kuiTreeSelectedIds = '{"broken":true}';
    mouse(primary('middle'), { ctrlKey: true });
    expect(selection.value.selected).toEqual(['middle']);
    liveTree().dataset.kuiTreeSelectedIds = '["unknown",null,42]';
    mouse(primary('middle'), { ctrlKey: true });
    expect(selection.value.selected).toEqual(['middle', 'unknown']);
    liveTree().dataset.kuiTreeSelectedIds = '{';
    mouse(primary('last'), { ctrlKey: true });
    expect(selection.value.selected).toEqual(['last']);
    stopWire();
    mouse(primary('last'));
    expect(changed).toHaveBeenCalledTimes(4);
    expect(legacy).toHaveBeenCalledOnce();
  });
});
