// KF-ECR4XG: keyboard navigation for TreeList, following the WAI-ARIA tree
// pattern. Expanding and collapsing click a row's disclosure arrow, so the
// application's `toggleAction` handler stays the one owner of `expanded`.
import { delegate, delegateCapture } from 'kerfjs';

import {
  isApplePlatform,
  selectionGesture,
} from '../../../../shared/selection/selection.js';
import {
  closedPopupMenuRoot,
  isPopupMenuOpen,
  openPopupMenu,
  openPopupMenuAt,
} from '../../../actions/popup-menu/popup-menu.js';
import {
  type TreeListDragOptions,
  wireTreeListDrag,
} from './tree-list-drag.js';
import {
  multipleTree,
  ROW,
  rowsOf,
  selectable,
  selectedIds,
  selectionChange,
  TREE,
  type TreeListSelectionChange,
} from './tree-list-selection.js';

export type {
  TreeListDragOptions,
  TreeListDropPosition,
  TreeListExternalDrop,
  TreeListMove,
} from './tree-list-drag.js';
export { treeListExternalDrop } from './tree-list-drag.js';
export type { TreeListSelectionChange } from './tree-list-selection.js';

export interface WireTreeListOptions extends Partial<TreeListDragOptions> {
  /** Apply a selection request from a tree in multiple-selection mode. */
  readonly onSelectionChange?: (change: TreeListSelectionChange) => void;
}

const MENU = '[data-kui-tree-row-menu]';
const MENU_PANEL = `${ROW} > ${MENU} > .kui-popup-menu__menu`;
const PRIMARY_EXCLUSIONS = `${MENU}, .kui-list-item__disclosure, .kui-list-item__trailing`;
const TYPEAHEAD_RESET_MS = 500;

const levelOf = (row: HTMLElement) => Number(row.getAttribute('aria-level'));
const labelOf = (row: HTMLElement) =>
  (
    row.querySelector('.kui-list-item__primary-label')?.textContent ?? ''
  ).trim();

function setTabStop(row: HTMLElement) {
  for (const other of rowsOf(row.parentElement!))
    other.tabIndex = other === row ? 0 : -1;
}

/** Moves the tree's single Tab stop to `row` and focuses it. */
function focusRow(row: HTMLElement | undefined, preventScroll = false) {
  if (!row) return;
  setTabStop(row);
  row.focus({ preventScroll });
}

/** Expands or collapses a row through its disclosure arrow's action. */
function toggle(row: HTMLElement) {
  row
    .querySelector<HTMLElement>('.kui-list-item__disclosure[data-action]')
    ?.click();
}

const rowMenu = (row: HTMLElement) =>
  row.querySelector<HTMLElement>(`:scope > ${MENU}`);

function enabledRowMenu(row: HTMLElement): HTMLElement | undefined {
  const menu = rowMenu(row);
  return menu?.querySelector(':scope > button:not(:disabled)')
    ? menu
    : undefined;
}

type RangeKey = 'ArrowUp' | 'ArrowDown' | 'Home' | 'End';
const isRangeKey = (key: string): key is RangeKey =>
  key === 'ArrowUp' || key === 'ArrowDown' || key === 'Home' || key === 'End';

/** A range moves to the nearest selectable row in its direction. */
function rangeTarget(row: HTMLElement, key: RangeKey): HTMLElement | undefined {
  const rows = rowsOf(row.parentElement!);
  const index = rows.indexOf(row);
  switch (key) {
    case 'ArrowUp':
      return rows.slice(0, index).reverse().find(selectable);
    case 'ArrowDown':
      return rows.slice(index + 1).find(selectable);
    case 'Home':
      return rows.find(selectable);
    case 'End':
      return rows.reverse().find(selectable);
  }
}

/**
 * Wires keyboard navigation for every TreeList under `root`:
 * - Down and Up move between visible rows; Home and End go to the first and
 *   last.
 * - Right expands a collapsed row, or moves into an expanded one's first
 *   child; Left collapses an expanded row, or moves to its parent.
 * - Enter and Space choose the row through its primary action.
 * - Shift+F10 and the context-menu key open a row's trailing menu when present.
 * - Typing letters moves to the next row whose label starts with them.
 * Focus keeps one Tab stop in the tree (roving tabindex). In multiple mode,
 * `onSelectionChange` handles primary activation, modified ranges and Select
 * All, and scopes row menus before they open. The application owns selection.
 * With `onMove`,
 * `draggable` rows also drag before, after, or inside other rows of their
 * tree; `canDrop` decides which drops are legal (KF-WXP6AB). Returns a
 * disposer.
 */
