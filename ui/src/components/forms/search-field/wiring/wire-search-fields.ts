import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
  size,
} from '@floating-ui/dom';
import { delegate, delegateCapture, type Signal, signal } from 'kerfjs';

import {
  cancelPendingCommit,
  flushPendingCommit,
  schedulePendingCommit,
} from '../../../../shared/dom/pending-commit.js';
import { realmOf } from '../../../../shared/dom/realm.js';
import type { SearchFieldModel } from '../model/search-field-model.js';
import { placeSearchFieldCaret, readSearchField } from '../search-field.js';
import { watchSearchFieldResults } from './announce-search-results.js';

export interface SearchFieldSubmit {
  id: string;
  editor: HTMLElement;
}

/**
 * Reported to {@link WireSearchFieldsOptions.onEdit} on every editor input, or
 * with `editDelay` once per typing pause (carrying that burst's last input).
 */
export interface SearchFieldEdit extends SearchFieldSubmit {
  /**
   * The `InputEvent` that mutated the editor — read `event.inputType` / `event.data`
   * to gate commit behavior (e.g. only parse a chip on whitespace-terminated input)
   * without keeping a separate `input` listener.
   */
  event: InputEvent;
}

/** Reported when adjacent-token keyboard deletion asks the app to drop a chip. */
export interface SearchFieldTokenRemoval {
  id: string;
  /** The `data-token-value` of the token the app should remove from its state. */
  value: string;
  editor: HTMLElement;
  /** `'backward'` = the token before the caret (Backspace); `'forward'` = after (Delete). */
  direction: 'backward' | 'forward';
}

/**
 * Opt-in keyboard behavior for the atomic token chips. Off unless `keyboard` is
 * set; each piece defaults on once opted in. The helper never mutates app state:
 * a removal is reported through {@link SearchFieldKeyboardOptions.onRemoveToken}
 * for the caller to apply, while caret movement past a chip is a pure ephemeral
 * mechanic the helper performs itself.
 */
interface SearchFieldKeyboardBaseOptions {
  /**
   * From a collapsed caret with no selection, Backspace removes the token
   * immediately before it and Delete the token immediately after — reported via
   * `onRemoveToken` — instead of deleting a character. Default: true.
   */
  /**
   * ArrowRight moves the caret past a trailing atomic token so text typed next
   * lands after the chip. Default: true.
   */
  moveCaretPastToken?: boolean;
  /** Apply the reported removal to your controlled state, then re-render. */
}

export type SearchFieldKeyboardOptions = SearchFieldKeyboardBaseOptions &
  (
    | {
        removeAdjacentToken?: true;
        /** Apply the reported removal to your controlled state, then re-render. */
        onRemoveToken: (removal: SearchFieldTokenRemoval) => void;
      }
    | { removeAdjacentToken: false; onRemoveToken?: never }
  );

/**
 * Managed collapsible behavior for the iconic SearchField. Every piece is on
 * by default; disable a specific one to own it in the app. Provide `signals` to
 * drive app-owned `expanded` signals per field id instead of helper-created ones.
 */
export interface SearchFieldCollapsibleOptions {
  /** Expand the field and focus its editor when the iconic trigger is activated. Default: true. */
  expandOnActivate?: boolean;
  /** Collapse the field when focus leaves it while it is empty. Default: true. */
  collapseOnEmptyBlur?: boolean;
  /** Collapse an empty field on Escape and restore focus to its trigger. Default: true. */
  collapseOnEscape?: boolean;
  /** Focus the editor on expand/controlled clear and the trigger on Escape-collapse. Default: true. */
  manageFocus?: boolean;
  /**
   * Keep an empty field expanded when focus moves to a caller-owned surface
   * rendered outside the field — a suggestions dropdown, date picker, or help
   * popover shown beside it. Return true for any focus target that must NOT
   * trigger collapse-on-empty-blur. An element carrying `data-search-field-keep-open`
   * (or any node inside one) is always exempt, so this predicate is only needed
   * for surfaces you cannot mark declaratively.
   */
  keepOpenOn?: (target: Node | null) => boolean;
  /** App-owned `expanded` signals keyed by field id; adopted instead of helper-created. */
  signals?: Readonly<Record<string, Signal<boolean>>>;
}

export interface WireSearchFieldsOptions {
  /** Optional automatic grammar/suggestion models, keyed by SearchField id. */
  models?: Readonly<Record<string, SearchFieldModel>>;
  onSubmit?: (submission: SearchFieldSubmit) => void;
  /** Fired on every editor `input`, after the browser mutates it, so a caller can drop its own `input` listener. */
  onEdit?: (edit: SearchFieldEdit) => void;
  /**
   * Coalesce `onEdit`: call it once typing pauses for this many milliseconds,
   * with the burst's last input, instead of on every keystroke. An edit that
   * removes a token still reports at once, and a pending edit reports before
   * Enter submits, before a token is removed, on blur, on a click in the field
   * outside its editor (such as its clear button), and on
   * `flushSearchFieldEdits(root)`. A `models` grammar still turns typed text
   * into chips on every keystroke; only the application's callback waits.
   */
  editDelay?: number;
  /** Managed collapsible transient behavior. `true`/omitted = on with defaults; `false` = fully off. */
  collapsible?: boolean | SearchFieldCollapsibleOptions;
  /** Opt-in atomic-chip keyboard behavior (off by default). */
  keyboard?: false | SearchFieldKeyboardOptions;
}

/**
 * The value returned from {@link wireSearchFields}: call it (or `dispose()`) to
 * tear down. When collapsible behavior is managed, it also exposes the transient
 * `expanded` state per field id so the app can read it in render, hand in its own
 * signal, or drive it imperatively.
 */
export interface SearchFieldsHandle {
  (): void;
  dispose(): void;
  /** The managed `expanded` signal for a field id (adopted or helper-created); undefined when unmanaged. */
  expanded(id: string): Signal<boolean> | undefined;
  /** Expand the field (and, when focus is managed, focus its editor). */
  open(id: string): void;
  /** Collapse the field (and, when focus is managed, restore focus to its trigger). */
  close(id: string): void;
}

interface PendingTokenDeletion {
  id: string;
  offset: number;
  tokenCount: number;
  selectedAll: boolean;
}

function editorFromEvent(
  root: HTMLElement,
  event: Event,
): HTMLElement | undefined {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const editor = target.closest<HTMLElement>('[data-search-field-editor]');
  return editor && root.contains(editor) ? editor : undefined;
}

function caretQueryOffset(editor: HTMLElement): number | undefined {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount === 0) return;
  const selectionRange = selection.getRangeAt(0);
  if (!editor.contains(selectionRange.startContainer)) return;
  const prefixRange = editor.ownerDocument.createRange();
  prefixRange.selectNodeContents(editor);
  prefixRange.setEnd(selectionRange.startContainer, selectionRange.startOffset);
  const prefix = editor.ownerDocument.createElement('div');
  prefix.append(prefixRange.cloneContents());
  return readSearchField(prefix).query.length;
}

