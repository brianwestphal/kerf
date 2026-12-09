/**
 * KF-ZYWBMY: move Tab focus inside a focus trap explicitly instead of
 * intervening only at its ends. macOS WebKit's plain Tab (Safari and
 * WKWebView apps with Full Keyboard Access off, the macOS default) stops
 * only at text fields and a few form controls, never at buttons, so a trap
 * that leaves the middle steps to the engine lets Tab jump from a button
 * inside the trap to a text field in the covered page.
 */

/**
 * Move focus for a Tab (`event.shiftKey` for backward) among `stops`, the
 * trap's focusable controls in DOM order, wrapping at either end. Focus
 * that is outside `container` comes back in at the first stop (the last for
 * Shift+Tab); focus inside it on a control that is not itself a stop moves
 * to the next stop after it in document order. A radio group counts as one
 * stop, its checked radio (or its first when none is checked), as native
 * Tab treats it. Does nothing when there is no stop, so the engine's own
 * Tab applies.
 */
export function moveTrappedTab(
  event: KeyboardEvent,
  container: Element,
  stops: readonly HTMLElement[],
): void {
  const candidates = radioGroupStops(stops);
  if (candidates.length === 0) return;
  event.preventDefault();
  const backward = event.shiftKey;
  const active = container.ownerDocument.activeElement;
  const count = candidates.length;
  let index: number;
  const at = stopIndex(candidates, active);
  if (at >= 0) index = backward ? at - 1 : at + 1;
  else if (active && active !== container && container.contains(active))
    index = backward
      ? lastBefore(candidates, active)
      : firstAfter(candidates, active);
  else index = backward ? count - 1 : 0;
  // A control that refuses focus (hidden after the stops were read) is
  // skipped, so one press always lands somewhere inside the trap.
  for (let tried = 0; tried < count; tried += 1) {
    const target = candidates[((index % count) + count) % count]!;
    target.focus();
    if (container.ownerDocument.activeElement === target) return;
    index += backward ? -1 : 1;
  }
}

/**
 * The index of the stop that `active` is, or stands for: a radio of a named
 * group stands for its group's stop, so Tab leaves the group.
 */
function stopIndex(
  stops: readonly HTMLElement[],
  active: Element | null,
): number {
  if (!active) return -1;
  const index = stops.indexOf(active as HTMLElement);
  if (index >= 0 || !isNamedRadio(active as HTMLElement)) return index;
  const { name } = active as HTMLInputElement;
  return stops.findIndex((stop) => isNamedRadio(stop) && stop.name === name);
}

/** Keep one stop per named radio group: its checked radio, else its first. */
function radioGroupStops(stops: readonly HTMLElement[]): HTMLElement[] {
  const groups = new Map<string, HTMLInputElement[]>();
  for (const stop of stops)
    if (isNamedRadio(stop)) {
      const group = groups.get(stop.name) ?? [];
      group.push(stop);
      groups.set(stop.name, group);
    }
  return stops.filter((stop) => {
    if (!isNamedRadio(stop)) return true;
    const group = groups.get(stop.name)!;
    const checked = group.find((radio) => radio.checked);
    return stop === (checked ?? group[0]);
  });
}

function isNamedRadio(element: HTMLElement): element is HTMLInputElement {
  return (
    element.localName === 'input' &&
    (element as HTMLInputElement).type === 'radio' &&
    (element as HTMLInputElement).name !== ''
  );
}

/** Index of the first stop after `node` in document order (wraps to 0). */
function firstAfter(stops: readonly HTMLElement[], node: Node): number {
  const index = stops.findIndex(
    (stop) =>
      (node.compareDocumentPosition(stop) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
      0,
  );
  return index < 0 ? 0 : index;
}

/** Index of the last stop before `node` in document order (wraps to the end). */
function lastBefore(stops: readonly HTMLElement[], node: Node): number {
  for (let index = stops.length - 1; index >= 0; index -= 1)
    if (
      (node.compareDocumentPosition(stops[index]!) &
        Node.DOCUMENT_POSITION_PRECEDING) !==
      0
    )
      return index;
  return stops.length - 1;
}
