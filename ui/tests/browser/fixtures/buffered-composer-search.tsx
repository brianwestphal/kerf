import { Button } from '@kerfjs/ui/button';
import { MessageComposer } from '@kerfjs/ui/message-composer';
import { readSearchField, SearchField } from '@kerfjs/ui/search-field';
import {
  flushMessageComposerCommits,
  type MessageComposerCommitDetail,
  wireMessageComposers,
} from '@kerfjs/ui/wire-message-composers';
import {
  flushSearchFieldEdits,
  wireSearchFields,
} from '@kerfjs/ui/wire-search-fields';
import { delegate, mount, signal } from 'kerfjs';

// KF-AQ4Z5K: an app that re-renders its whole view on every draft or query
// change, the shape that made each keystroke wait on a render.
export function start(host: HTMLElement) {
  const draft = signal('');
  const query = signal('');
  const sent: string[] = [];
  const submitted: string[] = [];
  let renders = 0;
  let edits = 0;
  const unmount = mount(host, () => {
    renders++;
    return (
      <div>
        <SearchField id="filter" label="Filter" query={query.value} />
        <output data-query>{query.value}</output>
        <MessageComposer
          submitOnEnter
          commitDelay={300}
          id="composer"
          name="message"
          label="Message"
          value={draft.value}
          trailing={
            <Button
              tone="brand"
              action="send"
              disabled={draft.value.trim() === ''}
            >
              Send
            </Button>
          }
        />
        <output data-draft>{draft.value}</output>
      </div>
    );
  });
  host.addEventListener('kui-commit', (event) => {
    draft.value = (
      event as CustomEvent<MessageComposerCommitDetail>
    ).detail.value;
  });
  const stopSend = delegate(host, 'click', '[data-action="send"]', () => {
    sent.push(draft.value);
    host.querySelector('textarea')!.value = '';
    draft.value = '';
  });
  const stopComposers = wireMessageComposers(host);
  const stopSearch = wireSearchFields(host, {
    collapsible: false,
    editDelay: 300,
    onEdit: ({ editor }) => {
      edits++;
      query.value = readSearchField(editor).query;
    },
    onSubmit: () => submitted.push(query.value),
  });
  return {
    state: () => ({
      draft: draft.value,
      query: query.value,
      renders,
      edits,
      sent: [...sent],
      submitted: [...submitted],
    }),
    flush: () => {
      flushMessageComposerCommits(host);
      flushSearchFieldEdits(host);
    },
    dispose: () => {
      stopSearch();
      stopComposers();
      stopSend();
      unmount();
    },
  };
}

Object.assign(window, {
  bufferedFixture: start(
    document.body.appendChild(document.createElement('main')),
  ),
});