function replacementEditor(
  root: HTMLElement,
  id: string,
): HTMLElement | undefined {
  return [
    ...root.querySelectorAll<HTMLElement>('[data-search-field-editor]'),
  ].find((editor) => editor.dataset.searchFieldEditor === id);
}

function editorIsEmpty(editor: HTMLElement): boolean {
  const value = readSearchField(editor);
  return value.query.length === 0 && value.tokens.length === 0;
}

/** Whether the active selection covers all logical text and tokens in the editor. */
function selectionCoversEditor(editor: HTMLElement): boolean {
  // onBeforeInput calls this only after caretQueryOffset verified a live range.
  const selected = editor.ownerDocument.getSelection()!.getRangeAt(0);
  if (selected.collapsed || !editor.contains(selected.commonAncestorContainer))
    return false;
  // Browser select-all ranges are not structurally identical across platforms:
  // some use editor child offsets while others start/end inside the first/last
  // text nodes. Compare the selected logical value instead of DOM boundaries.
  const selectedHost = editor.ownerDocument.createElement('div');
  selectedHost.append(selected.cloneContents());
  const fullValue = readSearchField(editor);
  const selectedValue = readSearchField(selectedHost);
  return (
    selectedValue.query === fullValue.query &&
    selectedValue.tokens.length === fullValue.tokens.length &&
    selectedValue.tokens.every(
      (token, index) => token.value === fullValue.tokens[index]?.value,
    )
  );
}

const TOKEN_SELECTOR = '[data-component="search-field-token"]';
const TEXT_SELECTOR = '[data-search-field-text]';
const stripZwsp = (text: string): string => text.replaceAll('​', '');

/**
 * A `contenteditable` host emptied by select-all + Delete (or Backspace) leaves a
 * bogus `<br>` in every engine: it renders as a stray newline and `readSearchField`
 * reads it back as a space. Strip those line breaks after a delete, and when the field
 * is otherwise empty (no chips, no visible text) restore the canonical empty text span
 * and place the caret in it so typing resumes cleanly. Called only after the browser has
 * applied the delete, so an ordinary partial delete is never touched.
 */
function normalizeEmptiedEditor(
  editor: HTMLElement,
  selectedAll = false,
): void {
  const lineBreaks = editor.querySelectorAll('br');
  if (lineBreaks.length === 0 && !selectedAll) return;
  for (const lineBreak of lineBreaks) lineBreak.remove();
  if (!selectedAll && editor.querySelector(TOKEN_SELECTOR)) return;
  if (!selectedAll && stripZwsp(editor.textContent ?? '') !== '') return;
  const doc = editor.ownerDocument;
  const span = doc.createElement('span');
  span.setAttribute('data-search-field-text', '');
  span.setAttribute('data-empty', 'true');
  editor.replaceChildren(span);
  if (doc.activeElement !== editor) return;
  // The editor is the focused, connected editing host, so a selection exists.
  const selection = doc.getSelection()!;
  const range = doc.createRange();
  range.setStart(span, 0);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** The collapsed, in-editor caret range, or undefined when there is a selection or none. */
function collapsedCaret(editor: HTMLElement): Range | undefined {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  if (!range.collapsed || !editor.contains(range.startContainer)) return;
  return range;
}

/** Reapplying a live selection closes the browser's typing run. */
function closeTypingRun(selection: Selection): void {
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
  selection.removeAllRanges();
  selection.setBaseAndExtent(
    anchorNode!,
    anchorOffset,
    focusNode!,
    focusOffset,
  );
}

/** The direct child of `editor` that contains `node` (or `node` itself), else null. */
function topBlock(editor: HTMLElement, node: Node): Node | null {
  let current: Node = node;
  while (current.parentNode && current.parentNode !== editor)
    current = current.parentNode;
  return current.parentNode === editor ? current : null;
}

/** A text node or text span holding no visible character (only zero-width spacers). */
function isBlankText(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE)
    return stripZwsp((node as CharacterData).data) === '';
  return (
    node instanceof Element &&
    node.matches(TEXT_SELECTOR) &&
    stripZwsp(node.textContent ?? '') === ''
  );
}

/** WebKit can leave line breaks before the empty text span after replacing
 * a full selection. Remove only those after the new caret so they don't count
 * as spaces when the editor value is read.
 */
function normalizeInsertedText(editor: HTMLElement, input: InputEvent): void {
  if (
    input.inputType !== 'insertText' ||
    !input.data ||
    /[\r\n]/.test(input.data)
  )
    return;
  const placeholder = editor.lastChild;
  if (
    !(placeholder instanceof HTMLElement) ||
    !placeholder.matches(`${TEXT_SELECTOR}[data-empty="true"]`) ||
    !isBlankText(placeholder)
  )
    return;
  let lineBreak = placeholder.previousSibling;
  if (lineBreak?.nodeName !== 'BR') return;
  const caret = collapsedCaret(editor);
  if (!caret) return;
  while (lineBreak?.nodeName === 'BR' && caret.comparePoint(lineBreak, 0) > 0) {
    const previous: ChildNode | null = lineBreak.previousSibling;
    lineBreak.remove();
    lineBreak = previous;
  }
}

/** The nearest sibling block on `direction`, skipping blank text spacers. */
function meaningfulSibling(
  block: Node,
  direction: 'backward' | 'forward',
): Node | null {
  let sibling =
    direction === 'backward' ? block.previousSibling : block.nextSibling;
  while (sibling && isBlankText(sibling))
    sibling =
      direction === 'backward' ? sibling.previousSibling : sibling.nextSibling;
  return sibling;
}

/** The node immediately on `direction` of the caret, only when no visible character separates them. */
function caretSideNode(
  editor: HTMLElement,
  range: Range,
  direction: 'backward' | 'forward',
): Node | null {
  const { startContainer: container, startOffset: offset } = range;
  if (container.nodeType === Node.TEXT_NODE) {
    const text = (container as CharacterData).data;
    const side =
      direction === 'backward' ? text.slice(0, offset) : text.slice(offset);
    if (stripZwsp(side).length > 0) return null;
    // An in-editor text node always has a top block (itself or its wrapping span).
    return meaningfulSibling(topBlock(editor, container)!, direction);
  }
  const child = container.childNodes[
    direction === 'backward' ? offset - 1 : offset
  ] as Node | undefined;
  if (child) {
    // `child` is a descendant of the in-editor caret container, so it has a top block.
    const block = topBlock(editor, child)!;
    return isBlankText(child) ? meaningfulSibling(block, direction) : block;
  }
  const block = topBlock(editor, container);
  return block ? meaningfulSibling(block, direction) : null;
}

