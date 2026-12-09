import {
  readSearchField,
  SearchField,
  type SearchFieldToken,
} from '@kerfjs/ui/search-field';
import { createSearchFieldModel } from '@kerfjs/ui/search-field-model';
import { wireSearchFields } from '@kerfjs/ui/wire-search-fields';
import { batch, mount, signal } from 'kerfjs';

// The "commit typed grammar to a chip" pattern: onEdit turns each
// whitespace-terminated `key:value` into a token and keeps the rest as query.
const query = signal('');
const tokens = signal<SearchFieldToken[]>([]);
const disabled = signal(false);
const root = document.querySelector<HTMLElement>('[data-app]')!;

mount(root, () => (
  <SearchField
    id="commit-search"
    label="Search"
    query={query.value}
    tokens={tokens.value}
    placeholder="Search"
    collapsible
    expanded
    disabled={disabled.value}
  />
));

wireSearchFields(root, {
  collapsible: false,
  onEdit: ({ editor }) => {
    const value = readSearchField(editor, tokens.value);
    const committed = [...value.tokens];
    let rest = value.query;
    for (
      let match = /^(\S+:\S+)\s+/.exec(rest);
      match;
      match = /^(\S+:\S+)\s+/.exec(rest)
    ) {
      committed.push({ value: match[1]!, label: match[1]! });
      rest = rest.slice(match[0].length);
    }
    batch(() => {
      tokens.value = committed;
      query.value = rest;
    });
  },
  keyboard: {
    moveCaretPastToken: true,
    onRemoveToken: ({ value }) => {
      tokens.value = tokens.value.filter((token) => token.value !== value);
    },
  },
});

Object.assign(globalThis, {
  setSearchDisabled: (value: boolean) => {
    disabled.value = value;
  },
  commitState: () => ({
    tokens: tokens.value.map((token) => token.value),
    query: query.value,
  }),
});

const managedRoot = document.querySelector<HTMLElement>('[data-managed-app]')!;
const managed = createSearchFieldModel({ rules: [] });
const collapsed = createSearchFieldModel({ rules: [] });
const expanded = signal(false);
let renders = 0;
mount(managedRoot, () => {
  managedRoot.dataset.renders = String(++renders);
  return (
    <>
      <SearchField
        id="managed"
        label="Managed"
        placeholder="Search tickets"
        model={managed}
      />
      <SearchField
        id="collapsed"
        label="Collapsed"
        placeholder="Search all tickets"
        model={collapsed}
        collapsible
        expanded={expanded.value}
      />
    </>
  );
});
wireSearchFields(managedRoot, {
  models: { managed, collapsed },
  collapsible: { signals: { collapsed: expanded } },
});
