import {
  cancelPendingCommit,
  dispatchCommit,
  flushPendingCommit,
  scheduleCommit,
} from '../../../../shared/dom/pending-commit.js';

type Root = HTMLElement | Document;

const COMPOSER = '[data-component="message-composer"]';
const ACTION = 'wa-button, button, [data-action]';
const BUFFERED = '.kui-message-composer__field[data-commit-delay]';

/** The `detail` of a `commitDelay` composer's `kui-commit` event: its text when it committed. */
export interface MessageComposerCommitDetail {
  value: string;
}

const bufferedField = (
  target: EventTarget | null,
): HTMLTextAreaElement | null =>
  target instanceof HTMLTextAreaElement && target.matches(BUFFERED)
    ? target
    : null;

const blank = (text: string): boolean => text.trim() === '';

/**
 * Send every pending `commitDelay` commit of a `MessageComposer` below root
 * now, as if typing had paused. Call it before reading the drafts the commits
 * feed (saving, switching conversations, a page hide).
 */
export function flushMessageComposerCommits(root: Root): void {
  for (const field of root.querySelectorAll(BUFFERED))
    flushPendingCommit(field);
}

/** IME keydowns report keyCode 229 (WebKit sends it after compositionend). */
const IME_KEY_CODE = 229;

function composerFieldOf(
  target: EventTarget | null,
): HTMLTextAreaElement | null {
  if (
    !(target instanceof HTMLTextAreaElement) ||
    !target.classList.contains('kui-message-composer__field')
  )
    return null;
  const composer = target.closest<HTMLElement>(COMPOSER);
  return composer?.dataset.submitOnEnter === 'true' ? target : null;
}

function isUnavailable(action: Element): boolean {
  return (
    action.hasAttribute('disabled') ||
    action.hasAttribute('loading') ||
    action.getAttribute('aria-busy') === 'true' ||
    action.getAttribute('aria-disabled') === 'true' ||
    (action as Element & { disabled?: unknown }).disabled === true
  );
}

/**
 * Enter-to-send for every `MessageComposer` rendered with `submitOnEnter` below
 * root. In its field, Enter (alone or with Cmd or Ctrl) activates the
 * composer's first trailing action, so a keyboard send runs the same
 * delegated handler as a click. Shift+Enter and Alt+Enter insert a newline.
 * Nothing is sent, and no newline is inserted, when the message is empty or
 * whitespace-only, the key is auto-repeating, or the first action is
 * disabled, loading (a busy `Button` reports `aria-busy`), or
 * `aria-disabled`. An Enter that commits an IME
 * composition (`isComposing`, keyCode 229, or between `compositionstart` and
 * `compositionend`) is left to the input method.
 *
 * A composer with `commitDelay` dispatches a bubbling `kui-commit` event
 * ({@link MessageComposerCommitDetail}) from its field once typing pauses for
 * that many milliseconds. It commits at once when the message turns empty or
 * non-empty, on blur, on a click in the composer outside the field (such as
 * Send), before Enter-to-send activates the send action, and on form submit,
 * never mid-composition. Dispose with the owning application; disposing
 * cancels pending commits below root.
 */
export function wireMessageComposers(root: Root): () => void {
  const composing = new WeakSet<HTMLTextAreaElement>();
  // KF-AQ4Z5K: the text before the edit in progress, and after the last one,
  // to tell when a buffered message turns empty or non-empty.
  const before = new WeakMap<HTMLTextAreaElement, string>();
  const last = new WeakMap<HTMLTextAreaElement, string>();
  const settle = (field: HTMLTextAreaElement) => {
    const previous = before.get(field) ?? last.get(field) ?? field.defaultValue;
    before.delete(field);
    last.set(field, field.value);
    if (blank(previous) === blank(field.value)) {
      scheduleCommit(field);
      return;
    }
    cancelPendingCommit(field);
    dispatchCommit(field);
  };
  const onCompositionStart = (event: Event) => {
    const field = composerFieldOf(event.target);
    if (field) composing.add(field);
  };
  const onCompositionEnd = (event: Event) => {
    const field = composerFieldOf(event.target);
    if (field) composing.delete(field);
    const buffered = bufferedField(event.target);
    if (buffered) settle(buffered);
  };
  const onBeforeInput = (event: Event) => {
    const field = bufferedField(event.target);
    if (field && !before.has(field)) before.set(field, field.value);
  };
  const onInput = (event: Event) => {
    const field = bufferedField(event.target);
    // A composition commits once, when it ends (`compositionend`).
    if (field && !(event as InputEvent).isComposing) settle(field);
  };
  // The capture-phase flushes below run before the application's own blur,
  // send, and submit handlers, so those see the committed text.
  const onFocusOut = (event: Event) => {
    const field = bufferedField(event.target);
    if (field) flushPendingCommit(field);
  };
  const onClick = (event: Event) => {
    if (!(event.target instanceof Element) || bufferedField(event.target))
      return;
    const field = event.target.closest(COMPOSER)?.querySelector(BUFFERED);
    if (field) flushPendingCommit(field);
  };
  const onSubmit = (event: Event) => {
    if (event.target instanceof HTMLFormElement)
      flushMessageComposerCommits(event.target);
  };
  const onKeyDown = (event: Event) => {
    const key = event as KeyboardEvent;
    if (key.key !== 'Enter' || key.shiftKey || key.altKey) return;
    const field = composerFieldOf(key.target);
    if (!field || field.disabled) return;
    if (key.isComposing || key.keyCode === IME_KEY_CODE || composing.has(field))
      return;
    key.preventDefault();
    if (key.repeat || field.value.trim() === '') return;
    // composerFieldOf found the field inside a composer.
    const action = field
      .closest(COMPOSER)!
      .querySelector(':scope > .kui-toolbar > .kui-toolbar__trailing')
      ?.querySelector<HTMLElement>(ACTION);
    if (!action || isUnavailable(action)) return;
    flushPendingCommit(field);
    action.click();
  };
  root.addEventListener('compositionstart', onCompositionStart);
  root.addEventListener('compositionend', onCompositionEnd);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('beforeinput', onBeforeInput, true);
  root.addEventListener('input', onInput);
  root.addEventListener('focusout', onFocusOut, true);
  root.addEventListener('click', onClick, true);
  root.addEventListener('submit', onSubmit, true);
  return () => {
    root.removeEventListener('compositionstart', onCompositionStart);
    root.removeEventListener('compositionend', onCompositionEnd);
    root.removeEventListener('keydown', onKeyDown);
    root.removeEventListener('beforeinput', onBeforeInput, true);
    root.removeEventListener('input', onInput);
    root.removeEventListener('focusout', onFocusOut, true);
    root.removeEventListener('click', onClick, true);
    root.removeEventListener('submit', onSubmit, true);
    for (const field of root.querySelectorAll(BUFFERED))
      cancelPendingCommit(field);
  };
}
