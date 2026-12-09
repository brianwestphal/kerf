import type { ReadonlySignal } from 'kerfjs';

/**
 * Text for a component text prop: a plain string, or a signal the component
 * renders as a fine-grained value hole (KF-DV0HVG). Inside `mount()`, a
 * signal's later writes update only that text node, without re-running the
 * host render, so ticking copy (an elapsed time, a live count) does not
 * re-render the app. Outside a mount (SSR, `toString()`), a signal renders its
 * current value.
 *
 * A bound value changes text only. Anything that depends on whether the text
 * is present (an optional line, a badge) is decided when the host renders, so
 * pass `undefined` rather than a signal holding `''` to drop it.
 */
export type BoundText = string | ReadonlySignal<string>;
