/** Where and how a context menu was requested. */
export type ContextMenuOrigin = {
  /** Viewport x: the pointer, or the focused element's inline-start edge. */
  x: number;
  /** Viewport y: the pointer, or the focused element's bottom edge. */
  y: number;
  /** The element focus returns to when the menu closes. */
  opener: HTMLElement;
  /** `pointer` for a right-click or ctrl-click, `keyboard` for Shift+F10 or the context-menu key. */
  source: 'pointer' | 'keyboard';
};

/** Opens the menu for `target`, the element matching the wired selector. */
export type ContextMenuOpener = (
  target: HTMLElement,
  origin: ContextMenuOrigin,
) => void;

function isContextMenuKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
}

/**
 * Call `open` once per context-menu gesture on an element matching `selector`
 * inside `root` (KF-0EKJS5): from a pointer `contextmenu` with the pointer
 * point, or from Shift+F10 or the context-menu key with the focused element as
 * the anchor and focus-return opener. WebKit on macOS sends no `contextmenu`
 * for those keys, so the helper handles them itself, and it suppresses the
 * keyboard `contextmenu` that Chromium and Firefox send after them, so the
 * menu never opens twice. Pass the origin to `openPopupMenuAt`. Returns a
 * disposer.
 */
export function wireContextMenuTrigger(
  root: Element,
  selector: string,
  open: ContextMenuOpener,
): () => void {
  // Set by a handled key until its keyup has finished dispatching, so the
  // engine's own keyboard contextmenu (sent on keydown or keyup) is dropped.
  // The keyup is heard on the document: focus may have moved into the menu.
  let keyboardGesture = false;
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? globalThis;

  const targetOf = (node: EventTarget | null): HTMLElement | null => {
    const match =
      node instanceof Element ? node.closest<HTMLElement>(selector) : null;
    return match !== null && root.contains(match) ? match : null;
  };

  const onKeyDown = (event: Event) => {
    const key = event as KeyboardEvent;
    if (key.defaultPrevented || !isContextMenuKey(key)) return;
    const opener = key.target as HTMLElement;
    const target = targetOf(opener);
    if (target === null) return;
    key.preventDefault();
    keyboardGesture = true;
    if (key.repeat) return;
    const rect = opener.getBoundingClientRect();
    open(target, { x: rect.left, y: rect.bottom, opener, source: 'keyboard' });
  };
  const onKeyUp = () => {
    if (keyboardGesture)
      view.setTimeout(() => {
        keyboardGesture = false;
      });
  };
  const onContextMenu = (event: Event) => {
    const target = targetOf(event.target);
    if (target === null) return;
    event.preventDefault();
    if (keyboardGesture) return;
    const { clientX, clientY } = event as MouseEvent;
    open(target, { x: clientX, y: clientY, opener: target, source: 'pointer' });
  };

  root.addEventListener('keydown', onKeyDown);
  doc.addEventListener('keyup', onKeyUp, true);
  root.addEventListener('contextmenu', onContextMenu);
  return () => {
    root.removeEventListener('keydown', onKeyDown);
    doc.removeEventListener('keyup', onKeyUp, true);
    root.removeEventListener('contextmenu', onContextMenu);
  };
}
