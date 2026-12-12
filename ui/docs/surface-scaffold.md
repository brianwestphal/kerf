# Dialog and popup surface scaffolds

`DialogSurface` is Kerf's modal dialog: a native `<dialog>` with a header
(title, header actions, close button), a body, and an optional footer, sized
and presented by its props. `PopoverDialogSurface` is its non-modal sibling,
`PinnablePopoverSurface` a non-modal panel the person can pin and move,
and `PopupSurface` insets a raw Web Awesome dropdown. The application owns
open state, dismissal policy, ids, names, and content.

`DialogSurface` is the single-pane dialog type. For a modal that picks a
record from a list and shows its detail beside it, use
[`ListDetailDialog`](./list-detail-dialog.md) instead of wrapping a
`SplitView` in a `DialogSurface`: it draws no surface header, so the title and
close control sit in the detail column and the divider runs the full height.
For an editing task with side panels, use
[`WorkbenchDialog`](./workbench-dialog.md), a header-less dialog around a
`Workbench` whose rails become overlays on compact devices.

```tsx
import { DialogSurface, openDialog } from '@kerfjs/ui/surface-scaffold';

<Button action="edit-workspace">Edit Workspace</Button>
<DialogSurface
  id="edit-workspace"
  label="Edit Workspace"
  bodyInset="none"
  footer={
    <>
      <Button rootAttributes={{ 'data-dialog-close': '' }}>Cancel</Button>
      <Button tone="brand" action="save-workspace">Save</Button>
    </>
  }
>
  <List>
    <ListInsetText>Changes apply to every project in this workspace.</ListInsetText>
  </List>
</DialogSurface>;

openDialog(document.getElementById('edit-workspace') as HTMLDialogElement);
```

- **Name.** `label` names the dialog and is its title text. With `heading`
  (title content such as an xl `ToolbarText` with a description), pass
  `labelledBy`, the id of the element that names it, or keep `label`.
- **Description.** `describedBy` is the id of the element whose text is the
  dialog's accessible description, rendered as `aria-describedby` on the
  `<dialog>`: the `heading` ToolbarText's `descriptionId`, or app-owned summary
  copy in the body. `rootAttributes` takes only `data-*` attributes, so it can
  never set or override `aria-describedby`.
- **Header.** The title, then `headerActions` and a close button (`closeLabel`,
  default `Close`). Set `closeEmphasis="quiet"` for a smaller, softer X in the
  same 40px button target; the default `"normal"` keeps the standard close
  control. Both preserve the accessible name, keyboard focus, and close
  request behavior. `withoutHeader` renders none, for content that owns its
  heading and close control.
