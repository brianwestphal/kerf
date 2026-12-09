# 23. App and dialog layouts

**Status: Shipped.** The device-class foundation and all four layouts
(`NavStack`, `SplitView`, `Workbench`, `TabNavigator`) plus the AI
layout-selection guidance are implemented as opt-in `@kerfjs/ui` subpaths. This
document remains the design source of truth; the ratified public names and the
declarative + wire model below match what shipped. The consumer-facing decision
guide is [`ui/docs/app-layouts.md`](../ui/docs/app-layouts.md), and each layout
has its own consumer doc under `ui/docs/`. Every shipped application-layout
component is represented in the machine-readable catalog with a focused UX-demo
route and three-engine browser coverage.

## 1. Motivation

`@kerfjs/ui` today ships composable geometry primitives — `.kui-pane`,
`ResizableRegion`, `TabBar`, `TabBarItem` (see [`layout.md`](../ui/docs/layout.md)) —
but no opinionated, whole-screen layouts. Every real app therefore hand-rolls
the same four or five shells: a pushed/popped navigation stack, a list-detail
split, an IDE-style multi-panel workspace, and a mobile bottom-tab scaffold. It
also hand-rolls breakpoint detection, usually as ad-hoc `matchMedia` calls
scattered through the app.

The goal is first-class, tree-shakeable layouts that:

1. encode the responsive presentation rules that are otherwise re-derived per
   app (when a list-detail becomes a full-screen modal, when a stack's toolbar
   cross-fades, when a sidebar collapses to an overlay);
2. build on the existing pane/resizable primitives rather than replacing them;
3. share one reactive **device-class** signal so an app queries the current size
   / orientation / viewport-segment class once, reactively, instead of wiring
   `matchMedia` by hand;
4. come with AI guidance that maps a data + interaction + device situation to a
   recommended layout.

Everything is opt-in and per-subpath, so an app that imports only `NavStack`
pays for `NavStack` alone. The core runtime stays layout-free; these are
`@kerfjs/ui` concerns.

## 2. Device classes — the foundation

Every layout below chooses its presentation from the current device class, so
the detection mechanism ships first and the layouts depend on it.

### 2.1 The class space

A device class is the product of a **size bucket** and an **orientation**, plus
awareness of **multiple viewport segments** (foldables / dual-screen):

- Size buckets: `xs-mobile`, `mobile`, `tablet`, `desktop`, `xl-desktop`.
- Orientation: `portrait`, `landscape`.
- Segments: the count reported by `@media (horizontal-viewport-segments: N)` and
  `(vertical-viewport-segments: N)`; `1` on ordinary devices.

Default breakpoints (minimum width in px; the JS signal takes an override map
per reader, and the same defaults are mirrored as the `--kui-bp-*` CSS custom
properties so CSS media queries read the same numbers — the custom properties
are a mirror, not an input to the JS logic):

| Bucket       | Min width       | Typical device               |
| ------------ | --------------- | ---------------------------- |
| `xs-mobile`  | 0               | small phones (< 360px)       |
| `mobile`     | 22.5rem (360px) | phones                       |
| `tablet`     | 45rem (720px)   | tablets, small split windows |
| `desktop`    | 64rem (1024px)  | laptops / desktops           |
| `xl-desktop` | 90rem (1440px)  | large / wide desktops        |

Orientation is derived from the viewport's own dimensions — `portrait` when
`innerHeight > innerWidth`, otherwise `landscape` — not from a
`(orientation: …)` media query. Segments come from the Viewport Segments media
features, feature-detected by probing `matchMedia` for 4, 3, then 2 segments
(absent on most engines → treated as a single segment).

### 2.2 Shipped API — `@kerfjs/ui/device-class`

Reactive, signals-based (kerf has no hooks; a device class is a
`ReadonlySignal`, not a `useX`). `ui/docs/device-class.md` is the consumer
reference.

```ts
import {
  classifyViewport,
  DEFAULT_BREAKPOINTS,
  deviceClass,
  type DeviceClass,
} from "@kerfjs/ui/device-class";

function deviceClass(options?: {
  breakpoints?: Partial<DeviceBreakpoints>; // override any default threshold
  ssr?: Partial<Viewport>; // viewport assumed without a DOM
}): ReadonlySignal<DeviceClass>;

interface DeviceClass {
  size: "xs-mobile" | "mobile" | "tablet" | "desktop" | "xl-desktop";
  orientation: "portrait" | "landscape";
  segments: number; // horizontal viewport segments, ≥ 1
  verticalSegments: number; // ≥ 1
  handset: boolean; // size ∈ {xs-mobile, mobile}
  compact: boolean; // handset || (tablet && portrait) — "one pane at a time"
  atLeast(size): boolean; // e.g. device.value.atLeast('tablet')
}

function classifyViewport(
  width: number,
  orientation: DeviceOrientation,
  segments?: number, // default 1
  verticalSegments?: number, // default 1
  breakpoints?: DeviceBreakpoints, // default DEFAULT_BREAKPOINTS
): DeviceClass;
```

- **One shared viewport source.** The first `deviceClass()` call in a browser
  installs a single `resize` + `orientationchange` listener pair on `window`
  and a shared viewport signal; every later reader derives a `computed` from it.
  The listeners are **not** reference-counted or torn down — there is only one
  viewport, so they stay installed for the life of the page.
- **Per-reader breakpoints.** `deviceClass({ breakpoints })` merges the override
  onto `DEFAULT_BREAKPOINTS` for that reader only.
- **Pure core.** `classifyViewport(...)` is DOM-free and directly unit-tested,
  mirroring how `list-render-state.ts` reifies the reconciler's state machine.
- **SSR.** Without a DOM, `deviceClass()` returns a `computed` over a fixed
  snapshot: `options.ssr` merged onto a 1024×768, one-segment default
  (`desktop` / `landscape`). There is no hydration step — that signal never
  changes; a `deviceClass()` called in the browser reads the real viewport.

**Implementation:** ticket **device-class foundation** (see §8). Everything else
depends on it.

## 3. Layout primitives

Each layout is a `@kerfjs/ui` component returning `SafeHtml` plus, where it owns
interactive lifecycle, a disposer-returning `wire…()` helper — the package's
established "state/policy in the app, eventful behavior in disposer-returning
wiring" contract. Each has its own subpath and CSS side-effect boundary.

### 3.1 Navigation stack — `NavStack` (`@kerfjs/ui/nav-stack`)

Views pushed and popped with an animated horizontal slide (iOS-style): the
incoming view slides in from the trailing edge while the outgoing view parks and
darkens slightly; back reverses it. Chrome and content animate separately — the
**top toolbar and optional bottom toolbar cross-fade** while the **main content
slides** (the pattern already used on several `~/Documents/hotsheet2` dialogs).

- Top toolbar is standard; it can be **hidden** in rare cases, and show/hide is
  itself animated. Bottom toolbar is optional.
- The top toolbar is a real `Toolbar`: the back control (a contained, bordered
  `ToolbarControlGroup`) and the active view's `toolbar.leading` groups lead,
  and `toolbar.trailing` fills the trailing zone. The title (`ToolbarText`)
  leads, left-aligned, at the root; once the stack has depth it centers in a
  `balanced` toolbar, keeps the root title's text color, and truncates before
  it reaches a control, unless the
  view supplies `toolbar.center`, which keeps the title leading. `toolbarConfig` supplies defaults
  for the `ToolbarConfig`
  (`dividerSides`, `centerAlign`, `responsive`, `responsiveAt`,
  `safeAreaEdges`) plus `label`, `titleSize`, and `headingLevel`; `backIcon`
  and visible `backText` configure the back control. Defaults keep the original
  bar: no divider, the standard Toolbar height (a 44px band with 8px padding), top and side safe-area edges claimed, an
  `xlarge` title at the root that steps down to `large` beside the back
  control (a Workbench panel's stack keeps `large`), and an icon-only chevron labeled `backLabel` (KF-435SC2:
  NavStack rebuilt on the real Toolbar with forwardable configuration).
- A **single-pane layout is a `NavStack` with one entry** — no separate
  primitive; the doc and guidance say so explicitly.
- Applicable at every device size and inside dialogs of every size.
- Honors reduced motion (cross-fade/slide collapse to instant) and restores
  focus into the new top view after a push/pop.
- A view's `toolbar` and `bottomToolbar` are structured Toolbar configurations.
  `toolbar` can override stack-wide `toolbarConfig` defaults. Views share the
  `NavPane` content/chrome contract with static Workbench panels: `header` and
  `footer` with `headerList` / `footerList` configuration, plus `pane`
  (`PaneConfig`). When any of these pane fields is present, the view renders a
  Pane with pinned header/footer around its scroll area; that chrome slides
  with the view. A plain view keeps a direct scroll area. Top and bottom
  toolbars still cross-fade separately.

**Ratified rendering model (declarative + wire).** Consistent with every other
`@kerfjs/ui` component, the app owns the stack as a `signal<NavStackView[]>`;
`NavStack({ views })` renders it as `SafeHtml` (all views stacked, the last
active), and `wireNavStack(root, { onBack })` animates the push/pop transition
and cross-fades the chrome, moves focus into the new top view, and restores the
revealed view's remembered descendant on pop. A consumer can mark the preferred
initial target with `data-nav-focus`; the helper otherwise uses the first
focusable descendant or the view container. It returns a disposer. Back is a
delegated control; the app's `onBack` pops its own signal. This replaces the
earlier imperative `navStack({ root }).push()` sketch.

```ts
const views = signal<NavStackView[]>([{ key: 'home', toolbar: { title: 'Home' }, content: <HomeView/> }]);
// render: <NavStack id="nav" label="Detail flow" views={views.value} />
// once: const dispose = wireNavStack(root, { onBack: () => views.value = views.value.slice(0, -1) });
// push: views.value = [...views.value, { key: id, toolbar: { title: 'Detail' }, content: <DetailView id={id}/> }];
```

**Implementation:** ticket **NavStack layout**.

**Overlay chrome (KF-1N0S19: a translucent NavStack top bar laid over the
active view).** `chromePresentation` (`"docked"`, the default, `"overlay"`, or the transparent `"clear"`;
the `NavStackChromePresentation` type) is the NavStack counterpart of
`Pane.headerPresentation` (§3.7) and reuses its chrome material, fallbacks,
and contrast rule (`ui/docs/accessibility.md` "Chrome material"). The root
carries `data-chrome-presentation="overlay"` only while the top toolbar is
shown. `SplitView`'s `compactStack` forwards it, and a Workbench navigation
panel's `navStack` spreads it through.

Resolved decisions:

- **Vocabulary.** `docked` / `overlay`, matching the Pane, rather than a new
  `translucent` value: the two presentations are one family, and the material
  is a token any theme can make opaque.
- **Who measures: `wireNavStack`, not `wireScrollDividers`.** The NavStack
  helper already owns the chrome lifecycle, including the cross-fade copies it
  creates. Every interactive stack already wires it for the back control, and
  measurement stays independent of whether scroll dividers are wired. A
  `ResizeObserver` reads the live chrome's border box (the border box, so a
  forced-colors edge counts). The helper publishes it on the root as the
  stack-private `--_kui-nav-stack-chrome-block-size`, with the wiring-owned
  `data-chrome-overlay="measured"` gate. A first chrome is measured at once; a
  replacement chrome keeps the last size until the observer reports it after
  layout. A `MutationObserver` on the root (its child list and its
  presentation, gate, and `style` attributes) follows `hideToolbar` toggles,
  presentation changes, and a re-render that strips the published state, and
  restores it before paint. Unwired, or with `hideToolbar`, the chrome stays
  docked.
- **How views clear it: the edge context, not scroll clearance.** Measured,
  the viewport's `--kui-edge-inset-block-start` becomes the chrome's height
  (docked, it is `0px` because the chrome owns that edge). This is UIKit's
  model, where a translucent bar extends the child's safe area. A plain view
  pads and scroll-pads by it, and a sole Pane, the case the ticket asked about,
  clears it automatically through its own safe-area start (its content, or its
  header when it has one). A nested layout hands it on. Using
  `--kui-scroll-clearance-block-start` instead would have needed an opt-in on
  every child and double-counted with an app's own `scrollClearance`.
- **Safe area.** The chrome keeps claiming the top safe area, and its toolbar
  pads for it. The measured border box therefore already includes the inset,
  and views clear chrome plus safe area exactly once.
