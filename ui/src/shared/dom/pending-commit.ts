// KF-FBNMEZ / KF-AQ4Z5K buffered typing: one pending, delayed action per
// element. TextField and MessageComposer use it to send `kui-commit` at a
// typing pause, and SearchField to coalesce `onEdit`. The pending action lives
// on the element itself, so every wiring call and every `flush…(root)` helper
// that reaches the element sees the same state, and it dies with the element.

import { realmOf } from './realm.js';

const PENDING = Symbol('kui-pending-commit');

interface Pending {
  timer: number;
  run: () => void;
}

type Host = Element & { [PENDING]?: Pending };

/** Drop `element`'s scheduled action without running it. */
export function cancelPendingCommit(element: Element): void {
  const host = element as Host;
  const pending = host[PENDING];
  if (!pending) return;
  realmOf(element).clearTimeout(pending.timer);
  delete host[PENDING];
}

/** Run `element`'s scheduled action now, if it has one. */
export function flushPendingCommit(element: Element): void {
  const pending = (element as Host)[PENDING];
  if (!pending) return;
  cancelPendingCommit(element);
  pending.run();
}

/**
 * Schedule `run` for `element` after `delay` milliseconds, replacing any action
 * it already has. A delay that is not a positive finite number runs on the next
 * task. The timer runs on the element's own window.
 */
export function schedulePendingCommit(
  element: Element,
  delay: number,
  run: () => void,
): void {
  cancelPendingCommit(element);
  const pending: Pending = {
    run,
    timer: realmOf(element).setTimeout(
      () => {
        flushPendingCommit(element);
      },
      Number.isFinite(delay) && delay > 0 ? delay : 0,
    ),
  };
  (element as Host)[PENDING] = pending;
}

/** The `detail` of a buffered field's `kui-commit` event. */
export interface CommitDetail {
  value: string;
}

/** Dispatch a bubbling `kui-commit` event carrying the control's current text. */
export function dispatchCommit(
  control: HTMLInputElement | HTMLTextAreaElement,
): void {
  control.dispatchEvent(
    new CustomEvent<CommitDetail>('kui-commit', {
      bubbles: true,
      detail: { value: control.value },
    }),
  );
}

/** Schedule a `kui-commit` for a control after its `data-commit-delay`. */
export function scheduleCommit(
  control: HTMLInputElement | HTMLTextAreaElement,
): void {
  schedulePendingCommit(control, Number(control.dataset.commitDelay), () => {
    dispatchCommit(control);
  });
}
