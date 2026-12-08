const ROOT = '.kui-popup-menu';
const TRIGGER = '.kui-popup-menu__trigger';

function sameRootAttributes(oldRoot: Element, nextRoot: Element): boolean {
  const names = oldRoot.getAttributeNames();
  return (
    names.length === nextRoot.attributes.length &&
    names.every((name) =>
      name === 'data-key'
        ? nextRoot.hasAttribute(name)
        : oldRoot.getAttribute(name) === nextRoot.getAttribute(name),
    )
  );
}

/** Recover focus from an items-only rebuild while a closed trigger has focus. */
export function installClosedTriggerFocus(doc: Document): void {
  const win = doc.defaultView!;
  let stopWatching: (() => void) | undefined;
  doc.addEventListener('focusin', (event) => {
    stopWatching?.();
    const trigger = event.target;
    if (
      !(trigger instanceof win.HTMLButtonElement) ||
      !trigger.matches(TRIGGER) ||
      trigger.getAttribute('aria-expanded') !== 'false'
    )
      return;
    const root = trigger.parentElement;
    const parent = root?.parentElement;
    if (!root?.matches(ROOT) || !parent) return;

    const stop = () => {
      observer.disconnect();
      trigger.removeEventListener('focusout', onBlur);
      stopWatching = undefined;
    };
    const recover = (records: MutationRecord[]) => {
      if (root.isConnected) return;
      stop();
      const active = doc.activeElement;
      if (active && active !== doc.body && active.isConnected) return;

      const removal = records.find((record) =>
        Array.from(record.removedNodes).includes(root),
      );
      if (!removal) return;

      // A keyed morph inserts before the old root. Native replacement may
      // record both changes together, or report the insertion as its neighbor.
      const replacements = records
        .flatMap((record) =>
          Array.from(record.addedNodes).filter(
            (node) =>
              record === removal ||
              record.nextSibling === root ||
              node === removal.previousSibling,
          ),
        )
        .filter(
          (node): node is HTMLElement =>
            node instanceof win.HTMLElement &&
            node.parentElement === parent &&
            node.matches(ROOT) &&
            sameRootAttributes(root, node),
        );
      const triggers = replacements
        .map((node) =>
          node.querySelector<HTMLButtonElement>(`:scope > ${TRIGGER}`),
        )
        .filter(
          (node): node is HTMLButtonElement =>
            node !== null && trigger.isEqualNode(node),
        );
      if (triggers.length === 1) triggers[0]!.focus({ preventScroll: true });
    };
    const observer = new win.MutationObserver(recover);
    const onBlur = () => {
      // Focus can blur during removal before the mutation observer runs.
      win.queueMicrotask(() => {
        if (stopWatching !== stop) return;
        recover(observer.takeRecords());
        if (stopWatching === stop) stop();
      });
    };
    stopWatching = stop;
    trigger.addEventListener('focusout', onBlur);
    observer.observe(parent, { childList: true });
  });
}
