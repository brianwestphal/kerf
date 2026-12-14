import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MessageComposer,
  type MessageComposerProps,
} from '../../src/components/forms/message-composer/message-composer.js';
import {
  flushMessageComposerCommits,
  type MessageComposerCommitDetail,
  wireMessageComposers,
} from '../../src/components/forms/message-composer/wiring/wire-message-composers.js';

const disposers: Array<() => void> = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.replaceChildren();
});

function setup(
  props: Partial<MessageComposerProps> = {},
  trailing: unknown = (
    <button type="button" data-action="send">
      Send
    </button>
  ),
) {
  const host = document.createElement('div');
  host.innerHTML = String(
    MessageComposer({
      name: 'message',
      label: 'Message',
      submitOnEnter: true,
      trailing: trailing as MessageComposerProps['trailing'],
      ...props,
    }),
  );
  document.body.append(host);
  disposers.push(wireMessageComposers(host));
  const field = host.querySelector('textarea')!;
  const sent = vi.fn();
  host.addEventListener('click', (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[data-action="send"]')
    )
      sent();
  });
  return { host, field, sent };
}

function press(
  field: HTMLTextAreaElement,
  init: KeyboardEventInit & { keyCode?: number } = {},
) {
  const event = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  if (init.keyCode !== undefined)
    Object.defineProperty(event, 'keyCode', { value: init.keyCode });
  field.dispatchEvent(event);
  return event;
}

describe('MessageComposer submitOnEnter', () => {
  it('marks the root and announces the Enter shortcut on the field', () => {
    const host = document.createElement('div');
    host.innerHTML = String(
      MessageComposer({
        name: 'message',
        label: 'Message',
        submitOnEnter: true,
        rootAttributes: {
          'data-submit-on-enter': 'spoofed',
        } as Record<`data-${string}`, string>,
        trailing: <button type="button">Send</button>,
      }),
    );
    const root = host.querySelector<HTMLElement>('.kui-message-composer')!;
    expect(root.dataset.submitOnEnter).toBe('true');
    expect(
      host.querySelector('textarea')!.getAttribute('aria-keyshortcuts'),
    ).toBe('Enter');
  });

  it('is off by default and cannot be spoofed through rootAttributes', () => {
    const host = document.createElement('div');
    host.innerHTML = String(
      MessageComposer({
        name: 'message',
        label: 'Message',
        rootAttributes: {
          'data-submit-on-enter': 'true',
        } as Record<`data-${string}`, string>,
        trailing: <button type="button">Send</button>,
      }),
    );
    const root = host.querySelector<HTMLElement>('.kui-message-composer')!;
    expect(root.hasAttribute('data-submit-on-enter')).toBe(false);
    expect(
      host.querySelector('textarea')!.hasAttribute('aria-keyshortcuts'),
    ).toBe(false);
  });
});

