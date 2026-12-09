import { batch, mount, type Signal, signal } from 'kerfjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSearchFieldModel } from '../../src/components/forms/search-field/model/search-field-model.js';
import {
  readSearchField,
  SearchField,
  type SearchFieldToken,
} from '../../src/components/forms/search-field/search-field.js';
import {
  flushSearchFieldEdits,
  type SearchFieldCollapsibleOptions,
  type SearchFieldKeyboardOptions,
  wireSearchFields,
} from '../../src/components/forms/search-field/wiring/wire-search-fields.js';

function focusAt(editor: HTMLElement, node: Node, offset: number) {
  const selection = document.getSelection()!;
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  editor.focus();
}

function inputEvent(
  type: 'beforeinput' | 'input',
  inputType = 'deleteContentForward',
) {
  return new InputEvent(type, { bubbles: true, inputType });
}

describe('wireSearchFields', () => {
  it('synchronizes disabled state without replacing a live expanded editor', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const disabled = signal(false);
    const stopMount = mount(root, () =>
      SearchField({
        id: 'comparison',
        label: 'Search Comparison',
        expanded: true,
        collapsible: true,
        revision: 1,
        query: 'initial',
        tokens: [{ value: 'added', label: 'Added' }],
        clearAction: 'clear',
        disabled: disabled.value,
      }),
    );
    const stop = wireSearchFields(root, { collapsible: false });
    try {
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      const text = editor.querySelector('[data-search-field-text]')!;
      text.textContent = 'kept query';
      const buttons = [...editor.querySelectorAll('button')];
      expect(buttons).toHaveLength(2);
      const clear = root.querySelector<HTMLButtonElement>(
        '.kui-search-field__clear',
      )!;
      editor.focus();

      root.dataset.disabled = 'true';
      const outsideInput = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
      });
      root.dispatchEvent(outsideInput);
      expect(outsideInput.defaultPrevented).toBe(false);
      disabled.value = true;
      expect(clear.disabled).toBe(true);
      const beforeInput = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
      });
      editor.dispatchEvent(beforeInput);
      expect(beforeInput.defaultPrevented).toBe(true);
      const paste = new Event('paste', { bubbles: true, cancelable: true });
      editor.dispatchEvent(paste);
      expect(paste.defaultPrevented).toBe(true);
      await vi.waitFor(() => {
        expect(editor.getAttribute('contenteditable')).toBe('false');
        expect(editor.getAttribute('aria-disabled')).toBe('true');
        expect(buttons.every((button) => button.disabled)).toBe(true);
        expect(document.activeElement).not.toBe(editor);
      });
      expect(root.querySelector('[data-search-field-editor]')).toBe(editor);
      expect(text.textContent).toBe('kept query');

      disabled.value = false;
      expect(clear.disabled).toBe(false);
      await vi.waitFor(() => {
        expect(editor.getAttribute('contenteditable')).toBe('true');
        expect(editor.hasAttribute('aria-disabled')).toBe(false);
        expect(buttons.every((button) => !button.disabled)).toBe(true);
      });
      expect(root.querySelector('[data-search-field-editor]')).toBe(editor);
      expect(document.activeElement).not.toBe(editor);
      expect(text.textContent).toBe('kept query');
    } finally {
      stop();
      stopMount();
      root.remove();
    }
  });

  it('pastes only normalized plain text into enabled editors', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      String(SearchField({ id: 'enabled', label: 'Search' })) +
      String(
        SearchField({ id: 'disabled', label: 'Saved Search', disabled: true }),
      );
    const onEdit = vi.fn();
    const stop = wireSearchFields(root, { collapsible: false, onEdit });
    const editors = root.querySelectorAll<HTMLElement>(
      '[data-search-field-editor]',
    );
    const paste = (target: HTMLElement, plain?: string) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      if (plain !== undefined)
        Object.defineProperty(event, 'clipboardData', {
          value: { getData: () => plain },
        });
      target.dispatchEvent(event);
      return event;
    };
    expect(paste(root).defaultPrevented).toBe(false);
    expect(paste(editors[1]!, 'Rich text').defaultPrevented).toBe(false);
    expect(paste(editors[0]!, '').defaultPrevented).toBe(true);
    expect(paste(editors[0]!).defaultPrevented).toBe(true);
    expect(readSearchField(editors[0]!).query).toBe('');
    const handled = new Event('paste', { bubbles: true, cancelable: true });
    handled.preventDefault();
    editors[0]!.dispatchEvent(handled);
    expect(onEdit).not.toHaveBeenCalled();
    document.getSelection()!.removeAllRanges();
    expect(paste(editors[0]!, 'not inserted').defaultPrevented).toBe(true);
    const outside = document.createRange();
    outside.selectNodeContents(root);
    document.getSelection()!.addRange(outside);
    expect(paste(editors[0]!, 'also not inserted').defaultPrevented).toBe(true);
    focusAt(editors[0]!, editors[0]!, editors[0]!.childNodes.length);
    expect(paste(editors[0]!, 'Release\r\ntrain\nQ69').defaultPrevented).toBe(
      true,
    );
    expect(readSearchField(editors[0]!).query).toBe('Release train Q69');
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit.mock.calls[0]?.[0].event.inputType).toBe('insertFromPaste');
    const inserted = [...editors[0]!.childNodes].find(
      (node) =>
        node.nodeType === Node.TEXT_NODE &&
        node.textContent?.includes('Release'),
    )!;
    const replace = document.createRange();
    replace.setStart(inserted, 8);
    replace.setEnd(inserted, 13);
    document.getSelection()!.removeAllRanges();
    document.getSelection()!.addRange(replace);
    expect(paste(editors[0]!, 'board').defaultPrevented).toBe(true);
    expect(readSearchField(editors[0]!).query).toBe('Release board Q69');
    expect(onEdit).toHaveBeenCalledTimes(2);
    stop();
    paste(editors[0]!, 'after disposal');
    expect(readSearchField(editors[0]!).query).toBe('Release board Q69');
    root.remove();
  });

  it('accepts generic synthetic input events without an inputType', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(SearchField({ id: 'generic', label: 'Search' }));
    const onEdit = vi.fn();
    const stop = wireSearchFields(root, { collapsible: false, onEdit });
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    editor.querySelector('[data-search-field-text]')!.textContent = 'hello';
    editor.dispatchEvent(new Event('beforeinput', { bubbles: true }));
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(readSearchField(editor).query).toBe('hello');
    expect(
      root
        .querySelector('[data-component="search-field"]')
        ?.getAttribute('data-placeholder-visible'),
    ).toBe('false');
    stop();
  });

  it.each([false, true])(
    'pastes natively with a backwards selection (application clears caret: %s)',
    (clearCaret) => {
      const root = document.createElement('div');
      document.body.append(root);
      root.innerHTML = String(SearchField({ id: 'search', label: 'Search' }));
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      const text = editor.querySelector<HTMLElement>(
        '[data-search-field-text]',
      )!;
      text.textContent = 'old';
      const selection = document.getSelection()!;
      const beforeEdit = vi.fn();
      const edit = vi.fn(() => {
        beforeEdit(selection.anchorOffset, selection.focusOffset);
        text.textContent = 'Release train';
        focusAt(editor, text.firstChild!, 'Release train'.length);
        editor.dispatchEvent(
          new InputEvent('input', { bubbles: true, inputType: 'insertText' }),
        );
        return true;
      });
      const before = Object.getOwnPropertyDescriptor(document, 'execCommand');
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        value: edit,
      });
      const onEdit = vi.fn(() => {
        if (clearCaret) selection.removeAllRanges();
      });
      const stop = wireSearchFields(root, { collapsible: false, onEdit });
      try {
        editor.focus();
        selection.setBaseAndExtent(text.firstChild!, 3, text.firstChild!, 0);
        const paste = new Event('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(paste, 'clipboardData', {
          value: { getData: () => 'Release\ntrain' },
        });
        editor.dispatchEvent(paste);
        expect(edit).toHaveBeenCalledWith('insertText', false, 'Release train');
        expect(beforeEdit).toHaveBeenCalledWith(3, 0);
        expect(readSearchField(editor).query).toBe('Release train');
        if (clearCaret) expect(selection.rangeCount).toBe(0);
        else {
          expect(selection.anchorNode).toBe(text.firstChild);
          expect(selection.anchorOffset).toBe('Release train'.length);
          expect(selection.isCollapsed).toBe(true);
        }
        expect(onEdit).toHaveBeenCalledOnce();
      } finally {
        stop();
        root.remove();
        if (before) Object.defineProperty(document, 'execCommand', before);
        else Reflect.deleteProperty(document, 'execCommand');
      }
    },
  );

  it('pastes through the existing range when the browser declines native insertion', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = String(SearchField({ id: 'search', label: 'Search' }));
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const edit = vi.fn(() => false);
    const before = Object.getOwnPropertyDescriptor(document, 'execCommand');
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: edit,
    });
    const onEdit = vi.fn();
    const stop = wireSearchFields(root, { collapsible: false, onEdit });
    try {
      const text = editor.querySelector<HTMLElement>(
        '[data-search-field-text]',
      )!;
      text.textContent = 'old value';
      editor.focus();
      document
        .getSelection()!
        .setBaseAndExtent(text.firstChild!, 3, text.firstChild!, 0);
      const paste = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(paste, 'clipboardData', {
        value: { getData: () => 'new' },
      });
      editor.dispatchEvent(paste);
      expect(edit).toHaveBeenCalledWith('insertText', false, 'new');
      expect(readSearchField(editor).query).toBe('new value');
      expect(onEdit).toHaveBeenCalledOnce();
      expect(onEdit.mock.calls[0]![0].event.inputType).toBe('insertFromPaste');
    } finally {
      stop();
      root.remove();
      if (before) Object.defineProperty(document, 'execCommand', before);
      else Reflect.deleteProperty(document, 'execCommand');
    }
  });

  it('hands focus and caret to an editor the app replaces from onEdit', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const query = signal('site:north pump');
    const tokens = signal<SearchFieldToken[]>([]);
    const stopMount = mount(root, () =>
      SearchField({
        id: 'commit',
        label: 'Search',
        query: query.value,
        tokens: tokens.value,
      }),
    );
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    const commit = () => {
      const value = readSearchField(editor(), tokens.value);
      const match = /^(\S+:\S+)\s+/.exec(value.query);
      if (!match) return;
      batch(() => {
        tokens.value = [
          ...value.tokens,
          { value: match[1]!, label: match[1]! },
        ];
        query.value = value.query.slice(match[0].length);
      });
    };
    const stop = wireSearchFields(root, {
      collapsible: false,
      onEdit: commit,
    });
    const caret = () => {
      const range = document.getSelection()!.getRangeAt(0);
      const prefix = document.createRange();
      prefix.selectNodeContents(editor());
      prefix.setEnd(range.startContainer, range.startOffset);
      const holder = document.createElement('div');
      holder.append(prefix.cloneContents());
      return readSearchField(holder).query.length;
    };
    const textNode = () =>
      [...editor().querySelectorAll('[data-search-field-text]')]
        .map((span) => span.firstChild)
        .find((node) => node && node.textContent)!;

    // A caret inside "pump" keeps its place after the committed chip.
    focusAt(editor(), textNode(), 'site:north pu'.length);
    const before = editor();
    before.dispatchEvent(inputEvent('input', 'insertText'));
    await Promise.resolve();
    expect(editor()).not.toBe(before);
    expect(document.activeElement).toBe(editor());
    expect(tokens.value.map((token) => token.value)).toEqual(['site:north']);
    expect(caret()).toBe('pu'.length);

    // A caret at the end of the query stays at the end. The browser owns the
    // editor's text (it is morph-skipped), so type by editing it in place.
    textNode().textContent = 'site:annex x';
    focusAt(editor(), textNode(), 'site:annex x'.length);
    editor().dispatchEvent(inputEvent('input', 'insertText'));
    await Promise.resolve();
    expect(document.activeElement).toBe(editor());
    expect(caret()).toBe(1);

    // An unfocused editor, or an edit that renders no replacement, is left alone.
    textNode().textContent = 'site:mill rest';
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    editor().dispatchEvent(inputEvent('input', 'insertText'));
    await Promise.resolve();
    expect(document.activeElement).toBe(outside);
    textNode().textContent = 'plain';
    focusAt(editor(), textNode(), 2);
    const unchanged = editor();
    unchanged.dispatchEvent(inputEvent('input', 'insertText'));
    await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
    expect(editor()).toBe(unchanged);
    outside.remove();
    stop();
    stopMount();
    root.remove();
  });

  it('focuses an enabled form editor when its visible label is clicked', () => {
    const root = document.createElement('div');
    root.innerHTML =
      String(
        SearchField({
          id: 'query',
          label: 'Search Query',
          presentation: 'form-field',
        }),
      ) +
      String(
        SearchField({
          id: 'disabled-query',
          label: 'Disabled query',
          presentation: 'form-field',
          disabled: true,
        }),
      );
    document.body.append(root);
    const stop = wireSearchFields(root);
    root.querySelector<HTMLElement>('[data-search-field-form-label]')!.click();
    expect(document.activeElement).toBe(
      root.querySelector('[data-search-field-editor]'),
    );
    root
      .querySelector<HTMLElement>(
        '[data-search-field-form-label="disabled-query"]',
      )!
      .click();
    expect(document.activeElement).toBe(
      root.querySelector('[data-search-field-editor="query"]'),
    );
    stop();
    root.remove();
  });

  it('positions suggestion surfaces and cleans up when they leave the field', async () => {
    const root = document.createElement('div');
    const field = document.createElement('div');
    field.dataset.component = 'search-field';
    field.dataset.searchFieldId = 'tickets';
    const popup = document.createElement('div');
    popup.className = 'kui-search-field__suggestions';
    field.append(popup);
    root.append(field);
    document.body.append(root);
    const stop = wireSearchFields(root);

    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(popup.style.visibility).toBe('visible');
    expect(popup.style.width).toBe('240px');
    expect(popup.style.left).not.toBe('');
    expect(popup.style.top).not.toBe('');

    field.append(document.createElement('span'));
    await Promise.resolve();
    popup.remove();
    await Promise.resolve();
    const stray = document.createElement('div');
    stray.className = 'kui-search-field__suggestions';
    root.append(stray);
    await Promise.resolve();
    expect(stray.style.visibility).toBe('');
    stop();
    expect(popup.style.position).toBe('');
  });

  it('does not re-run the host render while typing plain text into a managed field', () => {
    const model = createSearchFieldModel({
      rules: [{ name: 'tag', suggest: () => ['client'] }],
    });
    const root = document.createElement('div');
    document.body.append(root);
    let renders = 0;
    const stopMount = mount(root, () => {
      renders += 1;
      return SearchField({ id: 'tickets', label: 'Search', model });
    });
    const stop = wireSearchFields(root, { models: { tickets: model } });
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    const type = (text: string) => {
      const target = editor();
      const textSpan =
        target.querySelector<HTMLElement>(
          '[data-search-field-text]:last-of-type',
        ) ?? target;
      textSpan.textContent = text;
      target.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          inputType: 'insertText',
          data: text.at(-1),
        }),
      );
    };
    const firstEditor = editor();
    const field = root.querySelector<HTMLElement>(
      '[data-component="search-field"]',
    )!;
    const clear = root.querySelector<HTMLButtonElement>(
      '.kui-search-field__clear',
    )!;
    expect(clear.hidden).toBe(true);
    expect(field.dataset.placeholderVisible).toBe('true');

    type('h');
    expect(renders).toBe(1);
    expect(clear.hidden).toBe(false);
    expect(field.dataset.placeholderVisible).toBe('false');
    type('');
    expect(renders).toBe(1);
    expect(clear.hidden).toBe(true);
    expect(field.dataset.placeholderVisible).toBe('true');
    const text = 'hello world release notes';
    for (let length = 2; length <= text.length; length += 1)
      type(text.slice(0, length));
    expect(renders).toBe(1);
    expect(model.state.peek().query).toBe(text);
    expect(editor()).toBe(firstEditor);

    type(`${text} tag:c`);
    expect(renders).toBe(2); // suggestions appear
    type(`${text} tag:cl`);
    type(`${text} tag:cli`);
    expect(renders).toBe(2);
    expect(
      root.querySelectorAll('[data-search-field-suggestion]'),
    ).toHaveLength(1);

    type(`${text} tag:client `);
    expect(renders).toBe(3); // token committed, suggestions hidden
    expect(
      root.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(1);
    expect(root.querySelector('[data-search-field-suggestion]')).toBeNull();

    root
      .querySelector<HTMLButtonElement>('.kui-search-field__token-remove')!
      .click();
    expect(renders).toBe(4); // chip removal re-renders
    expect(
      root.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(0);

    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    expect(renders).toBe(5); // clear replaces editor text in one render
    expect(clear.hidden).toBe(true);
    stop();
    stopMount();
  });

  it('collapses a managed field when its last plain-text character is deleted', () => {
    const model = createSearchFieldModel({
      rules: [],
      initial: { query: 'x', tokens: [] },
    });
    const root = document.createElement('div');
    const render = vi.fn(() =>
      SearchField({ id: 'tickets', label: 'Search', collapsible: true, model }),
    );
    const stopMount = mount(root, render);
    const stop = wireSearchFields(root, { models: { tickets: model } });
    const field = root.firstElementChild!;
    const editor = field.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;

    expect(field.getAttribute('data-expanded')).toBe('true');
    editor.textContent = '';
    editor.dispatchEvent(inputEvent('input', 'deleteContentBackward'));
    expect(field.getAttribute('data-expanded')).toBe('false');
    expect(render).toHaveBeenCalledTimes(1);
    expect(field.querySelector('[data-search-field-editor]')).toBe(editor);

    stop();
    stopMount();
  });

  it('dismisses model suggestions with Escape', () => {
    const model = createSearchFieldModel({
      rules: [{ name: 'tag', suggest: () => ['client'] }],
      initial: { query: 'tag:c', tokens: [] },
    });
    const root = document.createElement('div');
    document.body.append(root);
    const stopMount = mount(root, () =>
      SearchField({ id: 'tickets', label: 'Search', model }),
    );
    const stop = wireSearchFields(root, { models: { tickets: model } });
    expect(model.suggestions.value).toHaveLength(1);
    root
      .querySelector<HTMLElement>('[data-search-field-editor]')!
      .dispatchEvent(keydown('Escape'));
    expect(model.suggestions.value).toHaveLength(0);
    stop();
    stopMount();
  });
  afterEach(() => {
    document.body.replaceChildren();
    document.getSelection()?.removeAllRanges();
  });

  it('routes managed suggestions, submit, chip actions, and clear through the model', () => {
    const model = createSearchFieldModel({
      rules: [{ name: 'tag', suggest: () => ['client', 'design'] }],
      initial: { query: 'tag:cl', tokens: [] },
    });
    const root = document.createElement('div');
    document.body.append(root);
    const stopMount = mount(root, () =>
      SearchField({ id: 'tickets', label: 'Search', model }),
    );
    const stop = wireSearchFields(root, { models: { tickets: model } });
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    const suggestions = () => [
      ...root.querySelectorAll<HTMLButtonElement>(
        '[data-search-field-suggestion]',
      ),
    ];

    editor().dispatchEvent(keydown('ArrowDown'));
    expect(document.activeElement).toBe(suggestions()[0]);
    suggestions()[0].dispatchEvent(keydown('ArrowDown'));
    expect(document.activeElement).toBe(suggestions()[1]);
    suggestions()[1].dispatchEvent(keydown('ArrowUp'));
    expect(document.activeElement).toBe(suggestions()[0]);
    suggestions()[0].dispatchEvent(keydown('Escape'));
    expect(document.activeElement).toBe(editor());
    suggestions()[0].click();
    expect(model.state.value.tokens.map(({ value }) => value)).toEqual([
      'tag:client',
    ]);

    root
      .querySelector<HTMLButtonElement>('.kui-search-field__token-edit')!
      .click();
    expect(model.state.value).toEqual({ query: 'tag:client ', tokens: [] });
    editor().dispatchEvent(keydown('Enter'));
    expect(model.state.value.tokens).toHaveLength(1);
    root
      .querySelector<HTMLButtonElement>('.kui-search-field__token-remove')!
      .click();
    expect(model.state.value.tokens).toHaveLength(0);
    model.edit({ query: 'plain', tokens: [] });
    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    expect(model.state.value).toEqual({ query: '', tokens: [] });
    editor().textContent = 'tag:client ';
    editor().dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: ' ',
      }),
    );
    expect(model.state.value.tokens.map(({ value }) => value)).toEqual([
      'tag:client',
    ]);
    const disabled = document.createElement('div');
    disabled.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="true"><button class="kui-search-field__token-edit" data-token-value="tag:client">Edit</button><button class="kui-search-field__token-remove" data-token-value="tag:client">Remove</button><button class="kui-search-field__clear">Clear</button><button data-search-field-suggestion="tag:client">Client</button></div>';
    root.append(disabled);
    for (const button of disabled.querySelectorAll<HTMLButtonElement>('button'))
      button.click();
    expect(model.state.value.tokens).toHaveLength(1);

    stop();
    stopMount();
  });

  it.each(['Backspace', 'Delete'])(
    'restores the model editor and query offset after %s removes a chip',
    async (key) => {
      const model = createSearchFieldModel({
        rules: [{ name: 'tag' }],
        initial: {
          query: 'lead tail',
          tokens: [{ value: 'tag:client', label: 'Client', offset: 5 }],
        },
      });
      const root = document.createElement('div');
      document.body.append(root);
      const stopMount = mount(root, () =>
        SearchField({ id: 'tickets', label: 'Search', model }),
      );
      const stop = wireSearchFields(root, { models: { tickets: model } });
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      const chip = editor.querySelector<HTMLElement>(
        '[data-component="search-field-token"]',
      )!;
      const chipIndex = [...editor.childNodes].indexOf(chip);
      expect(chipIndex).toBeGreaterThanOrEqual(0);
      focusAt(editor, editor, chipIndex + (key === 'Backspace' ? 1 : 0));
      editor.dispatchEvent(keydown(key));
      await Promise.resolve();

      const replacement = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      expect(replacement).not.toBe(editor);
      expect(document.activeElement).toBe(replacement);
      expect(model.state.value.tokens).toHaveLength(0);
      const selection = document.getSelection()!.getRangeAt(0);
      const prefix = document.createRange();
      prefix.selectNodeContents(replacement);
      prefix.setEnd(selection.startContainer, selection.startOffset);
      expect(prefix.toString()).toBe('lead ');

      stop();
      stopMount();
    },
  );

  it('restores a non-collapsible model editor after managed clear without stealing newer focus', async () => {
    const model = createSearchFieldModel({
      rules: [],
      initial: { query: 'plain', tokens: [] },
    });
    const root = document.createElement('div');
    const next = document.createElement('input');
    document.body.append(root, next);
    const stopMount = mount(root, () =>
      SearchField({ id: 'tickets', label: 'Search', model }),
    );
    const stop = wireSearchFields(root, { models: { tickets: model } });
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    editor().focus();
    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    await Promise.resolve();
    expect(document.activeElement).toBe(editor());
    expect(model.state.value).toEqual({ query: '', tokens: [] });

    model.replace({ query: 'again', tokens: [] });
    editor().focus();
    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    next.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(next);

    stop();
    stopMount();
  });

  it('does not steal a newer focus move after a model chip commit', async () => {
    const model = createSearchFieldModel({
      rules: [{ name: 'tag', suggest: () => ['client'] }],
    });
    const root = document.createElement('div');
    const next = document.createElement('input');
    document.body.append(root, next);
    const stopMount = mount(root, () =>
      SearchField({ id: 'tickets', label: 'Search', model }),
    );
    const stop = wireSearchFields(root, { models: { tickets: model } });
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    editor.focus();
    editor.textContent = 'tag:client ';
    editor.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: ' ',
      }),
    );
    expect(model.state.value.tokens).toHaveLength(1);
    next.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(next);

    stop();
    stopMount();
  });

  it('preserves newer focus after choosing or editing a model token', async () => {
    const model = createSearchFieldModel({
      rules: [{ name: 'tag', suggest: () => ['client'] }],
      initial: { query: 'tag:cl', tokens: [] },
    });
    const root = document.createElement('div');
    const next = document.createElement('input');
    document.body.append(root, next);
    const stopMount = mount(root, () =>
      SearchField({ id: 'tickets', label: 'Search', model }),
    );
    const stop = wireSearchFields(root, { models: { tickets: model } });
    root
      .querySelector<HTMLButtonElement>('[data-search-field-suggestion]')!
      .click();
    next.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(next);

    root
      .querySelector<HTMLButtonElement>('.kui-search-field__token-edit')!
      .click();
    next.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(next);

    stop();
    stopMount();
  });

  it('submits Enter without inserting a contenteditable line break', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const onSubmit = vi.fn();
    const stop = wireSearchFields(root, { onSubmit });
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    editor.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({ id: 'tickets', editor });
    stop();
  });

  it('ignores composition, other keys, and disabled fields', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="true"><div data-search-field-editor="tickets" contenteditable="false"></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const onSubmit = vi.fn();
    const stop = wireSearchFields(root, { onSubmit });

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'a',
        bubbles: true,
        cancelable: true,
      }),
    );
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }),
    );
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
        isComposing: true,
      }),
    );
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'a',
        ctrlKey: true,
        bubbles: true,
      }),
    );
    const disabledDelete = new KeyboardEvent('keydown', {
      key: 'Delete',
      bubbles: true,
      cancelable: true,
    });
    editor.dispatchEvent(disabledDelete);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(disabledDelete.defaultPrevented).toBe(false);
    stop();
  });

  it('restores the text-relative caret when controlled rendering replaces an editor after token deletion', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>NOT </span><span data-component="search-field-token" data-token-value="tag:client" contenteditable="false">tag:client</span><span data-search-field-text> AND parser</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const firstText = editor.querySelector(
      '[data-search-field-text]',
    )!.firstChild!;
    const selection = document.getSelection()!;
    focusAt(editor, firstText, 4);
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.querySelector('[data-component="search-field-token"]')!.remove();
    editor.dispatchEvent(inputEvent('input'));
    // Browsers may checkpoint microtasks between native capture and bubble.
    // The later app listener has not replaced the editor at this point.
    await micro();
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>NOT  AND parser</span></div></div>';
    await new Promise((resolve) => window.requestAnimationFrame(resolve));

    const replacement = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    expect(document.activeElement).toBe(replacement);
    expect(selection.anchorNode?.textContent).toBe('NOT  AND parser');
    expect(selection.anchorOffset).toBe(4);
    stop();
  });

  it('strips the bogus <br> a delete-to-empty leaves and restores the canonical empty text span', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>hello</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    // Simulate what a contenteditable host does on select-all + Delete: the text
    // is gone and a bogus <br> is left behind.
    editor.innerHTML = '<br>';
    editor.focus();
    editor.dispatchEvent(inputEvent('input', 'deleteContentBackward'));

    expect(editor.querySelectorAll('br')).toHaveLength(0);
    expect(editor.childNodes).toHaveLength(1);
    const span = editor.firstElementChild!;
    expect(span.matches('[data-search-field-text]')).toBe(true);
    expect((editor.textContent ?? '').replaceAll('​', '')).toBe('');
    // The caret is placed inside the restored span so typing resumes cleanly.
    const selection = document.getSelection()!;
    expect(
      span.contains(selection.anchorNode) || selection.anchorNode === span,
    ).toBe(true);
    stop();
  });

  it('clears an atomic chip left behind by a select-all deletion', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before </span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><span data-search-field-text> after</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const onEdit = vi.fn();
    const stop = wireSearchFields(root, { onEdit });
    const selection = document.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(editor);
    selection.removeAllRanges();
    selection.addRange(range);
    editor.focus();

    editor.dispatchEvent(inputEvent('beforeinput'));
    // Some engines only remove part of a contenteditable selection containing
    // contenteditable=false chips. Preserve that failure shape for regression.
    editor.innerHTML =
      '<span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><br>';
    editor.dispatchEvent(inputEvent('input'));

    expect(
      editor.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(0);
    expect(editor.querySelectorAll('br')).toHaveLength(0);
    expect(editor.firstElementChild!.matches('[data-search-field-text]')).toBe(
      true,
    );
    expect(editor.textContent).toBe('');
    expect(onEdit).toHaveBeenCalledOnce();
    stop();
  });

  it('recognizes full logical selection when range endpoints are inside text spans', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before </span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><span data-search-field-text> after</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const textSpans = editor.querySelectorAll('[data-search-field-text]');
    const firstText = textSpans[0]!.firstChild!;
    const lastText = textSpans[1]!.firstChild!;
    const selection = document.getSelection()!;
    const range = document.createRange();
    range.setStart(firstText, 0);
    range.setEnd(lastText, lastText.textContent!.length);
    selection.removeAllRanges();
    selection.addRange(range);
    editor.focus();
    const stop = wireSearchFields(root);

    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.innerHTML =
      '<span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span>';
    editor.dispatchEvent(inputEvent('input'));

    expect(
      editor.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(0);
    expect(editor.firstElementChild!.matches('[data-search-field-text]')).toBe(
      true,
    );
    expect(editor.textContent).toBe('');
    stop();
  });

  it.each([
    ['Delete', 'deleteContentForward'],
    ['Backspace', 'deleteContentBackward'],
  ] as const)(
    'owns Ctrl+A then %s so controlled state observes a deterministic empty edit',
    (key, inputType) => {
      const root = document.createElement('div');
      document.body.append(root);
      root.innerHTML =
        '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before </span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><span data-search-field-text> after</span></div></div>';
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      const onEdit = vi.fn();
      const stop = wireSearchFields(root, { onEdit });

      editor.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'a',
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      const deletion = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      });
      editor.dispatchEvent(deletion);

      expect(deletion.defaultPrevented).toBe(true);
      expect(
        editor.querySelectorAll('[data-component="search-field-token"]'),
      ).toHaveLength(0);
      expect(
        editor.firstElementChild!.matches('[data-search-field-text]'),
      ).toBe(true);
      expect(editor.textContent).toBe('');
      expect(onEdit).toHaveBeenCalledOnce();
      expect(onEdit.mock.calls[0]![0].event.inputType).toBe(inputType);
      stop();
    },
  );

  it('preserves a full-delete snapshot across a controlled editor replacement', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before </span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><span data-search-field-text> after</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const stop = wireSearchFields(root);
    const selection = document.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(editor);
    selection.removeAllRanges();
    selection.addRange(range);
    editor.focus();
    editor.dispatchEvent(inputEvent('beforeinput'));
    const replacement = editor.cloneNode(false) as HTMLElement;
    replacement.innerHTML =
      '<span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span>';
    editor.replaceWith(replacement);
    replacement.dispatchEvent(inputEvent('input'));

    expect(
      replacement.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(0);
    expect(replacement.textContent).toBe('');
    stop();
  });

  it('expires keyboard select-all intent after caret navigation', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before </span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><span data-search-field-text> after</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const firstText = editor.querySelector(
      '[data-search-field-text]',
    )!.firstChild!;
    focusAt(editor, firstText, 0);
    const stop = wireSearchFields(root);

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'a',
        ctrlKey: true,
        bubbles: true,
      }),
    );
    editor.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    const deletion = new KeyboardEvent('keydown', {
      key: 'Delete',
      bubbles: true,
      cancelable: true,
    });
    editor.dispatchEvent(deletion);

    expect(deletion.defaultPrevented).toBe(false);
    expect(
      editor.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(1);
    expect(editor.textContent).toContain('before');
    stop();
  });

  it('expires keyboard select-all intent after replacement typing', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const stop = wireSearchFields(root);

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'a',
        ctrlKey: true,
        bubbles: true,
      }),
    );
    editor.dispatchEvent(inputEvent('input', 'insertText'));
    const deletion = new KeyboardEvent('keydown', {
      key: 'Backspace',
      bubbles: true,
      cancelable: true,
    });
    editor.dispatchEvent(deletion);

    expect(deletion.defaultPrevented).toBe(false);
    expect(editor.textContent).toBe('before');
    stop();
  });

  it('drops a stray <br> around surviving chips without wiping the field', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>a</span><span data-component="search-field-token" data-token-value="tag:x" contenteditable="false">tag:x</span><br></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('input', 'deleteContentForward'));

    expect(editor.querySelectorAll('br')).toHaveLength(0);
    expect(
      editor.querySelectorAll('[data-component="search-field-token"]'),
    ).toHaveLength(1);
    expect(editor.querySelector('[data-search-field-text]')!.textContent).toBe(
      'a',
    );
    stop();
  });

  it('removes a stray <br> but keeps surviving text when the field is not empty', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>hi</span><br></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    editor.focus();
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('input', 'deleteContentBackward'));

    expect(editor.querySelectorAll('br')).toHaveLength(0);
    // Non-empty text is preserved — no canonical-span rebuild.
    expect(editor.querySelector('[data-search-field-text]')!.textContent).toBe(
      'hi',
    );
    stop();
  });

  it('normalizes a delete-to-empty editor without moving the caret when it is not focused', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><br></div></div><button type="button">Elsewhere</button>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const elsewhere = root.querySelector('button')!;
    elsewhere.focus();
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('input', 'deleteContentForward'));

    // The bogus <br> is stripped and the canonical span restored, but focus/caret
    // stay with the other element.
    expect(editor.querySelectorAll('br')).toHaveLength(0);
    expect(editor.firstElementChild!.matches('[data-search-field-text]')).toBe(
      true,
    );
    expect(document.activeElement).toBe(elsewhere);
    stop();
  });

  it('leaves an insertText event without inserted data untouched', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><br></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('input', 'insertText'));

    expect(editor.querySelectorAll('br')).toHaveLength(1);
    stop();
  });

  it.each([
    { html: 'tag:cl<br><br>', data: 'tag:cl', caret: 0, query: 'tag:cl' },
    { html: 'tag:cl <br><br>', data: 'tag:cl ', caret: 0, query: 'tag:cl ' },
    {
      html: 'note<br>tag:cl<br>',
      data: 'tag:cl',
      caret: 2,
      query: 'note tag:cl',
    },
    { html: 'note<br>tag:cl', data: 'tag:cl', caret: 2, query: 'note tag:cl' },
    { html: 'tag:cl<br>', data: 'tag:cl', caret: 2, query: 'tag:cl ' },
    { html: 'tag:cl<br>', data: 'tag:cl\n', caret: 0, query: 'tag:cl ' },
    { html: 'tag:cl<br>', data: 'tag:cl', caret: null, query: 'tag:cl ' },
  ])(
    'reads the text input $html with the caret at child $caret',
    ({ html, data, caret, query }) => {
      const root = document.createElement('div');
      document.body.append(root);
      root.innerHTML =
        '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"></div></div>';
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      editor.innerHTML = `${html}<span data-search-field-text data-empty="true"></span>`;
      if (caret !== null) {
        const text = editor.childNodes[caret]!;
        focusAt(editor, text, text.textContent!.length);
      } else document.getSelection()!.removeAllRanges();
      const onEdit = vi.fn(({ editor }) => readSearchField(editor).query);
      const stop = wireSearchFields(root, { onEdit });

      editor.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          inputType: 'insertText',
          data,
        }),
      );

      expect(onEdit).toHaveReturnedWith(query);
      stop();
    },
  );

  it('does not steal focus when deletion is not controlled or focus moves elsewhere', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before</span><span data-component="search-field-token" contenteditable="false">token</span></div></div><button type="button">Elsewhere</button>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const text = editor.querySelector('[data-search-field-text]')!.firstChild!;
    const elsewhere = root.querySelector('button')!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    focusAt(editor, text, 6);
    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.dispatchEvent(inputEvent('input'));
    expect(document.activeElement).toBe(editor);

    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.querySelector('[data-component="search-field-token"]')!.remove();
    editor.dispatchEvent(inputEvent('input'));
    elsewhere.focus();
    editor.replaceWith(editor.cloneNode(true));
    await new Promise((resolve) => window.requestAnimationFrame(resolve));

    expect(document.activeElement).toBe(elsewhere);
    stop();
  });

  it.each(['latest', 'dispose'] as const)(
    'coalesces synchronous deletion restoration and respects %s ownership',
    async (transition) => {
      const root = document.createElement('div');
      document.body.append(root);
      root.innerHTML =
        '<div data-component="search-field" data-search-field-id="tickets"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before</span><span data-component="search-field-token" contenteditable="false">first</span><span data-component="search-field-token" contenteditable="false">second</span></div></div>';
      const editor = root.querySelector<HTMLElement>(
        '[data-search-field-editor]',
      )!;
      const text = editor.querySelector(
        '[data-search-field-text]',
      )!.firstChild!;
      const stop = wireSearchFields(root);
      for (const offset of [6, 2]) {
        focusAt(editor, text, offset);
        editor.dispatchEvent(inputEvent('beforeinput'));
        editor.querySelector('[data-component="search-field-token"]')!.remove();
        editor.dispatchEvent(inputEvent('input'));
      }
      if (transition === 'dispose') {
        stop();
      }
      const replacement = editor.cloneNode(true) as HTMLElement;
      editor.replaceWith(replacement);
      if (transition === 'dispose')
        focusAt(
          replacement,
          replacement.querySelector('[data-search-field-text]')!.firstChild!,
          4,
        );
      await micro();
      expect(document.getSelection()!.anchorOffset).toBe(
        transition === 'latest' ? 2 : 4,
      );
      stop();
    },
  );

  it('ignores unrelated input and missing deletion context', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>before</span><span data-component="search-field-token" contenteditable="false">token</span></div></div>';
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const text = editor.querySelector('[data-search-field-text]')!.firstChild!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    editor.dispatchEvent(inputEvent('beforeinput', 'insertText'));
    editor.dispatchEvent(inputEvent('input'));
    focusAt(editor, text, 6);
    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.querySelector('[data-component="search-field-token"]')!.remove();
    editor.dispatchEvent(inputEvent('input'));
    root.replaceChildren();
    await new Promise((resolve) => window.requestAnimationFrame(resolve));

    expect(root.innerHTML).toBe('');
    stop();
  });

  it('ignores events and selections that cannot describe an enabled editor deletion', () => {
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML =
      '<span>Outside</span><div data-component="search-field" data-disabled="false"><div data-search-field-editor="tickets" contenteditable="true"><span data-search-field-text>query</span></div></div>';
    const outside = root.querySelector('span')!;
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const editorText = editor.querySelector(
      '[data-search-field-text]',
    )!.firstChild!;
    const stop = wireSearchFields(root, { onSubmit: vi.fn() });

    outside.firstChild!.dispatchEvent(inputEvent('input'));
    outside.dispatchEvent(inputEvent('input'));
    editor.focus();
    document.getSelection()!.removeAllRanges();
    editor.dispatchEvent(inputEvent('beforeinput'));
    const outsideRange = document.createRange();
    outsideRange.setStart(outside.firstChild!, 1);
    outsideRange.collapse(true);
    document.getSelection()!.addRange(outsideRange);
    editor.dispatchEvent(inputEvent('beforeinput'));
    focusAt(editor, editorText, 2);
    editor.dispatchEvent(inputEvent('beforeinput'));
    editor.closest<HTMLElement>(
      '[data-component="search-field"]',
    )!.dataset.disabled = 'true';
    editor.dispatchEvent(inputEvent('beforeinput'));

    expect(document.activeElement).toBe(editor);
    stop();
  });
});

