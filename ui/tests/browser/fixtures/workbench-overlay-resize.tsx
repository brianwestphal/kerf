import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/document.css';
import '@kerfjs/ui/layout.css';
import '@kerfjs/ui/list.css';
import '@kerfjs/ui/lucide-icon.css';
import '@kerfjs/ui/pane.css';
import '@kerfjs/ui/popup-menu.css';
import '@kerfjs/ui/popup-menu/register';
import '@kerfjs/ui/resizable-region.css';
import '@kerfjs/ui/toolbar.css';
import '@kerfjs/ui/toolbar-control-group.css';
import '@kerfjs/ui/toolbar-text.css';
import '@kerfjs/ui/workbench.css';

import { ToolbarText } from '@kerfjs/ui/toolbar-text';
import { wireWorkbench } from '@kerfjs/ui/wire-workbench';
import { Workbench } from '@kerfjs/ui/workbench';
import { delegate, mount, signal } from 'kerfjs';

const left = {
  collapsed: signal(false),
  size: signal(236),
  overlay: signal(false),
};
const right = {
  collapsed: signal(false),
  size: signal(302),
  overlay: signal(false),
};
const rejected = signal(false);
const root = document.querySelector<HTMLElement>('[data-fixture-root]')!;
const title = (text: string) => <ToolbarText text={text} size="xlarge-fixed" />;

mount(root, () => (
  <Workbench
    id="test-workbench"
    label="Comparison Workbench"
    mainMinSize={320}
    main={<p>Comparison</p>}
    mainToolbar={{
      label: 'Comparison',
      title: title('Comparison'),
      responsive: 'wrap',
    }}
    leftRail={{
      label: 'Files',
      collapsed: left.collapsed.value,
      size: left.size.value,
      overlaid: left.overlay.value,
      responsiveOverlayAt: 730,
      resizable: { min: 180, max: 420 },
      toolbar: {
        label: 'Files',
        title: title('Files'),
        toggle: { name: 'Files', action: 'toggle-files' },
      },
      content: (
        <form>
          <input aria-label="Repository Path" />
          <button type="submit">Open Comparison</button>
          {rejected.value && <p role="alert">Repository not found</p>}
        </form>
      ),
    }}
    rightRail={{
      label: 'Inspector',
      collapsed: right.collapsed.value,
      size: right.size.value,
      overlaid: right.overlay.value,
      responsiveOverlayAt: 1080,
      resizable: { min: 240, max: 480 },
      toolbar: {
        label: 'Inspector',
        title: title('Inspector'),
        toggle: { name: 'Inspector', action: 'toggle-inspector' },
      },
      content: <p>Inspector</p>,
    }}
  />
));
wireWorkbench(root, {
  id: 'test-workbench',
  panels: { leftRail: left, rightRail: right },
});
delegate(root, 'click', '[data-action="toggle-files"]', () => {
  left.collapsed.value = !left.collapsed.value;
});
delegate(root, 'click', '[data-action="toggle-inspector"]', () => {
  right.collapsed.value = !right.collapsed.value;
});
delegate(root, 'submit', 'form', (event) => {
  event.preventDefault();
  rejected.value = true;
});