describe('wireMessageComposers', () => {
  it('sends on Enter, Cmd+Enter, and Ctrl+Enter by clicking the first trailing action', () => {
    const { field, sent } = setup();
    field.value = 'Hello';
    expect(press(field).defaultPrevented).toBe(true);
    expect(press(field, { metaKey: true }).defaultPrevented).toBe(true);
    expect(press(field, { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(sent).toHaveBeenCalledTimes(3);
  });

  it('leaves Shift+Enter, Alt+Enter, and other keys to the field', () => {
    const { field, sent } = setup();
    field.value = 'Hello';
    expect(press(field, { shiftKey: true }).defaultPrevented).toBe(false);
    expect(press(field, { altKey: true }).defaultPrevented).toBe(false);
    expect(press(field, { key: 'a' }).defaultPrevented).toBe(false);
    expect(sent).not.toHaveBeenCalled();
  });

  it('does not send an empty or whitespace-only message, or insert a newline', () => {
    const { field, sent } = setup();
    expect(press(field).defaultPrevented).toBe(true);
    field.value = '  \n\t ';
    expect(press(field).defaultPrevented).toBe(true);
    expect(sent).not.toHaveBeenCalled();
  });

  it('ignores an auto-repeating Enter', () => {
    const { field, sent } = setup();
    field.value = 'Hello';
    expect(press(field, { repeat: true }).defaultPrevented).toBe(true);
    expect(sent).not.toHaveBeenCalled();
  });

  it('leaves an Enter that commits an IME composition to the input method', () => {
    const { field, sent } = setup();
    field.value = 'にほん';
    expect(press(field, { isComposing: true }).defaultPrevented).toBe(false);
    expect(press(field, { keyCode: 229 }).defaultPrevented).toBe(false);
    field.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    expect(press(field).defaultPrevented).toBe(false);
    field.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true }),
    );
    expect(sent).not.toHaveBeenCalled();
    // After the composition ends, Enter sends.
    press(field);
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a composer without submitOnEnter or a plain textarea', () => {
    const { host, field, sent } = setup({ submitOnEnter: false });
    field.value = 'Hello';
    expect(press(field).defaultPrevented).toBe(false);
    const plain = document.createElement('textarea');
    plain.value = 'Hello';
    host.append(plain);
    expect(press(plain).defaultPrevented).toBe(false);
    plain.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    plain.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true }),
    );
    expect(sent).not.toHaveBeenCalled();
  });

  it('does not send from a disabled field', () => {
    const { field, sent } = setup({ disabled: true });
    field.value = 'Hello';
    expect(press(field).defaultPrevented).toBe(false);
    expect(sent).not.toHaveBeenCalled();
  });

  it('does not send while the first action is disabled, loading, or aria-disabled', () => {
    for (const actions of [
      <button type="button" data-action="send" disabled>
        Send
      </button>,
      <wa-button data-action="send" loading>
        Send
      </wa-button>,
      // A busy Button.
      <button type="button" data-action="send" aria-busy="true">
        Send
      </button>,
      <span data-action="send" aria-disabled="true">
        Send
      </span>,
    ]) {
      const { field, sent } = setup({}, actions);
      field.value = 'Hello';
      expect(press(field).defaultPrevented).toBe(true);
      expect(sent).not.toHaveBeenCalled();
    }
  });

  it('reads a disabled property on a custom-element action', () => {
    const { host, field, sent } = setup(
      {},
      <wa-button data-action="send">Send</wa-button>,
    );
    const action = host.querySelector('wa-button')!;
    Object.defineProperty(action, 'disabled', { value: true });
    field.value = 'Hello';
    press(field);
    expect(sent).not.toHaveBeenCalled();
  });

  it('activates only the first action and does nothing without one', () => {
    const { field, sent } = setup(
      {},
      <>
        <button type="button" data-action="send">
          Send
        </button>
        <button type="button" data-action="other">
          Other
        </button>
      </>,
    );
    field.value = 'Hello';
    press(field);
    expect(sent).toHaveBeenCalledTimes(1);
    const empty = setup({}, <span>No action</span>);
    empty.field.value = 'Hello';
    expect(press(empty.field).defaultPrevented).toBe(true);
    expect(empty.sent).not.toHaveBeenCalled();
  });

  it('stops listening once disposed', () => {
    const host = document.createElement('div');
    host.innerHTML = String(
      MessageComposer({
        name: 'message',
        label: 'Message',
        submitOnEnter: true,
        trailing: (
          <button type="button" data-action="send">
            Send
          </button>
        ),
      }),
    );
    document.body.append(host);
    const sent = vi.fn();
    host.addEventListener('click', sent);
    const dispose = wireMessageComposers(document);
    const field = host.querySelector('textarea')!;
    field.value = 'Hello';
    dispose();
    field.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    expect(press(field).defaultPrevented).toBe(false);
    expect(sent).not.toHaveBeenCalled();
  });
});

