import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/document.css';
import '@kerfjs/ui/workbench.css';
import '@kerfjs/ui/column-track.css';
import '@kerfjs/ui/list.css';
import '@kerfjs/ui/summary-row.css';
import '@kerfjs/ui/badge.css';
import '@kerfjs/ui/chip.css';

import { Badge } from '@kerfjs/ui/badge';
import { Chip } from '@kerfjs/ui/chip';
import { ColumnTrack } from '@kerfjs/ui/column-track';
import { List } from '@kerfjs/ui/list';
import { SummaryRow } from '@kerfjs/ui/summary-row';
import { wireWorkbench } from '@kerfjs/ui/wire-workbench';
import { Workbench } from '@kerfjs/ui/workbench';
import { mount, raw, signal } from 'kerfjs';

const root = document.querySelector<HTMLElement>('[data-fixture-root]')!;
const size = signal(240);
const refreshed = signal(false);
const count = Number(root.dataset.cardsPerColumn);
const board = (
  <ColumnTrack inset="none" ariaLabel="Release board">
    {['Ready', 'In Progress', 'Review', 'Done'].map((lane) => (
      <List scrollable gap="xs" landmark="region" ariaLabel={lane}>
        {Array.from({ length: count }, (_, index) => (
          <SummaryRow
            presentation="card"
            title={
              <>{`${lane} ${index + 1} Review the application navigation and keyboard focus states`}</>
            }
            trailingMeta="1h"
            metadata={
              <>
                <Badge size="compact">Verification</Badge>
                <Chip size="compact">Browser</Chip>
                <Chip size="compact">Keyboard navigation</Chip>
              </>
            }
          />
        ))}
      </List>
    ))}
  </ColumnTrack>
);

mount(root, () =>
  Workbench({
    id: 'release-board',
    label: 'Release',
    mainLabel: refreshed.value ? 'Updated release work' : 'Release work',
    main: board,
    leftRail: {
      label: 'Topics',
      content: raw('<header style="padding:16px">Release topics</header>'),
      size: size.value,
      resizable: { min: 160, max: 540 },
    },
  }),
);
const dispose = wireWorkbench(root, {
  id: 'release-board',
  panels: { leftRail: { size } },
});
root.addEventListener('fixture-refresh', () => {
  refreshed.value = true;
});
root.addEventListener('fixture-dispose', dispose, { once: true });
