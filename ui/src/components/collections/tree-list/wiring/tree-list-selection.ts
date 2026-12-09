import {
  applySelection,
  type SelectionGesture,
} from '../../../../shared/selection/selection.js';

/** A controlled selection request from a multiple-selection TreeList. */
export interface TreeListSelectionChange {
  readonly treeId: string;
  readonly selected: readonly string[];
  readonly anchor: string;
  readonly gesture: SelectionGesture | 'all';
}

export const TREE = '.kui-tree-list[data-tree-list-id]';
export const ROW = '.kui-tree-list > [role="treeitem"]';

export function rowsOf(tree: HTMLElement): HTMLElement[] {
  return [...tree.children].filter((child): child is HTMLElement =>
    child.matches(ROW),
  );
}

export function selectable(row: HTMLElement): boolean {
  return row.getAttribute('aria-disabled') !== 'true';
}

export function multipleTree(row: HTMLElement): HTMLElement | undefined {
  const tree = row.parentElement!;
  return tree.matches(TREE) &&
    tree.getAttribute('aria-multiselectable') === 'true'
    ? tree
    : undefined;
}

export function selectedIds(tree: HTMLElement): string[] {
  try {
    const ids: unknown = JSON.parse(tree.dataset.kuiTreeSelectedIds ?? '[]');
    return Array.isArray(ids)
      ? ids.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export function selectionChange(
  tree: HTMLElement,
  row: HTMLElement,
  gesture: TreeListSelectionChange['gesture'],
  rangeFrom?: HTMLElement,
): TreeListSelectionChange {
  const rows = rowsOf(tree);
  const items = rows.filter(selectable).map((row) => row.dataset.itemId!);
  const target = row.dataset.itemId!;
  const selected = selectedIds(tree);
  const anchor = tree.dataset.kuiTreeSelectionAnchor;
  const treeId = tree.dataset.treeListId!;
  if (gesture === 'all') {
    return {
      treeId,
      gesture,
      selected: items,
      anchor: anchor !== undefined && items.includes(anchor) ? anchor : target,
    };
  }
  const pivot =
    gesture === 'extend' &&
    !items.some((id) => id === anchor || selected.includes(id))
      ? rangeFrom?.dataset.itemId
      : anchor;
  const result = applySelection({
    items,
    target,
    selected,
    anchor: pivot,
    gesture,
  });
  if (gesture === 'toggle') {
    const rendered = new Set(rows.map((row) => row.dataset.itemId));
    // Collapsed selections are still controlled by the consumer. Keep their
    // order after the selected rows that have a visible display order.
    result.selected.push(...selected.filter((id) => !rendered.has(id)));
  }
  return { treeId, gesture, ...result };
}
