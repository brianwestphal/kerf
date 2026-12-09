// KF-ECR4XG: TreeList's model, markup, and keyboard wiring, including the
// expand → move → collapse → re-render sequences a tree goes through.
import { each, mount, signal } from 'kerfjs';
import { delegateActions } from 'kerfjs/actions';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { POPUP_MENU_OPEN_EVENT } from '../../src/components/actions/popup-menu/internal/popup-menu-events.js';
import { ListTreeItem } from '../../src/components/collections/list-item/parts/tree-item.js';
import {
  moveTreeListNode,
  TreeList,
  type TreeListNode,
  treeListPath,
  treeListRows,
} from '../../src/components/collections/tree-list/tree-list.js';
import {
  treeListExternalDrop,
  type TreeListMove,
  wireTreeList,
} from '../../src/components/collections/tree-list/wiring/wire-tree-list.js';

const nodes: TreeListNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'button', label: 'button.tsx' },
          { id: 'badge', label: 'badge.tsx', disabled: true },
        ],
      },
      { id: 'index', label: 'index.ts' },
    ],
  },
  { id: 'docs', label: 'docs', hasChildren: true },
  { id: 'readme', label: 'README.md' },
];

describe('treeListRows', () => {
  it('shows top-level nodes and the children of expanded ones, depth first', () => {
    expect(treeListRows(nodes, []).map((row) => row.node.id)).toEqual([
      'src',
      'docs',
      'readme',
    ]);
    const rows = treeListRows(nodes, new Set(['src', 'components']));
    expect(
      rows.map((row) => [row.node.id, row.level, row.position, row.setSize]),
    ).toEqual([
      ['src', 1, 1, 3],
      ['components', 2, 1, 2],
      ['button', 3, 1, 2],
      ['badge', 3, 2, 2],
      ['index', 2, 2, 2],
      ['docs', 1, 2, 3],
      ['readme', 1, 3, 3],
    ]);
    expect(rows[1]).toMatchObject({
      parentId: 'src',
      expandable: true,
      expanded: true,
    });
    expect(rows[0]).not.toHaveProperty('parentId');
    // A lazy node expands without rendering children it has not loaded.
    expect(
      treeListRows(nodes, ['docs']).find((row) => row.node.id === 'docs'),
    ).toMatchObject({ expandable: true, expanded: true });
    // An expanded id for a node with no children changes nothing.
    expect(treeListRows(nodes, ['readme'])[2]).toMatchObject({
      expandable: false,
      expanded: false,
    });
    // A collapsed parent hides an expanded descendant.
    expect(treeListRows(nodes, ['components'])).toHaveLength(3);
  });

  it('finds the path to a node', () => {
    expect(treeListPath(nodes, 'badge')).toEqual([
      'src',
      'components',
      'badge',
    ]);
    expect(treeListPath(nodes, 'readme')).toEqual(['readme']);
    expect(treeListPath(nodes, 'missing')).toEqual([]);
  });
});

