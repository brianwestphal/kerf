# Primary PopupMenu trigger

`PopupMenu` supports `emphasis="primary"` for a filled brand action. Pass `text` for a visible label and add an `icon` when it helps identify the action. The trigger uses the brand palette in light and dark themes and system colors in forced-colors mode. Hover, press, open, focus, and disabled states remain distinguishable.

Put the menu in `Toolbar`'s `trailing` slot to align it at the inline end. A `ToolbarControlGroup` can supply its normal control height and shape, with `appearance="borderless"` for a single filled action. Set `responsive="wrap"` to move the trailing controls onto a second row when space runs out. For a footer toolbar, `placement="top-end"` requests a menu above the trigger with their inline ends aligned. Normal collision handling still applies.

```tsx
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import '@kerfjs/ui/popup-menu/register';
import { Toolbar } from '@kerfjs/ui/toolbar';
import { ToolbarControlGroup } from '@kerfjs/ui/toolbar-control-group';
import { ToolbarText } from '@kerfjs/ui/toolbar-text';

<Toolbar
  position="footer"
  label="Feedback Actions"
  responsive="wrap"
  leading={<ToolbarText text="Project Feedback" />}
  trailing={
    <ToolbarControlGroup appearance="borderless" content="mixed" single nestedDropdown>
      <PopupMenu
        text="Share Feedback"
        emphasis="primary"
        placement="top-end"
        items={[{ label: 'Report a Problem', action: 'report-problem' }]}
      />
    </ToolbarControlGroup>
  }
/>;
```

The native button exposes its expanded state and opens the existing named menu. Enter, Space, and the arrow keys open it from the trigger. Escape closes it and returns focus. Set `disabled` to prevent interaction while leaving the label readable. Custom-content and context triggers retain their own presentations.