- **Body and footer.** `children` is the body; `footer` sits below it (or
  floats over it, see [Chat dialogs](#chat-dialogs-a-floating-footer-over-a-filling-transcript)).
- **Opening and closing.** Render the dialog closed and open it with
  `openDialog(dialog)`: it opens modally in the top layer, the rest of the
  page is inert, and focus moves to an `autofocus` element or else the panel.
  The enter marker stays until the panel and backdrop finish their animations,
  with a bounded fallback if animation events are interrupted or missing.
  `closeDialog(dialog)` closes it after its exit motion; the browser returns
  focus to the element that opened it. The latest request wins: calling
  `openDialog` while it closes, even after the exit motion but before the
  browser delivers `close`, keeps it open, and that superseded close never
  fires. If a DOM move leaves a dialog open without modality, call
  `openDialog` again to restore the native top layer and Escape handling.
  The recovery skips enter motion and suppresses its internal `close`
  event. Use `openDialog` for opening and recovering a modal surface.
- **Close requests.** The close button, any element inside with
  `data-dialog-close` (a Cancel button), Escape, and, with `lightDismiss`, a
  press on the backdrop ask to close: the dialog dispatches a cancelable
  `kui-request-close` whose `detail.source` is `close-button`, `escape`, or
  `backdrop`. Call `preventDefault()` to keep it open (unsaved changes); the
  panel then pulses, as it does for a backdrop press without `lightDismiss`.
  The native `close` event fires once it has closed. Your own
  `closeDialog()` is never refused.

Choose `size` (`small`, `medium`, or `large`), `presentation` (`modal`,
`side-sheet`, `fullscreen`, `bottom-sheet`, or `embedded`; see
[Bottom sheets](#bottom-sheets) and [Embedded](#embedded)), and independent `bodyInset` / `footerInset`
(`none`, `compact`, or `comfortable`). The defaults match Kerf's medium modal,
8px body, and 16px footer rhythm. The dialog scales and fades in and out
(150ms), unless motion is reduced or the document's static effects mode is on.

The panel corner is concentric with a pill `ToolbarControlGroup` (22px) resting
at the body inset: 30px for `compact` (and `none`) and 38px for `comfortable`,
so header and body controls nest into the curve. A side sheet uses the same
radius on its leading corners, and a `PopoverDialogSurface` takes the 30px
default.

The modal size presets have preferred widths of 400px, 560px, and 800px,
respectively, before the viewport width cap. Set `preferredWidth` to a branded
`CssLength` when the desktop shell needs another width. It takes precedence over
`size`, while the viewport cap still applies. For example, 832px and 480px
desktop preferences can share the same responsive dialog without changing its
resource tracks or preview aspect sizing.

### Embedded

`presentation="embedded"` renders the same panel in flow: open, without the top
layer, a backdrop, or modality, and never wider than its container. In flow it
is a panel rather than an elevated layer, so it draws a 1px border instead of
the drop shadow. Use it where
a dialog is shown rather than opened, such as a catalog specimen, a design
canvas, or a document. `openDialog` and `closeDialog` leave an embedded dialog
alone, and its close button and `data-dialog-close` controls do not hide it.

### Sibling dialogs keep their identity

Every `DialogSurface` root has the same structure, so two sibling dialogs that
are rendered conditionally are matched by position when the page re-renders:
one open dialog's element (with its accessible name and open state) can be
reused for another, and its `close` event fires on the wrong dialog. Give each
sibling a stable key on its root with `rootAttributes` (or an `id`), instead
of wrapping it in an app `div`:

```tsx
<DialogSurface label="Set up project" rootAttributes={{ "data-key": "project-setup" }}>…</DialogSurface>
```

`rootAttributes` takes `data-*` identity only; the surface's own configuration
attributes (`data-size`, `data-presentation`, …) stay protected.

### Controlled modal stacks

For a reader stack, render one `DialogSurface` per reader with a stable `id` or
`data-key`, and pass each layer its controlled `stack` state:

```tsx
<DialogSurface
  id={`reader-${reader.id}`}
  label={reader.title}
  preferredWidth={remify(1024)}
  height="viewport"
  bodyInset="none"
  bodyLayout="fill"
  stack={{
    open: reader.open,
    active: reader.id === activeReaderId,
    position: reader.position,
    count: readers.length,
    offset: remify(-10 * (readers.length - reader.position)),
  }}
  rootAttributes={{ 'data-key': reader.id }}
>
  {reader.content}
</DialogSurface>;
```

Call `wireDialogStack(container)` once on a stable ancestor after rendering and
call its returned cleanup when that ancestor unmounts; cleanup closes its open
layers. It observes subsequent
renders and calls `syncDialogStack(container)` to open layers back to front in
the browser's native top layer. `position` is a unique 1-based order within the
stack; `count` includes closed layers that remain rendered. Exactly one open
layer must be `active`, and it must have the highest open position. An inactive
layer has `aria-hidden` and `inert`, and only the active layer has
`aria-modal="true"`. The optional typed `offset` translates inactive layers on
roomy screens; compact screens stay aligned. Stacked modals default to a 24px
desktop and 16px phone viewport gutter, overridable with `viewportGutter`.

Handle `kui-request-close` by updating application state to close the top
layer; the stack controller then reconciles it. It never closes a controlled
layer on its own. A reorder may briefly close and reopen moved native dialogs
to establish browser top-layer order, so do not treat the native `close` event
as a user dismissal. Each dialog retains its own in-dialog overlay host for
popups and menus. The catalog's **Controlled Reader Stack** demonstrates push,
reorder, Escape, and close at desktop and phone widths.

### Modal viewport bounds

`viewportGutter` accepts a branded `CssLength` from `@kerfjs/ui/css-values`.
It sets the minimum horizontal clearance; `preferredWidth` overrides the `size`
preset when supplied. `maxHeight` accepts a branded length or `"viewport"`; explicit caps are
clamped to the dynamic viewport height minus twice the gutter (16px per edge
when the gutter is omitted). Negative gutters/caps clamp to zero. Omitting
both options keeps the default caps: 20px clear of each viewport edge, and
80% of the viewport height at 420px wide or narrower.
These options apply only to `presentation="modal"`; side sheets and fullscreen
surfaces keep their own geometry, and a bottom sheet reads `height` and
`maxHeight` as described in [Bottom sheets](#bottom-sheets).

```tsx
import { remify } from '@kerfjs/ui/css-values';
import { DialogSurface } from '@kerfjs/ui/surface-scaffold';

<DialogSurface id="close-workspace" label="Close Workspace" preferredWidth={remify(832)} viewportGutter={remify(8)} maxHeight="viewport" bodyInset="none" footer={actions}>
  {/* Application-owned content */}
</DialogSurface>;
```

This gives a desktop modal an 832px preferred width and a phone modal an 8px edge gutter with a `calc(100dvh - 16px)` height
cap without application selectors on Kerf roots. A cap is not a fixed
height: short content stays naturally sized, and taller content scrolls in the
dialog body while its header/footer remain outside that scroll owner. Choosing a larger cap cannot guarantee that arbitrary content
fits without scrolling; preview tracks, canvas aspect ratios and content sizing
remain application-owned.

Responsive policy is explicit application state: read `deviceClass()` during
the render to choose the gutter, cap or presentation. For example use
`viewportGutter={remify(device.value.handset ? 8 : 16)}` with `maxHeight="viewport"`.
The scaffold introduces no hidden breakpoint or automatic fullscreen switch.
An application can configure device-class breakpoints when its phone policy
differs from the default. Prefer a typed cap such as `maxHeight={remify(640)}`
when the modal should stop growing before the viewport bound.

### Bottom sheets

`presentation="bottom-sheet"` attaches the dialog to the bottom edge of the
screen instead of centering it, the way a phone presents a compose or quick
edit sheet. The default `modal` presentation is unchanged.

- **Geometry.** The panel rests on the viewport's block-end edge. Its top
  corners keep the dialog radius and its bottom corners are square. It is
  full width on a phone and the `size` / `preferredWidth` width, centered, on
  a wider screen.
- **Safe area and keyboard.** The panel runs to the edge, behind the home
  indicator and any virtual keyboard, while a block-end padding keeps its
  content above them. The padding is the largest of
  `--kui-safe-area-block-end`, the keyboard overlap `openDialog` measures from
  `visualViewport` (layout height minus the visual viewport's height and top
  offset, ignored while pinch-zoomed), and the VirtualKeyboard API's
  `env(keyboard-inset-height)`. A page whose viewport meta sets
  `interactive-widget=resizes-content` shrinks the layout viewport instead, so
  the measured overlap is zero and the sheet simply follows the dynamic
  viewport. Kerf never sets `navigator.virtualKeyboard.overlaysContent`; an
  application that opts into it gets the `env()` value for free.
- **Height.** `height`, `minHeight`, and `maxHeight` measure the visible
  content height above that clearance. `height` is the opening height
  (omit it to size to content), and `maxHeight` caps it. The panel never
  exceeds the dynamic viewport minus the top safe area and one
  `viewportGutter` (16px by default), so a tall keyboard shrinks the content
  rather than pushing the sheet off the top.
- **Resizing.** `resizable` adds a grabber at the top edge: a focusable
  horizontal `separator` named "Resize sheet" with `aria-valuemin`,
  `aria-valuenow`, and `aria-valuemax` in visible px. Drag it, or use the
  arrow keys (16px), Page Up/Down (64px), Home (`minHeight`, default 160px),
  and End (the cap). The grabber sits at the panel's top edge, outside the
  body, so it never disturbs `bodyLayout` children, and the resized height
  survives a re-render while the sheet is open. Each opening starts again at
  `height`.
- **Motion.** The sheet slides up from the bottom edge when it opens and back
  down when it is dismissed. `enterMotion="standard"` or
  `exitMotion="standard"` keeps the dialog's scale-and-fade for that
  transition. There is no motion under `prefers-reduced-motion: reduce` or
  the document's static effects mode (`:root[data-kui-effects="static"]`). A
  refused close still pulses.

```tsx
import { remify } from '@kerfjs/ui/css-values';
import { DialogSurface } from '@kerfjs/ui/surface-scaffold';

<DialogSurface id="new-message" label="New Message" lightDismiss presentation="bottom-sheet" height={remify(360)} minHeight={remify(200)} resizable bodyInset="none">
  {/* Application-owned fields */}
</DialogSurface>;
```

`openDialog` wires the resize grabber, keyboard clearance, and slide.
`preferredWidth`, `bodyLayout`, the floating header and footer, and the
insets compose with a bottom sheet as they do with a modal.

#### A companion card above the sheet

`companion` docks a separate card above a bottom sheet, such as a pending
permission request beside a conversation (KF-CZDFYS). Do not position a card
with app CSS or override the sheet's height for this.

- **Placement.** The card sits above the sheet at the sheet's width, with an
  8px gap, on the raised surface with the dialog's radius and shadow.
- **One modal scope.** It is a child of the `<dialog>`: focus, Escape, and the
  inert page include it, and it comes first in reading order. A press inside
  it is not a backdrop press; a press in the gap is.
- **Room.** `openDialog` measures the card. While it is present, the sheet's
  cap gives up the card's height plus the gap, which also lowers its resize
  ceiling and any `height` taller than what remains, so neither covers the
  other. Remove the card and the sheet takes the room back.
- **Scrolling.** The card scrolls on its own past half the space above the
  gutter.
- **Insets.** It adds no inset, like a `bodyInset="none"` body: compose a
  `List` with a title `Toolbar`, `ListInsetText`, and an actions `Row`.
- **Motion.** It slides in and out with the sheet, starting fully off screen.

Other presentations ignore `companion`.

```tsx
<DialogSurface
  id="assistant"
  label="Assistant"
  presentation="bottom-sheet"
  height={remify(360)}
  bodyLayout="fill"
  bodyInset="none"
  companion={
    pending ? (
      <List gap="xs">
        <Toolbar label="Allow File Edit" leading={<ToolbarText text="Allow File Edit?" size="xlarge-fixed" headingLevel={2} />} />
        <ListInsetText>The assistant wants to edit src/app.ts.</ListInsetText>
        <Row hAlign="right" controlInsets="rbl">
          <ToolbarControlGroup label="Permission Actions" content="text">
            <ToolbarButton action="deny">Deny</ToolbarButton>
            <ToolbarButton action="allow">Allow</ToolbarButton>
          </ToolbarControlGroup>
        </Row>
      </List>
    ) : undefined
  }
>
  {/* The conversation */}
</DialogSurface>;
```

### Core dialogs as bottom sheets

The core `kerfjs/overlay` surfaces (`overlay()` and the `confirm`, `prompt`,
`form`, and `choice` promise dialogs) take `presentation: 'bottom-sheet'`, but
the core ships no CSS. Import `@kerfjs/ui/overlay-sheet.css` once to give
them this package's bottom-sheet geometry:

- the bottom edge, full width up to 560px and centered beyond;
- square bottom corners under the dialog radius;
- the 8px surface inset, padded at the block end by the larger of the safe
  area and the `--kerf-keyboard-inset` the core publishes;
- a cap below the top safe area;
- a slide up as it opens.

Pass `exitClass: 'kui-overlay-sheet-exit'` (with an `exitDuration` cap such as
`400`) to slide it back down as it closes. The stylesheet covers the plain
host and `native: true`, honors reduced motion and the static-effects switch,
and paints `Canvas` in forced colors.

The core renders bare default markup, so compose the content from components
through the dialog's `render` slot and spread the wiring slots onto native
buttons:

```tsx
import "@kerfjs/ui/overlay-sheet.css";

confirm("Discard this draft?", {
  presentation: "bottom-sheet",
  exitClass: "kui-overlay-sheet-exit",
  exitDuration: 400,
  render: ({ message, ok, cancel }) => (
    <List gap="xs">
      <Toolbar label="Discard Draft" leading={<ToolbarText text="Discard Draft" size="xlarge" headingLevel={2} />} />
      <ListInsetText>{message}</ListInsetText>
      <Row hAlign="right" controlInsets="rl">
        <ToolbarControlGroup label="Discard Draft Actions" content="text">
          <button type="button" {...cancel}>Keep Editing</button>
          <button type="button" {...ok}>Discard</button>
        </ToolbarControlGroup>
      </Row>
    </List>
  ),
});
```

The wired controls can be native buttons, as here, or Web Awesome buttons.
With kerfjs 5.0 or later, the core holds focus on the sheet until a Web
Awesome OK button has rendered, then moves focus to it. On kerfjs 4.x, use
native buttons for the wired controls: the core's first focus reaches a Web
Awesome button before it has rendered and aborts the open.

A core sheet can also be resizable, like a `resizable` `DialogSurface` sheet.
Add the `kui-overlay-sheet-resizable` class next to the default wrapper class,
and call `wireOverlaySheets()` from `@kerfjs/ui/wire-overlay-sheets` once for
each container sheets open in (`document.body`, the core's default):

```tsx
import "@kerfjs/ui/overlay-sheet.css";
import { wireOverlaySheets } from "@kerfjs/ui/wire-overlay-sheets";

const stopSheets = wireOverlaySheets();

overlay(<UpNext />, {
  className: "kerf-overlay kui-overlay-sheet-resizable",
  presentation: "bottom-sheet",
});
```

Each such sheet gets the same grabber at its top edge: a `role="separator"`
that resizes the visible height by drag, the arrow keys (16px), Page Up/Down
(64px), Home (the minimum), and End (the cap), and reports that height as its
ARIA values. The minimum is `--kui-overlay-sheet-min-height` (160px). The
sheet opens at its content height every time. The grabber sticks to the top
edge while the content scrolls, and stays the sheet's first child (and first
tab stop) across re-renders of the overlay's content. Compose the sheet's
content root as a block or column, since the grabber is its first child. The
wiring watches only the container's direct children, which is where the core
appends each overlay; call the disposer to remove every grabber.

### Filling the dialog

`maxHeight` caps a modal that sizes to its content. A layout that fills the
dialog (a list-detail `SplitView`, a `Pane` with its own chrome and scroller)
needs a height to fill instead: set `height` to a branded length or
`"viewport"`. It is bounded exactly like `maxHeight` (the dynamic viewport minus
both gutters) and takes precedence over it. `bodyLayout="fill"` then gives the
body's whole height to its one child, which owns its own scrolling; the body
itself stops scrolling. Combine it with `bodyInset="none"`.

```tsx
<DialogSurface label="Repository Status" size="large" height={remify(640)} viewportGutter={remify(8)} bodyInset="none" bodyLayout="fill">
  <SplitView id="repo-split" label="Changes" listWidth={{ size: 432, maxFraction: 0.5 }} list={list} detail={detail} />
</DialogSurface>;
```

### Chat dialogs: a floating footer over a filling transcript

A chat-style dialog keeps a heading or notices above one scrolling transcript
and floats its composer over the body's block end. Two props compose it:

- `bodyLayout="fill-last"` stacks the body's children: the leading children
  keep their natural height, and the last one takes the remaining height and
  owns its scrolling (a `scrollable` `List` transcript). The body itself stops
  scrolling. `PopoverDialogSurface` accepts the same layout.
- `footerPresentation="floating"` lays the footer over the body's block end,
  `footerOffset` (a branded `CssLength`, default the 16px container inset)
  from the panel's inline and block-end edges, on a transparent background.
  The modal panel is its positioning context. The default `docked` footer
  sits below the body as before.

An open dialog measures its footer (it follows a composer that grows, wraps,
or hides) and the body reserves that height plus the offset after its own inset,
with a matching `scroll-padding`. Flowing body content scrolls beneath the
floating footer and its end stays reachable above it; with `fill` or
`fill-last` the filling child's scrollport ends at the footer's top. Content
is never hidden beneath the footer.

To let a filling transcript scroll visibly beneath the floating footer, opt
its scroller in with `scrollClearance="block-end"` (a `scrollable` `List`, or a
`Pane`, as the `fill` or last `fill-last` child). The body then stops
reserving the footer below that child, so the child reaches the panel's block
end, and publishes the footer's clearance (measured height plus offset) as the
inherited `--kui-scroll-clearance-block-end` context. The child adds it to its
own block-end padding and `scroll-padding`: messages pass beneath the
transparent footer mid-scroll, the last message rests above the composer at
the end, and focus or `scrollIntoView` never leaves an item hidden beneath it.
The context is general: chrome that overlays a region's block-start or
block-end edge publishes `--kui-scroll-clearance-block-start` / `-end`, and a
scroll owner opts in per edge (see `docs/layout.md` "Scroll clearance"). A
dialog body clears any clearance inherited from the page.

Choose the offset like any other responsive value: the scaffold adds no
breakpoint. An 8px offset lines a composer up with the transcript's
content-item edges when the body has `bodyInset="none"` and list geometry;
`viewportGutter` and `footerOffset` can follow `deviceClass()` when a phone
needs tighter edges. Put a [`MessageComposer`](./message-composer.md) in the floating footer
with `footerInset="none"`: its raised frame and shadow lift it over the
transcript, and its field grows the measured footer. With `submitOnEnter` and
`wireMessageComposers(root)`, Enter sends through the same action as the Send button.

```tsx
<DialogSurface
  label="Assistant"
  height={remify(560)}
  viewportGutter={remify(8)}
  bodyInset="none"
  bodyLayout="fill-last"
  footerPresentation="floating"
  footerOffset={remify(8)}
  footerInset="none"
  footer={<MessageComposer submitOnEnter id="assistant-message" name="message" label="Message" placeholder="Ask about this build" trailing={<Button tone="brand" action="send-message">Send</Button>} />}
>
  <StateBanner title="Answers use the latest nightly build." tone="neutral" />
  <List gap="xs" controlInsets="tb" scrollable scrollClearance="block-end">
    {messages.map((message) => (
      <ContentItem bubble={message.mine ? 'end' : 'start'} appearance={message.mine ? 'brand-loud' : 'neutral'}>
        <Text variant="span">{message.text}</Text>
      </ContentItem>
    ))}
  </List>
</DialogSurface>;
```

### A floating title bar

`headerPresentation="floating"` lays the dialog's header (its title and close
control) over the body's block-start edge on the translucent chrome material,
`--kui-chrome-material-raised` (the raised panel surface at 80% opacity)
behind `--kui-chrome-material-filter` (a blur and saturation backdrop filter).
Content passing beneath the title bar reads as softened color, not as
competing text. The default `docked` header sits above the body as before.

An open dialog measures its header the same way it measures the footer (it
follows a title that wraps, text that grows, or a `withoutHeader` toggle).
The body reserves the measured height before its own inset, with a matching
`scroll-padding`, so flowing content starts below the title bar and scrolls
beneath it. Unmeasured (a dialog opened without `openDialog`), the header
stays docked rather than covering content.

To let a filling transcript scroll visibly beneath the title bar, make it the
body's only child (`bodyLayout="fill"`, or `fill-last` with no leading rows)
and opt its scroller in with block-start `scrollClearance`. The body then
stops reserving the header, so the child reaches the panel's block-start
edge, and publishes the header's height as `--kui-scroll-clearance-block-start`.
Leading `fill-last` rows (a notice above the transcript) keep the body's
reservation: they never sit beneath the title bar. Combined with a floating
composer and `scrollClearance="both"`, the transcript scrolls beneath both:

```tsx
<DialogSurface
  label="Release Thread"
  heading={<ToolbarText text="Release Thread" size="xlarge" description="Engineering · 5.2 candidate" />}
  height={remify(560)}
  viewportGutter={remify(8)}
  bodyInset="none"
  bodyLayout="fill"
  headerPresentation="floating"
  footerPresentation="floating"
  footerOffset={remify(8)}
  footerInset="none"
  footer={<MessageComposer submitOnEnter id="thread-message" name="message" label="Message" placeholder="Reply to the thread" trailing={<Button tone="brand" action="send-message">Send</Button>} />}
>
  <List gap="xs" controlInsets="tb" scrollable scrollClearance="both">
    {bubbles}
  </List>
</DialogSurface>;
```

Like a `Pane`'s overlay header, the title bar draws its divider as scroll
state: a 1px line along its bottom edge only while the body, or a filling
child that reaches beneath it, is scrolled away from its top, and none at
rest. The open dialog follows those scrollers (a nested scroller that starts
below the title bar never counts), and the line is an inset shadow, so it
never moves the header or the content.

The material turns opaque under `prefers-reduced-transparency: reduce` or
`prefers-contrast: more`, and where the browser lacks `backdrop-filter`; in
forced colors the header paints `Canvas` with a `CanvasText` bottom edge.

For a title with a short supporting line, pass a `ToolbarText` as the
`heading` (`heading={<ToolbarText text="Release Thread" size="xlarge" description="Engineering · 5.2 candidate" />}`).
On the floating title bar an untoned `ToolbarText` keeps AA by itself: its
title takes the normal text color and its description lifts halfway toward
it. Any other quiet copy you place there can fall below AA over the content
passing beneath it, so keep it in the body (see
[Accessibility › Chrome material](accessibility.md#chrome-material)).

Treat a dialog body as a `List` by default. When its rows or sections own their
standard list geometry, set `bodyInset="none"` so the dialog does not add a
second inset. Bare prose is still a list child: wrap it in `ListInsetText` so its
text edge receives the standard 8px margin + 1px transparent border + 8px
padding and aligns with bordered siblings. Reserve `compact` or `comfortable`
body insets for exceptional content that does not already have list/content-item
geometry.

## Non-modal dialogs: `PopoverDialogSurface`

`DialogSurface` is modal: it makes the page inert until it closes. When a dialog
should leave the page interactive and close on Escape or a press outside (a
status panel, a quick inspector), render `PopoverDialogSurface` instead of a
hand-built popover with application chrome CSS. It is a native
`popover="auto"` section with `role="dialog"` that owns Kerf's dialog chrome
(raised surface, border, large radius and shadow, and a backdrop) and the
same geometry props as a modal `DialogSurface`: `size`, `preferredWidth`,
`viewportGutter` (16px by default), `height` / `maxHeight`, and `bodyLayout`
(`flow`, `fill`, or `fill-last`).
Name it with `label` or `labelledBy`. To give it an accessible description,
pass `describedBy`, the id of the element that holds the summary. It renders as
`aria-describedby` on the `role="dialog"` root and usually names a title
`ToolbarText`'s `descriptionId`:

```tsx
<PopoverDialogSurface id="connection-details" labelledBy="connection-title" describedBy="connection-summary" bodyLayout="fill-last">
  <Toolbar label="Connection Details Heading" leading={<ToolbarText text="Connection Details" size="xlarge" id="connection-title" description="Connected to the build server." descriptionId="connection-summary" />} />
  {details}
</PopoverDialogSurface>;
```

`DialogSurface` takes the same `describedBy` for a modal dialog.

Open it with a control's `popoverTarget` (or `showPopover()`); the browser
places it centered in the top layer, light-dismisses it, and restores nothing
else, so move focus into it with `autofocus` on its first control when that
matters. A closed surface stays hidden; only the open one lays out.
`presentation="embedded"` renders the same surface in flow, with no top
layer and never wider than its container, for a catalog specimen or an inline
preview. In flow it draws its border without the drop shadow, which a
scrolling container would clip to a square box.

```tsx
<button type="button" popoverTarget="repository-status">Repository Status</button>
<PopoverDialogSurface id="repository-status" label="Repository Status" preferredWidth={remify(1024)} height={remify(640)} viewportGutter={remify(8)} bodyLayout="fill">
  <SplitView id="repo-split" label="Changes" list={list} detail={detail} />
</PopoverDialogSurface>;
```

For a request the person must answer, set `dismiss="manual"` (`popover="manual"`):
Escape and a press outside leave it open, and only its own controls
(`popoverTargetAction="hide"`) or `hidePopover()` close it. To dock it to a
region of the app instead of the viewport center, give it an `anchorName`, a
CSS dashed ident naming the element it belongs to (the shell's main column).
While open it sits centered on that element's bottom edge, inset by
`viewportGutter` and no wider than the element less both gutters. The
application names that element with a Pane's `anchorName` (see
`layout.md`), which layouts forward through `PaneConfig`. Engines without
CSS anchor positioning keep the centered placement. Neither prop applies to an
embedded surface.

```tsx
<PopoverDialogSurface id="file-request" labelledBy="file-request-title" dismiss="manual" anchorName="--app-main" preferredWidth={remify(480)}>
  {request}
</PopoverDialogSurface>;
```

Use `DialogSurface` whenever the task must block the page.

## Pinnable panels: `PinnablePopoverSurface`

A panel the person may keep open while working (a component library, a
palette, a quick inspector) starts as a transient popover and becomes a
floating panel when pinned. Render `PinnablePopoverSurface` instead of a
hand-built draggable panel. It takes the same geometry props as
`PopoverDialogSurface` (`size`, `preferredWidth`, `viewportGutter`, `height`
/ `maxHeight`, `bodyLayout`) and owns its header: the `label` title, optional
`headerActions`, a Pin toggle (`aria-pressed`), and Close. Call
`wirePinnablePopover()` once for its behavior:

- **Transient** (the default). It opens below the control whose
  `popoverTarget` names it (or the `anchor` option), above it without room
  below, start-aligned and kept inside the viewport gutter. Escape or a press
  outside it and its opener closes it.
- **Pinned** by its Pin toggle or `pinPopover(surface)`. It no longer closes on
  a press outside; Escape (with focus inside it), Close, or `hidePopover()`
  still close it. Pinned state and placement survive closing and reopening.
- **Moved** by dragging its header, or with the arrow keys on its focused title
  (8px a press, 40px with Shift; the `step` and `largeStep` options).
  Moving a transient surface pins it. It stays inside the viewport gutter,
  and after a window resize it is clamped again; when the window has room it
  returns to where the person put it.
- **Resized** from its corner while pinned, or from the optional
  `resizeFromBottom` handle by pointer or arrow keys in either state, within
  the viewport caps. Bottom-edge resizing keeps the current pin state; the
  chosen size survives closing, reopening, and unpinning.

`minHeight` accepts a branded `CssLength` and protects fixed controls plus a
useful content region while resizing. CSS resolves the length and caps the
minimum by `maxHeight` and the available dynamic viewport. Resizable overlays
default to 160px; raise it when fixed header controls and a few visible rows
must stay usable. Keyboard resize reports the actual
constrained box, so stored height agrees with what the person sees.

The surface is `popover="manual"`, so the controller provides its light
dismiss; changing an `auto` popover into a pinned one is not possible while
it is open. The title is the move handle: a focusable button named by the
label, whose accessible description (`moveDescription`) explains the drag
and the keys. The default adds that moving pins the surface only when it is
`pinnable`; a persistent surface is always pinned. Focus stays where the person puts it, as with any non-modal
popover; give its first control `autofocus` to move focus in on open.

The application owns storage. `onChange` reports `{ pinned, placement, reason }`
whenever the person or `pinPopover` pins, unpins, moves, or resizes it
(`placement` is `{ x, y, width?, height? }` in viewport px, or `null` before
a placement or size is saved; transient surfaces restore only its size); a clamp after a window resize is not reported. Pass the stored
values back as `pinned` and `placement` to restore it. `isPopoverPinned()`
reads the current state.

```tsx
<button type="button" popoverTarget="library">Library</button>
<PinnablePopoverSurface id="library" label="Library" size="small" maxHeight={remify(480)}>
  <List>{rows}</List>
</PinnablePopoverSurface>;

const stop = wirePinnablePopover(document.getElementById('library')!, {
  pinned: saved?.pinned,
  placement: saved?.placement ?? undefined,
  onChange: (change) => store(change),
});
```

### Persistent floating panels

A panel that an application control shows and hides — a feature detached from
a sidebar into a floating window — takes two props:

- `pinnable={false}` renders it always pinned, with no Pin toggle. It never
  re-anchors below an opener or closes on a press outside, and
  `pinPopover(surface, false)` does nothing. It still drags by its title,
  moves with the arrow keys, resizes, and stays inside the viewport gutter, and
  `onChange` still reports moves and resizes.
- `closable={false}` omits the header Close button. The application hides it
  (`hidePopover()`, or a `popoverTarget` toggle that it owns), and Escape no
  longer closes it unless `wirePinnablePopover` is given `closeOnEscape: true`.
  `closeOnEscape: false` likewise turns Escape off for a closable surface.

`headerActions` stay in the header (a Reattach or Dock control), and the title
stays the accessible move handle. Opened with nothing stored, a persistent
panel appears centered; pass its stored `placement` to restore it.

```tsx
<PinnablePopoverSurface
  id="announcer"
  label="Announcer"
  pinnable={false}
  closable={false}
  headerActions={
    <ToolbarControlGroup appearance="borderless" single>
      <ToolbarButton ariaLabel="Reattach" icon={<LucideIcon icon={PanelLeftClose} name="panel-left-close" size="m" />} action="reattach" />
    </ToolbarControlGroup>
  }
>
  {announcer}
</PinnablePopoverSurface>;
```

The controller keeps its pinned state, placement, and the Pin toggle's
`aria-pressed` across application re-renders. An application that closes the
panel after a task (a drop from a library) checks `isPopoverPinned()` first.
`presentation="embedded"` (with `pinned` for the pinned look) renders it in
flow for a catalog or an inline preview, with its border and no drop shadow;
`wirePinnablePopover` leaves an embedded surface alone.

Wrap one `PopupMenu` (or another single `wa-dropdown`) with `PopupSurface`. `inset="none"` removes menu
padding for a child that already owns row insets, `compact` uses 4px, and
`standard` uses the shared 8px surface inset. Keep the menu trigger named. A raw
`wa-dropdown` should keep `data-morph-skip-children` when its upgraded light-DOM
items must retain identity across Kerf rerenders; a `PopupMenu` already
protects its own open state from the morph.

`openDialog` installs the document listeners every `DialogSurface` needs
(close requests, motion, and, while each dialog is open, chrome measurement,
the floating header's divider, the bottom sheet's keyboard clearance and
grabber, and restoring that measured state after an application re-render).
Import `@kerfjs/ui/surface-scaffold/register` once when a dialog may be opened
without `openDialog` and should still take close requests. Rendering a
`DialogSurface` has no side effects and registers no custom element.

`PinnablePopoverSurface bodyInset` uses the shared surface inset vocabulary: `default` keeps 8px body clearance, `none` delegates all clearance to the body content, and `comfortable` uses the container inset. Use `none` for edge-to-edge scrolling columns whose rows own their own insets.