describe('TreeList reconciliation', () => {
  it('updates multiple selections in keyed rows without replacing their elements', () => {
    const host = document.createElement('div');
    const selected = signal<readonly string[]>(['index', 'readme']);
    const dispose = mount(host, () =>
      TreeList({
        id: 'multi',
        label: 'Files',
        nodes,
        expanded: ['src'],
        keyedRows: true,
        selectionMode: 'multiple',
        selected: selected.value,
        action: 'pick',
        toggleAction: 'toggle',
      }),
    );
    const readme = host.querySelector('[data-item-id="readme"]');
    expect(readme?.getAttribute('aria-selected')).toBe('true');
    selected.value = ['index'];
    expect(host.querySelector('[data-item-id="readme"]')).toBe(readme);
    expect(readme?.getAttribute('aria-selected')).toBe('false');
    dispose();
  });

  it('refreshes mutated application nodes in default markup mode', () => {
    const host = document.createElement('div');
    const mutable = { id: 'node', label: 'Before' };
    const revision = signal(0);
    const dispose = mount(host, () => {
      void revision.value;
      return TreeList({
        id: 'mutable',
        label: 'Files',
        nodes: [mutable],
        expanded: [],
        action: 'pick',
        toggleAction: 'toggle',
      });
    });
    mutable.label = 'After';
    revision.value += 1;
    expect(host.querySelector('[role="treeitem"]')?.textContent).toContain(
      'After',
    );
    dispose();
  });

  it.each([false, true])(
    'accepts unusual valid HTML ids (keyedRows=%s)',
    (keyedRows) => {
      const host = document.createElement('div');
      const expanded = signal<readonly string[]>(['src']);
      const dispose = mount(host, () =>
        TreeList({
          id: 'files--設計🔨',
          label: 'Files',
          nodes,
          expanded: expanded.value,
          keyedRows,
          action: 'pick',
          toggleAction: 'toggle',
        }),
      );
      expect(host.querySelector('[role="tree"]')?.id).toBe('files--設計🔨');
      expanded.value = [];
      expect(
        host
          .querySelector('[data-item-id="src"]')
          ?.getAttribute('aria-expanded'),
      ).toBe('false');
      dispose();
    },
  );

  it('composes inside an outer each row and updates with the outer row', () => {
    const host = document.createElement('div');
    const groups = signal([
      { id: 'group', nodes: [{ id: 'first', label: 'First' }] },
    ]);
    const dispose = mount(host, () => (
      <section>
        {each(
          groups.value,
          (group) => (
            <article data-key={group.id}>
              <TreeList
                id={`tree--${group.id}`}
                label="Files"
                nodes={group.nodes}
                expanded={[]}
                action="pick"
                toggleAction="toggle"
              />
            </article>
          ),
          { key: 'groups' },
        )}
      </section>
    ));
    expect(host.querySelector('[role="treeitem"]')?.textContent).toContain(
      'First',
    );
    groups.value = [
      { id: 'group', nodes: [{ id: 'second', label: 'Second' }] },
    ];
    expect(host.querySelector('[data-item-id="first"]')).toBeNull();
    expect(
      host.querySelector('[data-item-id="second"]')?.textContent,
    ).toContain('Second');
    dispose();
  });

  it('reuses unchanged branch content when another folder is collapsed', () => {
    let reads = 0;
    const untouched: TreeListNode = {
      id: 'untouched',
      get label() {
        reads += 1;
        return 'Untouched';
      },
    };
    const stableNodes = [
      {
        id: 'folder',
        label: 'Folder',
        children: [{ id: 'child', label: 'Child' }],
      },
      untouched,
    ];
    const expanded = signal<readonly string[]>(['folder']);
    const host = document.createElement('div');
    document.body.append(host);
    const dispose = mount(host, () =>
      TreeList({
        id: 'memo-tree',
        keyedRows: true,
        label: 'Files',
        nodes: stableNodes,
        expanded: expanded.value,
        action: 'select',
        toggleAction: 'toggle',
      }),
    );
    const original = host.querySelector('[data-item-id="untouched"]');
    const initialReads = reads;
    expanded.value = [];
    expect(reads).toBe(initialReads);
    expect(host.querySelector('[data-item-id="untouched"]')).toBe(original);
    expect(
      host
        .querySelector('[data-item-id="folder"]')
        ?.getAttribute('aria-expanded'),
    ).toBe('false');
    expect(host.querySelector('[data-item-id="child"]')).toBeNull();
    expanded.value = ['folder'];
    expect(host.querySelector('[data-item-id="child"]')).not.toBeNull();
    expect(reads).toBe(initialReads);
    dispose();
    host.remove();
  });
});