const raf = () =>
  new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
const micro = () =>
  new Promise<void>((resolve) => window.queueMicrotask(() => resolve()));

function focusoutEvent(relatedTarget: EventTarget | null): FocusEvent {
  const event = new FocusEvent('focusout', { bubbles: true });
  Object.defineProperty(event, 'relatedTarget', {
    value: relatedTarget,
    configurable: true,
  });
  return event;
}

interface MountedField {
  root: HTMLElement;
  expandedSignal: Signal<boolean>;
  query: Signal<string>;
  editor(): HTMLElement | null;
  trigger(): HTMLElement | null;
}

/** Mount a collapsible SearchField whose `expanded` prop tracks `boundTo`, so a
 *  signal the helper drives re-renders the field the way a real app would. */
function mountCollapsibleField(boundTo?: Signal<boolean>): MountedField {
  const expandedSignal = boundTo ?? signal(false);
  const query = signal('');
  const root = document.createElement('div');
  document.body.append(root);
  mount(root, () =>
    SearchField({
      id: 'find',
      label: 'Find in Workspace',
      collapsible: true,
      expanded: expandedSignal.value,
      query: query.value,
      expandLabel: 'Open find',
    }),
  );
  return {
    root,
    expandedSignal,
    query,
    editor: () => root.querySelector<HTMLElement>('[data-search-field-editor]'),
    trigger: () => root.querySelector<HTMLElement>('.kui-search-field__expand'),
  };
}

