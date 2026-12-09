import { realmOf } from '../../../../shared/dom/realm.js';

const COLUMNS =
  ':scope > .kui-workbench__center > [data-workbench-main] [data-component="column-track"][data-layout="scroll"] > .kui-column-track__columns';

/** Keep the column grids stable while the surrounding viewport follows a rail. */
export function holdWorkbenchColumnWidths(
  workbench: HTMLElement | null,
): (() => void) | undefined {
  if (!workbench) return;
  const view = realmOf(workbench);
  const grids = [...workbench.querySelectorAll<HTMLElement>(COLUMNS)]
    .filter(
      (grid) => grid.closest('[data-component="workbench"]') === workbench,
    )
    .map((grid) => ({ grid, width: view.getComputedStyle(grid).width }));
  // A constant animation holds the used width outside morph-owned attributes.
  // The track itself still scrolls and clips against the live viewport.
  const holds = grids.map(({ grid, width }) => {
    const hold = grid.animate([{ width }, { width }], {
      duration: 0,
      fill: 'both',
    });
    hold.currentTime = 0;
    return hold;
  });
  return () => {
    for (const hold of holds) hold.cancel();
  };
}