- **Cross-fade copies.** Copies are never measured. They are already
  absolutely positioned over the top edge and carry the chrome class, so they
  paint the same material while they fade. The clearance follows the live,
  incoming chrome, so the incoming view settles at its final position. Both
  depths' chromes measure the same (a 44px control band with 8px above and
  below), so the outgoing view does not shift mid-slide.
- **Classic scrollbars.** Like the overlay Pane header (KF-ZZAVRW: an overlay
  header leaves a classic scrollbar uncovered), the chrome stops short of a
  space-taking scrollbar. `wireNavStack` measures the active scroller's
  scrollbar (`offsetWidth - clientWidth - borders`): the view itself, or a sole
  header-less Pane's content. A Pane with a header, or a nested layout, starts
  its scroller below the chrome, so there is nothing to clear. The helper
  publishes it as `--_kui-nav-stack-scrollbar-inline-size`, and the measured
  chrome's `inset-inline-end` takes it. It re-measures when the scroller's
  content box changes (a scrollbar appearing or leaving) and on every push or
  pop.
- **Bottom toolbar.** Shipped separately as `bottomToolbarPresentation`
  (KF-Z4NSDF, below).

Verification: `ui/tests/unit/nav-stack.test.tsx` covers the markup, publish,
resize, restore, and dispose. It walks docked → overlay → replaced chrome →
removed → restored → docked, and covers copy exclusion and the
no-`ResizeObserver` path. `ui/tests/unit/nav-stack-css.test.ts` pins the
declarations. `ui/tests/browser/overlay-nav-stack.spec.ts` runs in Chromium,
Firefox, and WebKit and covers geometry for a plain view and a pushed sole
Pane, mid-push clearance, the safe area, `scrollIntoView`, the divider, the
unwired fallback, the restore, and contrast in both schemes. In Chromium it
also covers forced colors and reduced transparency.

**Overlay bottom toolbar (KF-Z4NSDF: a translucent NavStack bottom toolbar
laid over the active view).** `bottomToolbarPresentation` (`"docked"`, the
default, `"overlay"`, or the transparent `"clear"`; the `NavStackBottomToolbarPresentation` type) mirrors
the overlay chrome at the block-end edge. The root carries
`data-bottom-toolbar-presentation="overlay"` whenever the prop asks for it; the
wiring decides whether there is a toolbar to lay over the view. `SplitView`'s
`compactStack` forwards it, and a Workbench navigation panel's `navStack`
spreads it through.

Resolved decisions:

- **A separate prop, not a widened `chromePresentation`.** One prop per edge
  follows `Pane.headerPresentation` and `DialogSurface.footerPresentation`, so
  `chromePresentation` keeps meaning the top chrome and the change is
  non-breaking. An app overlays either bar alone or both.
- **One measurement model for both edges.** `wireNavStack` keeps a table of
  overlay edges (presentation attribute, live element selector excluding
  `data-nav-chrome-copy`, gate, published size, scrollbar size, and the sole
  Pane slot that keeps its scroller clear of that edge). The bottom edge
  publishes `--_kui-nav-stack-bottom-block-size` with the
  `data-bottom-toolbar-overlay="measured"` gate, through the same border-box
  `ResizeObserver` and root `MutationObserver`, so replacement, removal, a
  stripped gate, and disposal behave exactly as at the top. With no bottom
  toolbar (a view without one and no stack fallback) it stays docked.
- **How views clear it.** Measured, the viewport's `--kui-edge-inset-block-end`
  becomes the toolbar's height, outranking the docked rule that zeroes it
  while a live toolbar exists. A plain view pads and scroll-pads by it; a sole
  Pane adds it to its content's block-end inset, or to its footer's when it
  has one, so the footer rests just above the toolbar; a nested layout hands
  it on.
- **Safe area.** The toolbar keeps claiming the bottom safe area and its
  toolbar pads for it, so the measured border box (with the always-present
  1px divider border) includes the inset and views clear it exactly once.
- **TabNavigator.** A scene hands its NavStack a zero block-end inset (the tab
  bar owns the bottom safe area), so a stack's overlay toolbar inside a tab
  sits just above the tab bar, measures without a safe area, and clears only
  its own views. With an overlay tab bar (KF-C3V8B7, below), the scene hands
  the bar's height on instead, and the stack's toolbar pads for it as for a
  safe area: its controls sit just above the tab bar.
- **Classic scrollbars.** The active scroller is measured once; each overlaid
  edge publishes the scrollbar size only when that scroller's track lies
  beneath it (`--_kui-nav-stack-bottom-scrollbar-inline-size`). A sole Pane
  with a footer ends its scroller above the toolbar, so nothing is published
  for the bottom edge.
- **A List inside a Pane must not shrink.** A Pane's content is a flex column,
  and a non-scrolling List there used to shrink to the content box while its
  rows overflowed it. A scroller's block-end padding follows its in-flow
  children's boxes, not their overflow, so the last row could never scroll
  clear of the toolbar (or of a bottom safe area). The List now keeps
  `flex-shrink: 0` in that context, from its own stylesheet.
- **Contrast.** An untoned `ToolbarText` lifts as in the top chrome. A
  default-tone `ToolbarControlGroup`'s quiet control color over its own
  translucent fill measured about 3.0:1 (light) and 3.5:1 (dark) over the
  worst-case backdrop, so in either overlaid bar (top chrome included) its
  controls take `--kui-color-text`, from the group's own stylesheet. In
  forced colors the toolbar paints `Canvas` and its top border becomes a
  `CanvasText` edge.

Verification: `ui/tests/unit/nav-stack.test.tsx` covers markup independence
from `chromePresentation`, publish, resize, both edges at once, no toolbar,
restore, a docked → overlay → replaced → removed → restored → docked walk, copy
exclusion, and per-edge scrollbar publication. `ui/tests/unit/nav-stack-css.test.ts`
pins the declarations. `ui/tests/browser/overlay-nav-stack-bottom.spec.ts`
runs in Chromium, Firefox, and WebKit: a plain view, a pushed sole Pane holding
a List, a Pane footer, the bottom safe area, a NavStack inside a TabNavigator
scene, `scrollIntoView`, the divider, the unwired fallback, the restore, and
contrast of the status, its description, a control, and the top chrome's back
control in both schemes; Chromium also covers forced colors and reduced
transparency, and Chromium and WebKit increased contrast.
`ui/tests/browser/overlay-nav-stack-classic-scrollbar.spec.ts` covers the
bottom toolbar's classic-scrollbar edge, and
`ui/tests/browser/app-layout-catalog.spec.ts` the catalog's Overlay Chrome
example.

### 3.2 List-detail (split view) — `SplitView` (`@kerfjs/ui/split-view`)

Two panes — a list and a detail — side by side, with an **optionally resizable
separator** (with min/max limits). `SplitView` (Apple's term) is the only
public name.

Responsive presentation (device-class driven, but **the app passes the class
in** — `SplitView` does not read `deviceClass()` itself):

- **desktop / xl-desktop / landscape tablet / multi-segment devices:** both panes
  visible; with `resizable`, the list pane is a `ResizableRegion` whose
  separator resizes within limits.
- **compact (handset or portrait tablet):** the split collapses to a `NavStack`
  — the list is the root view and, while `detailActive` is true, the detail is
  pushed over it.
- **as a dialog:** on desktop it is an inline two-pane dialog; on portrait tablet
  it presents as a full-screen modal; on landscape tablet it covers a large
  fraction of the base app without necessarily going full screen (§4).

Shipped shape — a declarative component; interactivity composes existing wires
(`wireResizableRegions` for the separator, `wireNavStack` for the compact back):

```tsx
const device = deviceClass();
// render:
<SplitView
  id="mail"
  label="Mail"
  list={<MessageList />}
  detail={<MessageDetail id={selected.value} />}
  compact={device.value.compact} // collapse to a NavStack on compact classes
  detailActive={selected.value != null} // compact: detail pushed over the list
  listTitle="Inbox"
  detailTitle="Message"
  resizable={{ size: 320, min: 220, max: 480 }} // omit → fixed split
/>;
// once: wireResizableRegions(root, …); wireNavStack(root, { onBack: () => (selected.value = null) });
```

`SplitViewProps` also takes `backLabel` (default `"Back"`), `className`, and
`slot`.

Both inner components stay configurable through `SplitView` (KF-NX84V0:
SplitView forwards ResizableRegion and NavStack configuration), with every
option defaulting to the component's own default:

- `resizable` (`SplitViewResizable`) forwards the list `ResizableRegion`'s
  `separator`, `handleIcon`, `contentOverflow`, and collapse options
  (`collapsed`, `transitioning`, `collapseMotion`, `restoreControl`,
  `restorePosition`). A collapsed list snaps to zero, leaves the tab order and
  accessibility tree, and the detail fills the split; the app owns the flag
  and the restore control. `axis`, `edge`, `presentation`, and
  `responsiveFillAt` are fixed by the split's geometry and not forwarded.
- `compactStack` (`SplitViewCompactStack`) forwards the compact `NavStack`'s
  `toolbarConfig`, `backIcon`, `backText`, `hideToolbar`, and persistent
  `bottomToolbar`, and `chromeDividers`, and its `list` / `detail` entries
  (`SplitViewCompactViewToolbars`) give each view a structured `toolbar`
  (`leading`, `center`, `trailing`) and `bottomToolbar`.

**Implementation:** ticket **SplitView (list-detail) layout**. Depends on
NavStack (it reuses it on compact classes).

### 3.3 Multi-panel / IDE — `Workbench` (`@kerfjs/ui/workbench`)

The "Xcode-like" layout: a **left rail**, a **right rail**, and a **bottom
drawer**, each independently **collapsible**, around a central work area. Any of
the three may be absent (a left-rail-only variant is common).

**Name.** Shipped as **`Workbench`** (§7) — it reads as a tool/IDE workspace,
does not collide with the existing `TabBar`/`TabBarItem`/`ResizableRegion`
vocabulary, and avoids the PWA-loaded "app shell" term.

- Rails collapse with the **instant-width / sliding-content** animation proven in
  hotsheet2's `app-shell.css` and in the kerf UX demo catalog sidebar (KF-7QKJRK,
  the instant-width / sliding-content sidebar collapse): the panel's grid track
  snaps instantly (one reflow) while its fixed-width content slides via a
  composited `transform`, clipped by the shell's overflow — never a per-frame
  width animation. The bottom drawer uses the vertical analogue while anchoring
  its fixed-height content to the shell's stable bottom edge, so the layout
  origin cannot move underneath the transform transition.
- **The collapse is pure CSS.** The app owns each panel's `collapsed` flag and
  re-renders; the component reflects it as `data-collapsed` and the stylesheet
  animates the change. No wire is involved.
- **Rails overlay on small screens by default (KF-H60XYP).** A rail's
  `responsiveOverlayAt` defaults to `narrow` (704px of Workbench width;
  `never` opts out), so below it a sidebar covers the work area and any open
  drawer instead of sitting beside it; with `wireWorkbench` only one overlay
  is open at a time. The drawer keeps its opt-in. On a compact (448px)
  Workbench an overlay rail fills the Workbench less a 44px dismiss strip
  (`--kui-workbench-overlay-dismiss-margin`) on the side away from its edge;
  `compactOverlay: "full"` makes a rail fill it (per rail).