function wireCollapsible(
  field: MountedField,
  collapsible: boolean | SearchFieldCollapsibleOptions = {
    signals: { find: field.expandedSignal },
  },
  onSubmit?: (submission: { id: string; editor: HTMLElement }) => void,
) {
  return wireSearchFields(field.root, { onSubmit, collapsible });
}

describe('wireSearchFields — managed collapsible behavior', () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.getSelection()?.removeAllRanges();
  });

  it('expands and focuses the editor when the iconic trigger is activated', async () => {
    const field = mountCollapsibleField();
    const handle = wireCollapsible(field);
    expect(field.editor()).toBeNull();

    field.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(field.expandedSignal.value).toBe(true);
    await raf();
    expect(document.activeElement).toBe(field.editor());
    handle();
  });

  it('completes a collapsible reveal even if another app autofocus runs first', async () => {
    const field = mountCollapsibleField();
    const other = document.createElement('input');
    document.body.append(other);
    const handle = wireCollapsible(field);
    field.trigger()!.click();
    other.focus();
    await raf();
    expect(document.activeElement).toBe(field.editor());
    handle();
  });

  it.each(['open', 'close'] as const)(
    'does not move focus after disposal with a pending %s',
    async (transition) => {
      const field = mountCollapsibleField(signal(transition === 'close'));
      const handle = wireCollapsible(field);
      const outside = document.createElement('button');
      document.body.append(outside);
      if (transition === 'open') {
        field
          .trigger()!
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      } else {
        field.editor()!.focus();
        field.editor()!.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Escape',
            bubbles: true,
            cancelable: true,
          }),
        );
      }
      handle.dispose();
      outside.focus();
      await raf();
      expect(document.activeElement).toBe(outside);
      const state = field.expandedSignal.value;
      handle.open('find');
      handle.close('find');
      expect(field.expandedSignal.value).toBe(state);
    },
  );

  it('collapses an empty field on Escape and returns focus to the trigger', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    editor.focus();

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(field.expandedSignal.value).toBe(false);
    await raf();
    expect(document.activeElement).toBe(field.trigger());
    handle();
  });

  it('leaves a non-empty field open on Escape', () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    editor.textContent = 'priority';
    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });

    editor.dispatchEvent(event);

    expect(field.expandedSignal.value).toBe(true);
    expect(event.defaultPrevented).toBe(false);
    handle();
  });

  it('collapses when focus leaves an empty field', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);
    editor.focus();

    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    await micro();

    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it('defers an empty blur through pointerup and click, then collapses', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);
    const openAtClick: boolean[] = [];
    outside.addEventListener('click', () =>
      openAtClick.push(field.expandedSignal.value),
    );
    editor.focus();

    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    await micro();
    expect(field.expandedSignal.value).toBe(true);
    outside.dispatchEvent(new Event('pointerup', { bubbles: true }));
    await micro();
    expect(field.expandedSignal.value).toBe(true);
    outside.click();
    expect(openAtClick).toEqual([true]);
    expect(field.expandedSignal.value).toBe(true);
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it('collapses after the click reaches the window, in the click’s own task', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);
    const openAt: string[] = [];
    const record = (where: string) => () =>
      openAt.push(`${where}:${String(field.expandedSignal.value)}`);
    outside.addEventListener('click', record('target'));
    document.addEventListener('click', record('document'));
    const atWindow = record('window');
    window.addEventListener('click', atWindow);
    editor.focus();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    outside.dispatchEvent(new Event('pointerup', { bubbles: true }));
    outside.click();
    // A microtask after dispatch, never a later task.
    await micro();
    expect(field.expandedSignal.value).toBe(false);
    expect(openAt).toEqual(['target:true', 'document:true', 'window:true']);
    window.removeEventListener('click', atWindow);
    handle();
  });

  it('falls back to a task when the click stops propagating before the window', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.addEventListener('click', (event) => event.stopPropagation());
    editor.focus();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    outside.click();
    await micro();
    expect(field.expandedSignal.value).toBe(true);
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(field.expandedSignal.value).toBe(false);
    // The unreached window listener is now inert.
    outside.remove();
    document.body.click();
    await micro();
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it.each(['pointerup', 'pointercancel'])(
    'releases a pending blur after %s without a click',
    async (end) => {
      const field = mountCollapsibleField(signal(true));
      const handle = wireCollapsible(field);
      const editor = field.editor()!;
      const outside = document.createElement('button');
      document.body.append(outside);
      editor.focus();
      outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      outside.focus();
      editor.dispatchEvent(focusoutEvent(outside));
      await micro();
      expect(field.expandedSignal.value).toBe(true);
      outside.dispatchEvent(new Event(end, { bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      expect(field.expandedSignal.value).toBe(false);
      handle();
    },
  );

  it('keeps a pending pointer blur open after refocus or new content', async () => {
    for (const transition of ['refocus', 'content'] as const) {
      const field = mountCollapsibleField(signal(true));
      const handle = wireCollapsible(field);
      const editor = field.editor()!;
      const outside = document.createElement('button');
      document.body.append(outside);
      editor.focus();
      outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      outside.focus();
      editor.dispatchEvent(focusoutEvent(outside));
      if (transition === 'refocus') editor.focus();
      else editor.textContent = 'new query';
      outside.dispatchEvent(new Event('pointerup', { bubbles: true }));
      outside.click();
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      expect(field.expandedSignal.value).toBe(true);
      handle();
      field.root.remove();
      outside.remove();
    }
  });

  it('drops a pending pointer blur when wiring is disposed before release', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);
    editor.focus();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    outside.dispatchEvent(new Event('pointerup', { bubbles: true }));
    handle();
    outside.click();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(field.expandedSignal.value).toBe(true);
  });

  it('waits for a second press when it begins before the first release task', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const first = document.createElement('button');
    const second = document.createElement('button');
    document.body.append(first, second);
    editor.focus();
    first.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    first.focus();
    editor.dispatchEvent(focusoutEvent(first));
    first.dispatchEvent(new Event('pointerup', { bubbles: true }));
    second.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(field.expandedSignal.value).toBe(true);
    second.dispatchEvent(new Event('pointerup', { bubbles: true }));
    second.click();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it('does not collapse while focus stays on an in-field control', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const trailing = document.createElement('button');
    trailing.className = 'kui-search-field__trailing-probe';
    editor.closest('.kui-search-field')!.append(trailing);
    editor.focus();

    // relatedTarget is inside the field → early return, no collapse scheduled.
    editor.dispatchEvent(focusoutEvent(trailing));
    await micro();
    expect(field.expandedSignal.value).toBe(true);

    // relatedTarget null, but focus lands back in the field before the microtask runs.
    editor.dispatchEvent(focusoutEvent(null));
    trailing.focus();
    await micro();
    expect(field.expandedSignal.value).toBe(true);
    handle();
  });

  it('does not collapse when focus leaves a non-empty field', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    editor.textContent = 'query';
    const outside = document.createElement('button');
    document.body.append(outside);

    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    await micro();

    expect(field.expandedSignal.value).toBe(true);
    handle();
  });

  it('keeps the editor focused when an in-field control is pressed', () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const button = document.createElement('button');
    field.editor()!.closest('.kui-search-field')!.append(button);

    const event = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    handle();
  });

  it('keeps an adopted field open and refocuses repeated controlled clears before the next input task', async () => {
    const expanded = signal(false);
    const tokens = signal([{ value: 'tag:client', label: 'Client' }]);
    const root = document.createElement('div');
    document.body.append(root);
    const unmount = mount(root, () =>
      SearchField({
        id: 'find',
        label: 'Find',
        collapsible: true,
        expanded: expanded.value,
        tokens: tokens.value,
      }),
    );
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    // Register the app listener first: helper capture still precedes application clear.
    root.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('.kui-search-field__clear'))
        return;
      const previous = editor();
      previous.textContent = '';
      previous.dispatchEvent(focusoutEvent(null));
      tokens.value = [];
    });
    const handle = wireSearchFields(root, {
      collapsible: { signals: { find: expanded } },
    });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const previous = editor();
      previous.focus();
      root
        .querySelector<HTMLButtonElement>('.kui-search-field__clear')!
        .click();
      await micro();
      expect(expanded.value).toBe(true);
      expect(editor()).not.toBe(previous);
      expect(document.activeElement).toBe(editor());
      editor().textContent = 'next query';
      expect(editor().textContent).toBe('next query');
      tokens.value = [{ value: 'tag:client', label: 'Client' }];
    }
    handle();
    unmount();
  });

  it('collapses an emptied field cleared while focus is elsewhere, without taking focus', async () => {
    // KF-77TPZ2: a pointer press on ✕ keeps focus where it was. Clearing an
    // unfocused, expanded field used to re-expand it and leave it open until
    // a later focus and blur.
    const expanded = signal(true);
    const tokens = signal([{ value: 'tag:client', label: 'Client' }]);
    const root = document.createElement('div');
    const outside = document.createElement('button');
    document.body.append(root, outside);
    const unmount = mount(root, () =>
      SearchField({
        id: 'find',
        label: 'Find',
        collapsible: true,
        expanded: expanded.value,
        tokens: tokens.value,
      }),
    );
    root.addEventListener('click', (event) => {
      if ((event.target as Element).closest('.kui-search-field__clear'))
        tokens.value = [];
    });
    const handle = wireSearchFields(root, {
      collapsible: { signals: { find: expanded } },
    });
    outside.focus();
    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    await micro();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(expanded.value).toBe(false);
    expect(document.activeElement).toBe(outside);
    handle();
    unmount();
    outside.remove();
  });

  it('records focus at the ✕ press, so a WebKit focus drop before the click still returns the caret', async () => {
    const expanded = signal(true);
    const tokens = signal([{ value: 'tag:client', label: 'Client' }]);
    const root = document.createElement('div');
    document.body.append(root);
    const unmount = mount(root, () =>
      SearchField({
        id: 'find',
        label: 'Find',
        collapsible: true,
        expanded: expanded.value,
        tokens: tokens.value,
      }),
    );
    root.addEventListener('click', (event) => {
      if ((event.target as Element).closest('.kui-search-field__clear'))
        tokens.value = [];
    });
    const handle = wireSearchFields(root, {
      collapsible: { signals: { find: expanded } },
    });
    const editor = () =>
      root.querySelector<HTMLElement>('[data-search-field-editor]')!;
    editor().focus();
    const clear = root.querySelector<HTMLButtonElement>(
      '.kui-search-field__clear',
    )!;
    clear.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    // WebKit does not focus a pressed button and drops focus to the body.
    editor().blur();
    clear.click();
    await micro();
    expect(expanded.value).toBe(true);
    expect(document.activeElement).toBe(editor());
    handle();
    unmount();
  });

  it('keeps an unfocused field open when the clear leaves it non-empty', async () => {
    const expanded = signal(true);
    const tokens = signal([{ value: 'tag:client', label: 'Client' }]);
    const root = document.createElement('div');
    document.body.append(root);
    const unmount = mount(root, () =>
      SearchField({
        id: 'find',
        label: 'Find',
        collapsible: true,
        expanded: expanded.value,
        tokens: tokens.value,
      }),
    );
    // The app ignores this clear, so the field keeps its token.
    const handle = wireSearchFields(root, {
      collapsible: { signals: { find: expanded } },
    });
    (document.activeElement as HTMLElement | null)?.blur();
    root.querySelector<HTMLButtonElement>('.kui-search-field__clear')!.click();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(expanded.value).toBe(true);
    handle();
    unmount();
  });

  it('returns keyboard clear activation to an editor that survives the clear', async () => {
    const field = mountCollapsibleField(signal(true));
    field.query.value = 'query';
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const clear = field.root.querySelector<HTMLButtonElement>(
      '.kui-search-field__clear',
    )!;
    field.root.addEventListener('click', () => {
      editor.textContent = '';
      field.query.value = '';
    });
    clear.focus();
    clear.click();
    expect(document.activeElement).toBe(editor);
    await micro();
    expect(field.editor()).toBe(editor);
    editor.textContent = 'continued';
    await raf();
    expect(editor.textContent).toBe('continued');
    handle();
  });

  it.each(['latest', 'dispose', 'outside', 'removed', 'unmanaged'] as const)(
    'pending clear replacement respects %s ownership before any frame',
    async (transition) => {
      const field = mountCollapsibleField(signal(true));
      field.query.value = 'query';
      const handle = wireCollapsible(field, {
        signals: { find: field.expandedSignal },
        manageFocus: transition !== 'unmanaged',
      });
      const editor = field.editor()!;
      const outside = document.createElement('button');
      document.body.append(outside);
      editor.focus();
      const clear = field.root.querySelector<HTMLButtonElement>(
        '.kui-search-field__clear',
      )!;
      clear.click();
      // Coalesce another clear in the same task without letting old cleanup own it.
      if (transition === 'latest') clear.click();
      if (transition === 'dispose') handle();
      if (transition === 'outside') outside.focus();
      const replacement = editor.cloneNode(true) as HTMLElement;
      replacement.textContent = '';
      editor.replaceWith(replacement);
      if (transition === 'removed') field.root.replaceChildren();
      await micro();
      expect(document.activeElement).toBe(
        transition === 'latest'
          ? replacement
          : transition === 'outside'
            ? outside
            : document.body,
      );
      handle();
    },
  );

  it('expires an unused clear observer without claiming a later replacement', async () => {
    const field = mountCollapsibleField(signal(true));
    field.query.value = 'query';
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    editor.focus();
    field.root
      .querySelector<HTMLButtonElement>('.kui-search-field__clear')!
      .click();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    editor.replaceWith(editor.cloneNode(true));
    await micro();
    expect(document.activeElement).toBe(document.body);
    handle();
  });

  it.each(['Backspace', 'Delete', 'native'])(
    'keeps controlled select-all %s deletion open through empty/refill transitions before the next frame',
    async (key) => {
      const expanded = signal(false);
      const query = signal('before  after');
      const tokens = signal<SearchFieldToken[]>([
        { value: 'tag:client', label: 'Client', offset: 7 },
      ]);
      const root = document.createElement('div');
      document.body.append(root);
      const unmount = mount(root, () =>
        SearchField({
          id: 'find',
          label: 'Find',
          collapsible: true,
          expanded: expanded.value,
          query: query.value,
          tokens: tokens.value,
        }),
      );
      const editor = () =>
        root.querySelector<HTMLElement>('[data-search-field-editor]')!;
      const handle = wireSearchFields(root, {
        collapsible: { signals: { find: expanded } },
        onEdit: ({ editor: previous }) => {
          const value = readSearchField(previous, tokens.value);
          // Model the null-relatedTarget blur emitted as controlled markup is replaced.
          previous.dispatchEvent(focusoutEvent(null));
          batch(() => {
            query.value = value.query;
            tokens.value = value.tokens;
          });
        },
      });
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const previous = editor();
        previous.focus();
        if (key === 'native') {
          const range = document.createRange();
          range.selectNodeContents(previous);
          document.getSelection()!.removeAllRanges();
          document.getSelection()!.addRange(range);
          previous.dispatchEvent(inputEvent('beforeinput'));
          previous.innerHTML = '<br>';
          previous.dispatchEvent(inputEvent('input'));
        } else {
          previous.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'a',
              metaKey: true,
              bubbles: true,
            }),
          );
          previous.dispatchEvent(
            new KeyboardEvent('keydown', {
              key,
              bubbles: true,
              cancelable: true,
            }),
          );
        }
        await micro();
        expect(expanded.value).toBe(true);
        expect(editor()).not.toBe(previous);
        expect(document.activeElement).toBe(editor());
        expect(readSearchField(editor())).toEqual({
          query: '',
          tokens: [],
        });
        editor().textContent = 'refilled';
        editor().dispatchEvent(inputEvent('input', 'insertText'));
        expect(query.value).toBe('refilled');
        batch(() => {
          query.value = 'before  after';
          tokens.value = [{ value: 'tag:client', label: 'Client', offset: 7 }];
        });
      }
      // A real focus handoff still collapses an empty field after a deletion.
      batch(() => {
        query.value = '';
        tokens.value = [];
      });
      const outside = document.createElement('button');
      document.body.append(outside);
      editor().focus();
      outside.focus();
      editor().dispatchEvent(focusoutEvent(outside));
      await micro();
      expect(expanded.value).toBe(false);
      expect(document.activeElement).toBe(outside);
      handle();
      unmount();
    },
  );

  it.each(['dispose', 'remove', 'outside'] as const)(
    'does not reclaim clear focus after %s',
    async (transition) => {
      const field = mountCollapsibleField(signal(true));
      field.query.value = 'query';
      const handle = wireCollapsible(field);
      const outside = document.createElement('button');
      document.body.append(outside);
      field.editor()!.focus();
      field.root
        .querySelector<HTMLButtonElement>('.kui-search-field__clear')!
        .click();
      if (transition === 'dispose') handle();
      if (transition === 'remove') field.root.replaceChildren();
      outside.focus();
      await raf();
      expect(document.activeElement).toBe(outside);
      handle();
    },
  );

  it.each(['missing-id', 'disabled', 'noncollapsible'] as const)(
    'ignores managed clear for %s fields',
    async (shape) => {
      const field = mountCollapsibleField(signal(true));
      field.query.value = 'query';
      const container = field.root.querySelector<HTMLElement>(
        '[data-component="search-field"]',
      )!;
      if (shape === 'missing-id') delete container.dataset.searchFieldId;
      if (shape === 'disabled') container.dataset.disabled = 'true';
      if (shape === 'noncollapsible') container.dataset.collapsible = 'false';
      const handle = wireCollapsible(field);
      const outside = document.createElement('button');
      document.body.append(outside);
      outside.focus();
      field.root
        .querySelector<HTMLButtonElement>('.kui-search-field__clear')!
        .click();
      await raf();
      expect(document.activeElement).toBe(outside);
      handle();
    },
  );

  it('adopts an app-provided signal and exposes it from the handle', () => {
    const appOpen = signal(false);
    const field = mountCollapsibleField(appOpen);
    const handle = wireCollapsible(field);

    expect(handle.expanded('find')).toBe(appOpen);
    handle.open('find');
    expect(appOpen.value).toBe(true);
    handle.close('find');
    expect(appOpen.value).toBe(false);
    handle();
  });

  it('creates and reuses an expanded signal per field id when none is provided', async () => {
    const field = mountCollapsibleField(signal(false));
    const handle = wireSearchFields(field.root, {});
    const created = handle.expanded('find');
    expect(created).toBeDefined();
    expect(handle.expanded('find')).toBe(created);

    // The helper owns the state; without the app binding it into render the field
    // stays collapsed, so the managed focus step finds no editor and safely no-ops.
    field.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(created!.value).toBe(true);
    await raf();
    expect(field.editor()).toBeNull();
    expect(document.activeElement).not.toBe(field.trigger());

    handle.open('find');
    expect(created!.value).toBe(true);
    handle.close('find');
    expect(created!.value).toBe(false);
    handle();
  });

  it('expands without focusing when focus is not managed', async () => {
    const field = mountCollapsibleField(signal(false));
    const handle = wireCollapsible(field, {
      signals: { find: field.expandedSignal },
      manageFocus: false,
    });

    field.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(field.expandedSignal.value).toBe(true);
    await raf();
    expect(field.editor()).not.toBeNull();
    expect(document.activeElement).not.toBe(field.editor());

    // close() flips the state without moving focus to the trigger.
    handle.close('find');
    await raf();
    expect(field.expandedSignal.value).toBe(false);
    expect(document.activeElement).not.toBe(field.trigger());
    handle();
  });

  it('opt-out: fully disables managed behavior and exposes no state', () => {
    const field = mountCollapsibleField(signal(false));
    const handle = wireCollapsible(field, false);

    field.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(field.expandedSignal.value).toBe(false);
    expect(handle.expanded('find')).toBeUndefined();
    expect(() => {
      handle.open('find');
      handle.close('find');
    }).not.toThrow();
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it('opt-out: disabling expandOnActivate leaves Escape-collapse intact', () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field, {
      signals: { find: field.expandedSignal },
      expandOnActivate: false,
    });
    const editor = field.editor()!;

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });

  it('opt-out: disabling collapseOnEmptyBlur and collapseOnEscape keeps an empty field open', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field, {
      signals: { find: field.expandedSignal },
      collapseOnEmptyBlur: false,
      collapseOnEscape: false,
    });
    const editor = field.editor()!;
    const outside = document.createElement('button');
    document.body.append(outside);

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    await micro();

    expect(field.expandedSignal.value).toBe(true);
    // With collapse disabled, no mousedown guard is installed either.
    const button = document.createElement('button');
    editor.closest('.kui-search-field')!.append(button);
    const press = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
    handle();
  });

  it('submits Enter when a handler is given and no-ops safely without one', () => {
    const field = mountCollapsibleField(signal(true));
    const onSubmit = vi.fn();
    const handle = wireCollapsible(
      field,
      { signals: { find: field.expandedSignal } },
      onSubmit,
    );
    const editor = field.editor()!;

    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onSubmit).toHaveBeenCalledWith({ id: 'find', editor });
    handle();

    const bare = wireSearchFields(field.root);
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    expect(() => editor.dispatchEvent(event)).not.toThrow();
    expect(event.defaultPrevented).toBe(true);
    bare.dispose();
  });

  it('stops responding after disposal via either the callable or dispose()', () => {
    const first = mountCollapsibleField(signal(false));
    const firstHandle = wireCollapsible(first);
    firstHandle();
    first.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(first.expandedSignal.value).toBe(false);

    const second = mountCollapsibleField(signal(false));
    const secondHandle = wireCollapsible(second);
    secondHandle.dispose();
    second.trigger()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(second.expandedSignal.value).toBe(false);
  });

  it('ignores activation on a collapsible field with no id', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div class="kui-search-field" data-component="search-field" data-collapsible="true" data-expanded="false"><button type="button" class="kui-search-field__expand"></button></div>';
    document.body.append(root);
    const handle = wireSearchFields(root);

    expect(() =>
      root
        .querySelector<HTMLElement>('.kui-search-field__expand')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true })),
    ).not.toThrow();
    handle();
  });

  it('ignores activation and Escape on a disabled collapsible field', async () => {
    const query = signal('');
    const open = signal(false);
    const root = document.createElement('div');
    document.body.append(root);
    mount(root, () =>
      SearchField({
        id: 'find',
        label: 'Find',
        collapsible: true,
        disabled: true,
        expanded: open.value,
        query: query.value,
        expandLabel: 'Open find',
      }),
    );
    const handle = wireSearchFields(root, {
      collapsible: { signals: { find: open } },
    });

    root
      .querySelector<HTMLElement>('.kui-search-field__expand')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await raf();
    expect(open.value).toBe(false);
    handle();
  });

  it('keeps an empty field open when focus moves to a data-search-field-keep-open region', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const suggestions = document.createElement('div');
    suggestions.setAttribute('data-search-field-keep-open', '');
    const option = document.createElement('button');
    suggestions.append(option);
    document.body.append(suggestions);

    option.focus();
    editor.dispatchEvent(focusoutEvent(option));
    await micro();

    expect(field.expandedSignal.value).toBe(true);
    handle();
  });

  it('uses the pointer target when focusout omits its related target', async () => {
    const field = mountCollapsibleField(signal(true));
    const handle = wireCollapsible(field);
    const editor = field.editor()!;
    const suggestions = document.createElement('div');
    suggestions.setAttribute('data-search-field-keep-open', '');
    const option = document.createElement('button');
    suggestions.append(option);
    document.body.append(suggestions);

    editor.focus();
    option.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    editor.dispatchEvent(focusoutEvent(null));
    await micro();

    expect(field.expandedSignal.value).toBe(true);
    option.dispatchEvent(new Event('pointerup', { bubbles: true }));
    await micro();
    handle();
  });

  it('keeps an empty field open when keepOpenOn approves the focus target, else collapses', async () => {
    const field = mountCollapsibleField(signal(true));
    const picker = document.createElement('button');
    document.body.append(picker);
    const handle = wireCollapsible(field, {
      signals: { find: field.expandedSignal },
      keepOpenOn: (node) => node === picker,
    });
    const editor = field.editor()!;

    picker.focus();
    editor.dispatchEvent(focusoutEvent(picker));
    await micro();
    expect(field.expandedSignal.value).toBe(true);

    // A target the predicate rejects still collapses.
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    editor.dispatchEvent(focusoutEvent(outside));
    await micro();
    expect(field.expandedSignal.value).toBe(false);
    handle();
  });
});