describe('TreeList markup', () => {
  const render = (props: Partial<Parameters<typeof TreeList>[0]> = {}) => {
    const host = document.createElement('div');
    host.innerHTML = String(
      TreeList({
        id: 'files',
        label: 'Files',
        nodes,
        expanded: ['src'],
        action: 'pick',
        toggleAction: 'toggle',
        ...props,
      }),
    );
    return host.firstElementChild as HTMLElement;
  };

  it('gives a row menu a separate trigger while keeping the treeitem name and focus', () => {
    const tree = render({
      nodes: [
        {
          id: 'some:project',
          label: 'Platform',
          trailingMenu: {
            label: 'Actions for Platform',
            icon: <span>…</span>,
            items: [{ label: 'Show project', action: 'show-project' }],
          },
        },
      ],
    });
    const row = tree.firstElementChild!;
    const primary = row.querySelector('[data-action="pick"]')!;
    const trigger = row.querySelector('[aria-haspopup="menu"]')!;
    expect(row.getAttribute('aria-labelledby')).toBe(primary.id);
    expect(primary.textContent).toBe('Platform');
    expect(row.getAttribute('tabindex')).toBe('0');
    expect(trigger.getAttribute('tabindex')).toBe('-1');
    expect(primary.contains(trigger)).toBe(false);
    expect(row.hasAttribute('data-action')).toBe(false);
  });

  it('owns its divider-free tree-row marker over caller attributes', () => {
    const host = document.createElement('div');
    host.innerHTML = String(
      ListTreeItem({
        itemId: 'owned',
        label: 'Owned',
        level: 1,
        position: 1,
        setSize: 1,
        expandable: false,
        expanded: false,
        selected: false,
        focusable: true,
        density: 'standard',
        action: 'pick',
        toggleAction: 'toggle',
        rootAttributes: {
          'data-kui-tree-row': 'caller',
          'data-divider': 'both',
        },
      }),
    );
    const row = host.firstElementChild!;
    expect(row.getAttribute('data-kui-tree-row')).toBe('');
    expect(row.getAttribute('data-divider')).toBe('none');
  });

  it('renders an ARIA tree of ListItem treeitem rows', () => {
    const tree = render({ selected: 'index' });
    expect(tree.getAttribute('role')).toBe('tree');
    expect(tree.getAttribute('aria-label')).toBe('Files');
    expect(tree.dataset.component).toBe('tree-list');
    const rows = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    expect(rows.every((row) => row.hasAttribute('data-kui-tree-row'))).toBe(
      true,
    );
    expect(rows.every((row) => row.dataset.divider === 'none')).toBe(true);
    expect(rows.map((row) => row.dataset.itemId)).toEqual([
      'src',
      'components',
      'index',
      'docs',
      'readme',
    ]);
    const [src, components, index, docs, readme] = rows;
    expect(src!.className).toBe('kui-list-item');
    expect(src!.dataset.component).toBe('list-item');
    expect(src!.getAttribute('aria-expanded')).toBe('true');
    expect(components!.getAttribute('aria-expanded')).toBe('false');
    expect(components!.getAttribute('aria-level')).toBe('2');
    expect(components!.getAttribute('style')).toBe(
      '--_kui-list-item-tree-level:2',
    );
    expect(readme!.hasAttribute('aria-expanded')).toBe(false);
    expect(docs!.getAttribute('aria-posinset')).toBe('2');
    expect(docs!.getAttribute('aria-setsize')).toBe('3');
    expect(index!.getAttribute('aria-selected')).toBe('true');
    expect(src!.getAttribute('aria-selected')).toBe('false');
    // One Tab stop: the selected row.
    expect(rows.map((row) => row.tabIndex)).toEqual([-1, -1, 0, -1, -1]);
    expect(src!.dataset.action).toBe('pick');
    const arrow = src!.querySelector<HTMLElement>(
      '.kui-list-item__disclosure',
    )!;
    expect(arrow.dataset.action).toBe('toggle');
    expect(arrow.dataset.itemId).toBe('src');
    expect(arrow.getAttribute('aria-hidden')).toBe('true');
    expect(arrow.querySelector('[data-component="disclosure-arrow"]')).not.toBe(
      null,
    );
    // A leaf keeps the disclosure column but has no arrow or toggle.
    const leaf = readme!.querySelector<HTMLElement>(
      '.kui-list-item__disclosure',
    )!;
    expect(leaf.childElementCount).toBe(0);
    expect(leaf.hasAttribute('data-action')).toBe(false);
  });

  it('puts the Tab stop on a hidden selection’s visible ancestor, or the first row', () => {
    const hidden = render({ selected: 'badge', expanded: [] });
    expect(
      hidden.querySelector<HTMLElement>('[tabindex="0"]')?.dataset.itemId,
    ).toBe('src');
    const none = render();
    expect(
      none.querySelector<HTMLElement>('[tabindex="0"]')?.dataset.itemId,
    ).toBe('src');
    expect(
      String(
        TreeList({
          id: 'e',
          label: 'Empty',
          nodes: [],
          expanded: [],
          action: 'a',
          toggleAction: 't',
        }),
      ),
    ).not.toContain('treeitem');
  });

  it('renders multiple selected ids, including a collapsed selection, and one Tab stop', () => {
    const tree = render({
      selectionMode: 'multiple',
      selected: ['badge', 'readme', 'index', 'readme'],
      selectionAnchor: 'index',
      rootAttributes: {
        'data-kui-tree-selected-ids': 'forged',
        'data-kui-tree-selection-anchor': 'forged',
      },
    });
    expect(tree.getAttribute('aria-multiselectable')).toBe('true');
    expect(tree.getAttribute('data-kui-tree-selected-ids')).toBe(
      '["badge","readme","index"]',
    );
    expect(tree.getAttribute('data-kui-tree-selection-anchor')).toBe('index');
    expect(
      [...tree.querySelectorAll<HTMLElement>('[aria-selected="true"]')].map(
        (row) => row.dataset.itemId,
      ),
    ).toEqual(['index', 'readme']);
    expect(
      [...tree.querySelectorAll<HTMLElement>('[tabindex="0"]')].map(
        (row) => row.dataset.itemId,
      ),
    ).toEqual(['index']);
  });

  it('starts at a visible selection when the multiple-selection anchor is missing from the tree', () => {
    const tree = render({
      selectionMode: 'multiple',
      selected: ['badge', 'readme'],
      selectionAnchor: 'removed',
    });
    expect(
      tree.querySelector<HTMLElement>('[tabindex="0"]')?.dataset.itemId,
    ).toBe('readme');
  });

  it('keeps a disabled row focusable but without actions', () => {
    const tree = render({
      expanded: ['src', 'components'],
      density: 'compact',
    });
    const badge = tree.querySelector<HTMLElement>('[data-item-id="badge"]')!;
    expect(badge.getAttribute('aria-disabled')).toBe('true');
    expect(badge.hasAttribute('disabled')).toBe(false);
    expect(badge.hasAttribute('data-action')).toBe(false);
    expect(badge.dataset.density).toBe('compact');
  });

  it('protects its own markers among the root attributes', () => {
    const tree = render({
      rootAttributes: { 'data-key': 'outline', 'data-component': 'forged' },
      className: 'wide',
    });
    expect(tree.dataset.key).toBe('outline');
    expect(tree.dataset.component).toBe('tree-list');
    expect(tree.className).toBe('kui-tree-list wide');
  });
});

