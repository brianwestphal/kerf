import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/document.css';
import '@kerfjs/ui/workbench.css';

import { wireWorkbench } from '@kerfjs/ui/wire-workbench';
import { Workbench } from '@kerfjs/ui/workbench';
import { mount, raw, signal } from 'kerfjs';

const root = document.querySelector<HTMLElement>('[data-fixture-root]')!;
const revision = signal(0);
const restoreControl = raw(
  '<button type="button" style="height:60px">Restore topics</button>',
);
const main = raw(
  '<div data-ticket-list style="box-sizing:border-box;height:100%;overflow:auto;padding-block-end:var(--kui-scroll-clearance-block-end,0px)">' +
    '<div style="display:flex;flex-direction:column;justify-content:space-between;height:980px;padding:12px">' +
    '<p>Tickets</p><button type="button">Last ticket actions</button></div></div>',
);
mount(root, () => (
  <div style="display:flex;flex-direction:column;height:100vh">
    <header>
      <button type="button" data-rerender>
        Refresh tickets
      </button>
    </header>
    <div style="flex:1;min-height:0">
      {Workbench({
        id: 'clearance-app',
        label: 'Tickets',
        mainLabel: `Tickets, revision ${revision.value}`,
        main,
        leftRail: {
          label: 'Topics',
          collapsed: true,
          content: raw('<p>Topics</p>'),
          restoreControl,
        },
      })}
    </div>
  </div>
));
wireWorkbench(root, { id: 'clearance-app', panels: {} });
root.addEventListener('click', (event) => {
  if ((event.target as Element).closest('[data-rerender]')) revision.value += 1;
});