/** A field rendered with a leading text run, one atomic chip, and a trailing run. */
function tokenedField(): {
  root: HTMLElement;
  editor: HTMLElement;
  chip: HTMLElement;
  lead: Text;
  tail: Text;
} {
  const root = document.createElement('div');
  root.innerHTML =
    '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
    '<div data-search-field-editor="tickets" contenteditable="true">' +
    '<span data-search-field-text>due </span>' +
    '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false">' +
    '<button type="button">tag:client</button><button type="button" aria-label="Remove">x</button></span>' +
    '<span data-search-field-text> soon</span>' +
    '</div></div>';
  document.body.append(root);
  const editor = root.querySelector<HTMLElement>('[data-search-field-editor]')!;
  const spans = editor.querySelectorAll('[data-search-field-text]');
  return {
    root,
    editor,
    chip: editor.querySelector<HTMLElement>(
      '[data-component="search-field-token"]',
    )!,
    lead: spans[0].firstChild as Text,
    tail: spans[1].firstChild as Text,
  };
}

function keydown(key: string): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
}

describe('wireSearchFields — onEdit callback', () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.getSelection()?.removeAllRanges();
  });

  it('fires onEdit for editor input and ignores disabled fields and non-editor input', () => {
    const { root, editor } = tokenedField();
    const onEdit = vi.fn();
    const handle = wireSearchFields(root, { onEdit });

    const typed = inputEvent('input', 'insertText');
    editor.dispatchEvent(typed);
    // onEdit exposes the originating InputEvent so a caller can read inputType/data.
    expect(onEdit).toHaveBeenCalledWith({
      id: 'tickets',
      editor,
      event: typed,
    });
    expect(onEdit.mock.calls[0][0].event.inputType).toBe('insertText');

    onEdit.mockClear();
    root.querySelector<HTMLElement>(
      '[data-component="search-field"]',
    )!.dataset.disabled = 'true';
    editor.dispatchEvent(inputEvent('input', 'insertText'));
    expect(onEdit).not.toHaveBeenCalled();

    // Input that does not originate in an editor is ignored.
    root.dispatchEvent(inputEvent('input', 'insertText'));
    expect(onEdit).not.toHaveBeenCalled();
    handle();
  });
});

