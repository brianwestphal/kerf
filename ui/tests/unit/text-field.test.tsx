import { Ban } from 'lucide';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TextField } from '../../src/components/forms/text-field/text-field.js';
import {
  flushTextFieldCommits,
  type TextFieldCommitDetail,
  wireTextFields,
} from '../../src/components/forms/text-field/wiring/wire-text-fields.js';
import { LucideIcon } from '../../src/components/media/lucide-icon/lucide-icon.js';

const render = (markup: unknown) => {
  const host = document.createElement('div');
  host.innerHTML = String(markup);
  document.body.append(host);
  return host.firstElementChild as HTMLElement;
};

const input = (field: HTMLElement) =>
  field.querySelector<HTMLInputElement>('.kui-text-field__input')!;

afterEach(() => {
  document.body.replaceChildren();
});

describe('TextField', () => {
  it('renders a labeled native input at the default size', () => {
    const field = render(TextField({ label: 'Project Name' }));
    expect(field.localName).toBe('label');
    expect(field.className).toBe('kui-text-field');
    expect(field.dataset).toMatchObject({
      component: 'text-field',
      size: 'default',
    });
    const label = field.querySelector('.kui-text-field__label')!;
    expect(label.textContent).toBe('Project Name');
    expect(label.getAttribute('aria-hidden')).toBe('true');
    const control = input(field);
    expect(control.localName).toBe('input');
    expect(control.type).toBe('text');
    expect(control.getAttribute('aria-label')).toBe('Project Name');
    for (const attribute of [
      'aria-description',
      'aria-invalid',
      'placeholder',
      'value',
      'maxlength',
      'min',
      'max',
      'step',
      'disabled',
      'readonly',
      'required',
      'autofocus',
      'name',
      'id',
      'autocapitalize',
      'autocorrect',
      'inputmode',
      'spellcheck',
    ])
      expect(control.hasAttribute(attribute)).toBe(false);
    for (const attribute of [
      'data-invalid',
      'data-multiline',
      'data-shape',
      'style',
      'slot',
    ])
      expect(field.hasAttribute(attribute)).toBe(false);
    for (const part of [
      'icon',
      'clear',
      'hint',
      'error',
      'footer',
      'count',
      'required',
    ])
      expect(field.querySelector(`.kui-text-field__${part}`)).toBe(null);
  });

  it('applies the pill shape to native inputs and keeps textareas rounded', () => {
    const pill = render(
      TextField({ label: 'Filter', type: 'search', shape: 'pill' }),
    );
    expect(pill.dataset.shape).toBe('pill');
    expect(input(pill).type).toBe('search');

    const rounded = render(
      TextField({
        label: 'Filter',
        shape: 'rounded',
        rootAttributes: { 'data-shape': 'pill' },
      }),
    );
    expect(rounded.hasAttribute('data-shape')).toBe(false);

    const notes = render(
      TextField({ label: 'Notes', multiline: true, shape: 'pill' }),
    );
    expect(notes.hasAttribute('data-shape')).toBe(false);
    expect(notes.querySelector('textarea')).not.toBeNull();
  });

  it('describes the field with its hint and error and marks it invalid', () => {
    const field = render(
      TextField({
        label: 'Email',
        hint: 'Used for sign-in.',
        error: 'Enter a complete email address.',
        type: 'email',
        required: true,
        value: 'robin@',
      }),
    );
    const control = input(field);
    expect(control.getAttribute('aria-description')).toBe(
      'Used for sign-in. Enter a complete email address.',
    );
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.type).toBe('email');
    expect(control.required).toBe(true);
    expect(control.value).toBe('robin@');
    expect(field.hasAttribute('data-invalid')).toBe(true);
    expect(
      field
        .querySelector('.kui-text-field__required')!
        .getAttribute('aria-hidden'),
    ).toBe('true');
    for (const part of ['hint', 'error'])
      expect(
        field
          .querySelector(`.kui-text-field__${part}`)!
          .getAttribute('aria-hidden'),
      ).toBe('true');
  });

  it('forwards numeric constraints only to a number input', () => {
    const duty = input(
      render(
        TextField({
          label: 'Customs Duty',
          type: 'number',
          min: '0',
          max: 100,
          step: '0.01',
        }),
      ),
    );
    expect(duty.getAttribute('min')).toBe('0');
    expect(duty.getAttribute('max')).toBe('100');
    expect(duty.getAttribute('step')).toBe('0.01');

    const rate = input(
      render(
        TextField({ label: 'Exchange Rate', type: 'number', step: 'any' }),
      ),
    );
    expect(rate.getAttribute('step')).toBe('any');
    expect(rate.hasAttribute('min')).toBe(false);
    expect(rate.hasAttribute('max')).toBe(false);

    const text = input(
      render(TextField({ label: 'Code', min: 0, max: 100, step: 1 })),
    );
    for (const attribute of ['min', 'max', 'step'])
      expect(text.hasAttribute(attribute)).toBe(false);

    const area = render(
      TextField({
        label: 'Notes',
        multiline: true,
        type: 'number',
        min: 0,
        max: 100,
        step: 1,
      }),
    ).querySelector('textarea')!;
    for (const attribute of ['min', 'max', 'step'])
      expect(area.hasAttribute(attribute)).toBe(false);
  });

  it('renders a native date input with its value and form attributes', () => {
    const field = render(
      TextField({
        label: 'Needed By',
        type: 'date',
        value: '2026-11-12',
        name: 'neededBy',
        required: true,
        min: '2026-10-01',
      }),
    );
    const control = input(field);
    expect(control.type).toBe('date');
    expect(control.value).toBe('2026-11-12');
    expect(control.name).toBe('neededBy');
    expect(control.required).toBe(true);
    expect(control.getAttribute('aria-label')).toBe('Needed By');
    expect(control.hasAttribute('min')).toBe(false);

    const updated = render(
      TextField({ label: 'Needed By', type: 'date', value: '2026-12-01' }),
    );
    expect(input(updated).value).toBe('2026-12-01');
    const disabled = input(
      render(TextField({ label: 'Received On', type: 'date', disabled: true })),
    );
    expect(disabled.disabled).toBe(true);
    const readOnly = input(
      render(TextField({ label: 'Received On', type: 'date', readOnly: true })),
    );
    expect(readOnly.readOnly).toBe(true);
  });

  it('forwards autofocus to the native input or textarea', () => {
    const single = input(
      render(TextField({ label: 'Title', autofocus: true })),
    );
    expect(single.autofocus).toBe(true);
    expect(single.hasAttribute('autofocus')).toBe(true);

    const area = render(
      TextField({ label: 'Description', multiline: true, autofocus: true }),
    ).querySelector('textarea')!;
    expect(area.autofocus).toBe(true);
    expect(area.hasAttribute('autofocus')).toBe(true);
  });

  it.each([false, true])(
    'forwards exact-entry hints to native input and textarea (spellcheck %s)',
    (spellcheck) => {
      for (const multiline of [false, true]) {
        const field = render(
          TextField({
            label: 'Exact Phrase',
            multiline,
            autocapitalize: 'off',
            autocorrect: 'off',
            inputMode: 'numeric',
            spellcheck,
          }),
        );
        const control = field.querySelector('input, textarea')!;
        expect(control.getAttribute('autocapitalize')).toBe('off');
        expect(control.getAttribute('autocorrect')).toBe('off');
        expect(control.getAttribute('inputmode')).toBe('numeric');
        expect(control.getAttribute('spellcheck')).toBe(String(spellcheck));
        expect(field.hasAttribute('spellcheck')).toBe(false);
      }
    },
  );

  it('carries input attributes, an accessible name, and protected metadata', () => {
    const field = render(
      TextField({
        ariaLabel: 'Search Components',
        name: 'q',
        placeholder: 'Search',
        size: 'compact',
        icon: <svg data-lucide="search" />,
        type: 'search',
        disabled: true,
        readOnly: true,
        autocomplete: 'off',
        maxLength: 40,
        id: 'search',
        className: 'wide',
        slot: 'start',
        rootAttributes: {
          'data-key': 'search',
          'data-size': 'default',
          'data-component': 'other',
        },
      }),
    );
    expect(field.className).toBe('kui-text-field wide');
    expect(field.getAttribute('slot')).toBe('start');
    expect(field.dataset).toMatchObject({
      key: 'search',
      size: 'compact',
      component: 'text-field',
    });
    expect(field.querySelector('.kui-text-field__label')).toBe(null);
    expect(
      field.querySelector('.kui-text-field__icon')!.getAttribute('aria-hidden'),
    ).toBe('true');
    const control = input(field);
    expect(control.getAttribute('aria-label')).toBe('Search Components');
    expect(control).toMatchObject({
      name: 'q',
      placeholder: 'Search',
      type: 'search',
      disabled: true,
      readOnly: true,
      autocomplete: 'off',
      maxLength: 40,
      id: 'search',
    });
  });

  // KF-3Y2GS2: an icon toggle at the end of the field.
  it('renders an end toggle with its pressed state and action', () => {
    const toggle = (pressed: boolean, more = {}) =>
      render(
        TextField({
          label: 'Value',
          toggle: {
            label: 'Not set',
            icon: LucideIcon({ icon: Ban, name: 'ban' }),
            pressed,
            action: 'toggle-unset',
          },
          ...more,
        }),
      ).querySelector<HTMLButtonElement>('button.kui-text-field__toggle')!;
    const off = toggle(false);
    expect(off.type).toBe('button');
    expect(off.getAttribute('aria-label')).toBe('Not set');
    expect(off.getAttribute('aria-pressed')).toBe('false');
    expect(off.dataset.action).toBe('toggle-unset');
    expect(off.querySelector('[data-lucide="ban"]')).not.toBeNull();
    expect(off.disabled).toBe(false);
    expect(toggle(true).getAttribute('aria-pressed')).toBe('true');
    expect(toggle(false, { disabled: true }).disabled).toBe(true);
    // KF-8FCJ02: a multi-line field keeps it, after its textarea.
    const multi = toggle(true, { multiline: true });
    expect(multi.getAttribute('aria-pressed')).toBe('true');
    expect(multi.previousElementSibling?.tagName).toBe('TEXTAREA');
  });

  it('renders a clear button whose field always has a placeholder', () => {
    const field = render(
      TextField({ label: 'Name', value: 'Atlas', clearable: true }),
    );
    const clear = field.querySelector<HTMLButtonElement>(
      'button.kui-text-field__clear',
    )!;
    expect(clear.type).toBe('button');
    expect(clear.getAttribute('aria-label')).toBe('Clear');
    expect(clear.hasAttribute('data-text-field-clear')).toBe(true);
    expect(clear.disabled).toBe(false);
    // A blank placeholder lets CSS hide the button while the field is empty.
    expect(input(field).placeholder).toBe(' ');

    const named = render(
      TextField({
        label: 'Name',
        clearable: true,
        clearLabel: 'Clear Name',
        placeholder: 'Untitled',
        readOnly: true,
      }),
    );
    expect(
      named.querySelector('.kui-text-field__clear')!.getAttribute('aria-label'),
    ).toBe('Clear Name');
    expect(input(named).placeholder).toBe('Untitled');
    expect(
      named.querySelector<HTMLButtonElement>('.kui-text-field__clear')!
        .disabled,
    ).toBe(true);
  });

  it('renders a textarea with rows, a growing maximum, and a count', () => {
    const field = render(
      TextField({
        label: 'Release Note',
        multiline: true,
        rows: 4,
        value: 'Every row',
        hint: 'Markdown is supported.',
        maxLength: 200,
        showCount: true,
        clearable: true,
        icon: <svg data-lucide="pen" />,
      }),
    );
    const area = field.querySelector('textarea')!;
    expect(area.className).toBe('kui-text-field__input');
    expect(area.getAttribute('rows')).toBe('4');
    expect(area.value).toBe('Every row');
    expect(area.maxLength).toBe(200);
    expect(field.dataset.multiline).toBe('');
    expect(field.getAttribute('style')).toBe('--_kui-text-field-rows:4');
    // A multi-line field has no icon or clear button.
    expect(field.querySelector('.kui-text-field__icon')).toBe(null);
    expect(field.querySelector('.kui-text-field__clear')).toBe(null);
    expect(area.hasAttribute('placeholder')).toBe(false);
    const footer = field.querySelector('.kui-text-field__footer')!;
    expect(footer.querySelector('.kui-text-field__hint')!.textContent).toBe(
      'Markdown is supported.',
    );
    expect(footer.querySelector('.kui-text-field__count')!.textContent).toBe(
      '9 / 200',
    );

    const growing = render(
      TextField({
        label: 'Comment',
        multiline: true,
        rows: 4,
        maxRows: 2,
        showCount: true,
      }),
    );
    expect(growing.dataset.multiline).toBe('grow');
    // The maximum is never below the minimum; a count needs a maxLength.
    expect(growing.getAttribute('style')).toBe(
      '--_kui-text-field-rows:4;--_kui-text-field-max-rows:4',
    );
    expect(growing.querySelector('textarea')!.getAttribute('rows')).toBe('4');
    expect(growing.querySelector('textarea')!.value).toBe('');
    expect(growing.querySelector('.kui-text-field__count')).toBe(null);

    const countedEmpty = render(
      TextField({ label: 'Title', maxLength: 10, showCount: true }),
    );
    expect(
      countedEmpty.querySelector('.kui-text-field__footer')!.children.length,
    ).toBe(1);
    expect(
      countedEmpty.querySelector('.kui-text-field__count')!.textContent,
    ).toBe('0 / 10');
  });
});