/** Find the token beside a collapsed caret, optionally recovering from inside a chip. */
function adjacentToken(
  editor: HTMLElement,
  direction: 'backward' | 'forward',
  includeContainingToken = false,
): HTMLElement | undefined {
  const range = collapsedCaret(editor);
  if (!range) return;
  if (includeContainingToken) {
    const block = topBlock(editor, range.startContainer);
    if (block instanceof HTMLElement && block.matches(TOKEN_SELECTOR))
      return block;
  }
  const node = caretSideNode(editor, range, direction);
  if (!node) return;
  const base = node instanceof Element ? node : node.parentElement;
  const chip = base?.closest<HTMLElement>(TOKEN_SELECTOR) ?? null;
  return chip && editor.contains(chip) ? chip : undefined;
}

/** Move the caret to just after an atomic token chip so typed text lands after it.
 *  Only reached after {@link collapsedCaret} already found a live selection, and the
 *  chip is a direct block of the editor. */
function placeCaretAfterToken(editor: HTMLElement, chip: HTMLElement): void {
  const selection = editor.ownerDocument.getSelection()!;
  const range = editor.ownerDocument.createRange();
  range.setStartAfter(topBlock(editor, chip)!);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  editor.focus({ preventScroll: true });
}

/** Synchronize disabled state without replacing the browser-owned editor or tokens. */
function syncSearchFieldDisabled(field: HTMLElement): void {
  const editor = field.querySelector<HTMLElement>(
    ':scope > [data-search-field-editor]',
  );
  if (!editor) return;
  const disabled = field.dataset.disabled === 'true';
  const editable = String(!disabled);
  if (editor.getAttribute('contenteditable') !== editable)
    editor.setAttribute('contenteditable', editable);
  if (disabled) editor.setAttribute('aria-disabled', 'true');
  else editor.removeAttribute('aria-disabled');
  for (const button of editor.querySelectorAll<HTMLButtonElement>(
    `${TOKEN_SELECTOR} > button`,
  ))
    button.disabled = disabled;
  const active = editor.ownerDocument.activeElement;
  if (
    disabled &&
    active instanceof realmOf(editor).HTMLElement &&
    editor.contains(active)
  )
    active.blur();
}

/** Position suggestion popups and synchronize retained editor presentation after renders. */
function watchSearchFieldPresentation(
  root: HTMLElement,
  isDisposed: () => boolean,
) {
  const positionedSuggestions = new Map<HTMLElement, () => void>();

  const syncSuggestions = () => {
    const current = new Set(
      root.querySelectorAll<HTMLElement>('.kui-search-field__suggestions'),
    );
    for (const [popup, stop] of positionedSuggestions) {
      if (current.has(popup)) continue;
      stop();
      positionedSuggestions.delete(popup);
    }
    for (const popup of current) {
      if (positionedSuggestions.has(popup)) continue;
      const field = popup.closest<HTMLElement>(
        '[data-component="search-field"]',
      );
      if (!field) continue;
      let active = true;
      popup.style.position = 'absolute';
      popup.style.insetBlockStart = 'auto';
      popup.style.insetInlineStart = 'auto';
      popup.style.left = '0';
      popup.style.top = '0';
      popup.style.visibility = 'hidden';
      const update = async () => {
        const width = Math.min(
          Math.max(field.getBoundingClientRect().width, 240),
          Math.max(0, field.ownerDocument.defaultView!.innerWidth - 16),
        );
        popup.style.width = `${width}px`;
        const position = await computePosition(field, popup, {
          strategy: 'absolute',
          placement: 'bottom-start',
          middleware: [
            offset(4),
            flip({ padding: 8 }),
            shift({ padding: 8 }),
            size({
              padding: 8,
              apply({ availableHeight }) {
                popup.style.maxHeight = `${Math.max(0, Math.min(240, availableHeight))}px`;
              },
            }),
          ],
        });
        if (!active || isDisposed() || !popup.isConnected) return;
        popup.style.left = `${position.x}px`;
        popup.style.top = `${position.y}px`;
        popup.style.visibility = 'visible';
      };
      const stopAutoUpdate = autoUpdate(field, popup, () => void update(), {
        layoutShift: false,
      });
      positionedSuggestions.set(popup, () => {
        active = false;
        stopAutoUpdate();
        for (const property of [
          'position',
          'inset-block-start',
          'inset-inline-start',
          'left',
          'top',
          'visibility',
          'width',
          'max-height',
        ])
          popup.style.removeProperty(property);
      });
    }
  };
  const suggestionsObserver = new (realmOf(root).MutationObserver)(
    syncSuggestions,
  );
  suggestionsObserver.observe(root, { childList: true, subtree: true });

  // The typed text is DOM-owned, but a host re-render for any other reason
  // (an error message beside the field, say) re-renders the field's
  // placeholder state from the app's query, which may be empty while text is
  // typed. Re-derive it from the live editor whenever a render resets it.
  const fieldObserver = new (realmOf(root).MutationObserver)((records) => {
    for (const record of records) {
      const field = record.target as HTMLElement;
      if (record.attributeName === 'data-disabled') {
        if (field.matches('[data-component="search-field"]'))
          syncSearchFieldDisabled(field);
        continue;
      }
      if (field.dataset.placeholderVisible !== 'true') continue;
      const editor = field.querySelector<HTMLElement>(
        ':scope > .kui-search-field__editor',
      );
      if (
        editor &&
        (editor.querySelector(TOKEN_SELECTOR) ||
          readSearchField(editor).query.length > 0)
      )
        field.dataset.placeholderVisible = 'false';
    }
  });
  fieldObserver.observe(root, {
    attributes: true,
    attributeFilter: ['data-placeholder-visible', 'data-disabled'],
    subtree: true,
  });
  for (const field of root.querySelectorAll<HTMLElement>(
    '[data-component="search-field"][data-disabled]',
  ))
    syncSearchFieldDisabled(field);
  syncSuggestions();
  return () => {
    suggestionsObserver.disconnect();
    fieldObserver.disconnect();
    for (const stop of positionedSuggestions.values()) stop();
    positionedSuggestions.clear();
  };
}

