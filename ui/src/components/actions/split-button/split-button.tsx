import type { SafeHtml } from 'kerfjs';
import { ChevronDown } from 'lucide';

import { filterDataAttributes } from '../../../shared/dom/extension-attributes.js';
import { LoadingSpinner } from '../../feedback/loading-spinner/loading-spinner.js';
import { LucideIcon } from '../../media/lucide-icon/lucide-icon.js';

/** The color family used by the two halves. */
export type SplitButtonTone =
  'brand' | 'neutral' | 'success' | 'warning' | 'danger';

/** A filled, outlined, or borderless split control. */
export type SplitButtonEmphasis = 'primary' | 'secondary' | 'plain';

/** Corner shape: the shared `rounded` control radius (default) or a full `pill`, as on `Button`. */
export type SplitButtonShape = 'rounded' | 'pill';

const splitButtonProtected = new Set([
  'data-component',
  'data-tone',
  'data-emphasis',
  'data-icon-only',
  'data-fill',
  'data-busy',
  'data-shape',
  'data-focus-ring-inset',
]);

type SplitButtonRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-tone'?: never;
    'data-emphasis'?: never;
    'data-icon-only'?: never;
    'data-fill'?: never;
    'data-busy'?: never;
    'data-shape'?: never;
    'data-focus-ring-inset'?: never;
  }
>;

export interface SplitButtonProps {
  /** Visible primary label. */
  label: string;
  /** Delegated `data-action` of the primary half. */
  action: string;
  /** Optional decorative leading icon of the primary half. */
  icon?: SafeHtml;
  /** Primary accessible name when it should say more than `label`. */
  accessibleLabel?: string;
  /** Accessible name (and tooltip) of the options trigger. */
  optionsLabel: string;
  /** Delegated `data-action` of the options trigger, which opens the app's menu. */
  optionsAction: string;
  /** Whether the options menu is open, exposed as `aria-expanded`. */
  optionsExpanded?: boolean;
  /** What the options trigger opens, exposed as `aria-haspopup`; defaults to `menu`. */
  optionsPopup?: 'menu' | 'dialog' | 'listbox';
  /** Element id the options trigger controls, exposed as `aria-controls`. */
  optionsControls?: string;
  /** The tone defaults to `brand`. Switch it (for example to `neutral`) while running. */
  tone?: SplitButtonTone;
  /** A filled primary action (default), a quiet outline, or a quiet borderless control. */
  emphasis?: SplitButtonEmphasis;
  /** The app-owned toggle state of the primary half, exposed as `aria-pressed`. */
  pressed?: boolean;
  /** Span the full width of the parent instead of sizing to the label. */
  fill?: boolean;
  /** Corner shape (default `rounded`); `pill` fully rounds both outer ends. */
  shape?: SplitButtonShape;
  /**
   * Keep each half's focus ring inside its box when an ancestor clips
   * overflow. The inset ring is two-tone, a surface-colored line inside the
   * ring color, so it stays visible on every loud fill.
   */
  focusRingInset?: boolean;
  /** Show work in progress: a spinner replaces the icon and the primary is `aria-busy`. */
  busy?: boolean;
  /** Disable the primary half. */
  disabled?: boolean;
  /** Disable the options trigger. */
  optionsDisabled?: boolean;
  /** Native tooltip of the primary half, for example why it is disabled. */
  title?: string;
  className?: string;
  /** Safe `data-*` metadata; SplitButton-owned markers stay protected. */
  rootAttributes?: SplitButtonRootAttributes;
  /** Native named-slot assignment when composed inside a web component. */
  slot?: string;
}

/** An icon-only primary half still needs its own accessible name. */
export interface SplitButtonIconProps extends Omit<
  SplitButtonProps,
  'label' | 'icon' | 'accessibleLabel'
> {
  label?: undefined;
  icon: SafeHtml;
  accessibleLabel: string;
}

/**
 * An action or toggle with an attached options trigger. Both halves are
 * native buttons, and the application owns the options menu, toggle state,
 * and running state.
 */
export function SplitButton({
  label,
  action,
  icon,
  accessibleLabel,
  optionsLabel,
  optionsAction,
  optionsExpanded = false,
  optionsPopup = 'menu',
  optionsControls,
  tone = 'brand',
  emphasis = 'primary',
  pressed,
  fill = false,
  shape = 'rounded',
  focusRingInset = false,
  busy = false,
  disabled = false,
  optionsDisabled = false,
  title,
  className = '',
  rootAttributes = {},
  slot,
}: SplitButtonProps | SplitButtonIconProps) {
  const leading = busy ? <LoadingSpinner /> : icon;
  const iconOnly = label === undefined;
  return (
    <div
      {...filterDataAttributes(rootAttributes, splitButtonProtected)}
      class={`kui-split-button ${className}`.trim()}
      data-component="split-button"
      data-tone={tone}
      data-emphasis={emphasis === 'primary' ? undefined : emphasis}
      data-icon-only={iconOnly ? '' : undefined}
      data-fill={fill ? 'true' : undefined}
      data-shape={shape === 'pill' ? 'pill' : undefined}
      data-busy={busy ? 'true' : undefined}
      data-focus-ring-inset={focusRingInset ? 'true' : undefined}
      role="group"
      slot={slot}
    >
      <button
        type="button"
        class="kui-split-button__primary"
        data-action={action}
        aria-label={accessibleLabel}
        aria-busy={busy ? 'true' : undefined}
        aria-pressed={pressed === undefined ? undefined : String(pressed)}
        title={title}
        disabled={disabled}
      >
        {leading && (
          <span class="kui-split-button__icon" aria-hidden="true">
            {leading}
          </span>
        )}
        {iconOnly ? null : <span class="kui-split-button__label">{label}</span>}
      </button>
      <button
        type="button"
        class="kui-split-button__options"
        data-action={optionsAction}
        aria-label={optionsLabel}
        aria-haspopup={optionsPopup}
        aria-expanded={optionsExpanded ? 'true' : 'false'}
        aria-controls={optionsControls}
        title={optionsLabel}
        disabled={optionsDisabled}
      >
        <LucideIcon icon={ChevronDown} name="chevron-down" />
      </button>
    </div>
  );
}
