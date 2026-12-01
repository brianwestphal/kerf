# CheckboxGroup list rows

Use `appearance="list-row"` for a group of settings choices that fill their container. The appearance stacks choices vertically and gives each one a leading checkbox column, list spacing, and a row-shaped keyboard focus ring. Long labels and hints wrap in the text column.

```tsx
import { CheckboxGroup } from '@kerfjs/ui/checkbox-group';

<CheckboxGroup
  label="Visible Sections"
  name="sections"
  appearance="list-row"
  choices={[
    { value: 'overview', label: 'Overview' },
    { value: 'details', label: 'Details', hint: 'Show file metadata.' },
  ]}
  value={['overview']}
  action="visible-sections-changed"
/>;
```

Each row is a native label around one checkbox. Clicking the label, supporting hint, or trailing space toggles the input. Tab reaches each enabled checkbox once, and Space toggles the focused input. A hint describes the checkbox and the label supplies its name.

The group remains a native fieldset. Checked, enabled values submit under `name`, including when `form` associates the group’s inputs with an external form. Choice and group disabling use native semantics. For controlled state, handle the delegated `change` action and render the updated array through `value`.