- **Compact main navigation.** Use Workbench's `compactNavigation` when a
  right-rail inspector should push views over the work area on phones. The
  app owns the stack. Workbench keeps the main view and its toolbar mounted,
  presents the left rail as an overlay, and leaves an inline drawer docked
  below the stack. `wireWorkbench` measures the container and wires Back and
  focus restoration through NavStack. See the
  [Workbench guide](../ui/docs/workbench.md#compact-work-area-navigation).
- **Panel toolbars follow the panel (KF-6GVPW7: toggles were hand-placed, so
  the catalog showed each rail toggle twice while the rails were open and
  put toggles where the guidance does not).** A panel may take a `toolbar`
  (`title`, `leading`, `center`, `trailing`, `toggle: { action, name,
showLabel?, hideLabel? }`, where `name` is the title-style panel name,
  such as "Navigator", that labels the toggle group and completes "Show
  Navigator" / "Hide Navigator" — KF-EJ32ZH: lowercase names produced
  sentence-style accessible names) and the work area a `mainToolbar` /
  `mainBottomToolbar`, each also taking the `Toolbar`'s configuration
  (`ToolbarConfig`: `dividerSides`, `centerAlign`, `responsive`,
  `responsiveAt`, `safeAreaEdges` — KF-A29R9B: the dividers were hard-coded,
  leaving CSS as the only way to drop one; since KF-YK36YF no toolbar draws a
  divider by default and the Panes draw scroll dividers, §3.7); the Workbench composes each as a
  `Toolbar` over a `Pane` (`ui/src/components/layout/workbench/internal/workbench-toolbars.tsx`). Those `Pane`s and
  the work area's header/footer `List`s forward configuration the same way
  (KF-SEQV4K: they were hard-coded, so a navigator rail could not make its
  scrolling slot a `nav` landmark without restyling): a panel's `pane` and the
  Workbench's `mainPane` take `PaneConfig` (`contentElement`, `contentLabel`,
  `separators`, `safeAreaEdges`, `chromeDividers`, and later `appearance`, `background`, `tint`, `deepInset`, `scrollClearance`, `headerPresentation`, `tabIndex`, `outlined`), `mainHeaderList` / `mainFooterList` take
  `ListConfig` (`gap`, `hAlign`, `vAlign`, `dividerSides`, `textInsets`,
  `controlInsets`), and a `CollapsiblePanel` takes `pane` too. `wireWorkbench`
  publishes the block-end space covered by its floating restore corners on
  the main region (KF-9ZG865). The main region's scroller can opt in with
  `scrollClearance="block-end"`, including a Pane in a NavStack view.
  An omitted or `undefined` field uses the component's default. Open, a
  panel's toolbar places its
  groups in leading, center, and trailing zones, with the standard toggle last.
  Mark a `ToolbarControlGroup` with `relocateOnCollapse` to keep it available
  when closed; pass marked groups directly or in arrays, so the render-time
  marker remains visible. Closed, unmarked groups stay behind (inert) and
  marked groups follow zone order into the work area before the toggle: a left rail's
  lead `mainToolbar` before its title, a right rail's end it, and a drawer's
  trail `mainBottomToolbar`, else float in a `FloatingToolbar` in the work
  area's corner (a rail without a `mainToolbar` floats its groups the same
  way). The move is decided at render time from `collapsed` — moving DOM
  nodes at wire time would fight the morph — and each toggle carries a
  stable `data-key` (as does each labeled relocatable group, keyed by its
  `label` unless the app supplies one; KF-KHTDC2: a focused relocated
  control keeps its node when groups join or leave the relocated set) so the
  morph never reuses a focused toggle's button for
  another control. `wireWorkbench` keeps focus with the toggle across the
  move: closing from the panel's toggle focuses the relocated one, and
  opening from the work area focuses the panel's own (a focused toggle the
  render removes is remembered through a capture `click` listener for a
  couple of frames, since the app's render may land before or after the
  collapse effect). An app `restoreControl` still wins over the floating
  fallback.
- **A collapsed panel's content is inert (KF-0WARYA: a collapsed rail or
  drawer kept its controls in the Tab order, and focusing one scrolled the
  clipped panel so its hidden content slid back over the work area).** The
  panel's `.kui-workbench__panel-content` wrapper renders `inert` whenever
  `collapsed` is true, straight from the markup, so no wire is needed: neither
  Tab nor assistive technology reaches a control that has slid out of view,
  and nothing can scroll it back into view. `inert` does not affect rendering,
  so the slide-out still animates, and the `restoreControl` sits outside the
  content (and the resize handle already leaves the tab order), so both stay
  as reachable as before. Expanding removes the attribute in the same render.
  The labeled rail/drawer itself also renders `inert` and `aria-hidden="true"`
  while collapsed (KF-JJ2MQR: with only the content inert, the collapsed
  `aside`/`section` stayed in the accessibility tree as an empty labeled
  landmark a screen-reader user could still land on). Its separator is
  already hidden and `display: none` while collapsed, so nothing reachable
  moves into the hidden subtree, and the three collapsible families now hide
  a collapsed panel the same way.
  With `wireWorkbench` given the panel's `collapsed` signal, focus inside a
  closing panel is handed back as described below; an app that closes a
  panel without it owns that focus move.