export function wireTreeList(
  root: HTMLElement,
  options: WireTreeListOptions = {},
): () => void {
  const { onSelectionChange } = options;
  const apple = isApplePlatform(root.ownerDocument.defaultView?.navigator);
  let typed = '';
  let typedAt = 0;
  const publish = (
    tree: HTMLElement,
    row: HTMLElement,
    gesture: TreeListSelectionChange['gesture'],
    rangeFrom?: HTMLElement,
  ): HTMLElement | undefined => {
    const itemId = row.dataset.itemId!;
    const change = selectionChange(tree, row, gesture, rangeFrom);
    const document = root.ownerDocument;
    const focusedBefore = document.activeElement?.closest<HTMLElement>(ROW);
    onSelectionChange!(change);
    // A controlled callback may synchronously replace this tree or row.
    const liveTree = root.contains(tree)
      ? tree
      : [...root.querySelectorAll<HTMLElement>(TREE)].find(
          (candidate) => candidate.dataset.treeListId === change.treeId,
        );
    if (!liveTree) return undefined;
    const rows = rowsOf(liveTree);
    const active = document.activeElement?.closest<HTMLElement>(ROW);
    if (active?.parentElement === liveTree) setTabStop(active);
    else if (
      gesture === 'all' &&
      focusedBefore &&
      !focusedBefore.isConnected &&
      document.activeElement === document.body
    )
      focusRow(
        rows.find(
          (candidate) =>
            candidate.dataset.itemId === focusedBefore.dataset.itemId,
        ),
        true,
      );
    return rows.find((candidate) => candidate.dataset.itemId === itemId);
  };
  const scopeMenu = (row: HTMLElement): HTMLElement | undefined => {
    const tree = onSelectionChange && multipleTree(row);
    return tree &&
      selectable(row) &&
      !selectedIds(tree).includes(row.dataset.itemId!)
      ? publish(tree, row, 'replace')
      : row;
  };
  const menuOrigins = new WeakMap<HTMLElement, HTMLElement>();
  let preparedMenu: HTMLElement | undefined;
  const openPrepared = (menu: HTMLElement, open: () => void) => {
    const previous = preparedMenu;
    preparedMenu = menu;
    try {
      open();
    } finally {
      preparedMenu = previous;
    }
  };
  const showRowMenu = (
    row: HTMLElement,
    point?: { x: number; y: number },
  ): boolean => {
    const initialMenu = enabledRowMenu(row);
    if (!initialMenu) return false;
    const liveRow = scopeMenu(row);
    if (!liveRow) return false;
    const menu =
      initialMenu.parentElement === liveRow
        ? initialMenu
        : enabledRowMenu(liveRow);
    if (!menu) return false;
    openPrepared(menu, () => {
      if (point) openPopupMenuAt(menu, point.x, point.y);
      else openPopupMenu(menu);
    });
    if (!isPopupMenuOpen(menu)) return false;
    menuOrigins.set(menu, liveRow);
    return true;
  };
  const context = (event: Event, row: HTMLElement) => {
    if (
      event.defaultPrevented ||
      row.contains((event.target as Element).closest(MENU))
    )
      return;
    const { clientX: x, clientY: y } = event as MouseEvent;
    if (showRowMenu(row, x || y ? { x, y } : undefined)) event.preventDefault();
  };
  const stopContext = delegate<HTMLElement>(
    root,
    'contextmenu',
    ROW,
    (event, row) => {
      if (!onSelectionChange || !multipleTree(row)) context(event, row);
    },
  );
  const stopMultipleContext =
    onSelectionChange &&
    delegateCapture<HTMLElement>(root, 'contextmenu', ROW, (event, row) => {
      if (multipleTree(row)) context(event, row);
    });
  const stopClick =
    onSelectionChange &&
    delegateCapture<HTMLElement>(root, 'click', ROW, (event, row) => {
      const tree = multipleTree(row);
      const click = event as MouseEvent;
      if (
        !tree ||
        !selectable(row) ||
        click.defaultPrevented ||
        click.button !== 0 ||
        row.contains((click.target as Element).closest(PRIMARY_EXCLUSIONS))
      )
        return;
      click.preventDefault();
      click.stopImmediatePropagation();
      focusRow(publish(tree, row, selectionGesture(click, apple)));
    });
  // PopupMenu opens its trigger at document capture. Native beforetoggle
  // scopes commands synchronously, including openings from its keyboard keys.
  const stopMenu =
    onSelectionChange &&
    delegateCapture<HTMLElement>(
      root,
      'beforetoggle',
      MENU_PANEL,
      (event, panel) => {
        if (
          (event as ToggleEvent).newState !== 'open' ||
          event.defaultPrevented
        )
          return;
        const menu = panel.parentElement!;
        if (menu === preparedMenu) return;
        const row = menu.parentElement!;
        const liveRow = scopeMenu(row);
        if (!liveRow) return;
        const liveMenu = rowMenu(liveRow);
        if (liveMenu && liveMenu !== menu) {
          event.preventDefault();
          openPrepared(liveMenu, () => openPopupMenu(liveMenu));
        }
      },
      { match: 'direct' },
    );
  const restoreMenuFocus = (event: Event) => {
    const menu = closedPopupMenuRoot(event);
    if (!menu) return;
    const row = menuOrigins.get(menu);
    menuOrigins.delete(menu);
    const trigger = menu.querySelector(':scope > button');
    if (row?.isConnected && root.ownerDocument.activeElement === trigger)
      row.focus({ preventScroll: true });
  };
  root.addEventListener('toggle', restoreMenuFocus, true);
  const stopFocus = delegate<HTMLElement>(root, 'focusin', ROW, (_e, row) =>
    setTabStop(row),
  );
  const stopKeys = delegate<HTMLElement>(root, 'keydown', ROW, (event, row) => {
    const key = event as KeyboardEvent;
    if (key.target !== row || key.altKey) return;
    const tree = onSelectionChange && multipleTree(row);
    if (tree && key.defaultPrevented) return;
    if (tree) {
      const platformKey = apple ? key.metaKey : key.ctrlKey;
      if (platformKey && !key.shiftKey && key.key.toLowerCase() === 'a') {
        key.preventDefault();
        const target = selectable(row) ? row : rowsOf(tree).find(selectable);
        if (target) publish(tree, target, 'all');
        return;
      }
      if (key.key === 'Enter' || key.key === ' ') {
        key.preventDefault();
        if (!key.repeat && selectable(row))
          focusRow(publish(tree, row, selectionGesture(key, apple)));
        return;
      }
      if (key.shiftKey && !key.ctrlKey && !key.metaKey && isRangeKey(key.key)) {
        key.preventDefault();
        const target = rangeTarget(row, key.key);
        if (target) focusRow(publish(tree, target, 'extend', row));
        return;
      }
    }
    if (key.ctrlKey || key.metaKey) return;
    if (key.key === 'ContextMenu' || (key.shiftKey && key.key === 'F10')) {
      if (showRowMenu(row)) {
        key.preventDefault();
        return;
      }
    }
    if (
      (key.key === 'Enter' || key.key === ' ') &&
      row.hasAttribute('data-kui-tree-menu-row')
    ) {
      if (!key.repeat)
        row
          .querySelector<HTMLElement>(
            ':scope > .kui-list-item__tree-primary[data-action]',
          )
          ?.click();
      key.preventDefault();
      return;
    }
    const rows = rowsOf(row.parentElement!);
    const index = rows.indexOf(row);
    const expanded = row.getAttribute('aria-expanded');
    let handled = true;
    switch (key.key) {
      case 'ArrowDown':
        focusRow(rows[index + 1]);
        break;
      case 'ArrowUp':
        focusRow(rows[index - 1]);
        break;
      case 'Home':
        focusRow(rows[0]);
        break;
      case 'End':
        focusRow(rows.at(-1));
        break;
      case 'ArrowRight':
        if (expanded === 'false') toggle(row);
        else if (
          expanded === 'true' &&
          rows[index + 1] &&
          levelOf(rows[index + 1]!) > levelOf(row)
        )
          focusRow(rows[index + 1]);
        break;
      case 'ArrowLeft':
        if (expanded === 'true') toggle(row);
        else {
          const level = levelOf(row);
          focusRow(
            rows
              .slice(0, index)
              .reverse()
              .find((candidate) => levelOf(candidate) < level),
          );
        }
        break;
      default:
        handled = typeahead(key, rows, index);
    }
    if (handled) key.preventDefault();
  });

  function typeahead(
    key: KeyboardEvent,
    rows: HTMLElement[],
    index: number,
  ): boolean {
    if (key.key.length !== 1 || key.key === ' ') return false;
    const now = Date.now();
    typed =
      now - typedAt > TYPEAHEAD_RESET_MS
        ? key.key.toLowerCase()
        : typed + key.key.toLowerCase();
    typedAt = now;
    // A repeated single letter cycles; a longer prefix may match the row
    // it started on.
    const start = typed.length === 1 ? index + 1 : index;
    const ordered = [...rows.slice(start), ...rows.slice(0, start)];
    focusRow(
      ordered.find((candidate) =>
        labelOf(candidate).toLowerCase().startsWith(typed),
      ),
    );
    return true;
  }

  const stopDrag = options.onMove
    ? wireTreeListDrag(root, { ...options, onMove: options.onMove })
    : () => {};

  return () => {
    stopFocus();
    stopKeys();
    stopContext();
    stopClick?.();
    stopMenu?.();
    stopMultipleContext?.();
    root.removeEventListener('toggle', restoreMenuFocus, true);
    stopDrag();
  };
}
