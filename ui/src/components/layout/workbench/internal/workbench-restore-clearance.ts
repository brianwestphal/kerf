import { realmOf } from '../../../../shared/dom/realm.js';

const MAIN = ':scope > .kui-workbench__center > [data-workbench-main]';
const CORNERS =
  ':scope > .kui-workbench__restore, :scope > .kui-workbench__center > .kui-workbench__restore';
const PROPERTY = '--_kui-workbench-restore-block-end';

function blockEndOverlap(
  region: DOMRect,
  corner: DOMRect,
  writingMode: string,
): number {
  if (
    Math.min(region.right, corner.right) <=
      Math.max(region.left, corner.left) ||
    Math.min(region.bottom, corner.bottom) <= Math.max(region.top, corner.top)
  )
    return 0;
  if (writingMode.endsWith('-rl')) return corner.right - region.left;
  if (writingMode.endsWith('-lr')) return region.right - corner.left;
  return region.bottom - corner.top;
}

/** Publish the space that this Workbench's restore controls cover in its main region. */
export function wireWorkbenchRestoreClearance(
  root: HTMLElement,
  findWorkbench: () => HTMLElement | null,
): () => void {
  const view = realmOf(root);
  let workbench: HTMLElement | null = null;
  let main: HTMLElement | null = null;
  let published = '';
  let frame: number | undefined;
  let sizes: ResizeObserver | undefined;
  const observed = new Set<Element>();

  const measure = (): void => {
    frame = undefined;
    workbench = findWorkbench();
    const nextMain = workbench?.querySelector<HTMLElement>(MAIN) ?? null;
    const corners = [...(workbench?.querySelectorAll(CORNERS) ?? [])];
    const targets = new Set<Element>();
    let clearance = 0;
    if (workbench && nextMain && corners.length) {
      targets.add(workbench).add(nextMain);
      const region = nextMain.getBoundingClientRect();
      const { writingMode } = view.getComputedStyle(nextMain);
      while (corners.length) {
        const control = corners.pop()!;
        targets.add(control);
        const box = control.getBoundingClientRect();
        // A FloatingToolbar is positioned out of flow and the app may wrap
        // it in display:contents. Find its box through those empty wrappers.
        if (box.width === 0 || box.height === 0)
          corners.push(...control.children);
        else
          clearance = Math.max(
            clearance,
            blockEndOverlap(region, box, writingMode),
          );
      }
    }
    if (!sizes && targets.size && view.ResizeObserver)
      sizes = new view.ResizeObserver((entries) => {
        if (entries.length) schedule();
      });
    for (const element of observed) {
      if (targets.has(element)) continue;
      sizes?.unobserve(element);
      observed.delete(element);
    }
    for (const element of targets) {
      if (observed.has(element)) continue;
      sizes?.observe(element, { box: 'border-box' });
      observed.add(element);
    }

    if (main !== nextMain) main?.style.removeProperty(PROPERTY);
    main = nextMain;
    if (!main) return;
    published = clearance > 0 ? `${Math.ceil(clearance)}px` : '';
    if (main.style.getPropertyValue(PROPERTY) === published) return;
    if (published) main.style.setProperty(PROPERTY, published);
    else main.style.removeProperty(PROPERTY);
  };

  // Updating padding from ResizeObserver delivery can cause a WebKit loop.
  const schedule = (): void => {
    frame ??= view.requestAnimationFrame(measure);
  };
  const mutations = new view.MutationObserver((records) => {
    if (
      !workbench ||
      !main ||
      !root.contains(workbench) ||
      records.some(({ target, type }) =>
        target === main
          ? type === 'attributes' &&
            main?.style.getPropertyValue(PROPERTY) !== published
          : target === workbench ||
            (target === root && type === 'attributes') ||
            target === main?.parentElement ||
            (target instanceof view.Element && observed.has(target)),
      )
    )
      schedule();
  });
  mutations.observe(root, {
    childList: true,
    subtree: true,
    attributeFilter: ['style', 'data-position', 'dir'],
  });
  view.addEventListener('resize', schedule);
  measure();
  return () => {
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    view.removeEventListener('resize', schedule);
    mutations.disconnect();
    sizes?.disconnect();
    main?.style.removeProperty(PROPERTY);
  };
}