- **Panels are fixed-size by default.** A panel's `size` sets the rail width or
  drawer height in px (overriding the CSS default). Panels reuse `ResizableRegion`'s
  presentation vocabulary as options — `separator` (`auto` | `hidden`),
  `collapseMotion` (`none` | `slide` | `fade-slide`), `contentOverflow`
  (`clip` | `auto` | `visible`), `presentation` (`inline` | `overlay` |
  `hidden`) — plus an optional `restoreControl` shown in a safe-area-aware
  corner (`restorePosition`) while the panel is collapsed. The corner is the
  Workbench's own (KF-TXP944: it was `position: fixed` to the viewport, so an
  embedded Workbench floated it over the UX catalog's footer). It is
  absolutely positioned against the Workbench (a rail's) or the center column
  (the drawer's, so it never covers an expanded rail), inset by
  `--kui-workbench-restore-inset` plus that container's safe-area edge
  insets; the Workbench is `isolation: isolate`, so its overlay and restore
  z-indexes stack within it. A collapsed rail's control floats above an
  expanded inline bottom drawer instead of over it (KF-GBETFJ: the drawer's
  column reaches the Workbench's bottom corners once the rail collapses, so
  the control sat on the drawer's content). It reuses the standalone
  `CollapsiblePanel` anchor: the Workbench sets `anchor-scope:
--kui-restore-drawer`, an expanded `data-presentation="inline"` drawer
  publishes `anchor-name: --kui-restore-drawer` (at `:where()` specificity,
  so each responsive-overlay container query's `anchor-name: none` wins
  while the drawer presents as an overlay), and a rail's control — a direct
  child of the Workbench — takes `inset-block-end: calc(inset +
anchor(--kui-restore-drawer top, <safe-area fallback>))` with
  `position-visibility: always`. The corner returns when the drawer
  collapses; an engine without anchor positioning keeps the corner; an open
  overlay drawer covers the control like any overlay; and a drawer inside a
  nested Workbench in the work area is scoped to that Workbench, so it moves
  only its own rails' controls. The drawer's own control never anchors. A
  `FloatingToolbar` may host the control: the
  `FloatingToolbar` resolves its inset from its `--kui-floating-toolbar-inset`
  token (a private `--_kui-floating-toolbar-inset`), and in a restore corner
  it zeroes that token itself at zero specificity (KF-02AZVQ: the corner no
  longer writes the toolbar's public token), so the toolbar floats from the
  corner's point instead of doubling the inset while its own `inset` still
  wins; its `position` should match `restorePosition`.
- **Resizing is opt-in and configurable per panel (KF-2FG7VB: drag-resizable
  Workbench rails).** `resizable: true | { min, max }` (defaults: rails
  180–480px, drawer 120–480px) gives the panel a separator on its inner edge
  with the `ResizableRegion` handle contract (`role="separator"`,
  `aria-valuenow/min/max`, a 20px hit target, the dormant grip). The app owns
  the size as a signal and renders `size={signal.value}`; `wireWorkbench`
  (`@kerfjs/ui/wire-workbench`) drives the separator through the same internal
  resize wiring as `wireResizableRegions` — live pointer drag with
  `data-resizing`, arrow/Shift+arrow/Home/End keys, clamping to the limits —
  and commits each resize to the signal. Rules:
  - off by default: a panel without `resizable` renders no handle and no resize
    attributes, byte-identical to before;
  - collapse keeps the size: the size stays on the collapsed panel (its content
    slides out at that width), the handle leaves the tab order, and expanding
    restores the last size;
  - optional persistence (`storageKey` + `storage`, default `localStorage`)
    loads the size at wire-up and saves every change, like `wireSidebar`;
  - no resizing where rails become drawers: an overlay or hidden panel's handle
    is hidden and inert, and with `deviceClass` the wire suspends resizing while
    `compact` is true;
  - responsive overlay panels (KF-0KXZT2: an overlay presentation that needs no
    app device-class check): a rail's `responsiveOverlayAt: "narrow" |
"compact"` mirrors `ResizableRegion`'s `responsiveFillAt` — same names,
    same 704px / 448px breakpoints, measured on the component's container. The
    rail renders `data-responsive-overlay-at`, the Workbench becomes a named
    `kui-workbench` inline-size container only when a panel opts in, and below
    the breakpoint the CSS applies the overlay presentation (out of flow at its
    edge, the overlay z-index/maximums/shadow, separator hidden, the work area
    keeping its safe-area inset) while `data-presentation` stays `inline`.
    For a numeric breakpoint, `wireWorkbench` mirrors active and open overlay
    state to attributes on the Workbench root so CSS does not use a root
    `:has()` selector that invalidates the whole work area on unrelated DOM
    changes. It reads Workbench width only when a wired panel has a numeric
    breakpoint.
    The bottom drawer takes the same prop (KF-N64H06: an overlay drawer used
    to collapse to its 1px border because its content is absolutely
    positioned): it overlays the work-area column (the center is its containing block) from the bottom edge at
    its configured height, and the work area keeps its bottom safe-area inset
    beneath it. Every overlay drawer, static or responsive, now takes that
    explicit height, with its content clamped to the overlay maximum. A
    static overlay rail likewise takes its extent width explicitly
    (KF-06JXTE: an out-of-flow rail sized to its content plus its 1px border,
    281px for a 280px rail), and rails and the drawer are `border-box`, so a
    panel's size is its whole track, separator border included, in or out of
    flow and whatever box model the app defaults to; overlay content fills the
    panel inside that border. A collapsed overlay (static or
    responsive) drops its surface and shadow — the sliding content carries the
    surface — so an invisible box no longer covers the work area;
  - transient overlays (KF-KVSXS3: a responsive overlay rail used to stay
    expanded over the editor after the breakpoint applied): a panel may pass
    its app-owned `collapsed` signal to `wireWorkbench` (`size` became
    optional). With `dismissOverlays` (default `true`, mirroring
    `wireSidebar`'s compact overlay, which is on once `deviceClass` is given)
    the wiring collapses a panel when its `responsiveOverlayAt` breakpoint
    begins to apply (a panel with `keepFocusedOpen` that holds focus then
    stays open as the overlay instead, focus and all — KF-EGNN3J: the
    editor's Inspector keeps the field being edited across a narrowing; a
    panel's optional `overlay` signal is kept equal to whether it presents as
    an overlay, which the app renders as the panel's `overlaid` so its toggle
    shows its `PanelToggle.overlayLabel` beside its icon while open as an
    overlay — KF-9H30XE: the narrow editor Inspector's toggle reads
    "Preview") — detected by the panel computing `position: absolute`
    while `data-presentation` stays `inline`, re-checked by a
    `ResizeObserver` on the Workbench plus a `MutationObserver` for a
    Workbench that renders later or a changed presentation (KF-CRRD70: the
    computed position is cached per panel element and re-read only after a
    resize, a presentation attribute change on that panel, or for a new panel
    element, and the observer re-syncs only for a new Workbench, an added or
    removed panel, or an attribute change on a panel, so ordinary content
    renders and presses never force a style recalculation; without
    `ResizeObserver` nothing is cached) — remembering and
    later restoring its inline state (also on disposal), with the content's
    transition suspended across one style flush so no slide plays. Escape
    (unless already `defaultPrevented`) closes the focused, else most
    recently opened, open overlay panel; a press that starts (`pointerdown`,
    capture) and ends (`click`) outside it closes it, decided at the click so
    an app toggle closes first. Focus stranded in a closing panel returns to
    the control focused when it opened, else to the panel's restore control
    (looked up again after the current batch), else it is blurred. Static
    overlays get the dismissal but not the breakpoint collapse. The focus
    return runs for any close of a wired panel — including the app's own
    close control inside it, and inline panels — because it is driven by the
    `collapsed` signal rather than by the dismissal (KF-TRX0PW: at 390px the
    catalog's inspector overlay covered its own editor-toolbar toggle; each
    catalog rail now carries its own close control in its `Pane` header, and
    closing from there must not strand focus in the hidden rail). Internal
    module `ui/src/components/layout/workbench/internal/workbench-overlays.ts`.
    A panel already open at wire-up
    has no recorded opener (KF-WR9B71: closing it from its own header
    dropped focus to `<body>`), so after the opener and the restore control
    the focus fallback is a focusable control outside the panel whose
    `aria-controls` tokens name the panel or an element inside it. To make
    that nameable, every Workbench panel renders an `id` equal to its region
    id (`<workbench id>-left-rail` / `-right-rail` / `-bottom-drawer`, the
    same string as a resizable panel's `data-region-id`);
  - exclusive overlays (KF-5S6ZW7: at 390px the catalog's navigator (240px)
    and inspector (160px) overlays were wider than the Workbench together, so
    the right rail covered the navigator's own header close control).
    `exclusiveOverlays` (default `true`, mirroring `wireSidebar`'s
    `exclusiveCompact`) makes a wired panel that opens while it presents as an
    overlay (static or responsive, by the same check as dismissal) close every
    other open overlay panel of that Workbench — rails and the bottom drawer
    alike, since a rail also covers the drawer's header — whatever opened it:
    the app's toggle, a keyboard activation (which has no outside press), or a
    programmatic write. Panels presenting inline are never closed by it, so a
    wide Workbench keeps both rails open. It is part of the overlay wiring, so
    it applies only with `dismissOverlays`; `false` restores simultaneous
    overlays, which then stack in the fixed order below;
  - overlay focus (KF-Q7AN1Z: overlays dismissed and returned focus but left
    it on the covered toggle, and Tab walked into the work area the overlay
    covers). Decided to match `wireSidebar`'s compact overlay — the ARIA
    dialog pattern — rather than stay non-modal: an overlay covers the work
    area, so a keyboard user left behind it tabs through controls they cannot
    see (WCAG 2.4.11, focus not obscured), and the two collapsible-panel
    wires should behave alike. A wired panel that opens while it presents as
    an overlay moves focus to its first focusable control (else the panel
    element), with `preventScroll` so the clipped, sliding content is not
    scrolled; the opener is recorded first, and exclusive closes of other
    overlays run after the focus move, so none of them hands focus back. A
    document `keydown` listener (skipping `defaultPrevented`) keeps Tab and
    Shift+Tab inside the open overlay that holds focus, else the most
    recently opened one: it moves every press itself (KF-ZYWBMY: macOS
    WebKit's plain Tab skips buttons), wraps at either end, and pulls focus
    that is elsewhere back in. Its focusable list drops `display: none` controls via
    `checkVisibility()` (a responsive overlay's separator is rendered with
    `tabindex="0"` but hidden by the container query). Inline panels never
    move focus. A panel that a breakpoint crossing reopens (the remembered
    inline state handed back on a narrow-to-wide crossing) records no opener
    and starts no toggle hand-off: the focused element there is not a
    control the person used to open it (KF-SDRK72: a focused list row became
    the "opener", and when the app later redrew the row, the still-pending
    hand-off moved focus to the rail's own control). The toggle hand-off also
    ends after 250 ms of wall time as well as after its five frames, so an
    engine that rarely runs frames while idle cannot keep it pending.
    Returning focus on close skips an opener inside another wired
    panel that has closed since (an exclusive overlay opened from inside the
    one it closed), falling through to the restore control and the
    `aria-controls` toggle. A close also returns focus when the latest
    `pointerdown` (capture) started inside the open panel while focus was
    inside it and focus is now on the body, until the next `focusin` anywhere
    clears that record (KF-SSW2B2: Safari and macOS WebKit never focus a
    clicked button, so pressing a panel's own Hide control blurred the focused
    control to the body before the click collapsed the panel, and the
    focus-inside check at collapse time saw the body and returned nothing).
    `wireSidebar` needs no counterpart: its toggle close always restores
    focus, independent of where focus is;
  - overlay stacking order (KF-3FM7G6: with the drawer and a rail both
    overlays, their order followed document order, so the drawer covered the
    left rail while the right rail covered the drawer): both rails stack above
    the drawer, as inline rails span the Workbench's full height beside the
    drawer's column, and the right rail above the left (document order at an
    equal z-index). Rails keep `--kui-workbench-overlay-z` (default 41), the
    drawer takes that value minus one (static and responsive overlays alike),
    and restore controls take `--kui-workbench-restore-z`. The order is static
    CSS, not most-recently-opened, so it needs no wiring;
  - restore controls beneath open overlays (KF-J0HC37: restore controls sat at
    z 42, above every overlay, so the collapsed drawer's corner restore
    control floated over an open right-rail overlay's content in that
    corner). Decided that an open overlay is the top layer of the Workbench,
    as a sheet or popover covers the view beneath it: a restore control is
    base-layer chrome for a collapsed panel, so it must not float over
    another panel's open overlay, where it covers that panel's content and
    reads as part of it. Keyboard users cannot reach it anyway while the
    overlay traps Tab, and Escape, an outside press, or the overlay's own
    close control reveals it again. `--kui-workbench-restore-z` now defaults
    to `calc(var(--kui-workbench-overlay-z, 41) - 2)` (39), below the drawer
    (40) and the rails (41), so it follows an app's overlay z-index. A
    collapsed overlay keeps its box for the slide-out but drops
    `pointer-events`, so a restore control beneath it stays clickable, and
    its sliding content passes over the control only while it slides away;
  - the UX catalog's Workbench route demonstrates a responsive overlay drawer
    (KF-T3XMZW: `responsiveOverlayAt` on the drawer was only exercised by an
    injected test scenario): a Workbench with just a work area and an
    `Output` drawer (`size: 180`, `responsiveOverlayAt: "narrow"`, open inline
    by default) whose `collapsed` signal is passed to `wireWorkbench`, so it
    is inline above 704px and a transient overlay at or below it; the editor
    toolbar toggles it and the drawer's `Pane` header carries its own close
    control;
  - the wire matches only its own panels by Workbench `id`, so it never
    double-drives a `ResizableRegion` or another Workbench under the same root;
  - the work area keeps a minimum width beside resizable rails (KF-D79A29:
    two ~480px rails on a ~1024px Workbench left almost no main area).
    `Workbench`'s `mainMinSize` (default 320px, `0` turns it off, ignored
    without a rail) is rendered as `data-main-min-size` plus a private
    width variable. The center's `min-width` is that minimum (never wider than
    the Workbench); inline rails become `flex-shrink: 1` with content
    that follows their shown width, so a narrowing container squeezes them in
    proportion to their sizes instead of the work area. `wireWorkbench` stops
    drag and keyboard resizing of a rail where the work area would drop below
    the minimum — the Workbench width less the minimum, the other in-flow
    rails as shown, and the rail's own safe-area extent — and never below the
    rail's own `min`; a rail the container has already squeezed can shrink but
    not grow.
  - both minimums cover every inline panel, fixed or resizable (KF-GCDT74:
    `mainMinSize` used to apply only beside a resizable rail, and nothing kept
    the work area's height above the drawer). Fixed inline rails give way like
    resizable ones, and `Workbench`'s `mainMinHeight` (default 120px, `0`
    turns it off, ignored without a drawer) is the drawer's counterpart of
    `mainMinSize`: rendered as `data-main-min-height` plus a private height
    variable, it is the work area's `min-height` (never taller than the
    column); an inline, expanded drawer becomes `flex-shrink: 1` with content
    that follows its shown height, and `wireWorkbench` stops the drawer's drag
    and keyboard resizing where the work area would drop below it — the
    column height less the minimum and the drawer's own safe-area extent.
    Decision: the "drawer minimum height" is the work area's minimum height
    beside the drawer rather than a floor on the drawer, mirroring the width
    axis, where rails give way without a floor of their own (a panel squeezed
    below its `min` reports the size it shows, as below). The 120px default
    keeps the editor toolbar and a line of content, equals the drawer's own
    default `min`, and leaves every catalog Workbench's height as it was;
    `mainMinSize` now applies to Workbenches whose rails are all fixed, so the
    catalog's full workspace gives its fixed 280px rails about 207px each and
    the editor 320px instead of 174px. Decision (KF-S9F2H6: should squeezed
    inline panels get a floor?): no per-panel shrink floor — neither
    `resizable.min` as a floor nor a new `WorkbenchPanel.minSize`. A floor
    would make the work-area minimums soft and needs a rule for what gives
    way when the floors and minimums cannot both fit; the existing answer for
    a Workbench too small for its panels is `responsiveOverlayAt`, which
    presents the panel as a full-size overlay below its breakpoint.
  - a rail the container squeezes below its own `min` (KF-4MBYRQ: a 180px-min
    Navigator showing ~172px reported `aria-valuenow="180"`) reports the width
    it shows: `aria-valuenow` is that width and `aria-valuemin` /
    `aria-valuemax` pin to it. Decision rationale: the WAI-ARIA window-splitter
    value is the separator's actual position, ARIA requires the value to lie
    inside the range, and a screen-reader user needs the layout that is on
    screen, not a configured limit it cannot honor; the pinned range says the
    separator cannot move a track its container holds. A pinned separator
    (squeezed, or a reachable range collapsed to one size) commits nothing
    (KF-X055ZC: a key press used to rewrite a rail remembered at 280px to its
    180px `min`, silently, in the app's signal and storage), so the rail
    returns at its remembered size, with the configured range, when there is
    room; the configured `min` still bounds every size that is committed. The shared resize wiring applies the same rule to a
    `ResizableRegion` a parent clamps below its `min`.
- Appropriate for **desktop-size devices**. On smaller classes the guidance is to
  present the rails' contents through a different layout (a `NavStack` or overlay
  drawers), not to shrink the three-panel shell.

Shipped shape:

```tsx
<Workbench
  id="ide"
  label="Editor workspace"
  main={<Editor />}
  leftRail={{ content: <Nav />, label: "Navigator", collapsed: leftCollapsed.value, size: 260 }}
  rightRail={{ content: <Inspector />, label: "Inspector", collapsed: rightCollapsed.value }}
  bottomDrawer={{ content: <Console />, label: "Console", collapsed: consoleCollapsed.value }}
/>
// toggle: leftCollapsed.value = !leftCollapsed.value (the app owns every flag)

// opt-in resizing: resizable + an app-owned size signal, driven by wireWorkbench
<Workbench
  id="ide"
  label="Editor workspace"
  main={<Editor />}
  leftRail={{ content: <Nav />, label: "Navigator", size: navSize.value, resizable: { min: 200, max: 420 }, responsiveOverlayAt: "narrow" }}
/>
// once: wireWorkbench(root, { id: "ide", panels: { leftRail: { size: navSize, storageKey: "ide.nav", collapsed: leftCollapsed } }, deviceClass: device });
// a panel given `collapsed` is a transient overlay: collapsed on entering its breakpoint, takes focus and keeps Tab inside while open, closed by Escape / an outside press
// the editor keeps 320px by default; mainMinSize={400} asks for more, 0 turns it off
// a panel given `collapsed` is a transient overlay: collapsed on entering its breakpoint, closed by Escape / an outside press
// the editor keeps 320px of width and 120px of height by default; mainMinSize={400} / mainMinHeight={200} ask for more, 0 turns either off
```

**Implementation:** ticket **Workbench (multi-panel) layout**.

### 3.4 Bottom tab scaffold — `TabNavigator` (`@kerfjs/ui/tab-navigator`)

The bar's reserved top edge separates the active sunken scene from the bar by
default, including a sole sunken `Pane` or the active sunken `Pane` view of a
sole `NavStack`. `separator="hidden"` suppresses that line; otherwise flat
scenes retain the `chromeDividers` scroll-divider behavior described in §3.6.

A mobile-first, iOS-like **bottom tab bar** switching between major app sections,
where each tab's content — typically its own `NavStack` — stays mounted, so
switching tabs preserves each tab's stack and scroll. Distinct from the existing
document-oriented, reorderable `TabBar`. The bottom bar is rendered by
`TabNavigator` itself (a `role="tablist"` `<nav>`); there is no separate exported
sub-part component.

- Bottom tab bar respects safe-area insets and reduced motion.
- On larger classes the guidance is to promote the tab set to a `Workbench` left
  rail or a persistent sidebar rather than keep a bottom bar.
- A tab may carry an optional `badge` (`string | number`) — rendered as a
  compact, solid `danger` `Badge` at the top-trailing corner of its icon (the
  iOS tab-bar badge; in flow above the label when the tab has no icon) — with
  an optional localized `badgeLabel`. The visual badge is `aria-hidden`; the tab
  folds the phrase into its accessible name as `"<label>, <badgeLabel>"`
  (defaulting to the badge text). An omitted, empty, or non-finite badge
  renders nothing and leaves the name unchanged.
- The text-free dot form (new content without a count) is `badge: true`,
  rendered as an 8px solid `danger` `Badge` with `size="dot"` centered on the
  icon's top-trailing corner. A dot has no text, so the types require its
  `badgeLabel` (`TabNavigatorTab` is a discriminated union: a count/text badge
  with an optional phrase, or `badge: true` with a required phrase).

Shipped shape — controlled; the app owns `active`, and
`wireTabNavigator(root, { onSelect })` (`@kerfjs/ui/wire-tab-navigator`) delegates
tab clicks to `onSelect(tabId)` and returns a disposer:

```tsx
const active = signal<"home" | "search">("home");
// render:
<TabNavigator
  id="tab-bar-items"
  label="Sections"
  active={active.value}
  tabs={[
    { id: "home", label: "Home", icon: homeIcon, content: <HomeStack /> },
    { id: "search", label: "Search", icon: searchIcon, content: <SearchStack /> },
    { id: "inbox", label: "Inbox", icon: inboxIcon, badge: 3, badgeLabel: "3 unread", content: <InboxStack /> },
  ]}
/>;
// once: const dispose = wireTabNavigator(root, { onSelect: (id) => (active.value = id as "home" | "search") });
```

**Implementation:** ticket **TabNavigator (bottom tabs) layout**. Depends on
NavStack.

**Overlay tab bar (KF-C3V8B7: a translucent TabNavigator bar over the active
scene).** `barPresentation` (`"docked"`, the default, `"overlay"`, or the transparent `"clear"`; the
`TabNavigatorBarPresentation` type) lays `.kui-tab-scaffold__bar` over the
scenes on `--kui-chrome-material`, mirroring the NavStack overlay bottom
toolbar. The root carries `data-bar-presentation="overlay"` whenever the prop
asks for it.

Resolved decisions:

- **Prop name.** `barPresentation`, one prop for the one bar, named like
  `Pane.headerPresentation` and `NavStack.bottomToolbarPresentation`.
- **Measurement.** `wireTabNavigator` (which already wires the bar's clicks)
  measures the live bar's border box with a `ResizeObserver` and publishes
  `--_kui-tab-scaffold-bar-block-size` with the `data-bar-overlay="measured"`
  gate. A root `MutationObserver` re-applies both when a re-render strips
  them or replaces the bar, and follows a presentation change; disposal
  clears them. Unwired, the bar stays docked.
- **How scenes clear it.** Measured, the bar is absolutely positioned at the
  root's bottom edge and the scenes' `--kui-edge-inset-block-end` becomes its
  height (docked, it is `0px`, since the bar owns the bottom safe area). A
  plain scene pads and scroll-pads by it (its `deepInset` adds the gutter on
  top); a sole Pane or layout clears it itself.
- **Two translucent bars.** A scene's NavStack overlay bottom toolbar pads for
  the inherited inset as for a safe area, so its controls sit just above the
  tab bar while its material runs on beneath the bar, where the two materials
  stack. Its views clear the toolbar's full measured height.
- **Contrast.** Unselected labels lift halfway toward `--kui-color-text`
  (quiet text measured about 3.2:1 over the worst case), and the selected
  label mixes 40% of `--kui-color-text` into `--kui-color-brand-on-quiet`
  (about 3.2:1 in light before), both clearing 4.5:1.
- **Fallbacks.** Opaque under reduced transparency, increased contrast, or
  without `backdrop-filter` (the material tokens); `Canvas` with a
  `CanvasText` top edge in forced colors.
- **Classic scrollbars (KF-D5CBFH: the bar covered the bottom of a classic
  scrollbar).** Like the NavStack overlay bars, the wiring finds the active
  scene's scroller (the scene itself, a sole Pane's content unless the Pane
  has a footer, or a sole NavStack's active view or its sole Pane's content
  unless a docked stack toolbar sits between), measures its classic
  scrollbar (`offsetWidth - clientWidth - borders`), and publishes
  `--_kui-tab-scaffold-bar-scrollbar-inline-size`, which the measured bar's
  `inset-inline-end` takes. A nested-layout scene owns its scroller and
  publishes nothing. It re-measures when the scroller's content box changes,
  on a tab switch, and on a stack push or pop.

Verification: `ui/tests/unit/tab-navigator.test.tsx` (markup, publish,
observer fallback, replacement, strip and restore, presentation switch,
dispose), `ui/tests/unit/tab-navigator-css.test.ts`, and the three-engine
`ui/tests/browser/overlay-tab-navigator.spec.ts` (plain, sole Pane, and
NavStack scenes, safe area, unwired fallback, restore, label contrast in both
schemes; forced colors, reduced transparency, and increased contrast in
Chromium), plus the catalog "Translucent Tab Bar" example.

### 3.5 Standalone collapsible panel — `CollapsiblePanel` + `wireSidebar` (`@kerfjs/ui/collapsible-panel`, `@kerfjs/ui/wire-sidebar`)

**Panel toolbars (KF-7MD6HT).** A `CollapsiblePanel` takes the same `toolbar`
roles as a Workbench panel (shared through `ui/src/composition/panels/panel-toolbar.tsx`) and
composes its own toolbar over a `Pane`; because a standalone panel does not own
the work area, the app renders `CollapsiblePanelRelocated` in its work-area
toolbar to hold the collapsed panel's marked groups and toggle, and
`wireSidebar` hands focus to it (retrying for a few frames when the app renders
late).

A single collapsible **side rail or bottom drawer** for apps that want one panel
outside the full `Workbench` shell. `CollapsiblePanel({ id, side, collapsed?,
size? })` reuses the §3.3 instant-size/sliding-content collapse for a `'left'` /
`'right'` rail or a `'bottom'` drawer. Bottom-drawer content is anchored to the
panel's stable bottom edge so the transform cannot overshoot and snap while the
track changes size. `CollapsiblePanelToggle` +
`collapsiblePanelToggleIcon` are the standard toggle affordance and per-side icon
convention (`PanelLeft*` / `PanelRight*` / `PanelBottom*`). `wireSidebar(root, {
panels, deviceClass?, storage? })` adds the semantics: toggle delegation with
focus restore, focus-into on open, a compact overlay (dismissable backdrop +
Escape + Tab focus trap, driven by a §2 `deviceClass()` signal), and a per-panel
persistence hook. The trap moves every Tab and Shift+Tab itself, wrapping at
either end and treating a named radio group as one stop, rather than wrapping
only at the ends: macOS WebKit's plain Tab skips buttons, so leaving the middle
steps to the engine let focus jump to a text field in the covered page
(KF-ZYWBMY, shared with Workbench's overlay rails through
`ui/src/shared/dom/tab-trap.ts`). An overlay is transient and opens only on a user action
(KF-717E65: the recipe used to open its rail as a blocking overlay on load at
compact widths): wire-up on a compact device and a wide → compact crossing
collapse every panel, a compact → wide crossing (or disposal) restores the
remembered inline state, and persistence records only that inline choice. A
per-panel `inlineCollapsed` declares the inline default when the app seeds its
signal from the device class for a flash-free compact first render. The app owns each `collapsed` signal, the panels, sizes, and
content; drag-resize composes `ResizableRegion`. Subpath-only with a companion
CSS import. See [`ui/docs/collapsible-panel.md`](../../ui/docs/collapsible-panel.md).

A collapsed panel is inert (KF-HVJ4RM: a collapsed `CollapsiblePanel` or
`ResizableRegion` kept its controls in the Tab order, and the panel's
`aria-hidden` put those focusable controls inside a hidden subtree), matching
the §3.3 Workbench rule. `CollapsiblePanel` renders `inert` beside its existing
`aria-hidden="true"` on the collapsed `aside` itself — the panel holds nothing
but its content, and `aria-hidden` keeps the emptied landmark hidden even from
tooling that does not prune inert subtrees. `ResizableRegion` first rendered
`inert` only on its `.kui-resizable-region__content` wrapper, because its
separator lives inside the region; since KF-JJ2MQR (the collapsed region stayed
behind as an empty labeled landmark) the region itself also renders `inert` and
`aria-hidden="true"`, like a collapsed Workbench panel — its separator is
already hidden and not displayed while collapsed. All come straight from
`collapsed`, so no wire is
needed, the slide-out still animates, and each `restoreControl` renders outside
the inert subtree. `wireSidebar`'s focus hand-off is unchanged: a panel
collapsing from inside hands focus to its toggle outside it, a wide → compact
crossing rescues focus stranded inside, and opening moves focus to the panel's
first control after the render that removes `inert`.

A collapsed `CollapsiblePanel`'s or `ResizableRegion`'s optional
`restoreControl` floats in a corner (`restorePosition`) of the component's own
container — the element that holds the panel and its sibling restore control —
never of the viewport (KF-EC756H: it was `position: fixed`, so a panel embedded
in a page floated the control over unrelated page content, the defect §3.3's
Workbench corner already fixed). While the control is shown, a zero-specificity
`:where(:has(> …__restore))` rule makes that container `position: relative`
and `isolation: isolate`, so the corner is its containing block and its
z-index stacks within it; an app that positions the container itself (fixed,
absolute, sticky) keeps its own value, which is equally a containing block.
The corner is inset by `--kui-collapsible-panel-restore-inset` /
`--kui-resizable-region-restore-inset` plus the container's
`--kui-edge-inset-*` edges (falling back to the device safe area), so a
full-viewport shell still places it clear of the unsafe areas. Like the
Workbench corner, a `FloatingToolbar` hosting the control floats from the
corner instead of doubling the inset: FloatingToolbar zeroes its own
`--kui-floating-toolbar-inset` inside any layout's restore corner.

The corner also routes around an expanded bottom drawer beside the collapsed
component (KF-S5VYVM: a collapsed rail's control used to float over an open
drawer sharing its container). An expanded inline bottom `CollapsiblePanel`,
or an expanded inline bottom `ResizableRegion` (`axis="vertical"`,
`edge="start"`), that is a direct child of a restore control's container or
of one of its direct children (the app's work-area column) publishes a CSS
anchor (`anchor-name: --kui-restore-drawer`); the drawer rule matches the
container by the restore wrappers' `data-panel-restore` / `data-region-restore`
attributes, so either component's drawer serves either component's corner.
While a restore control is shown, its container scopes that name
(`anchor-scope`), so a corner never reaches a drawer outside its container.
(KF-MEV7Q1: this used to publish the anchor on every expanded drawer and scope
out deeper ones with `:where(:has(> restore)) > * > * > * { anchor-scope }`;
that universal selector after a `:has()` container made Chromium restyle the
children of every ancestor of each DOM change — ~85ms instead of ~1ms per text
edit beside a 1000-row list, ~7× a real app's per-interaction style cost.
`ui/tests/unit/css-has-cost.test.ts` now rejects the shape across `ui/src`.)
The corner's second
`inset-block-end` declaration is the restore inset plus
`anchor(--kui-restore-drawer top, <container bottom edge inset>)`: with a drawer
in scope it floats that inset above the drawer's top edge — and follows a
drag-resize — and without one it falls back to the container corner. A drawer
nested deeper, inside the work area's own content, belongs to that content and
never moves the corner. An engine without anchor positioning drops the second
declaration and keeps the container corner (the prior behavior). The corner
sets `position-visibility: always` so it is never hidden with a scrolled-away
anchor. `Workbench`'s own rail corners are out of this rule's scope.

The corner stacks beneath open overlays, the rule §3.3's Workbench corners
follow (KF-JHG76H: both corners stacked at z 42, above their own overlays —
`CollapsiblePanel`'s at 40 with `wireSidebar`'s compact backdrop at 39, and an
overlay `ResizableRegion` at 41 — so another panel's collapsed restore control
floated over an open compact overlay's backdrop, or over an overlay drawer's
content in its corner, and stayed clickable behind the overlay's focus trap).
Decided for consistency with the Workbench decision rather than as a taste
call: an open overlay is the top layer of the page, as a sheet or dialog
covers the view beneath it, and `wireSidebar`'s compact overlay is modal in
every other respect — it traps Tab and dismisses on a backdrop press — so a
pointer should not reach base-layer chrome that the keyboard cannot. A restore
control is base-layer chrome for a collapsed panel. Escape, a backdrop or
outside press, or the overlay's own close control reveals it again.
`--kui-collapsible-panel-restore-z` defaults to
`calc(var(--kui-collapsible-panel-overlay-z, 40) - 2)` (38) and
`--kui-resizable-region-restore-z` to
`calc(var(--kui-resizable-region-overlay-z, 41) - 2)` (39). The compact
backdrop's `--kui-collapsible-panel-backdrop-z` now defaults to
`calc(var(--kui-collapsible-panel-overlay-z, 40) - 1)` (still 39) instead of a
literal, so an app that moves the overlay z-index moves the backdrop and the
restore control with it and the order holds. A collapsed overlay passes
pointer events through (a collapsed overlay panel's track is zero-sized; a
collapsed overlay region drops `pointer-events`), so the control beneath it is
usable as soon as the overlay closes. The corner still stacks above ordinary
content, content-overflow popups (5), and app `FloatingToolbar`s (4).
Covered by `ui/tests/browser/restore-anchor.spec.ts` (hit-tests at 1280 and
390 in all three engines) and the CSS unit tests.

**Covered floating controls are hidden (KF-DFHQ5Q).** Stacking order alone did
not keep a work area's floating controls off an open side overlay: an app that
put its work area in its own stacking context (a compact Hot Sheet inspector
overlay) had the main column's floating drawer toggle painted on top of the
open inspector. Requirement: while a side overlay covers the work area, that
area's floating controls — an app `FloatingToolbar` and the layouts' restore
corners — do not show, cannot take focus, and are out of the accessibility
tree; they return as the overlay closes. The overlay's own floating controls
stay, and a bottom drawer overlay (which does not cover the work area's other
edges) hides nothing. The side overlays are:

- a Workbench rail with `presentation: "overlay"`, or a rail whose
  `responsiveOverlayAt` breakpoint (`narrow` 704px / `compact` 448px, the
  Workbench's own container query) applies — the flag goes on the rail's
  siblings `.kui-workbench__center` and `.kui-workbench__restore`;
- a left/right `CollapsiblePanel` in the `wireSidebar` compact overlay (the
  flag goes on the `data-collapsible-overlay` host and is reset on its
  panels) or with `presentation="overlay"` (on the panel's siblings);
- a horizontal `ResizableRegion` with `presentation="overlay"` (on its
  siblings).

For the static `CollapsiblePanel` / `ResizableRegion` overlays, "on the
siblings" is implemented as the flag on the overlay's container (a
`:where(:has(> open overlay))` subject rule) reset to `initial` on that
container's overlay children, never as `:has(…) > :not(overlay)`: a universal
selector after a `:has()` container restyles the children of every ancestor of
each DOM change in Chromium (KF-MEV7Q1). The one difference is an overlay
nested inside a region another open overlay already covers: its own controls
now show rather than inheriting the outer cover, the same as the `wireSidebar`
host's existing reset.

CSS only: each layout provides its own private inherited covered context,
named after itself (KF-02AZVQ) — `--_kui-workbench-covered`,
`--_kui-collapsible-panel-covered`, `--_kui-resizable-region-covered` — set to
`hidden` (and reset to `initial` on a layout's own overlay children), and
`.kui-floating-toolbar`, `.kui-workbench__restore`,
`.kui-collapsible-panel__restore`, and `.kui-resizable-region__restore` read
all three as `visibility: var(--_kui-workbench-covered,
var(--_kui-collapsible-panel-covered, var(--_kui-resizable-region-covered,
inherit)))`. Any enclosing layout's cover therefore hides a control; the
"nested overlay shows its own controls" reset above applies within one layout
type only (a ResizableRegion overlay nested in a region a Workbench rail
overlay covers now stays hidden, where the former single shared
`--_kui-floating-covered` flag let the nearer reset win). A property rather than a
descendant selector because a Workbench's responsive state lives in a
container query that must resolve against that Workbench, not a nested one —
the flag is set on the Workbench's direct children, and inheritance carries
it down. Covered by `ui/tests/browser/covered-floating-toolbar.spec.ts`
(every layout above, open → close → other side → close, wide-inline and
breakpoint crossings, bottom drawers hiding nothing) and the updated
`restore-anchor.spec.ts` / `workbench-catalog.spec.ts` assertions.

**Implementation:** shipped (KF-T17Q1X). UX-demo recipe (the "Collapsible Sidebar"
recipe: a left rail + bottom drawer with toggles, compact overlay, and persistence)
and three-engine Playwright coverage of collapse/expand, focus move/restore, the
compact overlay + Escape/backdrop dismiss, and Tab trap shipped in KF-JP6KVY
(`ui/tests/browser/collapsible-sidebar-recipe.spec.ts`). The whole-screen layouts
also ship focused component demos and three-engine catalog coverage. The
focused CollapsiblePanel route's "Restore Control" example (KF-DRMN5Q: no demo
exercised a standalone `restoreControl` before) collapses a bottom drawer to a
`FloatingToolbar` corner control wired with `wireSidebar`, covered in
`ui/tests/browser/app-layout-catalog.spec.ts`.

### 3.6 Safe areas (KF-CZ3CBS: surfaces through unsafe areas, content padded on touched edges)

**Status: Shipped.** Every layout and a plain `Pane` handle device safe-area
insets structurally, with no per-app configuration. The consumer summary is the
"Safe areas" section of [`ui/docs/app-layouts.md`](../ui/docs/app-layouts.md).

**Rules.**

1. Surfaces (pane and panel backgrounds, separators, dividers) paint edge to
   edge through unsafe areas. A pane root never pads. A collapsible rail/drawer
   (`Workbench` rails and drawer, `CollapsiblePanel`, a `SplitView` list, and a
   `ResizableRegion` via `--kui-resizable-region-edge-extent`) grows its track
   by the inset of the edge it docks to, so its content keeps the configured
   size.
2. Content gets compensating padding: inline on the sides a region actually
   touches, block top/bottom as padding inside the scroll owner plus matching
   `scroll-padding-block`. Content may scroll under an unsafe edge, but its
   first and last items can always be scrolled into the safe area.
3. An edge a region does not reach gets no inset. Interior edges (the side of a
   `Workbench` center next to an expanded inline rail, a `SplitView` detail's
   list side, a `NavStack` view under its chrome) are cleared. Collapsing a rail,
   or presenting it as an overlay, hands the edge back.
4. No double inset: the element that applies an inset clears the context for
   its descendants.

**Mechanism.** Two custom-property layers:

- `--kui-safe-area-{block-start,block-end,inline-start,inline-end}` on `:root`
  (foundation.css) default to `env(safe-area-inset-*)` (inline sides swap under
  `:root:dir(rtl)`). They are the override point for tests and app-owned chrome.
- `--kui-edge-inset-*` is the inherited **edge context**: how far each edge of
  the current region still reaches into an unsafe area. Unset means the full
  device inset, so a top-level `Pane` is inset on every side with no setup.
  Layout CSS routes it: each region sets `0px` for edges it does not reach
  (`:has()` and sibling selectors track expanded/collapsed rails, a present
  chrome/bottom toolbar, and an expanded drawer). Consumers (Pane slots,
  NavStack chrome/views/bottom, TabNavigator scenes/bar, Workbench main and panel
  content, CollapsiblePanel content, SplitView list/detail) pad from it and
  reset it to `0px` for their children.

`Pane.deepInset` and a plain `TabNavigatorTab.deepInset` add `--kui-space-xs`
to all four sides of their scrolling content and its block scroll padding.
For a Pane with header or footer chrome, that chrome still owns the safe-area
inset at its edge; the content keeps the extra `--kui-space-xs` there.

**Pane children with edge-to-edge decoration.** The Pane scrolling slot
publishes its actual inline padding as inherited
`--kui-pane-content-inset-inline-start` and
`--kui-pane-content-inset-inline-end`. Each value includes its routed safe-area
inset plus the `deepInset` 8px gutter when enabled. A child table or similar
component can use negative logical margins of those values to extend its
background and rules to the Pane edges, then add the values to its cell padding
so text stays on the same axis as nearby content. These are resolved outputs
for Pane children, not overrides for the Pane's edge routing. The consumer
recipe and both-mode demo are in [`ui/docs/app-layouts.md`](../ui/docs/app-layouts.md)
and `ui/ux-demo/demos/pane.tsx`.
For opaque edge-to-edge children, `--kui-pane-scrollbar-gutter: stable` reserves
a vertical scrollbar gutter outside these published inset values. The default
is `auto`. Pane and sole-Workbench-main focus rings paint above opaque
edge-to-edge children with pointer-transparent overlays, so nested horizontal
scrollers and their controls remain interactive.

A layout region whose only child is a `Pane`, `NavStack`, `SplitView`,
`Workbench`, or `TabNavigator` delegates to that child instead of padding, so the
child can paint through and own scroll-through padding. Such a child also fills a Workbench region (`height: 100%`) from its own
stylesheet, keyed on the region markers the Workbench renders
(`[data-workbench-main]`, `[data-workbench-panel-content]`); `workbench.css`
fills only a nested Workbench (KF-KSJ7PY: it used to size the other layouts'
roots itself). A sole `Pane` likewise fills a `NavStack` view or a
`TabNavigator` scene (`.kui-nav-stack__view` / `.kui-tab-scaffold__scene >
[data-component="pane"]:only-child`, in `pane.css`), so the view or scene never
scrolls and the Pane's own content is the scroll owner under a pinned header
(KF-FVHC15: the Pane sized to its content and the view scrolled it, header
included). The Pane's slots then apply the edges the region still reaches — a
view's bottom and sides (none on top, under the chrome, or at the bottom, over
a bottom toolbar), a scene's top and sides — which is exactly what the region
itself would have padded; `nav-stack.css` / `tab-navigator.css` never size the
Pane. A nested `NavStack` / `TabNavigator` already fills its region with its own
`height: 100%`. Outside those regions a Pane takes its content's height unless
the app opts into `Pane.fill` (KF-RMEME0: `flex: 1 1 auto; height: 100%` in
`pane.css`, the same height the region rules give, for a one-screen app whose
root Pane sits in `.kui-app-root`, a `SizedRegion`, a grid cell, or a flex
column); `ui/docs/app-layouts.md` "One pane on the whole screen" says when a
filled Pane fits and when a one-entry `NavStack` does. A region's padding
rule tests for a sole delegated child with
`region:not(:has(> delegated:only-child))`. When the region pads, it first
copies its resolved edge context into a region-owned private property for its
own padding, then clears `--kui-edge-inset-*` on the same region element. Other
content inherits zero; a sole delegated Pane or layout instead inherits the
uncleared context and applies the inset itself. SplitView, NavStack,
TabNavigator, and CollapsiblePanel follow this pattern, while Toolbar clears
the context on its own slots. No region sets edge context on a foreign child.
KF-3D4T27: the earlier `region:not(:has(…)) > *` made every child of a
region re-check the region's `:has()` on each DOM change, about
46ms per restyle in Chromium with 1000 rows directly inside a region and about
2ms with the list one level down or any such region on the page. It now takes
0.2ms. `ui/tests/unit/css-has-cost.test.ts` rejects any `:has()` compound,
keyed or not, followed by an unkeyed rightmost compound. A Pane header/footer
whose only child is a `Toolbar` hands the toolbar the inline edges; the toolbar
adds them to its own inline padding so its dividers reach the edge. A toolbar
outside that hand-off treats an unset context as zero, unless it claims its
screen edges with `Toolbar.safeAreaEdges` (KF-EEPPQE: an app shell's top app
bar sat outside any Pane header and never cleared the status area). A claimed
side pads like a Pane slot — the routed edge context, or the full device inset
when nothing routes it — and the toolbar's minimum height grows by the claimed
block insets. Inside a Pane header or footer the context is already cleared, so
a claim there never double-insets.

**Opt-outs / app routing.** `Pane.safeAreaEdges` (typed
`readonly PaneSeparatorSide[]`, default all four) limits the sides a pane may
compensate; `[]` opts out. `Toolbar.safeAreaEdges` (same type, default none)
lets an app bar or bottom bar at a screen edge claim those sides, and the layout
toolbars forward it through their toolbar configuration. An app-owned layout
passes each Pane and edge-claiming Toolbar the sides its region reaches; the
`--kui-edge-inset-*` context is internal routing, not a consumer override. A
`CollapsiblePanel` routes its direct flex siblings automatically; a panel
wrapped in an app grid cell cannot, so the app passes the sibling panes'
`safeAreaEdges`.

The routing (KF-PM5EVE: the previous sibling selectors made each insertion
into a 1000-row list restyle the list's rows, ~14.6ms instead of ~0.2ms) is a
container flag, not a sibling selector. A keyed `:where(:has(> expanded inline
panel))` sets a non-inheriting registered property
(`--_kui-collapsible-panel-owns-inline-start` / `-inline-end` / `-block-end`,
`@property … { inherits: false }`) on the panel's container only; a
`@container style(--_kui-collapsible-panel-owns-…: true) { :where(*) { … } }`
rule zeroes that edge on the container's children, since an unnamed style
query reads the parent's value; and the panel that owns the edge — the first
expanded left panel, the last expanded right or bottom panel — takes
`inherit` back. Every direct child of the container except that panel loses
the edge, including a child before a left panel or after a right/bottom one
(the old `panel ~ *` / `:has(~ panel)` rules skipped those two positions,
which no layout uses). A panel in a compact overlay host or under
`[data-collapsible-responsive="hidden"]` does not set the flag. Selecting the
siblings directly (`:has(~ …)` or `.panel ~ *` with a universal subject) is
rejected by `ui/tests/unit/css-has-cost.test.ts`.

**Verification.** `ui/tests/browser/safe-area.spec.ts` renders each layout full
screen with simulated insets (via the `--kui-safe-area-*` overrides) and asserts
edge-to-edge surfaces and separators, touched-side padding, scroll-through
padding, the center regaining an edge when a rail collapses, an app bar and a
bottom bar claiming their screen edges with `Toolbar.safeAreaEdges`, and no
interior or nested inset, including a sole Pane filling a `NavStack` view and a
`TabNavigator` scene. `ui/tests/unit/workbench.test.tsx` asserts that the fill
rules live in the filled component's own stylesheet.

### 3.7 Scroll dividers — `wireScrollDividers` (`@kerfjs/ui/wire-scroll-dividers`)

**KF-YK36YF: toolbars drew a permanent top/bottom divider by default, so every
pane showed a line under its header even with nothing scrolled beneath it.**
The line between pinned chrome and the content scrolling beside it is now
scroll state. A near edge (top, left) shows its divider only once content is
scrolled away from the start; a far edge (bottom, right) only while more
content lies beyond it — never when the content fits.

- **Defaults.** `Toolbar.dividerSides` defaults to `''` (was `'b'`). The
  Workbench's `mainToolbar`, `mainBottomToolbar`, panel toolbars, and header /
  footer `List`s, and `CollapsiblePanel`'s toolbar no longer place dividers of
  their own; `NavStack` already drew none. An explicit `dividerSides` is still
  honored everywhere and draws always.
- **Pane owns the chrome boundary.** `Pane` gains `chromeDividers`
  (`PaneChromeDividers`: `scroll` default, `always`, `none`, also in
  `PaneConfig`, so `mainPane` / a panel's `pane` / `CollapsiblePanel.pane`
  forward it). The Pane draws one line under its header and one over its
  footer — wherever that chrome ends, whatever it holds — as an inset shadow
  inside the slot, so no state moves the chrome or the content. This replaces
  the Workbench's old rule of moving the divider between the toolbar and a
  `mainHeader` list.
- **The wiring reports; components draw.** `wireScrollDividers(root, {
targets? })` follows the established wire pattern (delegated, returns an
  idempotent disposer). Registrations in one document share a single attribute
  writer, even when roots overlap; each disposer removes only its own root and
  targets, and the last disposer removes the wiring-owned attributes.
  It pairs each Pane's header and footer with its content slot. When the
  slot's only child is a `PagedView`, the dividers follow the selected page's
  vertical scroll position. The wiring also pairs every `TabBar` strip and
  app-owned `targets` (`{ scroller, top?,
right?, bottom?, left? }` element ids, resolved on each refresh). It writes
  two wiring-owned attributes, declared in the catalog's
  `wiring.stateAttributes`: `data-scroll-overflow` on each scroller (the
  physical edges with hidden content, canonical `t`/`r`/`b`/`l` order) and
  `data-scroll-divider` on each chrome element (the sides to draw). The Pane,
  TabBar, Toolbar, and List stylesheets draw from them; the wiring never writes
  a style. Scroll is one capturing `scroll` listener; content and container
  size changes come from a `ResizeObserver` on each scroller and its children;
  structure from a `MutationObserver`, which also restores an attribute the
  morph dropped before paint without re-measuring. The observer re-reads
  pairings and re-measures only for a record that can change a pairing — a
  structural element (Pane, NavStack, TabNavigator, TabBar strip part) or
  target-id element added, removed, re-classed, or renamed, or a child-list
  change of a scroller itself (KF-50PA0Y: a row selection deep inside a
  scroller used to force a full re-collect and a layout of every scroller);
  ordinary content morphs skip that re-read and only re-measure the known
  scrollers (KF-E29N3W: an extent change that resizes no direct scroller
  child — an absolutely positioned popup, a `display: contents` child —
  reaches no `ResizeObserver`). Both re-measures wait for the frame's own
  layout (KF-4XYQ95: reading extents in the mutation callback or in an
  animation frame forced a synchronous layout of the freshly rendered tree):
  the controller toggles the width of an inert, zero-height,
  `position: fixed`, `contain: strict` probe it keeps under the root
  element, outside the app tree, and the `ResizeObserver` reports it after
  layout and before paint. A re-read keeps each still-paired scroller's last
  measurement until then, and repeated batches before the report share one
  toggle. Without `ResizeObserver`, structure is measured at once and content
  in the next animation frame. Horizontal edges are
  physical, so a right-to-left scroller (negative `scrollLeft`) reports the
  same sides. A 1px tolerance absorbs the rounding between whole-pixel
  `scrollWidth` / `scrollHeight` and fractional scroll positions.
- **NavStack and TabNavigator (KF-YYYKGH: their chrome kept permanent lines —
  the NavStack bottom toolbar's and the TabNavigator bar's top borders).** The
  wiring pairs, by structure, each `.kui-nav-stack`'s live top chrome
  (`.kui-nav-stack__chrome`) and bottom toolbar (`.kui-nav-stack__bottom`,
  never a `data-nav-chrome-copy` cross-fade snapshot) with its active view (the
  last `data-nav-active="true"` view that is not `data-nav-exiting`), and each
  `.kui-tab-scaffold__bar` with its active scene. **Scroll owner:** the wiring
  pairs every element that may scroll against that edge — the view or scene
  itself, then, through a sole child that puts no chrome of its own on that
  edge, a `Pane`'s content slot or a nested `NavStack`'s / `TabNavigator`'s
  active region (repeatedly). An element that does not overflow reports
  nothing, so the chrome keys on whichever actually scrolls. A sole `Pane`
  fills the view or scene (§3.6), so its content scrolls under its pinned
  header; the walk through the view itself still covers a Pane an app sizes
  to its content by other means. A sole child with chrome on that edge (a
  `Pane` header or footer, a nested `NavStack`'s top chrome or bottom toolbar,
  a nested `TabNavigator`'s bar) stops the walk, because that chrome draws its
  own divider against its own content — the layout's chrome never doubles it.
  A push or pop and a tab switch change `data-nav-active` / `data-active`,
  which the `MutationObserver` now watches, so the pairing follows the active
  view without re-wiring; hidden views keep their scroll position and report
  it again when shown. `nav-stack.css` draws the chrome's line as a 1px `::after`
  overlaid on the chrome's bottom edge (whatever the chrome holds never covers
  it; a cross-fade copy stays absolutely positioned), and colors the bottom
  toolbar's existing 1px top border, which stays in place transparent;
  `tab-navigator.css` does the same with the bar's 1px top border. Geometry is
  therefore identical to the old permanent borders and nothing moves (a
  removed border shifted the TabNavigator tab badges 1px above the bar). The catalog declares the wiring's two state attributes on both
  layouts. Without the wiring these scroll edges draw no line (as a `Pane`'s default
  does), although NavStack and TabNavigator automatic separators still mark a sunken
  active surface; an explicit `toolbarConfig.dividerSides` still draws a permanent
  Toolbar edge.
- **`chromeDividers` on NavStack and TabNavigator (KF-985SV1: without the
  wiring those edges could never show a line, and nothing could suppress
  one).** Both layouts take `chromeDividers?: 'scroll' | 'always' | 'none'`
  with `Pane.chromeDividers` semantics exactly (an inline union, so no new
  exported type). `scroll` (default) renders no attribute and draws from
  `data-scroll-divider` as above; `always` and `none` render
  `data-chrome-dividers` on the layout root. `nav-stack.css` /
  `tab-navigator.css` gate scroll-driven drawing with a child
  combinator — `root:not([data-chrome-dividers]) > chrome[data-scroll-divider*=…]`
  for the scroll state, `root[data-chrome-dividers="always"] > chrome`
  unconditionally — so `always` needs no wiring and `none` ignores what the
  wiring still reports (the wiring is unchanged, as for a Pane), and a nested
  layout keeps its own setting. It governs the NavStack top chrome's overlaid
  line and bottom toolbar's top border (including a cross-fade copy, which is
  a child of the same root) and the TabNavigator bar's top border; the top
  `Toolbar`'s own `toolbarConfig.dividerSides` is unaffected. `SplitView`
  forwards it through `compactStack.chromeDividers`.
- **NavStack separator (KF-1XRSRW).** `separator="auto"` (default) colors the
  reserved line below the top chrome and above an optional bottom toolbar when
  the active view contains a sunken Pane, even with no scroll overflow or
  wiring. The line tracks the active view on push and pop. `hidden` suppresses
  both stack-owned edges, including `chromeDividers="always"` and scroll-state
  lines; a Pane's own header and footer boundaries remain independent. The
  selectors target direct stack children, so a nested stack keeps its own
  setting. No separator state changes box dimensions.
- **TabBar.** A rail strip has no visible track, so the bar draws a 1px line
  on each overflowing side with its own `::before` / `::after`, ordered onto
  the strip's edges and cancelled out of the flex gap by a negative margin (no
  tab or action moves). A segmented or inspector strip already draws a
  bordered track, so the overflowing side colors that border instead of
  crossing its rounded end with a straight line. `--kui-tab-bar-divider-color`
  themes it.
- **Why not CSS only.** Scroll-driven animations (`animation-timeline`) are not
  in Firefox (checked against Firefox 155), scroll-state container queries are
  Chromium-only, and the chrome is a sibling of the scroller, so it could read
  the state only through `timeline-scope` on a shared ancestor. A progressive
  CSS path would give each engine a different unwired default; one wiring keeps
  every engine identical and testable.
- **Installation.** Apps call it once at the application root. `wireCatalog`
  installs it for its own root, since the `Catalog` shell composes its panes
  itself. Layout wire helpers (`wireWorkbench`, `wireSidebar`, …) do not, so
  one root call covers every layout without double wiring.

**Verification.** `ui/tests/unit/wire-scroll-dividers.test.ts` walks the
transition matrix (fits → overflows → middle → end → start → shrinks to fit →
refills, sub-pixel edges, header-only / footer-only panes, horizontal and
right-to-left strips, app-owned targets including shared chrome and a
scroller that is also chrome, re-render restoration, added / removed panes,
disposal, a Document root without observers, NavStack chrome through fits →
middle → end → start, push and pop swapping the scroller while a view slides
out, a sole Pane with and without chrome, cross-fade copies, and a TabNavigator
bar across tab switches and nested NavStacks), plus the NavStack /
TabNavigator / SplitView `chromeDividers` attribute, its CSS gating, and the
wiring still reporting under `none`.
`ui/tests/browser/scroll-dividers.spec.ts` asserts the drawn lines by computed
style and unchanged geometry across Pane, Workbench, all three TabBar
presentations, right-to-left, NavStack (push / pop, and a sole Pane that
fills the view with its header pinned), TabNavigator (tab switches over a
nested NavStack, and a scene that is a sole Pane), NavStack and TabNavigator
`chromeDividers` (`always` with fitting content and after the wiring is
disposed, `none` with the wiring reporting dividers), and targets in Chromium,
Firefox, and WebKit.

**Overlay Pane headers (KF-DT6C3F: a translucent header that publishes
block-start scroll clearance).** The same wiring measures every Pane header
with `headerPresentation="overlay"` (or the transparent `"clear"`, which
reuses the overlay measuring and adds an optional `scrollEdge: "material" | "surface"` backing that fades in
over `scrollEdgeDistance` pixels
fade driven by the same scroll state) and fixed chrome placement. A
`ResizeObserver` reads the header's border-box block size, and the wiring
publishes it on the Pane root as the inherited
`--kui-scroll-clearance-block-start` context. It also writes the wiring-owned
`data-header-overlay="measured"` gate, declared in every `wireScrollDividers`
catalog `stateAttributes`. The gate moves the header into the content cell,
where it paints the translucent `--kui-chrome-material`, and the content adds
the clearance to its block-start padding and `scroll-padding`. The wiring also
measures the content's classic (space-taking) vertical scrollbar
(`offsetWidth` beyond `clientWidth` and the borders) on every content resize
and post-layout re-read, and publishes it as
`--kui-pane-scrollbar-inline-size` (KF-ZZAVRW: the header leaves a classic
scrollbar uncovered); the measured header ends where the track begins. An
overlay scrollbar measures 0, publishes nothing, and passes beneath the
header like the content.

Unwired, or with `chromePlacement="auto"`, the header stays docked. A
per-Pane `MutationObserver`, watching only `style` and the gate, restores both
before paint after a morph strips them. The header's scroll divider follows
the scroll exactly as a docked header's does.

Verification:

- `ui/tests/unit/wire-scroll-dividers.test.ts` walks docked → overlay → auto →
  overlay → header removed, and covers the restore and the measure-at-once path
  without a `ResizeObserver`.
- `ui/tests/browser/overlay-header.spec.ts` covers geometry, wrap, text zoom,
  the divider, and contrast in all three engines, and the opaque fallbacks in
  Chromium.

### 3.8 Compact chrome — `Pane.compactChrome` (KF-Q8EMWE: the pane declares, the container interprets)

`Pane` takes `compactChrome: { header?, footer? }` (`fixed` default,
`scroll`, `overlay`) and `compactChromeOpen: { header?, footer? }` (app-owned,
for `overlay`). The Pane renders `data-compact-header` / `data-compact-footer`
(only for a slot it renders and a policy other than `fixed`) and
`data-compact-*-open`; `PaneConfig` forwards both, so NavStack views,
Workbench panels and work areas, CollapsiblePanel, and SplitView compact
stacks pass them through.

`pane.css` applies the policy only in a compact context: under a
`.kui-nav-stack__view`, a `.kui-tab-scaffold__scene`, a
`.kui-dialog-surface[data-presentation="fullscreen"]`, or inside
`@container kui-workbench (max-width: 448px)`. `workbench.css` makes the
Workbench that container whenever it holds such a Pane. `scroll` makes the
pane the scroller (`grid-template-rows: auto minmax(max-content, 1fr) auto`,
content `overflow: visible`) and sticks a `fixed` partner slot to its edge;
`overlay` absolutely positions the slot on the chrome material, translated out
and `visibility: hidden` until opened.

`wirePaneChrome(root, { header?, footer? })` (`@kerfjs/ui/wire-pane-chrome`,
KF-EEGAT7) makes open overlay chrome transient: Escape (the chrome holding
focus first, else the last opened) or a press that starts and ends outside it
sets the app's signal to false, and an effect returns focus stranded in the
closed chrome to the element that had focus when it opened. It writes no
attributes.

Verification: `ui/tests/unit/pane.test.tsx` (attributes and dropping),
`ui/tests/browser/pane-compact-chrome.spec.ts` (every compact context versus a
roomy Workbench and no container, open and closed), and the NavStack
catalog's Compact Chrome example.

### 3.9 Sizing a nested layout — `SizedRegion` (`@kerfjs/ui/sized-region`)

**Shipped (KF-63XR5K: SizedRegion gives a nested whole-screen layout a definite height).** The four
layouts above are `height: 100%` with absolutely positioned scenes, so they have
no height of their own: a percentage height only resolves against a parent
with a definite height, and otherwise computes to `auto`, which leaves just the
bar. As the app root (a `.kui-app-root` chain) or the only child of another
layout's view, tab, or region they fill it. Below the root, `SizedRegion` gives
one a definite height: a one-cell grid (`grid-template: minmax(0, 1fr) /
minmax(0, 1fr)`), because a grid item's percentage height resolves against its
grid area even when the region's own height comes only from `min-height`.

- `height` — a typed `CssLength`, or `'fill'` (the default: `flex: 1 1 auto;
height: 100%`, the rest of a flex column such as a Pane's content, or all of
  a parent with a definite height).
- `minHeight` / `maxHeight` — typed bounds; `minHeight` alone sizes the layout
  in content that sizes to itself.
- `children` (optional, so the editor shows an empty drop target), `id`,
  `className`, `slot`, `rootAttributes`.

A whole-screen layout inside a component that sizes to its content (`List`,
`ContentItem`) collapses, and that placement is unsupported. A non-blocking
hint for it is KF-KQ72TW (view hints: flag a layout nothing gives a height).
Verified in Chromium, Firefox, and WebKit by `ui/tests/browser/sized-region.spec.ts`.

### 3.10 Dialog layouts — `ListDetailDialog` and `WorkbenchDialog` (`@kerfjs/ui/list-detail-dialog`, `@kerfjs/ui/workbench-dialog`)

**Shipped.** Two of the layouts above have a packaged modal form, so a dialog
that needs one does not assemble it from a `DialogSurface` plus a layout body.
Together with `DialogSurface` (one pane: a title, a body, and footer buttons)
they are the three dialog types:

- **`ListDetailDialog`** — the modal form of `SplitView`: pick a record from a
  list and show its detail beside it. Both columns are `Pane`s that run the
  dialog's full height (the surface draws no header). The detail column owns
  the dialog's identity: its header carries the primary xl title, the
  `actions`, and the close control last, and record actions pin in its
  `footer`. The list column's header carries a default-size `list.title` and
  the list's own controls. With `compact` (from `deviceClass().value.compact`)
  it becomes a full-screen `NavStack` drill-down; the app owns the selection
  and whether the detail is pushed. See
  [`ui/docs/list-detail-dialog.md`](../ui/docs/list-detail-dialog.md).
- **`WorkbenchDialog`** — the modal form of `Workbench`: an editing task with
  side rails. The dialog draws no header and no body inset; the work area's
  toolbar carries the primary xl title, an optional `description`, the
  `actions`, and the close control (outermost), and the rails keep their own
  toolbars at full height. With `compact` the dialog fills the screen and each
  rail presents as an overlay over the work area (`wireWorkbench` traps focus
  in an open rail; Escape closes the rail before the dialog). See
  [`ui/docs/workbench-dialog.md`](../ui/docs/workbench-dialog.md).

Both re-export `openDialog` / `closeDialog` from the surface scaffold and keep
`DialogSurface`'s modal contract. Their rows in the matrix below are the
`SplitView` and `Workbench` rows.

## 4. Responsive presentation matrix

The rule each layout encodes, summarized (`compact` = handset or portrait
tablet — "one pane at a time"):

| Layout                | handset                            | portrait tablet                 | landscape tablet / multi-segment           | desktop+                                |
| --------------------- | ---------------------------------- | ------------------------------- | ------------------------------------------ | --------------------------------------- |
| `NavStack`            | stack                              | stack                           | stack                                      | stack (or one column of a larger shell) |
| `SplitView`           | → NavStack                         | → NavStack (full-screen detail) | two panes (detail may not be full-screen)  | two panes, resizable                    |
| `Workbench`           | not recommended → NavStack/overlay | rails as overlay drawers        | left rail inline; right/bottom as overlays | full three-panel, opt-in resizable      |
| `TabNavigator`        | bottom tabs + per-tab stacks       | bottom tabs                     | promote tabs to rail                       | promote tabs to sidebar/`Workbench`     |
| Dialog w/ `SplitView` | full-screen modal                  | full-screen modal               | large partial-cover modal                  | inline two-pane dialog                  |

Dialogs integrate with `kerfjs/overlay` and its native top-layer backing
([`19-native-overlay-backing.md`](19-native-overlay-backing.md)); a layout used
as a dialog body renders inside the overlay surface.

## 5. AI guidance — choosing a layout

The AI guidance (`ui/ai/skill.md`, `ui/llms.txt`, the decision-guidance data,
and the consumer docs) must map a situation to a layout. The decision axis:

- **Simple app / few flat sections, any device →** single pane = `NavStack` with
  one entry; add `TabNavigator` if there are 2–5 co-equal major sections on
  handset.
- **Drill-down browsing (list → item → sub-item), any device →** `NavStack`;
  `SplitView` once there is room to show list and detail together (tablet
  landscape and up).
- **Two related panes where selecting on the left updates the right →**
  `SplitView`, collapsing to `NavStack` on compact classes.
- **Complex tool / editor with peripheral panels (navigator, inspector, console)
  on desktop →** `Workbench`; degrade to `NavStack`/overlays on small classes.
- **Mobile app with 2–5 top-level destinations, each its own drill-down →**
  `TabNavigator`; promote to a rail/sidebar on desktop.
- **Dialogs:** pick the same layout by complexity, then apply the dialog
  presentation column of §4 for the device class.

The guidance must give a worked example per row and state the device-class
threshold at which the presentation changes, so an assistant can pick both the
layout and its responsive behavior. **Implementation:** ticket **AI
layout-selection guidance**.

## 6. Tree-shaking

Each layout and the device-class module is its own opt-in subpath, kept out of
the root barrel so an app importing `@kerfjs/ui/nav-stack` must not pull
`Workbench` or its CSS. Like the component subpaths, each layout (and
`CollapsiblePanel`) declares a CSS-aware `browser` condition: a CSS-aware
bundler loads the layout's stylesheet plus those of the components it renders
internally (`Pane`, `Toolbar`, `List`, …), derived from the source import graph
so it cannot drift. The `import` condition stays CSS-free, and the companion
stylesheet subpath (`@kerfjs/ui/nav-stack.css`) remains for pipelines that do
not honor `browser`. (Layouts originally shipped with only the companion CSS
import; an app that imported `Workbench` then had to hand-import `pane.css`, and
internal components' styles depended on unrelated imports.) The `wire…` helpers
stay CSS-free. Node/SSR paths stay DOM- and CSS-free (device-class SSR
resolves to the caller default without touching `matchMedia`). The package's
bundle/CSS tree-shaking gates extend to cover the new subpaths.

## 7. Resolved decisions

1. **`Workbench`** — shipped as the multi-panel/IDE layout name.
2. **`TabNavigator`** — shipped as the bottom-tab container name, kept distinct
   from `TabBar`.
3. **Default breakpoints** — shipped as proposed in §2.1 (mobile 360, tablet 720,
   desktop 1024, xl-desktop 1440), tunable per reader and mirrored as `--kui-bp-*`.
4. **Subpath** — the module shipped at `@kerfjs/ui/device-class`. A broader
   `@kerfjs/ui/responsive` umbrella can still be introduced later if more
   responsive helpers appear.

**Naming review (KF-YMJH1W, KF-PSDCV0, KF-CMK0W8).** `TabNavigator` names the complete
layout: it owns persistent scenes and their bottom bar. `TabBar` names the
separate document-tab strip. The former `TabScaffold` names and imports were
deprecated in earlier 5.0 betas and removed before the 5.0 stable release; see
[`ui/docs/tab-navigator.md`](../ui/docs/tab-navigator.md) for the migration.

The shipped layouts are represented in the machine-readable component catalog,
including explicit manual-CSS delivery metadata, focused UX-demo routes, and
three-engine Playwright coverage.

These decisions are reflected in the shipped implementation, catalog metadata,
consumer guidance, demos, and tests.

## 8. Decomposition

Implementation shipped in six phases; each phase included its component + CSS,
unit and three-engine Playwright coverage, a UX-demo recipe, consumer docs
(`ui/docs/`), and machine-readable and AI catalog updates.

1. **Device-class foundation** — `@kerfjs/ui/device-class` (§2).
2. **NavStack layout** (§3.1).
3. **SplitView / list-detail layout** (§3.2).
4. **Workbench / multi-panel layout** (§3.3); generalizes the KF-7QKJRK sidebar
   animation.
5. **TabNavigator / bottom-tabs layout** (§3.4).
6. **AI layout-selection guidance** (§5) — decision matrix into `ui/ai/skill.md`,
   `ui/llms.txt`, decision-guidance, and consumer docs.

All phases above are shipped and indexed in `AGENTS.md` and
[`docs/ai/requirements-summary.md`](ai/requirements-summary.md).