describe('wireTreeList', () => {
  let cleanup: (() => void) | undefined;
  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    document.body.replaceChildren();
  });

  function open(
    initial: readonly string[] = [],
    treeNodes: readonly TreeListNode[] = nodes,
  ) {
    const root = document.createElement('div');
    document.body.append(root);
    const expanded = signal<ReadonlySet<string>>(new Set(initial));
    const selected = signal<string | undefined>(undefined);
    const picks: string[] = [];
    const dispose = mount(root, () => (
      <TreeList
        id="files"
        label="Files"
        nodes={treeNodes}
        expanded={expanded.value}
        selected={selected.value}
        action="pick"
        toggleAction="toggle"
      />
    ));
    const stopActions = delegateActions<HTMLElement>(root, 'click', {
      pick: (_event, target) => {
        picks.push(target.dataset.itemId!);
        selected.value = target.dataset.itemId;
      },
      toggle: (_event, target) => {
        const next = new Set(expanded.value);
        const id = target.dataset.itemId!;
        if (next.has(id)) next.delete(id);
        else next.add(id);
        expanded.value = next;
      },
    });
    const stopWire = wireTreeList(root);
    cleanup = () => {
      stopWire();
      stopActions();
      dispose();
    };
    const row = (id: string) =>
      root.querySelector<HTMLElement>(
        `[role="treeitem"][data-item-id="${id}"]`,
      )!;
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      });
      (document.activeElement as HTMLElement).dispatchEvent(event);
      return event;
    };
    const focused = () =>
      (document.activeElement as HTMLElement).dataset.itemId;
    return { root, row, press, focused, expanded, picks };
  }

  function openMenuTree() {
    const trailingMenu = {
      label: 'Actions for Platform',
      icon: <span>…</span>,
      items: [{ label: 'Show project', action: 'show-project' }],
    };
    const tree = open(
      [],
      [
        { id: 'project', label: 'Platform', trailingMenu },
        {
          id: 'disabled',
          label: 'Locked project',
          disabled: true,
          trailingMenu: { ...trailingMenu, placement: 'top-end' },
        },
        { id: 'plain', label: 'Plain row' },
      ],
    );
    const project = tree.row('project');
    const menu = project.querySelector<HTMLElement>(
      '[data-kui-tree-row-menu]',
    )!;
    const trigger = menu.querySelector('button')!;
    const panel = menu.querySelector('[role="menu"]')!;
    const opened = vi.fn((event: Event) => {
      trigger.setAttribute('aria-expanded', 'true');
      return (event as CustomEvent).detail;
    });
    const toggleMenu = (state: 'open' | 'closed') => {
      if (state === 'closed') trigger.setAttribute('aria-expanded', 'false');
      const event = new Event('toggle');
      Object.defineProperty(event, 'newState', { value: state });
      panel.dispatchEvent(event);
    };
    return { ...tree, project, menu, trigger, opened, toggleMenu };
  }

  it('opens the active row menu by keyboard and restores row focus on close', () => {
    const { project, menu, trigger, opened, press, toggleMenu, picks } =
      openMenuTree();
    project.focus();
    // An unregistered menu leaves the platform context behavior available.
    expect(press('ContextMenu').defaultPrevented).toBe(false);
    trigger.focus();
    toggleMenu('closed');
    expect(document.activeElement).toBe(trigger);
    project.focus();
    menu.addEventListener(POPUP_MENU_OPEN_EVENT, opened);
    expect(press('F10', { shiftKey: true }).defaultPrevented).toBe(true);
    expect(opened).toHaveReturnedWith({});
    toggleMenu('open');
    trigger.focus();
    toggleMenu('closed');
    expect(document.activeElement).toBe(project);
    expect(picks).toEqual([]);
  });

  it('shares the menu with context clicks and preserves focus moved elsewhere', () => {
    const { project, menu, trigger, opened, row, toggleMenu } = openMenuTree();
    menu.addEventListener(POPUP_MENU_OPEN_EVENT, opened);
    const context = (target: HTMLElement, x = 0, y = 0, consumed = false) => {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
      });
      if (consumed) event.preventDefault();
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(context(trigger)).toBe(false);
    expect(context(row('disabled'))).toBe(false);
    expect(context(project, 20, 40, true)).toBe(true);
    expect(opened).not.toHaveBeenCalled();
    expect(context(project, 20, 40)).toBe(true);
    expect(opened).toHaveReturnedWith({ point: { x: 20, y: 40 } });
    row('plain').focus();
    toggleMenu('closed');
    expect(document.activeElement).toBe(row('plain'));
    expect(context(project)).toBe(true);
    expect(opened).toHaveLastReturnedWith({});
  });

  it('keeps row activation separate from the menu trigger and ignores a repeated key', () => {
    const { project, row, trigger, press, picks } = openMenuTree();
    trigger.focus();
    expect(press('ArrowDown').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(trigger);
    project.focus();
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(press(' ', { repeat: true }).defaultPrevented).toBe(true);
    expect(press(' ').defaultPrevented).toBe(true);
    row('disabled').focus();
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(picks).toEqual(['project', 'project']);
  });

  it('moves between rows and keeps one Tab stop', () => {
    const { row, press, focused } = open(['src']);
    row('src').focus();
    press('ArrowDown');
    expect(focused()).toBe('components');
    expect(row('components').tabIndex).toBe(0);
    expect(row('src').tabIndex).toBe(-1);
    press('End');
    expect(focused()).toBe('readme');
    press('ArrowDown');
    expect(focused()).toBe('readme');
    press('Home');
    expect(focused()).toBe('src');
    press('ArrowUp');
    expect(focused()).toBe('src');
  });

  it('expands, enters, leaves, and collapses with Right and Left', () => {
    const { row, press, focused, expanded } = open();
    row('src').focus();
    press('ArrowRight');
    expect([...expanded.value]).toEqual(['src']);
    expect(focused()).toBe('src');
    press('ArrowRight');
    expect(focused()).toBe('components');
    press('ArrowRight');
    press('ArrowRight');
    expect(focused()).toBe('button');
    // A leaf ignores Right.
    press('ArrowRight');
    expect(focused()).toBe('button');
    press('ArrowLeft');
    expect(focused()).toBe('components');
    press('ArrowLeft');
    expect(expanded.value.has('components')).toBe(false);
    press('ArrowLeft');
    expect(focused()).toBe('src');
    press('ArrowLeft');
    expect(expanded.value.size).toBe(0);
    // Left at the top level with nothing to collapse stays put.
    press('ArrowLeft');
    expect(focused()).toBe('src');
    // Expanded with no visible children (a lazy node): Right stays put.
    row('docs').focus();
    press('ArrowRight');
    expect(expanded.value.has('docs')).toBe(true);
    press('ArrowRight');
    expect(focused()).toBe('docs');
  });

  it('chooses with a click, never a disabled row, and keeps focus across the re-render', () => {
    const { row, picks, focused } = open(['src', 'components']);
    row('button').focus();
    row('button').click();
    expect(picks).toEqual(['button']);
    expect(row('button').getAttribute('aria-selected')).toBe('true');
    expect(focused()).toBe('button');
    row('badge').click();
    expect(picks).toEqual(['button']);
  });

  it('jumps by typed letters, cycling on a repeated letter', () => {
    const { row, press, focused } = open(['src']);
    row('src').focus();
    press('i');
    expect(focused()).toBe('index');
    press('r', {});
    // "ir" matches nothing: focus stays.
    expect(focused()).toBe('index');
  });

  it('cycles a single letter and ignores modified and non-letter keys', () => {
    const { row, press, focused } = open(['src', 'components']);
    row('src').focus();
    // Each letter comes after the type-ahead pause, so it starts a new search.
    let now = 10_000;
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 600));
    press('b');
    expect(focused()).toBe('button');
    press('b');
    clock.mockRestore();
    expect(focused()).toBe('badge');
    expect(press('ArrowDown', { metaKey: true }).defaultPrevented).toBe(false);
    expect(focused()).toBe('badge');
    expect(press(' ').defaultPrevented).toBe(false);
    expect(press('Tab').defaultPrevented).toBe(false);
  });
});

