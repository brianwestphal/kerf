# Code summary — kerf

A directory map + reverse index ("where do I look for X?") for Claude Code sessions and other AI assistants. Keep this in sync whenever a represented file, directory, entry point, export, command, route, or architectural fact changes.

The optional `ui/ux-demo/demos/` directory contains one focused renderer per
first-party component or composition route plus a typed shared context and
registry; `ui/ux-demo/main.tsx` retains the catalog shell, shared state, routing,
and interaction wiring. The published UX Review pieces build its contextual region-capture
link: `ui/vite-ux-review.mjs` (`@kerfjs/ui/vite-ux-review`, Node-only
`uxReviewPlugin`, plus the server-neutral `resolveUxReviewProject`,
`uxReviewProjectResponse` for Fetch API servers, and `uxReviewMiddleware` for
Node/connect servers that the plugin is built on) serves the local project path
in development and preview,
`ui/src/catalog/ux-review.ts` holds the browser helpers
(`uxReviewCaptureUrl`, `loadUxReviewProject`), `wireCatalog`'s
`onUxReviewProject` probes the endpoint and stamps the page URL when the link is
followed, and `Catalog`'s `uxReview` prop renders the link (KF-XB1G3S). The sibling `ui/ux-demo/recipes/` directory contains
ten literal dynamic recipe chunks and a shared per-instance controller contract;
each recipe composes public components with no stylesheet and exports a
catalog-only `presentation` (its `CatalogExample` viewport and ownership note). The composer recipe uses one visible form surface,
toolbar title/supporting-copy hierarchy, shared 8px field/action gutters, and a
conditional StateBanner as its only nested semantic surface. The copyable `mount-recipe.ts` adapter owns stable-root
delegation, form/dialog forwarding, resize commits, and idempotent disposal.
`ui/ux-demo/components/edge-to-edge-table.tsx` and its paired CSS are an
app-owned Pane specimen: the table bleeds decorative rows through either
`deepInset` mode while its text follows the Pane content axis. The focused
`demos/pane.tsx` route composes it without owning a local stylesheet.
Pane and plain TabNavigator scroll surfaces apply the deep inset on all four
sides, including block scroll padding.
The same component sources own opt-in region focus (`tabIndex`) and a persistent
focus outline (`outlined`); Workbench names its central-region props
`mainTabIndex` and `mainOutlined`.
`ui/ux-demo/demo-theme.ts` derives the effective operating-system light/dark
appearance and applies the catalog's mutually exclusive explicit theme
overrides. `ui/ux-demo/display-preferences.ts` validates and stores the demo's
theme, background, contrast, and motion choices across reloads.
The published `setup/` entry (`kerfjs/setup` from `setup/index.mjs` +
`index.d.mts`, and the `kerfjs setup` bin in `setup/cli.mjs`)
contains the pure AI-first project planner and bounded/redacted plan formatter
in `index.mjs`; `detect.mjs` owns workspace/package detection, `apply.mjs`
owns the transactional applier, and `common.mjs` holds shared file/path helpers.
The package also ships declarations, the CLI, and a versioned state schema. It
detects core/UI source or dependency use, selects one workspace package,
evaluates ordered globstar/brace/negated npm/Yarn and pnpm workspace patterns
with containment and ambiguity checks, performs state-backed three-way
structural merges (including the focused `setup/jsonc.mjs` parser/editor that
preserves tsconfig comments, trailing commas, and line endings).
The versioned state schema is `setup/state.schema.json` (also exported as
`kerfjs/setup/state.schema.json`), and `setup/ui-baseline.mjs` holds the
files written only when setup initializes an empty UI application. For an
existing app, setup wires shipped guidance plus TypeScript/ESLint/catalog/doctor
feedback into the selected package. For a fresh UI package (`freshUiApp`), it
also scaffolds a runnable Vite app with a Kerf catalog page and structure test.
In UI mode, the generated `kerf:check` runs all four feedback checks; focused
catalog and doctor scripts remain available separately. UI setup chooses
matching ESLint and `@eslint/js` majors (10 by default) and persists an explicit
`--eslint-major 9|10` per package. Core setup uses ESLint 9. KF-G54HNG: the
enclosing git repository (`repositoryRoot` in `setup/common.mjs`) bounds the
ancestor Prettier-config search and the shared `--guidance-source`, and `json`
and `state` actions are planned by value so a formatter's layout is stable.
An optional shared-guidance source produces an import-only Claude skill; the
ESLint hygiene rule validates the import and source instead of a copied skill.
Workspace profile composition/selection paths and missing metadata sources
follow the resolved `kerfComponentCatalog` declaration, including retained
authored paths.
Value proposals expose stable ids and accept package-scoped persisted `skip`
decisions. `kerf` adopts a declined value later; a new authored conflict still
requires `keep` or `kerf`. Catalog generation runs only when its script,
generator dependency, and catalog configuration remain available.
Setup requires an authored metadata description when a selection catalog is
configured; it only scaffolds an empty source for composition-only output.
For workspace packages with an authored doctor config, the generated scripts
pass that config explicitly while keeping the workspace root and package scope.
Package-manager execution distinguishes npm, pnpm,
Yarn Classic, and Yarn Berry; Berry offline mode explicitly disables network.
`tests/unit/setup.test.ts` covers detection, merges, conflict choices,
state-backed upgrades, JSONC preservation and malformed-container decisions,
safety/rollback transitions, redaction, and adversarial inputs.
`tests/unit/setup-declines.test.ts` covers decline/adopt transitions, managed
upgrade holds, newly authored conflicts, profile values, and workspace isolation.
`tests/integration/setup-downstream.test.ts` packs the shipped packages and
proves the CLI through minimal-core and selected-UI-monorepo consumer flows,
including a commented/trailing-comma tsconfig that still builds and lints plus
the packed UI doctor accepting SplitView's cataloged public list-width token,
preserving a Playwright fixture's applicable core-rule suppression semantics, and
one shared real packed local-tarball hit/missing-artifact rollback flow for npm,
pnpm, Yarn Classic, and Yarn Berry. Each manager case runs only when its exact
pinned binary/version is detected; otherwise its non-empty test is skipped with
the detected reason. These fixtures prove no-network local-artifact behavior,
not a registry-cache implementation. The fresh UI app fixture also verifies
the generated catalog page, structure test, and Vite build.
`tests/helpers/git-environment.ts` lists the Git variables that pin a command to one repository and `isolatedGitEnvironment()` removes them for git fixtures (KF-9XZ6XQ: a hook's `GIT_DIR` once turned a fixture's `git init` into a reinit that set `core.bare = true`). `tests/helpers/load-scaled-timeout.ts` (with a `ui/tests/helpers` twin) stretches the subprocess-heavy integration suites' fixed timeouts by the one-minute load average per core (1..4x, 1 in CI, `KERF_TEST_TIMEOUT_SCALE` overrides) so a busy machine does not fail the pre-push gate (KF-S4XNEM); `tests/unit/load-scaled-timeout.test.ts` covers the factor.
`tests/happy-dom-environment.ts` extends Vitest's built-in DOM environment so Node-native storage globals cannot shadow browser storage. `tests/unit/happy-dom-environment.test.ts` verifies actual storage operations, fresh per-environment state, teardown descriptor restoration, and failed-setup restoration (KF-14YDD6).
`.github/workflows/bun-qualification.yml` is a manual, read-only candidate matrix generated from canonical CI by `scripts/sync-bun-qualification-workflow.mjs`. Its disposable seven-tree frozen installs, strict WASI probes, and packed release-artifact dry runs leave production installation and publishing on npm. `tests/unit/bun-qualification.test.ts` checks job/matrix parity, installer substitution, read-only permissions, and reproducible generation (KF-QN0NZ4 / KF-ZVVQ0G). The explicit `pure-wasi` and `local-peer` scopes run self-archiving standalone probes without repository npm installs. After each `--no-save` dependency variation (the ESLint majors and Web Awesome latest), the lanes record `bun pm ls` as `<lane>-final-lock-view.txt` (the lock's view) and `scripts/bun-installed-inventory.mjs`'s physical graph as `<lane>-final-installed.json`: it walks `node_modules` on disk (scoped, nested, Bun's `.bun` store, symlinks, cycles) and asserts the version Node resolves (KF-1EH00H; tests `tests/unit/bun-installed-inventory.test.ts`). The `dependency-variations` scope reruns just those lanes. `stable-plan` invokes `scripts/stable-release-plan-probe.mjs` in an isolated clean main branch and compares tracked bytes, refs, HEAD and root entries; `tests/unit/stable-release-plan-probe.test.ts` exercises the actual CLI and missing-evidence refusal.

`scripts/configure-browser-apt.mjs` prepares HTTPS Ubuntu mirrors/direct/deb822 sources and bounded acquire settings before the existing CI/UI-release Playwright dependency commands. `tests/unit/browser-apt.test.ts` verifies isolated source transformations, unrelated-repository preservation, idempotence and all install-step bounds. The manual qualification workflow's explicit `browser-apt` scope exercises all three browser installs and launch/render smoke checks without running the full matrix; default `full` and release-only scopes retain their separate evidence (KF-7RRYQ8).
`tests/unit/guidance-integrity.test.ts` covers byte snapshots and the
changed/created/deleted comparison matrix, while
`tests/integration/guidance-integrity.test.ts` drives the real command wrapper
through unchanged and externally rewritten guidance flows.
`tests/unit/ticket-timing.test.ts` covers timing-note parsing, phase transition
summaries, queue delay, repeated failures, outgoing ticket discovery, and the
push-hook fan-out bound;
`tests/unit/ticket-timing-check-pass.test.ts` covers every branch of the
pre-push skip decision (tree, runtime, platform/arch, install fingerprint), the
install fingerprint's lockfile/installed-tree/absence inputs, and the
`KERF_FORCE_CHECK` override;
`tests/unit/push-command.test.ts` covers dirty-checkout early failure,
same-tree publication after a recorded pass, and rejected unverified refs;
`tests/unit/playwright-webkit-guard.test.ts` covers the interim local WebKit
guard (`scripts/playwright-webkit-guard.mjs`; KF-YN8JNT): a refused repeated
WebKit run, the `KERF_ALLOW_WEBKIT_REPEAT` override, the warning, and CI,
worker, and non-WebKit runs left alone;
`tests/unit/browser-slots.test.ts` covers the machine-wide WebKit slots
(`scripts/browser-slots.mjs`, the `browser-engines` pool shared with Hot Sheet
2, and `prepareWebkitRun()`, which the root and `ui/` Playwright configs call;
KF-5YWM5X) through a fake `hotsheet-cli`: slot policy and names, the first
grant winning a wait on every slot, a raced grant released, renewal and
release with the token in the environment, bounded wait rounds that name the
holders, a missing CLI, per-worker runner slots, and the guard fallback;
`tests/unit/ticket-timing-steps-ci.test.ts` covers check-chain splitting and
step naming against the real `check:core`, step-log sanitizing, and CI run
record mapping, predecessor pairing, and idempotency (by run id and by
overlap with a hand-recorded interval);
`tests/unit/ticket-timing-aggregate.test.ts` covers percentiles, identity
deduplication, backfill detection/exclusion/inclusion and threshold, skipped
and per-step aggregation, `--since`, and start/finish session pairing;
`tests/integration/ticket-timing-steps-ci.test.ts` drives the real step runner,
per-step push-hook records, an interrupted gate, the claim/release wrapper, and
a twice-run `import-ci`, and an `import-ci` over runs already hand-recorded
with and without `record --run-id`, through fake `gh`/Hot Sheet boundaries;
`tests/integration/ticket-timing.test.ts` drives successful and failed commands
through the real CLI with a faithful Hot Sheet command boundary, plus the
record-pass → skip → force → dirty → reinstall → new-tree → failed-rerun sequence in a
scratch repository, an over-bound push recorded only against explicit tickets,
and a read-only `summary --all` over a scratch store.
`tests/unit/package-gates.test.ts` covers which sibling-package gates (`ui`, `eslint-plugin`, and `create-kerf-component` checks) `scripts/check-package-gates.mjs` selects for a changed-path set, and the red-CI-on-main warning. Its faithful CLI fixtures cover stale-candidate advancement through strictly newer creation intervals, same-second run-ID ordering, exact-run rerun conclusions, empty-list confirmation, malformed/out-of-range evidence, bounded hop/deadline exhaustion and non-blocking unavailable warnings. Global ordering is by creation time among completed main runs, without commit-ancestry inference or a fixed age cutoff.
The application-local `ui/docs/examples/command-palette-adapter.tsx` demonstrates
canonical layout ownership for a recurring concept the package does not export.
`ui/scripts/check-recipes.mjs` keeps those sources,
canonical `ui/ai/component-catalog.json` facts, package imports, docs, and
stable catalog routes synchronized, and applies the shared
`analyzeRecipeSource` rule to every recipe file: no route stylesheet, inline
style, class outside the published layout and Web Awesome vocabulary, or
non-public stylesheet import, and no recipe rules in `ux-demo/style.css`.
`ui/scripts/check-catalog-demo-conformance.mjs` applies an AST-based authoring
gate to every first-party demo: public package imports, focused public example
helpers and `rootAttributes`, nonempty specimens, local-stylesheet/inline-style/
styling-class exclusion, private-markup exclusion, and
the shell's component-only overlay mode. Narrow structural exceptions live in
the schema-checked `ui/ux-demo/catalog-conformance-exceptions.json` manifest and
fail when malformed, unused, or stale.
The same typed projection derives repository-relative paths for focused demo,
recipe, Web Awesome, and first-party component source, then pairs them with canonical
guidance paths in visible, deploy-safe detail links.

`scripts/bun-pure-wasi-probe.mjs` archives committed HEAD into a disposable full-site fixture and records exact toolchains, immutable canonical hashes, full installed graphs, supported Bun architecture/provisioning attempts, actual Satteri-loader package locations, and native/strict-WASI Markdown exit results. `tests/unit/bun-pure-wasi-probe.test.ts` pins hidden-export inventory, nested/symlink graph edges, input mutation boundaries, and clean-process assertions. The policy and local evidence live in `docs/reports/2026-11-10-bun-pure-wasi.md`: native-only experimental candidate; no forced-WASI, Bun-runtime, or production-installer adoption claim (KF-AT2EEZ).

`scripts/bun-local-peer-probe.mjs` diagnoses frozen local-file peer copies before root builds, records installed/ancestor manifests and declaration bytes plus actual TypeScript resolution, and compares a separately declared Bun path-link policy without changing canonical order. `tests/unit/bun-local-peer-probe.test.ts` covers real compiler ancestor fallback, copy/link atomic-replacement visibility, and missing-data evidence. See `docs/reports/2026-11-10-bun-local-peer.md` for the reproduced missing-selector failure and the separate link-policy typing pass (KF-0X25EY).

`scripts/bun-bundled-resolution-probe.mjs` isolates Bun1.4.4 bundled-private dependency resolution in canonical archived file-parent and direct registry/tarball fixtures. `tests/unit/bun-bundled-resolution-probe.test.ts` checks actual bundled metadata, exact clean-404 classification, and canonical input immutability. The supported production-only bypass remains separate from WASI provisioning and installer adoption (KF-C6HCET).

`ui/ai-regressions/` is the internal deterministic AI-choice regression
foundation: seven neutral prompt fixtures, schema-described private oracles,
three reproducible context conditions (including frozen suite-v1 pre-recipe and
revised-context snapshots), and adversarial response fixtures. The scorer under
`ui/scripts/lib/ai-regression-*.mjs` uses the TypeScript AST plus CSS/layout
analysis so copied class names cannot impersonate component reuse; ListHeader
count checks cover both JSX and equivalent direct object-literal calls, while
rejecting statically invalid numeric counts;
`check-ai-regressions.mjs` runs without a model in the normal UI gate, while
`prepare-ai-regression.mjs` emits hashed provider-neutral opt-in requests.
`ui/ai/public-api-signatures-v1.md` snapshots corpus-facing emitted declarations;
the opt-in compile probe records a separate, non-executing evidence sidecar with
fixed compiler options and package/declaration hashes. Suite-v2 import
alternatives are layered over the unchanged v1 oracle.
`ui/ai-regressions/suite-v2.json`, `conditions-v2.json`, and
`run-v2.schema.json` make that selection explicit while legacy manifests keep
rebuilding through the frozen v1 paths.
`ui/ai-regressions/guidance-variants-v3.json` adds opt-in suite-v3 guidance
variants (`scripts/lib/ai-regression-guidance-variants-v3.mjs`): the
`markdown-reference-guidance-only` condition swaps `ai/component-catalog.json`
for `ai/components/README.md` plus the pages the case's application files
reference, inheriting the `guidance-only` feedback policy;
`measure-ai-regression-context.mjs` reports serialized context bytes per case
and condition without a model. `ui/tests/integration/ai-regressions-v3.test.ts`
drives the suite-v3 prepare/record/replay CLIs and runs as `test:ai-regressions`
inside the package's `npm test`; `ui/tests/unit/test-script-reachability.test.ts`
(over `ui/scripts/lib/test-script-reachability.mjs`) fails when any `ui/tests`
test file is selected by no script reachable from `check` or `test:e2e`.
The internal [September 13 Astra repeat findings](../../ui/ai-regressions/results/2026-09-13/findings.md)
index three additional measured runs, preserved raw responses and the execution
protocol; frozen structural scores remain separate from compile/runtime quality.
The [October 9 consumer adoption review](../../ui/ai-regressions/consumer-adoption-2026-10-09.md)
uses Hot Sheet 2 and Karwan Procurement tickets, commits, and browser captures
as observational evidence for the KF-TMA3JT guidance, without a causal model claim.

## Directory tree

The [September 2026 UI consumer audit](./ui-consumer-audit-2026-09-13.md)
inventories site, catalog, Hot Sheet 2 and teaching-consumer boundaries, with
evidence paths and implementation dispositions.

```
kerf/
├── src/
│   ├── index.ts                  ← public entry — re-exports everything users import
│   ├── jsx-runtime.ts            ← JSX → SafeHtml string emitter plus the public recursive `JSXChildren` component-content type. `SafeHtml.__html` is a lazy getter (KF-03KWNV): a structured (list / mixed) segment flattens on first read, so elements above an `each()` no longer each copy every row's HTML per render
│   ├── jsx-types.ts              ← typed IntrinsicElements (KF-75) — per-tag attribute contracts, catches JSX typos at compile time. Header documents the provenance (WHATWG HTML Living Standard + SVG 2, not another framework's property-surface table), the rule that `boolean` means *HTML boolean attribute* (KF-436 — enumerated attributes take `"true"`/`"false"` strings), and every deliberate deviation from the spec
│   ├── reactive.ts               ← signal/computed/effect/batch (re-export) — `signal()` routes through the `devHooks.signalFactory` slot (KF-176's DevSignal), `computed()` through `devHooks.wrapComputed` (KF-AJ4KG6's selector fan-out evaluation counter; `options` forwarded to signals-core), and `effect()` through `devHooks.wrapEffect` (KF-238's enter/exit wrap so `delegate()` can detect inside-effect callsites). All three slots are empty unless the consumer imported `kerfjs/dev`. NOTE: all three are resolved at CREATION — signals created before the dev entry installs stay plain, computeds created before it are never counted, and effects created before it are never wrapped (with `mount()`'s `listenerRebuild`, the four creation-time boundaries in docs/11 §11.3.6).
│   ├── selector.ts               ← selector(source) → (key) => ReadonlySignal<boolean>: keyed equality at O(1) per change (Solid createSelector shape, runtime-only). One effect on the source, started when the first key gains a subscriber and stopped when the last leaves; per-key signals (reactive.ts rawSignal, so the dev untracked-signal warning never sees them) join a closure Map on `watched` and leave on `unwatched`, so a removed row releases its key. Unwatched reads are fresh, uncached comparisons; a held signal re-syncs when first watched. SameValueZero keys, no custom equality. Main barrel (+0.16 KB to the whole barrel, tree-shaken from `main`).
│   ├── set-selector.ts           ← setSelector(source) → (key) => ReadonlySignal<boolean>: membership in a ReadonlySet signal. One effect diffs the previous set against the next (O(|old|+|new|)) and flips only added/removed members; a same-members new Set flips nothing. Shares utils/keyed-flags.ts (the per-key watched/unwatched registry) with selector.ts.
│   ├── dev-signal.ts             ← KF-176 — `DevSignal<T> extends Signal<T>` subclass that warns once on writes to signals with no subscribers (Rule 7 helper). Opt-in through `enableWarnings({ untrackedSignals: true })` or `KERF_DEV_WARN_UNTRACKED_SIGNALS=1` after installing `kerfjs/dev`. KF-431: the constructor is chosen at signal CREATION, so its coverage depends on install order (as do delegate-in-effect, decided per `effect()`, and rebuilt listeners, decided per `mount()`) — opting in also prints a one-shot coverage-boundary notice, because `Signal.prototype.value` is non-configurable and existing signals cannot be retro-fitted without a per-signal registry production would pay for.
│   ├── dev-hooks.ts              ← the dev-hook registry — the ONLY seam between core and the diagnostics. Core reads nullable slots (`devHooks.listRebind?.(...)`) instead of importing a `dev-*` module, so with nothing installed every slot is `undefined` and the whole family is unreachable from the main entry (that is what lets a bundler drop it). Most slots are resolved at call time, so existing stores and later renders honor later installation; the four creation-time boundaries are `signalFactory` (per `signal()`), `wrapComputed` (per `computed()`), `wrapEffect` (per `effect()`), and `listenerRebuild` (per `mount()`). Replaces the old inferred `isDevMode()` gate, which read `globalThis.process?.env?.NODE_ENV` and therefore reported DEVELOPMENT inside production browser bundles; that helper (`utils/devMode.ts`) and its test are GONE as of KF-430. An opt-in warner's second gate is its `devFlag()` switch (`enableWarnings()` override, then `KERF_DEV_WARN_*` environment fallback); always-on hooks skip that gate. Slots ending in `Enabled` are predicates for the call sites that must decide whether to do expensive preparatory work first. Fourth sanctioned module-level mutable location (Design rule 5); like `store.ts:REGISTRY` it requires exactly one copy at runtime, which `splitting: true` guarantees.
│   ├── dev-warn-config.ts        ← KF-434 — the SWITCH layer for the opt-in diagnostics (the second gate; installation is the first). `enableWarnings({...})` writes an in-memory override map, `devFlag(envName)` reads it and falls through to `globalThis.process?.env`; explicit calls win both ways. Exists because a browser realm has no `process` at all and no bundler `define` can reach the read (it goes through `globalThis.process` into a local), so the env vars left the whole family unreachable in the environment that wants it most. Dev chunk only. Internal apart from the `enableWarnings` re-export on `kerfjs/dev`
│   ├── dev.ts                    ← the `kerfjs/dev` entry — imports every `dev-*` module and installs `DEV_HOOKS` into the registry. The consumer gates it with THEIR flag (`if (import.meta.env.DEV) await import('kerfjs/dev')`), which folds to false in their production build so the chunk is never emitted or fetched. Installation decides whether the diagnostics are PRESENT; `enableWarnings({...})` (re-exported here, KF-434) or a `KERF_DEV_WARN_*` env var decides which are ON — the former is the only one that works in a browser.
│   ├── dev-row-key-warn.ts       ← KF-173 — always-on-when-installed warn when an each() row has no `id`/`data-key` (positional matching silently shifts row state). Moved out of `utils/row-contract.ts` so it ships in the dev chunk instead of the main bundle; still borrows `truncateRowHtml` from there.
│   ├── dev-overlay-warn.ts       ← KF-0V9RTE — always-on-when-installed warn (via the `overlayBlockedByModal` hook) for an overlay surface opened over a modal <dialog> that kerf could not fully repair: `hidden` (no top-layer API, so it stays a <div> beneath the dialog) or `inert` (a lifted non-modal surface with focusable controls, which the modal still inerts). One-shot per reason.
│   ├── dev-invariants.ts         ← KF-400 — opt-in structural audit of every list binding against the live DOM after each render (`KERF_DEV_INVARIANTS=1` warns, `=throw` throws; unset is a total no-op, no DOM walk). Checks marker liveness, marker-id agreement, row parentage/liveness/order, row aliasing across bindings, region overlap between lists sharing a parent, and (KF-416) row-count-vs-source-length — the last is the only EXTERNAL check (all others confirm the binding agrees with the live DOM; a wrongly-emptied but self-consistent binding passes them), and is what would have caught KF-411 at its causing render. `mount()` supplies per-list expected counts only when the checks are enabled (`listInvariantsEnabled()`), so production pays nothing. Reports a kerf bug, not an app pattern, which is why it is the one member of the family whose message says "please report it". Paired with the reconciler fuzz harness: the harness generates sequences, these checks notice one went wrong.
│   ├── dev-selector-fanout-warn.ts ← KF-AJ4KG6 — opt-in warn (`enableWarnings({ selectorFanout: true })` / `KERF_DEV_WARN_SELECTOR_FANOUT=1`, one-shot per signal) when one signal write re-evaluates ≥200 `computed()`s and ≤ max(2, 2%) of them change value, for 3 consecutive windows of the same signal — the per-row `row.id === sel.value` fan-out `selector()` / `setSelector()` replace. `wrapComputedForFanout` (the creation-time `wrapComputed` hook) counts re-evaluations + `Object.is` changes into module-level dev counters; a value-changing `DevSignal` write calls `noteTrackedSignalWrite`, which snapshots the counters + the write stack before the assignment and closes the window on a microtask (covers the sync flush and an enclosing `batch()`); windows with more than one tracked signal written are skipped. The hedged message names the write stack.
│   ├── dev-parser-repair-warn.ts ← KF-405 — opt-in warn (`KERF_DEV_WARN_PARSER_REPAIR=1`, one-shot per tag pair) when the rendered markup puts a block-level element inside a `<p>`. The parser closes `<p>` before block content, so the `<p>` ends up EMPTY and its children become siblings. Measured impact is narrower than it looks: kerf reconciles the repaired tree correctly and updates/inserts/toggles all keep working — what's lost is the authored structure and anything (CSS, querySelector) depending on it. Worth a warning because the symptom is three levels from the cause. `findParagraphRepair()` is a single open/close walk over kerf's own well-formed output, exported for direct testing.
│   ├── dev-listener-warn.ts      ← KF-174 — opt-in dev `MutationObserver` + `addEventListener` prototype patch that warns when a node carrying an imperative listener is removed/rebuilt by the morph (Rule 4 helper). Switched through `enableWarnings({ rebuiltListeners: true })` or `KERF_DEV_WARN_REBUILT_LISTENERS=1` after installing `kerfjs/dev`; without the dev entry its hook and prototype patch are unreachable. Removals inside an overlay host slot below the mount root (and the removed-subtree walk into a slot) are skipped: that is another mount (KF-J31B0Q).
│   ├── dev-store-warn.ts         ← KF-212 — opt-in dev warn when `defineStore.set(next)` has any key from the current state missing in `next` (Rule 8 partial-set helper). Per-store one-shot dedup; switched through `enableWarnings({ narrowSet: true })` or `KERF_DEV_WARN_NARROW_SET=1` after installing `kerfjs/dev`. With no dev entry, `set()` sees no hook and allocates no warning context.
│   ├── array-signal.ts           ← arraySignal (KF-92) — granular collection signal; lives at the kerfjs/array-signal subpath (KF-95) so non-users shed ~1 KB. `update()` bumps the item's content version (item-version.ts) so a same-ref mutation is visible to the row memo (KF-418). Indexed mutators share finite-integer/range validation before mutation or patch emission.
│   ├── item-version.ts           ← KF-418 — a shared `WeakMap<item, number>` content version so a same-ref `arraySignal.update()` (which keeps the identity the row memo is keyed on) re-renders the row in EVERY consumer: other lists, other mounts, plain-array filter() views. `bumpItemVersion` (called by array-signal.update), `itemVersion` (read by each() — CacheEntry stores the version, a hit requires it to match). Lives in the MAIN bundle (not on ArraySignal) so each() reads it without importing the subpath (KF-95); an `anyVersioned` flag keeps apps that never mutate in place at zero per-row cost.
│   ├── store.ts                  ← defineStore + resetAllStores + REGISTRY. Dev-only: `get()` returns a deep read-only Proxy (via `utils/dev-readonly.ts`, reached through the `devHooks.storeReadonly` slot); `set()` unwraps any get()-derived proxies with `storeToRaw`/`toRaw` so the signal stores plain objects. `set()` resolves the narrow-set hook per call and lazily allocates its per-store dedup context, so a store created before dev-hook installation observes it on later actions. Prod returns the bare reference.
│   ├── testing.ts                ← public `kerfjs/testing` entry re-exporting `clearStoreRegistry()` for test isolation.
│   ├── mount.ts                  ← mount() — segment-aware render bound to effect(); the effect synchronously coordinates named `renderStaticPhase` (render, call-order recovery, surrounds, bindings) and `reconcileAndCommitListPhase` (list reconciliation, bookkeeping, invariants) helpers while their state remains closure-local. Adopts an inert-document rootEl (defaultView === null) into the live document before first render (KF-243 defense-in-depth for the KF-240 WebKit inert-doc parse bug). The first render is transactional (KF-KGFJP6): a throw from it rethrows the original error after releasing wired binding effects, list bindings, the dev listener observer, and the mounted marker, and restores rootEl's pre-mount child nodes
│   ├── static-subtree-morph.ts   ← KF-HA8R27 change-scoped morph: `morphStaticChange` (primary) + `scanStatic`. On any surrounds-changed re-render (list-free since KF-HA8R27; with `each()` lists since KF-03KWNV; since KF-D1C1ME the path walk skips owned rows when counting and indexing live children, and a path element it cannot descend (extra children the template lacks, a skip marker, focus) is morphed whole instead of the mount), diff the previous/next static HTML (common prefix/suffix), scan both with a tag-structure scanner, and parse + morph only the changed children of the innermost safely-parseable host; returns false (mount() runs the full walk) on anything it can't prove equivalent. Internal Since KF-6YWB4V an edit confined to a host's own text reuses the cached scan with positions shifted (`shiftScan`, guarded by `textOnly` / `inComment`) instead of rescanning the page.
│   ├── mount-list-bindings.ts    ← mount()'s list-binding lifecycle, split out of mount.ts so that file holds only render orchestration (KF-141VVP): `bindListsFromMarkers` (primary — turns `<!--kf-list:{id}-->` markers into `ListBinding`s, validates first-render inlined rows against the row contract via `validateInlinedRowMatch` / `rowStructureError`, self-heals bindings whose container the morph rebuilt, wires row bindings; its `kf-list:` comment walk skips the bound rows — `ownedItems` — because a row never holds a marker, KF-03KWNV) plus `cleanupOrphanBindings`, `collectOwnedItems` (the morph's `ownedItems`), and `anyRebuiltListIsGranular`. Stateless; internal
│   ├── morph.ts                  ← native general-purpose DOM reconciler (replaces morphdom); exported publicly as morph() (KF-150). Binding-marker aware: its child pairing steps past the wiring-inserted text node a `kfb:`/`kfbr:` marker owns (via bindings.ts `boundTextNodeOf`), so a bound hole mixed with static text siblings survives a morph (KF-374 — the static sibling used to be dropped). Two positional-lookahead recovery steps when a sibling shifts the cursor: 2.5 elements (KF-377 — a later same-tag unkeyed element is MOVED up, not cloned, so list containers/stateful elements survive a preceding removal), and 2.6 `kf-list:` markers (KF-382 — the marker is matched on exact data and moved WITH its row region, with captureFocus/restoreFocus around the move, so an each() binding never detaches and rows keep identity + caret). KF-385: the row region is `afterListRegion()` = marker through LAST owned row (interlopers between rows included, scan bounded by the next list's marker), used BOTH for the 2.6 run and for the cursor advance after a positional marker match — the old contiguous-owned-run reading let a single injected node shrink the region to the bare marker (run) or park the cursor inside the list (advance), either of which wedged a trailing template sibling in among the rows
│   ├── segment.ts                ← Segment types (static/list/mixed) + flatten helpers
│   ├── each.ts                   ← each() — keyed list iteration with per-item memo. KF-392: third arg is `cacheKey` OR an `EachOptions<T>` object `{ cacheKey?, key? }` (overloaded; the bare form still works). A `key` becomes the list id (namespaced `k:`) and does NOT consume the call-order counter, so keying a conditional list also stabilizes unkeyed siblings; duplicate keys in one render throw. `RenderContext.keysThisRender` (cleared by mount each render) enforces uniqueness. KF-388: a list's id is its call-order index, so `RenderContext.bindingSources` records which data source (arraySignal instance) each id last held; `eachGranular` compares identity FIRST and forces the snapshot route on a mismatch, so a queued patch can never be applied to another list's binding. Pure `_hasGranularIndexShift` and `_hasGranularCacheKeyDrift` stages isolate stale-index patch replay and dependency-retaining cache-key reevaluation while `eachGranular` remains the transition coordinator.
│   ├── html.ts                   ← KF-333 — `html` tagged template at the kerfjs/html subpath (no-build authoring path for CDN/importmap consumers). Thin front-end over the exact JSX machinery: text holes via jsx-runtime's `_toSegment` (escaping, SafeHtml/each() list-segment passthrough, signal → bindText), attr holes via `_assertEmittableAttrName` + `bindAttr` (signals, grouped into one marker attr per element at the tag-close `>`) or `_renderAttrVerbatim` (statics — NO camelCase aliasing; authors write real HTML names). Parse-once-per-callsite via a WeakMap keyed on the template strings array; `_parseCount()` test hook. mount/morph/reconcilers unchanged.
│   ├── bindings.ts               ← KF-294 — fine-grained signal bindings. A `Signal` handed straight into a JSX attr (`class={sig}`) or text hole (`{sig}`) inside a mount() emits a marker instead of stringifying; a wiring pass attaches one effect per hole after parse so the node updates without a render re-run. TWO scopes with disjoint marker namespaces: GLOBAL holes (`data-kfb` / `<!--kfb:id-->`) wired by GlobalBindings over the mount root; ROW holes inside each() (`data-kfbrow` / `<!--kfbr:id-->`, row-local ids) captured by captureRowBindings(), wired/disposed by BOTH reconcile paths at each row node's create/remove (snapshot: buildFreshNodes/removeOldNodes; granular: applyInsert/remove/update) — so select-row updates fire only the ~2 changed effects (no render, no reconcile). SSR/toString snapshots the value. Optimized wiring: root-attr holes resolved allocation-free (no querySelectorAll/Map for the common `<tr class={sig}>` row). KF-347: `carryOrRewireRowBindings` — the carry-vs-rewire decision for rows whose node survives an in-place update (granular reuseBound + inplace updateRowInPlace, incl. the html-identical no-op arms): same signal instances per hole → carry for free; any changed instance → dispose + re-wire against the surviving node, so self-reading holes update after arraySignal.update(); text-hole wiring reuses the marker's inserted text node (WeakMap) so a rewire never stacks a duplicate. RESERVED NAMESPACE (KF-314): the wiring pass matches markers by id across the subtree with no ownership check, so `data-kfb`/`data-kfbrow` + comments beginning `kfb:`/`kfbr:`/`kf-list:` are a reserved consumer contract — a consumer that emits one can collide with a real binding's id and steal its effect; documented in docs/2-reactivity.md and pinned by a marker-constant test. SECURITY (KF-322 completes KF-306): the bound path's attr NAME is trusted at write time — `on*` and malformed attribute names are rejected at binding registration in jsx-runtime's `jsx()` signal branch via the shared `assertEmittableAttrName` (the same helper renderAttr uses for static attrs), so a signal bound to `onclick` can never reach `setBoundAttr`→`setAttribute('onclick', …)` and install a live inline handler. Global and row wiring share one marker walk, `indexMarkers`, that indexes attribute and comment markers together and steps over overlay host slots; after a surrounds-changed render the global wiring also steps over the bound `each()` rows, which carry only row-scope markers (KF-5S9XPH).
│   ├── list-render-state.ts      ← KF-336 reified dispatch state machine — ListRenderState (unbound/empty/bound), deriveListRenderState(count), decideListPath() with the documented transition table (first-render/empty-binding/no-patches/replace/count-drift → snapshot; else granular; cachekey-drift + render-threw layered on in each.ts). Pure + directly unit-tested; count-drift is also reached publicly after a granular row-render failure drains patches but leaves the recorded binding count behind the source snapshot
│   ├── list-reconcile.ts         ← top-level dispatcher (KF-112) — re-exports BoundItem / ListBinding / endAnchor and defines reconcileList; its non-empty-binding granular precondition is the DOM-side restatement of list-render-state's `bound` state
│   ├── list-binding.ts           ← BoundItem / ListBinding shape + endAnchor() (KF-116) — extracted to break the circular import between list-reconcile.ts and its sibling reconcilers
│   ├── list-reconcile-snapshot.ts ← snapshot reconcile path (classify / bulk-parse / uniquely keyed same-tag row reuse across new item objects / LIS / move)
│   ├── utils/row-contract.ts       ← KF-103 "exactly one top-level element per row" helpers + KF-389/KF-417/KF-420 namespace-aware row parsing: `parseRowTemplate(html, parent?)` returns a DocumentFragment parsed in the list parent's namespace. `foreignWrapper(parent)` picks the wrapper — `<svg>` for an SVG parent or `<math>` for a MathML parent — EXCEPT when the parent is an HTML integration point, where rows are ordinary HTML and take the unwrapped path: SVG `foreignObject`/`desc`/`title` and MathML text points `mi`/`mo`/`mn`/`ms`/`mtext` (KF-420; `annotation-xml` is a conditional integration point and out of scope). Every reconcile path that creates a row node threads its `liveParent` through — including the bulk offender-finders and `rowContractError`, so a contract violation's reported count matches the namespace the reconciler parsed in (KF-420).
│   ├── list-reconcile-inplace.ts ← snapshot row-update ladder: morph changed rows in place when refs are unchanged in order or the snapshot path pairs a new object by unique rendered key — avoids table relayout and preserves live descendants
│   ├── list-reconcile-granular.ts ← granular reconcile path (KF-92 patch-driven, KF-93/94 bulk parse)
│   ├── list-reconcile-fast-paths.ts ← KF-198 attribute-only + KF-206 text-content-only fast paths for the granular update path. KF-HYAA4T: the text path skips consumer-injected `data-morph-preserve` nodes and defers when the template itself emits one, so coincident text cannot redirect a patch to preserved live content. KF-390: the attribute-only path is the THIRD attribute writer (with morph.ts and bindings.ts) and now calls `syncFormProp` at both its set and remove sites, so a controlled checked/value on a row's top-level element can't go stale just because the diff took the fast route.
│   ├── list-reconcile-focus.ts   ← focus snapshot/restore around each()/bindList move passes (engine-quirk fix); keeps native selection endpoints and direction; stores raw contenteditable Selection boundary nodes + offsets because Firefox retargets both its live Selection and cloned Ranges during moveBefore while leaving focus intact; also reused by morph.ts's 2.6 marker-run move (KF-382)
│   ├── attr.ts           ← attr / AttrSpec<N,V> — two overloads: static attr(name,value)→AttrSpec (with .attrs spreadable JSX object), dynamic attr(name)→factory; cssEscapeIdent + escapeCSSString internals
│   ├── delegate.ts               ← delegate<T> + delegateCapture<T> (generic element type for handler arg) + DelegateOptions; BOTH helpers default to closest()-style walk-up matching and pass the matched ancestor — delegateCapture unified onto closest() (BREAKING; opt into old direct-match via { match: 'direct' }); shared internal `_delegate()` (also used by kerfjs/actions) applies match mode + rootEl.contains() guard and the KF-HK7WE8 dispatch snapshot — each root carries a symbol-keyed registry of its delegate resolvers; the first kerf listener to see an event resolves every registered delegate on `event.composedPath()` into a Map stored on the event (before any handler runs), each listener consumes its own entry, a missing entry re-snapshots — so a synchronous re-render in an earlier handler cannot make a later delegate fire on a morph-recycled target (no module-level state); exports `NON_BUBBLING` for actions; calls the delegateInEffect dev hook (KF-238) at the top of both helpers
│   ├── renderDocument.ts         ← renderDocument(node, {doctype?}) — SSR helper prepending `<!DOCTYPE html>` to a SafeHtml/string (the `"<!DOCTYPE html>" + page.toString()` boilerplate every server app repeats). Barrel export; pure string work, no DOM.
│   ├── actions.ts                ← action() + delegateActions() at the kerfjs/actions subpath — the blessed data-action table idiom. action(v) = attr('data-action', v); delegateActions(root, event, table, opts?) wraps ONE delegate listener (the internal `_delegate()`) on `[data-action]` and dispatches by the matched element's attribute value as read at dispatch start (KF-HK7WE8 snapshot, so a recycled element's new action is not dispatched on the same event; custom attr via opts.attr; match inherited). Thin layer over attr + delegate; returns a disposer; no per-instance state.
│   ├── attach.ts               ← attach() at the kerfjs/attach subpath — bind a non-kerf widget's lifecycle to ONE existing DOM node (a data-morph-skip host). NOT React useEffect (no dep array, no re-run, no render-phase/hook-order scoping; setup runs once immediately). A node may start disconnected: owner-document observation plus a temporary animation-frame watch waits for its first connection (including through an inserted ancestor or direct insertion into an already-connected shadow root), then document + live-shadow-root observation catches later direct, ancestor, and shadow-host removal; same-batch light-DOM insertion/removal is detected from mutation records. Teardown runs ONCE on that post-connection removal OR the returned idempotent disposer; a never-connected node needs explicit disposal, which cancels its connection watch. Re-creation NOT handled — a fresh node is a fresh call; pair with kerfjs/remount. Overlaps kerfjs/scope's observeRemovals (also MutationObserver auto-dispose, but subtree-scoped). DOM only (no signals, no render core). Closure-local state only.
│   ├── remount.ts               ← remountOn() at the kerfjs/remount subpath — the OPPOSITE of morph-by-default: force wholesale subtree REPLACEMENT on key change. remountOn(parent, key, render, options?): watches key (a ReadonlySignal OR a thunk () => K) in an effect; on Object.is change, tearDown() (run onMount cleanup, dispose old mount, parent.replaceChildren()) then mount(parent, render) fresh, then options.onMount(parent). Unchanged key (incl. a thunk whose inputs moved but value stayed equal) → left alone, so per-row reactivity in render updates in place. RemountOptions.onMount(root) runs after each (re)mount with the live subtree (bind imperative widgets here — render returns a string, no live node yet); its returned cleanup runs BEFORE the next remount + on dispose (return attach()'s disposer for synchronous teardown). Owns parent's children until its idempotent disposer first runs; teardown relinquishes ownership before consumer cleanup, so reentrant/repeated disposal cannot clear content installed afterward. Names the hand-rolled data-key=`gen-${n}` + data-morph-skip trick. The outer effect tracks ONLY the key (mount's inner effect is independent, so render's reads attach there). Pairs with kerfjs/attach. Closure-local state only. Imports mount+effect (pulls core, ~10.2 KB).
│   ├── timing.ts                ← debounce() + throttle() + debouncedSignal() at the kerfjs/timing subpath — the hand-rolled `let timer; clearTimeout; setTimeout` pattern, blessed. debounce(fn,ms): trailing-edge, runs ms after calls stop with the latest args, timer resets per call. throttle(fn,ms): leading invoke + at most one trailing per ms (burst collapses to one trailing call), holds the rate for a beat after trailing; each cooldown is installed before user code runs, so cancel() inside either a leading or trailing callback resets that active window and reentrant calls otherwise stay throttled. Both return a callable + cancel()/flush(). debouncedSignal(source,ms): a ReadonlySignal<T> trailing source by ms (internal effect + debounce writing to an out signal) — live subscription for app-lifetime signals; drive your own effect with debounce() for a disposable variant. Closure-local state only. debounce/throttle dependency-free; debouncedSignal imports signals (no render core) — tiny (~1.8 KB with the signals chunk).
│   ├── list.ts                  ← bindList() at the kerfjs/list subpath — a DISTINCT keyed list from each(). render(item) has two modes (probed per row via asElementRow): CONTENT mode (returns MountResult) → kerf creates the tag el + mount()s content inside (per-row reactive); ELEMENT mode (returns HTMLElement or { el, update?, dispose? }) → that element IS the row (app owns tag/class/data-attrs/listeners). KF-492 fix: element rows are KEYED/REUSED — reconcileItem() keeps the same element when the key persists but the item object changes (append/remove/reorder/fresh-objects), refreshing content via the optional update(item); caller's dispose runs ONLY on genuine removal (not on surviving rows). Content rows still rebuild on identity change (their mount re-renders). The granular update patch reuses element rows + re-keys the rows map if the key changed. A list may mix modes. Content-mode render runs once extra at creation for the probe (render must be a pure projection). RowElement type widens render's return. KF-496: options.before (a Node or () => Node|null) makes rows a contiguous block ending BEFORE that node via endAnchor() (used in both syncRows' reverse-pass ref and the granular insert/move/rebuild positions) so parent can hold fixed trailing siblings; ignored when virtualized (rows own the sizer). Each content row is individually mount()ed (per-row fine-grained reactivity — a signal one row reads updates just that row, no full-list pass) + optional viewport virtualization ({rowHeight, overscan}: only windowed rows render, sizer padding-top/bottom keeps scrollHeight honest, scroll rAF-throttled). KF-501: rowHeight is a fixed `number` (O(1) window) OR a `(item,index)=>number` for app-declared VARIABLE heights — a prefix-sum `offsets[]` (rebuilt only when items change, via a heightsDirty flag set in the effect; not per scroll frame) + binary-search findStart/findEnd for the window; sizeVisibleRows sets each visible row's style.height from offsets. KF-502: rowHeight also `{ estimate }` for MEASURED heights — variableHeightAt returns measured.get(key) ?? estimateAt; the app reports real heights via the returned handle's setHeight(key,px) (keyed by list key via indexByKey, survives reorders) stored in a `measured` Map; when a remeasured row is fully above the viewport (offsets[idx+1] <= scrollTop) pendingAnchorDelta accumulates and scheduleRender applies it to parent.scrollTop before the next render (anchor correction, no content jump); setHeight is a no-op for fixed/declared/unknown-key. KF-512: rebuildOffsets prunes `measured` to the live key set each pass (a key gone from the source drops its height; a key only scrolled out of the window stays) so a churning measured list doesn't leak — a returned key re-measures via the estimate. bindList now returns a BindListHandle ((()=>void) & { setHeight }). observeRowHeights(handle) (also kerfjs/list) installs ONE ResizeObserver over the visible rows (via a GC-tied WeakMap VIRTUAL_INTERNALS exposing visibleRows()/onRender()) forwarding offsetHeight → setHeight, re-observing on each window render; no-op if non-virtualized or no ResizeObserver. KF-503 adoption ergonomics: virtualize.minRows renders ALL rows (no windowing, zero padding, same inner-container structure) while total < minRows and windows at/above — one DOM shape, caller never branches; virtualize.containerClass/containerId set on the inner sizer + handle.container exposes it (undefined when non-virtualized); bindList now ALSO installs a ResizeObserver on parent (scheduleRender on resize) so a 0-height-at-mount list self-heals once laid out and a resized container re-windows (scroll-only fallback where RO absent). KF-525: virtualize.mode ('window' default | 'content-visibility') picks the STRATEGY. content-visibility mode renders EVERY row into the inner container and sets `content-visibility:auto` + `contain-intrinsic-size:0 <rowHeight>px` per row (rowHeight becomes the intrinsic-size hint only via intrinsicSizeAt — fixed number / declared fn / estimate) so the browser skips off-screen layout/paint while all rows stay findable (find-in-page/a11y/anchor links). No windowing math, no padding, no scroll listener, no parent ResizeObserver, and setHeight/observeRowHeights are no-ops (VIRTUAL_INTERNALS not registered → observeRowHeights clean no-op); minRows ignored; handle.container/containerClass/containerId still work. NO feature detection — the CSS is inert on unsupporting engines (all rows still render + findable, only the skip optimization absent), which IS the graceful degrade; the mode is an explicit app choice about list SIZE (content-visibility for medium findable lists, window for 100k rows). See docs/17 §17.11. Core references ResizeObserver only for this parent-resize path (optional-chained). Reads source.value so a signal<T[]> OR arraySignal works. KF-478: a non-virtualized arraySignal source takes a GRANULAR patch path (applyPatches over an ordered `order[]`, O(patches)) — drains _consumePatches() every render to keep the queue clean; a `replace`, a shared signal (empty drain), a plain signal, virtualization, or first render fall back to the keyed reverse-pass diff (syncRows). Rebuilds a row on item-object identity change (both paths); owns parent's children. Closure-local state only. Imports mount+effect (pulls core).
│   ├── list-row-controller.ts   ← bindList's internal keyed-row owner: content/element row construction, keyed map + order, focus preservation, snapshot sync, granular patches, teardown, and the shared persistent-key item replacement contract used by both reconcile paths.
│   ├── list-virtualization-controller.ts ← bindList's internal virtualization owner: `heightModelOf()` normalizes fixed/declared/measured heights into a tagged `HeightModel` union, dispatched by `kind`; it also owns prefix sums + binary search, JS-window and content-visibility strategies, rAF scheduling, resize/scroll lifecycle, anchor correction, and render subscriptions.
│   ├── router.ts                ← createRouter(options) at the kerfjs/router subpath (KF-532) — the "postcard router". Returns a handle: route (ReadonlySignal<{path,params,query,hash}>), navigate(path,{replace?,state?}), back()/forward(), match(pattern)→ReadonlySignal<boolean> (exact for '/', LITERAL path prefix at a '/' boundary for nested — never runs matchPattern, so match('/users/:id') is never true; all links share one setSelector() over the path's segment prefixes + a root sentinel, so a navigation flips only changed links — KF-5P2QAP), activeClass(pattern,className), outlet(), dispose(). matchPattern() is a hand-rolled segment matcher: static, :param (URL-decoded), trailing *rest wildcard (captures the joined remainder), bare * segment (matches rest, no capture), and '*' catch-all (put last); routes tried in order, first match wins. OUTLET is a keyed morph, no new machinery: outlet() reads route.value (subscribes the enclosing mount to nav) + returns jsx('div',{'data-router-outlet','data-key':matchedPattern, children: component(params,route)}) — a route change = different pattern = different data-key → kerf's keyed morph replaces the wrapper WHOLESALE (fresh DOM); a same-route param change = same key → morph reconciles in place (scroll/focus preserved). `matched` (the current route def+params) is kept in step with the signal so outlet doesn't re-match. LINK INTERCEPTION (unless interceptLinks:false): one delegate(document.body,'click','a[href]') — guards: not defaultPrevented, left-click, no meta/ctrl/shift/alt, no download/data-router-ignore, no target≠_self, no rel=external, same-origin (under base in history mode; in-app #/… in hash mode); else falls through. mode 'history'(default)/'hash'; optional base (stripped from route.path, prepended on navigate). sync() re-reads location on popstate (+hashchange in hash mode), publishes only on actual change (idempotent). navigate uses pushState/replaceState (no popstate fired) + publishes manually. Scope deliberately the postcard — NO nested layouts/loaders/lazy-routes/guards/SSR (compose with kerf primitives). Imports jsx (outlet) + delegate + signals; NOT mount (the app mounts). Core stays router-free — opt-in, tree-shakeable. See docs/20.
│   ├── async.ts                 ← resource() at the kerfjs/async subpath — async-state container with a built-in stale-response guard. resource<T, I=void>(options?) → { value (tracking read of {status,data,error,progress,input,revision}), run(fetcher), run(input,fetcher), reset() }. .run() owns idle→running→completed|failed transitions + a per-resource generation counter so only the LATEST run resolves; never rejects (error lands in value.error); keeps prev data (stale-while-revalidate); opt-in progress via a report(completed,total) callback the fetcher receives. KF-DSXXTD: the fetcher's second argument is an AbortSignal (closure-local AbortController per run) that aborts when a newer run supersedes it or on reset(), and is dropped once that run settles so a finished run is never aborted. The run(input,fetcher) overload threads input to value.input for running/completed/failed (latest-wins) so the error branch can recover which request failed. ResourceOptions.cacheKey(input) keeps a per-key Map cache (revisiting a loaded key paints its cached slice instantly while it revalidates; never-loaded key clears data; reset clears the cache). value.revision bumps only when data changes by options.equals (default Object.is) — the skip-redundant-paint hook. KF-493: cached(key)/cachedKeys()/clearCache(key?) expose + evict the cache read-only (no run needed; clearCache doesn't touch value). Signals only (no render core) — tiny (~1.9 KB).
│   ├── scope.ts                 ← createScope() + disposeScope() + disposeSubtree() + observeRemovals() at the kerfjs/scope subpath. createScope() is an element-free, refillable disposer group with a per-generation AbortSignal and newest-first best-effort cleanup. disposeScope(el)→Scope (WeakMap-keyed, accumulating; add/mount/effect/delegate register a disposer; dispose() best-effort + idempotent + fresh-after). disposeSubtree(root) sweeps root + descendants (walks querySelectorAll('*') vs the WeakMap — no marker attrs). observeRemovals(root)→disconnect: MutationObserver auto-disposes after permanent removal but preserves same-root moves/reorders by checking final containment. GC-tied `const` WeakMap (Design rule 5 exempt). The convenience wrappers pull in core via mount/effect/delegate.
│   ├── overlay-position.ts       ← KF-511 — the anchored-positioning primitives extracted from overlay.ts (they stand alone: any element, no overlay lifecycle). PopoverPlacement, AnchorPositionOptions, positionAnchored(el, anchor, opts) (position:fixed set FIRST then measured — KF-507 — below/above flip-on-overflow, horizontal clamp, align start/end, gap), autoReposition(el, anchor, opts) (positions once + re-runs on scroll(capture)/resize and, via a ResizeObserver where one exists, on an anchor size change — KF-37TGXB, a field that wraps under its help surface — and on the surface's own size change — KF-S92WX8, an end-aligned or above-placed surface whose content grows; a size equal to what the last reposition left behind (the first report, or a resize its own writes caused) is skipped, so positioning cannot feed itself; returns a disposer that also disconnects the observer). `viewportMargin` keeps a gutter for the horizontal clamp and vertical fit test; `fitHeight` takes the roomier side when neither fits and publishes the room as the inline `--kerf-anchor-available-height` custom property on every placement (full height read from scroll metrics, never by lifting the cap, so in-element scroll position survives, limited to el's own max-height read with the published room swapped for an unbounded one — KF-878W6T app-cap side choice; el's height pinned for that read, and a moved scroll position restored, so WebKit's container-query interleaved layout cannot clamp a scrolled surface to its top — KF-PVBPJM; a relative cap (%/calc/min/clamp) resolved by a fixed probe beside el and a max-height transition held off for that read — KF-53GEGN; a running max-height animation or transition read at its end keyframe without the swap — KF-YW3PRD; an above fitHeight placement pinned by `bottom` with `top: auto`, the containing block's bottom edge measured by a second fixed probe, so a height that changes after the reposition grows upward instead of over the anchor — KF-MZ03RG) — popover()/tooltip() forward both (KF-K4GE6K, anchored-surface viewport fit). positionAnchored maps its viewport coordinates into el's fixed-position containing block (KF-QKW22R: a transformed/filtered/contained ancestor such as a dialog holding an overlay host slot) — measured with a transient 1px fixed probe inserted beside el, compensating translation + scale, not rotation/skew. Re-exported from overlay.ts so kerfjs/overlay is unchanged; popover()/tooltip() build on autoReposition. No signals/render core.
│   ├── overlay.ts                ← re-export-only public `kerfjs/overlay` composition entry. Joins overlay core, four promise-dialog helpers, positioning primitives, and toast; implementation modules never import back through this barrel.
│   ├── overlay-core.ts           ← shared overlay() transaction: mount ownership, dismissal/stack arbitration, focus trap/restore, native top-layer backing, open-shadow-root scan (a shadow-root modal counts for lift-on-open and re-host, with `toggle` watched on those roots), in-dialog host-slot selection (shadow-boundary-aware modal context, so a slotted anchor in a wa-dialog / wa-drawer counts; a surface in a modal context closes with its dialog), opt-in exit motion (exitClass / exitDuration defer only the node's removal — until the subtree's finite animations finish or the cap — while result, stack, focus, and top-layer exit happen at close(); close(_, { instant }) skips or ends it; a surface whose wrapper or anchor — recorded via the internal anchorOverlay() — renders inside a closing overlay leaves at that close(), following the host's exit or instant removal), and wireDialog() for promise helpers. Per-document arbitration lives behind a private Symbol; this module never imports the anchored surface modules.
│   ├── overlay-popover.ts        ← popover() anchored lifecycle: outside-click defaults, repositioning and cleanup, anchor-removal teardown (instant even with exitClass / exitDuration forwarded to overlay()); builds on overlay-core.ts and overlay-position.ts.
│   ├── overlay-tooltip.ts        ← tooltip() pointer/focus presence, delayed show/hide (the hide plays the forwarded exitClass / exitDuration exit; a re-show mid-exit removes the leaving node at once and opens a fresh one; anchor removal + disposer are instant), failed-show rollback, repositioning and anchor-removal teardown; builds on overlay-core.ts and overlay-position.ts.
│   │   Every instance (fallback or native) registers an `OverlaySurface` record in an open-order stack stored on its owning Document behind a private Symbol (document-owned lifetime, no module-level mutable state). Each input kind (Escape, backdrop, outside click, Tab for the trap) belongs to the topmost surface that handles it; a modal surface is a barrier; a surface with no trigger and no trap (a tooltip) is transparent; a per-document `WeakSet` of already-handled events keeps one click from closing two surfaces. Close removes its own entry, hands its restore target to surfaces opened from inside it, and leaves focus in another open surface that holds it.
│   ├── overlay-dialogs.ts        ← internal compatibility aggregator for the four promise-dialog implementation modules; contains no implementation and creates no cycle.
│   ├── overlay-confirm.ts        ← confirm() implementation + ConfirmOptions/ConfirmRenderSlots; imports overlay core directly.
│   ├── overlay-prompt.ts         ← prompt() implementation + prompt types + FieldValidator; validates the required BYO input marker immediately.
│   ├── overlay-form.ts           ← form() implementation + field/form types; validates every required BYO field marker immediately (and again at OK time, rejecting the promise with the missing field named if a re-render removed one) and type-imports FieldValidator from overlay-prompt.ts.
│   ├── overlay-choice.ts         ← generic choice() implementation + action/choice types; owns a distinct result promise so null/undefined action values remain distinguishable from dismissal.
│   ├── overlay-toast.ts          ← KF-513 — toast() extracted from overlay.ts (distinct transient-UI concern; re-exported so kerfjs/overlay is unchanged). toast(content, opts)→{ el, dismiss }: plain strings are escaped as text while SafeHtml/render functions retain explicit markup; region-stacked auto-dismiss; mode:'replace' collapses to latest (dismisses the region's active set, stored on the region element via a Symbol — no module state); collapse:'fade'(default) runs priors' exit transition, 'instant' removes them synchronously (KF-495 — for a centered single slot, no cross-fade). variant adds ${className}--${variant}, enterClass added on next rAF (CSS entrance). On exit: enterClass is REMOVED then exitClass added; removal delayed by exitDuration whenever exitClass set OR exitDuration>0 (supports the symmetric single-class fade: enterClass-only + exitDuration). The active set stores Dismisser fns with .removeNow() for instant teardown. KF-497: dismiss(options?) accepts { instant: true } → removeNow() force-removes synchronously (no exit) even mid-fade; removeNow bypasses the dismissed guard (state.removed flag + tracked exitTimer make remove idempotent), so mode:'replace' collapse:'instant' also cleans up an ALREADY-fading toast (the action-button-shows-replacement pattern). remove() sets dismissed so a post-removal dismiss() is a clean no-op (lazily-created body region, auto-dismiss). No top-level mutable state (toast region lives in the DOM, queried). KF-9NQ3Q6: the region toast() created (marked data-kerf-toast-region) follows the topmost open modal <dialog> — openModalDialogs()/modalDialogHost() from overlay-core put it in that dialog's overlay host slot (created on demand) as a shown popover="manual" — watched by a MutationObserver on `open` plus childList (document + open shadow roots; KF-MXX7J5: a hosting modal removed while open carries the region away in its slot, and the watch re-places it like a close — a region with no parent was removed by the app and ends the watch) stored on the region via a Symbol; it returns to document.body and drops popover when no modal is open or its last toast goes; an app-placed region or container is never moved. Pulls in core via mount() — shared with the barrel by splitting.
│   ├── dev-delegate-warn.ts      ← KF-238 — opt-in dev warn when `delegate()` / `delegateCapture()` is called inside an `effect()` body (each effect re-run installs a fresh listener; effect disposer cleans only the subscription). `reactive.ts`'s `effect()` wrap increments/decrements a depth counter when the warning switch is on; `delegate.ts` checks it. Opt-in through `enableWarnings({ delegateInEffect: true })` or `KERF_DEV_WARN_DELEGATE_IN_EFFECT=1` after installing `kerfjs/dev`; without the dev entry its hook is unreachable.
│   ├── dev-each-warn.ts          ← KERF_DEV_WARN_DUPLICATE_EACH_KEYS + KERF_DEV_WARN_EACH_IN_MORPH_SKIP opt-in warnings
│   ├── dev-list-key-warn.ts      ← KF-392 — ALWAYS ON ONCE `kerfjs/dev` IS INSTALLED (no individual switch, like the missing-row-key warning) when an unkeyed each() list's call-order id is taken over by a different list, so its rows were rebuilt (DOM identity/focus/scroll/IME lost, O(rows)). Names `each(…, { key })` as the fix, incl. that keying the CONDITIONAL list is usually enough. One-shot per list id; blind to shifts between two each() over the SAME arraySignal (keys close that by construction).
│   ├── dev-list-rebind-warn.ts   ← KF-379 — opt-in `KERF_DEV_WARN_LIST_REBIND=1` warning fired from mount's self-heal branch when a rebuilt each() container (ancestor tag swap) is re-bound: rows repopulate correctly but their DOM state (focus/scroll/IME/imperative listeners) is discarded. One-shot per list id.
│   ├── dev-list-index-warn.ts    ← KF-421 — opt-in `KERF_DEV_WARN_STALE_INDEX=1` warning fired from each() when a memoized row is reused at a different index than it rendered at while the render fn declares an index param (`render.length >= 2`): the `index` argument is NOT part of the memo key, so a reorder / non-tail insert-remove-move serves a row's HTML computed at its old index (numbered lists, striping, "N of M" go stale). Snapshot path compares the cached index on a hit; granular path replays patches vs the pre-batch count to detect a shift (tail append/remove don't warn). Names `each(…, { cacheKey: (_, i) => i })` as the fix. One-shot per list id.
│   ├── dev-rerender-warn.ts      ← KF-345 — opt-in dev warn (`KERF_DEV_WARN_VALUE_ONLY_RERENDER=1`) when a surrounds-CHANGED re-render's diff is confined to text/attr values (lockstep template-parse tree compare; conservative — any shape/comment change bails structural): every changed hole could be a fine-grained binding. One-shot per mount (per-mount ctx from `mount()`); parse runs only when opted in, on the already-slow changed path.
│   ├── dev-binding-warn.ts       ← opt-in report when a global hole switches signal source on a byte-equal render. Kerf retargets the effect automatically.
│   ├── toElement.ts              ← SVG-aware JSX-to-DOM; adopts the result into the live `document` (KF-240) so inert-template/DOMParser-document nodes aren't returned (WebKit mis-parses innerHTML on inert-doc elements under bursts)
│   └── utils/
│       ├── morph-protection.ts   ← KF-HYAA4T shared `protectionOf(el)` bitmask for `data-morph-skip`, `data-morph-skip-children`, and `data-morph-preserve`, used by `morph.ts` and `static-subtree-morph.ts`; exports `MORPH_PRESERVE_ATTR` for the keyed-row text fast path.
│       ├── dev-readonly.ts       ← KF-341 dev-only deep read-only Proxy for defineStore's `get()` snapshot. `devReadonlyProxy(obj)` throws a Rule-9 `TypeError` on set/delete/defineProperty and lazily wraps nested plain objects/arrays (deep, O(1)/access, no clone); reads (spread/JSON/keys/iteration/instanceof) are transparent. `toRaw(value)` deep-unwraps (structural-sharing) so a `set({ ...get() })`-derived object is stored plain — the internal signal never holds a Proxy. Never freezes the live object.
│       ├── keyed-flags.ts      ← internal core of selector()/setSelector(): per-key computeds that read the source lazily while unwatched and a flipped per-key flag while watched (the flag joins a map on signals-core `watched`, leaves on `unwatched`); the source subscription runs only while some key is watched; held key signals are always current (KF-4TXB21)
│       ├── escapeHtml.ts         ← used by jsx-runtime
│       ├── jsx-attr-aliases.ts   ← camelCase → HTML/SVG attribute name table (KF-21)
│       ├── overlay-host.ts       ← KF-FBHQEP the overlay host slot rule: `OVERLAY_HOST_SELECTOR` (`[data-kerf-overlay-host][data-morph-skip]`) + `isOverlayHost(el)`. The one sanctioned nested-mount boundary: `mount()`'s nesting guard stops at it (both directions), and `bindings.ts` (global/row marker indexing + comment scan) and `mount-list-bindings.ts` (`kf-list:` scan) never descend into it; `overlay-core.ts` selects it for anchored popovers and tooltips
│       ├── moveNode.ts           ← KF-518 state-preserving move: `moveNode(parent, node, ref)` uses `Node.prototype.moveBefore()` (atomic, keeps focus/selection/animation/iframe/media across a reorder) where the engine supports it AND the node is already connected, else `insertBefore()`. Used at every keyed-reorder MOVE site (snapshot applyMoves, granular move patch, bindList reverse pass + move patch, morph.ts keyed/positional/marker-run moves); insert-only sites stay on insertBefore. See docs/18. Fallback is byte-for-byte the prior behavior; the isConnected guard keeps fresh (detached) rows on insertBefore since moveBefore throws for them KF-F3Z229: also saves and restores scroll offsets of scrolled containers inside a moved node (capture-phase `scroll` marks in the `scrollMarks` WeakSet; restore in a microtask), around both paths, since Firefox's `moveBefore` resets them too. KF-497T4B: a node that is or contains a closed `<details>` takes `insertBefore` even where `moveBefore` exists (Chromium could leave its content painted), and focus inside it is put back.
│       ├── row-contract.ts        ← KF-103 row-contract helpers — ROW_HTML_SNIPPET_MAX, parseRowTemplate, parseRows, parseSingleRow, rowContractError, truncateRowHtml (the missing-row-key warn lives in dev-row-key-warn.ts, reached through the hook registry). parseRows is the one bulk row parse both list reconcilers share (a single innerHTML pass that names the offending row on a count mismatch, KF-DK0B7T); parseSingleRow is its one-row form, also used by the first-render inlined-row check
│       ├── isUserAgentOwnedAttr.ts ← KF-900A8V shared "element-owned attribute" rule: `open` on <details>/<dialog>/any custom element, plus `role` / `aria-*` on any custom element (KF-KQWZ8M: web components set their own host ARIA, e.g. `wa-option` role/aria-selected), is never removed by the morph or the keyed-list attribute fast path when the template omits it; setting from the template still applies and signal bindings can still remove them. Also exports `RENDERED_ATTRS` (KF-K8S4RX: symbol-keyed record of the attribute names the template last rendered on a custom element; the morph removes an omitted attribute only when the previous template rendered it, so Lit-reflected defaults like `wa-button` `variant` are not flipped every render; the keyed-list fast path drops the record; KF-G7N4PK: `hasCustomTag` + `seedRenderedAttrs` seed the record from the template when kerf creates a custom element — mount first render, morph insertion/replacement, `parseRowTemplate` rows — so its first re-render keeps reflected defaults). Replaces two duplicated copies
│       ├── syncFormProp.ts       ← KF-335 form-state property sync (checked/value/selected follow a MUTATED attribute; dirty-flag detachment fix) — called by morph.ts's morphAttributes and bindings.ts's setBoundAttr only at actual attribute mutation, so uncontrolled usage stays untouched; focused elements keep the in-progress edit
│       ├── parseTemplate.ts      ← KF-333 — static-parts state machine for `html\`\`` (text/tag/comment modes + quote state). Classifies each hole as text or complete-attribute-value; tag-name / attr-name / partial-value / in-comment holes THROW with actionable messages; records per-chunk tag-close offsets for bound-attr marker injection
│       └── url-screen.ts          ← KF-297 shared URL-attr screening (isDangerousUrlValue = isUrlAttrName(name) && isDangerousUrl(value) — split so jsx-runtime memoizes the per-name half, KF-VBQJAX; dangerousUrlWarning / reportDangerousUrl) used by BOTH jsx-runtime's renderAttr (static attrs) and bindings' setBoundAttr (bound attrs) — scheme-based: drops javascript:/vbscript: + script-executing data: subtypes (text/html, image/svg+xml, xml; inert media allowlisted; KF-KFGXA5: `isImageUrlSink` keeps image/svg+xml in `<img src>` and SVG `<image href>`, the callers passing the element tag — `renderAttrNamed`'s `tag`, the `html` hole's parsed `tag`, and the bound element's `localName`) on href/src/formaction/action/xlink:href/data(<object>); normalizes control-char/whitespace scheme obfuscation before matching; raw() opts out. KF-437: the `javascript:` no-op placeholders (`javascript:void(0)` / `void 0` / `;` / bare, per `INERT_JAVASCRIPT_URLS`) are allowlisted — the placeholder-link idiom, matched against the WHOLE normalized value so nothing can ride along. KF-340: reportDangerousUrl THROWS when the diagnostics are installed (the `devHooks.urlScreenThrow` slot), console.warns + drops when they are not (byte-identical) — the drop happens in both modes, only the reporting differs
├── tests/
│   ├── conventions.test.ts       ← KF-286 — API-surface + no-default-export + row-contract invariants (the in-suite complement to check-doc-api-coverage.mjs / check-feature-coverage.mjs); pins facts line coverage can't express
│   ├── setup-dev-hooks.ts        ← global Vitest setup that installs the dev-hook bundle for source-suite coverage
│   ├── setup-git-environment.ts  ← global Vitest setup (with a `ui/tests` twin) that strips the Git hook variables `tests/helpers/git-environment.ts` lists, so a fixture's git never targets the repository a pre-push hook runs in (KF-9XZ6XQ)
│   ├── helpers/
│   │   └── dev-shape.ts          ← test helpers for switching between installed diagnostics and the production-shaped empty hook registry
│   ├── unit/
│   │   ├── guidance-integrity.test.ts ← guard for tracked guidance snapshots and command wrapper.
│   │   ├── test-temp-root.test.ts ← fixture teardown after passing and failing tests.
│   │   ├── package-gates.test.ts ← package-gate selection and red-CI evidence logic.
│   │   ├── push-command.test.ts ← pre-connection push checks and exact-tree verification.
│   │   ├── setup.test.ts ← setup detection, plans, conflicts, and rollback.
│   │   ├── setup-declines.test.ts ← persisted value-proposal declines, adoption, managed upgrades, catalog generation, and workspace isolation.
│   │   ├── setup-read-errors.test.ts ← malformed and unreadable setup files report their own paths instead of being mistaken for absent files.
│   │   ├── machine-local-paths.test.ts ← policy scan rejects tracked developer-home and machine-temp paths.
│   │   ├── ticket-timing.test.ts ← phase-note parsing and active-time state transitions.
│   │   ├── ticket-timing-aggregate.test.ts ← cross-ticket process summaries.
│   │   ├── ticket-timing-check-pass.test.ts ← verified-tree skip and invalidation.
│   │   ├── ticket-timing-steps-ci.test.ts ← local step and CI timing plans.
│   │   ├── array-signal-api.test.ts ← standalone ArraySignal API, validation, reads, and reset/replace behavior
│   │   ├── array-signal-granular-updates.test.ts ← granular update/remove behavior and row reuse
│   │   ├── array-signal-inserts-and-moves.test.ts ← granular insertion, bulk insertion, and keyed movement
│   │   ├── array-signal-reactive-interactions.test.ts ← batching, signals, and multi-consumer reactivity
│   │   ├── array-signal-recovery.test.ts ← throwing renders, pre-mount mutations, and snapshot recovery
│   │   ├── array-signal-transition-matrix.test.ts ← adversarial multi-step reconciler-state transitions, including public count-drift recovery after granular row-render failure
│   │   ├── audit-array-and-focus.test.tsx ← coverage-gap regressions for array and focus behavior
│   │   ├── audit-reactivity.test.tsx ← coverage-gap regressions for reactive primitives
│   │   ├── audit-row-contract.test.tsx ← coverage-gap regressions for row structure and reconciliation contracts
│   │   ├── audit-transition-and-lifecycle.test.tsx ← coverage-gap regressions for transitions and lifecycle cleanup
│   │   ├── delegate.test.ts
│   │   ├── delegate-dispatch-snapshot.test.tsx ← KF-HK7WE8 adversarial matrix: delegate()/delegateCapture()/delegateActions() resolve matches against the dispatch-start DOM (same-position recycle, replace, keyed move, each() rows, capture/bubble, nested roots, removal, stopImmediatePropagation, re-dispatch, nested dispatch, mid-dispatch add/dispose)
│   │   ├── delegate-redispatch.test.tsx ← KF-50DWVS (jsdom — happy-dom never clears an event's stop flags): re-dispatching one Event object after a stopped dispatch resolves against the new dispatch's path (bubble / immediate / capture / non-kerf stop on another target, same target moved, same-path recycle, stopped nested dispatch, dispatching an event mid-dispatch throws)
│   │   ├── renderDocument.test.ts          ← renderDocument(): doctype prefix on SafeHtml + string + custom doctype
│   │   ├── actions.test.ts                 ← kerfjs/actions: action() AttrSpec + delegateActions dispatch/closest/direct/custom-attr/unknown-action/disposer/multi-event
│   │   ├── overlay-construction.test.ts ← transactional overlay construction: initialFocus selector validation + rollback of every throwing setup phase
│   │   ├── overlay-dialog-construction.internal.test.ts ← confirm/prompt/form/choice post-open wiring failures roll back (listeners, overlay, focus) and rethrow synchronously
│   │   ├── overlay-core.test.ts ← overlay wrapper, result, dismissal, focus trap, and lifecycle behavior
│   │   ├── overlay-initial-focus-deferred.test.ts ← initialFocus on a custom element that is not defined or rendered yet: the open succeeds, focus holds on the wrapper, then moves once it renders (not after close or a user focus move)
│   │   ├── overlay-stacking.test.ts ← KF-CW7GJ8 stacked-surface arbitration matrix: modal + tooltip (Escape / Tab / backdrop still reach the modal), modal + popover (Escape-dismissible popover first, one backdrop click closes one surface, a modal barrier above a popover), out-of-order closes, focus restore across a stack (never a detached node), and native <dialog> mixed with fallback surfaces
│   │   ├── overlay-modal-host.internal.test.ts ← KF-FBHQEP in-dialog host slot: on-demand slot for kerf's dialogs (display: contents, morph-skip + preserve, reused, survives the dialog content's re-render), tooltips too, app-owned opt-in (and a nested dialog's slot / an element without data-morph-skip is not used), explicit container wins without a lift, Escape closes the popover then the dialog, KF-QZ9SFG slot-hosted controls made explicit Tab stops (on open + before each Tab, authored tabindexes kept, non-slot surfaces untouched), KF-WZ9KQM a slot-hosted surface closes and leaves the stack when the slot leaves the document with its anchor moved out first (tooltip shows again on the next hover), no slot → lift + inert warning, KF-F52T5D a modal <dialog> in a shadow root (wa-dialog shape: slot created in the host light DOM, named slots, explicit container, closes with the shadow dialog, closed dialog / outside slot / anchor in a component shadow tree), and the nested-mount boundary (outer mount re-renders surrounds + bindings + each() list while a popover with its own bindings + list lives in the slot; a later mount over the dialog is not refused)
│   │   ├── overlay-modal-promotion.internal.test.ts ← KF-0V9RTE surfaces opened over a modal <dialog>: a tooltip / popover lifted into the top layer via the (stubbed) Popover API, a nested confirm() becoming its own <dialog>, app-owned dialogs detected through `:modal` (and an engine that throws on it), no lift with no dialog or after it closes, and the `hidden` / `inert` dev warnings (one-shot, silent in production shape). `.internal` because it imports the dev module's reset helper
│   │   ├── overlay-modal-rehost.internal.test.ts ← KF-FJ9VD8 surfaces already showing when kerf opens a modal <dialog>: a plain tooltip moves into the top layer, a re-hosted popover hides through the Popover API on close, an interactive one warns `inert`, an existing `[popover]` is hidden + re-shown (native tooltip, and a lifted tooltip under a lifted confirm()), no Popover API warns `hidden`, an open fallback modal is left beneath (and a tooltip in a dialog's host slot is re-hosted above a later confirm()); KF-AHY6H4 app-owned modal dialogs opened outside kerf: their `toggle` event re-hosts a plain tooltip / re-shows a native popover (inert warning), kerf's own dialogs + non-dialogs + closed / non-modal dialogs are ignored, the document capture listener exists only while a kerf surface is open, and an engine with no dialog `toggle` leaves the dialog unobserved (documented gap); KF-1FGTX1 a modal <dialog> in a shadow root (wa-dialog shape): lift on open, a nested shadow root, re-host on a shadow `toggle`, a slot-hosted surface left in place, shadow-root listeners refreshed per open and removed when the stack empties
│   │   ├── overlay-anchor-lifetime.test.ts ← KF-BAVCEV anchored surfaces never outlive their anchor: closing the modal that holds the anchor closes a popover (no onDismiss) and hides a tooltip, direct anchor removal closes a popover, a same-task move within the document keeps both open, a pending tooltip show for a removed anchor never appears, a re-inserted anchor shows again, and a closed popover ignores a later removal
│   │   ├── overlay-dialogs.test.ts ← confirm, prompt, form, choice, validation, custom-render contracts, and immediate required-marker rejection
│   │   ├── overlay-module-boundaries.internal.test.ts ← source-only public export identity plus static guards that focused dialog implementations import the internal core rather than the public barrel (excluded from dist-full, whose aliases intentionally expose public package modules only)
│   │   ├── overlay-native.test.ts ← native dialog/popover backing and graceful fallbacks
│   │   ├── overlay-anchored-exit.test.ts ← KF-KY39K1 exit motion on popover() / tooltip(): close() and outside dismissal play the forwarded exit, instant close, anchor removal + positioning rollback stay instant, tooltip hide → exit → re-show replaces the leaving node (never two), hide-delay re-entry keeps the node, disposer ends a running exit, failed show, reduced motion; host side (KF-XNEK58): a popover / tooltip / popover chain / host-slot overlay inside a closing modal leaves at its close() — exiting alongside an exiting host, instant with an instant or reduced-motion one — focus returns to the modal opener, and a pending tooltip show on an inert anchor never appears
│   │   ├── overlay-exit.test.ts ← exitClass / exitDuration transition matrix with stubbed getAnimations (KF-WAK1TW overlay exit motion): close-start state (result, focus, inert, class, stack), early-out vs cap, infinite/effect-less filtering, no-getAnimations fallback, exitDuration/exitClass alone, mount disposal, dismissal during exit, close twice, instant mid-exit/up front, open-another and reopen mid-exit, instant rollback, reduced motion, native <dialog>/[popover], bottom-sheet inset through the exit, each promise dialog
│   │   ├── overlay-bottom-sheet.test.ts ← presentation: 'bottom-sheet' (KF-1BVQ8H bottom-sheet promise dialogs): data-presentation hook on plain/native/non-modal hosts, a fake visualViewport driving --kerf-keyboard-inset through open/close/reopen, keyboard appearing/moving/hiding mid-dialog, pinch zoom, stacked sheets closed out of order, rollback after a throwing render or showModal(), and each promise dialog
│   │   ├── overlay-positioning.test.ts ← popover placement plus positionAnchored/autoReposition (incl. containing-block compensation)
│   │   ├── overlay-toast.test.ts ← toast stacking, replacement, timers, animation classes, and dismissal
│   │   ├── overlay-toast-modal.internal.test.ts ← KF-9NQ3Q6 toast region following the topmost modal <dialog> (host slot, manual popover, later-opened and stacked modals, return on close or last toast, app-placed region and container left alone, shadow-hosted dialog)
│   │   ├── overlay-tooltip.test.ts ← tooltip pointer/focus timing, independent mixed-modality presence, content, and teardown
│   │   ├── overlay-test-helpers.ts ← shared overlay DOM/setup helpers used by the focused overlay suites
│   │   ├── list-core.test.ts ← bindList keyed reconciliation, granular and snapshot render-failure recovery (KF-1267Y6), source updates, and core disposal
│   │   ├── list-transition-matrix.test.ts ← bindList adversarial empty/refill, granular↔snapshot, mixed-batch, measured same-frame, and node-identity transitions (KF-YVMSEK)
│   │   ├── bindlist-fuzz.test.ts ← KF-YVMSEK seeded differential fuzz of bindList snapshot, granular, virtualized, and recovery transitions; its model and generator live in `fuzz/bindlist.ts`
│   │   ├── list-element-mode.test.ts ← app-owned row elements, keyed reuse, update, and disposal
│   │   ├── list-measured-virtualization.test.ts ← measured heights, anchoring, and ResizeObserver integration
│   │   ├── list-virtualization.test.ts ← fixed and declared-height windowing with deterministic rAF scheduling; KF-7HV0MF pins rejected-key frame freeze and accepted measured-height baselines
│   │   ├── list-virtualization-options.test.ts ← minRows, content-visibility, container, resize, and disposal options
│   │   ├── mount-rendering.test.ts ← mount rendering, signal tracking, stateful attributes, and raw content
│   │   ├── static-subtree-morph.internal.test.ts ← KF-HA8R27 the change-scoped list-free morph — scoped cases (row flip keeps sibling identity, text climbs, root-level, table rows/cells, sensitive-ancestor climb over p/li/a/b/svg, comments/raw text/void/quotes/literal `<`, uppercase end tags, keyed children, scan-cache reuse, table-box root) and every decline (unmodelable markup, structural edits, root or path-tag disagreement, parser-repaired child, key/protection change), KF-D1C1ME's scoped morph of a path element it cannot descend (extra or missing children, a preserved child, skip markers, focus) checked against the full walk, plus mount()-level imperative-state, binding, and focused-input behavior, and KF-03KWNV keyed-`each()` renders (a change beside the list keeps row identity and sibling state, a change beside the rows descends through their holder without morphing it (KF-D1C1ME), empty → filled → emptied list transitions, a list appearing and leaving inside the changed subtree) KF-6YWB4V differential property test: across random edits the cached scan always equals a fresh `scanStatic(next)`.
│   │   ├── custom-element-owned-aria.test.ts ← custom elements keep self-set `role` / `aria-*` across morph + keyed-list fast path; template set/change still applies; bindings can still remove; plain elements unchanged; adversarial ownership transition walk
│   │   ├── custom-element-rendered-attrs.internal.test.ts ← custom elements keep attributes the template never rendered (reflected defaults); kerf-created hosts are seeded at first render / morph insertion / each() row parse, so no warm-up re-render is needed; template-dropped attrs still removed; fast-path/morph record transition walk; zero attribute churn on list-free re-renders from the first; plain elements unchanged
│   │   ├── custom-element-owned-aria.internal.test.ts ← helper-level `isUserAgentOwnedAttr()` cases (private helper, so excluded from the dist-full run)
│   │   ├── mount-focus-preservation.test.ts ← focused controls, selection ranges, contenteditable, and equal-node paths
│   │   ├── mount-lifecycle-and-skip.test.ts ← mount preconditions, disposal, and morph-skip lifecycle behavior
│   │   ├── mount-initial-render-rollback.test.tsx ← a throwing first render rolls mount() back: original error rethrown, wired global/row bindings + dev listener observer released, pre-mount children restored, same-element retry and unrelated mounts work
│   │   ├── mount-list-integration.test.ts ← mount integration with keyed lists and list transitions
│   │   ├── mount-list-bindings.internal.test.ts ← KF-VBQJAX — `bindListsFromMarkers` skips its whole-tree `kf-list:` comment walk only when the render has no lists and no bindings exist (direct tests with an unwalkable root), plus mount transitions list-free → list → list-free → refill. `*.internal.test.ts` so dist-full excludes it.
│   │   ├── bindings-text-and-attributes.test.ts ← global text/attribute bindings and boolean attributes
│   │   ├── bindings-mixed-content-and-rewire.test.ts ← mixed holes, surrounding morphs, and binding rewire
│   │   ├── bindings-list-rows.test.ts ← row-scoped bindings across snapshot and granular list paths
│   │   ├── bindings-security.test.ts ← bound attribute-name and dangerous-URL enforcement
│   │   ├── feature-coverage-gate.test.ts ← public-export feature completeness gate fixtures, including router-only exports and cross-surface deduplication
│   │   ├── bindings-staleness-and-lifecycle.test.ts ← stale-binding diagnostics and effect disposal
│   │   ├── edge-case-mount-and-delegate-lifecycle.test.tsx ← mount/delegate lifecycle adversarial cases
│   │   ├── edge-case-array-and-shape-transitions.test.tsx ← array and DOM-shape transition adversarial cases
│   │   ├── edge-case-focus-and-fast-paths.test.tsx ← focus and reconciler fast-path adversarial cases
│   │   ├── edge-case-jsx-and-nesting.test.tsx ← unusual JSX children and nesting boundaries
│   │   ├── escapeHtml.internal.test.ts ← KF-JPP0Z5 — `escapeHtml` / `escapeAttr` no-op fast path (value with nothing to escape returned unchanged) and every special character escaped alone or mixed. `.internal.test.ts` so dist-full excludes it.
│   │   ├── edge-case-reconciliation.test.tsx ← keyed reconciliation, markers, and orphan recovery
│   │   ├── edge-case-remount-recovery.test.tsx ← remount and recovery transitions
│   │   ├── edge-case-events-and-reactivity.test.tsx ← event and reactive-graph edge cases
│   │   ├── edge-case-stress-and-reactivity.test.tsx ← stress-sized lists and reactive update sequences
│   │   ├── router.test.ts                  ← kerfjs/router (KF-532): matching (static/:param/*rest/bare-*/catch-all, in order), initial-location read, decode + query parse, navigate push vs replace, popstate sync, unmatched→outlet null; OUTLET keyed-morph (renders matched component, data-key=pattern; cross-route swaps the wrapper element wholesale, same-route param change preserves the SAME element in place); match()/activeClass reactive (exact '/', prefix nested), equivalence with the legacy literal-prefix rule over generated paths/patterns (held and bound, hash mode for `//`), O(changed links) per navigation at 500 links; link interception (intercepts same-origin left-click; falls through for modifier/target/download/rel=external/data-router-ignore/cross-origin; interceptLinks:false; target=_self intercepted; pre-defaultPrevented left alone) w/ a post-router preventDefault guard to stop happy-dom navigating; hash mode (read/write after #, in-app #/ links, query); base (strip+prepend, out-of-base ignored, base root→'/', base:'/'); back/forward; dispose removes popstate listener (idempotent)
│   │   ├── attach.test.ts                  ← kerfjs/attach: setup runs immediately; connected direct/ancestor removal; initially-disconnected → unrelated mutation → light-DOM or direct shadow-root connection → direct/ancestor removal; never-connected → explicit disposal only; same-batch insertion/removal; document↔shadow-root tracking including shadow-host removal; disposer sync/idempotent; no-teardown setup
│   │   ├── remount.test.ts                 ← kerfjs/remount: remountOn renders once + leaves an unchanged-key subtree (DOM identity) alone (fine-grained content updates still apply), replaces wholesale on key change (fresh node, old disconnected), thunk key combining signals, thunk-value-stays-equal → no remount, fresh subtree stays live, disposer tears down + stops watching and repeated disposal preserves later external content, reentrant disposal from cleanup/render/onMount; onMount hook (fires after each (re)mount with the live subtree, cleanup before next remount + on dispose, no-cleanup ok)
│   │   ├── timing.test.ts                  ← kerfjs/timing: debounce (trailing/burst-collapse/cancel/flush + no-op arms), throttle (leading+trailing/no-trailing/rate-hold/cancel-idle/flush + cancel from leading/trailing callbacks), debouncedSignal (initial value/trails/burst-settle/composes-with-effect/dispose)
│   │   ├── async.test.ts                   ← kerfjs/async: resource idle/running/completed/failed, stale-guard (success + failure), never-rejects, keep-prev-data, reset invalidation, opt-in progress + stale-report, tracking-read reactivity, run(input,fetcher) input threading (through to failed, latest-wins, no-input clears it, undefined vs no-arg, reset clears); cacheKey per-key cache (instant paint on return, clears for never-loaded key, no-input form doesn't cache, reset clears cache) + revision (starts 0, first load, Object.is dedup, custom equals dedup) + cache read surface (cached/cachedKeys expose, clearCache(key) evicts one + doesn't touch value, clearCache() all, evicted key no instant paint, no-cacheKey empty)
│   │   ├── selector.test.ts                ← selector(): only the previous/next keys notify (O(1) at N=10k), same-key no-op, pre-selected late key, batched A→B→C, remove/clear/re-add, entry + source-subscription release, held unwatched signals stay current, held-after-unbind + rebind O(1), two signals per key, SameValueZero keys
│   │   ├── set-selector.test.ts            ← setSelector(): add/remove notify only those keys, whole-set replace, same-members new Set flips nothing, empty→refill, batched first-vs-last diff, released keys and source subscription, held unwatched membership stays current, Set.has keys
│   │   ├── scope.test.ts                   ← kerfjs/scope: disposeScope keyed/accumulate + add/mount/effect/delegate register + dispose best-effort/idempotent/fresh-after; disposeSubtree root+descendants; observeRemovals auto-dispose/disconnect/non-element + same-root move/reorder preservation
│   │   ├── attr.test.ts
│   │   ├── dev-delegate-warn.internal.test.ts ← KF-238 — opt-in `KERF_DEV_WARN_DELEGATE_IN_EFFECT=1` dev-mode warning when `delegate()` / `delegateCapture()` is called inside an `effect()` body; covers depth tracking, throw-still-decrements, warning-switch off, production-shape hook absence, nested effects, one-shot dedup. `.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-each-warn.internal.test.ts ← opt-in `KERF_DEV_WARN_EACH_IN_MORPH_SKIP=1` (each() inside data-morph-skip) and `KERF_DEV_WARN_DUPLICATE_EACH_KEYS=1` (duplicate cacheKey values) warnings; covers warning switches, dedup, and production-shape hook absence.
│   │   ├── dev-list-rebind-warn.internal.test.ts ← KF-379 — opt-in `KERF_DEV_WARN_LIST_REBIND=1` rebuilt-container warning: default-off, fires-once-through-mount (ancestor tag swap → self-heal), per-list-id dedup across a swap-back, production-shape hook absence, direct-call dedup. `*.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-list-index-warn.internal.test.tsx ← KF-421 — opt-in `KERF_DEV_WARN_STALE_INDEX=1` stale-index warning: default-off; snapshot reorder + granular head-insert + granular move all warn; tail append/remove don't (no shift); arity gate (index-free render never warns); per-list-id dedup; production-shape hook absence; direct-call dedup. `*.internal.test.tsx` so dist-full excludes it.
│   │   ├── dev-binding-warn.internal.test.ts ← KF-338 — opt-in `KERF_DEV_WARN_STALE_BINDING=1` dev-mode warning when a fine-grained binding switches signal instance on the byte-equal-surrounds fast path; covers attr + text holes, same-instance no-warn, warning-switch off, production-shape hook absence, per-hole one-shot dedup, and wiring-path retention across a surrounds-changed render. `.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-listener-warn.internal.test.ts ← KF-174 — opt-in `KERF_DEV_WARN_REBUILT_LISTENERS=1` dev-mode MutationObserver-based warning when a node carrying an imperative `addEventListener` listener is removed/rebuilt by the morph; covers warning-switch off/on, production-shape hook absence, per-`mount()` dedup (two mounts each warn once), the descendant walk, and the `dev-row-key-warn.ts` `maybeWarnMissingRowKey` branches. `*.internal.test.ts` so dist-full excludes it (it reads the internal `devHooks` registry, which is not in the public dist barrel).; KF-J31B0Q overlay host slot boundary (a slot-hosted popover closing, the enclosing mount removing a slot, and a rebuild inside the surface reported once by its own mount; a mount rooted on a slot and removals outside a slot still warn)
│   │   ├── dev-store-warn.internal.test.ts ← KF-212 — opt-in `KERF_DEV_WARN_NARROW_SET=1` dev-mode warning when `defineStore.set(next)` has any key from the current state missing in `next`; covers opt-out (env var unset / =0 / production shape with the hooks uninstalled), opt-in (warns once, names missing keys), late hook installation after store creation, per-store dedup, same-count-different-keys, array-skip, null-skip, primitive-skip, the `_resetWarnContext` test helper, and that NODE_ENV is not consulted (installed hooks warn under `NODE_ENV=production`). `*.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-signal.internal.test.ts ← KF-431 — the untracked-signal COVERAGE BOUNDARY notice: names the boundary + the fix, one-shot, test reset re-arms. Also asserts `Signal.prototype.value` is non-configurable — the constraint that makes retro-fitting existing signals impossible; if signals-core ever relaxes it, this test fails and the better fix (patch the setter once for every instance) becomes available. `*.internal.test.ts` so dist-full excludes it.
│   ├── dev-hooks.internal.test.ts ← the dev-hook registry: the full bundle installs on `kerfjs/dev` import, `clearDevHooks()` empties every slot, `installDevHooks()` merges rather than replaces, and the PRODUCTION SHAPE (nothing installed) hands back a raw store snapshot, warns-and-drops a dangerous URL instead of throwing, and stays production-shaped even under `NODE_ENV=development` + a `globalThis.KERF_DEV=true` that nothing reads any more. `*.internal.test.ts` so dist-full excludes it.
│   ├── dev-warn-config.internal.test.ts ← KF-434 — `enableWarnings()`: switches a warning on with no env var, leaves unnamed ones alone, explicit `false` beats a set env var, unknown/undefined keys are ignored, the `invariants: 'throw'` mode, the one-shot untracked-signal coverage notice, `devFlag()` precedence, and the REGRESSION GUARD — a realm with `globalThis.process` deleted (a browser) still warns through the API and provably cannot through the env var. `*.internal.test.ts` so dist-full excludes it.
│   │   ├── bindings.internal.test.ts ← KF-347 direct coverage of carryOrRewireRowBindings' argument-shape matrix (both-undefined carry, defensive undefined arms, exact carry-through of the disposer array). `*.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-rerender-warn.internal.test.ts ← KF-345 — opt-in `KERF_DEV_WARN_VALUE_ONLY_RERENDER=1` value-only re-render warning: gate matrix (default-off, env-var-on, production shape), end-to-end mount wiring (text/attr/boolean-attr value changes warn; structural + mixed changes stay silent), per-mount one-shot dedup, independent mounts, and the `_isValueOnlyDiff` branch matrix. `*.internal.test.ts` so dist-full excludes it.
│   │   ├── dev-readonly.internal.test.ts ← KF-341 dev deep read-only guard helpers: `devReadonlyProxy` wraps null-proto/nested objects + is idempotent/identity-stable; `toRaw` passes primitives/exotics through, unwraps a proxy to its raw, and deep-unwraps a spread-built object preserving structural sharing. `*.internal.test.ts` so dist-full excludes it.
│   │   ├── demo-configs.test.ts ← guards the animated demo-capture configs + committed SVGs under site/scripts/demo-captures/ + site/public/demos/: every frame must use an explicit `cut` or `magic-move` transition (never domotion's silent crossfade default — the full-screen flash), every committed SVG must keep `step-end` on its fv-N opacity tracks (no last-frame fade-out; domotion ≥ 0.18.0 emits `step-end` natively through SVGO, so the old fix-cut-timing post-pass is gone), and — KF-330 follow-up: a config shipped without running its capture 404'd on the site — every config's `output` SVG must be committed, every committed SVG must have a config (no orphans), and every `/demos/*.svg` reference in site/src must resolve to a committed file
│   │   ├── site-config.test.ts ← guards the dependency-free redirect contract and its Astro wiring, including a clean-environment import regression with no site/node_modules
│   │   ├── site-build-output.test.ts ← exercises the PR site's captured-output gate through its real stdin/exit-code CLI boundary, proving clean or unrelated-warning builds pass while static routes, dynamic SSR routes, and Astro's future-hard-error collision warning fail
│   │   ├── release-package.test.ts ← packs all four packages at a synthetic beta version and inspects the tarballs for synchronized manifests, core AI metadata, plugin-reported version, scaffold/UI prerelease-compatible Kerf ranges, and UI AI signature versions; also guards that preparation/packing precede the OIDC jobs, which only download and publish tarballs
│   │   ├── release-changelog.test.ts ← keeps the full Unreleased history in a stable entry, merges distinct notes, and exercises the release.sh changelog writer through its CLI
│   │   ├── release-common.test.ts ← release helper preflight, note preservation, beta series, and gitgist fallback in disposable repositories
│   │   ├── release-order.test.ts ← the core-first publish gate: `waitForCoreRelease` returns once kerfjs@<version> is on npm, keeps polling past a successful core run until the registry shows it, fails fast on a failed core run, and times out; each dependent release workflow's `npm-publish` needs the tokenless `wait-for-core` job and the core `release.yml` has none
│   │   ├── release-beta-plan.test.ts ← beta target matrix: follows the highest active prerelease line, rejects stale lines below the stable fallback, increments the maximum beta across gaps, and preserves explicit version overrides
│   │   ├── spawn-test-budgets.test.ts ← guard: every test file that imports `child_process` declares an explicit vitest timeout, so process-spawning suites cannot flake the loaded pre-push gate on the 5s default
│   │   ├── workflow-actions.test.ts ← inventories every SHA-pinned GitHub Action used by the workflows, requires exact release comments, rejects unknown actions, and prevents deprecated action runtimes from returning unnoticed
│   │   ├── dist-full-config.test.ts ← KF-344 — unit-tests the `srcToDistPlugin` resolver from `vitest.config.dist-full.ts`: pins that a top-level `src/utils/*` (plus bare `utils` and nested `.../utils/*`) import throws the loud "refused to remap private helper" error, and that non-source imports pass through. Guards against the regressed `.includes('/utils/')` check that never matched the leading-slash-free, `src/`-relative `moduleName`.
│   │   ├── diagnostic-error-audit.test.tsx ← KF-169 — one test per Hard Rule pinning the runtime behavior callers see on violation (introduced when the `/ai-evidence/diagnostics/` page existed; that page was removed in KF-211 but the runtime contract these tests pin still matters as a UX gate)
│   │   ├── form-state-sync.internal.test.ts ← KF-335 direct unit tests for the private syncFormProp helper (internal → excluded from dist-full)
│   │   ├── list-render-state.internal.test.ts ← KF-336 direct coverage of the reified dispatch state machine's transition table, including count-drift, plus the pure granular stale-index and cache-key-drift stages extracted from `eachGranular`
│   │   ├── form-state-sync.test.ts ← KF-335 public-surface coverage for the morph/binding form-prop sync call sites (diverged-property simulation; the truthful dirty-flag behavior is browser-tested)
│   │   ├── morph.internal.test.ts
│   │   ├── doc-contract-coverage.test.tsx  ← KF-104 — comprehensive contract suite covering every doc-asserted behavior
│   │   ├── each.test.ts
│   │   ├── html.test.ts ← KF-333 — `kerfjs/html` tagged template: JSX semantic parity (text + attr holes), hole-contract errors, fine-grained signal bindings under mount, each() composition (snapshot + granular), SSR snapshots, parse cache
│   │   ├── item-version.internal.test.ts ← KF-447 — the `anyVersioned` latch in `src/item-version.ts`: a two-state machine whose states are distinguishable only by a SEQUENCE (from a clean state both answer 0), so a primitive bump must not arm it and the first object bump must. Fresh module instance per test, since the latch never resets
│   │   ├── jsx-attr-names.test.tsx ← KF-436 — pins the HTML attribute name every camelCase JSX attribute reaches (aliased, or via the parser's lowercasing), reading the keys straight out of `src/jsx-types.ts` so a newly typed attribute cannot join without stating what it renders as. Guards the class of bug where `defaultSelected` rendered `defaultselected`
│   │   ├── list-reconcile-focus.internal.test.ts ← KF-2TNZPJ — direct regression coverage for restoring a selection even while focus remains, exact contenteditable boundary nodes/offsets after engine retargeting, and the disconnected-element guard
│   │   ├── moveNode.internal.test.ts ← KF-518 — the private `moveNode` helper: the `insertBefore` fallback (happy-dom has no moveBefore), the `moveBefore` path via a spec-faithful stub (asserts moveBefore called, insertBefore not), and the isConnected guard keeping a fresh/detached node on insertBefore even when moveBefore exists; KF-497T4B closed-`<details>` routing to insertBefore with focus put back
│   │   ├── jsx-runtime.test.ts
│   │   ├── jsx-types.test.tsx ← compile-time `@ts-expect-error` contracts for the intrinsic-element table (unknown tags/attrs, wrong-shaped values, declaration merging) plus the enumerated-vs-boolean rule (KF-436/KF-438/KF-440): `draggable`/`spellCheck`/`contentEditable`/`writingsuggestions`/`translate`/`autocorrect` reject booleans, `hidden`/`autofocus`/`popover` stay boolean-capable, `<select value>`/`<textarea value>`/`<style scoped>` are gone, and the modern-global + per-element additions (inert, popover, microdata, invoker commands, dirname, ismap, link preload group, meta property) render their real names
│   │   ├── kf102-each-after-transition.test.tsx ← KF-102 round 2 — each() reconcile after sibling-introduction transitions
│   │   ├── kf377-conditional-sibling-before-each.test.tsx ← KF-377 — removing a conditional sibling before a keyed list must not empty it: morph positional-lookahead preservation (direct/nested shapes, '' + null branches, trailing conditional, arraySignal granular-after-toggle) + the stale-binding self-heal on a container rebuild
│   │   ├── morph-preserve-owned-rows.test.tsx ← consumer-preserved nodes interleaved with owned rows, including atomic row-region and same-level preservation boundaries
│   │   ├── kf418-same-ref-update.test.tsx ← KF-418 — a same-ref arraySignal.update() (mutate + return the same object) re-renders the row in every consumer: a second list over the same signal, a plain-array filter() view, a second mount(), and the same list when the render routes to snapshot (batched with a cacheKey drift or replace()). Controls: single-list + repeated updates (KF-414 preserved), immutable updates unaffected, an unchanged row keeps its node.
│   │   ├── kf417-mathml-row-namespace.test.ts ← KF-417 (jsdom env — happy-dom can't namespace MathML) — each() rows under a `<math>` parent keep the MathML namespace on every post-first-render parse (granular insert, snapshot rebuild), not just first paint. The KF-389 SVG fix generalized to MathML: `parseRowTemplate` wraps rows for a MathML parent in `<math>…</math>`. Asserts SVG rows unregressed. Real-browser confirmation in tests/browser/svg-mathml.spec.ts.
│   │   ├── kf420-integration-point-rows.test.ts ← KF-420 (jsdom env) — HTML each() rows parented at a foreign-content HTML integration point (SVG `desc`/`title`, MathML `mi`/`mo`/`mn`/`ms`/`mtext`) stay HTML on re-parse instead of being wrapped: breakout rows (`div`/`span`) no longer throw a bogus row-contract error, non-breakout rows (`abbr`) stay XHTML. Plus: a real breakout row under a genuinely-wrapping parent throws a TRUTHFUL count (`rowContractError` parses with the parent), and `foreignObject`/`<math>`/`<svg>` parents are unregressed.
│   │   ├── kf389-svg-row-namespace.test.tsx ← KF-389 — each() rows inside an <svg> root keep the SVG namespace on EVERY parse (granular single + bulk insert, snapshot append, structural replaceChild, nested SVG), with the <foreignObject>-children-are-HTML carve-out and an HTML control; plus the row contract firing on both the first-render and granular parse paths.
│   │   ├── kf392-list-key.test.tsx ← KF-392 — each({ key }) stable list identity: identity+focus across a sibling toggle both directions, an UNKEYED control proving the key does the work, keying the conditional list stabilizing its unkeyed sibling, the same-arraySignal hole closed, granular fast path retained, duplicate-key throw, per-render (not once-ever) key scope, and both legacy + options cacheKey forms.
│   │   ├── dev-list-key-warn.internal.test.tsx ← KF-392 — the always-on-when-installed identity-shift warning: fires on a real shift, one-shot per list, silent for keyed lists and ordinary renders, and unreachable in the production shape with hooks uninstalled.
│   │   ├── each-options-adversarial.test.tsx ← each() options, stable keys, validation, SSR/html, and recovery edges
│   │   ├── list-identity-warning.test.tsx ← real-shift-only warning predicate and per-mount deduplication
│   │   ├── list-row-namespace-contract.test.tsx ← namespace-aware SVG row validation
│   │   ├── list-row-region-boundaries.test.tsx ← keyed, adjacent, and empty list-region boundaries
│   │   ├── list-textarea-sync.test.tsx ← textarea property synchronization through list fast paths
│   │   ├── morph-focus-edges.test.tsx ← whole-morph focus capture/restore edge cases
│   │   ├── kf391-table-row-structure.test.tsx ← KF-391 — row markup the HTML parser RESTRUCTURES (each() of <tr> directly under <table>, where an implicit tbody wraps the run) now throws a row-structure error naming both tags instead of misbinding + duplicating rows; the supported explicit-<tbody> shape is pinned alongside, including that it does NOT fire the missing-row-key warning.
│   │   ├── kf388-list-identity.test.tsx ← KF-388 — a queued arraySignal patch never reaches another list's binding when a conditional each() shifts call-order ids: insert/update/remove/move flavors, both toggle directions, repeated toggles, and proof the ordinary granular fast path is untouched.
│   │   ├── morph-binding-interactions.test.tsx ← surrounds morphs crossed with global fine-grained bindings
│   │   ├── row-binding-surrounds.test.tsx ← owned-row bindings crossed with conditional surrounds; plus (KF-5S9XPH) global attr/text holes before, after, and around keyed rows stay live across surrounds-changed renders, and an overlay host slot's identically numbered markers are never taken for the outer mount's, with and without rows
│   │   ├── render-transition-matrix.test.tsx ← long morph/granular/snapshot/empty transition walks
│   │   ├── morph-owned-row-interactions.test.tsx ← positional shifts, self-heal, marker movement, and owned rows
│   │   ├── kf387-html-seam.test.tsx ← KF-387 — the `html` tagged template × morph × bindings × owned-row seam: replays every KF-374/KF-377/KF-381/KF-382 bug shape through `html` templates only (round-trip, both toggle directions) to pin the "identical runtime paths" claim structurally. Load-bearing verified against pre-KF-377 and pre-KF-382 code. Analysis: docs/ai/test-gap-analysis-kf387.md
│   │   ├── delegate-morph-interaction.test.tsx ← delegated events across morph replacement and movement
│   │   ├── binding-morph-skip-interaction.test.tsx ← bindings across morph-skip and changed-surrounds rewires
│   │   ├── list-form-state-interaction.test.tsx ← form-state synchronization crossed with list reconciliation
│   │   ├── list-svg-interaction.test.tsx ← SVG namespace behavior across static and list reconciliation
│   │   ├── list-identity-shift.test.tsx ← list identity across varying each() call counts
│   │   ├── list-table-parsing.test.tsx ← supported tbody rows and actionable implicit-tbody rejection
│   │   ├── list-row-region-boundaries.test.tsx ← keyed row-region movement and adjacent-list isolation
│   │   ├── audit-array-and-focus.test.tsx ← array/focus audit gaps grouped by behavior
│   │   ├── audit-reactivity.test.tsx ← reactive primitive audit gaps
│   │   ├── audit-row-contract.test.tsx ← row-contract audit gaps
│   │   ├── audit-transition-and-lifecycle.test.tsx ← transition/lifecycle audit gaps
│   │   ├── list-reconcile-inplace.test.ts ← snapshot in-place content-update fast path: same-refs-in-order updates morph in place (node identity preserved, no parse) vs replaceChild on tag change; bail cases (length change, reorder, empty/clear, moved+changed) and the row-contract throw
│   │   ├── list-reconcile-fast-paths.test.ts ← KF-198 + KF-206 — attribute-only + text-content-only fast paths in the granular update path; firing/bailing cases and parse-count assertions (public-API tests via mount/arraySignal)
│   │   ├── list-reconcile-fast-paths.internal.test.ts ← direct-function bail-branch coverage for the same fast paths; calls the non-public helpers with crafted HTML; `.internal.test.ts` so dist-full excludes it
│   │   ├── dev-selector-fanout-warn.internal.test.ts ← KF-AJ4KG6 — selector fan-out warning: warns after 3 equality fan-out windows (message names selector()/setSelector(), the write stack, the off switch); silent for a broad update, <200 evaluations, a two-signal window (skipped without resetting the streak), switched off (computeds unwrapped), and graphs created before the switch; `batch()` attribution; same-signal double write is one window; a broad window resets the streak; one-shot per signal; DevSignal serves the untracked warning only under its own switch; the `computed()` wrapper keeps `this` and forwards `watched`/`unwatched`.
│   │   ├── dev-parser-repair-warn.internal.test.tsx ← KF-405 — pins BOTH halves: that the parser repair really happens (exact `innerHTML` after mount: empty `<p>` + hoisted siblings) and that it does NOT break reconcile (a list inside the repaired `<p>` still takes pushes; a conditional still toggles) — which is why the warning is advisory, not an error. Plus the `findParagraphRepair` truth table (block child, nested `<p>`, table, phrasing-only, properly-closed `<p>` followed by a block, empty) and the mode matrix (unset, warn, one-shot across mounts, production off).
│   │   ├── dev-invariants.internal.test.ts ← KF-400 — the opt-in structural invariant checks (`KERF_DEV_INVARIANTS=1` warn / `=throw` throw). Each case corrupts a binding the way a real defect did — marker gone from the root, id carried by a different marker node, rows detached / attached elsewhere / out of order / crossing their own marker, a row claimed by two bindings, two lists' regions overlapping in one parent, and (KF-416) a binding holding fewer/more rows than its source (count-exempt when a list is absent from the expected-count map) — and asserts the checker names it; plus the mode matrix (unset, unrecognized value, warn, throw, production off). kerf's own suites run it in throw mode via `vitest.config*.ts`.
│   │   ├── kf411-container-rebuild-granular.test.tsx ← KF-411 — a granular arraySignal patch batched with a container REBUILD (ancestor tag swap, or a same-tag sibling appearing) no longer blanks the list. each() emits a granular segment (items:[]) trusting the binding, but the morph self-heals the rebuilt binding to empty, so the reconcile would snapshot to zero; mount() now detects the rebuild (RenderContext.rebuiltLists) and re-renders the affected list onto the snapshot path. Covers tag-swap+remove, banner+remove, rebuild+insert+update, the no-spurious-rerender empty case, and the plain-array control.
│   │   ├── kf412-protection-pairing.test.tsx ← KF-412/413 — the positional diff refuses to repurpose a live node marked data-morph-skip / data-morph-skip-children / data-morph-preserve as a stand-in for an unrelated template element (generalizes the KF-408 skip gate into `protectionTag`). Covers a hydrated skip-children slot keeping identity+subtree, an injected preserve node surviving a conditional reappearing at its position (content+attr intact), the step-2.5 lookahead not hunting a protected node, a keyed protected node still morphing in place, and the plain skip case unregressed.
│   │   ├── kf414-granular-memo-sync.test.tsx ← KF-414 — the granular path writes fresh row HTML into ctx.caches too, so a same-ref arraySignal.update() is not reverted by a later snapshot-routed render. Covers same-ref + immutable update, granular insert survival, and cacheKey-driven updates undisturbed.
│   │   ├── kf410-adjacent-list-markers.test.tsx ← KF-410 — a kerf MARKER comment (`kf-list:`/`kfb:`/`kfbr:`) pairs only with the IDENTICAL marker, never a different one of the same kind. An empty keyed conditional list shown in the same batch as an insert into a sibling list put two `kf-list:` markers adjacent; the morph overwrote the sibling marker's id (`morphNode` does `from.data = to.data`), so the sibling's binding lost its own marker and its whole row region emptied. Covers both toggle directions, the reappearing empty list then taking rows, and that an ordinary consumer comment still morphs positionally.
│   │   ├── kf408-keyed-template-pairing.test.tsx ← KF-407/408/409 — the morph's positional pairing must not repurpose a node that is something else. It only required the LIVE node to be unkeyed, so a reappearing conditional element could be paired with any same-tag neighbour — and then each rule that protects a node's contents kept the WRONG contents alive in the repurposed host: `data-morph-skip` swallowed the element and duplicated the widget (a second live library instance), `data-morph-preserve` left its child under a foreign host, a binding marker's inserted text node leaked a bound hole's text. Three symmetries now gate it — key, `data-morph-skip`, and marker kind (`kf-list:` vs `kfb:`/`kfbr:`) — the last two needing nothing from the author, so the unkeyed variants are covered too. Also pins the two behaviors the fix must not disturb: the unkeyed positional lookahead and keyed reorder.
│   │   ├── kf403-list-identity-shift.test.tsx ← KF-403 — an identity shift (an unkeyed list's call-order id taken over by a different list) costs a REBUILD, never correctness. Two structures were being read as the arriving list's own: the per-item HTML memo (two lists over one source hit it identically, so the wrong row markup was emitted — invisible to the source guard, since a shared source is identical by construction) and the live `ListBinding` (reused whenever *a* marker with that id was in the tree rather than the same marker NODE, so rows landed in the previous occupant's container). Covers both toggle directions, repeated toggles, a shift batched with a source mutation, keyed lists being untouched by the reset, and that a steady-state render still runs exactly one pass.
│   │   ├── kf402-list-end-anchor.test.tsx ← KF-402 / KF-404 — a list's end anchor is the node right after its last row, of ANY node type. `endAnchor()` used `nextElementSibling`, which walked past the two things most likely to sit there: static content after the list (so an inserted row jumped a trailing footer) and the next sibling list's `kf-list` marker (so rows crossed into the neighboring list's region, and two lists that both started empty rendered in REVERSED order). Covers both reconcile paths, text + element siblings, siblings before and after the list, marker/row adjacency across a re-render, and three interleaved sibling lists. Found by the fuzz harness's differential invariant.
│   │   ├── reconciler-fuzz.test.ts ← KF-399 — property-based (fuzz) testing of the whole render pipeline, the answer to "the hand-directed sweeps are steered by the same priors that wrote the code". Generates random-but-valid trees (nested elements, keyed/unkeyed lists, conditionals wrapping and preceding lists, two lists over one source, global + row-scope holes, `<svg>` subtrees, `data-morph-skip` islands) and walks them through random mutation sequences, checking invariants after EVERY step; shrinks a failure to a minimal paste-ready case. Three sweeps: list trees, list-free trees with plain reads, and (KF-03KWNV) list trees with plain reads so the surrounds change beside live rows. Strongest invariant is differential: incremental reconcile must equal a from-scratch render of the same state. Hand-rolled rather than `fast-check` (a generic library's arbitraries + shrinker would both have to be replaced anyway; see the file header). Found and retired six defects on its first day: KF-402 (sibling lists render in the wrong order), KF-404 (a row jumps a trailing static sibling), KF-403 (an identity shift renders another list's rows), and — once soaked alongside the KF-400 invariant checks — KF-407/408/409 (a keyed template element positionally repurposing an unkeyed neighbour). Runs with NO quarantine today; every generated case is expected to hold. When a future defect isn't fixed in the same change, re-introduce the pattern: scope entries by the shape of the case, pin a reproduction that must keep failing, budget the excused fraction. Knobs: `KERF_FUZZ_RUNS`, `KERF_FUZZ_SEED`, `KERF_FUZZ_DIFF=0`. Long soaks go through `scripts/fuzz-soak.mjs` (`npm run fuzz:soak`), which windows seeds across FRESH PROCESSES: one process caps out at 6–15k cases because happy-dom retains detached DOM trees (~1.5 MB per mount cycle, measured with no kerf involved; kerf's own mount/dispose is leak-free over 22k cycles).
│   │   ├── fuzz/                            ← harness modules for reconciler-fuzz.test.ts (not tests themselves): `rng.ts` seeded xorshift32; `model.ts` JSON-serializable TreeSpec + generator + live-signal World + renderer + liveness; `mutations.ts` the mutation alphabet, driving granular and plain sources through one vocabulary so a path difference is observable (including a same-reference `arraySignal.update()` and an external `selected` change that flips `select` lists' `each()` `cacheKey`); `invariants.ts` the checks + structural snapshot + differential oracle; `harness.ts` runCase, the class-preserving shrinker, and repro formatting
│   │   ├── mount.test.ts
│   │   ├── git-environment.test.ts          ← KF-9XZ6XQ — test processes carry no Git hook variable (`GIT_DIR`, …), a fixture `git init` beside a linked worktree's `GIT_DIR` leaves the real repository non-bare, and every Vitest config whose suites spawn git loads `setup-git-environment.ts`
│   │   ├── dependency-contract.test.ts      ← pins the runtime (`@preact/signals-core`) and setup-CLI (`minimatch`, `yaml`) dependency allowlists against package.json and real imports
│   │   ├── no-stale-deps.test.ts            ← guards against accidentally re-introducing morphdom or removed deps
│   │   ├── reactive.test.ts
│   │   ├── segment.internal.test.ts
│   │   ├── store.test.ts
│   │   ├── toElement.test.ts
│   │   └── url-screen-corpus.internal.test.ts ← KF-437 — the dangerous-URL screen's two corpora (must-block AND must-pass) exercised against every screened attribute. The must-pass list is the standing guard against a FALSE POSITIVE, which a suite that only tests attacks is structurally blind to — that is the gap `javascript:void(0)` fell into
│   ├── integration/
│   │   ├── guidance-integrity.test.ts ← command-wrapper behavior against repository guidance.
│   │   ├── setup-downstream.test.ts ← packed setup against a downstream consumer.
│   │   ├── ticket-timing.test.ts ← timing CLI successful and failing command flows.
│   │   ├── ticket-timing-steps-ci.test.ts ← real step runner and CI import flow.
│   │   ├── release-stable.test.ts ← guarded real-CLI stable dry runs: strict argument validation, no release mutations, preserved saved progress, and unchanged interactive stable/beta resume decisions
│   │   ├── release-beta-auto.test.ts ← runs the release helper end to end in a temporary git repository and proves stable 4.4.1 plus v5.0.0-beta.23 selects v5.0.0-beta.24
│   │   ├── dev-row-key-warning.internal.test.ts ← full-pipeline missing-row-key warning wiring across initial, snapshot, granular, and in-place reconciliation; source-only because it installs internal dev hooks directly
│   │   ├── full-pipeline.test.ts ← end-to-end cart UI exercising every primitive
│   │   ├── actions.test.ts       ← kerfjs/actions through the pipeline: delegateActions handlers keep firing across mount() re-renders (morph)
│   │   ├── overlay.test.ts       ← kerfjs/overlay through the pipeline: a confirm() resolution drives a signal-backed mount() region; a delegated prompt() string and a form() record each drive a mount() region; reactive overlay content updates while open
│   │   ├── scope.test.ts         ← kerfjs/scope append-heavy feed: observeRemovals preserves moved cards' reactive scopes, then auto-disposes them after permanent removal; surviving cards keep updating
│   │   ├── attach.test.ts        ← kerfjs/attach through the pipeline: a widget bound to a data-morph-skip host tears down when a mount() reconcile removes the node (keyed swap), via the MutationObserver
│   │   ├── remount.test.ts       ← kerfjs/remount through the pipeline: remountOn replaces a library-owned (data-morph-skip) subtree on key change, dropping the old imperative DOM (marker property + injected canvas) so the consumer re-inits on the fresh node; onMount binds attach() and its returned disposer tears the old widget down synchronously before the next mount (setup:a→teardown:a→setup:b→teardown:b); repeated disposal does not tear down twice or remove external content installed after the first dispose
│   │   ├── timing.test.ts        ← kerfjs/timing through the pipeline: a debouncedSignal drives a mount() region that repaints only after typing settles (one repaint per burst); debounce() coalesces a burst of imperative saves
│   │   ├── async.test.ts         ← kerfjs/async through the pipeline: a resource's status drives a mount() region idle→loading→data, plus an inline error keyed by the FAILED run's value.input.fileId (the Glassbox diff-pane shape)
│   │   ├── selector.test.ts      ← selector() in a mounted keyed each() table: identical output to the plain-computed pattern across select/delete/clear/re-add with no render re-run per selection; removed rows release their keys
│   │   └── list.test.ts          ← kerfjs/list through the pipeline: a selectable list tracks a shared selectedId signal + reconciles a structural removal
│   ├── browser/                  ← Playwright real-browser tests (chromium/firefox/webkit) — run via `npm run test:browser` (`KERF_PLAYWRIGHT_PORT=<port>` for a per-worktree fixture server; `KERF_PLAYWRIGHT_REUSE_SERVER=1` to reuse a running one)
│   │   ├── anchor-positioning-parity.spec.ts ← KF-16YSSH three-engine CSS Anchor Positioning characterization: basic edge/flip syntax works, but position-area shifts tall/wide popups over their anchor and explicit anchor() insets miss JS's horizontal clamp and a wide-popup flip; CSS strategy remains disabled
│   │   ├── fixtures/index.html         ← importmap-based page that loads kerf from dist/
│   │   ├── consumer-app.spec.ts        ← KF-123 — drives `tests/dist/consumer-app/` (real esbuild-bundled app against dist/) across Chromium / Firefox / WebKit
│   │   ├── example-apps.spec.ts        ← KF-165 — one smoke spec per `site/src/examples/complete/<name>/` app (all eleven: kanban / markdown-editor / chat / todomvc / dashboard / cart-htmx / counter-store / row-selector / virtual-list / router / live-poll). The kanban drag spec retains the historical regression where direct target matching missed a pointerdown on `.card-text` inside `.card`; both delegation helpers now default to `closest()` walk-up matching.
│   │   ├── global-setup.mjs            ← rebuilds `tests/dist/consumer-app/dist/main.js` AND `tests/dist/example-apps/<name>/` before the suite (skipped per-build via `KERF_SKIP_CONSUMER_BUILD=1` / `KERF_SKIP_EXAMPLE_APPS_BUILD=1`)
│   │   ├── input-preservation.spec.ts  ← KF-474 / KF-2TNZPJ — exact input/textarea/contenteditable caret preservation in all three engines: an each() row across unrelated morph + keyed reorder, and a bindList contenteditable through its own keyed move; pins Firefox's moveBefore Selection-retargeting regression
│   │   ├── each-keyed-replacement.spec.ts ← KF-GS850A — a popover anchored in an each() row stays open when a new item object renders the same unique row key; row and button identities survive in Chromium, Firefox, and WebKit
│   │   ├── view-transitions.spec.ts      ← KF-YMBR5M — consumer-owned document View Transitions around each()/bindList() source writes: list changes, rapid edits, nested/sibling names, fallback, reduced motion, and focus across Chromium/Firefox/WebKit
│   │   ├── list.spec.ts                ← kerfjs/list virtualization real scroll/layout happy-dom can't model: only the viewport window renders, shifts on real scroll, padding keeps scrollHeight honest; + measured mode: observeRowHeights sizes rows from real offsetHeight (natural 40px, not the estimate), scrollHeight grows past the estimate baseline; + content-visibility mode KF-525: EVERY row present in the DOM (findability guarantee, incl. the far last row), content-visibility:auto/contain-intrinsic-size set, off-screen rows layout-skipped via checkVisibility({contentVisibilityAuto}) where the engine implements the flag
│   │   ├── router.spec.ts              ← kerfjs/router real navigation happy-dom can't model (KF-532): a real link click routes without a full reload (URL changes, outlet swaps, no navigation), browser Back/Forward drives popstate → the outlet + active-link follow, a same-route param change keeps the outlet element in place (DOM identity) while cross-route replaces it
│   │   ├── attach.spec.ts              ← kerfjs/attach disconnected-node lifecycle in real engines: setup before insertion, later light-DOM or direct shadow-root connection, and one-shot teardown after ordinary ancestor, direct, or shadow-host removal
│   │   ├── move-before.spec.ts         ← KF-518 (docs/18) — state-preserving moves in a real engine: a keyed each() reorder preserves focus + caret in the moved row (all engines), and where Node.prototype.moveBefore exists (Chromium) a RUNNING CSS animation's clock keeps ticking across the move instead of restarting — the differential the focus snapshot can't provide (insertBefore detaches+reattaches, restarting CSS animations). Animation-continuity assertion is test.skip-gated on moveBefore support
│   │   ├── mount-rollback.spec.ts      ← a failed first mount() render (row-contract violation after the DOM write) restores the pre-mount nodes, releases its bindings, and a same-element retry is reactive in real engines
│   │   ├── html-tag.spec.ts            ← KF-333 — `kerfjs/html` no-build fixture: dist/html.js via importmap, mount + fine-grained signal updates + each() keyed reconcile across the three engines
│   │   ├── overlay.spec.ts             ← kerfjs/overlay real-focus behavior happy-dom can't model: the focus TRAP (native Tab/Shift+Tab order + wrap-around, including KF-F2Q63A's WebKit sequential-control regression), focus restore on close, real outside-click dismissal, prompt() real focus + type + Enter-submit, popover() real-layout positioning below a real anchor (left-aligned), tooltip() real hover show + leave hide and mixed pointer/focus presence + KF-526 native backing (a native confirm is a real <dialog> open in the top layer resolving on click; a native <dialog> is hit-testable ABOVE a z-index:99999 fixed bar — top layer wins; a native popover is :popover-open positioned at the anchor, UA inset neutralized) — across the three engines
│   │   ├── overlay-initial-focus.spec.ts ← initialFocus on a throwing not-yet-rendered (Lit-style) or undefined custom element, plain and native hosts, in real engines
│   │   ├── overlay-scroll-position.spec.ts ← KF-PVBPJM a scrolled fitHeight surface holding a size container keeps its scroll position through repositions: a layout forced in the middle of the cap read leaves it in place, and real wheel scrolling a popover stays put (WebKit used to jump back to the top)
│   │   ├── overlay-anchored-exit.spec.ts ← KF-KY39K1 popover()/tooltip() exit motion in real engines: a real CSS fade runs while the node lingers inert, removal follows the animation (far ahead of the cap), outside-click dismissal exits, a tooltip re-hovered mid-exit leaves exactly one fresh node, reduced motion hides at once, and a popover + tooltip anchored inside an exiting plain / native <dialog> overlay are gone at its close()
│   │   ├── overlay-exit.spec.ts ← KF-WAK1TW overlay exit motion in real engines: the docs/8 recipe's exit animation runs on the plain <div> and the closed native <dialog> (frozen mid-flight, then resumed), the page beneath takes clicks during the exit, removal coincides with the animation's end well ahead of the cap, reduced motion skips the exit, and confirm() resolves before its exit while an overlay opened mid-exit owns Escape
│   │   ├── overlay-bottom-sheet.spec.ts ← KF-1BVQ8H bottom-sheet presentation in real engines: with the docs/8 CSS recipe the plain <div> and native <dialog> sheets rest flush on the bottom edge (full width on a phone, capped + centered when wide), and a real visualViewport resize publishes --kerf-keyboard-inset that pads the sheet, clearing on hide and close
│   │   ├── overlay-stacking.spec.ts    ← KF-CW7GJ8 real-engine stacking: a tooltip inside a fallback or native modal leaves Tab and Escape with the modal, a fallback modal beneath a native <dialog> leaves the dialog's Tab/Escape alone, a surface above a native <dialog> consumes Escape without the UA close request reaching the dialog, and in-order / out-of-order focus restoration lands on connected targets; KF-BAVCEV: closing a fallback or native modal removes the tooltip and popover anchored inside it
│   │   ├── overlay-modal-host.spec.ts ← KF-FBHQEP real-engine host slot: a popover opened from inside a native kerf modal <dialog> renders into the slot, lands below its anchor (fixed positioning inside the dialog), is clickable and focusable (Tab reaches a control with no authored tabindex, macOS WebKit included), Tab stays inside the modal, and Escape closes the popover before the dialog; an app-owned kerf-mounted dialog opts in with a data-kerf-overlay-host element
│   │   ├── overlay-modal-promotion.spec.ts ← KF-0V9RTE real-engine lift: a non-native tooltip over a native modal <dialog> is :popover-open and measurably painted above an opaque backdrop (screenshot diff, with a plain-<div> control that stays hidden), and a non-native confirm() from inside the dialog becomes its own clickable modal <dialog>; KF-FJ9VD8: a plain or native tooltip already showing is re-hosted (screenshot-diff) above a modal <dialog> kerf opens later; KF-AHY6H4: likewise above an app-owned modal <dialog> opened with a bare showModal() (noticed via its `toggle` event); KF-1FGTX1: a plain popover opened outside an open shadow-root modal is lifted above it, and a showing tooltip is re-hosted above a shadow-root modal that opens later
│   │   ├── overlay-dialog-markers.spec.ts ← prompt()/form() BYO render paths reject missing required input markers immediately in real browsers and remove the incomplete overlay
│   │   ├── enumerated-attrs.spec.ts    ← KF-436 — the enumerated-vs-boolean claim checked against real engines: bare `draggable` leaves an element NOT draggable, an omitted `draggable` leaves an `<img>` draggable, an omitted `spellcheck` does not disable spellchecking, an omitted `contenteditable` leaves a child of an editable region editable. happy-dom returns `undefined` for `spellcheck`/`contentEditable`, so only real browsers can answer
│   │   ├── ime-composition.spec.ts     ← IME composition survives a re-render
│   │   ├── mutation-count.spec.ts      ← LIS-based reorder produces the minimum insertBefore count
│   │   ├── perf-1k.spec.ts             ← 1k-row stress (real-browser sanity check on the bench app)
│   │   ├── form-state-sync.spec.ts     ← KF-335 dirty-flag regression suite: controlled checked/value/selected recover after user interaction, uncontrolled + focused preservation guards (chromium/firefox/webkit)
│   │   ├── delegate-dispatch.spec.ts   ← KF-HK7WE8 — a trusted click on a control the synchronous re-render recycles in place fires only its own delegate / delegateActions handler (real microtask checkpoints between listeners)
│   │   ├── stateful-attrs.spec.ts      ← `<details open>` / `<dialog open>` user-agent-owned attribute survival
│   │   ├── svg-mathml.spec.ts          ← KF-83 — SVG/MathML namespacing across real browsers
│   │   ├── toelement-adopt.spec.ts     ← KF-240 — toElement() returns live-document nodes (ownerDocument === document, every shape) + mount-before-insert burst across Chromium/Firefox/WebKit
│   │   └── trusted-html-bridges.spec.ts ← KF-305/313/316 — the raw HTML/SVG→DOM bridges are trusted-input only: toElement() HTML-string <script> is inert, SVG <script> survives the parse, and <iframe srcdoc> executes (real-browser trust boundary across Chromium/Firefox/WebKit)
│   └── dist/                     ← run via `npm run test:dist`, against the built bundles
│       ├── barrel-completeness.test.ts    ← KF-24 — pins the public-API list
│       ├── build-output.test.ts            ← generated root ESM has no redundant bare chunk imports and exactly one source-map directive per JavaScript file
│       ├── consumer-app/                  ← KF-123 — esbuild-bundled downstream-style app; main.tsx exercises every public primitive (counter/store/each/arraySignal/delegateCapture/focus/morph-skip/SVG/Fragment/declaration-merged custom element). Driven by `tests/browser/consumer-app.spec.ts`
│       ├── example-apps/                  ← KF-165 — Vite-bundled `site/src/examples/complete/<name>/` apps re-emitted with `base: './'` so the Playwright webServer can serve them at `/tests/dist/example-apps/<name>/`. Driven by `tests/browser/example-apps.spec.ts`
│       │   └── build.mjs                  ← one Vite build per app; called from `tests/browser/global-setup.mjs`
│       ├── jsx-typing/                    ← KF-123 — `tsc -p tests/dist/jsx-typing/tsconfig.json` (the native TS 7 `tsc` via the `typescript7` alias) typechecks consumer .tsx against `dist/jsx-runtime.d.ts` to catch IntrinsicElements self-shadow / declaration-merging regressions; gated by `npm run check`
│       │   ├── consumer.tsx               ← emitted-declaration consumer for the standard intrinsic-element surface
│       │   └── consumer-merge.tsx         ← emitted-declaration consumer for module-scoped custom-element augmentation
│       ├── safe-html-cross-bundle.test.ts ← KF-14 regression
│       └── store-registry-shared.test.ts  ← KF-15 regression
├── examples/
│   └── reactivity-demo/          ← 9-section live demo (port of Hot Sheet's /_demo/reactivity)
├── bench/
│   ├── kerfjs-impl/              ← PR-ready entry for krausest/js-framework-benchmark
│   ├── setup.sh                  ← clones the upstream harness into .bench-cache/
│   ├── preflight.sh              ← KF-139 — system-busy pre-check (sourced by run.sh; `--force` / `KERF_BENCH_FORCE=1` to skip)
│   ├── run.sh                    ← runs the benchmark against kerfjs + reference frameworks
│   ├── results.sh                ← aggregates results into the viewer (CHANGELOG perf numbers come from here)
│   ├── import-krausest.mjs       ← KF-291 — PUBLISHED-numbers source: fetches the official upstream krausest results (kerf is a merged entry at frameworks/keyed/kerfjs) and writes git-tracked `results.json` + `results.md`. Run `node bench/import-krausest.mjs` + commit to refresh.
│   ├── aggregate-results.mjs     ← KF-138 / KF-291 — DEV-ONLY now: tabulates the LOCAL M1-Pro cache into the gitignored `results.local.{md,json}` (won't clobber the published krausest snapshot). Not the site source.
│   ├── results.json              ← KF-138 / KF-291 — in-repo snapshot tracked in git (from import-krausest.mjs); the Pages build has no network so this IS the source of truth at site-build time
│   ├── results.md                ← markdown tables (from import-krausest.mjs) consumed by docs
│   ├── results-table.mjs         ← helper for the perf-comparison renderer
│   └── micro/worker-crossover/   ← KF-3BZ49N — Playwright harness (`node bench/micro/worker-crossover/run.mjs`): main thread vs. a real module worker for sent-every-call rows, worker-resident rows, and a `Float64Array` clone vs. transfer; feeds `docs/27-worker.md`. Directional, never published
├── site/                         ← Astro + Starlight marketing/docs site, deployed to /kerf/ on GitHub Pages. `redirects.mjs` plus its declaration file are the dependency-free source for legacy URL redirects shared with root tests. Installs use npm's strict `allowScripts` policy: the reviewed `esbuild` and `fsevents` installers are approved, the linked root package's Husky-only `prepare` is denied, and `site/scripts/check-install-script-policy.mjs` pins the reviewed lockfile installer set. `npm run check:audit` audits the complete site build tree, including dev dependencies, and fails at high/critical severity. `npm run test:visual` builds the site, dynamically audits every emitted HTML surface (including standalone `404.html`) at desktop/tablet/mobile sizes, and supports root- and URL-aware `KERF_VISUAL_ROUTE` filtering for iteration. `site/src/examples/complete/<name>/` holds eleven complete example apps — ten Vite-built .tsx apps plus the no-build `live-poll` (plain main.js + importmap, copied verbatim with a vendored dist by `site/scripts/lib/copy-no-build-app.mjs`; design in docs/15). `site/scripts/demo-captures/pages/<name>/` holds STATIC capture pages (not apps) rendered to animated SVGs by the same domotion machinery — `architecture` (the docs' architecture diagram, embedded in docs/1 §1.5) and `getting-started` (the end-to-end editor→terminal→browser coding session on /kerf/getting-started/ + the README); listed in capture-demos.sh PAGES. `site/src/content/docs/getting-started.md` is the Start-here landing page (hero "Get started" points at it). Each bundled app opens with `if (import.meta.env.DEV) await import('kerfjs/dev')` under its imports (KF-432 — the examples are how the install idiom is discoverable); `site/src/examples/complete/env.d.ts` declares the one `ImportMetaEnv` member that needs, because the examples' tsconfig sets `"types": []` and the typecheck gate runs without `site/node_modules`. `live-poll` is the deliberate counter-example — it maps `kerfjs/dev` in its importmap but never imports it, because the served page is the production one
│   ├── tsconfig.json            ← Astro site TypeScript project; excludes `src/examples/`, whose separate config selects Kerf JSX. `npm run typecheck` checks both projects and runs in `prebuild`.
│   ├── eslint.config.js         ← site-local ESLint config for the complete example apps; `npm run lint:site` runs it from the root gate.
│   ├── scripts/lib/complete-apps.mjs ← canonical inventory of complete example apps shared by the site build and checks.
│   ├── scripts/lib/published-docs.mjs ← `PUBLISHED_SOURCE_DOCS` lists numbered source docs published verbatim; currently empty.
│   ├── scripts/demo-captures/serve-static.mjs ← pinned local static server for demo capture pages.
│   ├── playwright.config.ts     ← Chromium visual-audit web server, base URL, artifacts, and test discovery; preview port `KERF_SITE_PLAYWRIGHT_PORT` (default 4322, read by scripts/serve-visual-preview.mjs too), never reusing an existing server
│   ├── scripts/serve-visual-preview.mjs ← foreground Astro preview for Playwright (bypasses the CLI's AI-agent background-server mode)
│   └── tests/full-visual-audit.spec.ts ← dynamic all-HTML-surface route matrix (including standalone `404.html`); three collision-safe full-page captures per route plus load, overflow, settled-image, and content-health assertions
├── docs/
│   ├── orientation.md            ← KF-179 — hard-capped 500-word one-pager for humans new to the codebase. Maintained by the `/check-requirements-against-code` skill.
│   ├── diagrams/
│   │   └── render-pipeline.svg   ← embedded in orientation.md
│   ├── 1-overview.md
│   ├── 2-reactivity.md
│   ├── 3-stores.md
│   ├── 4-render.md
│   ├── 5-event-delegation.md
│   ├── 6-jsx-runtime.md
│   ├── 7-svg.md
│   ├── 8-api-reference.md
│   ├── 9-live-demo.md
│   ├── 10-migrating.md           ← KF-132 — design doc for the /kerf/migrating/ hub (rendered pages live under site/src/content/docs/migrating/)
│   ├── 11-dev-warnings.md        ← KF-174 / KF-176 / KF-212 — design doc for explicitly installed runtime diagnostics: individually switched `KERF_DEV_WARN_*` warnings plus always-on correctness hooks and guards
│   ├── 12-ai-assistant-configs.md ← KF-215 + KF-216 + KF-217 — Claude Code skill + Cursor rules bundled in the kerfjs npm package, canonical-file contract (version + KERF-APP-CANONICAL-END marker), and the `kerfjs/ai-assistant-configs` ESLint rule with versioned-section preservation
│   ├── 13-component-packages.md   ← KF-254 — guide to building/publishing reusable kerf components as npm packages (no-instance model, per-instance state via factories, event/cleanup patterns, kerfjs-as-peer-dependency packaging modeled on eslint-plugin-kerfjs)
│   ├── 14-feature-coverage.md     ← KF-284 — feature/behavior coverage axis (orthogonal to line coverage): per-behavior index mapping each behavior (esp. reconciler state transitions) → its guarding test; enforced by scripts/check-feature-coverage.mjs (npm run check:features)
│   ├── 15-no-build-example.md     ← the no-build example app (live-poll): served-as-source (importmap + html tagged template, zero tooling), the vendor-copy contract (site/scripts/lib/copy-no-build-app.mjs shared by the three example build scripts), and its test/capture surfaces
│   ├── 16-list-identity.md        ← stable `each({ key })` identity, source-guard boundaries, and identity-shift diagnostics
│   ├── 17-list-virtualization.md  ← `bindList` fixed, declared, measured, and content-visibility virtualization contracts
│   ├── 18-state-preserving-moves.md ← atomic `moveBefore()` reorders with the `insertBefore()` fallback
│   ├── 19-native-overlay-backing.md ← opt-in dialog/popover top-layer backing
│   ├── 20-router.md               ← the optional `kerfjs/router` postcard-router contract
│   ├── 21-ui-package.md           ← the first-party `@kerfjs/ui` package contract
│   ├── 22-ui-css-authoring.md     ← pixel-first `remify(<px>)` authoring and compiled-rem delivery
│   ├── 23-app-layouts.md          ← application shell spacing roles, scroll ownership, and responsive pane-control relocation
│   ├── 24-ai-first-setup.md       ← deterministic project detection and transactional AI-first setup contract
│   ├── 25-ticket-timing.md        ← durable Hot Sheet phase records and process-review summaries without raw output or machine-specific paths
│   ├── companion-utilities-design.md ← design history for the optional companion subpaths
│   ├── view-transitions-design.md ← KF-XN0WMQ design decision: app-owned state-update boundary for optional list View Transitions
│   ├── view-transitions.md        ← KF-YMBR5M consumer recipe and browser-verified CSS for opt-in list View Transitions
│   ├── graphics/                  ← editable logo sources plus the published SVG
│   ├── technical-changelog/      ← long-form release migration notes
│   │   └── v0.16.0-v1.0.0.md      ← historical version migration record
│   └── ai/
│       ├── code-summary.md       ← THIS FILE
│       ├── repository-audit-2026-10-06.md ← requirements, hygiene, and quality audit with gate evidence
│       ├── requirements-summary.md
│       ├── usage-guide.md        ← consumer-facing cheat sheet for AI assistants writing apps with kerf
│       ├── test-gap-analysis-kf380.md
│       ├── test-gap-analysis-kf387.md
│       ├── test-gap-analysis-kf393.md
│       └── ui-consumer-audit-2026-09-13.md
├── ai/                           ← KF-215 — generated mirror of the repo-root drop-in AI configs, shipped inside the npm package at `kerfjs/ai/`. Regenerate with `npm run ai-bundle:sync` after editing root files; kept honest by `check:ai-bundle-in-sync`.
│   ├── skill.md                  ← copy of kerf.claude-skill.md, canonical section only
│   ├── cursorrules               ← copy of kerf.cursorrules, canonical section only
│   └── manifest.json             ← { kerfjsVersion, files: [{ name, source, bundle, dest, version, sha256, history }] } — the shipped `kerfjs/ai-assistant-configs` rule's entry point; history maps prior canonical versions to hashes so edited stale files are preserved as forks
├── scripts/
│   ├── lib/
│   │   ├── ai-bundle.mjs         ← KF-215 — shared logic for sync + check scripts; deterministic `computeBundle()` produces the three `ai/` files in memory from the root source-of-truth files
│   │   ├── check-pass-cache.d.mts ← declarations for the check-pass cache helpers consumed by the TypeScript test suite
│   │   ├── check-steps.d.mts ← declarations for the check-chain step helpers consumed by the TypeScript test suite
│   │   ├── check-steps.mjs ← splits the `&&` check chain, derives unique low-cardinality step identifiers, and sanitizes a step log into timing-record fields
│   │   ├── check-pass-cache.mjs ← records the clean tree a passing `npm run check` verified, with its Node.js version, platform/arch, and a lockfile + `node_modules/.package-lock.json` install fingerprint across the root, gated sibling packages, and `site/` (under the git directory), and the conservative `decideCheckSkip()` rule the pre-push hook uses to skip an identical rerun
│   │   ├── guidance-integrity.d.mts ← declarations for the guidance-integrity helpers consumed by the TypeScript test suite
│   │   ├── guidance-integrity.mjs ← byte-level snapshot and comparison helpers for the root check's tracked Hot Sheet guidance guard
│   │   ├── ticket-timing.d.mts ← timing helper declarations consumed by the TypeScript test suite
│   │   ├── ticket-timing-aggregate.d.mts ← declarations for the cross-ticket aggregation helpers consumed by the TypeScript test suite
│   │   ├── ticket-timing-aggregate.mjs ← `summary --all`: identity-deduplicated per-gate/per-step median/p90, per-ticket phase totals, fan-out backfill detection/exclusion, read-only store resolution and reading
│   │   ├── ticket-timing-ci.d.mts ← declarations for the CI-import planning helpers consumed by the TypeScript test suite
│   │   ├── ticket-timing-ci.mjs ← pure `gh run list` → CI/publication timing-record planning: conclusion mapping, predecessor commit ranges, run-id and hand-recorded-overlap idempotency
│   │   └── ticket-timing.mjs ← versioned timing-note parsing, safe identifiers, historical outgoing-ticket attribution and adversarial phase-summary logic
│   ├── check-guidance-integrity.mjs ← wraps the root check chain and fails if an external Hot Sheet config synchronizer changes AGENTS.md, CLAUDE.md, or either generated Hot Sheet skill while the gate runs; with `--record-pass` it invalidates, then (on a clean passing run) records, the verified tree
│   ├── run-check-steps.mjs     ← runs an `&&` npm script one step at a time with identical stop-on-failure semantics, printing and (via `KERF_CHECK_STEP_LOG`) logging per-step durations; `npm run check` runs `check:core` through it
│   ├── ticket-timing.mjs       ← durable Hot Sheet active/local/push/CI/publication timing CLI; wraps commands without storing output, powers summaries, and runs the pre-push gate without adding ticket notes while still skipping an identical already-verified clean tree; also wraps `hotsheet-cli claim`/`release` with active sessions, records interrupted attempts, imports GitHub workflow runs (`import-ci`), and aggregates the whole store with backfill excluded (`summary --all`)
│   ├── check-packed-jsx-typing.mjs ← packs `kerfjs`, extracts it as an installed dependency, and compiles the downstream JSX fixture so the published tarball must preserve the recursive `JSXChildren` contract. It applies the typed signal-leaf ESLint suggestions, compiles both consumers, and verifies their text, titles and mount render counts under happy-dom
│   ├── sync-ai-bundle.mjs        ← KF-215 — regenerates `ai/` from `kerf.claude-skill.md` + `kerf.cursorrules`; run after editing either source
│   ├── check-doc-test-inventory.mjs ← KF-109 — fails when a file under tests/ is not mentioned in this code summary. Wired into `npm run check` (`npm run check:docs:test-inventory`)
│   ├── check-cdn-versions.mjs    ← KF-458 — fails when a version-pinned CDN URL in README.md / docs/6-jsx-runtime.md / docs/ai/usage-guide.md drifts off package.json's kerfjs major or the @preact/signals-core dependency major. Wired into `npm run check` (`npm run check:cdn-versions`)
│   ├── check-skill-freshness.mjs ← KF-446 — fails when a `.claude/skills/*/SKILL.md` restates a threshold or path its real owner (AGENTS.md, vitest.config.ts, tsup.config.ts, src/) disagrees with. Wired into `npm run check` (`npm run check:skills`)
│   ├── check-design-rule-5.mjs   ← KF-444 — fails when a top-level `let` in src/ is neither named in AGENTS.md's Design rule 5 nor in a `dev-*` module. Wired into `npm run check` (`npm run check:design-rule-5`)
│   ├── check-site-build-output.mjs ← reads the Astro site build log on stdin and fails on blocking warnings (duplicate static/dynamic routes, "a collision will result in a hard error"); used by the CI site job
│   ├── changelog-analysis.mjs    ← deterministic git analysis behind the `technical-changelog` skill: base tag, line delta by area, added/modified/removed files, and the concrete public-surface changes, so the report is grounded in the diff rather than commit prose
│   ├── check-ai-bundle.mjs       ← KF-215 — in-sync gate; fails when `ai/` drifts from the root sources or the manifest's `kerfjsVersion` is stale. Wired into `npm run check`
│   ├── check-bundle-size.mjs   ← KF-428 — min+gzip budget gate over five representative consumer entries bundled against dist/. Budgets ratchet down (an under-budget entry fails too, so a win can't erode); the `main-no-dev-code` entry also asserts no dev-only code reached the main bundle, guarding the KF-429 hook-registry invariant by content and not just by weight.
│   ├── clean-dist-output.mjs   ← post-tsup cleanup shared by root and `@kerfjs/ui`: removes only bare chunk imports already reachable through a value import/re-export chain, deduplicates identical source-map directives without shifting generated line mappings, and fails on non-redundant imports or conflicting maps
│   ├── check-feature-coverage.mjs ← KF-284/286/289 — parses the feature index in docs/14-feature-coverage.md and fails if any behavior row's guarding test (file + title) no longer resolves; ALSO fails if any public value export (src/index.ts + optional array-signal/router subpaths, minus type-only + EXPORT_EXEMPT) has no index row, aggregating duplicate re-exports by name before reporting, or if any canonical complete example lacks its own row mapped to a smoke title inside that app's Playwright describe block. The behavior/transition coverage axis line coverage can't express. Wired into `npm run check` (`npm run check:features`)
│   ├── check-docs-examples.mjs ← validates runnable-example links, source/import parity, self-contained code blocks, multi-file API recipes in `docs/8-api-reference.md` and the site's `api.md` (compiled together; the two copies must match), and complete-example links to real published documentation routes plus heading fragments
│   ├── check-doc-api-signatures.mjs ← KF-343 — parses the emitted dist/*.d.ts export inventory (names + overload signatures, following local re-export chunks) and verifies each public FUNCTION export's signature shown in docs/8-api-reference.md matches the .d.ts truth. Matching rule: parameter names + arity + return type per overload; param/return types compared only when the doc commits to a non-function/non-object type (docs may simplify bare params and object-literal returns); doc may omit trailing OPTIONAL params (e.g. morph's internal `ownedItems?`); every .d.ts overload must be documented (catches a dropped overload). Class members are out of scope (SafeHtml/ArraySignal reference internal types). Needs dist built first — wired into `npm run check` right after `npm run build`; standalone `npm run check:docs:api-signatures` builds then checks
│   ├── check-doc-site-tickets.mjs ← KF-433 — fails when a `KF-NN` Hot Sheet marker reaches a site-published markdown surface (Hot Sheet is local-only, so the number is unlookable for a site reader). Scans every `.md`/`.mdx` under `site/src/content/docs/` (the hand-authored consumer pages), plus any `docs/*.md` listed in `site/scripts/lib/published-docs.mjs`'s `PUBLISHED_SOURCE_DOCS` — currently none, since the numbered docs are no longer published to the site verbatim. Whole-file scan — prose, HTML comments, and fenced code all render. Wired into `npm run check` (`npm run check:docs:site-tickets`)
│   ├── check-dev-warn-docs.mjs ← keeps `src/dev-warn-config.ts`, the canonical warning design, and the published diagnostics guide in lockstep: all switched names must agree, numbered diagnostic sections must remain ordered, every canonical diagnostic (including always-on hooks and guards) must have a public section, and stale environment-gating claims fail. Wired into `npm run check` (`npm run check:docs:dev-warns`)
│   ├── sync-lockstep-versions.mjs ← derives/checks the four lockstep package versions, ESLint-plugin runtime metadata + lock peer, and component-scaffold/docs kerfjs ranges; `--write` runs during stable releases and `--check` is part of `npm run check`
│   ├── sync-scaffold-catalog-schema.mjs ← copies `ui/ai/component-composition.schema.json` and `ui/ai/component-catalog-extension.schema.json`, the canonical composition and selection contracts, into `create-kerf-component`; `--check` blocks root checks and interactive releases when either bundled scaffold schema drifts
│   ├── wait-for-core-release.mjs ← release-ordering gate (logic in `scripts/lib/wait-for-core-release.mjs`): polls npm until kerfjs@<version> exists and fails fast if the core `release.yml` run for the same commit fails; the eslint-plugin, create-kerf-component, and ui release workflows run it in a tokenless `wait-for-core` job that their `npm-publish` job needs, so kerfjs always reaches npm first
│   ├── prepare-release-package.mjs ← applies an exact tag version to one package's publishable metadata before packing: core AI manifest, plugin runtime version, component-template Kerf ranges, or UI Kerf peer + shipped AI signature versions. Release workflows run it and `npm pack` without an OIDC token, then token jobs publish only the uploaded tarballs
│   ├── push.mjs                  ← `npm run push`: requires a clean worktree, runs `npm run check` (skipping it when `scripts/lib/check-pass-cache.mjs` records a pass for the exact tree), then `git push`, so the long gate never runs inside an idle SSH connection
│   ├── update-release-changelog.mjs ← stable-release changelog writer called by `release.sh`: moves the hand-curated `[Unreleased]` body into the dated version entry, then appends the distinct release-note draft
│   ├── release-beta-auto.sh      ← non-interactive `npm run release:beta`: tag-only `vX.Y.Z-beta.N` with every prompt answered from flags; the series/number choice lives in `scripts/lib/release-beta-plan.mjs` (continues the highest prerelease series at or beyond the next target)
│   └── release.sh                ← interactive resumable stable/beta release flow plus a strict noninteractive stable --dry-run plan (explicit --version/--notes, local tags only, current-tree checks, no release effects); drafts release notes via gitgist (`gitgist <last-tag>..HEAD`; gitgist is a devDependency)
├── .github/workflows/
│   ├── ci.yml                    ← test + lint + typecheck on push/PR; a read-only site job audits all site build dependencies at high severity before its build without invoking Pages deployment; root and `@kerfjs/ui` browser jobs cache Playwright binaries and run Chromium, Firefox, and WebKit coverage; a failed UI job uploads its Playwright HTML report, traces, failure screenshots, and error context for 14 days; `ui-webawesome-latest` runs `npm --prefix ui run test:webawesome-latest` (ui unit + Chromium browser suites against the newest Web Awesome 3.x, while the lockfile tests the 3.14.0 floor of the `^3.14.0` peer range)
│   ├── pages.yml                 ← build + deploy reactivity-demo to GitHub Pages on push to main
│   ├── release-ui.yml            ← validate/build @kerfjs/ui without OIDC, prepare and transfer the exact package tarball, wait for kerfjs@<version> on npm (`wait-for-core`), publish it from the token-only job
│   └── release.yml               ← publish on v*.*.* (stable) and v*-beta.* (beta) — single workflow because npm allows only one trusted publisher per package; the root and three companion workflows upload exact prepacked artifacts before their OIDC publish jobs
├── package.json / package-lock.json
├── .prettierrc.json / .prettierignore ← repository-wide Prettier policy for source and structured content, including Astro and shell plugins; generated, binary, and parser-incompatible fixtures are explicitly excluded. `npm run format` writes it, `npm run format:check` verifies it, and `npm run lint` runs the check after ESLint.
├── .nvmrc                        ← repository Node version for local toolchain selection
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts            ← default suite: tests/unit + tests/integration vs `src/`
├── vitest.config.bench.ts      ← benchmark-focused Vitest configuration
├── vitest.config.dist.ts       ← targeted dist regressions: tests/dist vs `dist/`
├── vitest.config.dist-full.ts  ← full unit + integration suite remapped onto `dist/` (KF-16)
├── playwright.config.ts        ← three-engine browser-suite configuration. Fixture server port is `KERF_PLAYWRIGHT_PORT` (default 5180); an already-running server on it is reused only with `KERF_PLAYWRIGHT_REUSE_SERVER=1`, so a parallel worktree on the same port fails loudly instead of silently testing another checkout (KF-Q41BNJ) — give each worktree its own port
├── eslint.config.js
├── AGENTS.md ← shared project instructions; CLAUDE.md / GEMINI.md / opencode.json ← provider adapters
├── CHANGELOG.md
├── LICENSE                       ← MIT
├── llms.txt                      ← AI-discovery entry point indexing the docs
├── kerf.cursorrules              ← KF-128 — drop-in Cursor rules; copy into a project as `.cursorrules`
├── kerf.claude-skill.md          ← KF-128 — drop-in Claude Code skill; copy into `~/.claude/skills/kerf-app/SKILL.md`
├── kerf.ui-skill.md             ← drop-in Kerf UI skill source; `kerfjs setup --ui` installs it at `.claude/skills/kerf-ui/SKILL.md`, and `npm run ai-bundle:sync` mirrors it to `ai/ui-skill.md`
├── setup/                        ← the published `kerfjs setup` CLI + `kerfjs/setup` API (Node-only; see the setup paragraph above)
├── assets/                       ← repository logo, favicon, and mask-icon SVGs
├── eslint-plugin/                ← KF-214 — `eslint-plugin-kerfjs` sub-package (own package.json + node_modules, published separately). The opt-in typed `prefer-signal-leaf` rule offers editor suggestions for scalar JSX text and title bindings in a Kerf mount. Eight core rules — `no-inline-jsx-event-handlers` / `require-data-key-in-each` / `no-nested-mount` / `prefer-module-jsx-augmentation` at error, plus `require-delegate-disposer` / `prefer-attr-selector` / `no-raw-with-dynamic-arg` / `ai-assistant-configs` at warn — paired with the dev-warn family in `src/dev-*.ts` to enforce the hard rules at edit time (`recommended`). Seven `@kerfjs/ui` contract rules — `ui-component-ownership` (KUI-L020 private `--_*` variable references, KUI-L021 token assignments a typed prop sets), `ui-composition` (KUI-L201..L203 parent/zone/cardinality, including declared `rendersAs` wrappers; KUI-L204 inset-bearing children; KUI-L205 a control inside a control from the catalog's `content` rules), `ui-css-values` (KUI-L013..L016 contract violations at error) and `ui-exceptional-shorthands` (the KUI-L017 review finding at warn; both are thin wrappers over one catalog walk in `lib/ui-css-value-contracts.js`, split because ESLint severity is per rule and each rule's preset severity must match the analyzer's classification of its codes, pinned by `ui/tests/unit/eslint-severity-contract.test.ts`; helper calls resolve exactly as the analyzer resolves them — by imported name from the component package or any subpath such as `@kerfjs/ui/css-values` — pinned by `ui/tests/unit/eslint-css-values-parity.test.ts`), `ui-preferences`, `ui-public-boundaries`, `ui-wiring` — in the `recommended-ui` / `strict-ui` configs; `lib/ui-contract.js` loads `@kerfjs/ui`'s catalogs, the layered `.kerf-ui-profile.json`, and any application/third-party composition catalogs the profile declares (resolving their components by package subpath or source file); `ui-wiring` credits helper calls across entry-reachable modules and resolves extension helpers by declared source file (including relative re-exports); `ui-public-boundaries` KUI-L103 maps every cataloged public class — `kui-*` and any declared package's own — minus its `placeableClasses` (and, via `boundaries.rootElement`, a placeable class on a plain element of the tag its component renders) to the export to render, using `@kerfjs/ui`'s shared `ai/component-class-owners.cjs` rule. It reads JSX `class` / `className` values and, through `lib/html-template-classes.js`, the static `class` attributes of `kerfjs/html` tagged templates. Tests via `npm test` in that directory (`node --test` + ESLint `RuleTester` + `@typescript-eslint/parser`). Ignored by the root `eslint.config.js`.
├── create-kerf-component/        ← `create-kerf-component` initializer sub-package (own package.json + package-lock, published in lockstep with kerfjs). `index.js` is the scaffold CLI; `catalog.js` is the `kerf-component-catalog` generator/checker and uses the installed TypeScript compiler for syntax-aware TS/TSX named-export discovery. The template encodes the docs/13 packaging rules and starts with author-owned `kerf.components.json`; its author schema is package-owned while its output schemas are synchronized from the canonical `ui/ai/component-composition.schema.json` and `ui/ai/component-catalog-extension.schema.json` (`scripts/sync-scaffold-catalog-schema.mjs`), and both reject unknown or mistyped fields at exact JSON paths. The syntax tree prevents JSX text, nested scopes, comments, strings, templates, or regex literals from impersonating exports. Author metadata may declare `boundaries.placeableClasses` (a subset of `publicClasses`) and `boundaries.rootElement` for the `KUI-L103` anatomy diagnostic. With `kerfComponentCatalog.selectionOutput` configured it also emits the `@kerfjs/ui` selection-catalog extension from the same manifest (top-level `description`, per-component `selection` block; name/kind/purpose/source/boundaries/geometry derived; recipes excluded; `composed` geometry needs an override; `uses` resolved against own ids and the installed `@kerfjs/ui` `ai/component-catalog.json`), validated against the synchronized `component-catalog-extension.schema.json` copy, and points the composition catalog's `compatibility.componentCatalog` at it. Deterministic `component-composition.json` output also verifies source files, composition/geometry decisions, tokens, accessibility, links, duplicate ids, and drift across one package or npm workspaces. The example `src/counter.css` follows the component-ownership rules (styles only Counter, `--_kerf-counter-*` private context named after Counter, typed `size` prop and `--kerf-counter-gap` token as configuration, a Toolbar-context rule in its own stylesheet), and the template's `check:styles` / `prepublishOnly` run `kerf-ui-analyze` from its `@kerfjs/ui` dev dependency (range kept in lockstep by `scripts/sync-lockstep-versions.mjs` and `scripts/prepare-release-package.mjs`). `_gitignore` is renamed to `.gitignore` on scaffold. Package tests cover the CLI, adversarial metadata/source syntax, workspaces, deterministic output, missing-install guidance, and packed/publish dry runs; root release tests still pack and build generated packages under supported TypeScript majors. CI job in `ci.yml`; release via `.github/workflows/release-create-kerf-component.yml`; version bumped in lockstep by `scripts/release.sh`.
├── ui/                           ← `@kerfjs/ui`, the fourth lockstep sibling package. `src/` holds generic SafeHtml primitives, `word-breaks.tsx` adds `<wbr>` break opportunities at camelCase boundaries for multiline ListItem/ListActionRow labels, `semantic-content.ts` defines their intentionally narrow recursive `KerfUiContent` composition contract, `shared/content/bound-text.ts` defines `BoundText` (`string | ReadonlySignal<string>`, KF-DV0HVG: StateBanner title/detail/badge, ToolbarText text/description, and Badge text children render a signal as an in-place value hole; tests `ui/tests/unit/bound-text-props.test.tsx`), `list-icon-tile.ts` validates the shared ListItem/ListActionRow `iconTile` contract (a quiet tone preset or a typed `CssColor` fill with an optional `CssForegroundColor` glyph) and resolves it into root markers plus icon-slot custom properties, `css-values.ts` provides CSS-free branded property-value builders, and `grid.tsx`/`.css` owns fixed-count equal `minmax(0, 1fr)` tracks with typed gap/flex values; the package also includes `list-action-row.tsx`/`.css` for a noninteractive full-width row with sibling primary/trailing native buttons, a controlled toolbar/rounded/pill SegmentedControl, a controlled SearchField with DOM read/caret helpers, a controlled reorderable/overflowing TabBar + wiring, and Hot Sheet 2-compatible overridable semantic CSS authored with `remify(<px>)`; `extension-attributes.ts` runtime-filters typed application metadata and protected control relationships; `scripts/remify-css.mjs` provides the PostCSS transform and `scripts/build-css.mjs` emits standard CSS to `dist/styles/`; `src/layout.css` plus `docs/layout.md` define the responsive application-spacing roles, one-scroll-owner contract, and pane-control relocation rule (visible pane owns collapse; hidden inline-start/inline-end pane restores from the main toolbar's leading/trailing edge without an empty rail); every JS/type/CSS path is explicitly exported; `webawesome.ts` emits the side-effect-free consumer JSX declaration boundary synchronized with all 70 supported custom elements; `scripts/build-browser-entries.mjs` derives each component's reachable CSS from source imports and emits conditional `dist/browser/` wrappers, while the root/unstyled/Node entries stay CSS-free; `components/forms/select/register/select-register.ts` (`@kerfjs/ui/select/register`) is the custom-element registration boundary: it defines the light-DOM, form-associated `kui-select` element (`internal/select-element.ts`) and installs `internal/select-controller.ts` (opening, placement, keyboard navigation and typeahead, choosing, select-all/clear, dismissal; Select no longer wraps Web Awesome's `wa-select`), while `model/select-summary.ts` summarizes a `multiple` Select's chosen labels for the trigger (see the Select section below), and `ui/src/components/actions/button/button.tsx` + `button.css` (KF-9HV3B2: `Button`, Kerf's own action button replacing `wa-button`; `tone` (neutral/brand/success/danger) × `emphasis` × `size`, icon, loading with `aria-busy`, link, form type, icon-only square, `pressed` toggle, and `rounded`/`pill` `shape` (KF-TQCJSS folded the former `IconButton` / `IconToggleButton` into it); KF-RESJ2S added `emphasis="link"` (an inline underlined text link on a button or a link, no control box) and the `link` prop (a URL string, `URL`, or `{ href, target }`; preferred over `href`/`target`, which still work, and both together throw); unit tests `ui/tests/unit/button.test.tsx` and browser `ui/tests/browser/button.spec.ts` and `ui/tests/browser/button-link.spec.ts`); `ui/src/components/forms/text-field/text-field.tsx` + `text-field.css` (KF-1DHMP9: `TextField`, Kerf's own text field replacing `wa-input` / `wa-textarea`; one `<label>` around a label line, a bordered box holding an optional icon, the native input or textarea, and a clear button, then hint, error, and count; the input takes `aria-label` from `label` so the clear button and count stay out of its name; `wiring/wire-text-fields.ts` clears fields and keeps counts; unit tests `ui/tests/unit/text-field.test.tsx`, browser `ui/tests/browser/text-field.spec.ts`); `ui/src/components/forms/choice-chips/` (`ChoiceChips`: radios by default, `multiple: 'toggle'` checkboxes, or with `multiple: true` an ARIA multi-select listbox driven by `wiring/wire-choice-chips.ts` — KF-346HEG desktop selection: click replaces, Cmd/Ctrl toggles, Shift extends; unit tests `ui/tests/unit/choice-chips.test.tsx` and `choice-chips-listbox.test.tsx`, browser `ui/tests/browser/choice-chips.spec.ts`); `ui/src/shared/selection/selection.ts` (public `@kerfjs/ui/selection`: `applySelection` / `selectionGesture` / `isApplePlatform`, the platform-normalized multi-select model shared by ChoiceChips and List/Grid cards; unit tests `ui/tests/unit/selection.test.ts`); `ui/tests/unit/ux-demo-kerf-aliases.test.ts` (every kerfjs specifier the UX demo or its JSX transform loads must alias the repo source); `ui/src/components/forms/checkbox/`, `radio-group/`, and `switch/` (KF-5RCPT6: `Checkbox` with `wiring/wire-checkboxes.ts` syncing the native `indeterminate` property from `data-indeterminate` through a MutationObserver, a fieldset `RadioGroup` over a `choices` array, and a `role="switch"` `Switch`; each a native input invisibly over an aria-hidden drawn shape; unit tests `ui/tests/unit/toggle-controls.test.tsx`, browser `ui/tests/browser/toggle-controls.spec.ts`); `ui/src/components/forms/checkbox-group/` (KF-JJ80V3: `CheckboxGroup`, a fieldset of the package `Checkbox` over a `choices` array with an array `value`, laid out exactly like `RadioGroup` — box on the inline-start edge, 8px stack for the shared 28px pitch, wrapping horizontal row; `checkbox.css` owns the in-group hint and invalid-box context rules; unit `ui/tests/unit/checkbox-group.test.tsx`, browser `ui/tests/browser/checkbox-group.spec.ts`); `src/wiring/help-tags.ts` (installed by `select/register`, `popup-menu/register`, and the `help-tags/register` subpath from `src/wiring/help-tags-register.ts`; KF-9VNFSG moved it off `wa-tooltip`) shows one `aria-hidden` `popover="manual"` `.kui-help-tag` element, placed below its trigger by the shared floating-ui popup positioner and styled by an adopted zero-specificity stylesheet, on hover and keyboard focus, in one body-level `data-morph-skip` layer, for an icon-only Select or PopupMenu trigger or an `aria-label`-named icon-only `<button>`/link in a `ToolbarControlGroup` (skipped when it has a native `title` or its own `wa-tooltip for`); `ai/component-catalog.json` plus its schema are the shipped canonical component/decision metadata and exact `publicClasses` CSS-anatomy boundary, `scripts/sync-component-catalog.mjs` projects it deterministically into the typed `src/catalog/packages/catalog.generated.ts`, `scripts/check-component-integrations.mjs` validates every first-party component across package/build/barrel/CSS/demo/route/signature surfaces with a dry-run diff, `scripts/check-ui-change.mjs` synchronizes projections and runs change-local contract/unit/bundle/type/demo gates (its step plan lives in `scripts/lib/ui-change-plan.mjs`: the demo is built and measured through the same `demo:bundle` + `check-demo-bundle.mjs` pair `demo:build` runs, and every child runs on the invoking Node because gzip sizes depend on Node's bundled zlib) while `demo-bundle-budget.json` records exact reviewed gzip baselines and update reasons, measured on the `.nvmrc` Node major (KF-J1Z4VA: off that major, `check-demo-bundle.mjs` measures under it through `npx node@<major>` via `scripts/lib/demo-bundle-measure.mjs`; when that Node cannot run it refuses `--update-budget`, warns, and fails a size within `ZLIB_DRIFT_BYTES` of its budget), and `scripts/check-component-catalog.mjs` gates exports, delivery paths, relationships, Web Awesome manifest/declaration coverage, routes, CSS hooks, AI coverage, and links; `ux-demo/` is the production-backed catalog and lazy recipe library whose Playwright server always prebuilds current source and whose emitted source-freshness digest rejects stale focused runs; `ai-regressions/` plus `scripts/{prepare,score,check}-ai-regression*.mjs` provide the internal provider-neutral task corpus, catalog-aware AST/CSS/layout scorer, and model-free CI replay with legacy boundary mode for the hashes and conclusions recorded by historical measured runs; unit + bundle + three-engine browser suites live under `tests/`.
└── README.md
```

`ui/src/components/forms/choice-chips/choice-chips.css` owns the selected-pill
forced-colors treatment for radio, checkbox, and listbox modes. Its system
color and focus contract is checked in `ui/tests/unit/choice-chips.test.tsx`;
the rendered transitions and wide/narrow captures are in
`ui/tests/browser/choice-chips.spec.ts`.

TabBar action-zone composition is declared in
`ui/ai/component-composition-rules.json`: `trailing` and `end` each accept one
ToolbarControlGroup, Kerf Button, or Web Awesome button. The compiled contract
in `ui/ai/component-composition.json` drives the doctor and lint rule.

`ui/src/components/forms/text-field/text-field.tsx` forwards `min`, `max`, and
`step` to its native input only for `type="number"`; the numeric catalog
specimens and unit/browser checks live under `ui/ux-demo/demos/text-field.tsx`
and `ui/tests/{unit,browser}/text-field.*`.
The same component accepts `type="date"` and leaves picker and events to the
native input; its date specimen and tests live beside the numeric ones.
The `autofocus` prop forwards through shared native attributes to both input
and textarea, with browser checks for insertion and dialog opening.
Single-line fields also accept `shape="pill"`. A protected `data-shape` marker
selects the shared pill radius on the box and its focus outline. The compact
catalog specimen uses a native search input, with keyboard and geometry checks.

Kerf UI's stable single-root visual components explicitly forward native
`slot?: string` on every root branch for custom-element light-DOM projection.
The multi-root `ResizableRegion` and `CollapsiblePanel` intentionally omit it;
the single-root `CollapsiblePanelToggle` remains covered.

`ui/src/components/feedback/loading-spinner/loading-spinner.tsx` shares LucideIcon's named and positive numeric
`size` contract; its CSS keeps the omitted size at 1em and applies supplied
sizes through a private property.
`ui/src/components/media/lucide-icon/lucide-icon.tsx` accepts an optional typed foreground color for both outline stroke and solid fill, caches each icon node's child markup, and returns the identical `SafeHtml` for a repeated node and props (bounded at 64 variants per node); `ui/src/shared/styles/css-values.ts` mints semantic, variable, and custom CSS foregrounds.
`LucideIcon.inline` marks its SVG for inline-block layout so it can flow inside `Text` without changing size or accessible naming.

Web Awesome is an optional integration with no default role in guidance: `ui/docs/component-selection.md#web-awesome-integration` maps every overlapping `wa-*` element to its Kerf choice, `ui/docs/webawesome-migration.md` is the application migration guide, the catalog marks the 36 replaced elements `recommendation: "avoid"` with `prefer-kerf` alternatives, and `ui/ai/application-ui-profile.defaults.json` avoids each one (`KUI-L301`).

The optional `ui/src/webawesome.css` bridge also owns every rule for a raw `wa-button` / `wa-dropdown` placed in a Kerf container (ToolbarControlGroup, Toolbar trailing zone, popup surface, Workbench panel, ResizableRegion): component stylesheets name a Web Awesome element only inside a `:not()` exclusion (`css-ownership.test.ts` pins it), and `css-ownership.mjs` lets the bridge name Kerf classes only in rules that also name a Web Awesome element.

The optional `ui/src/webawesome.css` bridge gives filled badges a contrast-safe
quiet-fill/normal-text pair with two public override tokens, and maps Dialog
body padding to the 8px surface tier and footer padding to the 16px container
tier independently of Web Awesome's shared `--spacing`, with static guidance
and real-browser computed-style coverage. Its opt-in `wa-dialog.hide-actions` host class hides
the directly exported `header-actions` part for dialogs with another dismissal
affordance; the contract deliberately avoids unsupported chained shadow-part
selectors. Without that bridge, `ui/src/foundation.css`'s `var(--wa-*, fallback)`
fallbacks mirror its values, including each `light-dark()` pair, so every color
token and the focus ring keep the themed appearance; `ui/tests/browser/tone-contrast.spec.ts`
bundles `ui/tests/browser/fixtures/tone-text-cases.tsx` with and without the
bridge and asserts parity for every `--kui-color-*` token it parses from
`foundation.css` (plus the focus ring) in both schemes, and AA toned text.
The same spec bundles `ui/tests/browser/fixtures/glass-toolbar-group.tsx`
(glass `ToolbarControlGroup`s, `material="glass"`, over light, dark, and busy
backdrops) and holds rest, hover, and selected controls to AA over the
worst-case backdrop in three engines, plus the opaque reduced-transparency /
increased-contrast / static-effects and forced-colors fallbacks in Chromium;
`ui/tests/unit/toolbar-control-group-glass.test.tsx` pins the markup and CSS
contract (the glass fill reuses `--kui-chrome-material` /
`--kui-chrome-material-filter`).

`ui/tests/browser/no-network.spec.ts` (KF-WK5DEF: no CDN fetches by default) loads every `source: "kerf"` entry of `ui/ai/component-catalog.json` at its catalog route and fails on any request off the page's origin; the no-network guarantee and the Web Awesome icon-library note live in `ui/docs/webawesome-theme.md`, `ui/llms.txt`, and `ui/ai/skill.md`.

UI palette browser checks share `ui/tests/browser/painted-contrast.ts`, which
composites solid ancestor/component fills and foreground alpha in a browser
canvas, then uses the evaluator's WCAG contrast math.
`ui/tests/browser/painted-contrast.spec.ts` guards nested transparency, dark
backdrop transitions, modern CSS color syntax, shadow hosts, and low-contrast
rejection. Images, filters, and group opacity require separate visual review.

`ui/ai/components/` holds the generated assistant-facing markdown reference —
`README.md` (one-line index) plus one `<id>.md` page per catalog entry — rendered
by `ui/scripts/sync-component-docs.mjs` over `ui/scripts/lib/component-docs.mjs`
from the component and composition catalogs; `check:catalog` runs its `--check`
drift mode and `ui/tests/unit/component-docs.test.ts` covers the renderer
(fixture sections, stale/missing/orphaned detection, shipped pages in sync).
Its "render X instead" (`KUI-L103`) lines come from `ui/ai/component-class-owners.cjs`
— the single class-to-component rule that `eslint-plugin-kerfjs`'s
`ui-public-boundaries` also loads (beside `application-ui-profile-sync.cjs`);
`ui/tests/unit/component-class-owners.test.ts` covers the rule and
`eslint-plugin/tests/rules/ui-class-owners.test.js` pins that the lint and the
shipped pages agree for every cataloged class.

Within `ui/ai/`, the compatible selection catalog and package-qualified
composition projection (`component-composition.json`) are joined by `application-ui-profile.*`: shipped
package defaults, schema/types, asynchronous Node discovery, and synchronous
ESLint-compatible merge/validation APIs for workspace and directory policy.
The profile gate checks each layer against its then-effective catalog before
merge, preserving overridden parent catalog/reference failures, deterministic
source provenance, preference conflicts, and narrow exception scope.

Each composition entry's `content`
rules (`interactive` / per-export `exports`, each
`{ kind: root | contains, whenProps? }`; KF-0P9WWB: a control or link inside a
component whose root is one) are declared in `ui/ai/component-catalog.json` and
copied by `sync-component-composition.mjs`; `create-kerf-component` copies a
package's `composition.content` the same way, `scripts/lib/component-docs.mjs`
renders the rules into each `ai/components/*.md` page, and
`eslint-plugin-kerfjs`'s `ui-composition` rule reports them as `KUI-L205`.

`ui/ai/compile-time-contracts-v1.json` and its schema map stable `KUI-T###`
diagnostics to catalog identities, public imports, and emitted symbols. The one
positive/negative consumer fixture under `ui/tests/consumer-types/contracts/`
is compiled against source and again against declarations extracted from a real
`npm pack` tarball by `ui/scripts/check-packed-type-contracts.mjs`; the catalog
gate rejects missing imports/catalog keys/signatures or fixture drift.

`ui/analyzer/` provides the shipped `kerf-ui-analyze` static evaluator. It
combines per-source directory profile discovery with catalog boundaries and a
project-local relative CSS import graph, then emits portable text, JSON, or
SARIF `KUI-L###` findings for objective selector/token/layout ownership
violations plus conservative review findings. Its public report schema and unit,
bundle, and downstream-command tests pin deterministic diagnostics, exact
profile suppression, sibling-package isolation, changed-file import traversal,
shared-stylesheet multi-consumer policy, quoted and unquoted recursive imports,
exit behavior, generated/tool-owned directory exclusion, and a
zero-false-positive repository fixture. `ui/traversal-exclusions.mjs` is the
shared internal directory boundary used by analyzer discovery and every doctor
static/cache traversal, including ESLint global-ignore patterns derived from
the same directory-name source; `createUiTraversalFilter(root)` adds every
Git-ignored path (`git ls-files --ignored --directory`) to that boundary, so
gitignored generated output such as a local Playwright report never changes a
full scan. `ui/analyzer/loud-pairs.mjs` owns `KUI-L018`:
it resolves which `--wa-color-{tone}-on-loud` governs each loud-fill override
(same or ancestor scope, in the stylesheet or one co-loaded by the same entry),
computes per-scheme WCAG contrast for literal pairs, and accepts an unpaired
literal fill that clears 4.5:1 against the theme's default `on-loud`.
`ui/analyzer/selectors.mjs` is the selector parsing (complex-selector
compounds, `:has()` / `:not()` stripping, subject types) shared by the
package's `check:css-ownership` (`ui/scripts/lib/css-ownership.mjs` imports and
re-exports it) and the downstream component-ownership diagnostics.
`ui/analyzer/component-ownership.mjs` indexes the loaded composition catalogs
by public class, `data-component` value, themed Web Awesome tag, private
`--_<root>-*` prefix, and typed-prop token, and phrases the configuration and
component-gap guidance; the analyzer uses it for `KUI-L019` (a rule whose
subject is another package's component), `KUI-L020` (another component's
private variable), `KUI-L021` (a token a typed prop sets), and `KUI-L022` (a
hook class on a component's root, joined from TSX through the reachable CSS
import graph). Foreignness defaults to the nearest package name versus the
catalog entry package; opt-in component mode uses each entry's cataloged
`styleSources` and source module to protect siblings in the same package.
`ui/tests/unit/ui-analyzer-ownership.test.ts` pins
the reject/allow shapes, and the downstream analyzer/doctor integration suites
cover the CLI formats, the doctor repair loop, and a `create-kerf-component`
scaffold that passes its own `check:styles` while an app restyling its Counter
is reported.

`ui/doctor/` provides the shipped `kerf-ui-doctor` repair-loop API and CLI. The
analyzer and isolated Kerf ESLint stages share the caller's workspace root for
profile layers and exception targets while traversing only the selected package.
The doctor cache hashes ancestor profiles and their referenced catalogs so a
root policy edit invalidates a nested package's report.
`component-style-checks.mjs` pass checks paired JSX/TSX component root classes,
stylesheet filenames, and foreign component selectors (`KUI-D030`–`KUI-D032`).
The `copy-capitalization-checks.mjs` pass (`KUI-D040`, warning) reads string
and template literals (static words only; interpolations stand in as
letterless hole tokens) passed to known title-style label props: ToolbarText titles,
ListHeader, CatalogExample / CatalogExampleStack labels, PopupMenu items, choices, tabs, empty/banner titles, button and `Button` text,
FieldLabel, TextField / Select / RadioGroup field and group labels (Checkbox / Switch labels and RadioGroup choice labels are sentence-style option text and are not read), and the accessible names of icon-only controls (an icon-only Button's `ariaLabel`, PopupMenu `label`, SplitButton `optionsLabel`,
SearchField / TextField `clearLabel`, an icon-only button's `aria-label`), panel
toolbar `toggle: { action, name }` names, region and landmark names (Pane,
Workbench, Toolbar, ToolbarControlGroup, SunkenPanel, List, TabBar, NavStack,
CollapsiblePanel, FloatingToolbar, ResizableRegion labels, their nested
panel/toolbar/pane config labels, and landmark `aria-label`s), and raw
`wa-input` / `wa-select` / `wa-textarea` / `wa-checkbox-group` /
`wa-radio-group` labels. It
reports words left lowercase against Apple's title-style
rule (`ui/docs/writing.md`); `ui/tests/unit/ui-doctor-copy-capitalization.test.ts`
pins the word rules and prop coverage.
It resolves guaranteed base classes through templates, concatenation, local
constants, conditional branches, and joined class arrays; reads local catalog
`boundaries.rootClass`/`publicClasses` plus `styleSources` for declared aliases;
and treats same-module helpers as co-owners. Opaque class expressions remain
unclassified. Each finding carries a stable rule meaning so different source
messages do not create false `KUI-D003` identifier conflicts.
Its ESLint stage runs an isolated Kerf preset, projects each file's applicable
consumer core rules and `linterOptions`, discards only missing-definition
diagnostics for consumer-owned plugin directives, and retains unknown
`kerfjs/*` directives and all substantive lint findings. Its full-project pass
shares the analyzer/TypeScript/cache exclusion boundary, so generated `dist`,
coverage, dependency, cache, evidence, and nested worktree output cannot create
application diagnostics.

`ui/evaluator/` provides the shipped `kerf-ui-evaluate` browser evaluator and
`@kerfjs/ui/evaluator` API. It resolves the same project profile/catalogs, runs
six deterministic contexts in selected Playwright engines, and records stable
`KUI-B###` overflow, clipping, reachability, focus, keyboard, naming, contrast,
target-size, scrolling, alignment, and geometry diagnostics. Its v1 schema
separates hashed/retained screenshots and focused DOM/style evidence from the
suite-v3 human-visual rubric. Unit tests pin matrix/report/contrast logic; the
good/bad downstream fixtures run through Chromium, Firefox, and WebKit.

`resource().run()` applies its stale-generation guard to both promise rejections and synchronous fetcher throws; either failure form updates the current run to `failed` and resolves the returned promise with `undefined`.

Dangerous-URL screening normalizes attribute names to lowercase before checking the six URL-bearing families, so static and bound mixed-case spellings cannot bypass the shared screen.

History-router base stripping and link interception share an exact-or-segment-boundary predicate, preventing a base such as `/app` from claiming `/apple`.

Router named and wildcard captures decode through a fail-closed helper: malformed percent escapes return no-match so resolution can continue to a fallback without throwing.

`ai-assistant-configs` reports filesystem drift during plain lint without writing; its unusual cross-file installer/updater runs only for an explicit CLI `--fix`, with real ESLint API regression coverage for both modes.

The plugin's additive `recommended-ui` and `strict-ui` flat presets load the
installed `@kerfjs/ui` selection/composition catalogs and application profile
defaults. Their four UI rules enforce public CSS boundaries, cataloged
parent/Toolbar-zone composition, profile preferences, and required wiring.
Toolbar zones accept `KerfUiContent` directly; their cardinality facts come from the composition catalog. Wiring import aliases,
root/subpath namespaces, and valid helper sources come from the component catalog. The
ESLint 9/10 matrix also installs packed plugin/UI tarballs into a downstream
fixture so default asset resolution is tested outside the source tree.
Before updating a stale section, it validates the consumer's canonical hash against the manifest history for that exact version. Known untouched versions remain fixable; edited or historically unknown versions are forked and never overwritten. `scripts/ai-canonical-history.json` is the committed source ledger, and bundle sync carries its current hashes into `ai/manifest.json`.

`bindList` preflights every source snapshot for unique keys before reconciliation. Duplicate-key errors name the key and both indices; rejected `arraySignal` patches are drained and force the next valid state through snapshot recovery before granular patching resumes. A granular row-render exception also latches snapshot recovery for the next source notification, repairing a partially applied batch before patches resume.

## Public exports

Every export reachable via `import { ... } from 'kerfjs'`:

| Export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | From                                    | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `signal`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `reactive.ts`                           | Create a reactive value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `computed`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `reactive.ts`                           | Derive a read-only signal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `effect`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `reactive.ts`                           | Run on signal change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `batch`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `reactive.ts`                           | Coalesce multiple writes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `selector` (+ `Selector`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `selector.ts`                           | Keyed equality at O(1) per change: one subscription to the source, per-key boolean signals registered/released through signals-core's `watched`/`unwatched` hooks (shared core `utils/keyed-flags.ts`); a change flips only the previous and next keys                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `setSelector` (+ `SetSelector`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `set-selector.ts`                       | Set membership: per-key signals over a `ReadonlySet` signal; a write diffs old vs. new set and flips only added/removed members; same core as `selector`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `Signal<T>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `reactive.ts`                           | Type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ReadonlySignal<T>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `reactive.ts`                           | Type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `defineStore`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `store.ts`                              | Composable store factory                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `resetAllStores`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `store.ts`                              | Reset every registered store                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `Store<TState, TActions>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `store.ts`                              | Type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mount`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `mount.ts`                              | Render JSX into a DOM element via kerf's segment-aware diff                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `MountResult`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `mount.ts`                              | Type — what `mount()`'s render function can return (`SafeHtml \| string \| number \| boolean \| null \| undefined`, KF-119)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `morph`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `morph.ts`                              | KF-150 — one-shot in-place DOM reconciliation; same algorithm `mount()` uses, but doesn't subscribe to signals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `renderDocument`, `RenderDocumentOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `renderDocument.ts`                     | Pure SSR helper: prepend a configurable doctype (default `html`) to a `SafeHtml` or string document; no DOM dependency                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `each`, `EachOptions<T>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `each.ts`                               | Keyed list iteration; per-item HTML memo by object identity (+ optional key); `EachOptions<T>` (`{ cacheKey?, key? }`) is the type-only options-form export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `attr`, `AttrSpec<N,V>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `attr.ts`                               | Two overloads. **Static** `attr(name, value)` → `AttrSpec<N,V>` with `.name`, `.value`, `.selector`, `.attrs` (`{ readonly [name]: value }` — spreadable into JSX). **Dynamic** `attr<N,V=string>(name)` → factory `(value: V) => { readonly [name]: V }` for per-row data attributes; `V` defaults to `string`, specify both generics to constrain the value set. Both CSS-escape at creation time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `delegate<T>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `delegate.ts`                           | Event delegation; auto-promotes known non-bubblers (focus/blur/scroll/load/error/mouseenter/mouseleave) to capture, keeps `closest()` matching; generic `T extends Element` narrows the `target` arg; optional `{ match: 'closest' \| 'direct' }` (default `'closest'`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `delegateCapture<T>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `delegate.ts`                           | Explicit-capture escape hatch; `closest()`-style walk-up matching by default (unified with `delegate()`), passes the matched ancestor; same `T` generic; opt into strict `matches()` via `{ match: 'direct' }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `DelegateOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `delegate.ts`                           | Options for both delegation helpers: `{ match?: 'closest' \| 'direct' }` — `'closest'` (default) walks up via `closest()`, `'direct'` matches only `event.target`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `action`, `delegateActions`, `ActionHandler`, `DelegateActionsOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `actions.ts` (`kerfjs/actions` subpath) | The blessed data-action table idiom. `action(v)` → `attr('data-action', v)` AttrSpec; `delegateActions(root, event, table, opts?)` wires ONE `delegate()` on `[data-action]` and dispatches by the matched element's attribute value (unknown actions ignored; `opts.attr` overrides the attribute; `match` inherited from `DelegateOptions`). Returns a disposer; no per-instance state                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `overlay`, `confirm`, `prompt`, `form`, `choice`, `popover`, `positionAnchored`, `autoReposition`, `tooltip`, `toast` (+ `OverlayHandle`, `OverlayOptions`, `OverlayPresentation`, `OverlayCloseOptions`, `OverlayContent`, `DismissTrigger`, `ConfirmOptions`, `ConfirmRenderSlots`, `PromptOptions`, `PromptRenderSlots`, `FormField`, `FormOptions`, `FormRenderSlots`, `FormRenderField`, `FieldValidator`, `ChoiceAction`, `ChoiceOptions`, `ChoiceRenderSlots`, `PopoverOptions`, `PopoverPlacement`, `AnchorPositionOptions`, `TooltipContent`, `TooltipOptions`, `ToastContent`, `ToastOptions`, `ToastVariant`, `ToastHandle`) | `overlay.ts` (`kerfjs/overlay` subpath) | The blessed modal/overlay pattern. `choice<R>(msg, actions, opts?)` → `Promise<R\|null>` N-way dialog (defaultValue→Enter). `overlay(content, opts?)` → `{ el, close(result?, { instant? }?), result }` (wrapper + mount + dismissals + focus trap/restore, idempotent close); `confirm(msg, opts?)` → `Promise<boolean>`; `prompt(msg, opts?)` → `Promise<string\|null>`; `form(fields, opts?)` → `Promise<Record<string,string>\|null>` (window.confirm/window.prompt replacements + multi-field dialog, Enter-submit, inline validate; BYO renders require the provided input markers and reject malformed markup immediately); `popover(anchor, content, opts?)` → `OverlayHandle` (non-modal anchored overlay: position:fixed below/above w/ flip+clamp, dismiss-outside, reposition on scroll/resize); `toast(content, opts?)` → `ToastHandle` (`{ el, dismiss(options?) }`). **`native: true`** (opt-in, on the seven modal/popover/tooltip surfaces, not toast) hosts a modal in a `<dialog>.showModal()` and a non-modal in a `[popover]` (feature-detected, falls back to `<div>`; docs/19). **`presentation: 'bottom-sheet'`** (on `overlay` + the four promise dialogs) marks the wrapper `data-presentation="bottom-sheet"` and publishes the `visualViewport` keyboard overlap as `--kerf-keyboard-inset` while open (docs/19 §19.9); geometry stays app CSS. **`exitClass` / `exitDuration`** (same five) let CSS animate the overlay out: only the node's removal waits (subtree animations or the cap), reduced motion skips it (docs/19 §19.10). Structural only (no CSS); no per-instance framework state |
| `bindList`, `observeRowHeights` (+ `ListKey`, `ListSource`, `RowElement`, `RowHeight`, `BindListHandle`, `BindListOptions`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `list.ts` (`kerfjs/list` subpath)       | A distinct keyed list from `each()`: each row individually `mount()`ed (per-row fine-grained updates) + optional viewport virtualization (`rowHeight` a fixed `number`, a `(item,index)=>number` for app-declared variable heights, or `{ estimate }` for measured heights — app reports via the handle's `setHeight(key,px)` or `observeRowHeights(handle)`; kerf anchor-corrects scrollTop). `render` returns a `MountResult` (content mode) OR an `HTMLElement`/`{el, update?, dispose?}` (element mode — app owns the row element; kerf keys/moves/reuses it, refresh via update()). `bindList(parent, source, { key, render, tag?, before?, virtualize? })` → `BindListHandle` (disposer + `setHeight` + `container`); `virtualize` also takes `mode` (`'window'` default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `'content-visibility'` — keep every row in the DOM + set `content-visibility:auto`/`contain-intrinsic-size`, full find-in-page/a11y, browser skips off-screen layout; `setHeight`/`observeRowHeights`/`minRows` inert), `minRows` (render-all below N), `containerClass`/`containerId`, and re-windows on a parent `ResizeObserver`. `source` is a `signal<T[]>` or an `arraySignal`. For surgical per-row updates, app-owned row elements, or windowing; `each()` stays the default |
| `createRouter` (+ `RouteState`, `RouteComponent`, `RouteDef`, `NavigateOptions`, `RouterOptions`, `RouterHandle`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `router.ts` (`kerfjs/router` subpath)   | The "postcard router". `createRouter({ routes, mode?, base?, interceptLinks? })` → a handle: `route` (`ReadonlySignal<{path,params,query,hash}>`), `navigate(path,{replace?,state?})`, `back()`/`forward()`, `match(pattern)`→`ReadonlySignal<boolean>`, `activeClass(pattern,className)`, `outlet()`, `dispose()`. Matching: `:param` / trailing `*rest` / `*` catch-all (in order). `outlet()` = keyed morph (route change → wholesale page swap via `data-key`=matched pattern; param change → morph in place). Auto `<a href>` interception via `delegate()` (opt out per-link `data-router-ignore`/`rel=external`, or `interceptLinks:false`). Core stays router-free — opt-in, tree-shakeable; NO nested layouts/loaders/lazy/guards/SSR (compose those)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `attach` (+ `AttachSetup`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `attach.ts` (`kerfjs/attach` subpath)   | Bind a non-kerf widget's lifecycle to one existing node (a `data-morph-skip` host). NOT React `useEffect` — no dep array/re-run/scoping; closer to `connectedCallback`/`disconnectedCallback`. `attach(node, setup)` runs `setup(node)` now, waits through an initially-disconnected phase (including direct shadow-root insertion), then runs teardown once on later removal or explicit disposal. Explicit disposal also cancels a never-connected node's temporary connection watch. Re-creation via `kerfjs/remount`. DOM only, no core                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `remountOn` (+ `RemountKey`, `RemountOptions`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `remount.ts` (`kerfjs/remount` subpath) | The opposite of morph-by-default: `remountOn(parent, key, render, opts?)` replaces a subtree wholesale when `key` changes (dispose old mount + DOM, mount fresh); unchanged key → left alone. `key` is a signal or thunk. `opts.onMount(root)` binds widgets to the fresh DOM after each (re)mount (cleanup before the next remount). Names the `data-key=\`gen-${n}\``+`data-morph-skip`trick, for library-owned subtrees that must re-init on fresh DOM. Owns`parent`'s children until its idempotent disposer first runs; repeated calls leave later external content untouched                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `debounce`, `throttle`, `debouncedSignal` (+ `Debounced`, `Throttled`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `timing.ts` (`kerfjs/timing` subpath)   | The `let timer; clearTimeout; setTimeout` pattern blessed with `cancel()`/`flush()` ergonomics. `debounce(fn, ms)` trailing-edge; `throttle(fn, ms)` leading + one trailing per `ms`, with the cooldown active during callbacks so `cancel()` inside either edge resets it immediately and reentrant calls otherwise stay throttled; both callable + `cancel()`/`flush()`. `debouncedSignal(source, ms)` → a `ReadonlySignal<T>` trailing `source` by `ms` (live subscription, app-lifetime). `debounce`/`throttle` dependency-free; signals only otherwise                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `resource` (+ `Resource`, `ResourceState`, `ResourceOptions`, `ResourceStatus`, `ResourceProgress`, `ResourceFetcher`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `async.ts` (`kerfjs/async` subpath)     | Async-state container with a built-in stale-response guard. `resource<T, I=void>(options?)` → `{ value, run(fetcher), run(input,fetcher), reset() }`; `value` is a tracking read of `{status,data,error,progress,input,revision}`; `run()` owns the transitions + drops out-of-order responses; never rejects (error in `value.error`); `run(input,fetcher)` threads input to `value.input`; `options.cacheKey` = per-key SWR cache (introspect/evict via `cached(key)`/`cachedKeys()`/`clearCache(key?)`), `value.revision` = skip-redundant-paint hook (bumps only when data changes by `options.equals`); you write the fetch (Node/SSR + browser)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disposeScope`, `disposeSubtree`, `observeRemovals` (+ `Scope`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `scope.ts` (`kerfjs/scope` subpath)     | Tie disposers to an element's lifetime. `disposeScope(el)` → a WeakMap-keyed accumulating `Scope` (`add`/`mount`/`effect`/`delegate` register; `dispose()` best-effort + idempotent); `disposeSubtree(root)` sweeps root + descendants; `observeRemovals(root)` auto-disposes after permanent DOM removal while preserving same-root moves/reorders (returns disconnect). No module-level mutable state                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `toElement`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `toElement.ts`                          | JSX → DOM (SVG-aware)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `SafeHtml`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `jsx-runtime.ts`                        | The JSX result type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `JSXChildren`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `jsx-runtime.ts`                        | Canonical recursive component-content type matching runtime child semantics: SafeHtml, primitives, readonly signals, and readonly nested arrays                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `isSafeHtml`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `jsx-runtime.ts`                        | Cross-bundle type guard for `SafeHtml` (preferred over `instanceof`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `raw`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `jsx-runtime.ts`                        | Inject a pre-escaped HTML string, bypassing auto-escaping. Reach for it rarely — prefer escaping JSX / `html` / building `SafeHtml`. A dynamic arg is flagged by `no-raw-with-dynamic-arg`; acknowledge a genuinely-trusted one with an explicit `eslint-disable`. Not a sanitizer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `Fragment`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `jsx-runtime.ts`                        | JSX `<>...</>` tag; also re-exported from the barrel for manual composition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Plus, on the `kerfjs/html` subpath: `html` (tagged template — same runtime semantics as JSX, no build step; `HtmlValue` hole type; `_parseCount()` test hook), see `html.ts` above.

Plus, on the `kerfjs/array-signal` subpath:

| Export               | From              | Purpose                                                                                                                                                                   |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arraySignal`        | `array-signal.ts` | Factory for `ArraySignal<T>` — granular collection signal emitting typed patches                                                                                          |
| `ArraySignal<T>`     | `array-signal.ts` | Class (and type) — `update`/`insert`/`push`/`remove`/`move`/`replace` mutators + `value` snapshot read                                                                    |
| `ArrayPatch<T>`      | `array-signal.ts` | Type — patch event shape (`update`/`insert`/`remove`/`move`/`replace`)                                                                                                    |
| `ARRAY_SIGNAL_BRAND` | `array-signal.ts` | The `Symbol.for('kerfjs.ArraySignal')` brand symbol — exported so consumers that build their own collection types can opt into the brand and have `each()` recognize them |

The class is detected via `Symbol.for('kerfjs.ArraySignal')` (KF-95), not `instanceof`, so multiple bundle copies still interoperate. The `each()` runtime in the main barrel uses the brand to detect `arraySignal` arguments without importing the class.

Plus, on the `kerfjs/testing` subpath:

| Export               | From                                      | Purpose                                                                                                                                                            |
| -------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `clearStoreRegistry` | `store.ts` (re-exported via `testing.ts`) | Drop every registered store. Test-only — lets a unit-test file reset `defineStore`'s module-level `REGISTRY` between cases without re-importing the store modules. |

Plus, on the `kerfjs/dev` subpath:

| Export                                                                  | From                            | Purpose                                                                                                                                                               |
| ----------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enableWarnings`, `DevWarningOptions`                                   | `dev.ts` / `dev-warn-config.ts` | Switch individual opt-in diagnostics in browser code or override environment settings after installing the dev entry.                                                 |
| `DEV_HOOKS`, `devHooks`, `DevHooks`, `installDevHooks`, `clearDevHooks` | `dev.ts` / `dev-hooks.ts`       | Installed diagnostic hook set and test-isolation/override surface. Importing the subpath installs `DEV_HOOKS`; application code normally only calls `enableWarnings`. |

Plus, on the `kerfjs/jsx-runtime` subpath (re-exported types for declaration merging — KF-100):

| Export                                        | From           | Purpose                                                      |
| --------------------------------------------- | -------------- | ------------------------------------------------------------ |
| `KerfBaseAttrs`                               | `jsx-types.ts` | Shared attribute base for every typed element                |
| `KerfCustomElement`                           | `jsx-types.ts` | Loose attribute set for custom elements / web components     |
| `AttrLike<T>` / `AttrValue` / `DataAriaAttrs` | `jsx-types.ts` | Building blocks for project-specific intrinsic-element types |

The JSX runtime is a separate subpath export at `kerfjs/jsx-runtime`. It's referenced by tsconfig (`"jsxImportSource": "kerfjs"`); users do not import from it directly _unless_ they're declaration-merging custom-element types into `JSX.IntrinsicElements` (see `docs/8-api-reference.md` §8.5).
`kerfjs/jsx-dev-runtime` is an export-map alias to the same runtime declarations and implementation for JSX transforms that request the development-runtime name.

### `@kerfjs/ui` published subpath map

Every key in `ui/package.json` `exports` is listed here. The source column names the authored facade or asset; `dist/` is generated. Import a component from its own subpath to keep browser CSS scoped to that component.

| Published path                            | Source                                | Purpose                                               |
| ----------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| `@kerfjs/ui`                              | `ui/src/index.ts`                     | Main component and helper barrel.                     |
| `@kerfjs/ui/css-values`                   | `ui/src/css-values.ts`                | Typed CSS value builders.                             |
| `@kerfjs/ui/catalog-projection`           | `ui/catalog-projection.mjs`           | Projects component catalog data for tools.            |
| `@kerfjs/ui/vite-ux-review`               | `ui/vite-ux-review.mjs`               | Hosts contextual UX review capture in Vite.           |
| `@kerfjs/ui/lucide-icon`                  | `ui/src/lucide-icon.tsx`              | Renders or composes Lucide Icon UI.                   |
| `@kerfjs/ui/disclosure`                   | `ui/src/disclosure.tsx`               | Renders or composes Disclosure UI.                    |
| `@kerfjs/ui/disclosure-arrow`             | `ui/src/disclosure-arrow.tsx`         | Renders or composes Disclosure Arrow UI.              |
| `@kerfjs/ui/badge`                        | `ui/src/badge.tsx`                    | Renders or composes Badge UI.                         |
| `@kerfjs/ui/button`                       | `ui/src/button.tsx`                   | Renders or composes Button UI.                        |
| `@kerfjs/ui/chip`                         | `ui/src/chip.tsx`                     | Renders or composes Chip UI.                          |
| `@kerfjs/ui/toolbar`                      | `ui/src/toolbar.tsx`                  | Renders or composes Toolbar UI.                       |
| `@kerfjs/ui/toolbar-control-group`        | `ui/src/toolbar-control-group.tsx`    | Renders or composes Toolbar Control Group UI.         |
| `@kerfjs/ui/surface-scaffold`             | `ui/src/surface-scaffold.tsx`         | Renders or composes Surface Scaffold UI.              |
| `@kerfjs/ui/surface-scaffold/register`    | `ui/src/surface-scaffold-register.ts` | Registers Surface Scaffold custom elements.           |
| `@kerfjs/ui/floating-toolbar`             | `ui/src/floating-toolbar.tsx`         | Renders or composes Floating Toolbar UI.              |
| `@kerfjs/ui/toolbar-text`                 | `ui/src/toolbar-text.tsx`             | Renders or composes Toolbar Text UI.                  |
| `@kerfjs/ui/text`                         | `ui/src/text.tsx`                     | Renders or composes Text UI.                          |
| `@kerfjs/ui/list`                         | `ui/src/list.tsx`                     | Renders or composes List UI.                          |
| `@kerfjs/ui/row`                          | `ui/src/row.tsx`                      | Renders or composes Row UI.                           |
| `@kerfjs/ui/grid`                         | `ui/src/grid.tsx`                     | Renders or composes Grid UI.                          |
| `@kerfjs/ui/sized-region`                 | `ui/src/sized-region.tsx`             | Renders or composes Sized Region UI.                  |
| `@kerfjs/ui/spacer`                       | `ui/src/spacer.tsx`                   | Renders or composes Spacer UI.                        |
| `@kerfjs/ui/list-action-row`              | `ui/src/list-action-row.tsx`          | Renders or composes List Action Row UI.               |
| `@kerfjs/ui/list-item`                    | `ui/src/list-item.tsx`                | Renders or composes List Item UI.                     |
| `@kerfjs/ui/list-header`                  | `ui/src/list-header.tsx`              | Renders or composes List Header UI.                   |
| `@kerfjs/ui/list-inset-control`           | `ui/src/list-inset-control.tsx`       | Renders or composes List Inset Control UI.            |
| `@kerfjs/ui/list-inset-text`              | `ui/src/list-inset-text.tsx`          | Renders or composes List Inset Text UI.               |
| `@kerfjs/ui/content-item`                 | `ui/src/content-item.tsx`             | Renders or composes Content Item UI.                  |
| `@kerfjs/ui/resizable-region`             | `ui/src/resizable-region.tsx`         | Renders or composes Resizable Region UI.              |
| `@kerfjs/ui/wire-resizable-regions`       | `ui/src/wire-resizable-regions.ts`    | Wires Resizable Regions behavior.                     |
| `@kerfjs/ui/device-class`                 | `ui/src/device-class.ts`              | Classifies device capability for responsive behavior. |
| `@kerfjs/ui/tab-bar-item`                 | `ui/src/tab-bar-item.tsx`             | Renders or composes Tab Bar Item UI.                  |
| `@kerfjs/ui/catalog`                      | `ui/src/catalog.tsx`                  | Renders the component catalog.                        |
| `@kerfjs/ui/catalog-library`              | `ui/src/catalog-library.ts`           | Publishes Kerf UI and Web Awesome catalog manifests.  |
| `@kerfjs/ui/catalog-resources`            | `ui/src/catalog-resources.ts`         | Supplies catalog assets and metadata.                 |
| `@kerfjs/ui/analyzer`                     | `ui/analyzer/index.mjs`               | Analyzes UI source against component contracts.       |
| `@kerfjs/ui/analyzer/report.schema.json`  | `ui/analyzer/report.schema.json`      | Analyzer report JSON schema.                          |
| `@kerfjs/ui/doctor`                       | `ui/doctor/index.mjs`                 | Checks UI application structure and configuration.    |
| `@kerfjs/ui/doctor/config.schema.json`    | `ui/doctor/config.schema.json`        | Doctor configuration JSON schema.                     |
| `@kerfjs/ui/doctor/report.schema.json`    | `ui/doctor/report.schema.json`        | Doctor report JSON schema.                            |
| `@kerfjs/ui/evaluator`                    | `ui/evaluator/index.mjs`              | Evaluates UI output and evidence.                     |
| `@kerfjs/ui/evaluator/report.schema.json` | `ui/evaluator/report.schema.json`     | Evaluator report JSON schema.                         |
| `@kerfjs/ui/wire-catalog`                 | `ui/src/wire-catalog.ts`              | Wires Catalog behavior.                               |
| `@kerfjs/ui/tab-bar`                      | `ui/src/tab-bar.tsx`                  | Renders or composes Tab Bar UI.                       |
| `@kerfjs/ui/wire-tab-bars`                | `ui/src/wire-tab-bars.ts`             | Wires Tab Bars behavior.                              |
| `@kerfjs/ui/tab-panel`                    | `ui/src/tab-panel.tsx`                | Renders or composes Tab Panel UI.                     |
| `@kerfjs/ui/wire-scroll-dividers`         | `ui/src/wire-scroll-dividers.ts`      | Wires Scroll Dividers behavior.                       |
| `@kerfjs/ui/wire-overlay-sheets`          | `ui/src/wire-overlay-sheets.ts`       | Wires Overlay Sheets behavior.                        |
| `@kerfjs/ui/wire-list-reorder`            | `ui/src/wire-list-reorder.ts`         | Wires List Reorder behavior.                          |
| `@kerfjs/ui/wire-list-focus-scroll`       | `ui/src/wire-list-focus-scroll.ts`    | Wires List Focus Scroll behavior.                     |
| `@kerfjs/ui/wire-toolbar-visibility`      | `ui/src/wire-toolbar-visibility.ts`   | Wires Toolbar Visibility behavior.                    |
| `@kerfjs/ui/nav-stack`                    | `ui/src/nav-stack.tsx`                | Renders or composes Nav Stack UI.                     |
| `@kerfjs/ui/wire-nav-stack`               | `ui/src/wire-nav-stack.ts`            | Wires Nav Stack behavior.                             |
| `@kerfjs/ui/wire-pane-chrome`             | `ui/src/wire-pane-chrome.ts`          | Wires Pane Chrome behavior.                           |
| `@kerfjs/ui/wire-summary-rows`            | `ui/src/wire-summary-rows.ts`         | Wires Summary Rows behavior.                          |
| `@kerfjs/ui/wire-content-items`           | `ui/src/wire-content-items.ts`        | Wires Content Items behavior.                         |
| `@kerfjs/ui/split-view`                   | `ui/src/split-view.tsx`               | Renders or composes Split View UI.                    |
| `@kerfjs/ui/list-detail-dialog`           | `ui/src/list-detail-dialog.tsx`       | Renders or composes List Detail Dialog UI.            |
| `@kerfjs/ui/workbench-dialog`             | `ui/src/workbench-dialog.tsx`         | Renders or composes Workbench Dialog UI.              |
| `@kerfjs/ui/pane`                         | `ui/src/pane.tsx`                     | Renders or composes Pane UI.                          |
| `@kerfjs/ui/workbench`                    | `ui/src/workbench.tsx`                | Renders or composes Workbench UI.                     |
| `@kerfjs/ui/collapsible-panel`            | `ui/src/collapsible-panel.tsx`        | Renders or composes Collapsible Panel UI.             |
| `@kerfjs/ui/wire-sidebar`                 | `ui/src/wire-sidebar.ts`              | Wires Sidebar behavior.                               |
| `@kerfjs/ui/tab-navigator`                | `ui/src/tab-navigator.tsx`            | Renders or composes Tab Navigator UI.                 |
| `@kerfjs/ui/wire-tab-navigator`           | `ui/src/wire-tab-navigator.ts`        | Wires Tab Navigator behavior.                         |
| `@kerfjs/ui/wire-workbench`               | `ui/src/wire-workbench.ts`            | Wires Workbench behavior.                             |
| `@kerfjs/ui/progress-bar`                 | `ui/src/progress-bar.tsx`             | Renders or composes Progress Bar UI.                  |
| `@kerfjs/ui/progress-ring`                | `ui/src/progress-ring.tsx`            | Renders or composes Progress Ring UI.                 |
| `@kerfjs/ui/gauge`                        | `ui/src/gauge.tsx`                    | Renders or composes Gauge UI.                         |
| `@kerfjs/ui/loading-spinner`              | `ui/src/loading-spinner.tsx`          | Renders or composes Loading Spinner UI.               |
| `@kerfjs/ui/select`                       | `ui/src/select.tsx`                   | Renders or composes Select UI.                        |
| `@kerfjs/ui/skeleton`                     | `ui/src/skeleton.tsx`                 | Renders or composes Skeleton UI.                      |
| `@kerfjs/ui/sunken-panel`                 | `ui/src/sunken-panel.tsx`             | Renders or composes Sunken Panel UI.                  |
| `@kerfjs/ui/form`                         | `ui/src/form.tsx`                     | Renders or composes Form UI.                          |
| `@kerfjs/ui/wire-forms`                   | `ui/src/wire-forms.ts`                | Wires Forms behavior.                                 |
| `@kerfjs/ui/segmented-control`            | `ui/src/segmented-control.tsx`        | Renders or composes Segmented Control UI.             |
| `@kerfjs/ui/color-field`                  | `ui/src/color-field.tsx`              | Renders or composes Color Field UI.                   |
| `@kerfjs/ui/wire-color-fields`            | `ui/src/wire-color-fields.ts`         | Wires Color Fields behavior.                          |
| `@kerfjs/ui/color-picker`                 | `ui/src/color-picker.tsx`             | Renders or composes Color Picker UI.                  |
| `@kerfjs/ui/wire-color-pickers`           | `ui/src/wire-color-pickers.ts`        | Wires Color Pickers behavior.                         |
| `@kerfjs/ui/color-swatches`               | `ui/src/color-swatches.tsx`           | Renders or composes Color Swatches UI.                |
| `@kerfjs/ui/choice-chips`                 | `ui/src/choice-chips.tsx`             | Renders or composes Choice Chips UI.                  |
| `@kerfjs/ui/message-composer`             | `ui/src/message-composer.tsx`         | Renders or composes Message Composer UI.              |
| `@kerfjs/ui/wire-message-composers`       | `ui/src/wire-message-composers.ts`    | Wires Message Composers behavior.                     |
| `@kerfjs/ui/column-explorer`              | `ui/src/column-explorer.tsx`          | Renders or composes Column Explorer UI.               |
| `@kerfjs/ui/wire-column-explorer`         | `ui/src/wire-column-explorer.ts`      | Wires Column Explorer behavior.                       |
| `@kerfjs/ui/paged-view`                   | `ui/src/paged-view.tsx`               | Renders or composes Paged View UI.                    |
| `@kerfjs/ui/wire-paged-views`             | `ui/src/wire-paged-views.ts`          | Wires Paged Views behavior.                           |
| `@kerfjs/ui/tree-list`                    | `ui/src/tree-list.tsx`                | Renders or composes Tree List UI.                     |
| `@kerfjs/ui/wire-tree-list`               | `ui/src/wire-tree-list.ts`            | Wires Tree List behavior.                             |
| `@kerfjs/ui/tag-field`                    | `ui/src/tag-field.tsx`                | Renders or composes Tag Field UI.                     |
| `@kerfjs/ui/wire-tag-fields`              | `ui/src/wire-tag-fields.ts`           | Wires Tag Fields behavior.                            |
| `@kerfjs/ui/search-field`                 | `ui/src/search-field.tsx`             | Renders or composes Search Field UI.                  |
| `@kerfjs/ui/search-field-model`           | `ui/src/search-field-model.ts`        | Models search field query and state.                  |
| `@kerfjs/ui/wire-search-fields`           | `ui/src/wire-search-fields.ts`        | Wires Search Fields behavior.                         |
| `@kerfjs/ui/popup-menu`                   | `ui/src/popup-menu.tsx`               | Renders or composes Popup Menu UI.                    |
| `@kerfjs/ui/anchored-surface`             | `ui/src/anchored-surface.tsx`         | Renders or composes Anchored Surface UI.              |
| `@kerfjs/ui/popup-menu/register`          | `ui/src/popup-menu-register.ts`       | Registers Popup Menu custom elements.                 |
| `@kerfjs/ui/select/register`              | `ui/src/select-register.ts`           | Registers Select custom elements.                     |
| `@kerfjs/ui/help-tags/register`           | `ui/src/help-tags-register.ts`        | Registers Help Tags custom elements.                  |
| `@kerfjs/ui/webawesome`                   | `ui/src/webawesome.ts`                | Web Awesome JSX declaration boundary.                 |
| `@kerfjs/ui/summary-row`                  | `ui/src/summary-row.tsx`              | Renders or composes Summary Row UI.                   |
| `@kerfjs/ui/split-button`                 | `ui/src/split-button.tsx`             | Renders or composes Split Button UI.                  |
| `@kerfjs/ui/edge-activity-indicator`      | `ui/src/edge-activity-indicator.tsx`  | Renders or composes Edge Activity Indicator UI.       |
| `@kerfjs/ui/combobox`                     | `ui/src/combobox.tsx`                 | Renders or composes Combobox UI.                      |
| `@kerfjs/ui/wire-comboboxes`              | `ui/src/wire-comboboxes.ts`           | Wires Comboboxes behavior.                            |
| `@kerfjs/ui/file-picker`                  | `ui/src/file-picker.tsx`              | Renders or composes File Picker UI.                   |
| `@kerfjs/ui/wire-file-pickers`            | `ui/src/wire-file-pickers.ts`         | Wires File Pickers behavior.                          |
| `@kerfjs/ui/text-field`                   | `ui/src/text-field.tsx`               | Renders or composes Text Field UI.                    |
| `@kerfjs/ui/wire-text-fields`             | `ui/src/wire-text-fields.ts`          | Wires Text Fields behavior.                           |
| `@kerfjs/ui/slider`                       | `ui/src/slider.tsx`                   | Renders or composes Slider UI.                        |
| `@kerfjs/ui/wire-sliders`                 | `ui/src/wire-sliders.ts`              | Wires Sliders behavior.                               |
| `@kerfjs/ui/checkbox`                     | `ui/src/checkbox.tsx`                 | Renders or composes Checkbox UI.                      |
| `@kerfjs/ui/checkbox-group`               | `ui/src/checkbox-group.tsx`           | Renders or composes Checkbox Group UI.                |
| `@kerfjs/ui/radio-group`                  | `ui/src/radio-group.tsx`              | Renders or composes Radio Group UI.                   |
| `@kerfjs/ui/switch`                       | `ui/src/switch.tsx`                   | Renders or composes Switch UI.                        |
| `@kerfjs/ui/wire-checkboxes`              | `ui/src/wire-checkboxes.ts`           | Wires Checkboxes behavior.                            |
| `@kerfjs/ui/wire-choice-chips`            | `ui/src/wire-choice-chips.ts`         | Wires Choice Chips behavior.                          |
| `@kerfjs/ui/selection`                    | `ui/src/selection.ts`                 | Selection state and helpers.                          |
| `@kerfjs/ui/scroll-effect`                | `ui/src/scroll-effect.tsx`            | Renders or composes Scroll Effect UI.                 |
| `@kerfjs/ui/backdrop-image`               | `ui/src/backdrop-image.tsx`           | Renders or composes Backdrop Image UI.                |
| `@kerfjs/ui/content-swap`                 | `ui/src/content-swap.tsx`             | Renders or composes Content Swap UI.                  |
| `@kerfjs/ui/column-track`                 | `ui/src/column-track.tsx`             | Renders or composes Column Track UI.                  |
| `@kerfjs/ui/wire-column-tracks`           | `ui/src/wire-column-tracks.ts`        | Wires Column Track `start` (opening column) behavior. |
| `@kerfjs/ui/corner-status`                | `ui/src/corner-status.tsx`            | Renders or composes Corner Status UI.                 |
| `@kerfjs/ui/wire-corner-status`           | `ui/src/wire-corner-status.ts`        | Wires Corner Status behavior.                         |
| `@kerfjs/ui/state-banner`                 | `ui/src/state-banner.tsx`             | Renders or composes State Banner UI.                  |
| `@kerfjs/ui/empty-state`                  | `ui/src/empty-state.tsx`              | Renders or composes Empty State UI.                   |
| `@kerfjs/ui/value-table`                  | `ui/src/value-table.tsx`              | Renders or composes Value Table UI.                   |
| `@kerfjs/ui/value-preview`                | `ui/src/value-preview.tsx`            | Renders or composes Value Preview UI.                 |
| `@kerfjs/ui/editor-frame`                 | `ui/src/editor-frame.tsx`             | Renders or composes Editor Frame UI.                  |
| `@kerfjs/ui/unstyled`                     | `ui/src/index.ts`                     | Main component barrel without automatic styles.       |
| `@kerfjs/ui/ai/*`                         | `ui/ai/*`                             | Published AI guidance and catalog assets.             |
| `@kerfjs/ui/docs/*`                       | `ui/docs/*`                           | Published component documentation.                    |

CSS exports are grouped below. Each `@kerfjs/ui/<name>.css` maps to `ui/src/<name>.css`; `ui/scripts/build-css.mjs` emits its published `ui/dist/styles/<name>.css`. Foundation, document, overlay, layout, and component styles use the same rule:

- `@kerfjs/ui/foundation.css`, `@kerfjs/ui/document.css`, `@kerfjs/ui/overlay-sheet.css`, `@kerfjs/ui/overlay-toast.css`, `@kerfjs/ui/overlay-tooltip.css`, `@kerfjs/ui/layout.css`, `@kerfjs/ui/webawesome.css`, `@kerfjs/ui/styles.css`
- `@kerfjs/ui/lucide-icon.css`, `@kerfjs/ui/badge.css`, `@kerfjs/ui/button.css`, `@kerfjs/ui/chip.css`, `@kerfjs/ui/disclosure-arrow.css`, `@kerfjs/ui/disclosure.css`, `@kerfjs/ui/toolbar.css`, `@kerfjs/ui/toolbar-control-group.css`
- `@kerfjs/ui/surface-scaffold.css`, `@kerfjs/ui/floating-toolbar.css`, `@kerfjs/ui/toolbar-text.css`, `@kerfjs/ui/text.css`, `@kerfjs/ui/list.css`, `@kerfjs/ui/row.css`, `@kerfjs/ui/grid.css`, `@kerfjs/ui/sized-region.css`
- `@kerfjs/ui/spacer.css`, `@kerfjs/ui/list-action-row.css`, `@kerfjs/ui/list-item.css`, `@kerfjs/ui/list-header.css`, `@kerfjs/ui/list-inset-control.css`, `@kerfjs/ui/list-inset-text.css`, `@kerfjs/ui/content-item.css`, `@kerfjs/ui/resizable-region.css`
- `@kerfjs/ui/tab-bar-item.css`, `@kerfjs/ui/catalog.css`, `@kerfjs/ui/tab-bar.css`, `@kerfjs/ui/tab-panel.css`, `@kerfjs/ui/nav-stack.css`, `@kerfjs/ui/split-view.css`, `@kerfjs/ui/list-detail-dialog.css`, `@kerfjs/ui/workbench-dialog.css`
- `@kerfjs/ui/pane.css`, `@kerfjs/ui/workbench.css`, `@kerfjs/ui/collapsible-panel.css`, `@kerfjs/ui/tab-navigator.css`, `@kerfjs/ui/loading-spinner.css`, `@kerfjs/ui/progress-bar.css`, `@kerfjs/ui/progress-ring.css`, `@kerfjs/ui/gauge.css`
- `@kerfjs/ui/select.css`, `@kerfjs/ui/popup-menu.css`, `@kerfjs/ui/anchored-surface.css`, `@kerfjs/ui/skeleton.css`, `@kerfjs/ui/sunken-panel.css`, `@kerfjs/ui/form.css`, `@kerfjs/ui/segmented-control.css`, `@kerfjs/ui/choice-chips.css`
- `@kerfjs/ui/color-swatches.css`, `@kerfjs/ui/color-picker.css`, `@kerfjs/ui/color-field.css`, `@kerfjs/ui/message-composer.css`, `@kerfjs/ui/search-field.css`, `@kerfjs/ui/column-explorer.css`, `@kerfjs/ui/paged-view.css`
- `@kerfjs/ui/tree-list.css`, `@kerfjs/ui/tag-field.css`, `@kerfjs/ui/state-banner.css`, `@kerfjs/ui/corner-status.css`, `@kerfjs/ui/column-track.css`, `@kerfjs/ui/content-swap.css`, `@kerfjs/ui/scroll-effect.css`, `@kerfjs/ui/backdrop-image.css`
- `@kerfjs/ui/file-picker.css`, `@kerfjs/ui/text-field.css`, `@kerfjs/ui/checkbox.css`, `@kerfjs/ui/checkbox-group.css`, `@kerfjs/ui/slider.css`, `@kerfjs/ui/radio-group.css`, `@kerfjs/ui/switch.css`, `@kerfjs/ui/combobox.css`
- `@kerfjs/ui/edge-activity-indicator.css`, `@kerfjs/ui/split-button.css`, `@kerfjs/ui/summary-row.css`, `@kerfjs/ui/empty-state.css`, `@kerfjs/ui/value-table.css`, `@kerfjs/ui/value-preview.css`, `@kerfjs/ui/editor-frame.css`

## Build outputs

`npm run build` → `tsup` → `dist/`. TypeScript is dual-track (KF-375): the native **TypeScript 7** compiler — installed as the `typescript7` npm alias, invoked as `node node_modules/typescript7/bin/tsc` — runs every typecheck gate (`npm run typecheck` and the three `-p` dist-typing gates plus the docs-examples compile), while `typescript@6` (the JS-API bridge; native 7 ships no JS API) remains the resolvable `typescript` package for tsup's `.d.ts` emit and typescript-eslint (whose peer range caps at `<6.1.0`). `tsup.config.ts` sets `dts.compilerOptions.ignoreDeprecations: '6.0'` because tsup hardcodes the TS-7-removed `baseUrl` into its dts build — the waiver lives there, not in tsconfig.json.

Outputs:

- Fifteen ESM entry shims with declarations and source maps: `index`, `jsx-runtime`, `testing`, `array-signal`, `html`, `actions`, `overlay`, `scope`, `async`, `list`, `router`, `timing`, `remount`, `attach`, and `dev`.
- `dist/index.js` is ~16 KB min+gz including `@preact/signals-core`; see `bench/results.md` for measured consumer shapes.
- `dist/chunk-*.js` — shared chunks emitted by tsup's code splitting. Entries import shared modules (`SafeHtml`, the store registry, etc.) from these chunks so each module-level value exists exactly once at runtime. Do not import chunks directly; consumers always use named entry points.

`tsup.config.ts` runs with `splitting: true` (KF-14 / KF-15) — without it, esbuild bundles each entry independently, which both duplicates shared classes (breaking `instanceof` checks across entries) and tree-shakes shared module-level state into broken stubs.

Entry outputs share chunks where tsup finds common code; some entries also retain substantial entry-local implementation. That keeps the cross-bundle brand symbols (`Symbol.for('kerfjs.SafeHtml')`, `Symbol.for('kerfjs.ArraySignal')`) addressing exactly one class identity per kerf copy.

Runtime dep (`@preact/signals-core`) is external — consumers' bundlers pick it up from their own `node_modules`.

`ui/src/components/surfaces/list-detail-dialog/list-detail-dialog.tsx` (`@kerfjs/ui/list-detail-dialog`, CSS entry `ui/src/list-detail-dialog.css` importing the DialogSurface, SplitView, NavStack, Pane, and toolbar stylesheets) renders `ListDetailDialog`: a header-less `DialogSurface` whose body is a `SplitView` of two `Pane` columns (title, actions, and close in the detail column's toolbar), or a full-screen compact `NavStack` drill-down; it re-exports `openDialog` / `closeDialog`. Requirements live in `ui/docs/list-detail-dialog.md`; catalog route `?component=list-detail-dialog` (`ui/ux-demo/demos/list-detail-dialog.tsx`), recipe `ui/ux-demo/recipes/list-detail-dialog.tsx`. Tests: `ui/tests/unit/list-detail-dialog.test.tsx`, `ui/tests/browser/list-detail-dialog.spec.ts`.

`ui/src/components/surfaces/workbench-dialog/workbench-dialog.tsx` (`@kerfjs/ui/workbench-dialog`, CSS entry `ui/src/workbench-dialog.css` importing the stylesheets it renders) renders `WorkbenchDialog`: a header-less `DialogSurface` around a `Workbench` whose `mainToolbar.end` holds the close control. Docs `ui/docs/workbench-dialog.md`; catalog route `?component=workbench-dialog` (`ui/ux-demo/demos/workbench-dialog.tsx`, wired with `wireWorkbench`). Tests: `ui/tests/unit/workbench-dialog.test.tsx`, `ui/tests/browser/workbench-dialog.spec.ts`.

`npm --prefix ui run build` independently emits the ESM/type entry shims for
`@kerfjs/ui`, compiles pixel-first `remify(<px>)` author CSS into standard
`dist/styles/*.css`, then derives component-to-component reachability from
source imports and generates `dist/browser/*.js` wrappers
(`ui/scripts/build-browser-entries.mjs` over `ui/scripts/lib/browser-entry-styles.mjs`,
which walks value imports and re-exports, parent-relative ones included, and expands
pure `@import` aggregates such as `catalog.css`). A browser component
subpath imports the foundation, its own compiled CSS, and reachable subcomponent
CSS; unrelated styles remain unreachable. Composites (`catalog`, `workbench`,
`nav-stack`, `split-view`, `tab-navigator`, `collapsible-panel`) get wrappers too, so
their internally rendered components (Pane, Toolbar, List, …) bring their styles.
The 5.0 public surface omits the deprecated `tab-scaffold` and
`wire-tab-scaffold` JS subpaths and `tab-scaffold.css` export; the internal
owner now lives in `components/navigation/tab-navigator/`, while rendered DOM
hooks remain stable.
`ui/tests/bundle/consumer-bundle.test.ts` fails when a module subpath reaches
component CSS without a `browser` condition (`wire-*` helpers and the type-only
`webawesome` are exempt) or when a wrapper misses the stylesheet of any module
esbuild resolves into that subpath's source graph. The root barrel,
`@kerfjs/ui/unstyled`, and Node/SSR resolution remain CSS-free. `kerfjs` and
optional Web Awesome stay external; explicit CSS subpaths and the deliberate
full `styles.css` layer export compiled output, while source styles are not
published. The package's consumer-bundle gate proves those CSS boundaries,
root-barrel JavaScript tree-shaking, Lucide tree-shaking (a `LucideIcon` + `Star`
consumer ships only `star`, `NavStack` only `chevron-left`, and `dist/` imports
`lucide` only as a bare named-import external), and that `Select` stays registration-free
until `@kerfjs/ui/select/register` is imported. The root declaration barrel
also exports the CSS-free `css-values` builders and brands; source and packed
contracts keep lengths, flex shorthands, and colors distinct from one another
and from intermediate expressions. List gaps, List flex, Skeleton dimensions,
and Select choice colors accept only their property-specific contracts. It
also re-exports every named TabBarItem, TabBar, ToolbarControlGroup, and Select
presentation axis; the source and packed consumer contract compile the same
type-only import fixture. `@kerfjs/ui` Select (KF-CF0FEN: no longer
`wa-select`) renders a `kui-select` root, a native trigger `<button
role="combobox">`, and a `popover="manual"` listbox of `role="option"` rows;
`ui/src/components/forms/select/internal/select-element.ts` is the light-DOM,
form-associated `kui-select` element (value, name, form submit/reset) and
`internal/select-controller.ts` the document listeners `select/register`
installs (open, floating-ui placement, keyboard and typeahead, choose, bulk
actions, dismissal); `model/select-summary.ts` summarizes a multiple
selection. Value-keyed custom selected content is replaced when the
controlled selection changes. A nonempty `label`, or otherwise `ariaLabel`,
names the trigger without adding geometry, also with custom selected content.
See [`ui/docs/accessibility.md`](../../ui/docs/accessibility.md#select).
`hint` renders persistent supporting text below the control as the trigger's
`aria-description`; `placeholderText` remains the empty value inside the
closed control, and loading placeholders retain the visible hint.
Unit coverage: `ui/tests/unit/select-controller.test.tsx`,
`ui/tests/unit/select-summary.test.ts`.
Placeholders change only their unknown values: `ui/src/skeleton.css` keeps a
`[data-placeholder="true"]` control `disabled` but undimmed (including Web
Awesome's native `button:disabled`), `ui/tests/browser/placeholder-chrome.spec.ts`
diffs the Loading Inspector recipe's loading and loaded chrome, and
`ui/tests/browser/placeholder-fixture.spec.ts` renders every placeholder
component live and as a placeholder from identical props
(`ui/tests/browser/fixtures/placeholder-chrome-cases.tsx`) and diffs each
element's rect and computed chrome by structural path, excluding value slots.
`TabBarItem.rootAttributes` uses the shared extension filter to accept only domain
`data-*` values while protecting component/action/identity/selection and
wire-owned drag/drop markers case-insensitively. `TabBarItem.closeIcon` and
`ResizableRegion.handleIcon` replace decorative SafeHtml content without
moving interaction or lifecycle ownership out of their existing controls and
disposer-returning wiring. `TabBar.end` provides a separately pinned far-edge
action while an adjacent `trailing` action follows its shrinkable, horizontally
scrolling tabs; the component owns that split geometry. `TabBarItem.dropTarget`
paints its highlight through public tokens independently of `aria-selected`,
while `nameOverflow="visible"` removes the label width cap and ellipsis (a
visible tab wider than its whole strip caps at the strip and ellipsizes with a
title, KF-0M3ZPT) and
`nameTruncate="start" | "middle"` (KF-SDNA0Z: tail-preserving names) moves the
ellipsis so a name's tail stays visible, naming the tab with `aria-label`. The
middle split is `ui/src/shared/text/split-middle.ts`, shared with Text.
Fixed controls compose through `TabBar.leading`, `trailing`, and `end` outside
the scrolling tablist; ordinary tabs have no pinned/sticky special case.
Snap geometry and selection reveal use the strip's inline-start edge.
`wireTabBars` resolves replacement focus by logical
bar/tab identity after automatic keyboard activation synchronously rerenders a strip.
Unit coverage in `ui/tests/unit/wire-tab-bars.test.ts` and the real-browser
`ui/tests/browser/tab-bar-controlled-focus.spec.ts` cover repeated Arrow/Home/End
transitions and duplicate tab IDs in independent bars.
Its root `MutationObserver` re-measures only the bars a batch touched (a change
inside a bar, an inserted bar, a `dir` change above one), and one
`ResizeObserver` serves snap strips, so unrelated content
mutations do no style or layout reads (KF-8H2MH2).
Snap strips carry no native `scroll-snap-type`: on `scrollend` (or a 150ms quiet
fallback) the wiring glides to the next whole-tab start in the direction of
travel from where the strip last rested, instantly under reduced motion
(KF-AR6BVR: mandatory snapping returned partial WebKit trackpad scrolls to the
previous tab). `ui/tests/browser/tab-bar-snap-settle.spec.ts` drives partial
wheel scrolls both ways in real engines.
`ui/src/components/navigation/tab-bar/wiring/tab-bar-fit.ts` (internal,
`trackTabBarFit`) backs `wireTabBars`' optional `onFitChange`. It observes each
bar, its strip, tabs, and trailing and end zones only when the option is passed,
measures on the next frame, and reports a `TabBarFit` per bar element when a
rounded value changes (KF-XFG3FZ). `ui/tests/unit/wire-tab-bars-fit.test.ts`
covers report, dedupe, mutation, re-render, dispose, and no-ResizeObserver
paths. `ui/tests/browser/tab-bar-fit.spec.ts` drives the catalog's adaptive
end-action example through narrow and wide viewports;
`ui/tests/browser/tab-bar-adjacent-fit.spec.ts` (fixture
`fixtures/tab-bar-adjacent-fit.tsx`) checks `barWidth` and `endFree` against real
adjacent-placement layout and a bar-only resize (KF-3A0DBM).
`ui/tests/browser/tab-bar-padded-reveal.spec.ts` (fixture
`fixtures/tab-bar-padded-reveal.tsx`) selects the end tabs of a bordered,
padded, non-snap content strip in both directions and checks they land at the
scroll range's ends inside the padding (KF-6YXHHD: the non-snap reveal measured
the border box).
KF-XJPZJ3's transition tests cover a dragged tab replaced during a render,
`data-tab-bar-id` rename and re-entry, open Select and PopupMenu item removal;
the invalid-inspector-draft case is tracked separately in KF-0Y88XZ.
`ui/src/wiring/wire-scroll-dividers.ts` (`@kerfjs/ui/wire-scroll-dividers`,
`wireScrollDividers(root, { targets? })`) makes the divider between pinned chrome
and scrolling content scroll state: it pairs every `.kui-pane` content slot with
its header/footer, each `NavStack`'s top chrome / bottom toolbar and each
`TabNavigator` bar with whatever scrolls in the active view or scene (the region,
or through a chrome-free sole child a `Pane` content / nested layout region),
every `TabBar` strip, and app-owned id `targets`, and writes
only `data-scroll-overflow` (scroller) / `data-scroll-divider` (chrome); `Pane`
(`chromeDividers`: `scroll`/`always`/`none`), `NavStack` and `TabNavigator`
(the same `chromeDividers`, rendered as `data-chrome-dividers` on the layout
root; `SplitView` forwards it via `compactStack`), `TabBar`, `Toolbar`, and `List` draw from them in their own CSS. `Toolbar.dividerSides` defaults to `''`, and the
Workbench / CollapsiblePanel / Catalog toolbars place no dividers of their own;
`wireCatalog` installs the wiring. A per-document controller combines overlapping
registrations and keeps one attribute writer through independent disposer calls;
mutation-driven re-measures run after the frame's layout through a
`ResizeObserver`-watched probe under the root element, never in the mutation
callback or an animation frame (KF-4XYQ95);
the same wiring measures every overlay Pane header (`Pane.headerPresentation="overlay"`, fixed chrome) with its `ResizeObserver` and publishes its border-box height as `--kui-scroll-clearance-block-start` (inline, on the Pane root), a classic content scrollbar's inline size as `--kui-pane-scrollbar-inline-size` (the header's `margin-inline-end`, so it leaves the scrollbar uncovered), plus the `data-header-overlay="measured"` gate, restored by a per-pane `MutationObserver` after a morph; the gate moves the header into the content cell and the content clears it (`pane.css`), and the header paints the foundation's `--kui-chrome-material` / `--kui-chrome-material-filter` (unit tests in `ui/tests/unit/wire-scroll-dividers.test.ts`, three-engine geometry and contrast in `ui/tests/browser/overlay-header.spec.ts`, the classic-scrollbar inset in `ui/tests/browser/overlay-header-classic-scrollbar.spec.ts` (Chromium/WebKit) with fixture `ui/tests/browser/fixtures/overlay-header.tsx`) (KF-DT6C3F: overlay header publishes block-start clearance); the UI selection catalog names `wireCatalog` as a `wireScrollDividers` provider
for `ui-wiring`. Unit transition matrix in
`ui/tests/unit/wire-scroll-dividers.test.ts`; three-engine geometry and
computed-style coverage in `ui/tests/browser/scroll-dividers.spec.ts` with the
fixture `ui/tests/browser/fixtures/scroll-dividers.tsx`. See docs/23 §3.7.
`ui/src/wiring/wire-list-reorder.ts` (`@kerfjs/ui/wire-list-reorder`,
`wireListReorder(root, { onReorder })` + `reorderListItems`) wires native
drag-and-drop and Alt+Shift+ArrowUp/ArrowDown reordering for `draggable`
`ListItem` / `ListItemLink` / `ListActionRow` rows within their `List`
(`data-list-id` names it); a selected or pressed row carries every selected row,
and it paints the same `data-dragging` / `data-drop-position` attributes the
rows' `dragging` / `dropPosition` props render (KF-HWYE11, drag-to-reorder list
rows). `ui/src/shared/dom/draggable.ts` holds the shared native `draggable`
value rule (never true on a placeholder). Unit coverage in
`ui/tests/unit/wire-list-reorder.test.ts` and
`ui/tests/unit/list-row-reorder-props.test.ts`; Chromium drag/keyboard and
geometry coverage in `ui/tests/browser/list-reorder.spec.ts`.
`ui/src/components/collections/summary-row/wiring/wire-summary-rows.ts`
(`@kerfjs/ui/wire-summary-rows`, `wireSummaryRows(root)`) gives `SummaryRow`
options in a `List selectionMode="single"` listbox one roving Tab stop,
Up/Down/Home/End focus movement, and Enter/Space selection through the
option's delegated click (KF-3WS7RR, Kerf-owned listbox keyboard). It and
`wireContentItems` (multi-select grid rows and single-select listbox options)
share `ui/src/shared/dom/roving-tabindex.ts` (the per-container roving stop,
restored after re-renders) and `ui/src/shared/dom/key-activation.ts` (Enter now,
Space on release, modifiers mirrored on the click). Both skip a key event that
is already `defaultPrevented`, which is the app's override hook. Unit coverage
in `ui/tests/unit/wire-summary-rows.test.tsx` and
`ui/tests/unit/content-item-interaction.test.tsx`; three-engine keyboard
coverage in `ui/tests/browser/summary-row.spec.ts` and
`ui/tests/browser/content-item-interaction.spec.ts`. The `wireSidebar`
compact overlay and Workbench's overlay rails share
`ui/src/shared/dom/tab-trap.ts` (`moveTrappedTab`): every Tab and Shift+Tab
moves explicitly among the panel's stops, wrapping at either end, with a
named radio group as one stop, because macOS WebKit's plain Tab skips
buttons (KF-ZYWBMY). Unit coverage in `ui/tests/unit/tab-trap.test.ts`;
a WebKit-sensitive full Tab lap in
`ui/tests/browser/collapsible-sidebar-recipe.spec.ts`.
`ui/src/components/collections/list/wiring/wire-list-focus-scroll.ts`
(`@kerfjs/ui/wire-list-focus-scroll`, `wireListFocusScroll(root)`) scrolls a
`:focus-visible` element inside a `scrollable` List into view (`block`/`inline`
`nearest`, honoring the List's ring-room scroll padding) only when its focus
ring crosses the clip; pointer focus is left alone. It exists because Firefox and
WebKit `focus()` leave a partly hidden row clipped (KF-VA0WDK, opt-in focus
scroll for scrollable Lists). Unit coverage in
`ui/tests/unit/wire-list-focus-scroll.test.ts`; three-engine keyboard and
pointer coverage in `ui/tests/browser/result-picker.spec.ts`.
`SearchField.trailingAction` renders the compact clear-button-matched trailing icon button with optional `expanded`/`pressed` (exclusive) ARIA state, `controls`, `haspopup`, and domain `data-*` `attributes`; `ui/tests/browser/search-field-trailing-presentations.spec.ts` (fixture `fixtures/search-field-trailing-presentations.tsx`) pins its geometry and state across the standalone, form-field, and toolbar-group presentations.
`SearchField.resultText` (KF-8CDT8B: in-field find readout such as "3 of 12") renders a quiet `.kui-search-field__result` column between the editor and Clear that ellipsizes, then wraps out of view, before the editor's 4rem floor gives way, plus a component-owned `data-morph-skip` polite live region; `ui/src/components/forms/search-field/wiring/announce-search-results.ts` (`watchSearchFieldResults`, installed by `wireSearchFields`) copies the readout into it once it has been unchanged for `SEARCH_RESULT_ANNOUNCE_DELAY` (500ms), and adds or drops the readout id in the morph-skipped editor's `aria-describedby` when a readout appears in or leaves a rendered field (KF-H3PNKB). Tests: `ui/tests/unit/search-field-result.test.tsx`, `ui/tests/browser/search-field-result.spec.ts`; demo: the SearchField page's Find Readout example.
`wireSearchFields` captures managed clear before app handlers, suppresses the
transient replacement blur, and restores the current editor at its mutation checkpoint
before the next input task, without app reopen code or frame-delayed focus.
Its unit suite covers repeated clear/refill, focus opt-outs, disposal, and removal;
`ui/tests/browser/search-field-adoption-demo.spec.ts` drives clear-and-type plus
repeated mixed-token Select All deletion and refill in real browsers at wide and
narrow widths. Deletion capture covers native beforeinput and synthetic shortcut
input, protects replacement blur, and observes the controlled replacement at its
mutation checkpoint before later user input. The adoption demo persists both query and token edits.
`ui/src/components/forms/search-field/model/search-field-model.ts` calls rule `suggest(input, state)` with the
current committed tokens on initial load and after each state change. The
grammar demo and browser test exercise suppression of already selected tags.
The same model exposes `commit(value)` for an application helper to resolve the
active prefix without a suggestion match; invalid input and absent prefixes
are no-ops. The catalog's release-tag helper exercises this path in browsers.
`SearchFieldModel.replace(value)` publishes parsed state and increments
`editorRevision` so a programmatic saved query rebuilds DOM-owned text without
a token change; the grammar demo exercises repeated saved-search replacement.
`ui/src/components/actions/popup-menu/popup-menu.tsx` renders a native trigger
button and a Kerf-owned `role="menu"` manual popover (headings open labeled
`role="group"`s; submenus are nested popovers beside their item in a
`role="none"` host) and accepts the full `PopupMenuEntry` union in nested
submenus; its open/close helpers only send request events. The register's
`internal/popup-menu-controller.ts` (`installPopupMenus`) owns every behavior
through document listeners: opening, placement through
`ui/src/shared/popup/position-popup.ts` (floating-ui, viewport-bounded since
the menu is in the top layer, plus the phone submenu placement), keyboard
navigation and typeahead, hover submenus with a CSS safe triangle,
outside-press dismissal, the `kui-menu-select` choice event, and focus return;
`internal/reveal-in-menu.ts` scrolls only the item's own menu. Browser
coverage verifies the nested group structure and actions.
Item markup keeps the visible `description` separate from the optional
`accessibleDescription` override, and the cache tracks both fields.
`popup-menu.css` implements trigger focus ownership in an enclosing outline
ToolbarControlGroup, using the root attribute rendered by `focusRingOwner`.
Its `internal/popup-menu-content-cache.ts` streams the `data-key` FNV-1a digest
(plus an independent check hash) over the trigger and entry fields without
joining them, and keeps a bounded LRU of each menu's static trigger and entry
markup, so an unchanged menu re-renders with one hash pass (KF-GVCMC7). Parts
of 64 or more characters (icon and details markup) feed the digest as a
memoized per-string hash pair from a bounded map instead of their characters,
so a glyph repeated on every row costs a map lookup (KF-V2ZBHT).
`ui/tests/unit/popup-menu-content-cache.test.tsx` pins output byte-identical
to the uncached `ui/tests/fixtures/popup-menu-reference.tsx` apart from the
`data-key` value of menus with a long part (identical for menus without one), and
`ui/tests/bench/popup-menu.bench.tsx` (`npm run bench:micro` in `ui/`) times a
300-row render against it.
`ui/src/components/feedback/anchored-surface/anchored-surface.tsx` exposes
`openAnchoredSurface` and `openAnchoredSurfaceAt` at the
`@kerfjs/ui/anchored-surface` subpath. It delegates positioning, focus,
dismissal, and modal host selection to `kerfjs/overlay`, adds Kerf UI surface
styling and a named non-modal dialog role, forwards an explicit `container`,
places a pointer anchor inside the context's modal (a native `<dialog>` or a
`wa-dialog` / `wa-drawer` shadow host), and cleans up that anchor on close.
`tone: 'dark'` adds a creation-time `kui-anchored-surface--scheme-{light|dark}`
class with the opposite of the anchor's used color scheme, plus
`data-tone="dark"`, so content inherits inverse `light-dark()` tokens
(`ui/tests/browser/anchored-surface-tone.spec.ts` covers the tone's contrast in
both page schemes).
The catalog demo (help inside a `wa-dialog`) and three-engine browser tests
cover wide, narrow, pointer, and modal states, including focus, Escape closing
only the surface, and closing with the dialog.
`ui/src/components/feedback/chip/chip.tsx` renders a self-styled tag with an optional native remove
button. It exposes delegated action and item identity, semantic appearance,
compact geometry, and a disabled state. An `href` makes it a native `<a>` link
chip (`download`, `external`); `ChipTone` adds `inherit`, which follows the
surrounding foreground. An `action` makes the whole root a native
`<button type="button" data-action data-item-id>` (optional `actionLabel`),
exclusive with `href` and `removeAction` at the type level and at runtime;
`button.kui-chip` resets page-wide native button themes so a compact action
chip stays Badge-height. Design templates: `ui/docs/design/templates/chip/`.
Tests: `ui/tests/unit/chip-link.test.tsx`, `ui/tests/unit/chip-action.test.tsx`,
`ui/tests/unit/chip-icon-truncate.test.tsx`, `ui/tests/browser/chip.spec.ts`.
`ui/src/components/surfaces/backdrop-image/backdrop-image.tsx` (`@kerfjs/ui/backdrop-image`)
renders a scrolling view's hero, an inline ContentItem media block, or tiled
image: a hero block (the shared scroll-effect layer's
`data-kui-scroll-timeline` subject, see ScrollEffect) holding a clipped, masked backdrop whose `__layers` animate
only `transform` over the block's `exit-crossing` range for parallax, a
`blur` copy (`__blurred`, filtered once or an app `blurredSrc`) and `__dim`
layer whose `opacity` alone ramps over the same range, an optional scrim, an `overlay` slot over its block end, and `children` below on
the root's `fadeTo` color. The root bleeds to the Pane's resolved inline
insets and hands them back. Static fallbacks: no `animation-timeline`
support, reduced motion, `:root[data-kui-effects="static"]`, `update: slow`;
reduced transparency/increased contrast drop the mask. Tests:
`ui/tests/unit/backdrop-image.test.tsx`, `ui/tests/browser/backdrop-image.spec.ts`.
`ui/src/components/surfaces/content-item/content-item.tsx` owns optional feed
`media` by composing `BackdropImage` (lazy lead image, blur, fade, overlay,
scrim, reserved ratio, and a per-image view timeline), optional top/inline
edge bleed, and a card-scoped app `SurfaceTint`. Its existing
geometry and selection roles remain on the root. The shared
`wireContentItems` root installer delegates image load/error through
`wiring/wire-content-item-media.ts`, removes the tint and media on lead-image
failure, and restores them when a replacement loads. It also reconciles
native image state after morph rewrites helper-owned card attributes. Rules and composition:
`ui/docs/layout.md#content-items`; unit and browser checks:
`ui/tests/unit/content-item-media.test.tsx` and
`ui/tests/browser/content-item-media.spec.ts`.
The light, accentless tint rule in `ui/src/foundation.css` caps the scoped brand
on-fill token at 30% OKLCH lightness; the browser spec checks compact info
Badge contrast against warm and cool image tints at wide and narrow widths.
The List catalog example in `ui/ux-demo/demos/list.tsx` uses
`view-transition-list-state.ts` to wrap `each()` source changes in an
app-owned document View Transition and restore ancestor scroll positions
around each source write. It also bounds the document snapshot overlay to the
visible specimen; `ui/ux-demo/style.css` applies that clip and suppresses the
unnamed root animation. The coordinator temporarily sets the document root's
`view-transition-name` to `none` and restores it on completion, keeping the
page painted outside the clip. `ui/ux-demo/view-transition-list-row.tsx`
owns each wrapper and its finite CSS names;
`ui/tests/browser/list-view-transitions.spec.ts`
exercises the real controls.
`ui/src/components/forms/choice-chips/choice-chips.tsx` (`@kerfjs/ui/choice-chips`)
renders a wrapping choice: separate pill `<label>`s around native radios in a
`role="radiogroup"` (or, with `multiple` and an array `value`, native
checkboxes in a `role="group"`; a discriminated props union keeps the value
shape sound), with optional leading `swatch` (a `CssColor`
or the struck-through `'transparent'` dot) or `icon`. The CSS paints checked
and focus-visible state on the pill through `:has()`; the browser owns keyboard
selection and the form value. Tests: `ui/tests/unit/choice-chips.test.tsx`,
`ui/tests/browser/choice-chips.spec.ts`.
`ui/src/components/forms/form/form.tsx` (`@kerfjs/ui/form`, KF-XX4Y95: an official Kerf UI form) renders
a layout-neutral native `form` (`form.css` is only `display: contents`); its `action` is a delegated
`data-action` handled on `submit`. `ui/src/components/forms/form/wiring/wire-forms.ts`
(`@kerfjs/ui/wire-forms`) cancels a Form submission's page navigation in the capture phase. Demo `ui/ux-demo/demos/form.tsx`; tests
`ui/tests/unit/form.test.tsx`.
`ui/src/components/navigation/tab-panel/tab-panel.tsx` (`@kerfjs/ui/tab-panel`, KF-RE1EBK: the panel a
TabBarItem controls) renders a `div role="tabpanel"` with `aria-labelledby` from `tabId`, `hidden`, and
`busy` (`aria-busy`); `tab-panel.css` adds no inset or chrome. Demo `ui/ux-demo/demos/tab-panel.tsx`
(also used by `application-tabs.tsx`); tests `ui/tests/unit/tab-panel.test.tsx`.
`ui/src/components/navigation/paged-view/paged-view.tsx` (`@kerfjs/ui/paged-view`, KF-0QJ2K3: swipeable
panes with page dots) renders `PagedView`: a scroll-snapped viewport of full-size `tabpanel` pages (off-screen
pages `inert`) and a `tablist` of dots floating in a chrome-material pill at the bottom; each page reserves
block-end clearance for the pill. `wiring/wire-paged-views.ts` (`@kerfjs/ui/wire-paged-views`) reports
`onPageChange(page, viewId)` from dot clicks, Left/Right/Home/End, and a swipe or trackpad scroll that settles
(`scrollend`, or a 120ms quiet fallback), and scrolls the viewport to whatever `page` a render shows (smooth
unless reduced motion, instant for a newly rendered view), ignoring settles during its own scroll. Docs
`ui/docs/paged-view.md`; demo `ui/ux-demo/demos/paged-view.tsx`; tests `ui/tests/unit/paged-view.test.tsx`,
`ui/tests/browser/paged-view.spec.ts`.
`ui/src/components/forms/message-composer/message-composer.tsx` (`@kerfjs/ui/message-composer`) renders
the chat or prompt composer: a raised frame with a focus-within brand border, a
borderless native textarea sized by `field-sizing: content` between
`minRows`/`maxRows` lines, and an action row (hint + trailing actions). Its
requirements live in `ui/docs/message-composer.md`. Tests:
`ui/tests/unit/message-composer.test.tsx`, `ui/tests/browser/message-composer.spec.ts`.
`ui/src/components/forms/message-composer/wiring/wire-message-composers.ts`
(`@kerfjs/ui/wire-message-composers`) is the opt-in Enter-to-send wiring for a
`submitOnEnter` composer: one root `keydown` listener (plus composition
tracking) that clicks the first trailing action. Tests:
`ui/tests/unit/wire-message-composers.test.tsx`, the submitOnEnter case in
`ui/tests/browser/message-composer.spec.ts`, and the chat dialog case in
`ui/tests/browser/surface-scaffold.spec.ts`.

Controlled modal stacks use `DialogSurface.stack` (`open`, `active`, `position`,
`count`, optional typed `offset`) and `wireDialogStack` /
`syncDialogStack` from the same surface-scaffold entry. The controller
reconciles native `<dialog>` top-layer order after application renders; the
application handles `kui-request-close` and updates its state. See
`ui/docs/surface-scaffold.md` "Controlled modal stacks",
`ui/tests/unit/dialog-surface-controller.test.tsx`, and
`ui/tests/browser/dialog-stack.spec.ts`.
A bottom sheet's `companion` card (KF-CZDFYS) renders as
`.kui-dialog-surface__companion`, the dialog's first child; the controller
measures it into `--_kui-dialog-surface-companion-block-size`, which
`surface-scaffold.css` subtracts from the sheet cap and adds to the slide
travel. See `ui/docs/surface-scaffold.md` "A companion card above the
sheet" and `ui/tests/browser/dialog-bottom-sheet-companion.spec.ts`.
`ui/src/components/forms/select/select.tsx` renders disabled choices and opt-in multiple-select action
buttons; the Select controller applies select-all or clear and publishes a
`change` event for changed values. Select and PopupMenu (`popup-menu.tsx`)
take a `popupNote` (KF-59BF6C), the popup's last child and the listbox's or
menu's `aria-description`, styled by each from the shared
`--_kui-popup-note-*` tokens in `foundation.css`. A single Select's `commands`
(KF-M7XSVT, `ui/docs/select-commands.md`) render as `.kui-select__command`
buttons after the listbox; the controller roves the arrows through them after
the options and dispatches `kui-select-command` (`SelectCommandDetail`) after
closing the popup and focusing the trigger. Browser guard:
`ui/tests/browser/select-command.spec.ts` (fixture
`ui/tests/browser/fixtures/select-command.tsx`).
Safe areas: `ui/src/foundation.css` defines the `--kui-safe-area-*` device insets
(default `env(safe-area-inset-*)`); the pane and layout stylesheets route the
inherited `--kui-edge-inset-*` edge context so surfaces paint through unsafe areas
while only the edges a region reaches get padding (`Pane.safeAreaEdges` for
app-owned arrangements). `ui/tests/browser/safe-area.spec.ts` renders each layout
from `ui/tests/browser/fixtures/safe-area-layouts.tsx` with simulated insets.

Core overlay bottom-sheet styles (KF-CV6GG5): `ui/src/overlay-sheet.css` (root
global style entry, export `@kerfjs/ui/overlay-sheet.css`, class roots
`kerf-overlay` / `kui-overlay-sheet-exit` in `scripts/lib/css-ownership.mjs`)
styles `.kerf-overlay[data-presentation="bottom-sheet"]` on the plain and native
hosts; `ui/tests/browser/overlay-sheet.spec.ts` (fixture imports the repo core)
checks geometry, keyboard padding, the exit, and reduced motion.
Core toast styles (KF-FYTF2Z, a styled region for `kerfjs/overlay` `toast()`): `ui/src/overlay-toast.css` (root global style entry, export `@kerfjs/ui/overlay-toast.css`, class roots `kerf-toasts` / `kerf-toast` / `kui-toast-exit` in `scripts/lib/css-ownership.mjs`) places the `.kerf-toasts` region at the bottom edge (`data-placement="top"` on an app-owned region), tones `.kerf-toast--info|success|warning`, enters with `@starting-style`, and exits on `kui-toast-exit`; `state-banner.css` styles a banner that is a toast's only child. Catalog route `?component=toast` (`ui/ux-demo/demos/toast.tsx`), docs `ui/docs/overlay-toast.md`, test `ui/tests/browser/overlay-toast.spec.ts`.
Core tooltip styles (KF-VKDRWA, a styled `kerfjs/overlay` `tooltip()`): `ui/src/overlay-tooltip.css` (root global style entry, export `@kerfjs/ui/overlay-tooltip.css`, class roots `kerf-tooltip` / `kui-tooltip-exit`) gives `.kerf-tooltip` the help tag's look, a 40-character wrap, an `@starting-style` entrance, and the `kui-tooltip-exit` fade. Catalog route `?component=tooltip` (`ui/ux-demo/demos/tooltip.tsx`, wired by its focused route), docs `ui/docs/overlay-tooltip.md`, test `ui/tests/browser/overlay-tooltip.spec.ts`.
`ui/src/components/surfaces/disclosure/disclosure.tsx` (`@kerfjs/ui/disclosure`, CSS `disclosure.css`) renders `Disclosure`, a native `<details>`/`<summary>` with a `DisclosureArrow` on content-item geometry; `disclosure-arrow.css` rotates the arrow from the live `[open]`. Docs `ui/docs/disclosure.md`; catalog route `?component=disclosure` (`ui/ux-demo/demos/disclosure.tsx`). Tests: `ui/tests/unit/disclosure.test.tsx`, `ui/tests/browser/disclosure.spec.ts`.
`ui/src/components/feedback/progress-bar/progress-bar.tsx` (`@kerfjs/ui/progress-bar`) and `ui/src/components/feedback/progress-ring/progress-ring.tsx` (`@kerfjs/ui/progress-ring`, which re-exports `ProgressTone`) render `ProgressBar` (native `<progress>`, engine pseudo-elements and an `:indeterminate` sweep in its CSS) and `ProgressRing` (SVG track and dasharray arc). Docs `ui/docs/progress.md`; catalog routes `?component=progress-bar` / `?component=progress-ring` (`ui/ux-demo/demos/progress-bar.tsx`, `progress-ring.tsx`, sharing a step action). Tests: `ui/tests/unit/progress.test.tsx`, `ui/tests/browser/progress.spec.ts`.

`ui/src/components/feedback/gauge/gauge.tsx` (`@kerfjs/ui/gauge`) renders `Gauge`, an SVG speedometer `role="meter"` dial (`pathLength` dash fill, a needle rotated by inline CSS `transform`, `full`/`bare` viewBoxes, typed `colors` as private custom properties). Docs `ui/docs/gauge.md`; catalog route `?component=gauge` (`ui/ux-demo/demos/gauge.tsx`). Tests: `ui/tests/unit/gauge.test.tsx`, `ui/tests/browser/gauge.spec.ts`.
`ui/src/components/forms/slider/slider.tsx` (`@kerfjs/ui/slider`) renders `Slider`, a styled native range input; `ui/src/components/forms/slider/wiring/wire-sliders.ts` (`@kerfjs/ui/wire-sliders`) keeps its fill, `<output>` readout, and value text live. Docs `ui/docs/slider.md`; catalog route `?component=slider` (`ui/ux-demo/demos/slider.tsx`). Tests: `ui/tests/unit/slider.test.tsx`, `ui/tests/browser/slider.spec.ts`.
`ui/src/components/forms/tag-field/tag-field.tsx` (`@kerfjs/ui/tag-field`, exporting `tagFieldActions`) renders `TagField` over `SearchField`; `ui/src/components/forms/tag-field/wiring/wire-tag-fields.ts` (`@kerfjs/ui/wire-tag-fields`) owns tag commit, refusal, removal, editing, and chip navigation, composing `wireSearchFields` (whose new placeholder observer keeps typed text from showing the placeholder after a host re-render). Docs `ui/docs/tag-field.md`; catalog route `?component=tag-field` (`ui/ux-demo/demos/tag-field.tsx`). Tests: `ui/tests/unit/tag-field.test.tsx`, `ui/tests/browser/tag-field.spec.ts`.

`ui/src/components/collections/tree-list/tree-list.tsx` (`@kerfjs/ui/tree-list`, KF-ECR4XG: TreeList; KF-1XBJDT: optional `keyedRows` native reconciliation (Library opt-in; default markup supports nesting inside `each()`), encoded list identities, immutable node identity and per-row expansion/selection/position cache keys) renders `TreeList` from the pure model in `ui/src/components/collections/tree-list/model/tree-rows.ts` (`treeListRows`, `treeListPath`, `isExpandable`); its rows are ListItem's internal treeitem form, `ui/src/components/collections/list-item/internal/tree-item.tsx`, which shares `internal/list-item-content.tsx` with ListItem and is styled by `list-item.css`. `ui/src/components/collections/tree-list/wiring/wire-tree-list.ts` (`@kerfjs/ui/wire-tree-list`) owns keyboard navigation. Docs `ui/docs/tree-list.md`; catalog route `?component=tree-list` (`ui/ux-demo/demos/tree-list.tsx`). Tests: `ui/tests/unit/tree-list.test.tsx`, `ui/tests/browser/tree-list.spec.ts`.

`ui/src/components/collections/column-explorer/column-explorer.tsx` (`@kerfjs/ui/column-explorer`, KF-JY68DQ: column explorer) renders `ColumnExplorer`: a ColumnTrack of scrollable Lists of ListItem rows with optional quiet per-column parent headings (`rootHeading`) and `inset` forwarding to the track, from `model/columns.ts` (`explorerColumns`, `explorerChosen`) over TreeList's `TreeListNode`. `wiring/wire-column-explorer.ts` (`@kerfjs/ui/wire-column-explorer`) owns column keyboard navigation and revealing a newly opened column. Docs `ui/docs/column-explorer.md`; catalog route `?component=column-explorer` (`ui/ux-demo/demos/column-explorer.tsx`). Tests: `ui/tests/unit/column-explorer.test.tsx`, `ui/tests/browser/column-explorer.spec.ts`.
`ui/src/components/forms/color-swatches/color-swatches.tsx` (`@kerfjs/ui/color-swatches`) renders `ColorSwatches`, a native radio-group palette. Docs `ui/docs/color-swatches.md`; catalog route `?component=color-swatches` (`ui/ux-demo/demos/color-swatches.tsx`). Tests: `ui/tests/unit/color-swatches.test.tsx`, `ui/tests/browser/color-swatches.spec.ts`.
`ui/src/components/forms/color-picker/color-picker.tsx` (`@kerfjs/ui/color-picker`) renders `ColorPicker`; `model/color-model.ts` holds the parsing and RGB/HSV/HSL math; `model/color-channels.ts` the per-model channel values, channel edits, and slider track gradients; `wiring/wire-color-pickers.ts` (`@kerfjs/ui/wire-color-pickers`) owns the interactive surface. Docs `ui/docs/color-picker.md`; catalog route `?component=color-picker` (`ui/ux-demo/demos/color-picker.tsx`). Tests: `ui/tests/unit/color-model.test.ts`, `ui/tests/unit/color-picker.test.tsx`, `ui/tests/browser/color-picker.spec.ts`.

`ui/src/components/forms/color-field/color-field.tsx` (`@kerfjs/ui/color-field`) renders `ColorField`; `wiring/wire-color-fields.tsx` (`@kerfjs/ui/wire-color-fields`) opens a `ColorPicker` in an `AnchoredSurface` and previews edits on the trigger. Docs `ui/docs/color-field.md`; catalog route `?component=color-field` (`ui/ux-demo/demos/color-field.tsx`). Tests: `ui/tests/unit/color-field.test.tsx`, `ui/tests/browser/color-field.spec.ts`.
Resizable core sheets (KF-P16FST, a grabber for core bottom sheets reusing
DialogSurface's): `ui/src/components/surfaces/surface-scaffold/internal/sheet-handle.ts`
(the shared separator grabber: keyboard/pointer resize, bounds, ARIA values,
used by the DialogSurface controller and the wiring) and
`ui/src/components/surfaces/surface-scaffold/wiring/wire-overlay-sheets.ts`
(`wireOverlaySheets(container = document.body)`, facade
`ui/src/wire-overlay-sheets.ts`, subpath `@kerfjs/ui/wire-overlay-sheets`):
watches the container's direct children for a
`.kerf-overlay.kui-overlay-sheet-resizable[data-presentation="bottom-sheet"]`
wrapper, prepends a `data-morph-preserve` grabber to the sheet (the native
`<dialog>` or the plain wrapper's content root), keeps it first across
re-renders, and publishes `--_kui-overlay-sheet-height` on the wrapper.
`ui/tests/unit/wire-overlay-sheets.test.ts` and
`ui/tests/browser/overlay-sheet-resize.spec.ts` (fixture
`fixtures/overlay-sheet-resize.tsx`) cover both hosts.

Pinnable popover (KF-C57ZX0, a non-modal panel the person can pin and move):
`PinnablePopoverSurface` in
`ui/src/components/surfaces/surface-scaffold/internal/pinnable-popover-surface.tsx` renders a
`popover="manual"` `role="dialog"` with a component-owned header (the title as
a focusable move-handle button, `headerActions`, a Pin toggle with
`aria-pressed`, Close). `pinnable={false}` (rendered `data-persistent`) and
`closable={false}` (`data-closable="false"`) drop the Pin toggle and Close for a
persistent floating panel whose visibility an app control owns; the controller
reads both from the markup, never unpins it, and leaves Escape to the app unless
`closeOnEscape` is set (KF-850ZRF). Its controller,
`ui/src/components/surfaces/surface-scaffold/wiring/wire-pinnable-popover.ts`
(`wirePinnablePopover`, `pinPopover`, `isPopoverPinned`, exported from
`@kerfjs/ui/surface-scaffold`), places a transient surface below its
`popovertarget` opener, provides its light dismiss and Escape, pins, drags by
the header, moves by arrow keys, reads the pinned corner resize, and resizes
from its optional bottom edge without pinning (KF-EQRNAR). Typed `minHeight` is
resolved by CSS within max-height/viewport caps (KF-GC3PRB), and keyboard resize reports the actual
constrained height. Saved dimensions
restore for transient and pinned surfaces, independently of placement. It clamps to the
registered `--_kui-pinnable-popover-surface-gutter-px`, re-clamps on window
resize, restores owned state after a morph, and reports `onChange`. Demo: the
Surface Scaffolds catalog's Pinnable Popover example. Tests:
`ui/tests/unit/pinnable-popover-surface.test.tsx` and
`ui/tests/browser/pinnable-popover.spec.ts`.

Surface Scaffold's `surface-scaffold.tsx` is a facade: its four renderers live in
`internal/dialog-surface.tsx`, `internal/popover-dialog-surface.tsx`,
`internal/pinnable-popover-surface.tsx`, and `internal/popup-surface.tsx`.
`internal/surface-presentation.ts` defines the shared `SurfacePresentation`
type; the older popover presentation names are aliases. Owned inline-style
restoration is shared in `ui/src/shared/dom/owned-styles.ts`, and
`ui/src/shared/dom/realm.ts` selects the owning window for observers and timers
(see `ui/docs/component-contract.md`). Design-template sample data and static
renderers live in `ui/scripts/design-templates/specs.mjs`; the
`build-design-templates.mjs` script orchestrates the build.

Media Detail recipe (KF-HZM8BT, the backgrounds family composed):
`ui/ux-demo/recipes/media-detail.tsx` (`recipe-media-detail`, eleventh in
`loaders.ts` and `scripts/check-recipes.mjs`) with
`ui/tests/browser/media-detail-recipe.spec.ts`; a clear-chrome `NavStack`
renders its back group with `material="glass"`.

BackdropImage under chrome (KF-5QKCCT, artwork behind transparent chrome):
`BackdropImage.underChrome` (`data-under-chrome`) negates the Pane's new public
`--kui-pane-content-inset-block-start` (its resolved block-start padding) and
grows the hero by the same amount; `ui/tests/browser/clear-chrome.spec.ts`
checks the geometry under a clear header.

Clear chrome (KF-TQ3NHD, transparent bars over imagery): `clear` presentations
render the existing overlay attribute (so measuring, clearance, and the
overlay AA lifts are reused) plus `data-header-material` /
`data-chrome-material` / `data-bottom-toolbar-material` / `data-bar-material`
`="clear"`; `scrollEdge="material" | "surface"` (`ui/src/shared/layout/scroll-edge.ts`,
`ScrollEdge`, `scrollEdgeAttributes`) adds `data-scroll-edge` and an optional
`data-scroll-edge-distance` (default 60px); `wireScrollDividers`' `fadeEdges`
publishes `--kui-scroll-edge-progress` (0–1 over that distance, toward the
scroll start for top bars and the end for bottom bars) on each such
component's chrome, and each bar's `::before` takes it as its opacity
(static effects and `update: slow` snap on `data-scroll-divider` instead).
A Toolbar's leading zone stops clipping while it holds a glass group, so the
group's shadow is never cut flat (WebKit has no `overflow-clip-margin`). `ui/tests/unit/clear-chrome.test.tsx` pins markup and rules;
`ui/tests/browser/clear-chrome.spec.ts` (fixture
`ui/tests/browser/fixtures/clear-chrome.tsx`) checks the fade at rest,
mid-scroll, and at the end, and the opaque and forced-color fallbacks.

Scoped tint (KF-RYZ0HJ, a region re-derived from an app color):
`ui/src/shared/styles/surface-tint.ts` defines `SurfaceTint` (`{ color, scheme }`,
re-exported from the Pane module and the barrel) and `surfaceTintAttributes()`,
which `Pane`, `NavStack`, `TabNavigator`, and each tab scene render as
`data-kui-tint="<scheme>"`, `data-kui-scheme` plus a `kui-<scheme>` scope class
(KF-E44H0A; a `scheme` prop renders the scope without a tint), and
`--_kui-tint-color`.
`ui/src/foundation.css` declares the palette on `:root, [data-kui-tint]` (so
derived tokens re-resolve in the scope) and, behind `@supports` relative color
syntax and `not (prefers-contrast: more)`, overrides the base Web Awesome
surface/text/brand tokens with lightness-clamped `oklch(from …)` values; every
material fallback also names the tint scope. `ui/tests/unit/surface-tint.test.tsx`
pins markup and rules (plus `data-kui-tint-accent` / `--_kui-tint-accent` for the
optional accent, whose brand-ramp rules sit beside the tint rules), and
`ui/tests/browser/tone-contrast.spec.ts` sweeps seeds and accent seeds for AA (fixture `ui/tests/browser/fixtures/tint-sweep.tsx`); `ui/tests/browser/tint-accent-ramp.spec.ts` sweeps every hue across chroma and lightness against loud fills, tinted surfaces, brand fills, and focus rings.

Layout backgrounds (KF-C7GSDQ, app-chosen surface colors): `Pane.background`
(also `PaneConfig`, forwarded by `paneConfigProps`), `NavStack.background`,
`TabNavigator.background`, and `TabNavigatorTab.background` take a
`CssColor` and render it as an inline component-private property
(`--_kui-pane-background`, `--_kui-nav-stack-background`,
`--_kui-tab-scaffold-background`, `--_kui-tab-scaffold-scene-background`)
behind a protected `data-background` gate; `ui/tests/unit/layout-background.test.tsx`
pins the markup and CSS, and `ui/tests/browser/layout-background.spec.ts`
the painted colors.

Static-effects switch (KF-YHPYXX, an app-set low-power mode): `ui/src/foundation.css`
resets the chrome material tokens to the opaque surface under
`:root[data-kui-effects="static"]` and `@media (update: slow)`. Every
`backdrop-filter` in `ui/src/` must read a `--kui-*` filter token that both
switches reset, and every stylesheet with an `animation-timeline` must stop it
(`animation: none`) under both; `ui/tests/unit/static-effects.test.ts` enforces
that, and `ui/tests/browser/static-effects.spec.ts` checks the opaque material in
three engines.
`Toolbar.safeAreaEdges` lets an app bar or bottom bar outside a Pane header or
footer claim its screen edges (the `app-bars` / `app-bar-in-header` fixture
scenarios).
`--kui-toolbar-inset` now controls Toolbar outer padding and the matching
minimum-height allowance independently of `--kui-toolbar-gap`, while claimed
safe-area insets add to that chosen outer inset.
`ui/src/toolbar.css` never clips an action: every trailing zone, and stacked
center/trailing zones, wrap whole control groups (stacked zones span every grid
track, because a toolbar cannot container-query itself; an expanded
`center-priority` center spans every track the same way), and
`Toolbar.responsive="wrap"` moves the trailing zone below a whole heading title,
and `Toolbar.responsive="wrap-groups"` makes each leading control group a
wrapping toolbar item so a leading zone of groups wraps whole groups (KF-K3TXCT;
`ui/tests/browser/toolbar-wrap-groups.spec.ts`).
`ui/tests/browser/toolbar-overflow.spec.ts` pins the compact-toolbar and
loading-inspector recipes at 390px plus the focused Toolbar demo states.
The center track's minimum is the center zone's own content width
(`grid-template-columns: auto 1fr auto` with `min-width: min-content` on the
zone), so a row that is too narrow truncates the leading title instead of the
center group painting over it;
`ui/tests/browser/toolbar-center-overflow.spec.ts` (fixture
`ui/tests/browser/fixtures/toolbar-center-overflow.tsx`) pins this across every
`responsive` policy, both `centerAlign` values, and the NavStack and Workbench
toolbars at 320–480px, plus unchanged centering at 1100px.
`List`, `Row`, and `Grid` take `fill` (the layout root of a definite-height
parent takes its full height) and filtered `rootAttributes`, so the app-shell
and collapsible-sidebar recipes use a filling List/Row root instead of a frame
Pane around a scroll owner that never scrolls; `CatalogExample.viewport.height`
adds `app` (592px) for application-sized recipes. An `app` frame is the
containing block (`contain: layout`) for screen-fixed chrome, so the compact
`CollapsiblePanel` overlay and backdrop dock to the frame
(`ui/tests/browser/collapsible-sidebar-recipe.spec.ts`).
`ui/tests/browser/layout-fill.spec.ts` pins the fill chain in both recipes.
Each `List`/`Row`/`Grid` resets its private gap/flex and inset variables, so a
nested instance never inherits its ancestor's `gap`, `flex`, `textInsets`, or
`controlInsets`
(`ui/tests/browser/nested-layout-variables.spec.ts` with
`ui/tests/browser/fixtures/nested-layout-variables.tsx`).
`Grid.minColumnWidth` is an exclusive alternative to `columns`; its auto-fit
tracks collapse against the Grid container and cap the minimum at 100% to avoid
overflow. `ui/tests/browser/grid.spec.ts` pins the 768px two-to-one boundary.
`ResizableRegion` content is a column flex container whose lone child fills
the region (`ui/tests/browser/resizable-region-fill.spec.ts` with
`ui/tests/browser/fixtures/resizable-region-fill.tsx`, plus the app-shell case in
`layout-fill.spec.ts`). A collapsed `CollapsiblePanel`'s or `ResizableRegion`'s
`restoreControl` floats in a corner of its container (not the viewport), inset
once even around a `FloatingToolbar`, both embedded in a scrolling page and in
a full-viewport shell, and lifts above an expanded bottom drawer beside it
(sibling or work-area column) but not one nested deeper, dropping back when
the drawer collapses, and stacks beneath an open `wireSidebar` compact overlay
(and its backdrop) or overlay `ResizableRegion`, usable again once it closes; a collapsed `Workbench` rail's control does the same
above its Workbench's expanded inline drawer, keeps the corner beneath an
overlay drawer, and ignores a nested Workbench's drawer
(`ui/tests/browser/restore-anchor.spec.ts` with
`ui/tests/browser/fixtures/restore-anchor.tsx`). `wireWorkbench` delegates
restore-clearance measurements to `internal/workbench-restore-clearance.ts`,
which publishes the largest owned corner overlap for main-region scrollports
that opt into block-end clearance. While a side overlay is open
(a Workbench rail overlay, static or responsive; a `wireSidebar` compact or
static overlay `CollapsiblePanel`; a horizontal overlay `ResizableRegion`), the
covered work area's `FloatingToolbar`s and restore corners are hidden through
each layout's own private inherited covered context
(`--_kui-workbench-covered` / `--_kui-collapsible-panel-covered` /
`--_kui-resizable-region-covered`, all read by FloatingToolbar and the restore
corners) the layout CSS sets on the overlay's siblings — unfocusable and out of the accessibility tree — and return
as it closes, while the overlay's own floating controls stay and bottom
overlays hide nothing (`ui/tests/browser/covered-floating-toolbar.spec.ts`
with `ui/tests/browser/fixtures/covered-floating.tsx`, plus a CSS unit test in
`ui/tests/unit/components.test.tsx`). A collapsed `CollapsiblePanel`
renders `inert` beside its `aria-hidden`, and a collapsed `ResizableRegion` (like
a collapsed Workbench rail/drawer) renders both on the region as well as `inert`
on its content wrapper, so no empty labeled landmark stays behind and Tab and Shift+Tab never enter either at 1280 and 390px, the
slide-out still animates, and `wireSidebar` still hands focus to the toggle on
collapse (including a wide → compact crossing) and into the panel on open
(`ui/tests/unit/collapsible-panel.test.tsx`, `ui/tests/unit/components.test.tsx`,
`ui/tests/browser/collapsed-inert.spec.ts` with
`ui/tests/browser/fixtures/collapsed-inert.tsx`). Expanded slide-motion content follows the region's
actual track, so a clamped region never shows content past its separator, and
`wireResizableRegions` bounds pointer/keyboard resizing to that visible track
(probing it at the declared max), announcing the shown size in
`aria-valuenow`/`aria-valuemax` (a track its container squeezes below `min`
reports the shown size with `aria-valuemin`/`aria-valuemax` pinned to it) and
keeping that report current at rest via a
`ResizeObserver` (region + parent) and a `MutationObserver` (re-renders that
restore the rendered props), both disconnected by the disposer; it also sets
`data-handle-inset` on a region whose separator sits at the clamped edge, which
the CSS uses to move the handle and its focus ring inside the region
(`ui/tests/browser/resizable-region-clamp.spec.ts`,
`ui/tests/unit/wire-resizable-regions.test.ts`). That wiring lives in the
internal
`ui/src/components/layout/resizable-region/internal/resize-wiring.ts`
(`wireResizeHandles(root, options,
regionSelector, limit?)`, which only drives a handle that is a direct child of
its region; the optional `limit` tightens a region's maximum for its
composition); `wireResizableRegions` passes the `ResizableRegion` selector and
`ui/src/components/layout/workbench/wiring/wire-workbench.ts` (`wireWorkbench`, the `@kerfjs/ui/wire-workbench`
subpath) passes selectors for its own opt-in `resizable` `Workbench` panels plus
a work-area limit that stops a rail where the center would drop below the
Workbench's `mainMinSize` (`data-main-min-size`, default 320px) and the drawer
where the work area would drop below its `mainMinHeight`
(`data-main-min-height`, default 120px), committing to
app-owned size signals with optional `storageKey` persistence and `deviceClass`
compact suspension. For panels given a `collapsed` signal it also calls the
internal
`ui/src/components/layout/workbench/internal/workbench-overlays.ts`
(`wireWorkbenchOverlays`,
`dismissOverlays` on by default): a panel collapses when its
`responsiveOverlayAt` breakpoint begins to apply (a `ResizeObserver` on the
Workbench plus a `MutationObserver` for late renders and presentation changes,
filtered to records that touch a panel; each panel's computed position and the
measured width are cached until a resize or a panel presentation attribute
change, KF-CRRD70;
numeric overlay state is mirrored onto the Workbench root for CSS, and width is
measured only when a wired panel has a numeric breakpoint)
and gets its inline state back when it ends, an open overlay takes focus on
its first control and keeps Tab inside it (the ARIA dialog pattern of
`wireSidebar`'s compact overlay), it closes on
Escape or an outside press, and opening an overlay closes the other open
overlays (`exclusiveOverlays`, default on); focus stranded in any wired panel that closes,
however it closed, returns to its opener, its restore control, or a control
whose `aria-controls` names it (each panel renders `id="<workbench id>-left-rail"`
etc.)
(`ui/tests/unit/workbench-overlays.test.ts`).
`ui/src/catalog/components/catalog.tsx` builds the Catalog shell on `Workbench`
(sidebar = left rail with a composed toolbar and standard toggle; entry = work
area with `mainToolbar`, the description and stage in `main`, and the status +
resource footer in `mainFooter`); `catalog-sidebar.tsx`, `catalog-section-list.tsx`,
`catalog-section-entries.tsx`, `catalog-secondary-sections.tsx`, and
`catalog-resource-footer.tsx` are pure `@kerfjs/ui` compositions with no stylesheet
(`scripts/check-css-ownership.mjs` requires a stylesheet only to pair with its
component); only `catalog.css`, `catalog-stage.css`, `catalog-example.css`, and
`catalog-example-stack.css` remain (`ui/tests/unit/catalog-component.test.tsx`,
`ui/tests/browser/catalog-sidebar-shell.spec.ts`).
The Catalog stage's own stylesheet gives it a minimum height of the preview
scroller, so short specimens and all background choices reach the pane bottom
in first-party and downstream demos; taller specimens keep their natural height
and scroll. Its browser subpath bundles that stylesheet for consumers.
KF-8J8TAK: `viewportPresets` / `viewportPreset` add a Viewport `PopupMenu` to
the entry toolbar's display group (`catalog-select-viewport`, reported by
`wireCatalog`'s `onSelectViewport`, `undefined` for Fill Stage). With a usable
preset, `catalog-stage.tsx` wraps the content in a `[data-catalog-viewport]`
frame of exactly that width (inline style `--_kui-catalog-viewport-width`),
carrying the canvas inset and `container-type: inline-size`; the stage marks
`data-viewport-preset` (a protected attribute). Media queries are not emulated
(`ui/tests/unit/catalog-component.test.tsx`,
`ui/tests/browser/catalog-viewport.spec.ts`).
`ui/scripts/lib/css-ownership.mjs` holds the package-stylesheet ownership rules
`check:css-ownership` applies to every colocated component stylesheet under
`ui/src/components/<family>/<component>/` (a same-basename `.css` and `.tsx`
pair): foreign classes / `[data-component]` only as ancestor
context or inside `:has()`/`:not()`, no `wa-*` tag another component renders
unless scoped to or excluded from it by class, only the stylesheet's own
`--_kui-<self>-*` privates and no other component's read public token, no
custom properties written onto any child, and no hook class placed on a
composed child's root. Component names, rendered Web Awesome tags, and
composed children are derived from the nested component sources; its documented exception
list fails when an entry goes stale (`ui/tests/unit/css-ownership.test.ts`).
`ui/src/shared/panels/panel-toolbar.tsx` holds the shared panel-toolbar roles (`PanelToolbar`: title, leading/center/trailing zones, and the standard toggle), the per-side toggle icon, and the composition/relocation helpers both `Workbench` and `CollapsiblePanel` (with `CollapsiblePanelRelocated`) use (`ui/tests/unit/collapsible-panel-toolbar.test.tsx`, `ui/tests/browser/collapsible-panel-relocation.spec.ts`). `ui/src/shared/panels/panel-toolbar-group.ts` recognizes `ToolbarControlGroup`s marked `relocateOnCollapse`.
`ui/src/shared/panels/nav-pane.ts` defines the common content, structured toolbar, header/footer list, and Pane configuration fields of `NavStackView` and `WorkbenchStaticPanel`; NavStack supplies view-specific Toolbar types and renders a Pane only when a view requests pane chrome or configuration.
`ui/src/components/layout/pane/internal/pane-config-props.ts` (`paneConfigProps()`) is the one place a composite turns an app's `PaneConfig` into `Pane` props (`panel-toolbar.tsx` for Workbench panels and `CollapsiblePanel`, `workbench-toolbars.tsx` for `mainPane`, `nav-stack.tsx` for a view's `pane`); its mapped return type makes a new `PaneConfig` field a type error until it is forwarded.
`ui/src/components/layout/workbench/internal/workbench-toolbars.tsx` composes a panel's `toolbar` (title,
zone groups, the standard keyed toggle) and the work area's
`mainToolbar` / `mainBottomToolbar`, moving a closed panel's marked groups
and toggle into the work area or a corner `FloatingToolbar`
(`ui/tests/unit/workbench-toolbars.test.tsx`).
`ui/src/components/layout/workbench/model/workbench-resize.ts` holds the shared panel
region-id convention, default limits, and default work-area minimums, and `ui/src/components/layout/resizable-region/internal/resize-grip.tsx` the
separator grip both handles render (`ui/tests/unit/wire-workbench.test.ts`,
`ui/tests/unit/workbench.test.tsx`, `ui/tests/browser/workbench-catalog.spec.ts`).
`Catalog.stageRootAttributes`, `CatalogExample.rootAttributes`, and `CatalogExampleStack.rootAttributes` use the
same runtime filter for catalog-authoring `data-*` metadata while protecting
their structure and alignment markers. `CatalogExample.viewport` supplies
catalog-owned finite specimen constraints so focused demos do not need local
CSS, inline styles, or styling-only classes.
`ui/src/components/surfaces/content-item/content-item.tsx` (`@kerfjs/ui/content-item`) renders one
self-contained `.kui-content` child: 8px inline margin, a reserved 1px border,
8px padding, with typed `frame` (`none`/`framed`) and `shape` (`rounded`/`pill`)
props mapped onto the public `.kui-content-item--framed`/`--pill` modifiers.
Its CSS lives in `ui/src/content-item.css`, which `layout.css` imports.
`ui/src/components/layout/spacer/spacer.tsx` is the decorative layout-gap primitive: `width` and `height`
accept finite `UiSpaceName` shorthands or branded `CssLength` values, fixed gaps
do not shrink, and `flex` consumes remaining space along a flex main axis.
`ui/docs/catalog.md#catalog-demo-authoring-contract` is the single authoring
authority; the separately versioned `ui/ai/catalog-authoring.json` discovery
artifact points AI tools to it and exposes the component/composition/recipe
taxonomy plus functional-group, importance, alphabetical-tie, and recipes-last
ordering policy because `component-catalog.json` remains an entry-selection and
geometry-ownership inventory.
`@kerfjs/ui/catalog-resources` exports the typed `catalogResources()` builder,
which standardizes resource kinds, visible labels, and footer order across the
Kerf catalog and downstream catalogs without importing the catalog shell.
Heading recipes compose `Toolbar`, direct `ToolbarText`, and optional
`ToolbarControlGroup` icon/action zones through public subpaths, with app-owned
supporting copy on a separate row. Page and section titles opt into heading
semantics through `ToolbarText.headingLevel`.
`ToolbarText.tone="dark"` uses the loud-surface foreground at every size,
including actionable titles, to match dark control groups.
Text supports `controlMargins` with canonical physical Sides for an exterior 8px control gutter; it preserves border/padding and avoids an isolated Row wrapper. Avoid stacking it with parent insets. Inline spans retain native inline margin behavior.

`ToolbarControlGroup.tileTone` selects `neutral`, `brand`, `success`, `warning`, or `danger` quiet fill, matching quiet border, and on-quiet foreground for a non-interactive icon tile. Compose a contained `single` group whose only child is a direct decorative LucideIcon (`aria-hidden="true"`). Omission preserves the normal group palette. The prop does not recolor interactive, mixed, multi-control, or borderless groups; keep real actions in controls with their existing focus/hover/pressed treatments.
Busy `relocateOnCollapse` groups annotate their final SafeHtml fragment, preserving the control and adjacent live status together through panel collapse/expand and idle/busy transitions.
Expanded search groups accept `expandedOverflow="visible"` to anchor app-owned suggestion/date/help surfaces below their relative root; collapsed/default groups retain existing clipping. Apps own surface placement/dismissal and use `data-search-field-keep-open` or `collapsible.keepOpenOn` for focus.

Ordinary UI headings, paragraphs, and inline secondary copy use `Text`
(`ui/src/components/typography/text/text.tsx`), whose default `p`, optional `h1`–`h6`, and inline `span`
variants render native semantics. Its companion CSS adds the standard
transparent border and item padding to block variants while leaving `span`
without box geometry. Its
independent `tone`, `size`, and `font` unions expose quiet/danger, compact, and
monospace roles through stable data attributes and semantic foundation tokens.
`FieldLabel` lives in
`ui/src/components/forms/field-label/field-label.tsx` and remains exported through the
`text` entry for consumers. It is a plain preview heading whose typography and
inline inset mirror a themed Web Awesome form-control label;
applications connect its id to a preview group with `aria-labelledby`.
The optional `ui/src/document.css` entry provides global border-box sizing,
token-backed body/link presentation, inherited table-cell and native form-control
font metrics, and a definite `html` → `body` →
`.kui-app-root` height chain for top-level percentage-height shells. It is an
explicit `@kerfjs/ui/document.css` import and stays out of the aggregate and
component browser styles so consumers never receive document globals
transitively.
Compact mixed `ToolbarControlGroup` selections keep standard item padding,
remove the internal separator, and paint raised selected chrome over the outer
border. Nested Web Awesome dropdown triggers size from their shadow base's
max-content icon/text/caret geometry rather than fixed host widths. Single avatar
hover changes only the color layer so its contained image fit remains stable.
An icon-only PopupMenu in a single icon ToolbarControlGroup fills the group's
control slot, centering its glyph and retaining the 40px trigger hit target
even when disabled; text and mixed triggers keep intrinsic width. Its CSS
lives in `ui/src/components/actions/popup-menu/popup-menu.css`, with three-engine
geometry coverage in `ui/tests/browser/toolbar-popup-centering.spec.ts`.

NavStack overlay chrome (`NavStack.chromePresentation="overlay"`, KF-1N0S19: a translucent top bar over the active view): `wireNavStack` measures the live `[data-nav-stack-chrome]` (never a `data-nav-chrome-copy`) with a border-box `ResizeObserver`, writes the stack-private `--_kui-nav-stack-chrome-block-size` plus the `data-chrome-overlay="measured"` gate on the stack root, and a root `MutationObserver` (child list, presentation/gate/`style` attributes) re-syncs and restores them before paint; `nav-stack.css` then positions the chrome over the viewport and sets the viewport's `--kui-edge-inset-block-start` to the measured size, so views clear it through the safe-area edge context. It also measures the active scroller's classic scrollbar (the view, or a sole header-less Pane's content) into `--_kui-nav-stack-scrollbar-inline-size`, which the measured chrome's `inset-inline-end` takes so the track stays uncovered (`ui/tests/browser/overlay-nav-stack-classic-scrollbar.spec.ts`). Unit coverage in `ui/tests/unit/nav-stack.test.tsx` and `ui/tests/unit/nav-stack-css.test.ts`; three-engine geometry, transition, safe-area, and contrast coverage in `ui/tests/browser/overlay-nav-stack.spec.ts` (fixture `ui/tests/browser/fixtures/overlay-nav-stack.tsx`).

NavStack overlay bottom toolbar (`NavStack.bottomToolbarPresentation="overlay"`, KF-Z4NSDF: a translucent bottom toolbar over the active view): `wireNavStack` generalizes the overlay measurement into an `OVERLAY_EDGES` table (top chrome, bottom toolbar). The bottom edge measures the live `[data-nav-stack-bottom]` (never a copy) into `--_kui-nav-stack-bottom-block-size` with the `data-bottom-toolbar-overlay="measured"` gate, and `nav-stack.css` sets the viewport's `--kui-edge-inset-block-end` to it; the classic-scrollbar size is published per edge (`--_kui-nav-stack-bottom-scrollbar-inline-size`, skipped when a sole Pane's footer keeps its scroller clear). `toolbar-text.css` and `toolbar-control-group.css` lift untoned text and default-tone group controls to `--kui-color-text` in either overlaid bar, and `list.css` keeps a non-scrolling List in a Pane's content from shrinking (so the content's block-end padding follows its last row). Coverage: `ui/tests/unit/nav-stack.test.tsx`, `ui/tests/unit/nav-stack-css.test.ts`, `ui/tests/browser/overlay-nav-stack-bottom.spec.ts` (fixture `ui/tests/browser/fixtures/overlay-nav-stack-bottom.tsx`), the bottom case in `ui/tests/browser/overlay-nav-stack-classic-scrollbar.spec.ts`, and the catalog Overlay Chrome example in `ui/tests/browser/app-layout-catalog.spec.ts`.
TabNavigator overlay bar (`TabNavigator.barPresentation="overlay"`, KF-C3V8B7: a translucent tab bar over the active scene): `ui/src/components/navigation/tab-navigator/wiring/wire-tab-navigator.ts`'s `wireBarOverlay` measures the live `.kui-tab-scaffold__bar` border box (ResizeObserver) and publishes `--_kui-tab-scaffold-bar-block-size` + `data-bar-overlay="measured"` (re-applied by a root MutationObserver); `tab-navigator.css` lays the measured bar over the scenes on `--kui-chrome-material` and routes its height as the scenes' block-end `--kui-edge-inset-*`, lifting the labels to AA; it also measures the active scene's classic scrollbar (`--_kui-tab-scaffold-bar-scrollbar-inline-size`) so the bar ends at its track (KF-D5CBFH; covered in `ui/tests/browser/overlay-nav-stack-classic-scrollbar.spec.ts`). Unit coverage in `ui/tests/unit/tab-navigator.test.tsx` / `tab-navigator-css.test.ts`; three-engine coverage in `ui/tests/browser/overlay-tab-navigator.spec.ts` with `ui/tests/browser/fixtures/overlay-tab-navigator.tsx`.

NavStack transition regression coverage: `ui/tests/browser/nav-stack-animation.spec.ts` checks actual intermediate transforms and live/snapshot opacity through repeated push/pop at wide and narrow widths. The wiring cancels stale animation frames/timers and removes transient copies on interruption/disposal; entering CSS establishes the start state without transitioning toward it.

Inset hover and selection surfaces use the foundation
`--kui-layout-highlight-inset` contract: component CSS subtracts the full inset
from the owning outer radius, and nested toolbar SegmentedControl choices use
the group's derived highlight radius so pill and rounded corners stay concentric.
SegmentedControl passes a choice's `badgePalette` through its existing solid
Badge composition. Badge applies the pair to its own solid color variables.

`DisclosureArrow` ships an 18px root-scaled default through compiled
`remify(18px)` CSS; its typed `size` prop sets the retained
`--kui-disclosure-arrow-size` token. Kerf `Select` keeps its independent Web Awesome expand-glyph scale
at `--kui-disclosure-icon-scale: .5`. Configurable directions animate over the
shortest path; a 180-degree closed-to-open tie uses counterclockwise rotation.

`ListHeader` keeps a semantic count separate from badge/status content. A
non-negative safe-integer `count` requires a localized
`countLabel`, renders as the standard neutral pill (including zero), and joins
the semantic heading or disclosure-button accessible name. Runtime-invalid
counts are omitted; a widened valid count takes precedence over badge and
status. Badge and status can render together and accept explicit `undefined`
for conditional app state.
Toggle mode imports and renders one production `DisclosureArrow` by default,
tracks its direction from `expanded`, and preserves `actionIcon` as a complete
replacement. The header fills its available inline width and keeps a separate
44px action at the logical end with an 18px visible glyph. Menu composition
keeps non-disclosing navigation chevron-free.

## Where to look for X

| If you're touching...                        | look in                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Adding a new public export                   | `src/index.ts` + the relevant module + `docs/8-api-reference.md` — a function export's documented signature is then gated by `scripts/check-doc-api-signatures.mjs` (names + arity + return type vs the emitted `.d.ts`)                                                                                                                                                                                                                                                          |
| JSX attribute alias                          | `src/utils/jsx-attr-aliases.ts` (the `ATTR_ALIASES` map) — a camelCase attribute whose HTML name is not simply its lowercase MUST have a row; `tests/unit/jsx-attr-names.test.tsx` enforces it                                                                                                                                                                                                                                                                                    |
| Whether a JSX attribute may accept `boolean` | `src/jsx-types.ts` header — `boolean` means _HTML boolean attribute_; HTML's enumerated attributes (`draggable` / `spellcheck` / `contenteditable` / `writingsuggestions` / `translate` / `autocorrect`) take keyword strings and are typed that way (`popover` is the sanctioned exception: its bare form is the spec's `auto` state, so boolean stays allowed)                                                                                                                  |
| morph conventions                            | `src/morph.ts` (public `morph()` (KF-150), key matching, `data-morph-skip`, `data-morph-skip-children` (KF-152), `data-morph-preserve` (KF-151), focus preservation), `src/mount.ts` (segment dispatch), `src/mount-list-bindings.ts` (marker → `ListBinding` discovery, orphan pruning)                                                                                                                                                                                          |
| SVG namespace handling                       | `src/toElement.ts` (`SVG_FRAGMENT_TAGS`)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Store reset semantics                        | `src/store.ts` (`REGISTRY`, `resetAllStores`)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Delegation tier docs                         | `docs/5-event-delegation.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Test coverage thresholds                     | `vitest.config.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Release flow / version bumping               | `scripts/release.sh` + shared `scripts/lib/release-common.sh` (preflight, verbatim notes, beta planning, gitgist) + `scripts/sync-lockstep-versions.mjs` for committed lockstep state; `scripts/prepare-release-package.mjs` + the four release workflows for exact tag-derived tarballs (including embedded beta metadata) prepared outside OIDC publish jobs; release notes are drafted via gitgist, whose generated-surface exclusions are documented in AGENTS.md § Releasing |
| Commit-message drafting                      | `npm run commit:msg` → `gitgist --staged --commit-message` (gitgist is a devDependency)                                                                                                                                                                                                                                                                                                                                                                                           |
| GitHub Pages live-demo deploy                | `.github/workflows/pages.yml` + `examples/reactivity-demo/vite.config.ts` (`base: '/kerf/demo/'`) + `site/astro.config.mjs` (`base: '/kerf'`) + `site/package.json` build scripts + `docs/9-live-demo.md`                                                                                                                                                                                                                                                                         |
| Site visual QA                               | From `site/`, `npm run test:visual`; runner in `site/playwright.config.ts`, dynamic all-HTML-surface/viewport audit in `site/tests/full-visual-audit.spec.ts`, optional root- and URL-aware exact route filter via `KERF_VISUAL_ROUTE`                                                                                                                                                                                                                                            |
| Benchmark harness / perf numbers             | `bench/` (`bench/README.md` + `setup.sh` / `run.sh` / `results.sh` / `aggregate-results.mjs` are the LOCAL dev-only harness → gitignored `results.local.*`). PUBLISHED numbers come from `bench/import-krausest.mjs`, which writes the tracked `bench/results.json` + `results.md`; `site/src/components/PerfTable.astro` imports the JSON for the homepage table.                                                                                                                |
| Migrating hub (`/kerf/migrating/`)           | `docs/10-migrating.md` (design doc) + the 15 rendered files under `site/src/content/docs/migrating/`: `index.mdx`, `incremental.md`, and 13 framework pages (`react`, `preact`, `vue`, `svelte`, `solid`, `angular`, `lit`, `alpine`, `htmx`, `jquery`, `redux`, `astro`, `vanjs`)                                                                                                                                                                                                |
| Drop-in AI-tool config                       | `kerf.cursorrules` + `kerf.claude-skill.md` at repo root (source of truth) — both are hand-maintained condensations of `docs/ai/usage-guide.md`. KF-215 ships generated mirrors inside the npm package at `ai/skill.md` / `ai/cursorrules` / `ai/manifest.json`; regenerate via `npm run ai-bundle:sync`; design + canonical-file contract in `docs/12-ai-assistant-configs.md`                                                                                                   |
| First-party components / styles              | `ui/src/`, `ui/docs/component-contract.md`, `ui/docs/accessibility.md`, and `ui/ux-demo/`; package overview in `docs/21-ui-package.md`                                                                                                                                                                                                                                                                                                                                            |

## Update triggers

Update this doc whenever you:

1. Add, rename, or remove a represented source, test helper/spec, numbered/supporting doc, root configuration file, package, or site directory.
2. Add, remove, or change a value, type, overload, or return-handle shape in the main barrel or any public subpath (`package.json` exports included).
3. Change the build output shape, entry list, package script, or canonical command (`tsup.config.ts`, root/package `package.json`).
4. Add or change a conventional `data-*` attribute, marker namespace, dev hook, warning, or other architectural contract.
5. Add a test directory, fixture, helper, browser app, suite convention, or coverage gate.
6. Add or change a repository script or any gate wired into `npm run check` / `check:full`.
7. Add, remove, or rename a site route, migrating page, complete example app, deploy/build input, or benchmark-data consumer.

The UI shared type `SemanticTone` lives in `ui/src/shared/styles/semantic-tone.ts`. `ui/src/shared/styles/sunken-texture.ts` draws the seeded sunken-surface grain tile on a canvas once per document (`ensureSunkenTexture`, called by SunkenPanel, sunken Pane, Workbench, TabNavigator, and the catalog's lowered viewport) and stores it in the private `--_kui-sunken-texture-generated` property that `foundation.css`'s public `--kui-sunken-texture` / `--kui-sunken-surface` tokens layer over the lowered color.
Badge, Chip, StateBanner, and ContentItem use its six roles (`info` maps to brand
color tokens); `BadgeTone` and `StateBannerTone` are deprecated aliases.
`StateBanner.rootAttributes` filters application `data-*` metadata and accepts
`data-key` to keep a focused action in a surviving conditional sibling banner
when an earlier banner disappears (`KF-KDF5YG`).

The UI shared theme and foundation define translucent lowered surfaces and neutral decorative fills/borders; the SunkenPanel catalog composes public components directly without prototype CSS.
`ui/src/components/surfaces/scroll-effect/` owns `ScrollEffect` (KF-YCX1XH:
scroll-linked parallax/reveal/fade/scale/dim presets on any content) and
`scroll-effect.css`, which is also the shared scroll-effect layer:
`[data-kui-scroll-timeline]` is the named view-timeline subject,
`[data-kui-scroll-effect="translate|scale|opacity"]` animates one generic
compositor-only keyframe family configured by inline
`--_kui-scroll-effect-from/to/range`, and the static-fallback matrix is
written once. `ui/src/shared/styles/scroll-effect-layer.ts` formats those
inline inputs; BackdropImage marks its hero, `__layers`, `__blurred`, and
`__dim` with it, and its public CSS entry imports `scroll-effect.css`. Tests:
`ui/tests/unit/scroll-effect.test.tsx`, `ui/tests/browser/scroll-effect.spec.ts`
(Chromium/WebKit animate, every fallback static).
`ui/src/components/layout/sized-region/` owns `SizedRegion` (KF-63XR5K: a
definite height for a nested whole-screen layout), a one-cell grid with fill,
typed height, and min/max bounds; `ui/tests/unit/sized-region.test.tsx` and
`ui/tests/browser/sized-region.spec.ts` (three engines, against the demo) cover it.
`ui/src/components/data-display/value-preview/` owns the `ValuePreview`
read-only output and bounded scrolling styles. Public subpath and catalog demo
compose it with `SunkenPanel`; unit and browser tests cover escaped literal
content, height bounds, and wide/narrow keyboard scrolling.
`ui/src/components/surfaces/editor-frame/` owns the `EditorFrame` geometry and
scroll mode CSS. The public subpath, catalog demo, and unit/browser tests cover
framed and embedded native source and preview compositions.

Toolbar width visibility (`KF-MXE9YV`): `ui/src/wiring/wire-toolbar-visibility.ts` implements disposer-returning nearest-content-box thresholds, exported through `ui/src/wire-toolbar-visibility.ts`. `ui/tests/unit/toolbar-width-visibility.test.ts` covers transitions and cleanup; `ui/tests/browser/toolbar-width-visibility.spec.ts` exercises real CSS resolution, responsive actions, fonts/tokens, rendering and nested relocation across three engines. `KF-JVWC92` makes probe style reconciliation idempotent after CSSOM normalization; `ui/tests/browser/toolbar-visibility-idle.spec.ts` pins idle behavior through real token and width transitions.

Corner status (`KF-PZCPHQ`, non-dismissible top-layer app-level progress): `ui/src/components/feedback/corner-status/corner-status.tsx` renders the `popover="manual"` host (`placement`, `presentation`), `wiring/wire-corner-status.ts` opens connected hosts as renders insert them, and `state-banner.css` styles a banner in that context (no inline margin, elevation, opaque fill). Facades `ui/src/corner-status.{tsx,css}` and `ui/src/wire-corner-status.ts`. `ui/tests/unit/corner-status.test.tsx` covers rendering and wiring; `ui/tests/browser/corner-status.spec.ts` (fixture `fixtures/corner-status-consumer.tsx`) pins top-layer stacking above a fixed max-z-index layer, no focus change, Escape/outside-press persistence, remove/reinsert, and RTL placement across three engines. `StateBanner` `presentation="strip"` (`KF-JQ8FB0`) is the flush full-width band with tone-colored `dividerSides`.

Select menus use native viewport shifting with 10px gutters: default menus grow to content (up to 20rem), while `fitMenu` matches trigger width and long labels wrap. A listbox (like a PopupMenu menu) shifts only along its trigger's edge, never over the trigger: when neither side fits, it opens on the side with more room and scrolls inside its capped height, so a second press on the trigger still closes it. Keep popup sizing and position repairs out of consumer CSS.

### Modal surface viewport configuration

Modal `DialogSurface` accepts a typed `preferredWidth` (`CssLength`) that overrides the `size` preset within the viewport width cap. Typed `viewportGutter` and `maxHeight` (`CssLength` or `"viewport"`) bound the modal; explicit height caps stay within the dynamic viewport minus both gutters. Omitted props keep the default caps, and side-sheet/fullscreen geometry is unchanged. Application render state chooses responsive values, and preview layout remains application-owned. See `ui/docs/surface-scaffold.md`; source is `ui/src/components/surfaces/surface-scaffold/`, with unit serialization/type contracts and `ui/tests/browser/surface-scaffold.spec.ts` wide/phone bounds and focus coverage.

`presentation="bottom-sheet"` attaches a `DialogSurface` to the bottom edge: the top corners keep the dialog radius, the bottom corners are square, and the panel runs behind the home indicator and any virtual keyboard while a block-end padding (the largest of `--kui-safe-area-block-end`, the `visualViewport` keyboard overlap `openDialog` measures, and `env(keyboard-inset-height)`) keeps content above them. `height` / `minHeight` / `maxHeight` measure that visible height, capped at the dynamic viewport minus the top safe area and one gutter. `resizable` adds a top grabber (a focusable "Resize sheet" separator; drag, arrows, Page Up/Down, Home/End) bounded by `minHeight` (default 160px) and the cap; each opening restarts at `height`. The sheet slides up on open and down on dismiss (`enterMotion` / `exitMotion`, `"slide"` default or `"standard"`), with no motion under reduced motion and `:root[data-kui-effects="static"]`. The wiring is `ui/src/components/surfaces/surface-scaffold/internal/dialog-surface-controller.ts` (KF-JR9YFX: replaces the four Web Awesome dialog installers; `openDialog` / `closeDialog`, close requests through `kui-request-close`, motion marks `data-kui-dialog-motion="enter"|"exit"|"pulse"` cleared after enter animation events or a bounded timer, and while open the header/footer measurement, floating-header divider, keyboard inset, and grabber, with owned panel variables restored after a re-render; unit tests `ui/tests/unit/dialog-surface-controller.test.tsx`). The template renders the `.kui-dialog-surface__sheet-handle` grabber, and the controller publishes `--_kui-dialog-surface-sheet-height` (a resized visible height) and `--_kui-dialog-surface-keyboard-inset` on the panel. `ui/tests/browser/dialog-bottom-sheet.spec.ts` covers the catalog's "Resizable Bottom Sheet" geometry at phone and desktop widths, the safe-area and keyboard clearance, drag and keyboard resizing, and the slide marks.

Render a modal dialog as `DialogSurface` itself, a native `<dialog>`: `label` (or `labelledBy` with a `heading`, such as an xl `ToolbarText` with a description) names it, `describedBy` (the heading ToolbarText's `descriptionId`, or app-owned summary copy) describes it as `aria-describedby`, `children` is its body, `footer` holds its buttons, and `headerActions` sit before its close button (`withoutHeader` drops the header for content that owns its heading and close control). Open it with `openDialog(dialog)` and close it with `closeDialog(dialog)` from `@kerfjs/ui/surface-scaffold`; never toggle its `open` attribute. The enter marker stays until the panel and backdrop animations finish, with a bounded fallback for missing events. The close button, any `data-dialog-close` element inside (a Cancel button), Escape, and, with `lightDismiss`, a backdrop press dispatch a cancelable `kui-request-close` (`detail.source`: `close-button`, `escape`, or `backdrop`); cancel it to keep the dialog open (the panel pulses). The native `close` event fires once it closes. `openDialog` installs the listeners and, while the dialog is open, measures its floating header/footer, follows a bottom sheet's keyboard and grabber, and keeps that state across re-renders; import `@kerfjs/ui/surface-scaffold/register` only when a dialog may open some other way. Do not write `wa-dialog` inside a `DialogSurface`.

Toolbar visibility measurement probes and invisible state children are helper-owned and survive Kerf rerenders through `data-morph-preserve`. Actual CSS visibility stays stable while rendering removes transient parent markers, preventing geometry-driven render feedback and repeated probe recreation. Toolbar replacement, explicit internal-node removal and disposal retain their existing behavior.

`ui/src/components/layout/pane/wiring/wire-pane-chrome.ts` (`@kerfjs/ui/wire-pane-chrome`) exports `wirePaneChrome(root, { header?, footer? })`, which closes a Pane's open `overlay` compact chrome on Escape or an outside press through the app's open signals and returns focus to its opener. Tests: `ui/tests/unit/wire-pane-chrome.test.tsx`, `ui/tests/browser/pane-compact-chrome.spec.ts`.

PagedView Linux full-load diagnosis (KF-SAYTM1) uses the manual `.github/workflows/paged-view-diagnostic.yml`, import-only `scripts/prepare-paged-view-diagnostic.mjs` overlay and `ui/tests/browser/diagnostics/paged-view-fixture.ts`. The exact-source two-worker full Chromium suite runs as an uninstrumented control and instrumented comparison with zero retries and unchanged native gestures/assertions. `tests/unit/paged-view-diagnostic.test.ts` guards overlay preservation and workflow load/artifact invariants; the dated report records evidence and limitations.

Buffered TextField wiring in `ui/src/components/forms/text-field/wiring/wire-text-fields.ts` cancels a queued commit when IME composition starts and schedules the final value when it ends. The timer and capture flushes share the pending action in `ui/src/shared/dom/pending-commit.ts`. The unit and browser TextField suites cover an ordinary input timer followed by composition.

MessageComposer wiring in `ui/src/components/forms/message-composer/wiring/wire-message-composers.ts` tracks composition for buffered typing and Enter-to-send. It cancels a pending commit at composition start and applies the normal pause or empty-state crossing rule to the final value. The composer unit and buffered-composer browser suites cover the pending-timer transition.
