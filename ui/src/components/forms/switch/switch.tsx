import type { SafeHtml } from 'kerfjs';

import { filterDataAttributes } from '../../../shared/dom/extension-attributes.js';

/** `default` is a 35×20 track beside 16px text; `compact` 31.5×18 and 14px. */
export type SwitchSize = 'default' | 'compact';

const SWITCH_PROTECTED = new Set([
  'data-component',
  'data-size',
  'data-label-placement',
]);

/** Application `data-*` metadata; the Switch's own markers stay protected. */
export type SwitchRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined>
>;

export interface SwitchProps {
  /** The visible label, which is also the switch's accessible name. */
  label: string;
  /** Independent control at the end of the visible label line. */
  labelAccessory?: SafeHtml;
  /** Whether the setting is on. */
  checked?: boolean;
  name?: string;
  /** The value submitted while on (native default `on`). */
  value?: string;
  /** Supporting text below the label, also the switch's description. */
  hint?: string;
  /** Quiet italic text below the hint, included in the switch's description. */
  hintDetail?: string;
  /**
   * Place text after the track (default), or at the row's start with a
   * trailing track. `hidden` (KF-CQYM8J) keeps `label` as the switch's
   * accessible name without showing it, for a switch whose row already shows
   * that label, such as the trailing control of a static `ListItem` in a
   * grouped `List`. It renders the bare track, so pair it with no `hint`.
   */
  labelPlacement?: 'end' | 'start' | 'hidden';
  size?: SwitchSize;
  disabled?: boolean;
  /** Delegated `data-action` on the input; listen for `change`. */
  action?: string;
  /** Associate the input with a form outside its ancestor chain. */
  form?: string;
  /** The input's id. */
  id?: string;
  className?: string;
  /** Safe `data-*` metadata (a `data-key`). */
  rootAttributes?: SwitchRootAttributes;
  /** Native named-slot assignment when composed inside a web component. */
  slot?: string;
}

/**
 * An on/off setting that applies immediately: a native checkbox with
 * `role="switch"`, drawn as a track and thumb beside its label, with an
 * optional hint aligned under the label.
 */
export function Switch({
  label,
  labelAccessory,
  checked = false,
  name,
  value,
  hint,
  hintDetail,
  labelPlacement,
  size = 'default',
  disabled = false,
  action,
  form,
  id,
  className = '',
  rootAttributes = {},
  slot,
}: SwitchProps) {
  const descriptionId = hintDetail && id ? id : undefined;
  const hintId = descriptionId && hint ? `${descriptionId}-hint` : undefined;
  const detailId = descriptionId ? `${descriptionId}-hint-detail` : undefined;
  const description = hintDetail
    ? [hint, hintDetail].filter(Boolean).join(' ')
    : hint;
  const row = (
    <label class="kui-switch__row">
      <span class="kui-switch__control">
        <input
          class="kui-switch__input"
          type="checkbox"
          role="switch"
          id={id}
          name={name}
          value={value}
          form={form}
          checked={checked}
          disabled={disabled}
          data-action={action}
          aria-describedby={
            detailId ? [hintId, detailId].filter(Boolean).join(' ') : undefined
          }
          aria-description={detailId ? undefined : description}
        />
        <span class="kui-switch__track" aria-hidden="true">
          <span class="kui-switch__thumb" />
        </span>
      </span>
      <span class="kui-switch__label">{label}</span>
    </label>
  );
  const supportingText = (
    <>
      {hint === undefined ? null : (
        <span class="kui-switch__hint" id={hintId} aria-hidden="true">
          {hint}
        </span>
      )}
      {hintDetail ? (
        <em class="kui-switch__hint-detail" id={detailId} aria-hidden="true">
          {hintDetail}
        </em>
      ) : null}
    </>
  );
  return (
    <div
      {...filterDataAttributes(rootAttributes, SWITCH_PROTECTED)}
      class={`kui-switch ${className}`.trim()}
      data-component="switch"
      data-size={size}
      data-label-placement={labelPlacement}
      slot={slot}
    >
      {labelAccessory ? (
        <div class="kui-switch__label-line">
          {row}
          <div class="kui-switch__label-accessory">{labelAccessory}</div>
          {supportingText}
        </div>
      ) : (
        <>
          {row}
          {supportingText}
        </>
      )}
    </div>
  );
}
