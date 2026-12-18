import type { SafeHtml } from 'kerfjs';

import type { KerfUiContent } from '../../../shared/content/semantic-content.js';
import { nativeDraggable } from '../../../shared/dom/draggable.js';
import { filterDataAttributes } from '../../../shared/dom/extension-attributes.js';
import type { SemanticTone } from '../../../shared/styles/semantic-tone.js';

/** `row` for a list section; `card` for a board column. */
export type SummaryRowPresentation = 'row' | 'card';
/** A row's place in a rounded list section, so its corners match. */
export type SummaryRowListEdge = 'start' | 'end' | 'only';
/** Draw selection on the row, or let a selected group carry the highlight. */
export type SummaryRowSelectionPresentation = 'row' | 'group';

const summaryRowProtected = new Set([
  'data-component',
  'data-presentation',
  'data-list-edge',
  'data-rail',
  'data-selected',
  'data-selection-presentation',
  'data-dimmed',
  'data-title-lines',
]);

type SummaryRowRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-presentation'?: never;
    'data-list-edge'?: never;
    'data-rail'?: never;
    'data-selected'?: never;
    'data-selection-presentation'?: never;
    'data-dimmed'?: never;
    'data-title-lines'?: never;
  }
>;

/** A container-responsive title line budget for `SummaryRow`. */
export interface SummaryRowTitleLines {
  /** Lines while the row is wider than 260px. */
  default: number;
  /** Lines while the row is 260px wide or narrower. */
  narrow: number;
}

interface SummaryRowBaseProps {
  /** The identity line: an identifier, inline status glyphs, and the title. */
  title: KerfUiContent;
  /** Optional leading glyph, such as a category icon. */
  leading?: SafeHtml;
  /** Quiet text at the end of the title line, such as a relative time. */
  trailingMeta?: string | SafeHtml;
  /** A wrapping line of badges, chips, and quiet text below the title. */
  metadata?: KerfUiContent;
  /** `row` (default) or `card`. */
  presentation?: SummaryRowPresentation;
  /**
   * Title lines before clipping; default 2 for a row and 4 for a card. Pass
   * `{ default, narrow }` to use `narrow` lines while the row is 260px wide or
   * narrower, following its container as it resizes, with no re-render.
   */
  titleLines?: number | SummaryRowTitleLines;
  /** A leading state rail in a semantic tone (Up Next, blocked, …). */
  rail?: SemanticTone;
  /** Selected state, exposed as `aria-selected` for an option. */
  selected?: boolean;
  /** Use `group` when the surrounding group draws the selection highlight. */
  selectionPresentation?: SummaryRowSelectionPresentation;
  /** Dim a finished or cut item; hover and selection restore it. */
  dimmed?: boolean;
  /** Round the corners that meet a rounded list section's edge. */
  listEdge?: SummaryRowListEdge;
  /** Skip rendering while off screen in long lists (`content-visibility`). */
  deferRendering?: boolean;
  id?: string;
  className?: string;
  /** Safe `data-*` identity (an item id or delegated action) on the root. */
  rootAttributes?: SummaryRowRootAttributes;
}

export type SummaryRowProps = SummaryRowBaseProps &
  (
    | {
        /** Selectable option, the default; place it in a labeled listbox. */
        semanticRole?: 'option';
        /**
         * The delegated action this option fires when chosen (rendered as
         * `data-action`, as on ContentItem and ListItem), so a view
         * document can name it. It takes precedence over a `data-action`
         * in `rootAttributes`.
         */
        action?: string;
        /** Native HTML drag source on this option root, in row or card form. */
        draggable?: boolean;
        /** Accessible name when the visible content is not a good one. */
        ariaLabel?: string;
      }
    | {
        /** Static labeled group; nested actions own focus and activation. */
        semanticRole: 'group';
        draggable?: never;
        action?: never;
        ariaLabel: string;
      }
  );

/**
 * A list row or board card with a clamped identity line, metadata, and state
 * rail. The default is a focusable `role="option"` for a labeled listbox;
 * `semanticRole="group"` gives a static labeled row for nested actions.
 */
export function SummaryRow({
  title,
  leading,
  trailingMeta,
  metadata,
  presentation = 'row',
  titleLines,
  rail,
  selected = false,
  selectionPresentation = 'row',
  dimmed = false,
  listEdge,
  deferRendering = false,
  semanticRole = 'option',
  draggable,
  action,
  ariaLabel,
  id,
  className = '',
  rootAttributes = {},
}: SummaryRowProps) {
  const lines: Partial<SummaryRowTitleLines> =
    typeof titleLines === 'object' ? titleLines : { default: titleLines };
  for (const count of [lines.default, lines.narrow])
    if (count !== undefined && (!Number.isInteger(count) || count < 1))
      throw new RangeError(
        'SummaryRow titleLines must be a positive integer or { default, narrow } of positive integers',
      );
  const titleStyle = [
    lines.default === undefined
      ? ''
      : `--_kui-summary-row-title-lines:${lines.default}`,
    lines.narrow === undefined
      ? ''
      : `--_kui-summary-row-title-lines-narrow:${lines.narrow}`,
  ]
    .filter(Boolean)
    .join(';');
  return (
    <div
      {...filterDataAttributes(rootAttributes, summaryRowProtected)}
      {...(action === undefined ? {} : { 'data-action': action })}
      id={id}
      class={`kui-summary-row ${className}`.trim()}
      data-component="summary-row"
      data-presentation={presentation}
      data-list-edge={listEdge}
      data-rail={rail}
      data-selected={selected ? 'true' : undefined}
      data-selection-presentation={
        selected && selectionPresentation === 'group' ? 'group' : undefined
      }
      data-dimmed={dimmed ? 'true' : undefined}
      data-defer={deferRendering ? 'true' : undefined}
      role={semanticRole}
      draggable={nativeDraggable(draggable, false)}
      tabindex={semanticRole === 'option' ? '0' : undefined}
      aria-selected={
        semanticRole === 'option' ? (selected ? 'true' : 'false') : undefined
      }
      aria-label={ariaLabel}
      data-title-lines={lines.narrow === undefined ? undefined : 'responsive'}
      style={titleStyle || undefined}
    >
      {rail && <span class="kui-summary-row__rail" aria-hidden="true" />}
      <div class="kui-summary-row__body">
        {leading && <span class="kui-summary-row__leading">{leading}</span>}
        <div class="kui-summary-row__content">
          <div class="kui-summary-row__title">
            <div class="kui-summary-row__title-text">
              {trailingMeta !== undefined && (
                <span class="kui-summary-row__trailing">{trailingMeta}</span>
              )}
              {title}
            </div>
          </div>
          {metadata && <div class="kui-summary-row__metadata">{metadata}</div>}
        </div>
      </div>
    </div>
  );
}