describe('wireSearchFields — opt-in chip keyboard', () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.getSelection()?.removeAllRanges();
  });

  it('is off by default (no keyboard option)', () => {
    const { root, editor, tail } = tokenedField();
    const handle = wireSearchFields(root);

    focusAt(editor, tail, 0);
    const event = keydown('Backspace');
    editor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    handle();
  });

  it('does not enable chip keyboard for an unrelated field when another field has a model', () => {
    const { root, editor, lead } = tokenedField();
    const model = createSearchFieldModel({ rules: [] });
    const handle = wireSearchFields(root, {
      models: { 'other-field': model },
    });

    focusAt(editor, lead, lead.length);
    const deletion = keydown('Delete');
    editor.dispatchEvent(deletion);
    expect(deletion.defaultPrevented).toBe(false);
    const navigation = keydown('ArrowRight');
    editor.dispatchEvent(navigation);
    expect(navigation.defaultPrevented).toBe(false);
    handle();
  });

  it('Backspace removes the token before the caret and Delete the token after', () => {
    const { root, editor, lead, tail } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    // Caret at the start of the trailing run — immediately after the chip.
    focusAt(editor, tail, 0);
    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(true);
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: 'tag:client',
      editor,
      direction: 'backward',
    });

    // Caret at the end of the leading run — immediately before the chip.
    onRemoveToken.mockClear();
    focusAt(editor, lead, lead.length);
    const del = keydown('Delete');
    editor.dispatchEvent(del);
    expect(del.defaultPrevented).toBe(true);
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: 'tag:client',
      editor,
      direction: 'forward',
    });
    handle();
  });

  it('does not remove a chip when a real character separates it from the caret', () => {
    const { root, editor, lead } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    // Caret amid the leading text: Backspace deletes a character, not the chip.
    focusAt(editor, lead, 2);
    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(false);
    expect(onRemoveToken).not.toHaveBeenCalled();
    handle();
  });

  it('does not act on a ranged selection', () => {
    const { root, editor, lead, tail } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    const selection = document.getSelection()!;
    const range = document.createRange();
    range.setStart(lead, 0);
    range.setEnd(tail, 1);
    selection.removeAllRanges();
    selection.addRange(range);
    editor.focus();
    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(false);
    expect(onRemoveToken).not.toHaveBeenCalled();
    handle();
  });

  it('ArrowRight moves the caret past a trailing chip', () => {
    const { root, editor, lead, chip } = tokenedField();
    const handle = wireSearchFields(root, {
      keyboard: { removeAdjacentToken: false },
    });

    focusAt(editor, lead, lead.length);
    const event = keydown('ArrowRight');
    editor.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    // The chip is now behind the caret: everything from the editor start to the
    // caret includes the chip.
    const selection = document.getSelection()!;
    const range = selection.getRangeAt(0);
    const before = document.createRange();
    before.setStart(editor, 0);
    before.setEnd(range.startContainer, range.startOffset);
    expect(
      before
        .cloneContents()
        .querySelector('[data-component="search-field-token"]'),
    ).not.toBeNull();
    expect(chip.dataset.tokenValue).toBe('tag:client');
    handle();
  });

  it('ArrowRight is inert when no chip follows the caret', () => {
    const { root, editor, tail } = tokenedField();
    const handle = wireSearchFields(root, {
      keyboard: { removeAdjacentToken: false },
    });

    focusAt(editor, tail, 1);
    const event = keydown('ArrowRight');
    editor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    handle();
  });

  it('recovers a caret inside the chip only for plain ArrowRight', () => {
    const { root, editor, chip } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });
    const label = chip.querySelector('button')!.firstChild as Text;
    focusAt(editor, label, 2);

    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
        [modifier]: true,
      });
      editor.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }

    for (const key of ['Backspace', 'Delete']) {
      const event = keydown(key);
      editor.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(onRemoveToken).not.toHaveBeenCalled();

    const selection = document.getSelection()!;
    selection.getRangeAt(0).setEnd(label, 4);
    const rangedArrow = keydown('ArrowRight');
    editor.dispatchEvent(rangedArrow);
    expect(rangedArrow.defaultPrevented).toBe(false);

    focusAt(editor, label, 2);
    const plainArrow = keydown('ArrowRight');
    editor.dispatchEvent(plainArrow);
    expect(plainArrow.defaultPrevented).toBe(true);
    expect(selection.anchorNode).toBe(editor);
    expect(selection.anchorOffset).toBe(2);
    handle();
  });

  it('respects per-behavior opt-out within keyboard', () => {
    const { root, editor, tail, lead } = tokenedField();
    const handle = wireSearchFields(root, {
      keyboard: {
        removeAdjacentToken: false,
        moveCaretPastToken: false,
      },
    });

    focusAt(editor, tail, 0);
    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(false);

    focusAt(editor, lead, lead.length);
    const arrow = keydown('ArrowRight');
    editor.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(false);
    handle();
  });

  it('does nothing without a caret range', () => {
    const { root, editor } = tokenedField();
    const handle = wireSearchFields(root, {
      keyboard: true as unknown as SearchFieldKeyboardOptions,
    });
    editor.focus();
    document.getSelection()!.removeAllRanges();

    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(false);
    handle();
  });

  it('finds an adjacent chip when the caret sits directly in the editor between blocks', () => {
    const { root, editor, chip } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    // Caret directly in the editor, just after the chip (child index 2 = trailing run).
    focusAt(editor, editor, 2);
    editor.dispatchEvent(keydown('Backspace'));
    expect(onRemoveToken).toHaveBeenLastCalledWith({
      id: 'tickets',
      value: chip.dataset.tokenValue,
      editor,
      direction: 'backward',
    });

    // Caret at the end of the leading run element (no child at that offset) — the chip is the next block.
    onRemoveToken.mockClear();
    const lead = editor.querySelector('[data-search-field-text]')!;
    focusAt(editor, lead, lead.childNodes.length);
    editor.dispatchEvent(keydown('Delete'));
    expect(onRemoveToken).toHaveBeenLastCalledWith({
      id: 'tickets',
      value: chip.dataset.tokenValue,
      editor,
      direction: 'forward',
    });
    handle();
  });

  it('does nothing when the caret sits past the last block', () => {
    const { root, editor } = tokenedField();
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    focusAt(editor, editor, editor.childNodes.length);
    const del = keydown('Delete');
    editor.dispatchEvent(del);
    expect(del.defaultPrevented).toBe(false);
    expect(onRemoveToken).not.toHaveBeenCalled();
    handle();
  });

  it('skips blank spacer nodes between the caret and the chip', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-search-field-text>due </span>' +
      '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false"><button type="button">tag:client</button></span>' +
      '​' +
      '<span data-search-field-text> soon</span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const tail = editor.querySelectorAll('[data-search-field-text]')[1]
      .firstChild as Text;
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    focusAt(editor, tail, 0);
    editor.dispatchEvent(keydown('Backspace'));
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: 'tag:client',
      editor,
      direction: 'backward',
    });
    handle();
  });

  it('skips a blank text-span child when the caret sits in the editor', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-search-field-text>due </span>' +
      '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false"><button type="button">tag:client</button></span>' +
      '<span data-search-field-text>​</span>' +
      '<span data-search-field-text> soon</span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    // Caret directly in the editor just after the blank span (child index 3 back → the blank span).
    focusAt(editor, editor, 3);
    editor.dispatchEvent(keydown('Backspace'));
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: 'tag:client',
      editor,
      direction: 'backward',
    });
    handle();
  });

  it('skips a blank spacer ahead of the caret for a forward (Delete) removal', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-search-field-text>due </span>' +
      '<span data-search-field-text>​</span>' +
      '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false"><button type="button">tag:client</button></span>' +
      '<span data-search-field-text> soon</span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const lead = editor.querySelector('[data-search-field-text]')!
      .firstChild as Text;
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    // Caret at the end of the leading run; a blank spacer sits before the chip.
    focusAt(editor, lead, lead.length);
    editor.dispatchEvent(keydown('Delete'));
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: 'tag:client',
      editor,
      direction: 'forward',
    });
    handle();
  });

  it('reports an empty value for a chip that carries no token value', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-component="search-field-token" contenteditable="false"><button type="button">chip</button></span>' +
      '<span data-search-field-text> soon</span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const tail = editor.querySelector('[data-search-field-text]')!
      .firstChild as Text;
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    focusAt(editor, tail, 0);
    editor.dispatchEvent(keydown('Backspace'));
    expect(onRemoveToken).toHaveBeenCalledWith({
      id: 'tickets',
      value: '',
      editor,
      direction: 'backward',
    });
    handle();
  });

  it('does not treat a bare text run adjacent to the caret as a chip', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false"><button type="button">tag:client</button></span>' +
      'AND<span data-search-field-text> soon</span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const tail = editor.querySelector('[data-search-field-text]')!
      .firstChild as Text;
    const onRemoveToken = vi.fn();
    const handle = wireSearchFields(root, { keyboard: { onRemoveToken } });

    focusAt(editor, tail, 0);
    const back = keydown('Backspace');
    editor.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(false);
    expect(onRemoveToken).not.toHaveBeenCalled();
    handle();
  });

  it('moves the caret past a chip that ends the editor', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-component="search-field" data-search-field-id="tickets" data-disabled="false">' +
      '<div data-search-field-editor="tickets" contenteditable="true">' +
      '<span data-search-field-text>due </span>' +
      '<span data-component="search-field-token" data-token-value="tag:client" contenteditable="false"><button type="button">tag:client</button></span>' +
      '</div></div>';
    document.body.append(root);
    const editor = root.querySelector<HTMLElement>(
      '[data-search-field-editor]',
    )!;
    const lead = editor.querySelector('[data-search-field-text]')!
      .firstChild as Text;
    const handle = wireSearchFields(root, {
      keyboard: { removeAdjacentToken: false },
    });

    focusAt(editor, lead, lead.length);
    const event = keydown('ArrowRight');
    editor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    handle();
  });
});