// KF-WXP6AB: draggable rows drop before, after, or inside other rows of their
// tree; the application decides which drops are legal.
describe('TreeList drag-and-drop', () => {
  let stop: (() => void) | undefined;
  afterEach(() => {
    stop?.();
    stop = undefined;
    document.body.replaceChildren();
  });

  const draggableNodes: TreeListNode[] = [
    { id: 'a', label: 'A', draggable: true, children: [] },
    { id: 'b', label: 'B', draggable: true },
    { id: 'c', label: 'C', draggable: true, disabled: true },
  ];

  function setUp(canDrop?: (move: TreeListMove) => boolean) {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(
      <TreeList
        id="t"
        label="Tree"
        nodes={draggableNodes}
        expanded={[]}
        action="choose"
        toggleAction="toggle"
      />,
    );
    const moves: TreeListMove[] = [];
    stop = wireTreeList(root, {
      ...(canDrop ? { canDrop } : {}),
      onMove: (move) => moves.push(move),
    });
    const row = (id: string) =>
      root.querySelector<HTMLElement>(
        `[data-item-id="${id}"][role="treeitem"]`,
      )!;
    for (const [index, id] of ['a', 'b', 'c'].entries()) {
      Object.defineProperty(row(id), 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ top: index * 40, height: 40, bottom: index * 40 + 40 }),
      });
    }
    return { root, row, moves };
  }

  function drag(type: string, target: HTMLElement, clientY = 0) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const transfer = {
      effectAllowed: 'none',
      dropEffect: 'none',
      data: new Map<string, string>(),
      setData(kind: string, value: string) {
        this.data.set(kind, value);
      },
    };
    Object.defineProperty(event, 'dataTransfer', { value: transfer });
    Object.defineProperty(event, 'clientY', { value: clientY });
    target.dispatchEvent(event);
    return { event, transfer };
  }

  it('marks rows draggable unless disabled', () => {
    const { row } = setUp();
    expect(row('a').getAttribute('draggable')).toBe('true');
    expect(row('c').hasAttribute('draggable')).toBe(false);
  });

  it('drops before, inside, and after a row by where the pointer is', () => {
    const { row, moves } = setUp();
    const start = drag('dragstart', row('b'));
    expect(start.transfer.data.get('application/x-kerf-tree-item')).toBe('b');
    expect(row('b').dataset.dragging).toBe('true');
    const over = drag('dragover', row('a'), 5);
    expect(over.event.defaultPrevented).toBe(true);
    expect(row('a').dataset.dropPosition).toBe('before');
    drag('dragover', row('a'), 20);
    expect(row('a').dataset.dropPosition).toBe('inside');
    drag('dragover', row('a'), 38);
    expect(row('a').dataset.dropPosition).toBe('after');
    drag('drop', row('a'), 20);
    expect(moves).toEqual([
      { sourceId: 'b', target: { id: 'a', position: 'inside' } },
    ]);
    expect(row('a').dataset.dropPosition).toBeUndefined();
    expect(row('b').dataset.dragging).toBeUndefined();
  });

  it('falls back to before or after when inside is not legal, and shows nothing when no drop is', () => {
    const { row, moves } = setUp(
      (move) => move.target.position !== 'inside' && move.target.id !== 'c',
    );
    drag('dragstart', row('b'));
    drag('dragover', row('a'), 15);
    expect(row('a').dataset.dropPosition).toBe('before');
    drag('dragover', row('a'), 25);
    expect(row('a').dataset.dropPosition).toBe('after');
    const refused = drag('dragover', row('c'), 60);
    expect(refused.event.defaultPrevented).toBe(false);
    expect(row('a').dataset.dropPosition).toBeUndefined();
    // Over itself, nothing.
    drag('dragover', row('b'), 50);
    expect(row('b').dataset.dropPosition).toBeUndefined();
    drag('drop', row('c'), 60);
    expect(moves).toEqual([]);
  });

  it('drags without a dataTransfer, as a synthetic or scripted drag does', () => {
    const { row, moves } = setUp();
    const plain = (type: string, target: HTMLElement, clientY = 0) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clientY', { value: clientY });
      target.dispatchEvent(event);
      return event;
    };
    plain('dragstart', row('b'));
    expect(row('b').dataset.dragging).toBe('true');
    expect(plain('dragover', row('a'), 20).defaultPrevented).toBe(true);
    expect(row('a').dataset.dropPosition).toBe('inside');
    plain('drop', row('a'), 20);
    expect(moves).toEqual([
      { sourceId: 'b', target: { id: 'a', position: 'inside' } },
    ]);
  });

  it('ignores drags it did not start and rows that are not draggable', () => {
    const { root, row, moves } = setUp();
    drag('dragover', row('a'), 20);
    expect(row('a').dataset.dropPosition).toBeUndefined();
    drag('dragstart', row('c'));
    drag('drop', row('a'), 20);
    drag('dragstart', root);
    drag('dragend', row('a'));
    expect(moves).toEqual([]);
  });

  // KF-67K2VP: a pointer drag the application runs from outside the tree
  // (a palette) targets rows with the same positions and indicator.
  it('takes drops from outside the tree, with the same positions and indicator', () => {
    const { root, row } = setUp();
    const outside = treeListExternalDrop(root, {
      canDrop: (move) => move.target.id !== 'c',
    });
    const label = row('a').querySelector('.kui-list-item__primary-label')!;
    expect(outside.over(label, 5, 'new')).toEqual({
      sourceId: 'new',
      target: { id: 'a', position: 'before' },
    });
    expect(row('a').dataset.dropPosition).toBe('before');
    expect(outside.over(row('a'), 20, 'new')?.target.position).toBe('inside');
    expect(row('a').dataset.dropPosition).toBe('inside');
    // Moving to another row moves the indicator.
    expect(outside.over(row('b'), 78, 'new')?.target).toEqual({
      id: 'b',
      position: 'after',
    });
    expect(row('a').dataset.dropPosition).toBeUndefined();
    // A refused row, a point off any row, or a row outside `root` offers none.
    expect(outside.over(row('c'), 100, 'new')).toBeUndefined();
    expect(row('b').dataset.dropPosition).toBeUndefined();
    expect(outside.over(null, 0, 'new')).toBeUndefined();
    expect(outside.over(document.body, 0, 'new')).toBeUndefined();
    const elsewhere = treeListExternalDrop(document.createElement('div'));
    expect(elsewhere.over(row('a'), 20, 'new')).toBeUndefined();
    // Without canDrop, every drop is legal.
    expect(treeListExternalDrop(root).over(row('c'), 100, 'new')).toEqual({
      sourceId: 'new',
      target: { id: 'c', position: 'inside' },
    });
    outside.over(row('a'), 20, 'new');
    outside.clear();
    expect(row('a').dataset.dropPosition).toBeUndefined();
  });

  it('wires no drag without onMove', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(
      <TreeList
        id="t"
        label="Tree"
        nodes={draggableNodes}
        expanded={[]}
        action="choose"
        toggleAction="toggle"
      />,
    );
    stop = wireTreeList(root);
    const a = root.querySelector<HTMLElement>('[data-item-id="a"]')!;
    drag('dragstart', root.querySelector('[data-item-id="b"]')!);
    drag('dragover', a, 20);
    expect(a.dataset.dropPosition).toBeUndefined();
  });
});

