import type { SafeHtml } from 'kerfjs';
import { Check, Minus } from 'lucide';

import { filterDataAttributes } from '../../../shared/dom/extension-attributes.js';
import { LucideIcon } from '../../media/lucide-icon/lucide-icon.js';

/** `default` is a 20px box beside 16px text; `compact` an 18px box and 14px text. */
export type CheckboxSize = 'default' | 'compact';

const CHECKBOX_PROTECTED = new Set([
  'data-component',
  'data-size',
  'data-invalid',
  'data-list-row',
]);

/** Application `data-*` metadata; the Checkbox's own markers stay protected. */
export type CheckboxRootAttributes = Readonly<
  Record<`data-${string}`, string | undefined>
>;

export interface CheckboxProps {
  /** The visible label, which is also the checkbox's accessible name. */
  label: string;
  /** Independent control at the end of the visible label line. */
  labelAccessory?: SafeHtml;
  checked?: boolean;
  /**
   * A mixed state, such as a parent of partly checked children. Needs
   * `wireCheckboxes(root)`, which sets the native `indeterminate` property.
   */
  indeterminate?: boolean;
  name?: string;
  /** The value submitted while checked (native default `on`). */
  value?: string;
  /** Supporting text below the label, also the checkbox's description. */
  hint?: string;
  /** Quiet italic text below the hint, included in the checkbox's description. */
  hintDetail?: string;
  /** A validation message: shown in the danger color and marking it invalid. */
  error?: string;
  size?: CheckboxSize;
  disabled?: boolean;
  required?: boolean;
  /** Delegated `data-action` on the input; listen for `change`. */
  action?: string;
  /** Associate the input with a form outside its ancestor chain. */
  form?: string;
  /** The input's id. */
  id?: string;
  className?: string;
  /** Safe `data-*` metadata (a `data-key`). */
  rootAttributes?: CheckboxRootAttributes;
  /** Native named-slot assignment when composed inside a web component. */
  slot?: string;
}

/**
 * A native checkbox drawn as a Kerf box beside its label, with optional hint
 * and error text aligned under the label, a mixed (indeterminate) state, and
 * native form participation.
 */
export function Checkbox(props: CheckboxProps) {
  return renderCheckbox(props);
}

/** Shared renderer for the checkbox group’s private row presentation. */
export function renderCheckbox(
  {
    label,
    labelAccessory,
    checked = false,
    indeterminate = false,
    name,
    value,
    hint,
    hintDetail,
    error,
    size = 'default',
    disabled = false,
    required = false,
    action,
    form,
    id,
    className = '',
    rootAttributes = {},
    slot,
  }: CheckboxProps,
  listRow = false,
) {
  const descriptionId = hintDetail && id ? id : undefined;
  const hintId = descriptionId && hint ? `${descriptionId}-hint` : undefined;
  const detailId = descriptionId ? `${descriptionId}-hint-detail` : undefined;
  const errorId = descriptionId && error ? `${descriptionId}-error` : undefined;
  const description =
    [hint, hintDetail, error].filter(Boolean).join(' ') || undefined;
  const labelText = <span class="kui-checkbox__label">{label}</span>;
  const hintText =
    hint === undefined ? null : (
      <span class="kui-checkbox__hint" id={hintId} aria-hidden="true">
        {hint}
      </span>
    );
  const row = (
    <label class="kui-checkbox__row">
      <span class="kui-checkbox__control">
        <input
          class="kui-checkbox__input"
          type="checkbox"
          id={id}
          name={name}
          value={value}
          form={form}
          checked={checked}
          disabled={disabled}
          required={required}
          data-action={action}
          data-indeterminate={indeterminate ? '' : undefined}
          aria-describedby={
            detailId
              ? [hintId, detailId, errorId].filter(Boolean).join(' ')
              : undefined
          }
          aria-description={detailId ? undefined : description}
          aria-invalid={error ? 'true' : undefined}
        />
        <span class="kui-checkbox__box" aria-hidden="true">
          <LucideIcon icon={Check} name="check" />
          <LucideIcon icon={Minus} name="minus" />
        </span>
      </span>
      {listRow ? (
        <span class="kui-checkbox__row-copy">
          {labelText}
          {hintText}
        </span>
      ) : (
        labelText
      )}
    </label>
  );
  return (
    <div
      {...filterDataAttributes(rootAttributes, CHECKBOX_PROTECTED)}
      class={`kui-checkbox ${className}`.trim()}
      data-component="checkbox"
      data-size={size}
      data-invalid={error ? '' : undefined}
      data-list-row={listRow ? '' : undefined}
      slot={slot}
    >
      {labelAccessory ? (
        <div class="kui-checkbox__label-line">
          {row}
          <div class="kui-checkbox__label-accessory">{labelAccessory}</div>
        </div>
      ) : (
        row
      )}
      {listRow ? null : hintText}
      {hintDetail ? (
        <em class="kui-checkbox__hint-detail" id={detailId} aria-hidden="true">
          {hintDetail}
        </em>
      ) : null}
      {error === undefined ? null : (
        <span class="kui-checkbox__error" id={errorId} aria-hidden="true">
          {error}
        </span>
      )}
    </div>
  );
}