describe('wireSearchFields — editDelay (KF-AQ4Z5K)', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
    document.getSelection()?.removeAllRanges();
  });

  function delayed(options: Parameters<typeof wireSearchFields>[1] = {}) {
    vi.useFakeTimers();
    const field = tokenedField();
    const onEdit = vi.fn();
    const handle = wireSearchFields(field.root, {
      onEdit,
      editDelay: 250,
      ...options,
    });
    const type = () => {
      const event = inputEvent('input', 'insertText');
      field.editor.dispatchEvent(event);
      return event;
    };
    return { ...field, onEdit, handle, type };
  }

  it('reports one edit per typing pause, carrying the last input', () => {
    const { onEdit, editor, type, handle } = delayed();
    type();
    type();
    const last = type();
    vi.advanceTimersByTime(249);
    expect(onEdit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith({ id: 'tickets', editor, event: last });
    type();
    vi.advanceTimersByTime(250);
    expect(onEdit).toHaveBeenCalledTimes(2);
    handle();
  });

  it('reports a pending edit before Enter submits and before a token is removed', () => {
    const order: string[] = [];
    const { editor, tail, type, handle } = delayed({
      onEdit: () => order.push('edit'),
      onSubmit: () => order.push('submit'),
      keyboard: { onRemoveToken: () => order.push('remove') },
    });
    type();
    editor.dispatchEvent(keydown('Enter'));
    type();
    focusAt(editor, tail, 0);
    editor.dispatchEvent(keydown('Backspace'));
    expect(order).toEqual(['edit', 'submit', 'edit', 'remove']);
    vi.advanceTimersByTime(1000);
    expect(order).toHaveLength(4);
    handle();
  });

  it('reports on blur and on a click in the field outside its editor', () => {
    const { root, editor, onEdit, type, handle } = delayed();
    const clear = document.createElement('button');
    clear.className = 'kui-search-field__clear';
    root.firstElementChild!.append(clear);
    type();
    editor.click();
    root.click();
    expect(onEdit).not.toHaveBeenCalled();
    editor.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    type();
    clear.click();
    expect(onEdit).toHaveBeenCalledTimes(2);
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    const text = document.createTextNode('x');
    root.append(text);
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onEdit).toHaveBeenCalledTimes(2);
    handle();
  });

  it('reports an edit that removed a token at once', () => {
    const { editor, chip, tail, onEdit, type, handle } = delayed();
    type();
    focusAt(editor, tail, 0);
    editor.dispatchEvent(inputEvent('beforeinput', 'deleteContentBackward'));
    chip.remove();
    editor.dispatchEvent(inputEvent('input', 'deleteContentBackward'));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit.mock.calls[0]?.[0].event.inputType).toBe(
      'deleteContentBackward',
    );
    vi.advanceTimersByTime(1000);
    expect(onEdit).toHaveBeenCalledTimes(1);
    handle();
  });

  it('reports to the replacement editor when a render swapped it', () => {
    const { root, editor, onEdit, type, handle } = delayed();
    type();
    const replacement = editor.cloneNode(true) as HTMLElement;
    editor.replaceWith(replacement);
    vi.advanceTimersByTime(250);
    expect(onEdit.mock.calls[0]?.[0].editor).toBe(replacement);
    replacement.dispatchEvent(inputEvent('input', 'insertText'));
    replacement.remove();
    vi.advanceTimersByTime(250);
    // With no editor left to hand to, the edit reports its own.
    expect(onEdit.mock.calls[1]?.[0].editor).toBe(replacement);
    expect(root.isConnected).toBe(true);
    handle();
  });

  it('flushes on demand and cancels on dispose', () => {
    const { onEdit, type, handle } = delayed();
    type();
    flushSearchFieldEdits(document);
    expect(onEdit).toHaveBeenCalledTimes(1);
    flushSearchFieldEdits(document);
    expect(onEdit).toHaveBeenCalledTimes(1);
    type();
    handle();
    vi.advanceTimersByTime(1000);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
