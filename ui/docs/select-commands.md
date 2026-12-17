# Select application commands

**Status: shipped** (KF-M7XSVT).

A single `Select` can list application commands below its choices: an action
tied to the choices that is not itself a value, such as **New milestone…** in
a Milestone field that opens the application's creation dialog.

## Contract

- `commands?: readonly SelectCommand[]` on a single Select (`multiple`
  Selects reject it at compile time). A `SelectCommand` is
  `{ command: string; label: string; icon?: LucideNode }`. With no commands, or
  an empty array, the popup renders exactly as before.
- Commands render after the listbox, past a divider, as native `<button>` rows
  in a `role="group"` named like the Select. They share the option row's
  geometry, hover, and current-row fill, and leave the check column empty.
- A command is never an option. It has no `role="option"` and no value, is
  never chosen or submitted, and never appears in `value`, the form value, or
  the closed trigger.
- Activating a command (a press, or Enter or Space while it is focused):
  1. closes the popup;
  2. moves focus to the trigger;
  3. dispatches `kui-select-command` from the Select root (bubbling and
     composed) with `detail: SelectCommandDetail` (`{ command }`).

  It sends no `input` or `change` event and leaves the controlled value alone.

- Because focus is on the trigger before the event, a dialog the application
  opens in its handler takes focus, and the dialog's own focus return lands
  back on the trigger. The popup never restores focus after the event, so it
  cannot take focus back from that dialog.

## Keyboard

- ArrowDown and ArrowUp rove through the choices and then the commands, and
  wrap. Home reaches the first choice; End reaches the last command.
- Typeahead matches choices only. On a command, Enter and Space are the
  button's own; Escape closes the popup and returns focus to the trigger; Tab
  closes it and continues from the trigger.

## What the application owns

The command ids and localized labels, the dialog the command opens, and the
outcome. Set the controlled `value` (and add the new choice) only after the
dialog saves. A cancelled dialog changes nothing, so the previous value stays.

```tsx
import { Select, type SelectCommandDetail } from '@kerfjs/ui/select';
import '@kerfjs/ui/select/register';
import { Plus } from 'lucide';

<Select
  name="milestone"
  label="Milestone"
  value={milestone.value}
  choices={milestones.value}
  commands={[{ command: 'new-milestone', label: 'New milestone…', icon: Plus }]}
/>;

root.addEventListener('kui-select-command', (event) => {
  const { command } = (event as CustomEvent<SelectCommandDetail>).detail;
  if (command === 'new-milestone') openDialog(newMilestoneDialog);
});
// On a successful save: add the choice, then set milestone.value to its id.
```

Use commands only for an action tied to the choices. A menu of unrelated
commands belongs in a `PopupMenu`; a value people type belongs in a
`Combobox`.

## Verification

- Unit (`tests/unit/select-controller.test.tsx`, "application commands"):
  - rendering, and no group without commands;
  - press activation with an unchanged value and no events;
  - arrow, Home, and End roving with wrapping;
  - native Enter, Space, and typing on a command;
  - Escape from a command.
- Browser (`tests/browser/select-command.spec.ts`, Chromium and WebKit), on a
  controlled Select in a form whose command opens a `kerfjs/overlay` prompt:
  - the command is not an option and sits below the listbox;
  - pointer activation, where cancelling keeps the value and FormData and
    returns focus to the trigger;
  - keyboard activation, where nothing changes while the dialog is open and a
    save adds and selects the new value;
  - Space activation;
  - an ordinary choice afterwards.
- Catalog: the Select entry's **Application Command** example opens a
  `DialogSurface` whose Create button adds and selects the milestone.