describe('moveTreeListNode', () => {
  const ids = (list: readonly TreeListNode[]): unknown[] =>
    list.map((node) =>
      node.children ? [node.id, ids(node.children)] : node.id,
    );

  it('moves a node before, after, or inside another', () => {
    expect(
      ids(
        moveTreeListNode(nodes, {
          sourceId: 'readme',
          target: { id: 'index', position: 'before' },
        }),
      ),
    ).toEqual([
      ['src', [['components', ['button', 'badge']], 'readme', 'index']],
      'docs',
    ]);
    expect(
      ids(
        moveTreeListNode(nodes, {
          sourceId: 'button',
          target: { id: 'docs', position: 'after' },
        }),
      ),
    ).toEqual([
      ['src', [['components', ['badge']], 'index']],
      'docs',
      'button',
      'readme',
    ]);
    expect(
      ids(
        moveTreeListNode(nodes, {
          sourceId: 'readme',
          target: { id: 'docs', position: 'inside' },
        }),
      ),
    ).toEqual([
      ['src', [['components', ['button', 'badge']], 'index']],
      ['docs', ['readme']],
    ]);
  });

  it('leaves the tree alone for unknown nodes and moves into themselves', () => {
    const same = (sourceId: string, id: string) =>
      expect(
        moveTreeListNode(nodes, {
          sourceId,
          target: { id, position: 'inside' },
        }),
      ).toEqual(nodes);
    same('src', 'button');
    same('src', 'src');
    same('missing', 'docs');
    same('docs', 'missing');
  });
});
