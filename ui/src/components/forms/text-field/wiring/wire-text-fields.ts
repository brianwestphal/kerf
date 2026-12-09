type Root = HTMLElement | Document;

const CLEAR = '[data-text-field-clear]';
const FIELD = '[data-component="text-field"]';
const INPUT = '.kui-text-field__input';
const BUFFERED = `${INPUT}[data-commit-delay]`;

/** The `detail` of a `commitDelay` field's `kui-commit` event: its text when it committed. */
export interface TextFieldCommitDetail {
  value: string;
}

type TextControl = HTMLInputElement | HTMLTextAreaElement;

// KF-FBNMEZ buffered commit: a field's pending commit lives on the input
// itself, so `flushTextFieldCommits` and every `wireTextFields` call that
// covers the field see the same pending state, and it dies with the element.
const PENDING = Symbol('kui-text-field-pending-commit');
type Buffered = TextControl & { [PENDING]?: number };

// Timers run on the window that owns the field, so a field in a frame keeps
// working when that frame's window is the one ticking.
const view = (control: Element): Window =>
  control.ownerDocument.defaultView ?? window;

function cancel(control: Buffered): void {
  const timer = control[PENDING];
  if (timer === undefined) return;
  view(control).clearTimeout(timer);
  delete control[PENDING];
}

const textControl = (target: EventTarget | null): TextControl | null =>
  (target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement) &&
  target.matches(INPUT)
    ? target
    : null;

const buffered = (target: EventTarget | null): Buffered | null => {
  const control = textControl(target);
  return control?.matches(BUFFERED) ? control : null;
};

function commit(control: Buffered): void {
  if (control[PENDING] === undefined) return;
  cancel(control);
  control.dispatchEvent(
    new CustomEvent<TextFieldCommitDetail>('kui-commit', {
      bubbles: true,
      detail: { value: control.value },
    }),
  );
}

function schedule(control: Buffered): void {
  cancel(control);
  const delay = Number(control.dataset.commitDelay);
  control[PENDING] = view(control).setTimeout(
    () => {
      commit(control);
    },
    Number.isFinite(delay) && delay > 0 ? delay : 0,
  );
}

/**
 * Send every pending `commitDelay` commit below root now, as if typing had
 * paused. Call it before reading drafts the commits feed (saving, switching
 * records, a page hide), so the read sees what the person typed.
 */
export function flushTextFieldCommits(root: Root): void {
  for (const control of root.querySelectorAll<Buffered>(BUFFERED))
    commit(control);
}

/**
 * Make every clearable `TextField` below root clear itself: its clear button
 * empties the field, announces the change with bubbling `input` and `change`
 * events (as typing would), and returns focus to the field. The button hides
 * itself while the field is empty. A field with `showCount` keeps its
 * `count / maxLength` current as people type.
 *
 * A field with `commitDelay` dispatches a bubbling `kui-commit` event
 * ({@link TextFieldCommitDetail}) once typing pauses for that many
 * milliseconds, and at once on blur, Enter in a single-line field, form
 * submit, and clear, never mid-composition. Native `input` and `change`
 * events are unchanged. Dispose with the owning application; disposing
 * cancels pending commits below root.
 */
export function wireTextFields(root: Root): () => void {
  const onClick = (event: Event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>(CLEAR)
        : null;
    const input = button
      ?.closest(FIELD)
      ?.querySelector<HTMLInputElement>(INPUT);
    if (!input || input.disabled || input.readOnly) return;
    event.preventDefault();
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const control = buffered(input);
    if (control) commit(control);
    input.focus();
  };
  const onInput = (event: Event) => {
    const input = textControl(event.target);
    if (!input) return;
    const control = buffered(input);
    // A composition commits once, when it ends (`compositionend`).
    if (control && !(event as InputEvent).isComposing) schedule(control);
    const count = input
      .closest(FIELD)
      ?.querySelector<HTMLElement>('[data-text-field-count]');
    if (!count) return;
    count.textContent = `${String(input.value.length)} / ${String(input.maxLength)}`;
  };
  const onCompositionEnd = (event: Event) => {
    const control = buffered(event.target);
    if (control) schedule(control);
  };
  // The capture-phase flushes below run before the application's own
  // blur, Enter, and submit handlers, so those see the committed text.
  const onFocusOut = (event: Event) => {
    const control = buffered(event.target);
    if (control) commit(control);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    const control = buffered(event.target);
    if (control instanceof HTMLInputElement) commit(control);
  };
  const onSubmit = (event: Event) => {
    if (event.target instanceof HTMLFormElement)
      flushTextFieldCommits(event.target);
  };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('compositionend', onCompositionEnd);
  root.addEventListener('focusout', onFocusOut, true);
  root.addEventListener('keydown', onKeyDown as EventListener, true);
  root.addEventListener('submit', onSubmit, true);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    root.removeEventListener('compositionend', onCompositionEnd);
    root.removeEventListener('focusout', onFocusOut, true);
    root.removeEventListener('keydown', onKeyDown as EventListener, true);
    root.removeEventListener('submit', onSubmit, true);
    for (const control of root.querySelectorAll<Buffered>(BUFFERED))
      cancel(control);
  };
}
