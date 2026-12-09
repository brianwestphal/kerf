import { afterEach, describe, expect, it, vi } from 'vitest';

import { wireContextMenuTrigger } from '../../src/popup-menu.js';

// KF-0EKJS5: one open per context-menu gesture, from a pointer or Shift+F10 /
// the context-menu key, without the engine's keyboard contextmenu doubling it.
afterEach(() => {
  document.body.innerHTML = '';
});

function setup() {
  document.body.innerHTML = `
    <ul id="list">
      <li data-row="a"><button id="a">A</button></li>
      <li data-row="b"><button id="b">B</button></li>
      <li id="plain"><button id="p">P</button></li>
    </ul>
    <button id="outside">Outside</button>`;
  const root = document.getElementById('list')!;
  const open = vi.fn();
  const dispose = wireContextMenuTrigger(root, '[data-row]', open);
  return {
    root,
    open,
    dispose,
    $: (id: string) => document.getElementById(id)!,
  };
}

const key = (
  el: Element,
  type: 'keydown' | 'keyup',
  init: KeyboardEventInit,
) => {
  const event = new KeyboardEvent(type, {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  el.dispatchEvent(event);
  return event;
};
const contextmenu = (el: Element, clientX = 0, clientY = 0) => {
  const event = new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
  });
  el.dispatchEvent(event);
  return event;
};
const tick = () => new Promise((resolve) => globalThis.setTimeout(resolve));

describe('wireContextMenuTrigger', () => {
  it('opens at the pointer for a right-click on a matching element', () => {
    const { open, $ } = setup();
    const event = contextmenu($('a'), 40, 60);
    expect(event.defaultPrevented).toBe(true);
    expect(open).toHaveBeenCalledOnce();
    expect(open).toHaveBeenCalledWith($('a').parentElement, {
      x: 40,
      y: 60,
      opener: $('a').parentElement,
      source: 'pointer',
    });
  });

  it('opens from Shift+F10 and the context-menu key at the focused element', () => {
    const { open, $ } = setup();
    const button = $('b');
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 10, y: 20, width: 50, height: 16 }),
    );
    const shiftF10 = key(button, 'keydown', { key: 'F10', shiftKey: true });
    expect(shiftF10.defaultPrevented).toBe(true);
    expect(open).toHaveBeenLastCalledWith(button.parentElement, {
      x: 10,
      y: 36,
      opener: button,
      source: 'keyboard',
    });
    key($('a'), 'keydown', { key: 'ContextMenu' });
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('drops the keyboard contextmenu the engine sends after the key, then resumes', async () => {
    const { open, $ } = setup();
    key($('a'), 'keydown', { key: 'ContextMenu' });
    // Chromium/Firefox send contextmenu on keydown or keyup; both are dropped.
    expect(contextmenu($('a')).defaultPrevented).toBe(true);
    key(document.body, 'keyup', { key: 'ContextMenu' });
    contextmenu($('a'));
    expect(open).toHaveBeenCalledOnce();
    await tick();
    contextmenu($('a'), 5, 5);
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('ignores repeats, modified keys, handled keys, and other keys', () => {
    const { open, $ } = setup();
    key($('a'), 'keydown', { key: 'F10', shiftKey: true, repeat: true });
    key($('a'), 'keydown', { key: 'F10', shiftKey: true, ctrlKey: true });
    key($('a'), 'keydown', { key: 'F10', shiftKey: true, metaKey: true });
    key($('a'), 'keydown', { key: 'F10', shiftKey: true, altKey: true });
    key($('a'), 'keydown', { key: 'F10' });
    key($('a'), 'keydown', { key: 'Enter' });
    const handled = new KeyboardEvent('keydown', {
      key: 'ContextMenu',
      bubbles: true,
      cancelable: true,
    });
    handled.preventDefault();
    $('a').dispatchEvent(handled);
    expect(open).not.toHaveBeenCalled();
    key(document.body, 'keyup', { key: 'Enter' });
  });

  it('ignores elements outside the selector or the root, and stops when disposed', () => {
    const { root, open, dispose, $ } = setup();
    expect(contextmenu($('p')).defaultPrevented).toBe(false);
    key($('p'), 'keydown', { key: 'ContextMenu' });
    contextmenu($('outside'));
    // A match that is an ancestor of the root does not count.
    const innerOpen = vi.fn();
    const inner = wireContextMenuTrigger($('a'), '[data-row]', innerOpen);
    contextmenu($('a'));
    inner();
    expect(innerOpen).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledOnce();
    open.mockClear();
    root.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    expect(open).not.toHaveBeenCalled();
    dispose();
    contextmenu($('a'));
    key($('a'), 'keydown', { key: 'ContextMenu' });
    expect(open).not.toHaveBeenCalled();
  });
});
