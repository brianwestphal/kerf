---
root: true
targets: ['*']
---

# kerf

`AGENTS.md` is Kerf's generated engineering guide. `CLAUDE.md` imports it, and
other tool adapters should point there directly. Edit Kerf-specific rules in
`.rulesync/rules/project-local.md`. Hot Sheet installs the curated shared rules
and skills selected in the local `.hotsheet2/guidance-sources.json`.

In a fresh worktree, restore the matching ignored `.rulesync/rules/.curated/`
inputs from the configured checkout before generating. Run
`rulesync generate --config .hotsheet2/rulesync.generated.jsonc` to regenerate
`AGENTS.md`, then repeat with `--check` and commit the source and output together.

Use the skills under your tool's provider directory. Hot Sheet installs selected
shared skills in both `.claude/skills/` and `.agents/skills/`. Keep project-owned
adapters in sync and put provider-specific configuration in its provider directory.

## Project Overview

kerf is a tiny reactive UI framework: fine-grained signals + a custom DOM diff specialized for keyed lists + a tiny JSX runtime. The whole runtime is roughly 16 KB minified + gzipped without `arraySignal`, 16 KB with it, including its sole runtime dependency (`@preact/signals-core`).

The name _kerf_ is a woodworking term — the narrow strip a saw blade removes. The framework's job is the same: apply the smallest possible cut to update your DOM.

**New to this codebase?** Read [`docs/orientation.md`](docs/orientation.md) first — a hard-capped 500-word one-pager with the module map, render-pipeline diagram, and the unusual-things checklist. It's maintained by the `/check-requirements-against-code` skill alongside the AI summaries.

## Tech Stack

