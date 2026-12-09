import { TextField } from '@kerfjs/ui/text-field';
import {
  flushTextFieldCommits,
  type TextFieldCommitDetail,
  wireTextFields,
} from '@kerfjs/ui/wire-text-fields';
import { mount, signal } from 'kerfjs';

// KF-FBNMEZ: an app that re-renders its whole view on every draft change,
// the shape that made each keystroke wait on a render.
export function start(host: HTMLElement) {
  const draft = signal('');
  const submitted: string[] = [];
  let renders = 0;
  const unmount = mount(host, () => {
    renders++;
    return (
      <form>
        <TextField label="Title" commitDelay={300} value={draft.value} />
        <output>{draft.value}</output>
      </form>
    );
  });
  host.addEventListener('kui-commit', (event) => {
    draft.value = (event as CustomEvent<TextFieldCommitDetail>).detail.value;
  });
  host.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted.push(draft.value);
  });
  const unwire = wireTextFields(host);
  return {
    state: () => ({ draft: draft.value, renders, submitted: [...submitted] }),
    set: (text: string) => {
      draft.value = text;
    },
    flush: () => {
      flushTextFieldCommits(host);
    },
    dispose: () => {
      unwire();
      unmount();
    },
  };
}

Object.assign(window, {
  commitFixture: start(
    document.body.appendChild(document.createElement('main')),
  ),
});
