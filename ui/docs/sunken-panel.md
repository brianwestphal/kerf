# SunkenPanel

`SunkenPanel` is a visually lowered application surface with one compact inset
and a vertical content stack. Use it for a main work area or nested panel whose
background should sit behind ordinary content, such as the primary stage in an
issue tracker or component catalog.

```tsx
import { SunkenPanel } from '@kerfjs/ui/sunken-panel';

<SunkenPanel ariaLabel="Release Workspace">
  <ReleaseSummary />
  <ReleaseChecks />
</SunkenPanel>;
```

The default `shape="rounded"` uses the shared rounded-rectangle radius. Choose
`shape="square"` for a flush or edge-to-edge area that needs `border-radius: 0`:

```tsx
<SunkenPanel shape="square">
  <Workspace />
</SunkenPanel>
```

## Filling a work area

Set `fill` when the panel is the direct layout root of a parent with a definite
height. Inside a flex column, use `flex` so it takes the remaining space and
can shrink with its parent. Like `Grid`, `flex` accepts `true` (equivalent to
`1 1 auto`), a CSS flex keyword, or a typed `CssFlex` value. The panel keeps
`min-height: 0`, allowing its parent to own scrolling.

```tsx
<List fill>
  <Toolbar label="Work Area" />
  <SunkenPanel flex>
    <WorkArea />
  </SunkenPanel>
</List>
```

Inside a `Pane`, the Pane's content remains the scroll owner. Place a
`SunkenPanel fill` in a definite-height Pane content region when the surface
itself needs to cover empty space, or use `flex` when a flex parent allocates
the remaining space. The panel does not add another scroller.

## Ownership

The root owns its lowered background, 8px padding, and 8px vertical gap.
Children own their borders and internal geometry. The application owns child
order, responsive placement, and scrolling; `SunkenPanel` deliberately does not
create another scroll container.

Use `ariaLabel` only when the surface is a distinct region people need to find
by name. With a label, the root receives `role="region"`; without one it remains
a non-landmark grouping.

Set `tabIndex={0}` to include the whole panel in the Tab order, or
`tabIndex={-1}` for a programmatic focus target. Keyboard focus draws the
standard focus ring. `outlined` keeps the same ring visible independently of
focus, for example while the panel is a drop target. Give a focusable work area
an `ariaLabel` when it is a distinct named region.

Do not use `SunkenPanel` merely to add padding, as a substitute for pane
header/content/footer anatomy, or around a child that already owns the same
outer surface.

For a lowered scrolling work area with Pane chrome, use
[`Pane appearance="sunken"`](layout.md#lowered-work-surfaces). It paints the
scroll viewport and empty space without adding a second scroller.

## Group selection

Set `selection="all"` for a quiet selection fill and a solid border, or
`selection="some"` for a dashed selection border on the lowered surface.
`selection="none"` is the default. The panel keeps its usual spacing and
focus outline in each state.

When the group carries the highlight, render its selected `SummaryRow`
options with `selected` and `selectionPresentation="group"`. The rows keep
`aria-selected="true"` and their normal focus treatment. Use the default
`selectionPresentation="row"` to draw the selected state on each row.

The application computes the group state from its selection, including any
hidden members. On a named panel, use `describedBy` to reference text such as
“2 of 3 tickets selected.” The panel remains a region and each option exposes
its own selection state. For a multi-select listbox, the application's
selection and keyboard wiring belongs to the listbox and its options.

## Public styling boundary

Override the public properties at the composition boundary:

- `--kui-sunken-panel-background`
- `--kui-sunken-panel-foreground`
- `--kui-sunken-panel-padding`
- `--kui-sunken-panel-gap`
- `--kui-sunken-panel-radius`

The default background uses the shared translucent lowered-surface token.
Nested panels composite naturally at every depth: darker in light mode and
lighter in dark mode, without wrappers, depth classes, or per-instance token
assignments. Pane and Web Awesome sunken surfaces use the same palette.
See [Contextual transparency](./webawesome-theme.md#contextual-transparency).
Keep ordinary composition on these defaults; public properties are theming
escape hatches, not a reason to restyle each demo or nesting level.

By default, sunken surfaces paint `--kui-sunken-surface`. This includes
SunkenPanel, `Pane appearance="sunken"`, sunken Workbench regions and
TabNavigator scenes, and Web Awesome `appearance="sunken"`. The token adds a
fine, monochrome grain (a seeded 100px tile at 4% maximum opacity) over the lowered color. The
tile is drawn once per page, at runtime, by the first sunken surface that
renders (nothing ships as an asset; server rendering paints the flat color
until the browser renders one). Translucent children such as a `ValueTable`
let the grain show through rather than adding their own. Set
`--kui-sunken-texture: none` at `:root` for a flat lowered surface, or to
another image; call `ensureSunkenTexture()` (exported from
`@kerfjs/ui/sunken-panel`) on a page whose only sunken surfaces are Web Awesome
elements.

The public root class is `.kui-sunken-panel`. Prefer the properties above over
styling descendants. The `square` shape deliberately overrides the radius
property with zero; use `rounded` when customizing the radius token.