/** Capture, normalize, and restore controlled token deletion around input renders. */
function createDeletionController(
  root: HTMLElement,
  {
    models,
    onEdit,
    editDelay,
    manageFocus,
    setExpanded,
    focusAfterRender,
  }: {
    models: NonNullable<WireSearchFieldsOptions['models']>;
    onEdit: WireSearchFieldsOptions['onEdit'];
    editDelay: number | undefined;
    manageFocus: boolean;
    setExpanded: (id: string, next: boolean) => void;
    focusAfterRender: (
      id: string,
      selector: string,
      guardMovedFocus?: boolean,
    ) => void;
  },
) {
  const view = () => root.ownerDocument.defaultView!;
  const pending = new Map<string, PendingTokenDeletion>();
  const deleting = new Map<string, () => void>();
  const selectAllIntents = new WeakSet<HTMLElement>();
  // editorFromEvent's selector guarantees this data attribute is present.
  const intentId = (editor: HTMLElement): string =>
    editor.dataset.searchFieldEditor!;
  const captureDeletion = (editor: HTMLElement, selectedAll?: boolean) => {
    if (editor.ownerDocument.activeElement !== editor) return;
    const field = editor.closest<HTMLElement>(
      '[data-component="search-field"]',
    );
    const id = field?.dataset.searchFieldId;
    const offset = selectedAll ? 0 : caretQueryOffset(editor);
    if (!id || offset === undefined || field?.dataset.disabled === 'true')
      return;
    pending.set(id, {
      id,
      offset,
      tokenCount: editor.querySelectorAll(
        '[data-component="search-field-token"]',
      ).length,
      selectedAll: selectedAll ?? selectionCoversEditor(editor),
    });
  };
  const onBeforeInput = (event: Event) => {
    const editor = editorFromEvent(root, event);
    if (!editor) return;
    if (editor.parentElement?.dataset.disabled === 'true') {
      event.preventDefault();
      return;
    }
    if ((event as InputEvent).inputType?.startsWith('delete'))
      captureDeletion(editor);
  };
  const restoreDeletion = (
    editor: HTMLElement,
    deletion: {
      id: string;
      /** Query offset for the replacement, or a function of it. */
      offset: number | ((replacement: HTMLElement) => number | undefined);
    },
  ) => {
    deleting.get(deletion.id)?.();
    const stop = () => {
      observer.disconnect();
      view().clearTimeout(timeout);
      deleting.delete(deletion.id);
    };
    const restore = () => {
      const replacement = replacementEditor(root, deletion.id);
      // A native input can drain microtasks between capture and bubble listeners.
      // Wait for the actual replacement, including one rendered by a later listener.
      if (!replacement || replacement === editor) return;
      stop();
      const active = replacement.ownerDocument.activeElement;
      if (
        active !== editor &&
        active !== replacement &&
        active !== replacement.ownerDocument.body
      )
        return;
      placeSearchFieldCaret(
        replacement,
        typeof deletion.offset === 'number'
          ? deletion.offset
          : deletion.offset(replacement),
      );
    };
    const observer = new (realmOf(root).MutationObserver)(restore);
    observer.observe(root, { childList: true, subtree: true });
    // The input task owns synchronous controlled rendering. Expiration only
    // disconnects observation; it cannot move a later selection or steal focus.
    const timeout = view().setTimeout(stop, 0);
    deleting.set(deletion.id, stop);
  };
  // An application that changes tokens while handling this input or key (it
  // commits typed grammar to a chip in onEdit, or applies onRemoveToken)
  // re-renders and replaces the focused editor. Hand focus and caret to the
  // replacement at the same mutation checkpoint, before another key can land
  // on no editor: a caret at the end of the query stays at the end, any other
  // caret keeps its place in the text that remains after the new chip.
  const handOffAppEdit = (editor: HTMLElement, id: string) => {
    if (editor.ownerDocument.activeElement !== editor) return;
    const offset = caretQueryOffset(editor);
    if (offset === undefined) return;
    const before = readSearchField(editor).query.length;
    restoreDeletion(editor, {
      id,
      offset: (replacement) => {
        if (offset >= before) return undefined;
        const after = readSearchField(replacement).query.length;
        return Math.min(after, Math.max(0, offset - (before - after)));
      },
    });
  };
  const onInput = (event: Event) => {
    const editor = editorFromEvent(root, event);
    if (!editor) return;
    const editorId = intentId(editor);
    const input = event as InputEvent;
    const inputType = input.inputType ?? '';
    if (!inputType.startsWith('delete')) selectAllIntents.delete(editor);
    const deletion = pending.get(editorId);
    if (inputType.startsWith('delete'))
      normalizeEmptiedEditor(editor, deletion?.selectedAll);
    else normalizeInsertedText(editor, input);
    const restore =
      deletion &&
      (deletion.selectedAll ||
        editor.querySelectorAll(TOKEN_SELECTOR).length < deletion.tokenCount);
    // Own the replacement before application listeners synchronously render.
    // A populated field can be visually open while its adopted signal is false.
    if (restore) {
      restoreDeletion(editor, deletion);
      if (
        manageFocus &&
        editor.closest<HTMLElement>('[data-component="search-field"]')?.dataset
          .collapsible === 'true'
      )
        setExpanded(editorId, true);
    }
    const field = editor.closest<HTMLElement>(
      '[data-component="search-field"]',
    );
    if (field)
      field.dataset.placeholderVisible = String(
        !editor.querySelector(TOKEN_SELECTOR) &&
          readSearchField(editor).query.length === 0,
      );
    const id = field?.dataset.searchFieldId;
    if (id && field?.dataset.disabled !== 'true') {
      const model = models[id];
      if (model) {
        const before = editor.querySelectorAll(TOKEN_SELECTOR).length;
        const current = readSearchField(editor, model.state.value.tokens);
        const commit =
          (typeof input.data === 'string' && /\s$/.test(input.data)) ||
          (input.inputType === 'insertFromPaste' && /\s$/.test(current.query));
        model.edit(current, commit);
        if (model.state.value.tokens.length > before)
          focusAfterRender(id, '[data-search-field-editor]', true);
      }
      if (onEdit) {
        const handOff = !restore && !model;
        const report = (current: HTMLElement) => {
          if (handOff && !deleting.has(id)) handOffAppEdit(current, id);
          onEdit({ id, editor: current, event: input });
        };
        // KF-AQ4Z5K: with editDelay, text edits wait for a typing pause on the
        // field; an edit that removed a token reports at once, so the app's
        // tokens never lag the editor's.
        if (editDelay === undefined || restore) {
          cancelPendingCommit(field);
          report(editor);
        } else
          schedulePendingCommit(field, editDelay, () => {
            report(
              editor.isConnected
                ? editor
                : (replacementEditor(root, id) ?? editor),
            );
          });
      }
    }
    pending.delete(editorId);
  };
  const onPaste = (event: ClipboardEvent) => {
    // TagField can compose this wiring on a root the app already wired.
    if (event.defaultPrevented) return;
    const editor = editorFromEvent(root, event);
    if (!editor || editor.getAttribute('contenteditable') !== 'true') return;
    event.preventDefault();
    if (editor.parentElement?.dataset.disabled === 'true') return;
    const text = event.clipboardData
      ?.getData('text/plain')
      .replace(/\r\n?|\n/g, ' ');
    if (!text) return;
    const document = editor.ownerDocument;
    const selection = document.getSelection();
    if (!selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;
    // Keep the native edit in Undo history, apart from typing on either side.
    if (document.activeElement === editor && document.execCommand) {
      closeTypingRun(selection);
      if (document.execCommand('insertText', false, text)) {
        if (document.activeElement === editor && collapsedCaret(editor))
          closeTypingRun(selection);
        return;
      }
    }
    range.deleteContents();
    const inserted = document.createTextNode(text);
    range.insertNode(inserted);
    range.setStartAfter(inserted);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    editor.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        data: text,
        inputType: 'insertFromPaste',
      }),
    );
  };
  root.addEventListener('beforeinput', onBeforeInput, true);
  root.addEventListener('input', onInput, true);
  root.addEventListener('paste', onPaste, true);

  const clearSelectAllIntent = (event: Event) => {
    const editor = editorFromEvent(root, event);
    if (editor) selectAllIntents.delete(editor);
  };
  const trackSelectAllIntent = (event: Event) => {
    const keyboardEvent = event as KeyboardEvent;
    const editor = editorFromEvent(root, event);
    if (!editor || keyboardEvent.isComposing) return;
    const fullDeletionInputType =
      keyboardEvent.key === 'Backspace'
        ? 'deleteContentBackward'
        : keyboardEvent.key === 'Delete'
          ? 'deleteContentForward'
          : undefined;
    if (
      keyboardEvent.key.toLowerCase() === 'a' &&
      (keyboardEvent.ctrlKey || keyboardEvent.metaKey) &&
      !keyboardEvent.altKey &&
      !keyboardEvent.shiftKey
    ) {
      // Capture this before target/bubble handlers can stop propagation.
      selectAllIntents.add(editor);
      return;
    }
    if (fullDeletionInputType && selectAllIntents.delete(editor)) {
      if (editor.parentElement?.dataset.disabled === 'true') return;
      // Native mixed-contenteditable deletion is not reliable: Linux engines
      // can leave contenteditable=false chips behind, and a controlled render
      // then restores them from application state. The preceding shortcut is
      // an unambiguous full-delete request, so own that transition and publish
      // the same bubbling input contract the native edit would have produced.
      keyboardEvent.preventDefault();
      captureDeletion(editor, true);
      normalizeEmptiedEditor(editor, true);
      editor.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          inputType: fullDeletionInputType,
        }),
      );
      return;
    }
    // Any intervening keyboard action consumes the shortcut intent. Printable
    // replacement typing clears it here before the browser's input event; the
    // input listener also covers paste, drop, and other non-keyboard edits.
    if (!fullDeletionInputType) selectAllIntents.delete(editor);
  };
  root.addEventListener('keydown', trackSelectAllIntent, true);
  root.addEventListener('pointerdown', clearSelectAllIntent, true);
  root.addEventListener('focusout', clearSelectAllIntent, true);
  return {
    deleting,
    restoreDeletion,
    dispose: () => {
      pending.clear();
      for (const stop of deleting.values()) stop();
      root.removeEventListener('beforeinput', onBeforeInput, true);
      root.removeEventListener('input', onInput, true);
      root.removeEventListener('paste', onPaste, true);
      root.removeEventListener('keydown', trackSelectAllIntent, true);
      root.removeEventListener('pointerdown', clearSelectAllIntent, true);
      root.removeEventListener('focusout', clearSelectAllIntent, true);
    },
  };
}

