# Grouped lists

**Status: shipped** (KF-CQYM8J, an inset-grouped `List` presentation that replaced `FramedList`).

A grouped list is one rounded, bordered card of rows with separators between
them: a set of sources, a choice among options, or a page of settings. It is a
presentation of `List`, not a separate component. Its rows are the ordinary
list rows, so selection, multi-select, reorder, focus, and keyboard behavior
are the same in a plain list and a grouped one.

```tsx
<List presentation="grouped">
  <ListItem label="GitHub" icon={github} action="select-source" pressed />
  <ListItem label="Linear" icon={linear} action="select-source" />
</List>
```

## Props

| Prop           | Values                                         | Default |
| -------------- | ---------------------------------------------- | ------- |
| `presentation` | `plain`, `grouped`                             | `plain` |
| `separators`   | `auto`, `inset`, `full`, `none` (grouped only) | `auto`  |

- `auto` insets each separator past a leading icon or tile, so it starts on
  the label column; rows without leading media get a full-width separator.
- `inset` starts every separator on the row's content edge; `full` runs it
  edge to edge; `none` draws none.
- A grouped `List` already draws its frame, so combining it with `frame`
  throws.

## Geometry

- The card takes the layout inline margin (8px) and the rounded radius, on
  the lowered surface, with a 1px divider-colored border.
- Rows fill the card with no gap. Their content starts 9px from the card's
  outer edge (1px border + 8px row padding), matching the removed
  `FramedListRow`.
- The first and last rows take the card's inner corner radius, so their
  selected fill and focus ring follow the card's corners. Focus rings sit
  inset (−3px) so the card's clip never cuts them.
- A selected, pressed, or current row hides the separators above and below
  it: its fill already separates it.
- In forced colors the rows draw no per-row borders (which would double the
  separators); a selected or pressed row gets a 2px `Highlight` outline.

## Rows

- `ListItem` with an `action`: navigation, single choice (`pressed`), or
  multi-select. With `draggable`, it reorders through `wireListReorder`,
  keyed by the List's `data-list-id`.
- `ListActionRow`: a row with a primary action and trailing commands.
- A static `ListItem` (no `action`): a label, description, and `trailing`
  control. A trailing `Switch` takes `labelPlacement="hidden"`, which keeps
  its `label` as the accessible name without showing it a second time.

## Migrating from FramedList

`FramedList` and `FramedListRow`, with their `@kerfjs/ui/framed-list` and
`@kerfjs/ui/framed-list.css` subpaths, were removed during the 5.0 beta
(KF-0XSN2K): they shipped only in beta releases, and a grouped `List` covers
every case:

| FramedList                               | Grouped List                                                                                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FramedListRow` of copy and controls     | static `ListItem` with `label`, `description`, and `trailing`                                                                                                            |
| `FramedListRow highlighted`              | static `ListItem highlighted` (the quiet brand tint)                                                                                                                     |
| `FramedListRow draggable itemId`         | static `ListItem draggable itemId` (KF-JN5PSE): its own focus stop, moved with Alt+Shift+ArrowUp/ArrowDown or dragged from its surface; its controls keep their own keys |
| `FramedList id` for the reorder callback | `List rootAttributes={{ 'data-list-id': … }}`                                                                                                                            |
| `--kui-framed-list-border`               | the List's divider color, `--kui-list-divider-color`                                                                                                                     |

## Verification

- Unit: `tests/unit/components.test.tsx` (props, attributes, the frame
  throw) and `tests/unit/toggle-controls.test.tsx` (hidden `Switch` label).
- Browser: `tests/browser/grouped-list.spec.ts` (card edge, row content edge,
  separator insets, selected-row separators, focus ring inside the card) in
  Chromium, Firefox, and WebKit.
- Catalog: the List demo's Grouped Collection, Grouped Choice, and Grouped
  Settings examples.
