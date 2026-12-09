import { afterEach, describe, expect, it, vi } from 'vitest';

import { moveNode } from '../../src/utils/moveNode.js';

afterEach(() => {
  document.body.innerHTML = '';
});

/** A parent + three connected children `a`, `b`, `c` attached to the document. */
function threeRows(): {
  parent: HTMLElement;
  a: HTMLElement;
  b: HTMLElement;
  c: HTMLElement;
} {
  const parent = document.createElement('ul');
  const a = document.createElement('li');
  const b = document.createElement('li');
  const c = document.createElement('li');
  a.textContent = 'a';
  b.textContent = 'b';
  c.textContent = 'c';
  parent.append(a, b, c);
  document.body.appendChild(parent);
  return { parent, a, b, c };
}

const order = (parent: Element): string =>
  Array.from(parent.children)
    .map((el) => el.textContent)
    .join('');

describe('moveNode', () => {
  describe('fallback path (no moveBefore on the engine)', () => {
    it('relocates a connected node via insertBefore', () => {
      const { parent, a, c } = threeRows();
      expect('moveBefore' in parent).toBe(false); // happy-dom has no moveBefore
      // Move `c` to sit before `a`.
      moveNode(parent, c, a);
      expect(order(parent)).toBe('cab');
    });

    it('appends when ref is null', () => {
      const { parent, a } = threeRows();
      moveNode(parent, a, null);
      expect(order(parent)).toBe('bca');
    });

    it('inserts a fresh (detached) node via insertBefore', () => {
      const { parent, b } = threeRows();
      const fresh = document.createElement('li');
      fresh.textContent = 'x';
      expect(fresh.isConnected).toBe(false);
      moveNode(parent, fresh, b);
      expect(order(parent)).toBe('axbc');
    });
  });

  describe('scroll offsets across a move (KF-F3Z229)', () => {
    /** A connected scroll container scrolled to (top, left), marked by its scroll event. */
    function scrolled(el: Element, top: number, left = 0): void {
      el.scrollTop = top;
      el.scrollLeft = left;
      el.dispatchEvent(new Event('scroll'));
    }
    /** What WebKit does to a detached-and-reinserted scroll container. */
    function reset(el: Element): void {
      el.scrollTop = 0;
      el.scrollLeft = 0;
    }
    const flush = () => Promise.resolve();

    it('restores a scrolled container inside the moved row', async () => {
      const { parent, a, c } = threeRows();
      const pane = document.createElement('div');
      c.appendChild(pane);
      scrolled(pane, 40, 7);
      moveNode(parent, c, a);
      reset(pane);
      await flush();
      expect([pane.scrollTop, pane.scrollLeft]).toEqual([40, 7]);
    });

    it('restores the moved node itself when it is the scroller', async () => {
      const { parent, a, c } = threeRows();
      scrolled(c, 12);
      moveNode(parent, c, a);
      reset(c);
      await flush();
      expect(c.scrollTop).toBe(12);
    });

    it('keeps the first saved offset when a node moves twice in one pass', async () => {
      const { parent, a, b, c } = threeRows();
      scrolled(c, 30);
      moveNode(parent, c, a);
      reset(c);
      moveNode(parent, c, b);
      await flush();
      expect(c.scrollTop).toBe(30);
      expect(order(parent)).toBe('acb');
    });

    it('leaves scrollers outside the moved node and unscrolled ones alone', async () => {
      const { parent, a, b, c } = threeRows();
      scrolled(b, 0); // marked, but at rest
      scrolled(a, 9);
      moveNode(parent, b, null);
      moveNode(parent, c, a);
      a.scrollTop = 3;
      b.scrollTop = 5;
      await flush();
      expect([a.scrollTop, b.scrollTop]).toEqual([3, 5]);
    });

    it('restores offsets a moveBefore resets too (Firefox)', async () => {
      const { parent, a, c } = threeRows();
      const pane = document.createElement('div');
      c.appendChild(pane);
      scrolled(pane, 55);
      (parent as unknown as { moveBefore: unknown }).moveBefore = (
        node: Node,
        ref: Node | null,
      ) => {
        HTMLElement.prototype.insertBefore.call(parent, node, ref);
        reset(pane);
      };
      moveNode(parent, c, a);
      await flush();
      expect(pane.scrollTop).toBe(55);
    });

    it('ignores a document scroll and moves of text nodes', async () => {
      const { parent, a } = threeRows();
      document.dispatchEvent(new Event('scroll'));
      const text = document.createTextNode('t');
      parent.appendChild(text);
      moveNode(parent, text, a);
      await flush();
      expect(parent.firstChild).toBe(text);
    });
  });

  describe('closed <details> on a moveBefore engine (KF-497T4B)', () => {
    /** Give `parent` a spec-faithful moveBefore stub and return its spy. */
    function stubMoveBefore(parent: HTMLElement) {
      const moveBefore = vi.fn((node: Node, ref: Node | null) => {
        parent.insertBefore(node, ref);
      });
      (parent as unknown as { moveBefore: typeof moveBefore }).moveBefore =
        moveBefore;
      return moveBefore;
    }

    it('moves a closed <details> with insertBefore', () => {
      const { parent, a, c } = threeRows();
      const moveBefore = stubMoveBefore(parent);
      const details = document.createElement('details');
      details.innerHTML = '<summary>More</summary><input>';
      c.replaceWith(details);
      const insert = vi.spyOn(parent, 'insertBefore');
      moveNode(parent, details, a);
      expect(moveBefore).not.toHaveBeenCalled();
      expect(insert).toHaveBeenCalledWith(details, a);
      expect(parent.firstElementChild).toBe(details);
    });

    it('moves a subtree holding a closed <details> with insertBefore, keeping focus inside it', () => {
      const { parent, a, c } = threeRows();
      const moveBefore = stubMoveBefore(parent);
      c.innerHTML =
        '<details><summary tabindex="0">More</summary><input></details>';
      const summary = c.querySelector<HTMLElement>('summary')!;
      summary.focus();
      // An engine whose detach blurs the moved subtree, as browsers do.
      const insert = parent.insertBefore.bind(parent);
      vi.spyOn(parent, 'insertBefore').mockImplementation(
        <T extends Node>(node: T, ref: Node | null): T => {
          (document.activeElement as HTMLElement | null)?.blur();
          return insert(node, ref);
        },
      );
      moveNode(parent, c, a);
      expect(moveBefore).not.toHaveBeenCalled();
      expect(order(parent)).toBe('Moreab');
      expect(document.activeElement).toBe(summary);
    });

    it('leaves focus outside the moved subtree, and focus it kept, alone', () => {
      const { parent, a, b, c } = threeRows();
      stubMoveBefore(parent);
      c.innerHTML = '<details><summary>More</summary></details>';
      const outside = document.createElement('button');
      document.body.append(outside);
      outside.focus();
      moveNode(parent, c, a);
      expect(document.activeElement).toBe(outside);
      // Focus an engine keeps across the move is not re-focused (modeled by
      // an insertBefore that leaves the subtree connected and focused).
      const input = document.createElement('input');
      c.querySelector('details')!.append(input);
      input.focus();
      const focus = vi.spyOn(input, 'focus');
      vi.spyOn(parent, 'insertBefore').mockImplementation(
        <T extends Node>(node: T): T => node,
      );
      moveNode(parent, c, b);
      expect(focus).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(input);
    });

    it('keeps moveBefore for an open <details>, a text node, and a fresh node', () => {
      const { parent, a, c } = threeRows();
      const moveBefore = stubMoveBefore(parent);
      c.innerHTML = '<details open><summary>More</summary></details>';
      moveNode(parent, c, a);
      expect(moveBefore).toHaveBeenCalledWith(c, a);
      const text = document.createTextNode('t');
      parent.append(text);
      moveNode(parent, text, a);
      expect(moveBefore).toHaveBeenCalledWith(text, a);
      const fresh = document.createElement('details');
      moveNode(parent, fresh, a);
      expect(moveBefore).toHaveBeenCalledTimes(2);
      expect(parent.contains(fresh)).toBe(true);
    });
  });

  describe('moveBefore path (engine supports state-preserving moves)', () => {
    it('routes a connected node through moveBefore, not insertBefore', () => {
      const { parent, a, c } = threeRows();
      // Stub a spec-faithful moveBefore that performs the move like insertBefore.
      const moveBefore = vi.fn((node: Node, ref: Node | null) => {
        HTMLElement.prototype.insertBefore.call(parent, node, ref);
      });
      (parent as unknown as { moveBefore: typeof moveBefore }).moveBefore =
        moveBefore;
      const insertSpy = vi.spyOn(parent, 'insertBefore');

      moveNode(parent, c, a);

      expect(moveBefore).toHaveBeenCalledTimes(1);
      expect(moveBefore).toHaveBeenCalledWith(c, a);
      expect(insertSpy).not.toHaveBeenCalled();
      expect(order(parent)).toBe('cab');
    });

    it('appends via moveBefore when ref is null', () => {
      const { parent, a } = threeRows();
      const moveBefore = vi.fn((node: Node, ref: Node | null) => {
        HTMLElement.prototype.insertBefore.call(parent, node, ref);
      });
      (parent as unknown as { moveBefore: typeof moveBefore }).moveBefore =
        moveBefore;

      moveNode(parent, a, null);

      expect(moveBefore).toHaveBeenCalledWith(a, null);
      expect(order(parent)).toBe('bca');
    });

    it('falls back to insertBefore for a detached node even when moveBefore exists', () => {
      // moveBefore would throw for a not-yet-connected node, so the isConnected
      // guard must keep fresh inserts on the insertBefore path.
      const { parent, b } = threeRows();
      const moveBefore = vi.fn();
      (parent as unknown as { moveBefore: typeof moveBefore }).moveBefore =
        moveBefore;
      const fresh = document.createElement('li');
      fresh.textContent = 'x';

      moveNode(parent, fresh, b);

      expect(moveBefore).not.toHaveBeenCalled();
      expect(order(parent)).toBe('axbc');
    });
  });
});