/** Restore focus after controlled renders and retain clear-button focus state. */
function createFocusController(
  root: HTMLElement,
  setExpanded: (id: string, next: boolean) => void,
  manageFocus: boolean,
  isDisposed: () => boolean,
) {
  const view = () => root.ownerDocument.defaultView!;
  const focusing = new Map<string, () => void>();
  const focusAfterRender = (
    id: string,
    selector: string,
    guardMovedFocus = false,
  ) => {
    focusing.get(id)?.();
    let frame: number | undefined;
    const stop = () => {
      observer.disconnect();
      if (frame !== undefined) view().cancelAnimationFrame(frame);
      if (focusing.get(id) === stop) focusing.delete(id);
    };
    const restore = () => {
      if (isDisposed()) return stop();
      const field = root.querySelector<HTMLElement>(
        `[data-component="search-field"][data-search-field-id="${CSS.escape(id)}"]`,
      );
      const target = field?.querySelector<HTMLElement>(selector);
      if (!field || !target) return;
      const editor = target.matches('[data-search-field-editor]');
      if (field.dataset.expanded === (editor ? 'false' : 'true')) return;
      const active = field.ownerDocument.activeElement;
      // A later focus move to another control wins. The original editor may
      // have been replaced, leaving body active; controls of this field are
      // still part of the same interaction.
      if (
        guardMovedFocus &&
        active !== field.ownerDocument.body &&
        active !== target &&
        !field.contains(active)
      )
        return stop();
      stop();
      if (editor) placeSearchFieldCaret(target);
      else target.focus();
    };
    const observer = new (realmOf(root).MutationObserver)(restore);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributeFilter: ['data-expanded'],
    });
    focusing.set(id, stop);
    view().queueMicrotask(restore);
    // A collapsed field may reveal its editor in the next render frame.
    // The microtask/mutation path runs first; this bounded fallback keeps
    // opening reliable without reclaiming focus a user moved elsewhere.
    frame = view().requestAnimationFrame(() => {
      frame = undefined;
      restore();
      stop();
    });
  };
  const openField = (id: string) => {
    setExpanded(id, true);
    if (manageFocus) focusAfterRender(id, '[data-search-field-editor]');
  };
  const closeField = (id: string) => {
    setExpanded(id, false);
    if (manageFocus) focusAfterRender(id, '.kui-search-field__expand');
  };

  const clearing = new Map<string, () => void>();
  /** Whether a search field held focus when its ✕ was pressed. */
  const focusAtClearPress = new WeakMap<Element, boolean>();
  return {
    focusAfterRender,
    openField,
    closeField,
    clearing,
    focusAtClearPress,
    dispose: () => {
      for (const stop of focusing.values()) stop();
    },
  };
}

