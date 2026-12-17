import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/select.css';

import { Select, type SelectCommandDetail } from '@kerfjs/ui/select';
import { selectElementsRegistered } from '@kerfjs/ui/select/register';
import { mount, signal } from 'kerfjs';
import { prompt } from 'kerfjs/overlay';
import { Plus } from 'lucide';

/**
 * A controlled single Select in a form whose "New milestone…" command opens
 * the application's own creation dialog (a kerfjs/overlay prompt). Only a
 * saved name adds a choice and selects it; a cancelled dialog keeps the
 * previous value. Synthetic values only.
 */
document.documentElement.dataset.registered = String(selectElementsRegistered);

const choices = signal([
  { value: 'm-1', label: 'Milestone one' },
  { value: 'm-2', label: 'Milestone two' },
]);
const value = signal('m-1');
const log: string[] = [];
Object.assign(window, { selectCommandLog: log });

const host = document.createElement('div');
document.body.append(host);
mount(host, () => (
  <form data-command-form style="padding: 24px; width: 320px">
    <Select
      name="milestone"
      label="Milestone"
      value={value.value}
      choices={choices.value}
      commands={[
        { command: 'new-milestone', label: 'New milestone…', icon: Plus },
      ]}
    />
    <button type="button" data-after>
      After
    </button>
  </form>
));

host.addEventListener('change', (event) => {
  const root = event.target as HTMLElement & { value: string };
  log.push(`change:${root.value}`);
  value.value = root.value;
});
host.addEventListener('input', () => log.push('input'));
host.addEventListener('kui-select-command', (event) => {
  const { command } = (event as CustomEvent<SelectCommandDetail>).detail;
  log.push(`command:${command}`);
  void prompt('Name the new milestone', {
    title: 'New milestone',
    okText: 'Create',
  }).then((name) => {
    log.push(`dialog:${name ?? 'cancel'}`);
    if (!name) return;
    const id = `m-${String(choices.value.length + 1)}`;
    choices.value = [...choices.value, { value: id, label: name }];
    value.value = id;
  });
});