describe('MessageComposer commitDelay (KF-AQ4Z5K)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function buffered(props: Partial<MessageComposerProps> = {}) {
    vi.useFakeTimers();
    const view = setup({ commitDelay: 300, ...props });
    const commits: string[] = [];
    view.host.addEventListener('kui-commit', (event) => {
      commits.push(
        (event as CustomEvent<MessageComposerCommitDetail>).detail.value,
      );
    });
    const type = (text: string, init: InputEventInit = {}) => {
      view.field.dispatchEvent(
        new InputEvent('beforeinput', { bubbles: true, ...init }),
      );
      view.field.value = text;
      view.field.dispatchEvent(
        new InputEvent('input', { bubbles: true, ...init }),
      );
    };
    return { ...view, commits, type };
  }

  it('renders the delay on the field only when set', () => {
    const { field } = buffered();
    expect(field.dataset.commitDelay).toBe('300');
    document.body.replaceChildren();
    const plain = setup();
    expect(plain.field.hasAttribute('data-commit-delay')).toBe(false);
  });

  it('commits at once when the message turns non-empty or empty, else at the pause', () => {
    const { commits, type } = buffered();
    type('h');
    expect(commits).toEqual(['h']);
    type('he');
    type('hel');
    expect(commits).toEqual(['h']);
    vi.advanceTimersByTime(299);
    expect(commits).toEqual(['h']);
    vi.advanceTimersByTime(1);
    expect(commits).toEqual(['h', 'hel']);
    type('he');
    type('  ');
    expect(commits).toEqual(['h', 'hel', '  ']);
    vi.advanceTimersByTime(1000);
    expect(commits).toEqual(['h', 'hel', '  ']);
  });

  it('measures the crossing against the text before each edit', () => {
    const { field, commits, type } = buffered({ value: 'draft' });
    type('draft!');
    expect(commits).toEqual([]);
    // The app clears the field after a send; the next key crosses again.
    field.value = '';
    type('n');
    expect(commits).toEqual(['n']);
    // Without a beforeinput, the last seen text is the baseline.
    field.value = 'no';
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
    expect(commits).toEqual(['n']);
    vi.advanceTimersByTime(300);
    expect(commits).toEqual(['n', 'no']);
  });

  it('commits pending text before blur, a send click, Enter-to-send, and submit handlers', () => {
    const { host, field, commits, type } = buffered();
    const seen: string[] = [];
    host.addEventListener('focusout', () =>
      seen.push(`blur:${commits.at(-1)!}`),
    );
    host.addEventListener('click', () => seen.push(`click:${commits.at(-1)!}`));
    type('a');
    type('ab');
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    type('abc');
    host.querySelector<HTMLButtonElement>('[data-action="send"]')!.click();
    type('abcd');
    press(field);
    expect(seen).toEqual(['blur:ab', 'click:abc', 'click:abcd']);
    const form = document.createElement('form');
    form.append(...host.childNodes);
    host.append(form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      seen.push(`submit:${commits.at(-1)!}`);
    });
    type('abcde');
    form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    expect(seen.at(-1)).toBe('submit:abcde');
    form.dispatchEvent(new Event('submit', { bubbles: false }));
    host.dispatchEvent(new Event('submit', { bubbles: true }));
    expect(commits).toEqual(['a', 'ab', 'abc', 'abcd', 'abcde']);
  });

  it('ignores clicks in the field and outside a composer', () => {
    const { host, field, commits, type } = buffered();
    type('a');
    type('ab');
    field.click();
    host.click();
    const text = document.createTextNode('x');
    host.append(text);
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(commits).toEqual(['a']);
    flushMessageComposerCommits(document);
    expect(commits).toEqual(['a', 'ab']);
    flushMessageComposerCommits(document);
    expect(commits).toEqual(['a', 'ab']);
  });

  it('starts from the rendered draft when the first edit has no beforeinput', () => {
    const { field, commits } = buffered({ value: 'draft' });
    field.value = '';
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
    expect(commits).toEqual(['']);
  });

  it('waits for a composition to end', () => {
    const { field, commits, type } = buffered({ value: 'x' });
    field.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    type('xか', { isComposing: true });
    expect(commits).toEqual([]);
    vi.advanceTimersByTime(1000);
    expect(commits).toEqual([]);
    field.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true }),
    );
    vi.advanceTimersByTime(300);
    expect(commits).toEqual(['xか']);
  });

  it.each([false, true])(
    'cancels a pending timer during composition with submitOnEnter=%s',
    (submitOnEnter) => {
      const { host, field, commits, type } = buffered({
        submitOnEnter,
        value: 'draft',
      });
      type('draft n');
      vi.advanceTimersByTime(70);
      field.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true }),
      );
      type('draft ni', { isComposing: true });
      vi.advanceTimersByTime(300);
      expect(commits).toEqual([]);

      type('draft nih');
      flushMessageComposerCommits(host);
      field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      vi.advanceTimersByTime(300);
      expect(commits).toEqual([]);

      field.value = 'draft 你';
      field.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true }),
      );
      vi.advanceTimersByTime(299);
      expect(commits).toEqual([]);
      vi.advanceTimersByTime(1);
      expect(commits).toEqual(['draft 你']);
      type('draft 你!');
      vi.advanceTimersByTime(300);
      expect(commits).toEqual(['draft 你', 'draft 你!']);
    },
  );

  it.each([
    ['', '你'],
    ['draft', ''],
  ])(
    'commits the empty-state transition from %j to %j at compositionend',
    (value, final) => {
      const { field, commits, type } = buffered({ value });
      field.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true }),
      );
      type('ni', { isComposing: true });
      vi.advanceTimersByTime(300);
      expect(commits).toEqual([]);
      field.value = final;
      field.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true }),
      );
      expect(commits).toEqual([final]);
      vi.advanceTimersByTime(300);
      expect(commits).toEqual([final]);
    },
  );

  it('leaves unbuffered composers and stray events alone', () => {
    vi.useFakeTimers();
    const { host, field } = setup();
    const commits = vi.fn();
    host.addEventListener('kui-commit', commits);
    field.dispatchEvent(new InputEvent('beforeinput', { bubbles: true }));
    field.value = 'a';
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    field.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true }),
    );
    host.dispatchEvent(new InputEvent('input', { bubbles: true }));
    vi.advanceTimersByTime(1000);
    expect(commits).not.toHaveBeenCalled();
  });

  it('cancels pending commits on dispose', () => {
    const { commits, type } = buffered();
    type('a');
    type('ab');
    for (const dispose of disposers.splice(0)) dispose();
    vi.advanceTimersByTime(1000);
    expect(commits).toEqual(['a']);
  });
});