describe('wireTextFields', () => {
  it('clears a field, announces input and change, and focuses it', () => {
    const field = render(
      TextField({ label: 'Name', value: 'Atlas', clearable: true }),
    );
    const stop = wireTextFields(document.body);
    const events: string[] = [];
    const control = input(field);
    control.addEventListener('input', () => events.push('input'));
    control.addEventListener('change', () => events.push('change'));
    field
      .querySelector('.kui-text-field__clear svg')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(control.value).toBe('');
    expect(events).toEqual(['input', 'change']);
    expect(document.activeElement).toBe(control);

    stop();
    control.value = 'Again';
    field.querySelector<HTMLElement>('.kui-text-field__clear')!.click();
    expect(control.value).toBe('Again');
  });

  it('leaves disabled, read-only, and unrelated clicks alone', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <>
        {TextField({
          label: 'Off',
          value: 'x',
          clearable: true,
          disabled: true,
        })}
        {TextField({
          label: 'Fixed',
          value: 'y',
          clearable: true,
          readOnly: true,
        })}
        <button type="button" data-text-field-clear="">
          Orphan
        </button>
      </>,
    );
    document.body.append(root);
    const stop = wireTextFields(root);
    const [off, fixed] = [
      ...root.querySelectorAll<HTMLInputElement>('.kui-text-field__input'),
    ];
    // A disabled button never dispatches a click, so dispatch one directly.
    for (const button of root.querySelectorAll('.kui-text-field__clear'))
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(off!.value).toBe('x');
    expect(fixed!.value).toBe('y');
    root.querySelector<HTMLElement>(':scope > button')!.click();
    root.dispatchEvent(new MouseEvent('click'));
    stop();
  });

  it('ignores a click that does not come from an element', () => {
    const stop = wireTextFields(document);
    expect(() => document.dispatchEvent(new MouseEvent('click'))).not.toThrow();
    stop();
  });

  it('keeps a count current as people type', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <>
        {TextField({
          label: 'Note',
          multiline: true,
          maxLength: 20,
          showCount: true,
        })}
        {TextField({ label: 'Plain' })}
        <input class="kui-text-field__input" />
      </>,
    );
    document.body.append(root);
    const stop = wireTextFields(root);
    const area = root.querySelector('textarea')!;
    area.value = 'Hello';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    expect(root.querySelector('.kui-text-field__count')!.textContent).toBe(
      '5 / 20',
    );
    // Fields without a count, and events from elsewhere, change nothing.
    const plain = root.querySelectorAll('input')[0]!;
    plain.dispatchEvent(new Event('input', { bubbles: true }));
    root.dispatchEvent(new Event('input'));
    stop();
    area.value = 'Hello again';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    expect(root.querySelector('.kui-text-field__count')!.textContent).toBe(
      '5 / 20',
    );
  });

  it('counts only the field input itself', () => {
    const field = render(
      TextField({ label: 'Note', maxLength: 5, showCount: true }),
    );
    const stray = document.createElement('input');
    field.append(stray);
    const stop = wireTextFields(document.body);
    stray.value = 'abc';
    stray.dispatchEvent(new Event('input', { bubbles: true }));
    expect(field.querySelector('.kui-text-field__count')!.textContent).toBe(
      '0 / 5',
    );
    stop();
  });
});