- **Runtime**: Browser (modern, ES2022+). The core build and tests target Node 22.12+. The Astro + Starlight documentation site (`site/`) requires Node 22.23.4 or newer. The root `package.json` `engines.node` (`>=18.0.0`) is the **consumer** floor for everything the package publishes (`dist/` for server-side rendering and the Node-only `kerfjs setup` CLI in `setup/`, which must keep to Node 18 APIs).
- **Language**: TypeScript (strict mode, ESM-only). Dual-track toolchain: the **native TypeScript 7** compiler (installed as the `typescript7` npm alias; invoked as `node node_modules/typescript7/bin/tsc`) runs every typecheck gate (`npm run typecheck`, the three `-p` dist-typing gates, the docs-examples compile), while **`typescript@6`** (the JS-API bridge release — the native 7 package ships no JS API) stays the resolvable `typescript` package for API consumers: tsup's `.d.ts` build and typescript-eslint. Don't collapse the two — `@typescript-eslint` caps its peer at `<6.1.0` and rollup-plugin-dts needs `lib/typescript.js`.
- **Build**: tsup (esbuild + dts emit via typescript@6; `ignoreDeprecations: '6.0'` is set in `tsup.config.ts`'s `dts.compilerOptions` because tsup hardcodes the TS-7-removed `baseUrl` into the dts build — keep that waiver out of tsconfig.json so the native 7 gates stay strict). Outputs ESM + types.
- **Tests**: vitest with `happy-dom` as the default environment, wrapped by `tests/happy-dom-environment.ts` for source, dist, and UI DOM suites. The wrapper temporarily removes Node-native storage descriptors before happy-dom setup and restores them on teardown, so Node 26 storage globals cannot shadow per-environment browser storage (KF-14YDD6). Contributor tooling supports Node 22.12+; use the same DOM storage semantics on newer Node versions rather than disabling webstorage flags. `tests/unit/toElement.test.ts` overrides to `jsdom` (via `@vitest-environment jsdom`) because happy-dom's `DOMParser('image/svg+xml')` returns a document with `null` `documentElement` for SVG input — jsdom gets it right, and so do real browsers. `tests/unit/delegate-redispatch.test.tsx` overrides to `jsdom` too, because happy-dom never clears an event's stop-propagation flags when its dispatch ends, so a stopped event cannot be re-dispatched there. Both `jsdom` and `@types/jsdom` are devDeps for those files; do not remove them.
- **Firefox on macOS 27**: root/UI Playwright configurations and the UI evaluator allocate isolated temporary Firefox app-data/cache directories (`MOZ_APP_DATA` / `MOZ_LOCAL_APP_DATA`) through `ui/evaluator/firefox-app-data.mjs` (KF-SVM8Z6). They keep personal Firefox data untouched and clean their owned directories on disposal/process exit. Complete explicit environment overrides are preserved; Linux uses its normal environment. Do not grant wider filesystem permissions or disable browser coverage to address the upstream profile lookup issue.
- **Lint**: eslint flat config + `simple-import-sort` + typescript-eslint.

## Architecture

The framework is a small set of independent modules that compose. Each one earns its keep on its own; together they're a complete UI runtime.

### Source layout

- `src/index.ts` — public entry point. Re-exports everything users need.
- `src/jsx-runtime.ts` — JSX → `SafeHtml` (HTML strings) + `SafeHtml.toString()`. Configured via `tsconfig.json` `"jsxImportSource": "kerfjs"` in user code. Imports the typed intrinsic-element table from `src/jsx-types.ts`.
- `src/jsx-types.ts` — typed JSX intrinsic-element interfaces (`KerfBaseAttrs`, per-element attribute types, the `IntrinsicElements` mapping). Catches typos on tag names + attribute names at compile time. Custom elements / web components extend this via `declare global { namespace JSX { interface IntrinsicElements { 'my-tag': KerfCustomElement & {...} } } }`.
- `src/html.ts` — `html` tagged template at the `kerfjs/html` subpath: the no-build authoring path (CDN / importmap consumers write `` html`<div>${sig}</div>` `` with no JSX transform). Thin front-end over the exact JSX machinery — text holes via `_toSegment`, attribute holes via the JSX attribute branch (signal → fine-grained binding, statics rendered verbatim with real HTML names, no camelCase aliasing). Parses each template's static parts once (cached per template-strings-array identity).
- `src/reactive.ts` — re-export of `@preact/signals-core` (`signal`, `computed`, `effect`, `batch`). One-file abstraction layer so the underlying lib is swappable. `signal()`/`computed()`/`effect()` route through the `devHooks.signalFactory` / `devHooks.wrapComputed` / `devHooks.wrapEffect` slots, which only `kerfjs/dev` fills. NOTE: all three slots resolve at CREATION — signals created before the dev entry installs (or before `untrackedSignals` / `selectorFanout` is on) stay plain, computeds created before `selectorFanout` is on are never counted, and effects created before it (or before `delegateInEffect` is on) are never wrapped. `mount()`'s `listenerRebuild` hook is the fourth creation-time boundary (docs/11 §11.3.6).
- `src/bindings.ts` — fine-grained signal bindings: a `Signal` interpolated straight into a JSX/html attribute (`class={sig}`) or text hole (`{sig}`) inside `mount()` emits a marker instead of stringifying; a wiring pass attaches one effect per hole so later signal writes update the node without re-running the render. Two disjoint marker namespaces: GLOBAL holes (`data-kfb` / `<!--kfb:id-->`, wired over the mount root) and ROW holes inside `each()` (`data-kfbrow` / `<!--kfbr:id-->`, wired/disposed by both reconcile paths at row create/remove/in-place update). The marker namespace is a reserved consumer contract. Module-level `context`/`rowSink` here are the fourth sanctioned mutable location (see Design rule 5).
- `src/selector.ts` — `selector(source)` → `(key) => ReadonlySignal<boolean>`: keyed equality at O(1) per change (the select-row fan-out fix, runtime-only). One effect on the source, alive only while some key is watched; per-key signals join a closure map on signals-core's `watched` hook and leave on `unwatched`, so a removed row releases its key. Built on `reactive.ts`'s internal `rawSignal()` (bypasses the dev signal factory).
- `src/set-selector.ts` — `setSelector(source)` → `(key) => ReadonlySignal<boolean>`: membership in a `ReadonlySet` signal; a write diffs the previous set against the next and flips only added/removed members. Shares `utils/keyed-flags.ts` (the per-key watched/unwatched registry) with `selector.ts`.
- `src/utils/keyed-flags.ts` — internal core of `selector()` / `setSelector()`: per-key boolean signals registered and released through signals-core's `watched` / `unwatched` hooks, with the source subscription alive only while some key is watched.
- `src/dev-warn-config.ts` — the switch layer for the opt-in diagnostics: `enableWarnings({...})` (re-exported from `kerfjs/dev`) writes an in-memory override map and `devFlag(name)` reads it, falling through to `globalThis.process?.env`. Exists because a browser has no `process` and no bundler `define` can reach that read, which left the whole `KERF_DEV_WARN_*` family unreachable in browsers. Dev chunk only. Internal.
- `src/dev-hooks.ts` — the dev-hook registry: nullable slots core calls through (`devHooks.listRebind?.(…)`) instead of importing a `dev-*` module. Most hooks are resolved at call time, so existing stores and mounts honor diagnostics installed later; four are decided when their host is created — `signalFactory` per `signal()`, `wrapComputed` per `computed()`, `wrapEffect` per `effect()`, and `listenerRebuild` per `mount()` — so a signal, computed, effect, or mount created before the install (or before that warning's switch) stays uncovered. kerf does NOT infer dev mode — inferring it resolved to DEVELOPMENT inside production browser bundles, because bundlers substitute the bare `process.env.NODE_ENV` token and never create a `globalThis.process` object. Installation is the dev signal. Internal.
- `src/dev.ts` — the `kerfjs/dev` subpath entry: imports every `dev-*` module and installs `DEV_HOOKS`. Consumers gate it with their own flag (`if (import.meta.env.DEV) await import('kerfjs/dev')`), which folds to false in a production build so the chunk is never emitted — worth ~4.7 KB min+gzip. Re-exports `enableWarnings()` for typed opt-in switches plus `clearDevHooks`/`installDevHooks`/`devHooks` for consumer test isolation.
- `src/dev-row-key-warn.ts` — the always-on-when-installed missing-`data-key` row warning, moved out of `utils/row-contract.ts` so it ships in the dev chunk rather than the main bundle. Internal.
- `src/store.ts` — `defineStore({ initial, actions })` + global registry + `resetAllStores()`. Dev hooks for action-time `set()` behavior are read on each call; the narrow-set warning's per-store one-shot context is allocated lazily only once that hook exists.
- `src/array-signal.ts` — `arraySignal(initial)` granular collection signal at the `kerfjs/array-signal` subpath (KF-92 / KF-95). Brand-detected by `each()` so the class only ships when the consumer actually imports it.
- `src/mount.ts` — `mount(el, render)`. Wraps `effect()` + the segment-aware morph. Bulk-renders on first paint, then on subsequent renders runs `morph()` over the static surrounds (skipping any list parents) and dispatches each list to its native keyed reconciler. Conventions for morph keys, `data-morph-skip`, focus/selection preservation. The list-binding lifecycle it calls around each render lives in `mount-list-bindings.ts`.
- `src/mount-list-bindings.ts` — `mount()`'s list-binding lifecycle: `bindListsFromMarkers()` turns the `<!--kf-list:{id}-->` markers a render left in the live tree into `ListBinding`s (first-render inlined rows validated against the row contract, bindings whose container the morph rebuilt self-healed, row bindings wired), plus `cleanupOrphanBindings()` / `collectOwnedItems()` / `anyRebuiltListIsGranular()` over the binding map. Stateless. Internal.
- `src/each.ts` — `each(items, render, cacheKey? | { cacheKey?, key? })` (`key` is the list-identity string, not a row key). Keyed list iteration. Returns a structured list segment (not a flat HTML string) so `mount()` can run a native reconciler per list — no parse-the-whole-table round trip on partial updates. Per-item memoization by object identity (+ optional `key`) skips the JSX work for unchanged rows.
- `src/list-render-state.ts` — the reconciler's dispatch state machine, reified (previously implicit sentinel checks scattered across `each.ts`): `ListRenderState` (`unbound`/`empty`/`bound`), `deriveListRenderState()`, and `decideListPath()` with the documented transition table. Pure and directly unit-tested. Internal.
- `src/list-reconcile.ts` — top-level dispatcher for the keyed list reconciler (KF-112 split). Re-exports `BoundItem` / `ListBinding` / `endAnchor()` from `list-binding.ts` and defines `reconcileList()`; the latter routes to one of the two sibling reconciler files based on whether an `arraySignal` patch queue is applicable — the DOM-side restatement of `list-render-state.ts`'s `bound` precondition.
- `src/list-binding.ts` — `BoundItem` / `ListBinding` interface + `endAnchor(binding)` helper (KF-116 split). Lives in its own file so the snapshot + granular reconciler files can import the binding shape without creating a circular dependency back to `list-reconcile.ts`. Internal.
- `src/list-reconcile-snapshot.ts` — snapshot reconcile path. Calls `tryInPlaceContentUpdate` first; otherwise classify (stable/replaced/new) → bulk-parse fresh row HTML in one `innerHTML` → remove orphans/replaced → LIS pass to compute the minimum `insertBefore` set → reverse-pass move. Used for plain-array `each()` and for arraySignal-backed `each()` when the patch path can't apply (first render, post-`replace()`, post-drift). Internal.
- `src/list-reconcile-inplace.ts` — snapshot fast path (KF-260): when the new segment has the same item refs in the same order (no insert/remove/move), morph each changed row in place — reusing the granular surgical/morph ladder with a `replaceChild` fallback on a top-level tag change — instead of node-replacing it. Avoids the table-relayout cost of node replacement for external-state-driven row changes (single `selectedId` + `each()` `cacheKey`) and preserves DOM identity/focus. Subsumes (and replaced) the prior no-op snapshot fast path. Internal.
- `src/list-reconcile-granular.ts` — KF-92 patch-driven path. Applies an `arraySignal`'s update/insert/remove/move patches directly to the live DOM in O(patches). KF-93 bulk-parses contiguous insert runs; KF-94 bulk-parses consecutive update runs at any indices. Internal.
- `src/list-reconcile-fast-paths.ts` — two heuristics ahead of the granular update path's parse+morph (KF-198 / KF-206): attribute-only diffs call `setAttribute`/`removeAttribute` on the live row, text-content-only diffs patch one text node's `nodeValue`. Targets the krausest select-row / partial-update shapes. Internal.
- `src/list-reconcile-focus.ts` — focus snapshot/restore around the keyed list reconciler's move pass. Some engines (older Safari, happy-dom) blur a focused descendant on `insertBefore` even when it survives the move; this module captures and re-applies focus + selection range so the user's caret survives a row reorder uniformly. Internal.
- `src/segment.ts` — `Segment` types (`static` / `list` / `mixed`) + flatten helpers. The JSX runtime emits these from `_jsx`; `mount()` consumes them.
- `src/morph.ts` — kerf's general-purpose DOM reconciler, exported publicly as `morph(liveRoot, template)` (KF-150) and used internally by `mount()`. Accepts an `Element`, a `SafeHtml`, or a raw HTML string for the template; the optional third `ownedItems` parameter is an internal coordination channel for `mount()`'s list reconciler that public callers should omit. Replaces the prior `morphdom` dependency. Specialized: knows about `data-morph-skip`, `data-morph-skip-children` (KF-152), `data-morph-preserve` (KF-151), the focused-input/contenteditable rules, the `id`/`data-key` matching scheme, the `markersPairable` rule (a kerf marker comment — `kf-list:`/`kfb:`/`kfbr:` — pairs positionally only with the byte-identical marker, never another of the same kind; a mismatched pair would overwrite one anchor's id with another's via `morphNode` and empty the victim's region), and an `ownedItems` set whose elements are owned by the keyed list reconciler (KF-102 round 2 — the morph skips owned list rows individually but still walks every parent's children so non-list siblings around an `each()` reconcile correctly). Algorithm derived from [morphdom](https://github.com/patrick-steele-idem/morphdom) (MIT, attribution in `LICENSE`).
- `src/static-subtree-morph.ts` — `morphStaticChange()` + `scanStatic()`: the change-scoped morph for surrounds-changed re-renders. On every such `mount()` render — list-free or with `each()` lists — `runSubsequentRender` first tries it: it diffs the previous/next static HTML (common prefix/suffix), scans both strings into element tables (per-mount scan cache; an edit confined to an element's own text shifts the previous scan instead of rescanning, KF-6YWB4V), maps the change to the innermost host whose markup parses context-free (climbing above context-sensitive ancestors such as `p`/`li`/`a`/`svg`), and parses + morphs only that host's changed children. The path walk skips `each()` rows (the full walk never touches them either), and a path element it cannot descend — one holding children the template lacks, morph-protected, or focused — is morphed whole instead of the mount (KF-D1C1ME). Returns `false` — the full walk runs — for anything it cannot prove equivalent (unmodelable markup, structural edits, a root or a path tag that disagrees with the scan, a parser-repaired child, a key/protection change). Narrows docs/4 §4.4.2: imperative state on unchanged siblings/ancestors of the change survives. Internal.
- `src/attr.ts` — `attr()` public helper, two overloads: static `attr(name, value)` → a pre-computed `AttrSpec` (`.name`/`.value`/`.selector`/`.attrs` spreadable into JSX; escapes once at creation); dynamic `attr(name)` → a per-value factory for per-row data attributes. Keeps attribute names/selectors rename-safe between JSX and `delegate()` call sites.
- `src/delegate.ts` — `delegate()` (Tier 1; auto-promotes known non-bubblers to capture) + `delegateCapture()` (Tier 2 explicit-capture escape hatch). Both default to `closest()`-style walk-up matching (`{ match: 'direct' }` opts into exact-element matching) and share `DelegateOptions`.
- `src/dev-invariants.ts` — the structural invariant checks over the live list bindings (`KERF_DEV_INVARIANTS=1` warns, `=throw` throws). Each invariant is the negation of a reconciler defect that actually shipped — marker-live / marker-id, row-parent / row-live, row-order, row-alias, region-overlap, and a row-count agreement against the source length. `throw` mode exists because a warning inside a passing test is invisible: kerf's own suites turn corruption into a failure at the render that caused it. Internal.
- `src/item-version.ts` — per-item version stamps, so a same-reference `arraySignal.update()` (mutate the object and hand back the same reference) still invalidates that row's memoized HTML in every consumer of the signal. Internal.
- `src/dev-signal.ts` — dev-mode `DevSignal` subclass: one-shot warn on a `.value` write to a signal that never had a subscriber (`KERF_DEV_WARN_UNTRACKED_SIGNALS=1`). Internal.
- `src/dev-binding-warn.ts` / `src/dev-delegate-warn.ts` / `src/dev-each-warn.ts` / `src/dev-list-index-warn.ts` / `src/dev-list-key-warn.ts` / `src/dev-list-rebind-warn.ts` / `src/dev-listener-warn.ts` / `src/dev-overlay-warn.ts` / `src/dev-parser-repair-warn.ts` / `src/dev-rerender-warn.ts` / `src/dev-selector-fanout-warn.ts` / `src/dev-store-warn.ts` — the installed diagnostic family (design rules in `docs/11-dev-warnings.md`): a changed global binding source automatically retargeted on the byte-equal fast path (`…_STALE_BINDING`), `delegate()` inside an `effect()` body (`…_DELEGATE_IN_EFFECT`), `each()` under `data-morph-skip` + duplicate `cacheKey`s (`…_EACH_IN_MORPH_SKIP` / `…_DUPLICATE_EACH_KEYS`), morph-rebuilt nodes carrying imperative listeners (`…_REBUILT_LISTENERS`), value-only re-renders that could have been bindings (`…_VALUE_ONLY_RERENDER`), narrow `store.set()` calls (`…_NARROW_SET`), a rebuilt `each()` container self-healed with row-state loss (`…_LIST_REBIND`), a row-index binding read after the row moved (`…_STALE_INDEX`), markup the HTML parser silently repaired before kerf ever saw it (`…_PARSER_REPAIR`), and one signal write re-evaluating hundreds of `computed()`s of which almost none change — the per-row equality fan-out `selector()` / `setSelector()` replace (`…_SELECTOR_FANOUT`, counted through the creation-time `wrapComputed` hook on `computed()` plus the `DevSignal` write side). The `KERF_DEV_WARN_*` members are individually switched through `devFlag()` (`enableWarnings()` override, then environment fallback). Also an overlay surface opened over a modal `<dialog>` that kerf could not fully repair (`dev-overlay-warn.ts`: `hidden` without a top-layer API, `inert` for a lifted surface with focusable controls). `dev-list-key-warn.ts`, `dev-overlay-warn.ts`, and the missing-row-key warning are always on once `kerfjs/dev` is installed and deliberately skip that second gate. All are reachable only through the dev entry (`src/dev-hooks.ts` is the seam); kerf never consults `NODE_ENV` itself. Internal.
- `src/toElement.ts` — SVG-aware JSX → DOM helper. Routes SVG content through `DOMParser('image/svg+xml')`.
- `src/testing.ts` — `kerfjs/testing` subpath. Re-exports `clearStoreRegistry` for unit-test isolation.
- `src/renderDocument.ts` — `renderDocument(node, options?)` (main barrel): a tiny SSR helper that prepends the doctype to a rendered document (`"<!DOCTYPE html>" + page.toString()`), so server routes stop reinventing it. Takes a `SafeHtml` or string; optional `{ doctype }` (default `'html'`). Pure string work, no DOM dependency.
- `src/list.ts` — `bindList(parent, source, options)` + `observeRowHeights(handle)` at the `kerfjs/list` subpath (KF-472): a keyed list DISTINCT from `each()`. Each row is individually `mount()`ed (per-row fine-grained reactivity — a signal one row reads updates just that row, no full-list pass). Keys are preflighted for uniqueness before DOM mutation; rejected `arraySignal` patches are drained and the next valid state snapshot-recovers. A row-render exception during granular reconciliation likewise latches snapshot recovery for the next source notification, repairing partial batches before patches resume. `render` picks a mode per row: **content** (returns a `MountResult` — kerf makes the row element + mounts inside) or **element** (returns an `HTMLElement` / `{ el, update?, dispose? }` — that element IS the row; kerf keys/moves/reuses it, `dispose` only on genuine removal). Optional **viewport virtualization** (`virtualize: { rowHeight, overscan?, minRows?, containerClass?, containerId?, mode?: 'window' | 'content-visibility' }`; the handle also exposes `container`): `rowHeight` is a fixed `number`, a `(item, index) => number` for app-declared variable heights (prefix-sum `offsets[]` + binary-search window), or `{ estimate }` for measured heights (the app reports real heights via the returned `BindListHandle`'s `setHeight(key, px)`, or the `observeRowHeights` ResizeObserver helper; kerf anchor-corrects `scrollTop`; `measured` is pruned to live keys). `minRows` renders all rows below a threshold (one DOM shape); a parent `ResizeObserver` re-windows on resize / 0-height-at-mount. `source` is a `signal<T[]>` or `arraySignal` (a non-virtualized `arraySignal` takes a granular O(patches) path). Imports `mount`+`effect` (pulls the render core).
- `src/list-row-controller.ts` — internal keyed-row owner for `bindList`: construction/mode detection, row map + DOM order, focus-preserving snapshot and granular paths, row disposal, and one shared item-replacement contract for both paths. Internal.
- `src/list-virtualization-controller.ts` — internal virtualization owner for `bindList`: fixed/declared/measured height models, prefix sums and window search, content-visibility styling, rAF scheduling, parent resize/scroll lifecycle, measurement anchoring, and render subscriptions. Internal.
- `src/router.ts` — `createRouter(options)` at the `kerfjs/router` subpath (KF-532): a client-side router, the "postcard router". Returns a handle with a reactive `route` signal (`{ path, params, query, hash }`), `navigate(path, { replace?, state? })` / `back()` / `forward()`, `match(pattern)` / `activeClass(pattern, className)` reactive active-link helpers, `outlet()`, and `dispose()`. **Matching** is a hand-rolled `:param` + trailing `*rest` wildcard + `*` catch-all segment matcher (zero-dep). **Outlet** is a keyed morph, not new machinery: `outlet()` returns the matched component in a `<div data-router-outlet data-key="<matched pattern>">`, so kerf's keyed reconcile replaces the page wholesale on a route change (different pattern → different key) and morphs in place on a same-route param change (same pattern). **Link interception** is one `delegate(document.body, 'click', 'a[href]')` (guards: same-origin, left-click, no modifier/`download`/non-`_self` `target`, opt-out via `data-router-ignore`/`rel="external"`; `interceptLinks: false` disables). `mode: 'history'` (default) or `'hash'`; optional `base`. Scope is deliberately the postcard — **no** nested layouts / loaders / lazy routes / guards / SSR (compose with kerf primitives). Imports `jsx` (outlet) + `delegate` + signals; **not** `mount` (the app mounts). Core stays router-free — opt-in, tree-shakeable. See `docs/20-router.md`.
- `src/overlay.ts` — the re-export-only `kerfjs/overlay` composition entry. It joins the focused core, four promise-dialog helpers, positioning primitives, and toast without implementation modules importing back through the public barrel.
- `src/overlay-core.ts` — internal `overlay()` transaction, focus trap/restore, dismissal, per-document stack arbitration, native top-layer hosting, modal-dialog host-slot selection, and the `wireDialog()` helper for promise dialogs. The anchored surface modules depend on this core; it never imports them.
- `src/overlay-popover.ts` — `popover()` lifecycle: non-modal anchored surface, outside-click defaults, positioning/resize cleanup, and anchor-removal teardown. It uses the shared overlay transaction and positioning primitives.
- `src/overlay-tooltip.ts` — `tooltip()` lifecycle: pointer/focus presence, delayed show/hide, positioning, failed-show rollback, and anchor-removal teardown. It uses the shared overlay transaction and positioning primitives.
- `src/overlay-dialogs.ts` — internal compatibility aggregator that re-exports the four focused promise-dialog modules to the public composition entry.
- `src/overlay-confirm.ts` — `confirm()` implementation and its option/render-slot types.
- `src/overlay-prompt.ts` — `prompt()` implementation, its option/render-slot types, and the shared `FieldValidator` type.
- `src/overlay-form.ts` — `form()` implementation and its field/option/render-slot types; imports `FieldValidator` as a type from `overlay-prompt.ts`.
- `src/overlay-choice.ts` — generic `choice()` implementation and its action/option/render-slot types.
- `src/overlay-toast.ts` — `toast(content, options?)` for `kerfjs/overlay` (KF-513, split out of `overlay.ts`): a non-modal, auto-dismissing notification that stacks in a shared body-level region (`{ el, dismiss }` handle; `mode: 'replace'` collapse-to-latest with `'fade'`/`'instant'`; `variant`; `enterClass`/`exitClass`+`exitDuration` for CSS entrance/exit; `dismiss({ instant: true })` for synchronous teardown). The region's active set lives on the region DOM element via a `Symbol` — no module-level mutable state. Re-exported from `overlay.ts`. Imports `mount`.
- `src/overlay-position.ts` — the standalone anchored-positioning primitives for `kerfjs/overlay` (KF-511, split out of `overlay.ts`): `positionAnchored(el, anchor, options?)` (one-shot — `position: fixed` set before measuring per KF-507, below/above flip-on-overflow, horizontal clamp, `align` start/end, `gap`) and `autoReposition(el, anchor, options?)` (positions once, then re-runs on capture-phase scroll + resize; returns a disposer), plus `PopoverPlacement` / `AnchorPositionOptions`. Usable on any element with no overlay lifecycle; `popover` / `tooltip` build on them. Re-exported from `overlay.ts` so the subpath surface is unchanged. No signals / render core.
- `src/scope.ts` — the `kerfjs/scope` subpath: group disposers so append-heavy UIs stop leaking detached-but-subscribed effects/listeners. `createScope()` → a reusable element-free disposer group (`add` / `dispose` / `signal` / `size`); `disposeScope(el)` → a WeakMap-keyed accumulating scope (`add` / `mount` / `effect` / `delegate` wrappers + idempotent `dispose()`); `disposeSubtree(root)` sweeps a subtree; `observeRemovals(root)` installs one `MutationObserver` that auto-disposes after permanent removal while preserving nodes moved/reordered within the observed root. No module-level mutable state: element scopes live in a `WeakMap`, standalone scopes in a closure.
- `src/async.ts` — the `kerfjs/async` subpath: `resource<T, I>()` models async state (`{ status, data, error, progress, input, revision }`) with a built-in stale-response guard (out-of-order responses dropped), never-rejects (errors land in `value.error`), stale-while-revalidate, opt-in progress, `input` threading, and an SWR cache (`cacheKey` / `cached` / `cachedKeys` / `clearCache` / `revision`). Signals only, no render core.
- `src/timing.ts` — the `kerfjs/timing` subpath: `debounce(fn, ms)` (trailing-edge) / `throttle(fn, ms)` (leading + one trailing) — both callable with `cancel()` / `flush()` — and `debouncedSignal(source, ms)`, a read-only signal that trails `source` so it composes inside the reactive graph. `throttle` installs each cooldown before calling user code, so a leading or trailing callback may cancel its own active window and reentrant calls otherwise remain throttled. `debounce` / `throttle` are dependency-free; `debouncedSignal` pulls signals only.
- `src/remount.ts` — the `kerfjs/remount` subpath: `remountOn(parent, key, render, options?)`, the opposite of morph-by-default — REPLACE a subtree wholesale when `key` changes (a signal or a thunk) instead of morphing it. Names the hand-rolled `data-key={`gen-${n}`}` + `data-morph-skip` trick, for library-owned subtrees that must re-init on fresh DOM. `options.onMount(root)` runs after each (re)mount to bind a widget (return `attach()`'s disposer for synchronous teardown). Its disposer is idempotent and relinquishes ownership after the first call, so later external content in `parent` survives repeated disposal. Imports `mount`+`effect`.
- `src/attach.ts` — the `kerfjs/attach` subpath: `attach(node, setup)` binds a non-kerf widget's lifecycle to ONE existing DOM node (a `data-morph-skip` host). NOT React `useEffect` (no dep array / re-run / scoping; setup runs once immediately); closer to `connectedCallback`/`disconnectedCallback`. A node may start disconnected: document observation plus a temporary animation-frame watch catches its first connection (including direct insertion into an already-connected shadow root), then teardown runs once when it leaves the document (including ancestor/shadow-host removal), or on the returned disposer. Explicitly disposing an abandoned never-connected node cancels that watch. Re-creation via `kerfjs/remount`. DOM only (no signals, no render core) — the smallest subpath.
- `src/actions.ts` — the `kerfjs/actions` subpath: `action(value)` returns a `data-action` `AttrSpec` (a thin specialization of `attr()`); `delegateActions(root, eventType, table, options?)` wires a whole `data-action` handler table with one delegated listener (built on `delegate()`) and returns a disposer. Formalizes the most-reinvented idiom — one `data-action` table as the single source of truth for both the JSX attribute and the delegate dispatch. Adds nothing to the main barrel.
- `src/utils/dev-readonly.ts` — dev-only deep read-only `Proxy` for `defineStore`'s `get()` snapshot (`devReadonlyProxy` throws on any write, lazily wraps nested objects) + `toRaw()` unwrap so `set({ ...get() })` stores plain objects. Never freezes the live state.
- `src/utils/escapeHtml.ts` — HTML / attribute escaping helpers used by the JSX runtime.
- `src/utils/moveNode.ts` — `moveNode(parent, node, ref)`: state-preserving DOM move (KF-518). Uses `Node.prototype.moveBefore()` — an atomic move that keeps focus / selection / running CSS animations / `<iframe>` + media state across a reorder — where the engine supports it AND `node.isConnected` (so a freshly-parsed detached node, for which `moveBefore` throws, falls back to `insertBefore`). Wired into every keyed-reorder MOVE site (`each` snapshot `applyMoves` + granular `move` patch, `bindList` reverse pass + `move` patch, `morph`'s keyed/positional/list-marker moves); insert-only sites keep `insertBefore`. Fallback is byte-for-byte the prior behavior. See `docs/18-state-preserving-moves.md`.
- `src/utils/overlay-host.ts` — the overlay host slot rule (`OVERLAY_HOST_SELECTOR` = `[data-kerf-overlay-host][data-morph-skip]`, `isOverlayHost()`): the one sanctioned nested-mount boundary. `mount()`'s nesting guard stops at it, and the enclosing mount's binding + `each()` marker scans never descend into it, so a `kerfjs/overlay` surface can be mounted inside a kerf-mounted modal `<dialog>`.
- `src/utils/isUserAgentOwnedAttr.ts` — the shared element-owned-attribute rule: `open` on `<details>`, `<dialog>`, and any custom element (Web Awesome popups reflect their live open state) is never REMOVED by the morph or the keyed-list attribute fast path just because the template omits it; setting it from the template still applies. Also owns `RENDERED_ATTRS`, the per-custom-element record of the attribute names its template last rendered (the morph removes an omitted attribute only when the previous template rendered it, so reflected Web Awesome defaults are not flipped every render), and `seedRenderedAttrs()` / `hasCustomTag()`, which seed that record from the template when kerf creates an element (mount first render, morph insertion/replacement, `parseRowTemplate` rows).
- `src/utils/syncFormProp.ts` — form-state property sync: `checked`/`value`/`selected` live properties follow an attribute the reconciler actually MUTATES (browsers detach property from attribute once a control is dirty). Called by the morph's attribute writer and the binding writer only at real attribute mutation, so uncontrolled usage is never touched.
- `src/utils/parseTemplate.ts` — static-parts state machine for the `html` tagged template: classifies each `${…}` hole as text or complete-attribute-value; holes in unprovable positions (tag names, attr names, partial values, comments) throw with actionable messages.
- `src/utils/url-screen.ts` — shared URL-attribute screening for `href`/`src`/`formaction`/etc.: drops `javascript:`/`vbscript:` + script-executing `data:` subtypes, normalizing control-char/whitespace scheme obfuscation first; `raw()` is the documented opt-out. Throws in dev, warns + drops in prod. Used by both the static attribute renderer and the live binding writer.
- `src/utils/jsx-attr-aliases.ts` — `ATTR_ALIASES` table mapping camelCase JSX attributes to their HTML / SVG equivalents (extracted from `jsx-runtime.ts` so the alias data is a separable concern from the runtime logic).
- `src/utils/row-contract.ts` — shared "exactly one top-level element per row" helpers (KF-103). `ROW_HTML_SNIPPET_MAX`, `truncateRowHtml`, `parseRowTemplate`, `rowContractError`. Used by both reconcile paths and by `mount-list-bindings.ts`'s first-render `validateInlinedRowMatch`.
- `ui/` — the standalone `@kerfjs/ui` sibling package: SafeHtml component primitives, namespaced semantic CSS, explicit ESM/type/CSS subpaths, the `select/register` custom-element boundary, AI docs, and a production-backed UX catalog. It shares kerfjs versions/tags but has its own manifest, lockfile, tests, and release workflow. See `docs/21-ui-package.md`. **Before any UI work (building components, demos, or recipes) read [`ui/CLAUDE.md`](ui/CLAUDE.md) first** — the decision discipline that keeps layouts right: don't fight the components, don't double-inset, trust defaults, reach for a primitive/token before custom CSS, and **always dogfood the `@kerfjs/ui` components** (the catalog, demos, and recipes included) instead of hand-rolled markup and CSS — ask when unsure whether a customization matters. Its canon is `ui/docs/design-philosophy.md` (why) and `ui/docs/component-selection.md` (which component). Do a real-browser visual QA pass on every visual change. **Components own their styles; configure, never override.** A component's stylesheet styles only that component: when a child must adapt inside a parent, the *child* styles itself in that context in its own CSS (`.kui-toolbar-control-group[data-size="compact"] > .kui-popup-menu { … }` lives in `popup-menu.css`). A parent may key its own elements on a child's state (`:has(> .kui-select[open])`) and style raw native / raw Web Awesome children no kerf component owns, but names kerf children by class, never by bare `wa-*` tag. Never write another component's `--_kui-*` / `--kui-*` variables or add a hook class to a composed child's root to restyle it; context values a parent provides are named after the parent. A needed variation with no prop gets a prop (or a component-gap ticket), never an override. `npm --prefix ui run check:css-ownership` enforces this, and the same rule is the guidance we give downstream apps and component packages (`ui/ai/skill.md`, `ui/docs/design-philosophy.md`).
- `bench/` — performance tooling for [`krausest/js-framework-benchmark`](https://github.com/krausest/js-framework-benchmark). `bench/kerfjs-impl/` is the kerf entry, **merged upstream** at `frameworks/keyed/kerfjs/` — keep it in sync and open a follow-up upstream PR to bump the pinned kerfjs version on release. `bench/import-krausest.mjs` imports the official upstream numbers into the published `bench/results.{json,md}` (the site's source of truth). `bench/setup.sh`, `run.sh`, `aggregate-results.mjs` are the LOCAL dev-only harness (profiling on your own machine; writes the gitignored `bench/results.local.*`). See "Performance comparison numbers" below.

### Public API surface

Everything users import lives at the top level of `kerfjs`:

```ts
import {
  signal,
  computed,
  effect,
  batch,
  selector,
  type Selector,
  setSelector,
  type SetSelector,
  type Signal,
  type ReadonlySignal,
  defineStore,
  resetAllStores,
  type Store,
  mount,
  type MountResult,
  morph,
  each,
  type EachOptions,
  attr,
  type AttrSpec,
  delegate,
  delegateCapture,
  type DelegateOptions,
  toElement,
  renderDocument,
  type RenderDocumentOptions,
  SafeHtml,
  isSafeHtml,
  type JSXChildren,
  raw,
  Fragment,
} from "kerfjs";

// Optional, separate subpath — apps that don't use granular collection signals
// shed ~1 KB from the main barrel.
import {
  arraySignal,
  type ArraySignal,
  type ArrayPatch,
} from "kerfjs/array-signal";

// Optional no-build authoring path — tagged template with identical runtime
// semantics to JSX, for CDN / importmap consumers with no JSX transform.
import { html, type HtmlValue } from "kerfjs/html";

// Optional, tree-shakeable companion-utility subpaths — each covers a pattern
// real apps hand-roll; none add to the main barrel unless imported.
import { bindList, observeRowHeights, type BindListHandle } from "kerfjs/list";
import {
  createRouter,
  type RouterHandle,
  type RouteState,
} from "kerfjs/router";
import {
  overlay,
  confirm,
  prompt,
  form,
  choice,
  popover,
  tooltip,
  toast,
  positionAnchored,
  autoReposition,
} from "kerfjs/overlay";
import {
  createScope,
  disposeScope,
  disposeSubtree,
  observeRemovals,
} from "kerfjs/scope";
import { resource } from "kerfjs/async";
import { debounce, throttle, debouncedSignal } from "kerfjs/timing";
import { remountOn } from "kerfjs/remount";
import { attach } from "kerfjs/attach";
import { action, delegateActions } from "kerfjs/actions";

// Development diagnostics. kerf does NOT infer dev mode; the consumer gates
// this with their own build's flag, so it folds away in production.
if (import.meta.env.DEV) await import("kerfjs/dev");
```

The JSX runtime sits at `kerfjs/jsx-runtime` (subpath export). Users configure it via `tsconfig.json`'s `"jsxImportSource": "kerfjs"`. `kerfjs/jsx-runtime` also re-exports the typed JSX building blocks (`KerfBaseAttrs`, `KerfCustomElement`, `AttrLike`, `AttrValue`, `DataAriaAttrs`) for declaration-merging custom-element types into `JSX.IntrinsicElements` (KF-100). The `kerfjs/testing` subpath exposes `clearStoreRegistry` for test isolation.

### Design rules

1. **No virtual DOM.** Render JSX to HTML strings (with structured "list" and "mixed" segments where lists appear); let `morph()` reconcile the static surrounds and the list reconciler own its rows.
2. **No compiler — not required, not optional.** Plain JSX, plain TypeScript, plain esbuild. No special build step in the consumer's project beyond what they already use. This is a hard rule, not a "no required compiler" rule: kerf will not ship an opt-in codegen package either. Anyone who wants compile-time fine-grained reactivity should pick Solid — that's Solid's whole value prop and Solid does it better than a kerf-compiler ever could. Kerf's positioning is "the fastest framework that needs no build step beyond your existing one," which means the architectural ceiling vs Solid (~6.5ms select-row, ~19ms partial-update on krausest) is the ceiling kerf accepts. Closing the runtime-vs-compiled gap on the remaining update-path benchmarks is the goal; matching Solid specifically is not.
3. **Tier 1 / Tier 2 / Tier 3 listener model.** `delegate()` covers bubbling events and auto-promotes the well-known non-bubblers (focus, blur, scroll, load, error, mouseenter, mouseleave) to capture phase under the hood; `delegateCapture()` is the explicit-capture escape hatch — same `closest()`-style walk-up matching as `delegate()` by default, with `{ match: 'direct' }` as the exact-element opt-in; `data-morph-skip` for library-owned subtrees.
4. **One primary export per file.** Each file has one main exported function/concept.
5. **Module-level mutable state is restricted to four documented places.** (a) `store.ts:REGISTRY` — exists only to make `resetAllStores()` work. (b) `each.ts:context` (+ `each.ts:renderingRow`) — a single mutable reference to the current render context (`{ counter, caches }`) that `mount()` sets at the start of each effect run via `_setRenderContext` and clears afterwards, alongside the `renderingRow` flag `inRowScope()` sets and restores through a try/finally so a keyed `each()` reached from INSIDE a row is reported as that rather than as two sibling lists sharing a key. Same render-scoped lifetime, same concern — two fields of one context. The cache map itself is owned by each `mount()`'s closure (not module-level), so per-mount caches are separate, per-callsite caches within a mount are separate (different list ids), and the KF-87 inline-render-fn regression that came from the previous KF-73 per-render-fn keying is gone. (c) `dev-hooks.ts:devHooks` — the dev-hook registry the `kerfjs/dev` entry installs into; like `REGISTRY` it depends on exactly one copy existing at runtime, which `splitting: true` guarantees. (d) `bindings.ts:context` / `bindings.ts:rowSink` (+ its `bindings.ts:rowCounter`) — the fine-grained-binding collection context, set/cleared the same render-scoped way. Not counted against the rule: `WeakMap` caches and side tables whose entries die with their key object (`bindings.ts:insertedTextNodes`, `html.ts:PARSE_CACHE`, `item-version.ts:versions`, `scope.ts:scopes`, `list.ts:VIRTUAL_INTERNALS`, `utils/moveNode.ts:scrollMarks`); **bounded memo caches whose entries are a pure function of the key and are observable only as performance** (`jsx-runtime.ts:VALIDATED_ATTR_NAMES`, capped at 1,024 validated attribute names so untrusted spread keys cannot grow it); the observability-only `html.ts:parseCount` test-hook counter; dev-only bookkeeping in the `dev-*` modules — the one-shot dedup flags plus `dev-delegate-warn.ts:depth`'s nesting counter — which is dev-only and observable only as warning suppression; and **monotonic latches that guard an optimization and are observable only as performance** (`item-version.ts:anyVersioned`, which keeps every version lookup off the WeakMap until some `update()` has actually bumped one, so an app that never mutates in place pays nothing per row). Everything else flows through arguments.

   The rule's force comes from being exhaustive, so **a top-level `let`, or a top-level `const` container (`Map`/`Set`/`WeakMap`/`WeakSet`/array/object) that a function mutates, in `src/` that fits neither list is a finding even when the code is right** — it means this rule needs updating. Name every entry as `file.ts:name` (path relative to `src/`): `npm run check:design-rule-5` matches that exact pair, so a same-named variable in another file does not pass on an existing entry's coattails. A lookup table filled once while its module loads is not mutable state.

### What kerf is NOT

- Not a component framework. `<MyComponent props />` works as JSX sugar — the runtime calls `MyComponent(props)` and uses the returned JSX — but there are no hooks, no lifecycle, and no per-instance state. Components are plain functions; state lives in module-scope signals or stores.
- Not a router — _the core_ is not. An opt-in, tree-shakeable `kerfjs/router` subpath (the "postcard router") exists for apps that want one; it adds nothing to the main barrel until imported, so the core stays router-free. Not a state-management library beyond the bare store factory. Not an SSR framework (though `SafeHtml.toString()` works server-side).
- Not opinionated about styling. Bring your own CSS.

## Build

```bash
npm run build # tsup → 15 ESM entry shims (index, jsx-runtime, testing, array-signal, html, actions, overlay, scope, async, list, router, timing, remount, attach, dev) + shared dist/chunk-*.js + .d.ts
npm run dev   # tsup --watch
```

`tsup.config.ts` runs with `splitting: true` so shared modules (`SafeHtml`, the store `REGISTRY`) live in a single chunk imported by every entry. See `docs/ai/code-summary.md` for the rationale (KF-14 / KF-15).

## Testing commands and gates

```bash
npm test                          # vitest vs src/, with coverage
npm run test:watch                # vitest watch mode
npm run test:unit                 # tests/unit only
npm run test:integration          # tests/integration only
npm run test:dist                 # build, then targeted dist regression suite (tests/dist) vs dist/
npm run test:dist:full            # build, then full unit + integration suite remapped onto dist/
npm run test:dist:jsx-typing      # KF-123: build, then `tsc -p tests/dist/jsx-typing/tsconfig.json` — typechecks consumer .tsx against dist/jsx-runtime.d.ts
npm run test:packed:jsx-typing    # pack kerfjs, compile the consumer’s JSXChildren and edited signal leaves, then verify the rendered text, titles, and mount counts
npm run test:dist:examples        # build, then typechecks the complete example apps (site/src/examples/complete/) against dist/
npm run test:dist:scaffold-typing # build, then typechecks the create-kerf-component template's src/ against dist/ (the living-proof gate for the scaffold)
npm run test:browser              # build, then Playwright across chromium/firefox/webkit (tests/browser/) — globalSetup also rebuilds tests/dist/consumer-app/ AND tests/dist/example-apps/ (KF-165)
npm run test:ui                   # run the @kerfjs/ui package's unit, bundle, and contract suites
npm run format                    # write Prettier formatting across repository source and structured-content files
npm run format:check              # verify repository-wide Prettier formatting without writing
npm run typecheck                 # tsc --noEmit
npm run lint                      # eslint plus the repository-wide Prettier check
npm run check:docs:test-inventory # KF-109: ensures docs/ai/code-summary.md mentions every test file in tests/
npm run check:docs:api-coverage   # KF-162: ensures docs/8-api-reference.md mentions every public export from src/index.ts and its subpaths
npm run check:docs:dev-warns      # KF-443: asserts `docs/11-dev-warnings.md` and `src/dev-warn-config.ts`'s `ENV_NAME` map name the same set of `KERF_DEV_WARN_*` diagnostics in both directions, and that the `11.2.N` section headings run 1..N in document order (other docs cross-reference them by number, so an appended-without-renumbering section sends readers to the wrong place)
npm run check:design-rule-5       # KF-444: fails if a top-level `let`, or a top-level `const` container a function mutates, in `src/` is not accounted for by Design rule 5 — either named in the rule as `file.ts:name` or living in a `dev-*` module (covered categorically). A hit is a finding even when the code is correct: the rule is only useful for judging a NEW mutable while its list is complete, and it had silently stopped being complete twice
npm run check:skills              # KF-446: fails if a `.claude/skills/*/SKILL.md` restates a threshold or path that its real owner disagrees with — the file-length rule (AGENTS.md), the coverage thresholds (`vitest.config.ts`), the dist entry list (`tsup.config.ts`), or a `src/…` path that no longer exists. Three skills had rotted this way at once; a stale skill fails silently, as an agent confidently reporting findings that aren't real
npm run check:docs:site-tickets   # KF-433: fails if a `KF-NN` ticket marker appears in any site-published markdown — everything under site/src/content/docs/ (plus any docs/*.md listed in site/scripts/lib/published-docs.mjs's PUBLISHED_SOURCE_DOCS; currently none, since the numbered docs are no longer published verbatim)
npm run check:cdn-versions        # KF-458: fails if a version-pinned CDN URL in README.md / docs/6-jsx-runtime.md / docs/ai/usage-guide.md drifts off the current major — every `kerfjs@N` must match package.json's major and every `@preact/signals-core@N` its dependency major. The no-build examples pin to a major (`kerfjs@4`), so this only fires at a major bump (or a hand-edit typo); fix each source it names. (The site's own hand-authored jsx page carries its own CDN pins now — it's no longer synced from docs/6 — so update it directly if it drifts.)
npm run check:docs:api-signatures # KF-343: builds, then verifies each public function export's signature in docs/8-api-reference.md matches the emitted dist/*.d.ts (param names + arity + return type per overload). In the check chain it runs after the build step (no rebuild)
npm run check:features            # KF-284/286/289: ensures every behavior in the docs/14-feature-coverage.md index maps to a live guarding test, AND every public value export is represented by an index row (a behavior/transition axis orthogonal to line coverage)
npm run check:bundle-size         # KF-428: builds, then bundles fourteen consumer entries (one per public subpath plus the main barrel and `main-no-dev-code`) against dist/ (esbuild --bundle --minify + gzip, prod NODE_ENV define) and fails any over budget. It also gates the PROSE: every place the docs advertise a size (README, llms.txt, the AI summaries, the migration pages, …) is matched against the measured figure, and each migration page's Delta row must equal the gap between its own rows — a reworded claim that stops matching FAILS rather than silently going unchecked. Budgets RATCHET — an entry more than 0.35 KB under budget also fails, asking you to lower it so a win can't silently erode. The `main-no-dev-code` entry additionally greps the production bundle for dev-only markers, so any `dev-*` module reaching the main entry fails even if it were free. `--why <entry>` prints the per-module byte breakdown; `--report` prints sizes without failing
npm run check:docs:examples       # ensures /kerf/run/ doc links resolve to built+tested examples, doc/source example pairs match, self-contained kerf code blocks compile, and multi-file API recipes (blocks headed `// <file>.ts`, such as the Worker recipe) compile together, with the internal and site copies identical
npm run fuzz:soak                 # long fuzz soak — windows of seeds in fresh processes, no total limit (`-- --total 200000`)
npm run check:lockstep-versions   # sync-lockstep-versions --check: all four packages and their embedded ranges carry one version (also runs inside `check`)
npm run check:scaffold-catalog-schema # the create-kerf-component copies of the ui/ai composition and catalog-extension schemas match (also runs inside `check`)
npm run check:ui                  # npm --prefix ui run check: the full @kerfjs/ui gate on its own
npm run ticket:timing             # scripts/ticket-timing.mjs: the Hot Sheet phase-timing helper (docs/25-ticket-timing.md)
npm run bench:micro               # vitest bench micro-benchmarks (vitest.config.bench.ts); local profiling only
npm run check                     # local pre-push gate (guidance-integrity wrapper; records a pass): lint + typecheck + doc inventory/api-coverage/site-tickets/cdn-versions/dev-warns + skills + design-rule-5 + features + lockstep & scaffold-schema checks + ai-bundle sync + test + build + bundle-size + api-signatures + both dist:* suites + jsx-typing/packed-jsx-typing/examples/scaffold typing gates + docs-examples check + scoped sibling-package gates (see below)
npm run check:core                # the check chain invoked by `check` (one step at a time through `scripts/run-check-steps.mjs`, which prints and records per-step durations); call `check`, not this directly, so tracked Hot Sheet guidance is guarded against external config-sync writes
npm run check:audit               # KF-450: `npm audit --omit=dev --audit-level=high` — the PUBLISHED tree, which is the only surface a consumer inherits (`@preact/signals-core` for the runtime, plus `minimatch` / `yaml` for the Node-only setup CLI). Dev-tree advisories get their own tickets rather than gating here, because a permanently-red audit is one nobody reads. Runs in `check:full`, NOT `check`: audit needs the network and the ordinary pre-push gate must work offline
npm --prefix site run check:audit # audits the complete private site build tree, including devDependencies, and fails on high/critical advisories. It runs in the networked CI site job rather than the offline root check
npm run check:full                # KF-118: extended pre-push gate — `check` plus the production audit and the Playwright browser suite (chromium/firefox/webkit), which exercises tests/dist/consumer-app/ end-to-end
```

For local Playwright work, run Chromium only by default (for example,
`npm run test:browser -- --project=chromium` or the affected package's focused
Playwright command with `--project=chromium`). Add Firefox and WebKit locally
only when diagnosing an engine-specific failure, changing browser-sensitive
behavior, or deliberately validating a cross-browser concern. CI remains the
authoritative full Chromium/Firefox/WebKit matrix; ordinary local iteration
does not need to duplicate it.

**CI unavailable.** Automatically switch to local-only verification when CI
cannot run or its result cannot be obtained through the available provider
access. Run the applicable project checks for the change on the current
machine's platform and skip CI and non-local platforms. Record why CI was
unavailable, which platform and checks ran, and their results. Passing local
checks satisfy Kerf's ticket verification and completion requirements during
the outage, including the shared covering-CI requirement below. A pending or
failing CI run follows the normal workflow whenever CI is available.

Concurrent local WebKit browsers across sessions can exhaust macOS
IOSurfaces and crash WindowServer (one WebKit page holds about 500-800). The
root and `ui/` Playwright configs therefore call `prepareWebkitRun()`
(`scripts/playwright-webkit-guard.mjs`, KF-5YWM5X): before any worker starts,
a local run that includes WebKit holds slots of the machine-wide
`browser-engines` resource-claim pool that Hot Sheet 2 shares across
repositories (`scripts/browser-slots.mjs`: `browser-engines/webkit-1` …
`webkit-N`, N = `HOTSHEET_WEBKIT_SLOTS`, default 2, through
`hotsheet-cli resource`), one per WebKit worker, and caps the `webkit`
project's workers at the slots it holds; the `@kerfjs/ui` evaluator's
integration tests, which launch real WebKit, hold one slot for their file. A
full pool makes the run wait.
`HOTSHEET_BROWSER_SLOTS=off` opts out. Without the pool (no `hotsheet-cli`,
or opted out) the interim guard applies: a local `--repeat-each` above 1 that
includes WebKit is refused unless `KERF_ALLOW_WEBKIT_REPEAT=1` is set while no
other browser suite runs, and any local WebKit run warns. CI is unaffected.

For the shared **Visual QA** review, run `npm run test:visual` from `site/`
on every site-facing change. Its Playwright suite builds three full-page captures
for every emitted HTML surface (including standalone pages such as `404.html`)
at desktop, tablet, and mobile widths while checking page overflow, broken
images, and collapsed main content. Set `KERF_VISUAL_ROUTE=api/` (or another built route such as
`run/chat/`) to focus the matrix while iterating, then run the unfiltered command.

**Scoped sibling-package gates.** The last step of `check:core` is `scripts/check-package-gates.mjs`, which makes the local gate agree with CI's per-package jobs. It diffs against the upstream merge-base (including uncommitted and untracked files) and runs `npm --prefix ui run check` when `src/`, `ui/`, or the root manifest/lockfile changed — `@kerfjs/ui` bundles the core, so a core-size change can break its demo budget — plus the `eslint-plugin` check (matrix parity, lint, then the rule tests) when `eslint-plugin/`, `ui/ai/`, `ui/package.json`, or `.github/workflows/ci.yml` changed (its rules read `@kerfjs/ui`'s shipped catalog and profile data, and `ci.yml` holds its ESLint matrix) and the `create-kerf-component` check (lint, then tests) when its directory or a `ui/ai` schema it bundles changed; with no upstream it runs all three. It also prints a warning when the latest completed CI run on `main` is not green (via `gh`; prints a non-blocking unavailable-status warning when `gh` is unavailable or offline). `KERF_SKIP_PACKAGE_GATES=1` / `KERF_SKIP_CI_STATUS=1` opt out. The browser-heavy CI gates — ui `test:e2e`, the design-template drift render, and the root Playwright matrix — remain CI-only; run them locally when a change is browser- or template-sensitive.

`npm run check` is what the husky pre-push hook runs — the canonical "is everything green" command and the minimum gate once per coherent push batch. A passing local `npm run check` on a clean worktree records its verified tree under the git directory; the hook then skips an identical rerun when the worktree is still clean and every pushed ref has that exact tree (any dirty state, different tree, Node.js / platform / architecture change, reinstalled dependencies in the root or a gated sibling package, or failed/interrupted rerun runs the gate normally; `KERF_FORCE_CHECK=1 git push` always runs it — see `docs/25-ticket-timing.md`). The pre-commit hook deliberately runs only `git diff --cached --check`, so ticket-sized commits stay fast while whitespace errors still fail immediately. The pre-push gate snapshots `AGENTS.md`, `CLAUDE.md`, and both generated Hot Sheet skill files before running the chain, then fails if an external config synchronizer changes any of them while the gate is active. It includes lint, TypeScript compilation/typechecking, unit tests, and the production build. Multi-source agent guidance (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, and provider directories such as `.agents/`, `.claude/`, `.codex/`, `.cursor/`, and `.gemini/`) is excluded from repository-wide Prettier enforcement; its owning generator or synchronizer controls its formatting. `npm run check:full` is the heavier opt-in gate: use it when browser-sensitive work also needs local Playwright coverage (SVG/MathML namespacing, IME composition, mutation counts, stateful attributes — anything the happy-dom unit tests can't model truthfully). CI covers the same gates on every push/PR without running `check` as one job (see `.github/workflows/ci.yml`): separate test, lint, typecheck, build/dist, site, browser, and per-package jobs, plus a `gates` job that runs the rest of `check:core` through `scripts/run-check-steps.mjs check:core --skip …` (the doc, skill, design-rule, feature-coverage, lockstep, AI-bundle, bundle-size, API-signature, and typing gates; the runner fails if a skipped step identifier no longer exists) followed by `check:audit`. Only `check-package-gates` stays local, because CI runs each sibling package's own job.

Coverage thresholds (`vitest.config.ts`): **100% lines, functions, branches, and statements** on `src/`. KF-08XCMP tested seven reachable branches and KF-STDHB7 annotated eighteen unreachable defensive arms with a local `c8 ignore` reason each. The 2026-11-08 root run measured 100% on all four axes. Do not lower a floor to make a build pass; test reachable behavior or explain and annotate an impossible arm at its source.

### Kerf's test suites

The shared **Testing Philosophy** rule applies; these are kerf's suites and the kerf-specific practice on top of them.

- **Unit tests** (`tests/unit/`): Test each module in isolation with `happy-dom`. Mock external state (timers, network) but exercise real logic.
- **Integration tests** (`tests/integration/`): Exercise the full pipeline — signals + stores + mount + delegate against a real DOM tree.
- **Browser tests** (`tests/browser/`): Real-browser tests via Playwright (Chromium / Firefox / WebKit) for scenarios `happy-dom` can't model truthfully — SVG/MathML namespacing, IME composition, MutationObserver counts. Run with `npm run test:browser` (builds dist first; the fixture page imports from `dist/` via importmap). Browser binaries are downloaded once via `npx playwright install`. **`tests/browser/consumer-app.spec.ts`** (KF-123) drives a real downstream-style app at `tests/dist/consumer-app/` that's bundled by esbuild against `dist/` (Playwright's `globalSetup` rebuilds it before every run); each zone exercises a public primitive end-to-end through all three engines, so a `dist/` regression that only manifests in a real-consumer bundle (KF-14 SafeHtml duplication, KF-123 IntrinsicElements self-shadow, etc.) trips the gate. **`tests/browser/example-apps.spec.ts`** (KF-165) drives the eleven complete example apps under `site/src/examples/complete/<name>/` (re-bundled by `tests/dist/example-apps/build.mjs` with `base: './'` so the test webServer can serve them; the no-build `live-poll` app is copied verbatim with a vendored dist instead of bundled). Each app gets a smoke spec that exercises its headline interaction (kanban drag, markdown caret survival, chat streaming, todomvc add/toggle/clear, dashboard tick, counter-store inc/fetch, cart-htmx swap, row-selector fine-grained select, virtual-list scrolling, router navigation, live-poll no-build voting). It surfaced the historical kanban regression where the old direct-match `delegateCapture` behavior used `target.matches()` and missed a pointerdown on `.card-text` inside `.card`; both delegation helpers now default to `closest()` walk-up matching, with `{ match: 'direct' }` as the explicit opt-in.
- **Dist `.d.ts` typing gate** (`tests/dist/jsx-typing/`, KF-123): `tsc -p tests/dist/jsx-typing/tsconfig.json` typechecks `consumer.tsx` + `consumer-merge.tsx` against `dist/jsx-runtime.d.ts` with `jsxImportSource: "kerfjs"`. Catches IntrinsicElements self-shadow regressions (where `dist/jsx-runtime.d.ts` emits `interface IntrinsicElements extends IntrinsicElements {}`) and declaration-merge breakage that the in-source typing tests can't see because they never look at the emitted .d.ts.
- **Coverage is a floor here too** (shared **Testing Philosophy**). The kerf evidence: two basic, critical bugs (KF-125: select-after-delete lost the `cacheKey` dependency; append-after-clear rendered nothing) shipped under full line coverage because no test walked those transitions. Treat a green coverage report as the _trigger_ for the behavioral audit below, never as proof of correctness.
- **Transition-matrix testing for kerf's stateful modules** (the shared **Testing Philosophy** rule's transition and sequence pass). They are the `each()` / list-reconcile state machine (`first-render ↔ granular ↔ snapshot ↔ empty-binding ↔ drift-recovery`), `morph.ts`, and `store.ts`. Probe sequences such as `create → select → delete → select`, `clear → append → select`, and `empty-via-remove → insert`. The template is `tests/unit/array-signal-transition-matrix.test.ts` › **"reconciler transition matrix (adversarial)"**. See also KF-284 (the feature/requirements coverage report that asserts every documented behavior — including transitions — is tested).
- **Property-based (fuzz) testing is the instrument hand-written cases can't replace.** Three adversarial sweeps over the reconciler found nine defects, and every one was an unexpected _combination_ of shapes rather than a wrong line of code — which is the ceiling of enumerating cases by hand, because the enumeration is steered by the same priors that wrote the code. `tests/unit/reconciler-fuzz.test.ts` (helpers in `tests/unit/fuzz/`) searches the shape space instead: it generates random-but-valid trees plus random mutation sequences, checks invariants after **every step**, and shrinks a failure to a minimal paste-ready case. Its strongest invariant is differential — _incremental reconcile must equal a from-scratch render of the same state_ — which subsumes most hand-written assertions and needs no prediction about which shapes matter. It runs a small deterministic budget in `npm run check`; soak it with `npm run fuzz:soak` (one process caps out around 6–15k cases because **happy-dom retains detached DOM trees** — measured at ~1.5 MB per mount cycle with no kerf involved — so the runner windows across fresh processes). If it finds a defect you aren't fixing in the same change, **hold it in a quarantine scoped by the SHAPE of the case** (not the text of the failure), pin a reproduction that must keep failing so an entry cannot outlive its bug, and budget the excused fraction so the debt can shrink but never quietly grow. Six defects were carried that way and retired within a day; the harness currently runs with an empty quarantine, and every generated case is expected to hold.

## Code Quality Gates

- **Lint and types:** `npm run typecheck` (the native TypeScript 7 compiler; a bare `npx tsc` resolves the `typescript@6` bridge package instead) and `npm run lint` must pass with zero errors before handing work back.
- **Prefer editing existing files** to creating new ones. The runtime is small on purpose.
- **One coherent concern per file.** Split a file when it holds two genuinely separable concerns — never to satisfy a line count. Prefer a ~400-line file that houses one coherent state machine or algorithm to three fragments that each hold a slice of it (the keyed list reconciler is deliberately one algorithm even though it spans several hundred lines across its dispatcher and path files). A file growing past ~500 LOC is a _smell_ worth a second look for a hidden second concern, not a gate that fails the build. (One primary export per file — Design rule 4.)
- **Prefer `switch` for finite dispatch.** When rendering or logic selects among cases of one discriminant (a union, action, patch, mode, or key), use a real `switch` instead of a nested ternary or long `if`/`else if` chain. For a return-valued switch over a closed TypeScript union, give the function an explicit return type and let `noImplicitReturns` check exhaustiveness. Keep simple two-way choices and independent boolean or range checks as ordinary conditions.

### Code search (prefer ast-grep for structure)

For **structural / syntax-aware** searches over source (`.ts` / `.tsx`), use **ast-grep** (the `ast-grep` skill, or the CLI: `ast-grep run --lang <ts|tsx> -p '<pattern>' <path>`) rather than text grep — it matches the AST, so it skips comments/strings and catches multi-line/nested shapes. kerf is TypeScript-only (no Rust), so `--lang` is always `ts` or `tsx`. Good fits in this codebase: `$A as $B` / `$A as const` casts, `$X.innerHTML = $Y` assignments, `document.createElement($T)`, `DOMParser(...)` usage, `signal($X)` / `computed(...)` / `effect(...)` call shapes, JSX shapes like `<$TAG data-morph-skip />`, `c8 ignore` defensive returns, the `each(...)` / `mount(...)` / `morph(...)` call sites, and codemod-style rewrites when changing an API signature across the runtime + tests + examples. **`--lang` matters: `tsx` ≠ `ts`** — pick per file extension (`.tsx` for JSX-bearing files like the examples and `tests/dist/**/*.tsx`, `.ts` for everything in `src/`).

Keep **text search** (ripgrep / the editor's grep / the Explore agent) for what it's best at: literal strings (e.g. `FEEDBACK NEEDED`, `KERF-APP-CANONICAL-END`, `KF-` ticket markers), identifier/symbol lookups, **filenames**, and **non-code files** (the numbered `docs/*.md`, `CHANGELOG.md`, JSON, the `site/` content) — there AST has nothing to match and text is simpler + faster.

## Git

**Push policy: `push-per-batch` on `main` (`git-commit-and-push`, KF-2JCGXZ).** The maintainer has authorized routine fast-forward pushes of verified ticket commits to `main`; do not ask again. The shared **Git Commit and Push** rule defines what `push-per-batch` means. On 2026-11-25, one full `npm run check` attempt logged 313 seconds of lint, 300 seconds of source tests, 107 seconds of full dist tests, and 166 seconds of UI package gates. This measured local cost justifies batching; each push also starts CI, which cancels superseded runs. The earlier 2026-09-23..25 timing audit recorded 47 pushes for 50 tickets (see `docs/25-ticket-timing.md`).

Use `npm run push` (`scripts/push.mjs`: it requires a clean worktree, runs `npm run check`, then `git push`) so the check finishes before opening the SSH connection. With unrelated local edits in the checkout, push from a clean detached worktree at the verified commit instead (`docs/25-ticket-timing.md`). `.husky/pre-push` repeats the check only if the exact tree lacks a recorded local pass; a plain `git push` with a long hook can leave the connection idle and fail with SIGPIPE.

## Hot Sheet integration

This project is managed via [Hot Sheet](https://github.com/brianwestphal/hotsheet). Tickets use the `KF-` prefix and live in the project's linked local store, so public readers cannot resolve them. Use the `hotsheet` skill under `.agents/skills/` or `.claude/skills/` for queue work; `.hotsheet2/worklist.md` is a generated local projection, not the authoritative ticket record. The shared **Hot Sheet — ticket workflow** owns claims, phases, completion, and follow-ups.

### Referencing tickets in code and docs

Hot Sheet is local-only, so a bare `KF-NN` reference can't be looked up by anyone but the maintainer. The rules differ by surface:

**Never mention KF-NN anywhere on the published site.** The published site is the hand-authored content under `site/src/content/docs/**` — its prose, any HTML comment inside a published markdown file, and any code-block excerpt the site renders. (The numbered `docs/*.md` are the INTERNAL source of truth and are **no longer published to the site verbatim** — the site's doc pages are hand-authored consumer versions — so `docs/*.md` fall under the "everything else" rule below and may carry KF markers.) Site readers don't have Hot Sheet, so the number is dead weight at best and noisy at worst. When you'd normally write `(KF-103)` for provenance, drop the marker and keep only the self-contained summary.

`npm run check` enforces this via `scripts/check-doc-site-tickets.mjs`, which scans every `.md`/`.mdx` under `site/src/content/docs/` (plus any `docs/*.md` listed in `site/scripts/lib/published-docs.mjs`'s `PUBLISHED_SOURCE_DOCS` — currently none, since the numbered docs are no longer published verbatim).

**For everything else (code comments in `src/`, commit messages, and the internal `docs/*.md` source docs — which are not published to the site):** when you mention a ticket number, **always include a short self-contained summary** in the same sentence or parenthetical so the reference stands alone without the reader resolving the ticket.

- ✅ `data-morph-skip-children (attrs on the host morph, subtree preserved)` — self-contained; no ticket number needed.
- ✅ `// KF-103 row contract: exactly one top-level element per each() row` — code comment with self-contained summary; the number is provenance.
- ❌ `(KF-103)` — bare blame marker, unlookable; drop it or expand it.
- ❌ Any `KF-NN` anywhere under `site/src/content/docs/**` or in any source doc the sync map publishes (run `node scripts/check-doc-site-tickets.mjs` if unsure — it prints every offender with its line).
- ❌ "See `.hotsheet2/worklist.md`" — `.hotsheet2/` is local-only; never link to it in user-facing docs.

The same rule applies to commit messages. The shared **Git Commit and Push** rule defines the subject format.

**Exception: ticket-to-ticket references inside Hot Sheet itself are fine.** Anyone reading a ticket already has Hot Sheet open, so bare `KF-NN` cross-references in ticket titles, details, and notes resolve trivially. The self-contained-summary rule is only about surfaces _outside_ Hot Sheet where readers may not have it.

## Publishing conventions

### Comparison tables on the site

Any Markdown table that compares kerf against other frameworks must follow two conventions so the table reads cleanly across the docs:

- **Wrap the table in `<div class="kerf-compare"> … </div>`.** The kerf-compare stylesheet (`site/src/styles/kerf-compare.css`, registered as a global stylesheet in `site/astro.config.mjs`) gives the kerf row a slight accent-tinted background so a reader scanning the table can spot it without re-reading the labels. The detector is `tr:has(td:first-child > strong:only-child)` — i.e. the first cell renders as a single `<strong>` element — so the kerf row's first cell must be exactly `**kerf**` in the Markdown source.
- **Bold the best value in each numeric column.** Use Markdown `**…**` on whichever framework's value wins the column on the lower-is-better (or higher-is-better, depending on the metric) ordering. This is an author decision per column, not computed by CSS. The kerf row's first cell being bold (`**kerf**`) is what triggers the row highlight; bold values inside the row's data cells are independent and indicate "best in column."

If the table has no numeric columns to rank, skip the bold-best step and just wrap for the row highlight.

### Performance comparison numbers — official source is upstream krausest

Cross-framework benchmark numbers (kerf vs Lit, kerf vs React, etc.) published on the site come from the **official upstream [krausest/js-framework-benchmark](https://krausest.github.io/js-framework-benchmark/current.html)**. kerf is a merged upstream entry (`frameworks/keyed/kerfjs`), so krausest measures kerf alongside every competitor on **one reference machine in one run** — the canonical, independently-reproducible, apples-to-apples comparison. Those are the numbers we publish; do NOT paste ad-hoc local-machine numbers into the site or docs.

**Refreshing the published numbers.** Run `node bench/import-krausest.mjs`, which fetches krausest's published results, extracts the tracked frameworks' medians, and writes the git-tracked `bench/results.json` (the site content generator reads it for the homepage performance table) + `bench/results.md`. Commit both. Re-run whenever krausest republishes — most importantly after a kerf release, once krausest re-runs with the bumped `frameworks/keyed/kerfjs` version (their entry pins a published kerfjs version; a fresh kerf release warrants a follow-up upstream PR bumping that pin so the next krausest run measures current kerf). Also re-import on a reference-framework bump or ~6-month sanity check. Edit `TRACKED_DIRS` in the importer to change which frameworks appear.

**The local harness (`bench/run.sh` + `bench/aggregate-results.mjs`) is now dev-only.** Use it for "did my change move the needle?" profiling on your own machine (`bash bench/run.sh keyed/kerfjs --count=10`, then `node bench/aggregate-results.mjs > bench/results.local.md`). It reads the local M1-Pro `bench/.bench-cache/` and writes the **gitignored** `bench/results.local.{json,md}` — deliberately NOT the published `bench/results.json`, so a local run can't clobber the krausest snapshot. `bench/preflight.sh` still gates local runs for clean-machine measurement. These local numbers are for iteration signal only and must not be published.

What this means for the site:

- The homepage performance table (rendered from `bench/results.json` by `site/src/components/PerfTable.astro`) shows the most recent committed krausest import. Re-commit only from `bench/import-krausest.mjs`.
- Per-framework migration pages (`/kerf/migrating/{react,lit,vanjs,…}/`) may cite the krausest numbers for framework pairs that krausest measures. For a pair krausest doesn't cover (e.g. Alpine), keep the §5 "Perf numbers" section a one-paragraph qualitative note ("Both frameworks are in the same performance cluster on the krausest benchmark").

## Project ticket conventions

### Concerns → tickets, not ad-hoc fixes

Use Kerf's `hs-bug`, `hs-task`, `hs-issue`, `hs-feature`, `hs-investigation`, or `hs-requirement-change` skill to file a follow-up. Name the surfacing context in the title, for example "Surfaced by /check-code-hygiene on YYYY-MM-DD".

### Tag a ticket `Fable` when Fable is the right model for it

When **you** create a ticket, decide which model should work it and **tag it `Fable`** whenever Fable is the better fit. The tag is the signal for dispatching the work to a Fable subagent; untagged tickets are worked normally.

Tag `Fable` when the ticket is **wide, exploratory, and search-shaped** — the work is mostly _finding_ something whose location isn't known up front:

- Adversarial sweeps and audits over a large surface (the KF-380 / KF-387 interaction-matrix and seam sweeps).
- "Where else does this pattern occur?" / "what else is broken like this?" investigations.
- Cross-cutting analyses that must hold many files in view at once to draw a conclusion.
- Large mechanical migrations where the hard part is exhaustively locating every call site.

Do **not** tag `Fable` for work that is narrow and already-located: a specific bug with a known repro, a targeted fix, a doc edit, a release chore. Those are ordinary tickets — the fix is the work, not the search.

Rule of thumb: if the ticket's value is in **coverage and recall**, tag it `Fable`; if it's in **a precise change to a known place**, don't. When a sweep-style ticket files follow-up bug tickets, those follow-ups are usually _not_ Fable work — the sweep already did the finding.

## Conventions

- ESM modules (`"type": "module"`).
- In TSX, write elements with no children as self-closing tags (`<span />`), including custom elements and non-void HTML elements. The JSX runtime emits the appropriate closing HTML tag.
- Import paths use `.js` extension (TypeScript convention for ESM resolution).
- **Dependencies are scoped by side.** The browser runtime (`src/` → `dist/`, everything an app bundle inherits) depends on `@preact/signals-core` and nothing else. The Node-only `kerfjs setup` CLI (`setup/`) may also use `minimatch` and `yaml`; it never reaches a browser bundle. `tests/unit/dependency-contract.test.ts` pins both allowlists and requires `package.json` `dependencies` to equal their union — adding a package means naming which side needs it there.
- Public API is documented in `docs/8-api-reference.md`.
- **File naming**: kebab-case / lowercase by default (`jsx-runtime.ts`, `mount.ts`). camelCase is allowed when the filename matches the primary export (`toElement.ts` → `toElement`, `utils/escapeHtml.ts` → `escapeHtml`). The principle is "filename = primary export"; do not file tickets to rename files that already match this rule.
- **American English everywhere.** Prose, code comments, JSDoc, identifiers, test names, CHANGELOG entries, and docs all use American spelling (`behavior`, `optimize`, `recognize`, `memoize`, `sanitize`, `serialize`, `normalize`, `initialize`, `color`, `gray`, `analyze`, etc. — not `behaviour` / `optimise` / `colour` / `grey` / `analyse`). When in doubt, default to the form Merriam-Webster uses. Existing public-URL slugs (e.g. example directory names) are grandfathered in — don't rename them without a dedicated ticket because they change permalinks.

## Requirements documents

Numbered docs in `docs/` cover the design. Reading order:

1. `1-overview.md` — what kerf is, why it exists, when to use it.
2. `2-reactivity.md` — signals primitive.
3. `3-stores.md` — composable testable stores.
4. `4-render.md` — mount, segments, the native diff, and the list reconciler.
5. `5-event-delegation.md` — Tier 1 / 2 / 3 listener model.
6. `6-jsx-runtime.md` — JSX → HTML strings, server use.
7. `7-svg.md` — namespace handling.
8. `8-api-reference.md` — every export.
9. `9-live-demo.md` — the Astro + Starlight documentation site and the GitHub Pages deploy of `examples/reactivity-demo`.
10. `10-migrating.md` — the 15-page `/kerf/migrating/` comparison hub: index, incremental-adoption guide, and 13 framework pages (React, Preact, Vue, Svelte, Solid, Angular, Lit, Alpine, htmx, jQuery, Redux, Astro, vanjs).
11. `11-dev-warnings.md` — the twelve opt-in `KERF_DEV_WARN_*` diagnostics (rebuilt listeners, untracked signals, narrow store sets, duplicate cache keys, each-in-morph-skip, delegate-in-effect, global binding source changes, value-only re-renders, list rebinds, stale row indices, parser repairs, selector fan-outs), structural invariants, and always-on dev guards.
12. `12-ai-assistant-configs.md` — how the drop-in Claude Code skill + Cursor rules ship inside the npm package, the canonical-file version + marker contract, and the `kerfjs/ai-assistant-configs` ESLint rule.
13. `13-component-packages.md` — building and publishing reusable kerf components as npm packages (no-instance model, per-instance state via factories, event/cleanup patterns, `kerfjs`-as-peer-dependency packaging).
14. `14-feature-coverage.md` — the feature/behavior coverage axis (orthogonal to line coverage): a per-behavior index mapping each behavior — especially reconciler _state transitions_ — to the test that guards it, enforced by `scripts/check-feature-coverage.mjs` (`npm run check:features`).
15. `15-no-build-example.md` — the no-build example app (`live-poll`): served-as-source (importmap + `html` tagged template, zero tooling), the vendor-copy contract shared by all three example build scripts (`site/scripts/lib/copy-no-build-app.mjs`), and its test/capture surfaces.
16. `16-list-identity.md` — **shipped**: why an `each()` list's identity (its call-order index) is not stable, what the source guard already fixes vs. what it doesn't, the five verified constraints any scheme must survive, and the explicit-key + diagnostic recommendation.
17. `17-list-virtualization.md` — **shipped**: `bindList` virtualization with fixed, app-declared variable, measured, and `content-visibility` modes; kerf owns windowing, cumulative-offset math, and scroll anchoring while apps may supply or observe row heights.
18. `18-state-preserving-moves.md` — **shipped**: connected-row reorders (every `each()` / `bindList` / `morph` move site) use `Node.prototype.moveBefore()` where the engine supports it — an atomic move that keeps focus, selection, `<iframe>`/media state, and running CSS animations across the reorder — with an `insertBefore()` fallback otherwise. Transparent internal `moveNode` helper (`src/utils/moveNode.ts`); no API change.
19. `19-native-overlay-backing.md` — **shipped**: opt-in `native: true` on the seven overlay/dialog/popover/tooltip surfaces hosts the overlay in the browser top layer — a `<dialog>.showModal()` for modal surfaces, the Popover API for non-modal — feature-detected, falling back to today's plain `<div>` where unsupported. Toast and standalone positioning helpers are outside this option. Fixes stacking (top layer beats any `z-index`), real inerting (`<dialog>` inerts the document), and native light-dismiss. Opt-in because the native elements carry UA default styles kerf's zero-CSS contract won't reset; `container` becomes a visual no-op. Promise API + `render` slots unchanged.
20. `20-router.md` — **shipped**: the opt-in `kerfjs/router` subpath (the "postcard router"). `createRouter({ routes, mode?, base?, interceptLinks? })` → a handle with a reactive `route` signal, `navigate`/`back`/`forward`, `match`/`activeClass`, a keyed `outlet()`, and `dispose()`. Route matching (`:param` / `*rest` / `*`) + `delegate()` link interception + the keyed morph for the outlet (page swaps wholesale across routes, morphs in place within a route). Scope is deliberately the postcard — no nested layouts / loaders / lazy routes / guards / SSR. The core stays router-free (docs/1's "Not a router" is about the runtime); the subpath tree-shakes away unless imported.
21. `21-ui-package.md` — **shipped**: the optional first-party `@kerfjs/ui` sibling package. Covers its HIG-informed design principles, component/API inventory, semantic CSS and side-effect boundaries, Web Awesome registration, accessibility/keyboard contracts, AI entry points, UX catalog, verification, and lockstep release model.
22. `22-ui-css-authoring.md` — **shipped**: pixel-first `remify(<px>)` source-CSS authoring for `@kerfjs/ui`, compiled against a fixed 16px baseline into standard `rem` CSS for package delivery and transformed live by the UX catalog's Vite dev server; runtime props use separate CSS-free, property-specific branded `@kerfjs/ui/css-values` builders for lengths, flex shorthands, and colors instead of interchangeable raw strings.
23. `23-app-layouts.md` — **shipped**: the opt-in `@kerfjs/ui` app/dialog layouts — a reactive `deviceClass()` device-class foundation (`@kerfjs/ui/device-class`) and four tree-shakeable whole-screen layouts (`NavStack`, `SplitView`, `Workbench`, `TabNavigator`), plus a standalone `CollapsiblePanel` + `wireSidebar` (`@kerfjs/ui/collapsible-panel`, `@kerfjs/ui/wire-sidebar`) rail/drawer primitive with the standard collapse icons + animation and focus/compact-overlay/persistence semantics — each declarative with a disposer-returning `wire…` helper and a companion CSS import (non-barrel subpaths). Includes the responsive presentation matrix, AI layout-selection decision guide (`ui/docs/app-layouts.md`), focused UX-demo routes, and three-engine Playwright coverage.
24. `24-ai-first-setup.md` — **shipped**: dry-run-first `npx kerfjs setup`, deterministic workspace/package detection, explicit conflict resolution, transactional writes and rollback, offline package-manager behavior, and the `kerfjs/setup` automation API.
25. `25-ticket-timing.md` — **shipped**: durable Hot Sheet phase timing for active work, local verification, push hooks, CI, and publication, with safe structured notes and process-review summaries.
27. `27-worker.md` — **decided (recipe extended, no subpath)**: off-main-thread compute. Measured Worker crossover (main thread vs. a real module worker in all three engines; harness at `bench/micro/worker-crossover/`): sending the dataset on every call never pays, worker-resident data takes the main-thread cost to ~0 once a call exceeds a few ms, and transfer makes binary handoff free. Compares extending the `kerfjs/async` Worker recipe against an opt-in `kerfjs/worker` subpath (`createWorker(spawn, { size?, init?, cancel? })` → `call(msg, transfer?, { signal? })` / `dispose()`, plus a worker-side `expose(handlers)`), with the criteria. The maintainer chose the recipe: `docs/8-api-reference.md`'s Worker recipe has a `createCompute(spawn, init)` client with abort-terminates-and-respawns, an `error` handler that rejects pending calls, `dispose()`, and a pool snippet. Out: stringified-function workers, signal-graph sync, `SharedArrayBuffer` in v1.

The shared **Requirements Documentation** rule owns same-change documentation updates. Apply this Kerf-specific checklist to source, API, behavior, and example changes:

| Surface                                                                                 | What triggers an update                                                                                                                                                                   |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/` or `tests/integration/`                                                   | Any new behavior, overload, edge case, or option added to `src/`                                                                                                                          |
| `site/src/examples/complete/*/main.tsx`                                                 | Any new idiomatic pattern or API shape that the examples should demonstrate                                                                                                               |
| `docs/5-*.md` … `docs/8-api-reference.md`                                               | Any API addition, removal, signature change, or behavioral change                                                                                                                         |
| `CHANGELOG.md` (Unreleased section)                                                     | Every user-visible change                                                                                                                                                                 |
| `docs/ai/code-summary.md`                                                               | Any new/renamed/removed file, export, or architectural fact                                                                                                                               |
| `docs/ai/usage-guide.md`                                                                | Any API addition, signature change, or new pattern                                                                                                                                        |
| `kerf.cursorrules` + `kerf.claude-skill.md`                                             | Any API addition, signature change, canonical pattern update, or new common-error row — then run `npm run ai-bundle:sync` and bump `kerf-skill-version` per the rubric in §12.3.2         |
| `eslint-plugin/docs/rules/*.md`                                                         | Any change that affects what the lint rules flag or how users fix violations                                                                                                              |
| `site/src/content/docs/docs/*.md` + `site/src/content/docs/api.md` (consumer doc pages) | Any API/behavior change. These are hand-authored consumer versions — no longer auto-synced from `docs/*.md` — so update them directly, alongside the internal `docs/*.md` source of truth |
| `ui/docs/*`, `ui/ai/skill.md`, `ui/llms.txt`, `ui/ux-demo/*`                            | Any `@kerfjs/ui` component, styling, accessibility, or interaction-contract change                                                                                                        |

### AI summaries (`docs/ai/`)

- `docs/ai/code-summary.md` — directory tree, public exports, where-to-find-X reverse index.
- `docs/ai/requirements-summary.md` — synthesized view of every numbered doc with status markers.
- `docs/ai/usage-guide.md` — consumer-facing cheat sheet for AI assistants writing apps _with_ kerf (when to recommend it, public API at a glance, hard rules, common errors → fixes). Keep in sync with `docs/8-api-reference.md`.

Update all three whenever the corresponding source / design changes. The repo-root [`llms.txt`](./llms.txt) is the AI-discovery entry point and indexes the docs above — update it when the doc set changes.

### Drop-in AI-tool config

Three pre-baked config files at the repo root provide each tool's Kerf guidance:

- `kerf.cursorrules` — copy into a project as `.cursorrules`; Cursor picks it up automatically.
- `kerf.claude-skill.md` — copy into `~/.claude/skills/kerf-app/SKILL.md` (or `your-project/.claude/skills/kerf-app/SKILL.md`); Claude Code activates the skill whenever it spots a `kerfjs` import.
- `kerf.ui-skill.md` — `kerfjs setup --ui` installs it at `.claude/skills/kerf-ui/SKILL.md`; it points to the installed `@kerfjs/ui` retrieval order and skill.

The core files mirror hard rules, canonical patterns, and common errors from the AI usage guide. The UI skill points to the installed UI package's versioned guidance.

These three root files are the **source of truth**. A `npm install kerfjs` lands generated mirrors at `node_modules/kerfjs/ai/skill.md`, `node_modules/kerfjs/ai/ui-skill.md`, and `node_modules/kerfjs/ai/cursorrules` (plus an `ai/manifest.json` with per-file `kerf-skill-version` + sha256 — the version that the shipped `kerfjs/ai-assistant-configs` ESLint rule reads to detect drift). The bundling, the canonical-file contract (version line + `KERF-APP-CANONICAL-END` marker), and the eslint rule are all designed together in [`docs/12-ai-assistant-configs.md`](docs/12-ai-assistant-configs.md).

**Editing workflow.** Only edit the root files. After any change, run `npm run ai-bundle:sync` to regenerate `ai/skill.md` / `ai/ui-skill.md` / `ai/cursorrules` / `ai/manifest.json`, then commit the regenerated mirror alongside your edit. `npm run check` runs `check:ai-bundle-in-sync` (`scripts/check-ai-bundle.mjs`) which fails the pre-push gate if you forgot.

**Versioning the canonical content.** Each root file has a `kerf-skill-version: <semver>` line — inside the YAML frontmatter for `kerf.claude-skill.md` and `kerf.ui-skill.md`, inside a top-of-file HTML comment for `kerf.cursorrules`. Bump this version whenever the canonical content changes in a way a consumer would benefit from re-syncing (hard-rule additions/renumberings, new canonical patterns, API-surface changes, new common-error rows). Skip bumps for typos, grammar, and comment-only changes. See §12.3.2 of the doc for the full rubric.

**The marker.** The last line of each root file's canonical content is `<!-- KERF-APP-CANONICAL-END · your customizations below -->`. Don't restyle or rephrase it — the eslint rule's parser is a strict-text match. Add or remove content above the marker; the consumer's append zone lives below it in _their_ installed copy.

## The `eslint-plugin-kerfjs` peer range is a tested range

The plugin's `peerDependencies.eslint` names **only** ESLint majors its rule suite has actually been executed against — currently `^9.0.0 || ^10.0.0`, verified against the pinned release of each in the CI matrix.

This replaced an open `>=8`, worth remembering as the cautionary case. It promised every ESLint that would ever exist while the suite ran on 9 alone — and ESLint 8 was not merely untested but **unusable**: the package is ESM-only, and ESLint 8 loads `.eslintrc` plugins with `require()`, so `extends: ["plugin:kerfjs/…"]` fails to resolve the plugin at all. (8's opt-in flat-config mode does work, but that is not the path an ESLint 8 project is on by default, so the range does not claim it.) An open range cannot be wrong in a way npm will report — the consumer installs cleanly and finds out themselves.

The lesson generalizes past version numbers: **passing rule tests are not proof of support.** `RuleTester` is handed the rule object directly, so it never exercises plugin _loading_ or config resolution — the two things that actually broke on 8. When adding a major, lint a scratch project with the published shape as well as running the suite.

**Adding a major is a deliberate, verified act, and it is four edits in one commit:**

1. `SUPPORTED` in `eslint-plugin/scripts/eslint-matrix.mjs` — the pinned latest patch of that major.
2. `peerDependencies.eslint` in `eslint-plugin/package.json`.
3. The `eslint:` matrix in `.github/workflows/ci.yml`.
4. The supported-versions note in `eslint-plugin/README.md`.

`npm run test:eslint-matrix` (from `eslint-plugin/`) runs the suite against every supported major **and** refuses to pass unless those three declarations name the same set — in both directions, so a range that promises an untested major fails just as loudly as a matrix that skips a tested one. An open-ended range (`>=`, `*`) is rejected outright. The declaration-parity half also runs on its own as `npm run check` (from `eslint-plugin/`, via `eslint-matrix.mjs --parity-only`) in CI's `eslint-plugin` job and in the root package gate, so a drifted declaration fails without anyone remembering to run the full matrix.

**Never widen the range to make an install work.** If a consumer needs a major that isn't listed, run the matrix against it first; if the suite passes, the widening is trivial and now true.

**The plugin's range and the repo's own ESLint are unrelated.** `eslint.config.js` ignores `eslint-plugin/**` and never loads the local plugin, so upgrading the root devDependency gives zero signal about plugin compatibility — and the two may legitimately diverge (the repo lints with the newest while the plugin keeps supporting older majors for consumers). The plugin's own suite is the only evidence that counts.

Keep RuleTester setup in `eslint-plugin/tests/helpers/rule-tester.js`. Both supported majors use the same flat-config `languageOptions` and parser module. Update the helper if a future supported major needs a different configuration.

## Releasing

The shared **Release Scripts** rule describes the stable and interactive beta workflows. For a noninteractive stable plan, use `npm run release -- --dry-run --version X.Y.Z --notes <file>`. Use `--skip-checks` only on an already-verified tree.

Kerf releases `kerfjs`, `eslint-plugin-kerfjs`, `create-kerf-component`, and `@kerfjs/ui` together. `scripts/sync-lockstep-versions.mjs` derives the plugin-reported version and component-scaffold and documentation ranges. Its `--check` mode runs in `npm run check`. In CI, `scripts/prepare-release-package.mjs` applies the tag version and updates the embedded AI manifests and signatures, the plugin-reported version, and the Kerf peer and scaffold ranges before packing. Each dependent package uses `scripts/wait-for-core-release.mjs` in its tokenless `wait-for-core` job to poll for `kerfjs@<version>` and check the core `release.yml` run.

The stable `--dry-run` path validates the clean shipping checkout, lockfiles, and local tag availability, prints the release plan, and runs current-tree checks by default. It requires an explicit stable `--version X.Y.Z` and nonempty `--notes <file>`, preserves any saved `.release-state.json`, and never edits release metadata, fetches or creates tags, commits, pushes, or publishes. It previews operations rather than preparing versioned package artifacts; use isolated metadata/pack/publish probes for that qualification. Unknown arguments fail before state initialization. Real stable and interactive beta releases retain their resumable prompt flow; automation-only flags require `--dry-run`.

Lockstep version sync writes the ESLint plugin metadata in its formatted quote style, so the release commit passes the format check.

`ui/ai/component-composition.schema.json` and
`ui/ai/component-catalog-extension.schema.json` are also the canonical schemas
bundled by `create-kerf-component`. Run `npm run sync:scaffold-catalog-schema`
after changing either. `npm run check` and the interactive release flow run
`check:scaffold-catalog-schema`, so a stale scaffold copy blocks a tag.

`npm run release:beta:auto` continues the highest existing prerelease
series that is at or beyond the package-derived next target, then chooses one
more than that series' highest beta number. For example, stable `4.4.1` plus
tags through `v5.0.0-beta.23` produces `v5.0.0-beta.24`, not a new
`v4.5.0-beta.1` line. `--version X.Y.Z` remains the explicit override.

The `gitgist.exclude` list in `package.json` keeps Kerf's generated/imported artifacts out of the draft body. Its built-in list already covers lockfiles, maps, and `dist/`; the entries added here are kerf-specific:

| Excluded                       | Why                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `site/public/demos/*.svg`      | ~2.3 MB of generated animation data. One re-capture would consume the whole diff budget and crowd out every real source change. |
| `ai/*`, `site/public/llms.txt` | Generated mirrors of `kerf.claude-skill.md` / `kerf.cursorrules` / `llms.txt`.                                                  |
| `bench/results.{json,md}`      | Imported from the upstream krausest benchmark, not authored here.                                                               |

The site's doc pages under `site/src/content/docs/` are hand-authored consumer content (no longer generated from `docs/*.md`), so they carry a normal diff body like any other source.
