/**
 * State-preserving node move with a transparent fallback.
 *
 * `Node.prototype.moveBefore(node, ref)` (Chromium 133+, spreading to other
 * engines) performs an ATOMIC move: the node is never disconnected from the
 * document, so focus, selection, `<iframe>` document state, playing media,
 * running CSS transitions/animations, and open `popover`/`dialog`/fullscreen
 * state all survive. `insertBefore` on an already-connected node detaches and
 * re-attaches it, tearing every one of those down.
 *
 * kerf's keyed-list reconcilers and `morph()` move already-connected rows on
 * every reorder, so routing those moves through `moveBefore` preserves live row
 * state that the focus snapshot in `list-reconcile-focus.ts` can only
 * approximate (and only for text inputs). That module stays for the fallback
 * path; where `moveBefore` runs it self-no-ops (focus never left, so
 * `restoreFocus`'s `document.activeElement === snap.el` guard returns early).
 *
 * ## Why the `isConnected` guard, not a bare `moveBefore` call
 *
 * `moveBefore` is only valid for a node already connected in the same tree as
 * `parent`; it throws for a detached (freshly-parsed) node. Several kerf move
 * sites are *mixed* — a reverse pass that inserts brand-new rows AND relocates
 * surviving ones in one loop. Rather than force each caller to branch, this
 * helper routes per node: a connected node takes the atomic `moveBefore` path,
 * a detached one falls back to `insertBefore` (its state is fresh anyway, so
 * there is nothing to preserve). Callers still keep `insertBefore` directly at
 * pure-insert sites, where routing through here would only add a dead guard.
 *
 * The connected-node invariant kerf relies on: at every `moveNode` call site
 * the node's current parent IS `parent` (a live row being relocated within its
 * own list/container), so it is connected in the same document as `parent` and
 * `moveBefore` cannot throw. Engines without `moveBefore` fall back to
 * `insertBefore` everywhere, matching kerf's prior behavior byte-for-byte.
 */

interface MoveBeforeCapable {
  moveBefore(node: Node, ref: Node | null): void;
}

/*
 * KF-F3Z229 scroll survival. `insertBefore` detaches a connected subtree, so an
 * engine without `moveBefore` (WebKit today) resets the scroll offsets of every
 * scroll container inside it, and Firefox's `moveBefore` resets them too
 * (measured in Firefox 155). Chromium's `moveBefore` keeps them, where the
 * restore below writes back the same values. Reading `scrollTop` across each
 * moved subtree would force a layout after every preceding move, so a
 * capture-phase `scroll` listener marks instead: the scrolled element and each
 * of its ancestors join `scrollMarks`. A move whose node is unmarked costs one
 * WeakSet lookup; only a marked one walks its subtree (no layout) and reads the
 * offsets of its marked elements. The weak table's entries die with their
 * nodes, so it sits outside Design rule 5's list.
 */
const scrollMarks = new WeakSet<Node>();

/* c8 ignore next -- tests always have a document; the server arm runs in SSR */
if (typeof document !== 'undefined') {
  document.addEventListener(
    'scroll',
    (event) => {
      for (let node = event.target as Node | null; node; node = node.parentNode)
        scrollMarks.add(node);
    },
    { capture: true, passive: true },
  );
}

type ScrollOffset = readonly [Element, number, number];

/**
 * The non-zero scroll offsets of marked elements in `node`'s subtree (the node
 * itself included). A zero offset is skipped, so a node moved twice in one pass
 * never overwrites the offset its first move saved.
 */
function saveScrollOffsets(node: Node): ScrollOffset[] {
  const saved: ScrollOffset[] = [];
  if (scrollMarks.has(node))
    for (const el of [
      node as Element,
      ...(node as Element).querySelectorAll('*'),
    ])
      if (scrollMarks.has(el) && (el.scrollTop || el.scrollLeft))
        saved.push([el, el.scrollTop, el.scrollLeft]);
  return saved;
}

/**
 * KF-497T4B: whether `node` is, or contains, a closed `<details>`. Chromium
 * (153) can leave a closed `<details>` that `moveBefore` relocates painting
 * its content: `open` is false and its `::details-content` computes
 * `content-visibility: hidden`, yet the content keeps a box and passes
 * `checkVisibility()` across frames. Only a full page reproduced it, and
 * `insertBefore` reliably did not, so such a move takes `insertBefore`. A
 * closed `<details>` shows only its summary, so little live state is lost;
 * focus inside the moved subtree is put back.
 */
const CLOSED_DETAILS = 'details:not([open])';
function holdsClosedDetails(node: Node): boolean {
  return (
    node.nodeType === 1 &&
    ((node as Element).matches(CLOSED_DETAILS) ||
      (node as Element).querySelector(CLOSED_DETAILS) !== null)
  );
}

/**
 * Move `node` to sit before `ref` inside `parent` (or to the end when `ref` is
 * `null`), preserving the node's live state via `moveBefore` where the engine
 * supports it and the node is already connected; otherwise `insertBefore`.
 */
export function moveNode(parent: Node, node: Node, ref: Node | null): void {
  const connected = node.isConnected;
  const saved = connected ? saveScrollOffsets(node) : [];
  const move = (parent as Partial<MoveBeforeCapable>).moveBefore;
  if (move === undefined || !connected) parent.insertBefore(node, ref);
  else if (!holdsClosedDetails(node)) move.call(parent, node, ref);
  else {
    // A closed-details subtree on a moveBefore engine (KF-497T4B): detach and
    // reinsert, then give focus back to the element inside that held it.
    const doc = node.ownerDocument!;
    const active = doc.activeElement as HTMLElement | null;
    parent.insertBefore(node, ref);
    if (active && active !== doc.activeElement && node.contains(active))
      active.focus({ preventScroll: true });
  }
  // Restore after the whole move pass (still before paint), once the moved
  // subtree has its final position and layout.
  if (saved.length > 0)
    globalThis.queueMicrotask(() => {
      for (const [el, top, left] of saved) {
        el.scrollTop = top;
        el.scrollLeft = left;
      }
    });
}
