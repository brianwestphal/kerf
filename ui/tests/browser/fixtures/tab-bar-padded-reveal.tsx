import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/tab-bar.css';
import '@kerfjs/ui/tab-bar-item.css';

import { TabBar } from '@kerfjs/ui/tab-bar';
import { TabBarItem } from '@kerfjs/ui/tab-bar-item';
import { wireTabBars } from '@kerfjs/ui/wire-tab-bars';
import { mount, signal } from 'kerfjs';

/**
 * A controlled, content-allocation TabBar without snapTabs whose three wide
 * tabs overflow the host. The spec gives the strip a border and inline
 * padding, then selects tabs at either end and reads the strip's scroll.
 */
const selected = signal('one');
const names = {
  one: 'First terminal session',
  two: 'Second terminal session',
  three: 'Third terminal session',
} as const;

const host = document.querySelector<HTMLElement>('[data-reveal-host]')!;
mount(host, () => (
  <TabBar id="padded-reveal" label="Terminals" allocation="content">
    {Object.entries(names).map(([id, name]) => (
      <TabBarItem id={id} name={name} selected={selected.value === id} />
    ))}
  </TabBar>
));
host.addEventListener('click', (event) => {
  const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]');
  const id = tab?.closest<HTMLElement>('[data-tab-id]')?.dataset.tabId;
  if (id) selected.value = id;
});
wireTabBars(host, { onReorder: () => {} });