/** Defer empty-field blur collapse through pointer activation and click dispatch. */
function createCollapseController(
  root: HTMLElement,
  {
    enabled,
    keepOpenOn,
    clearing,
    deleting,
    manageFocus,
    setExpanded,
    isDisposed,
  }: {
    enabled: boolean;
    keepOpenOn: SearchFieldCollapsibleOptions['keepOpenOn'];
    clearing: ReadonlyMap<string, () => void>;
    deleting: ReadonlyMap<string, () => void>;
    manageFocus: boolean;
    setExpanded: (id: string, next: boolean) => void;
    isDisposed: () => boolean;
  },
) {
  const view = () => root.ownerDocument.defaultView!;
  let pointerActivationTarget: Element | null = null;
  const pendingPointerBlurCollapses = new Map<string, () => void>();
  let pointerReleaseTimer: number | undefined;
  /** True when focus moving to `element` should keep an empty field expanded. */
  const isExemptTarget = (element: Element | null): boolean => {
    if (!element) return false;
    if (element.closest('[data-search-field-keep-open]')) return true;
    return keepOpenOn ? keepOpenOn(element) : false;
  };

  // WebKit can report `focusout.relatedTarget === null` while a pointer is
  // moving focus into a sibling button. Preserve the actual activation target
  // across that focus transition so a keep-open surface cannot be collapsed
  // (and removed) between pointerdown and click.
  const trackPointerActivation = (event: Event) => {
    if (pointerReleaseTimer !== undefined)
      view().clearTimeout(pointerReleaseTimer);
    pointerReleaseTimer = undefined;
    pointerActivationTarget =
      event.target instanceof Element ? event.target : null;
  };
  const flushPointerBlurCollapses = () => {
    if (pointerReleaseTimer !== undefined)
      view().clearTimeout(pointerReleaseTimer);
    pointerReleaseTimer = undefined;
    for (const collapse of pendingPointerBlurCollapses.values()) collapse();
    pendingPointerBlurCollapses.clear();
  };
  // The click has reached the window, the end of its propagation path, so
  // every app handler has run: collapse in the same task as the click's own
  // render, so the browser pays one style recalc and layout for both.
  const flushAfterClickDispatch = () => {
    view().queueMicrotask(flushPointerBlurCollapses);
  };
  const flushAfterPointerClick = () => {
    if (pendingPointerBlurCollapses.size === 0) return;
    if (pointerReleaseTimer !== undefined)
      view().clearTimeout(pointerReleaseTimer);
    // A pointerup can have no click (drag/cancel); a click can run app handlers
    // after capture. A task after either event preserves the pressed target.
    pointerReleaseTimer = view().setTimeout(flushPointerBlurCollapses, 0);
  };
  const clearPointerActivation = () => {
    pointerActivationTarget = null;
  };
  const clearPointerActivationAfterDefault = () => {
    view().queueMicrotask(clearPointerActivation);
    flushAfterPointerClick();
  };
  const clearPointerActivationAfterClick = () => {
    clearPointerActivation();
    flushAfterPointerClick();
    // The task above stays the fallback for a click whose propagation stops
    // before the window, or that is dispatched outside the document.
    if (pendingPointerBlurCollapses.size > 0)
      view().addEventListener('click', flushAfterClickDispatch, {
        once: true,
      });
  };
  const cancelPointerActivation = () => {
    clearPointerActivation();
    flushAfterPointerClick();
  };

  const install = (disposers: Array<() => void>) => {
    if (enabled) {
      root.ownerDocument.addEventListener(
        'pointerdown',
        trackPointerActivation,
        true,
      );
      root.ownerDocument.addEventListener(
        'pointerup',
        clearPointerActivationAfterDefault,
        true,
      );
      root.ownerDocument.addEventListener(
        'pointercancel',
        cancelPointerActivation,
        true,
      );
      root.ownerDocument.addEventListener(
        'click',
        clearPointerActivationAfterClick,
        true,
      );
      disposers.push(
        () =>
          root.ownerDocument.removeEventListener(
            'pointerdown',
            trackPointerActivation,
            true,
          ),
        () =>
          root.ownerDocument.removeEventListener(
            'pointerup',
            clearPointerActivationAfterDefault,
            true,
          ),
        () =>
          root.ownerDocument.removeEventListener(
            'pointercancel',
            cancelPointerActivation,
            true,
          ),
        () =>
          root.ownerDocument.removeEventListener(
            'click',
            clearPointerActivationAfterClick,
            true,
          ),
      );
      // Pressing an in-field control (clear, trailing, token, or the trigger) must not
      // blur the editor — otherwise the transient blur would collapse the field before
      // the control's own handler runs. Keeping focus also keeps the click firing.
      disposers.push(
        delegate(
          root,
          'mousedown',
          '[data-component="search-field"][data-collapsible="true"] button',
          (event) => {
            event.preventDefault();
          },
        ),
      );
      disposers.push(
        delegate(
          root,
          'focusout',
          '[data-search-field-editor]',
          (event, element) => {
            const editor = element as HTMLElement;
            const field = editor.closest<HTMLElement>(
              '[data-component="search-field"]',
            );
            const id = field?.dataset.searchFieldId;
            if (
              !id ||
              field?.dataset.collapsible !== 'true' ||
              field.dataset.disabled === 'true'
            )
              return;
            const relatedTarget = (event as FocusEvent).relatedTarget;
            const next =
              relatedTarget instanceof Element
                ? relatedTarget
                : pointerActivationTarget;
            if (
              !next &&
              (clearing.has(id) || (manageFocus && deleting.has(id)))
            )
              return;
            if (next instanceof Node && field.contains(next)) return;
            if (isExemptTarget(next instanceof Element ? next : null)) return;
            if (!editorIsEmpty(editor)) return;
            const collapseIfStillEmptyAndBlurred = () => {
              if (isDisposed() || !editorIsEmpty(editor)) return;
              const active = field.ownerDocument.activeElement;
              if (!field.contains(active) && !isExemptTarget(active))
                setExpanded(id, false);
            };
            if (pointerActivationTarget)
              pendingPointerBlurCollapses.set(
                id,
                collapseIfStillEmptyAndBlurred,
              );
            else view().queueMicrotask(collapseIfStillEmptyAndBlurred);
          },
        ),
      );
    }
  };
  return {
    install,
    dispose: () => {
      if (pointerReleaseTimer !== undefined)
        view().clearTimeout(pointerReleaseTimer);
      view().removeEventListener('click', flushAfterClickDispatch);
      pendingPointerBlurCollapses.clear();
    },
  };
}

const FIELD_SELECTOR = '[data-component="search-field"]';

/**
 * Report every pending `editDelay` edit of a SearchField below root now, as
 * if typing had paused. Call it before reading state the edits feed.
 */
export function flushSearchFieldEdits(root: HTMLElement | Document): void {
  for (const field of root.querySelectorAll(FIELD_SELECTOR))
    flushPendingCommit(field);
}

/**
 * Wire every SearchField under `root`: submit on Enter, preserve the caret across
 * controlled token deletion, and (by default) manage the collapsible field's transient
 * expand/collapse/focus. Returns a {@link SearchFieldsHandle} — a disposer that also
 * exposes the managed `expanded` state per field id.
 */
