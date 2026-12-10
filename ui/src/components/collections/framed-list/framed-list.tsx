import type { KerfUiContent } from '../../../shared/content/semantic-content.js';
import { filterDataAttributes } from '../../../shared/dom/extension-attributes.js';

/** The frame's fill: the lowered surface (as `ValueTable`), or the page surface. */
export type FramedListSurface = 'lowered' | 'base';

const framedListProtected = new Set(['data-component', 'data-surface']);
const framedListRowProtected = new Set([
  'data-component',
  'data-highlighted',
  'data-item-id',
  'data-dragging',
  'data-drop-position',
]);

type FramedListRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-surface'?: never;
  }
>;

type FramedListRowRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-highlighted'?: never;
    'data-item-id'?: never;
    'data-dragging'?: never;
    'data-drop-position'?: never;
  }
>;

export interface FramedListProps {
  /** `FramedListRow` children. */
  children: KerfUiContent;
  /** Accessible name for the list, when no heading names it. */
  label?: string;
  /** Frame fill; defaults to `lowered`, matching `ValueTable`. */
  surface?: FramedListSurface;
  id?: string;
  className?: string;
  /** Safe `data-*` metadata; FramedList-owned markers stay protected. */
  rootAttributes?: FramedListRootAttributes;
  /** Native named-slot assignment when composed inside a web component. */
  slot?: string;
}

export interface FramedListRowProps {
  /** Arbitrary row content: a `Row` of copy and controls, a keycap, … */
  children: KerfUiContent;
  /** Tint the row (the row being edited or the current item). */
  highlighted?: boolean;
  /** Stable identity used by wireListReorder. */
  itemId?: string;
  /** Enable pointer reorder and Alt+Shift+ArrowUp/ArrowDown from row focus. */
  draggable?: boolean;
  dragging?: boolean;
  dropPosition?: 'before' | 'after';
  id?: string;
  className?: string;
  /** Safe `data-*` metadata; FramedListRow-owned markers stay protected. */
  rootAttributes?: FramedListRowRootAttributes;
}

/**
 * An inset-grouped list (the settings-list pattern): one rounded, bordered
 * frame with 1px dividers between rows of arbitrary content. `ValueTable` is
 * the same frame for label/value facts; this one takes any row content.
 *
 * @deprecated KF-CQYM8J: use `List presentation="grouped"` with `ListItem`
 * and `ListActionRow` rows. A static `ListItem` takes a `trailing` control
 * (a `Switch` with `labelPlacement="hidden"` when the row shows its label).
 */
export function FramedList({
  children,
  label,
  surface = 'lowered',
  id,
  className = '',
  rootAttributes = {},
  slot,
}: FramedListProps) {
  return (
    <ul
      {...filterDataAttributes(rootAttributes, framedListProtected)}
      id={id}
      class={`kui-framed-list ${className}`.trim()}
      data-component="framed-list"
      data-surface={surface}
      role="list"
      aria-label={label}
      slot={slot}
    >
      {children}
    </ul>
  );
}

/**
 * One row of a `FramedList`; it owns the row inset and the divider above it.
 *
 * @deprecated KF-CQYM8J: use a `ListItem` or `ListActionRow` in a
 * `List presentation="grouped"`; a static `ListItem` takes `draggable` with
 * `itemId` and `highlighted` (KF-JN5PSE).
 */
export function FramedListRow({
  children,
  highlighted = false,
  itemId,
  draggable = false,
  dragging = false,
  dropPosition,
  id,
  className = '',
  rootAttributes = {},
}: FramedListRowProps) {
  const reorderable = draggable && Boolean(itemId);
  return (
    <li
      {...filterDataAttributes(rootAttributes, framedListRowProtected)}
      id={id}
      class={`kui-framed-list__row ${className}`.trim()}
      data-component="framed-list-row"
      data-highlighted={highlighted ? 'true' : undefined}
      data-item-id={itemId}
      draggable={reorderable ? 'true' : undefined}
      tabindex={reorderable ? 0 : undefined}
      aria-keyshortcuts={
        reorderable ? 'Alt+Shift+ArrowUp Alt+Shift+ArrowDown' : undefined
      }
      data-dragging={dragging ? 'true' : undefined}
      data-drop-position={dropPosition}
    >
      {children}
    </li>
  );
}