describe('TextField commitDelay (KF-FBNMEZ)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = (markup: unknown) => {
    vi.useFakeTimers();
    const root = document.createElement('div');
    root.innerHTML = String(markup);
    document.body.append(root);
    const commits: string[] = [];
    root.addEventListener('kui-commit', (event) => {
      commits.push((event as CustomEvent<TextFieldCommitDetail>).detail.value);
    });
    const stop = wireTextFields(root);
    const control = root.querySelector<HTMLInputElement>(
      '.kui-text-field__input',
    )!;
    const type = (text: string, init: InputEventInit = {}) => {
      control.value += text;
      control.dispatchEvent(
        new InputEvent('input', { bubbles: true, ...init }),
      );
    };
    return { root, commits, stop, control, type };
  };

  it('renders the delay only when set', () => {
    expect(
      input(render(TextField({ label: 'A', commitDelay: 250 }))).dataset
        .commitDelay,
    ).toBe('250');
    expect(
      input(render(TextField({ label: 'B' }))).hasAttribute(
        'data-commit-delay',
      ),
    ).toBe(false);
    const area = render(
      TextField({ label: 'C', multiline: true, commitDelay: 100 }),
    ).querySelector('textarea')!;
    expect(area.dataset.commitDelay).toBe('100');
  });

  it('commits once typing pauses, then again after more typing', () => {
    const { commits, control, type, stop } = setup(
      TextField({ label: 'Title', commitDelay: 200 }),
    );
    const inputs: string[] = [];
    control.addEventListener('input', () => inputs.push(control.value));
    type('a');
    vi.advanceTimersByTime(150);
    type('b');
    vi.advanceTimersByTime(150);
    type('c');
    // Native input events are untouched.
    expect(inputs).toEqual(['a', 'ab', 'abc']);
    expect(commits).toEqual([]);
    vi.advanceTimersByTime(200);
    expect(commits).toEqual(['abc']);
    vi.advanceTimersByTime(1000);
    expect(commits).toEqual(['abc']);
    type('d');
    vi.advanceTimersByTime(200);
    expect(commits).toEqual(['abc', 'abcd']);
    stop();
  });

  it('commits at once on blur, Enter, and form submit, before app handlers', () => {
    const { root, commits, control, type, stop } = setup(
      <form>{TextField({ label: 'Title', commitDelay: 500 })}</form>,
    );
    const seen: string[] = [];
    for (const name of ['focusout', 'keydown', 'submit'])
      root.addEventListener(name, () => seen.push(`${name}:${commits.length}`));
    type('x');
    control.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(commits).toEqual(['x']);
    type('y');
    control.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    expect(commits).toEqual(['x', 'xy']);
    type('z');
    root
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(commits).toEqual(['x', 'xy', 'xyz']);
    // Each app handler already saw the commit it follows.
    expect(seen).toEqual(['focusout:1', 'keydown:2', 'submit:3']);
    // Nothing pending: no duplicate commit from a later blur or timer.
    control.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    vi.advanceTimersByTime(1000);
    expect(commits).toEqual(['x', 'xy', 'xyz']);
    stop();
  });

  it('ignores other keys, composing Enter, and Enter in a multi-line field', () => {
    const { root, commits, type, control, stop } = setup(
      <>
        {TextField({ label: 'Title', commitDelay: 300 })}
        {TextField({ label: 'Notes', multiline: true, commitDelay: 300 })}
      </>,
    );
    type('a');
    control.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'a', bubbles: true }),
    );
    control.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        isComposing: true,
        bubbles: true,
      }),
    );
    expect(commits).toEqual([]);
    const area = root.querySelector('textarea')!;
    area.value = 'line';
    area.dispatchEvent(new InputEvent('input', { bubbles: true }));
    area.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    expect(commits).toEqual([]);
    vi.advanceTimersByTime(300);
    expect(commits).toEqual(['a', 'line']);
    stop();
  });

  it.each(['fresh', 'pending'] as const)(
    'waits for a composition to finish with a %s typing timer',
    (timer) => {
      const { root, commits, control, type, stop } = setup(
        <form>{TextField({ label: 'Title', commitDelay: 200 })}</form>,
      );
      if (timer === 'pending') {
        type('n');
        vi.advanceTimersByTime(70);
      }
      control.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true }),
      );
      control.value = 'ni';
      type('', { isComposing: true });
      vi.advanceTimersByTime(200);
      expect(commits).toEqual([]);

      // Some input events omit isComposing. The start/end lifecycle still
      // protects the field from immediate and delayed publication.
      type('h');
      control.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      );
      control.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      root
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        );
      flushTextFieldCommits(root);
      vi.advanceTimersByTime(200);
      expect(commits).toEqual([]);

      control.value = '你';
      control.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true }),
      );
      vi.advanceTimersByTime(199);
      expect(commits).toEqual([]);
      vi.advanceTimersByTime(1);
      expect(commits).toEqual(['你']);
      type('!');
      vi.advanceTimersByTime(200);
      expect(commits).toEqual(['你', '你!']);
      stop();
    },
  );

  it('commits a clear at once', () => {
    const { root, commits, type, control, stop } = setup(
      TextField({ label: 'Filter', commitDelay: 400, clearable: true }),
    );
    type('abc');
    root.querySelector<HTMLElement>('.kui-text-field__clear')!.click();
    expect(control.value).toBe('');
    expect(commits).toEqual(['']);
    vi.advanceTimersByTime(400);
    expect(commits).toEqual(['']);
    stop();
  });

  it('flushes pending commits on request and only for pending fields', () => {
    const { root, commits, type, stop } = setup(
      <>
        {TextField({ label: 'Title', commitDelay: 400 })}
        {TextField({ label: 'Idle', commitDelay: 400 })}
        {TextField({ label: 'Plain' })}
      </>,
    );
    type('draft');
    flushTextFieldCommits(root);
    expect(commits).toEqual(['draft']);
    flushTextFieldCommits(document);
    vi.advanceTimersByTime(400);
    expect(commits).toEqual(['draft']);
    stop();
  });

  it('keeps unbuffered fields and stray inputs out of it', () => {
    const { root, commits, stop } = setup(
      <>
        {TextField({ label: 'Plain' })}
        <input data-commit-delay="10" />
      </>,
    );
    for (const element of root.querySelectorAll('input')) {
      element.value = 'x';
      element.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true }),
      );
      element.dispatchEvent(new InputEvent('input', { bubbles: true }));
      element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      );
      element.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true }),
      );
    }
    root.dispatchEvent(new Event('submit'));
    vi.advanceTimersByTime(100);
    expect(commits).toEqual([]);
    stop();
  });

  it('treats an invalid or zero delay as the next task', () => {
    const { root, commits, stop } = setup(
      <>
        {TextField({ label: 'Zero', commitDelay: 0 })}
        {TextField({ label: 'Bad', commitDelay: Number.NaN })}
      </>,
    );
    for (const [index, element] of [
      ...root.querySelectorAll<HTMLInputElement>('input'),
    ].entries()) {
      element.value = String(index);
      element.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
    vi.advanceTimersByTime(0);
    expect(commits).toEqual(['0', '1']);
    stop();
  });

  it('schedules on the current window for a field in a windowless document', () => {
    vi.useFakeTimers();
    const detached = document.implementation.createHTMLDocument('');
    expect(detached.defaultView).toBeNull();
    detached.body.innerHTML = String(
      TextField({ label: 'Title', commitDelay: 50 }),
    );
    const commits: string[] = [];
    detached.addEventListener('kui-commit', (event) => {
      commits.push((event as CustomEvent<TextFieldCommitDetail>).detail.value);
    });
    const stop = wireTextFields(detached);
    const control = detached.querySelector<HTMLInputElement>('input')!;
    control.value = 'framed';
    control.dispatchEvent(new InputEvent('input', { bubbles: true }));
    vi.advanceTimersByTime(50);
    expect(commits).toEqual(['framed']);
    stop();
  });

  it('cancels pending commits when disposed', () => {
    const { commits, type, control, stop } = setup(
      TextField({ label: 'Title', commitDelay: 200 }),
    );
    type('gone');
    stop();
    vi.advanceTimersByTime(500);
    control.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(commits).toEqual([]);
  });
});