export function wireSearchFields(
  root: HTMLElement,
  {
    models = {},
    onSubmit,
    onEdit,
    editDelay,
    collapsible = true,
    keyboard = false,
  }: WireSearchFieldsOptions = {},
): SearchFieldsHandle {
  const managed = collapsible !== false;
  const config = typeof collapsible === 'object' ? collapsible : {};
  const expandOnActivate = managed && (config.expandOnActivate ?? true);
  const collapseOnEmptyBlur = managed && (config.collapseOnEmptyBlur ?? true);
  const collapseOnEscape = managed && (config.collapseOnEscape ?? true);
  const manageFocus = managed && (config.manageFocus ?? true);
  const keepOpenOn = config.keepOpenOn;
  const keyboardOn = keyboard !== false || Object.keys(models).length > 0;
  const keyboardConfig = typeof keyboard === 'object' ? keyboard : undefined;
  const removeAdjacentToken =
    keyboardOn && (keyboardConfig?.removeAdjacentToken ?? true);
  const moveCaretPastToken =
    keyboardOn && (keyboardConfig?.moveCaretPastToken ?? true);
  const onRemoveToken = keyboardConfig?.onRemoveToken;
  const adopted = config.signals ?? {};
  const created = new Map<string, Signal<boolean>>();
  let disposed = false;
  const stopPresentation = watchSearchFieldPresentation(root, () => disposed);
  const stopResults = watchSearchFieldResults(root);

  const signalFor = (id: string): Signal<boolean> => {
    const own = adopted[id];
    if (own) return own;
    let field = created.get(id);
    if (!field) {
      field = signal(false);
      created.set(id, field);
    }
    return field;
  };
  const setExpanded = (id: string, next: boolean) => {
    const state = signalFor(id);
    if (state.value !== next) state.value = next;
  };
  const view = () => root.ownerDocument.defaultView!;
  const focus = createFocusController(
    root,
    setExpanded,
    manageFocus,
    () => disposed,
  );
  const {
    focusAfterRender,
    openField,
    closeField,
    clearing,
    focusAtClearPress,
  } = focus;
  const deletion = createDeletionController(root, {
    models,
    onEdit,
    editDelay,
    manageFocus,
    setExpanded,
    focusAfterRender,
  });
  const { deleting, restoreDeletion } = deletion;

  const disposers: Array<() => void> = [deletion.dispose];

  if (editDelay !== undefined) {
    // Capture phase, so the application's own blur and click handlers (its
    // clear button, a token's remove button) see the pending edit first.
    const onFocusOut = (event: Event) => {
      const field = editorFromEvent(root, event)?.closest(FIELD_SELECTOR);
      if (field) flushPendingCommit(field);
    };
    const onClick = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest('[data-search-field-editor]')) return;
      const field = event.target.closest(FIELD_SELECTOR);
      if (field && root.contains(field)) flushPendingCommit(field);
    };
    root.addEventListener('focusout', onFocusOut, true);
    root.addEventListener('click', onClick, true);
    disposers.push(() => {
      root.removeEventListener('focusout', onFocusOut, true);
      root.removeEventListener('click', onClick, true);
      for (const field of root.querySelectorAll(FIELD_SELECTOR))
        cancelPendingCommit(field);
    });
  }

  disposers.push(
    delegate(
      root,
      'click',
      '[data-search-field-form-label]',
      (_event, label) => {
        const field = label.parentElement?.querySelector<HTMLElement>(
          '[data-component="search-field"]',
        );
        if (
          field?.dataset.disabled === 'true' ||
          field?.dataset.expanded === 'false'
        )
          return;
        field
          ?.querySelector<HTMLElement>('[data-search-field-editor]')
          ?.focus();
      },
    ),
  );

  disposers.push(
    delegate(
      root,
      'keydown',
      '[data-search-field-editor]',
      (event, element) => {
        const keyboardEvent = event as KeyboardEvent;
        const editor = element as HTMLElement;
        if (keyboardEvent.isComposing) return;
        const field = editor.closest<HTMLElement>(
          '[data-component="search-field"]',
        );
        const id = field?.dataset.searchFieldId;
        if (!id || field?.dataset.disabled === 'true') return;
        // A TagField's editor is a SearchField whose keys `wireTagFields`
        // owns (adding, removing, and moving between tags), so the token
        // keyboard behavior here leaves it alone.
        const keyboardForField =
          !editor.closest('[data-component="tag-field"]') &&
          (keyboard !== false || Boolean(models[id]));
        if (keyboardEvent.key === 'Enter') {
          keyboardEvent.preventDefault();
          flushPendingCommit(field);
          const model = models[id];
          if (model)
            model.submit(readSearchField(editor, model.state.value.tokens));
          onSubmit?.({ id, editor });
          return;
        }
        if (models[id] && keyboardEvent.key === 'ArrowDown') {
          const first = field.querySelector<HTMLButtonElement>(
            '[data-search-field-suggestion]',
          );
          if (first) {
            keyboardEvent.preventDefault();
            first.focus();
            return;
          }
        }
        if (models[id] && keyboardEvent.key === 'Escape') models[id].dismiss();
        if (
          keyboardForField &&
          removeAdjacentToken &&
          (keyboardEvent.key === 'Backspace' || keyboardEvent.key === 'Delete')
        ) {
          const direction =
            keyboardEvent.key === 'Backspace' ? 'backward' : 'forward';
          const chip = adjacentToken(editor, direction);
          if (chip) {
            keyboardEvent.preventDefault();
            const removal: SearchFieldTokenRemoval = {
              id,
              value: chip.dataset.tokenValue ?? '',
              editor,
              direction,
            };
            flushPendingCommit(field);
            const offset = caretQueryOffset(editor);
            if (offset !== undefined) restoreDeletion(editor, { id, offset });
            models[id]?.remove(removal.value);
            onRemoveToken?.(removal);
            return;
          }
        }
        if (
          keyboardForField &&
          moveCaretPastToken &&
          keyboardEvent.key === 'ArrowRight'
        ) {
          const unmodified =
            !keyboardEvent.altKey &&
            !keyboardEvent.ctrlKey &&
            !keyboardEvent.metaKey &&
            !keyboardEvent.shiftKey;
          const chip = adjacentToken(editor, 'forward', unmodified);
          if (chip) {
            keyboardEvent.preventDefault();
            placeCaretAfterToken(editor, chip);
            return;
          }
        }
        if (
          collapseOnEscape &&
          keyboardEvent.key === 'Escape' &&
          field?.dataset.collapsible === 'true' &&
          editorIsEmpty(editor)
        ) {
          keyboardEvent.preventDefault();
          closeField(id);
        }
      },
    ),
  );

  if (Object.keys(models).length > 0) {
    disposers.push(
      delegate(
        root,
        'keydown',
        '[data-search-field-suggestion]',
        (event, element) => {
          const keyboard = event as KeyboardEvent;
          const button = element as HTMLButtonElement;
          const buttons = [
            ...button.parentElement!.querySelectorAll<HTMLButtonElement>(
              '[data-search-field-suggestion]',
            ),
          ];
          const index = buttons.indexOf(button);
          if (keyboard.key === 'Escape') {
            keyboard.preventDefault();
            button
              .closest<HTMLElement>('[data-component="search-field"]')
              ?.querySelector<HTMLElement>('[data-search-field-editor]')
              ?.focus();
          } else if (
            keyboard.key === 'ArrowDown' ||
            keyboard.key === 'ArrowUp'
          ) {
            keyboard.preventDefault();
            buttons[
              (index +
                (keyboard.key === 'ArrowDown' ? 1 : buttons.length - 1)) %
                buttons.length
            ]?.focus();
          }
        },
      ),
      delegate(
        root,
        'click',
        '[data-search-field-suggestion]',
        (_event, element) => {
          const field = element.closest<HTMLElement>(
            '[data-component="search-field"]',
          );
          const id = field?.dataset.searchFieldId;
          const value = (element as HTMLElement).dataset.searchFieldSuggestion;
          if (!id || !value || field?.dataset.disabled === 'true') return;
          models[id]?.choose(value);
          focusAfterRender(id, '[data-search-field-editor]', true);
        },
      ),
      delegate(
        root,
        'click',
        '.kui-search-field__token-edit',
        (_event, element) => {
          const field = element.closest<HTMLElement>(
            '[data-component="search-field"]',
          );
          const id = field?.dataset.searchFieldId;
          const value = (element as HTMLElement).dataset.tokenValue;
          if (
            !id ||
            !value ||
            field?.dataset.disabled === 'true' ||
            !models[id]
          )
            return;
          models[id].expandToken(value);
          focusAfterRender(id, '[data-search-field-editor]', true);
        },
      ),
      delegate(
        root,
        'click',
        '.kui-search-field__token-remove',
        (_event, element) => {
          const field = element.closest<HTMLElement>(
            '[data-component="search-field"]',
          );
          const id = field?.dataset.searchFieldId;
          const value = (element as HTMLElement).dataset.tokenValue;
          if (id && value && field?.dataset.disabled !== 'true')
            models[id]?.remove(value);
        },
      ),
      delegate(root, 'click', '.kui-search-field__clear', (_event, element) => {
        const field = element.closest<HTMLElement>(
          '[data-component="search-field"]',
        );
        const id = field?.dataset.searchFieldId;
        if (id && field?.dataset.disabled !== 'true') models[id]?.clear();
      }),
    );
  }

  if (expandOnActivate) {
    disposers.push(
      delegate(
        root,
        'click',
        '.kui-search-field__expand',
        (_event, element) => {
          // The selector guarantees a collapsible field ancestor; only skip a disabled one.
          const field = (element as HTMLElement).closest<HTMLElement>(
            '[data-component="search-field"]',
          );
          const id = field?.dataset.searchFieldId;
          if (id && field?.dataset.disabled !== 'true') openField(id);
        },
      ),
    );
  }

  if (manageFocus) {
    disposers.push(
      () => {
        for (const stop of clearing.values()) stop();
      },
      delegateCapture(
        root,
        'pointerdown',
        '.kui-search-field__clear',
        (_event, element) => {
          const field = element.closest('[data-component="search-field"]');
          focusAtClearPress.set(
            element,
            !!field?.contains(root.ownerDocument.activeElement),
          );
        },
      ),
      delegateCapture(
        root,
        'click',
        '.kui-search-field__clear',
        (_event, element) => {
          const field = element.closest<HTMLElement>(
            '[data-component="search-field"]',
          );
          const id = field?.dataset.searchFieldId;
          if (
            !id ||
            (field.dataset.collapsible !== 'true' && !models[id]) ||
            field.dataset.disabled === 'true'
          )
            return;
          const editor = replacementEditor(root, id);
          clearing.get(id)?.();
          // Whether the field held focus when ✕ was pressed. A pointer press
          // is recorded at pointerdown, before WebKit drops focus to the body
          // for a button it does not focus; keyboard activation focuses ✕
          // itself. When focus was outside the field, the clear must not pull
          // focus or the caret in: an emptied collapsible field collapses
          // instead, as it would on blur.
          const pressed = focusAtClearPress.get(element);
          focusAtClearPress.delete(element);
          const focusedBefore =
            pressed ?? field.contains(root.ownerDocument.activeElement);
          const collapseIfEmpty = () => {
            const current = replacementEditor(root, id);
            if (
              field.dataset.collapsible === 'true' &&
              current &&
              editorIsEmpty(current)
            )
              setExpanded(id, false);
          };
          const stop = () => {
            observer.disconnect();
            view().clearTimeout(timeout);
            clearing.delete(id);
          };
          const ownsFocus = (replacement: HTMLElement) => {
            const active = root.ownerDocument.activeElement;
            return (
              active === editor ||
              active === element ||
              active === replacement ||
              active === root.ownerDocument.body
            );
          };
          const observer = new (realmOf(root).MutationObserver)(() => {
            const replacement = replacementEditor(root, id);
            if (!replacement || replacement === editor) return;
            stop();
            if (!focusedBefore) collapseIfEmpty();
            else if (ownsFocus(replacement)) placeSearchFieldCaret(replacement);
          });
          // Native clicks can drain microtasks between capture and bubble listeners.
          // Observe the actual controlled replacement before the app clears; a frame
          // is too late because the next shortcut-letter input may reach the page.
          observer.observe(root, { childList: true, subtree: true });
          const timeout = view().setTimeout(() => {
            stop();
            // A clear that re-rendered in place (no replacement editor).
            if (!focusedBefore) collapseIfEmpty();
          }, 0);
          clearing.set(id, stop);
          if (!focusedBefore) return;
          if (field.dataset.collapsible === 'true') setExpanded(id, true);
          const current = replacementEditor(root, id);
          // Keyboard activation may start on the clear button. Own the current
          // editor now, and its replacement at the mutation checkpoint. Expiration
          // only disconnects observation; it never moves a later caret or focus.
          if (current && ownsFocus(current)) placeSearchFieldCaret(current);
        },
      ),
    );
  }

  const collapse = createCollapseController(root, {
    enabled: collapseOnEmptyBlur,
    keepOpenOn,
    clearing,
    deleting,
    manageFocus,
    setExpanded,
    isDisposed: () => disposed,
  });
  collapse.install(disposers);

  const dispose = () => {
    disposed = true;
    collapse.dispose();
    stopPresentation();
    stopResults();
    focus.dispose();
    for (const stop of disposers.splice(0)) stop();
  };
  const handle = (() => dispose()) as SearchFieldsHandle;
  handle.dispose = dispose;
  handle.expanded = (id) => (managed ? signalFor(id) : undefined);
  handle.open = (id) => {
    if (managed && !disposed) openField(id);
  };
  handle.close = (id) => {
    if (managed && !disposed) closeField(id);
  };
  return handle;
}
