# 4. Render

`mount(rootEl, render)` is the single rendering primitive.

```ts
import { mount, signal } from 'kerfjs';

const count = signal(0);

const dispose = mount(document.getElementById('app')!, () => (
  <div>
    <span>{count.value}</span>
    <button data-action="inc">+</button>
  </div>
));
```

## 4.1 What `mount` does

1. Wraps `effect()` so the render fn re-runs whenever any signal it reads changes.
2. Evaluates `render()` to a `SafeHtml`. The wrapped `Segment` is either a single static-html node (most renders), or a tree containing `list` segments (anywhere `each(...)` was used) and `mixed` segments wrapping their parents. As a small ergonomic affordance, a render that returns `null`, `undefined`, `false`, or `true` is coerced to "render nothing" (empty string) — so `mount(el, () => cond ? <jsx/> : null)` and `mount(el, () => cond && <jsx/>)` work without each consumer adding a sentinel. Numbers stringify; real strings pass through.
3. **First render:** sets `rootEl.innerHTML` to the flattened HTML (with a sentinel comment before each list), then walks those comments to bind every list to its live parent. Bulk parse, single pass.
4. **Subsequent renders:** builds a marker-only template (lists become `<!--kf-list:N-->` placeholders, _no row HTML_), runs kerf's native morph (`src/morph.ts`) over the static surrounds, then dispatches each list segment to a keyed reconciler that operates directly on the live parent's children. Cache-hit rows are reused verbatim. A changed row keeps its DOM node when the top-level tag stays the same and either its item reference remains in place or its rendered `id`/`data-key` uniquely matches an old row. This applies to a new item object with the same key, even during a reorder, preserving the row and its live descendants. A top-level tag change or ambiguous/missing key on an object replacement still replaces that row. (The pure-content in-place behavior is new in 0.15.0; versions ≤ 0.14.x recreated the row node on a content change instead. One consequence of reusing the node: a CSS enter-animation keyed on the row element's _creation_ no longer replays on a content-only update — key such animations on a state-class toggle if you need them to fire.) Genuinely new rows are batched into one parse and inserted into place; a longest-increasing-subsequence pass keeps reorder mutations to the minimum.
5. Returns a disposer that tears down the effect.

The structural payoff: a thousand-row snapshot where 100 rows changed still scans the 1,000 item references and cache keys, but only those 100 rows miss the memo and need content work; unchanged rows skip JSX evaluation and keep their live nodes. If the item references stay in the same order, same-tag changed rows update in place. If the structure changes too, changed/new rows are bulk-parsed and the LIS pass limits DOM moves. The `arraySignal` path described below avoids the full snapshot scan as well. The static surrounds (which are usually small) go through the general-purpose diff.

Everything above is the **coarse** update path: a signal change re-runs `render()`, then kerf diffs down to the changed nodes. For a hot hole driven by an external signal (a `selectedId` flipping one row's class), you can opt that hole into a **fine-grained binding** — pass the signal itself into the attribute/text and the update skips both the re-render and the reconcile, touching only that node. See [`docs/2-reactivity.md`](2-reactivity.md) §2.9.

### Values bind, structure re-renders

This is kerf's governing update model, worth stating outright. When a signal changes, two things can happen — and _how you reference the signal_ decides which:

- **A value binding** — pass the signal or `computed` _itself_ into a text hole or attribute (`<span>{count}</span>`, `class={selected}`). kerf updates that one node directly: no `render()` re-run, no morph, no reconcile.
- **A structural re-render** — read `.value` _inside_ the render body (`() => <span>{count.value}</span>`). The change re-runs `render()` and kerf morphs the result. This is the right path when the signal changes the _shape_ of the tree (which rows exist, whether a panel is shown), not just a value inside it.

The rule of thumb: **bind values, re-render structure.** A signal handed straight to a hole is the cheapest possible update; a `.value` read in the render body is the general path. Keep per-frame or high-frequency state (a playhead label, a live count, a scrubbing position) in a bound hole the render body never reads, so playback/typing never triggers a full morph. One catch: the `.value` read must happen _inside_ the render function to be tracked — `const x = count.value` captured before `mount()` runs never re-renders. See [`docs/2-reactivity.md`](2-reactivity.md) §2.9 for the binding mechanics.

## 4.2 Morph keys

`morph()` matches elements across the reconciliation by:

- **`id`** — wins over any other key. Useful for singletons.
- **`data-key`** — generic per-row key for list items.

When a keyed element follows ordinary unkeyed siblings whose tags have no
remaining match in the template, the morph removes those siblings in place.
The keyed element stays connected, preserving native state such as an open
popover inside it. When a short run of other siblings (at most 16 nodes, with
no `each()` marker or row) still sits before the keyed element, for example a
differently keyed node or a tag the template needs later, the morph moves that
run past the keyed element instead of moving the keyed element. The order is
the same either way, but engines without `moveBefore()` (WebKit) reset scroll
offsets and drop focus inside a re-inserted subtree (KF-N0WRW8, a closing menu
host before a keyed work area reset its list's scroll). A longer run keeps the
single move of the keyed element.

Elements without a key are matched positionally by tag name, with a forward lookahead: when the element at a position doesn't match (say, a conditional banner was removed this render, shifting everything after it), the diff scans later live siblings for the first same-tag unkeyed element and moves it up instead of rebuilding it from the template. Stateful subtrees — most importantly the parent of an `each()` list — keep their node identity when a sibling before them appears or disappears. Pure-HTML diffs work fine without keys; you only need keys when list rows reorder, are inserted in the middle, or removed.

The lookahead also covers the `each()` list marker itself. A list's begin-anchor is a comment node, and its rows live only in the live tree (the template carries the bare marker), so a conditional sibling _inside_ the list's parent — a header row that comes and goes above the list — would otherwise leave the marker un-matched at the cursor. kerf matches it by its exact marker data and moves it up, carrying its whole run of rows with it, so the list binding never detaches and every row keeps its DOM identity, focus, and caret. Moving the marker and its rows as one unit is what stops a later template sibling (a trailing button, say) from landing between the anchor and the rows it anchors.

A list's **row region** — the marker through its last row — is atomic to the diff: it moves as a unit and the diff's cursor steps over it whole. Anything you inject imperatively _between_ rows is inside that region, so it travels with the list and keeps its position relative to the rows, and the removal pass never reaches it (with or without `data-morph-preserve`). That region belongs to the list reconciler; the diff leaves it alone by design.

Two shapes still rebuild a list's container: an _ancestor's tag_ changing across renders (`<section>` ↔ `<article>` around the same list), and a _same-tag sibling_ that positionally takes the container's place (a `<ul>` banner rendered before a `<ul>` list). Both replace the container, and kerf self-heals — re-binding the list, discarding any rows stranded by the swap, and repopulating. That recovery is correct but lossy: the rows are fresh nodes, so focus, scroll, and IME state on them are discarded.

If the rows should survive, keep ancestor tags stable, and **give the list's own container a stable `id` or `data-key`**:

```tsx
<div>
  {showBanner.value ? <ul class="banner">…</ul> : ''}
  <ul data-key="results">{each(rows.value, …)}</ul>
</div>
```

A key makes the container ineligible for positional matching _and_ findable by key, so no sibling can take its place from either direction. Note the asymmetry: keying the _conditional sibling_ instead only helps when the sibling is being removed — when it reappears, its key has no live counterpart, the diff falls back to position, and the unkeyed container is taken over anyway. Key the container, not the sibling. The opt-in dev warning — `enableWarnings({ listRebind: true })` from `kerfjs/dev`, or `KERF_DEV_WARN_LIST_REBIND=1` under Node — surfaces each list the first time such a rebuild happens (see [`docs/11-dev-warnings.md`](11-dev-warnings.md)).

```tsx
// Reorderable list — give each row a stable data-key
<ul>
  {rows.value.map((r) => (
    <li data-key={r.id}>{r.label}</li>
  ))}
</ul>
```

For large lists, swap `.map(...)` for the `each(items, render, cacheKey?)` helper. It returns a structured list segment that `mount()` recognizes and routes to the keyed reconciler — bypassing the parse-the-whole-table step entirely. Each row is memoized by item identity (with an optional `cacheKey` that captures external state like a "selected id"), so unchanged rows skip JSX evaluation, string-building, _and_ the morph walk. Items must be objects (the cache is a `WeakMap`), and the same object reference must not appear at more than one index — `each()` throws on a duplicate reference, since one object can only map to one cached row node. The immutable-update style elsewhere in this codebase makes the cache work automatically — replace a row with a fresh object and it re-renders, leave its reference alone and it doesn't. Mutating a row in place also works: `arraySignal.update(i, r => { r.x = 1; return r })` re-renders that row everywhere it appears (a second list, another mount, a filtered view), because kerf tracks a per-item content version. Immutable updates remain the idiomatic style, but the mutate-and-return path is supported, not a footgun.

Give a list a **stable key** — `each(items, render, { key: 'results' })` — whenever it can be preceded by a _conditional_ list. Without one a list is identified by its call order, so adding or removing an `each()` above it reassigns its identity and kerf rebuilds it from scratch, costing its rows their DOM nodes, focus, scroll position and in-progress IME. A keyed list doesn't occupy a call-order slot, so keying the conditional list alone usually stabilizes its siblings too. kerf warns once per list in development when it detects the shift. See [`docs/16-list-identity.md`](16-list-identity.md).

When `kerfjs/dev` is installed, if the first row of a list renders without an `id` or `data-key` attribute, kerf logs a one-shot warning (no per-warning switch): keyless rows match positionally, so focus and per-row state jump rows on insert/delete.

```tsx
import { each } from "kerfjs";

<ul>
  {each(rows.value, (r) => (
    <li data-key={r.id}>{r.label}</li>
  ))}
</ul>;
```

> **Memo cache invariant.** The memo cache invalidates _purely_ on the third argument (the `cacheKey` function's return value) plus item identity. If a row's rendered output depends on external state that the memo doesn't include, the row will go stale — kerf will return cached HTML even though the render function would produce something different now. The fix is either: (a) bake that state into the memo (`(r) => \`${r.id}-${selectedId === r.id ? 'on' : 'off'}\``), or (b) own the changing DOM imperatively under `data-morph-skip` and let kerf cache the surrounding shell. The kanban example chooses (b) for the live drag transform; the TodoMVC example chooses (a) for the per-row view/edit flip.
>
> For selection-like state there is a third route that keeps the cache hitting and the row's DOM intact: leave the state out of the rendered HTML and bind the hole to a signal read through `selector()` or `setSelector()`, as in `class={computed(() => isSelected(r.id).value ? 'on' : '')}`. A change then writes only the affected rows' attributes, at O(1) per change. Prefer it for selection.

> **The identity trap — memoization is keyed on object identity, both directions bite.** `each()` caches a row by the _item object's identity_, never by its `data-key` (that attribute is only the DOM-diff hint the reconciler uses to match nodes). Two symmetric mistakes follow, and both have been misread as reconciler bugs:
>
> - **Accidentally _changing_ identity destroys the cache.** A `.map((x) => ({ ...x }))` — or a sort/filter/transform that returns fresh objects — _inside or upstream of_ the `each()` argument hands every row a brand-new reference, so every row misses the HTML cache and re-renders on every pass. A unique rendered `id`/`data-key` still lets the reconciler retain that row's DOM node; it cannot recover the skipped render work. Keep the same object references across renders — immutable updates should replace only the rows that changed, not clone the whole array.
> - **Not changing identity _hides_ an update.** The mirror image: when a row's appearance depends on _external_ state (a `selectedId`, a sort dimension, a "show scores" flag) but the item object is untouched, its identity is unchanged, the cache hits, and the row keeps its old HTML. Dropping to `.map()` (no cache) _appears_ to fix "my rows won't update" — but the real fix keeps the cache and folds that state into `cacheKey` (see the invariant above), or opts the one hot hole into a fine-grained binding (§4.1, _Values bind, structure re-renders_), read through `selector()` when the state is a selection ([`docs/2-reactivity.md`](2-reactivity.md) §2.10).
>
> For a list that is heavily externally-driven, or long enough to need windowing, the optional `bindList` primitive (`kerfjs/list`) is the alternative: it mounts each row individually (so a signal the row reads updates just that row, no full-list pass) and can virtualize the viewport. `each()` stays the default for item-owned-state lists rendered to HTML strings; `bindList` is for surgical per-row updates or virtualization. See [`docs/8-api-reference.md`](8-api-reference.md) §8.11.

> **The `index` argument is a special case of that invariant.** The render function receives the row's position — `each(items, (item, index) => …)` — but `index` is **not** part of the memo key (only item identity, `cacheKey`, and content version are). So a row that keeps its identity while its _position_ changes — a reorder, or an insert/remove/move ahead of it — keeps the HTML it rendered at its old index. A numbered list (`{index + 1}. …`), zebra striping, or an "N of M" label then silently shows the wrong value on the moved rows, while everything else looks right. If the row's output depends on the index, fold the index into the memo key so a shift re-renders the displaced rows:
>
> ```tsx
> each(
>   items,
>   (item, i) => (
>     <li data-key={item.id}>
>       {i + 1}. {item.label}
>     </li>
>   ),
>   { cacheKey: (_, i) => i },
> );
> // combine with your own key if you use one: { key: 'list', cacheKey: (_, i) => i }
> ```
>
> This trades the memo's benefit for those rows (a reorder now re-renders every displaced row, O(n) on a structural change) for correctness — pay it only when the index actually appears in the output. The opt-in dev warning — `enableWarnings({ staleIndex: true })` from `kerfjs/dev`, or `KERF_DEV_WARN_STALE_INDEX=1` under Node — fires the first time a list reuses a memoized row at a changed index while its render function reads the index (see [`docs/11-dev-warnings.md`](11-dev-warnings.md) §11.2.10).
>
> One edge the `cacheKey` fix does _not_ cover: a single `arraySignal` batch in which freshly-inserted rows displace _each other_ — e.g. `batch(() => { rows.insert(1, a); rows.insert(1, b) })`, where the second insert pushes the first to a later index. The workaround re-renders rows that already existed, but a row inserted earlier in the same batch is rendered once at its insert-time index and isn't revisited, so it can show a stale index until the next unrelated re-render heals it. The DOM order is correct; only the `index` value on those brand-new rows lags. The dev warning still flags it. If you index-label rows _and_ do multi-insert batches at the same position, prefer immutable whole-array updates (`signal<T[]>` + `each(items.value, …)`), which always render every row at its final index.

> **Static structural arrays — use `.map()`, not `each()`.** `each()` is for dynamic lists. When the outer array is a module-level constant (`COLUMNS`, settings sections, nav tabs) whose items never change identity, the per-item HTML cache hits every render _forever_ — the row render fn is invoked exactly once at first paint and never again, even when signals it reads change. Signal subscriptions established during that first render get dropped after the next effect run (signal-core only retains subscriptions for signals re-read in the current run), so writes to those signals quietly stop triggering re-renders. The whole rendered tree looks frozen; only elements _outside_ the `each()` reflect updates.
>
> The wrong shape:
>
> ```tsx
> const COLUMNS = [{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'Doing' }, { id: 'done', title: 'Done' }];
> const board = signal<Record<string, Card[]>>({ todo: [...], doing: [...], done: [...] });
>
> mount(root, () => (
>   <div>
>     {each(COLUMNS, (col) => (                  // ← static array; cache-hits forever
>       <div data-key={col.id}>
>         {each(board.value[col.id], (card) => ...)}   // ← signal read never re-tracked
>       </div>
>     ))}
>   </div>
> ));
> ```
>
> The right shape:
>
> ```tsx
> mount(root, () => (
>   <div>
>     {COLUMNS.map((col) => (                    // ← .map: outer loop re-runs every render
>       <div data-key={col.id}>
>         {each(board.value[col.id], (card) => ...)}   // ← inner each() still gets keyed reconcile
>       </div>
>     ))}
>   </div>
> ));
> ```
>
> Rule of thumb: if the array reference is the same across renders AND the row render reads signals, you want `.map()`. If the array is a fresh reference per render (because it came from a signal or a filter/sort pipeline), you want `each()`. Inner `each()` over the _dynamic_ sub-list is fine in both shapes.

### Granular reconcile via `arraySignal`

Pass an `arraySignal` to `each()` and `mount()` runs an even faster path: instead of iterating the whole snapshot to classify changed/unchanged rows, the reconciler consumes the patch queue the `arraySignal` emitted (one `update`/`insert`/`remove`/`move` per mutation) and applies only those to the live DOM. Cost is O(patches), not O(N).

```tsx
import { each, mount } from "kerfjs";
import { arraySignal } from "kerfjs/array-signal";

const rows = arraySignal<{ id: number; label: string }>([]);

mount(rootEl, () => (
  <ul>
    {each(rows, (r) => (
      <li data-key={r.id}>{r.label}</li>
    ))}
  </ul>
));

rows.push({ id: 1, label: "a" }); // 1 insert patch
rows.update(0, (r) => ({ ...r, label: "A" })); // 1 update patch
```

When patches are emitted contiguously (e.g. an append-1k loop, or a partial-update batch), the reconciler bulk-parses them in a single `template.innerHTML` call and applies one `insertBefore` per fragment.

A few invariants the granular path holds:

- **First render takes the snapshot path** even when patches were queued before mount — there's no binding yet to apply patches against, so the whole list is rendered fresh.
- **`replace()` always falls back to snapshot** — wholesale resets are easier to reconcile that way and preserve focus better.
- **A throwing render falls back to snapshot** — pre-rendering happens at JSX-eval time inside a try/catch, so a single bad row doesn't desync the binding from the signal.
- **Drift triggers a rebuild** — if a previous render threw mid-batch, the next render notices that `binding.length + patch_delta !== signal.length` and rebuilds via the snapshot path.
- **An emptied list rebuilds via snapshot on refill** — once a binding's row count reaches zero there is no live row to anchor patches against, so the next non-empty render takes the snapshot path (and re-binds) rather than the patch path.

See §2.6 for the full `arraySignal` API.

## 4.3 Diff escape hatches

Three `data-*` attributes opt portions of the live tree out of the diff. They overlap deliberately — pick the one that matches your reason for excluding the element.

| Attribute                  | Element itself                                  | Subtree                                     | Trailing-removal                                                      | Use when                                                                                                                                                                                                                              |
| -------------------------- | ----------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-morph-skip`          | left verbatim (no attr morph)                   | left verbatim                               | n/a (the element is in the template)                                  | Library-owned hosts: xterm / Monaco / D3 — the library mutates classes too, so you don't want kerf undoing them.                                                                                                                      |
| `data-morph-skip-children` | attrs morph                                     | left verbatim                               | n/a                                                                   | Client-hydrated slots: server emits an empty container, the client fills it asynchronously, but the server's classes / data attrs on the slot itself still need to flow through (e.g. `class="slot is-loading"` → `"slot is-ready"`). |
| `data-morph-preserve`      | attrs morph if key-matched; otherwise untouched | morphed if key-matched; otherwise untouched | skipped (element survives even when the new template doesn't emit it) | Imperatively-injected nodes the consumer added AFTER first render — autoplay `<video>`, tooltip layer, analytics pixel — that aren't in the JSX.                                                                                      |

All three attributes also protect the node from **positional repurposing**: the diff will not adopt a `data-morph-skip` / `data-morph-skip-children` / `data-morph-preserve` live node as the positional match for a template element that makes no such claim. So a library-owned widget or an injected preserved node keeps its identity and contents even when a conditional sibling reappears at its exact position — the template element is inserted fresh beside it instead. A keyed match (`id` / `data-key`) is the one way to deliberately morph such a node in place. The same holds inside an `each()` row: a node you inject under `data-morph-preserve` is invisible to the row's attribute and text fast paths as well, so a row update patches the template's own text and never the injected node's — even when the two happen to read the same (KF-HYAA4T: the text path's live-node lookup used to count the injected node's text, and a coincident value defeated its safety net).

> **Forcing the opposite — replace, don't morph.** Sometimes you specifically want a subtree torn down and rebuilt on fresh DOM when its identity changes (so a library re-initializes cleanly), rather than morphed in place. The blessed API for that is [`remountOn(parent, key, render)`](8-api-reference.md#813-keyed-subtree-replacement--kerfjsremount-subpath) from the optional `kerfjs/remount` subpath: when `key` changes it disposes the old subtree + its mounts and mounts a fresh one; an unchanged key leaves it alone. It names (and replaces) the hand-rolled `data-key={`gen-${n}`}` + `data-morph-skip` counter trick. Pair it with `kerfjs/attach` to bind the widget's setup/teardown to the freshly-created node. The returned disposer is idempotent: its first call tears down the owned subtree and stops watching, then ownership is relinquished so repeated calls cannot remove content another owner later places in the parent.

### `data-morph-skip` — library-owned subtree

Apply this attribute to any element whose subtree AND attributes you DON'T want kerf to touch:

```tsx
<div id="chart-mount" data-morph-skip />
```

After the first render, mount your library widget into `#chart-mount` directly:

```ts
const chart = new ThirdPartyChart(document.getElementById("chart-mount")!);
```

On subsequent re-renders, the diff sees `data-morph-skip` on the host and short-circuits before attribute morphing — so the entire subtree (the chart's internal DOM) AND any classes the library set on the host are preserved. Use this for:

- xterm.js / Monaco-style editors.
- D3 / Plotly / Chart.js mounted regions.
- Any element with imperative DOM mutations you manage yourself.

> **Warning: `data-morph-skip` freezes all static reactive content inside the element.** The morph never visits a skipped element's children, so any JSX that reads signals directly (e.g. `<p>{count.value}</p>`) inside a `data-morph-skip` ancestor silently stops updating — the effect re-runs, the template is re-built, but the morph short-circuits and the new HTML is never applied.
>
> `each()` lists inside a skipped element are a special case: the keyed reconciler operates directly on the live parent and is independent of the morph, so list rows DO still update. This means a `data-morph-skip` element can contain an `each()` list whose rows update while other signal-reactive siblings are frozen — a confusing asymmetry. As a rule: if any direct JSX inside the element reads a signal, don't mark it `data-morph-skip`.
>
> Install `kerfjs/dev` and call `enableWarnings({ eachInMorphSkip: true })` (or set `KERF_DEV_WARN_EACH_IN_MORPH_SKIP=1` under Node; see §11 dev-warnings) to get a runtime warning when an `each()` list's parent chain crosses a `data-morph-skip` boundary.

### `data-morph-skip-children` — client-hydrated slot

Apply this attribute when the _children_ are imperatively painted (and must survive the morph) but the element itself is server-rendered and needs its attributes to keep flowing through:

```tsx
// Server template
<div class={`card-comments ${state}`} data-morph-skip-children />
```

```ts
// Client paints comments into the slot asynchronously
fetchComments(cardId).then((rows) => {
  slot.replaceChildren(...rows.map(renderRow));
});
```

The diff still morphs the slot's `class` (so `is-loading` → `is-ready` transitions work) but leaves the comment rows alone. Use this for any "server controls the shell, client owns the contents" pattern.

The distinction vs `data-morph-skip` matters: if the slot's host classes need to update across renders, you want this, not `data-morph-skip`.

### `data-morph-preserve` — imperatively-injected child

Apply this attribute to an element that the consumer adds to the live tree AFTER first render — a node the JSX never emits but whose lifetime is managed outside kerf:

```ts
// First render emits <article class="card">...</article>.
// Client-side autoplay module appends a hidden <video> per card:
const v = document.createElement("video");
v.dataset.morphPreserve = ""; // any value (even '') opts the node out of removal
v.muted = true;
v.playsInline = true;
v.src = card.videoUrl;
card.appendChild(v);
```

On the next render kerf's template still emits just `<article class="card">…</article>` (no `<video>`). Without the attribute, a full diff removes the `<video>` because nothing in the new template matched it. A text-only `arraySignal.update()` may take a faster path before that full diff; an unmarked injected node whose text happens to match a template text node can receive the text patch instead. Mark injected elements when adding them. With `data-morph-preserve`, kerf skips the node in the fast-path text mapping and the full diff's trailing-removal pass, so it survives without diverting a template update.

Scope is deliberately narrow — it's an **end-of-list-discard opt-out**, nothing more:

- If a keyed match (`id` / `data-key`) in the new template lines up with the preserved element, kerf will still move it to wherever the template places it (`moveBefore()` where supported, with an `insertBefore()` fallback). The attribute doesn't pin position.
- Attribute morphing and child diffing still run on a matched preserved element exactly as on any other element. The attribute only affects the "unmatched → remove" decision.
- **It protects the node at its own level only — it does not make its ancestors immortal.** If a render drops the element the preserved node lives inside, the whole subtree goes and the preserved node with it. That's intended: your template said that region is gone, and re-homing the node elsewhere would be guesswork. Attach the node to a host the template keeps if it needs to outlive one. (This also applies to `each()` list containers: a container rebuilt by a same-tag conditional sibling — see §4.2 — takes preserved descendants with it, and keying the container prevents that.)
- Use `data-morph-skip` if you also need the element's subtree/attributes left alone.

Comparison:

- `data-morph-skip` covers _library-owned hosts_: the whole region is off-limits.
- `data-morph-skip-children` covers _server-rendered shells_: attributes flow, children are off-limits.
- `data-morph-preserve` covers _imperatively-injected children_: the element keeps existing across renders even though kerf's template never mentions it.

## 4.4 Focus + selection preservation

When the diff is about to update an element that is currently the active element, kerf preserves the user's in-progress edit. The mechanism differs by element kind:

### `<input>` (text-entry types) and `<textarea>`

For `input[type=text|search|url|email|tel|password|""]` and `<textarea>`, kerf:

- Copies the live `.value`, selection endpoints, and `selectionDirection` onto the morph target.
- Lets the diff proceed with the update.

The result: attribute updates from the surrounding render still apply (className, disabled, etc.), but the user's typed value and cursor position survive. They never see their cursor jump mid-keystroke.

Other input types (range, color, file, date, checkbox, radio…) don't have meaningful text-selection state, so they aren't touched specially — the diff proceeds normally.

### Form-state properties: `checked`, `value`, `selected`

Browsers detach a form control's live property from its attribute once the control is "dirty" (the user — or script — has touched it): after that, the attribute is only the _default_. An attribute-only reconciler would update `checked=""` on a checkbox the user already clicked while the visible checkmark stayed stale.

kerf closes this gap with one rule: **whenever the diff (or a fine-grained signal binding) actually mutates a `checked`, `value`, or `selected` attribute, the matching property is synced too.** The consequences:

- **Controlled usage works after user interaction.** `checked={done.value}` re-checks a box the user unchecked; `value={v.value}` updates a non-focused input the user typed into; `selected` flips a `<select>` back. A controlled `<textarea>{text.value}</textarea>` follows template-text changes the same way.
- **Uncontrolled usage is untouched.** JSX that never mentions the attribute never mutates it, so the user's state survives unrelated re-renders — the same philosophy as the user-agent-owned `open` attribute on `<details>`/`<dialog>`.
- **The focused element still wins.** A focused text input or textarea keeps the user's in-progress edit (the preservation rules above take precedence over `value` sync).
- **The property is written before the attribute (KF-FMGEJ6).** WebKit keeps a clean input's `change` baseline at the value it was parsed with when only the `value` attribute changes, so an input re-pointed from `A` to `B` would fire no `change` when the user types `A` back. Writing the property first moves that baseline; the end state is the same in every engine.

### `[contenteditable]`

For a focused contenteditable, kerf takes the heavier-handed approach: **the entire subtree is skipped on this morph**, the same way `data-morph-skip` works. The user's typed content, caret position, and any multi-range selection survive verbatim — including any custom DOM they produced (`<b>`, `<a>`, line breaks, etc.). The trade-off is that _any_ update to the contenteditable's attributes or children is also deferred until the next render after the user blurs.

This is the behavior you almost always want for in-progress rich-text editing: don't disturb the editor mid-edit. If you want kerf to drive a contenteditable's content despite the user being focused, that's outside the framework — manage it imperatively or move that state outside the contenteditable.

### Non-text focused elements

For anything else with focus (a `<button>`, `<a>`, `<div tabindex>`), attributes and children reconcile normally. If a move drops focus while the element survives, kerf restores focus without scrolling it into view (KF-VFJ5FZ).

### Across `each()` reorders

When the keyed list reconciler moves a row whose descendant is the focused element, the row's DOM node is reused. Before every `each()` or `bindList` move pass, kerf snapshots the active element plus an input/textarea range and direction or the exact contenteditable Selection boundary nodes and offsets, then re-applies that state afterwards. Restoring focus does not scroll the element into view. This covers engines that blur on `insertBefore` and engines whose native move keeps focus but retargets a contenteditable caret.

Where the engine supports `Node.prototype.moveBefore()` (Chromium 133+, spreading), connected-row moves are performed atomically without disconnecting the node, preserving richer state such as `<iframe>` documents, playing media, and running CSS animations. The focus snapshot still runs: Firefox can keep the contenteditable focused while retargeting its live Selection (and even a cloned Range) to the list parent during `moveBefore()`. Kerf therefore records raw boundary-node references plus offsets and reconstructs the selection after the move. This is fully transparent; see [`docs/18-state-preserving-moves.md`](18-state-preserving-moves.md).

A row whose HTML changed (cache miss) usually keeps its node too. The snapshot reconciler updates a changed row in place when item references stay in order, and also when a new object uniquely matches an old row by its rendered `id`/`data-key`, including during a reorder. An `arraySignal` `update()` patch uses the same attribute/text fast paths and element-level morph. Focus, caret, and IME state inside matched descendants survive. A top-level tag change replaces the row; on a new object, a missing or ambiguous key also prevents reuse.

### Choosing a form pattern

The rules above add up to one practical guarantee for app authors: **you do not need to pull form state out of signals to keep it from being clobbered.** A focused `<input>`, `<textarea>`, or `[contenteditable]` keeps its value and caret across any re-render — a full `mount()` re-render, a sibling update, or a keyed list reorder alike. Reactivity and live text entry coexist; the common instinct to route input state through a plain (non-reactive) object "so typing never resets the field" is unnecessary.

Two patterns are supported. Pick one per field:

- **Uncontrolled (the default for text entry).** Don't bind `value` at all. The DOM owns the field; you read it when you need it — typically from a `delegate()` handler at submit or change time (`e.target.value`). Because the template never mentions `value`, no re-render can touch it (see _Form-state properties_ above). This is the simplest, fastest path and what most fields want.

- **Controlled.** Bind `value={sig}` and write the signal back on `input` (usually `delegate(root, 'input', selector, …)`). The signal is the source of truth; while the field is focused, both morph and the binding writer skip its `value`, so your keystrokes and caret are never overwritten mid-edit. Use this when something _other_ than the user also sets the field — a "clear" button, a preset, a value derived from another signal.

```tsx
import { signal, mount, delegate } from "kerfjs";

const name = signal("");

mount(root, () => (
  <label>
    Name
    {/* value binds one-way (signal -> DOM); the input event carries DOM -> signal */}
    <input class="name-field" value={name} />
  </label>
));

// DOM -> signal. A direct listener would be dropped on re-render, so delegate
// from a stable root; the handler survives every morph.
delegate<HTMLInputElement>(root, "input", ".name-field", (_e, el) => {
  name.value = el.value;
});
```

There is deliberately no `bindValue(el, signal)` helper: real controlled handlers almost never just mirror the value — they transform, derive sibling fields, normalize in place, or fire side effects (e.g. deriving a slug from a label, upper-casing, clamping length, scheduling a save). The `delegate('input', …)` handler is where that logic lives, so a mirror-only helper would help the rare trivial case and mislead the rest. For a field where nothing but the user writes it, prefer the uncontrolled pattern and skip the binding entirely.

**The boundary.** The preservation guarantee holds while the input's **own DOM node is matched** across the reconcile. It is lost when that node is _replaced_ — a top-level tag change on the row, a dropped ancestor, or an object replacement whose row has no unique rendered key (see _Across `each()` reorders_ above). This is the same rule every preserved thing follows. Practically: give an input that lives inside a list row or a conditionally-rendered region a stable `id` or `data-key` so the reconciler matches it instead of replacing it.

**The one caveat.** A controlled `value={sig}` _does_ update while the field is **not** focused — correct controlled-input behavior, but it means a background signal change can replace text a user typed and then tabbed away from before committing. If you don't want that, use the uncontrolled pattern.

## 4.4.1 User-agent-owned state attributes

A handful of HTML elements have boolean attributes that the _user agent_ sets in response to user interaction — `<details open>` and `<dialog open>` are the canonical pair. When a user expands a `<details>`, the browser adds `open=""` to the element. If kerf's morph treated that attribute like any other developer-authored attribute, the next re-render would see the live `open=""` against a template without it and remove it — collapsing the user's expansion.

To keep uncontrolled `<details>` and `<dialog>` working naturally, the morph **never removes `open` from these elements**. The attribute is treated as user-agent-owned: the diff doesn't know whether the developer or the browser put it there, so the safe default is to leave it alone.

The same rule covers **`open` on custom elements** (any hyphenated tag). Web Awesome's popups — `wa-select`, `wa-dropdown`, `wa-details`, `wa-dialog`, `wa-drawer`, `wa-popover` — reflect their live open state to `open`, so stripping it on an unrelated re-render closed an open popup under the user (KF-900A8V, surfaced by a consumer's flaky "select closes right after opening" test). A template can still _set_ `open`; it just can't remove one the element owns. The rule lives in one helper, `src/utils/isUserAgentOwnedAttr.ts`, shared by the morph and the keyed-list attribute fast path.

### Trade-off

Controlled-style usage where a signal flips `open` from `true` → `false` does NOT auto-collapse the element:

```tsx
// Open the panel from JSX — works.
<details open={isOpen.value}>...</details>
//   isOpen.value === true  → open attribute set on the live element.
//   isOpen.value === false → open attribute is NOT removed (it survives like a user-set one).
```

If you need controlled behavior, drive `open` imperatively from a signal subscription:

```tsx
import { effect } from "kerfjs";

mount(rootEl, () => <details id="panel">...</details>);
effect(() => {
  const det = document.getElementById("panel") as HTMLDetailsElement;
  if (det) det.open = isOpen.value;
});
```

Or design around the element's native semantics: render `<details>` once, listen for the `toggle` event, and push the open state into a signal — that way the user's interaction and your state stay in sync without the framework arbitrating.

### Custom elements own their `role` and `aria-*`

Web components conventionally own their host's accessibility semantics: Web Awesome's `wa-option` sets `role="option"`, `aria-selected`, and `aria-disabled` from its live state; `wa-divider` sets `role="separator"` and `aria-orientation`; Shoelace, FAST, and Spectrum do the same in `connectedCallback` / `updated`. A template almost never mentions these, so an ordinary remove pass would strip them on the next re-render and assistive technology would lose the element's role and state.

So on **custom elements** (any hyphenated tag), `role` and every **`aria-*`** attribute are element-owned, exactly like `open`: the morph and the keyed-list attribute fast path never _remove_ them just because the template omits them. Everything else still applies:

- A template can still **set** or **change** them (`<wa-divider role="separator">`, `aria-label={label}`); a changed value is written as usual.
- A **signal binding** can still remove them. Bindings are explicit intent and do not consult this rule: `aria-expanded={expandedSig}` with the signal set to `null` / `false` removes the attribute; a later value sets it again.
- **Plain elements are unchanged.** A `role` / `aria-*` on a `<div>` or `<li>` that the template omits is removed, as before.
- `tabindex` is deliberately not included — it is too often template-driven.

Trade-off (the same one as `<details open>`): a static template cannot remove a `role` / `aria-*` from a custom element by omitting it — `aria-pressed={on ? "true" : undefined}` leaves the last `"true"` in place when `on` flips false. Render an explicit value instead (`aria-pressed={on ? "true" : "false"}`), bind it to a signal, or remove it imperatively.

The rule is the same helper, `src/utils/isUserAgentOwnedAttr.ts` (KF-KQWZ8M; surfaced by an audit of the Web Awesome elements `@kerfjs/ui` renders, where a re-render stripped `wa-option`'s and `wa-divider`'s roles). It replaced a Select-specific restore observer in `@kerfjs/ui`.

### Custom elements keep attributes the template never rendered

Custom elements also reflect their own **defaults** onto the host: Web Awesome's `wa-button` sets `variant="neutral"`, `appearance="accent"`, and `size="m"`; `wa-tag`, `wa-badge`, `wa-input`, `wa-textarea`, `wa-select`, `wa-dropdown`, and `wa-dropdown-item` do the same for theirs. A template that omits them used to lose them on every re-render that reached the element: the morph removed the attribute, Lit put it straight back, and the element ran a full update. One row selection on a 300-row page flipped `wa-tag`'s `variant` and `appearance` on every row (1,200 attribute mutations and 300 Lit updates), and a `wa-textarea`'s update forced a layout on every render.

So on **custom elements** (any hyphenated tag), the morph records which attribute names the template rendered on the element, and REMOVES an attribute the template omits only when the previous template rendered it:

- A template that **stops** rendering an attribute still removes it (`disabled={busy}` flipping false removes `disabled`).
- An attribute the template **never** rendered — a reflected default, or one the component or app set itself — is left alone.
- An element **kerf creates** — on a mount's first render, a morph insertion or tag-change replacement, or a new `each()` row — starts with the record of its own template, taken before the element connects (so before it can reflect anything). Its very first re-render therefore already leaves reflected defaults alone (KF-G7N4PK: seed the record at creation). An element kerf did not create (markup set some other way and then morphed) has no record until its first attribute sync, which uses the ordinary remove-what-is-absent rule once.
- The keyed-list attribute fast path diffs the old row template against the new one, so it already removes only what the template rendered; it drops the morph's record when it rewrites a row's attributes, so a later morph falls back to the ordinary rule rather than trusting a stale record.
- **Plain elements are unchanged.** The record lives in a symbol-keyed property on the element (`RENDERED_ATTRS` in `src/utils/isUserAgentOwnedAttr.ts`), so it lives exactly as long as the element.

Trade-off: an attribute an app sets imperatively on a custom element (and never renders) survives re-renders. To have kerf own it, render it.

The `open` / `role` / `aria-*` rule above still applies on top of this (KF-K8S4RX; surfaced by Web Awesome host churn measured in a 300-row consumer app).

## 4.4.2 Imperative DOM mutations and the no-op-render fast path

`mount()` re-runs your render function whenever a signal it read changes. On each re-run kerf compares the new "static surrounds" HTML (everything outside `each()` lists) against the previous render's. **If they're byte-for-byte identical, the diff is skipped entirely** — the cost-saving optimization that lets a list signal flip a class without paying for a parent walk.

The implication for imperative DOM mutations: any attribute, text node, or child you set on a kerf-managed element via `el.setAttribute(...)`, `el.appendChild(...)`, or similar **survives across no-op re-renders**. The framework's "smallest cut" model says: if JSX didn't ask for the change, don't touch what's there.

```tsx
const tick = signal(0);
mount(rootEl, () => {
  void tick.value; // re-renders on every tick
  return <div className="card">hello</div>; // …producing the same HTML
});

const div = rootEl.querySelector("div")!;
div.setAttribute("data-instrumented", "true"); // imperative mutation

tick.value = 1;
// div.getAttribute('data-instrumented') === 'true'
// — no diff ran, the attribute survived.
```

The complementary half: **when the surrounds DO change**, the diff runs and `morphAttributes` removes anything the JSX didn't authorise:

```tsx
const label = signal("first");
mount(rootEl, () => <div className="card">{label.value}</div>);
const div = rootEl.querySelector("div")!;
div.setAttribute("data-instrumented", "true");

label.value = "second"; // surrounds changed → diff runs → attribute wiped.
```

Custom elements are the exception: there the morph removes only attributes its previous template rendered (see §4.4.1), so an imperative attribute on a `wa-*` host survives.

**Change-scoped diff (KF-HA8R27: parse + morph only the elements whose markup changed; KF-03KWNV extended it to renders with `each()` lists).** When the surrounds change, kerf diffs the previous and next surrounds strings, finds the innermost element enclosing the change whose markup parses context-free, and parses + diffs only that element's changed children. It falls back to the whole-tree diff whenever it cannot prove the scoped result identical. The rule above then narrows from "the surrounds changed" to "**that element's markup changed**": the example's `label` change still wipes `data-instrumented` (the `div` holds the change), but an imperative attribute on an unchanged sibling or on an ancestor of the change survives, exactly as it does on a no-op render. Renders with `each()` lists take the same path: a list's rows never appear in the surrounds string, and the whole-tree diff never touches them either, so the scoped diff skips them when it counts and indexes an element's live children. A change beside the list (a details pane, a toolbar, a count, even a sibling inside the rows' own container) is diffed without visiting the rows, and the `kf-list:` marker scan that follows skips the bound rows too, so selecting one row of a large memoized `each()` no longer costs a walk over every row.

**A path element the scoped diff cannot descend (KF-D1C1ME: morph that element, not the whole mount).** The walk from the mount root down to the changed element checks each element on the way. When one holds children the template lacks (a `data-morph-preserve` node an integration appended), lost children, carries `data-morph-skip` / `data-morph-skip-children`, or has focus, the scoped diff morphs that element alone, parsed in its parent's context, with the whole-tree diff's own rules for skip markers, focused inputs, and list rows. Everything outside that element is unchanged, so the result equals the whole-tree diff while imperative state elsewhere survives. Only a mismatch at the mount root, or an element on the path whose tag no longer matches the previous render, still sends the render to the whole-tree diff.

### Practical guidance

- For library-owned subtrees (charts, terminals, editors), use `data-morph-skip` to opt out of diffing entirely. The fast path's behavior above is brittle as a long-term plan because _any_ change to the JSX surrounds will wipe your imperative mutations on the next render.
- For attribute reflection (e.g. an MutationObserver-driven highlight), prefer driving the attribute through a signal so the JSX is the source of truth. The fast path then becomes irrelevant.
- For one-off attribute pokes (analytics IDs, ARIA mirrors), the fast path means the poke usually sticks — but you should expect it to disappear the moment the surrounding render changes shape. Design for that.

### Why kept this way

The alternative — running the diff on every render even when nothing changed — costs ~8 ms per update on partial-update / select-row / swap-rows in the krausest harness (the scenarios where the list changes but surrounds don't). The "smallest cut" promise is the framework's headline. The fast path is kept and documented here.

## 4.4.3 Using `morph()` outside of `mount()`

`morph(liveRoot, template)` is the same reconciliation primitive `mount()` uses internally, exported for one-shot use against an already-populated element. Reach for it when `mount()`'s "wipe and bulk-render on first paint" semantics don't fit — typical cases:

- **SSR / static-fragment hydration.** The server delivered an HTML fragment; you want to reconcile it toward a freshly-built version after some client-side state arrives, without throwing away the DOM nodes the server already streamed.
- **Page-refresh diffs.** You hold freshly-built content for a card and want the live card's children on screen to morph to match — preserving focused input state and user-toggled `<details open>` while making the descendants' attributes and children match the template (the card element's own attributes are not touched). Imperative attributes absent from the template are removed unless an ownership escape hatch applies.
- **Third-party widget remounts.** The widget rendered something; you have a new version of "what it should look like" as HTML and need an in-place update.

```ts
import { morph } from "kerfjs";

// Element template: its CHILDREN become liveCard's children; the template
// element's own tag and attributes are ignored
morph(liveCard, freshlyBuiltCard);

// Raw HTML string: describes liveCard's children, not liveCard itself
// (parsed into a transient element whose tag matches liveCard)
morph(liveCard, '<h2 class="card-title">…</h2><p>…</p>');

// SafeHtml (e.g. from `raw()` or a JSX expression)
morph(liveCard, raw(htmlFromServer));
```

`morph()` reconciles only `liveRoot`'s **children**. The root element itself is never replaced and its own attributes are never touched — set them directly if they need to change. `template` therefore describes the content that goes inside the root: for an `Element` template, its child nodes are used and its own tag and attributes are ignored.

`morph()` honors every short-circuit `mount()`'s internal pipeline uses: `data-morph-skip`, `data-morph-skip-children`, `data-morph-preserve`, focused-input value + selection preservation, focused-`[contenteditable]` subtree preservation, and the user-agent-owned `open` attribute on `<details>`, `<dialog>`, and custom elements (any hyphenated tag), plus the element-owned `role` / `aria-*` on custom elements and the custom-element rule that removes only attributes the previous template rendered. Match keys (`id`, then `data-key`) work the same way as inside a mount.

What `morph()` doesn't do: it isn't reactive (no signal subscription, no effect). It runs once per call. If you want re-renders, use `mount()`. If you want a one-shot reconciliation against a tree you already own, `morph()` is the primitive — five lines of glue away from what would otherwise force you back to `mount()`'s wipe-and-rebuild semantics or to a third-party morph library.

The internal third parameter (`ownedItems`) coordinates with `mount()`'s list reconciler and should be omitted by public callers.

## 4.5 Multiple `mount()` calls

You can call `mount()` on different elements for different parts of the page. Each one gets its own `effect()` and tracks its own signals:

```ts
mount(badgeEl, () => <span>{cart.state.value.items.length}</span>);
mount(listEl,  () => <ul>{cart.state.value.items.map(renderRow)}</ul>);
mount(footerEl, () => <div>{cartTotal.value.toFixed(2)}</div>);
```

Each region re-renders only when its own dependencies change. Adding an item to the cart triggers all three; changing an unrelated piece of state triggers none.

The regions must be disjoint: mounting the same element twice, or an element inside (or containing) an already-mounted tree, throws immediately — one mount per tree. Compose with plain functions that return JSX instead of nesting mounts; see §11.2.14 in `docs/11-dev-warnings.md` for the guard's details. **One sanctioned exception:** an element carrying both `data-kerf-overlay-host` and `data-morph-skip` (the overlay host slot, see `popover()` in the API reference) is a boundary between two mounts. `kerfjs/overlay` mounts surfaces inside it, and the enclosing mount leaves it alone: its morph skips the subtree, the nesting guard stops there, and its binding and `each()` marker scans never descend into it.

### What a re-render costs

The diff is scoped to what changed; building the template is not. A re-render runs the whole render function again, so every component it calls rebuilds its markup whether its inputs changed or not, and the cost of one pass grows with the number of elements the render function emits. Measured in Chromium on an Apple-silicon laptop (KF-6YWB4V), a page of 2,000 plain `.map()` table rows whose one-line status text changes spends about 3 ms per pass building the template, against well under a millisecond for kerf's own scan and scoped diff of that change. When a value updates often on a large page, keep it off the page's render pass:

- **Bind it.** Interpolate the signal itself (`{progress}`, `class={state}`): a write updates that one node and never re-runs the render function (§4.1).
- **Render large row lists with `each()`.** Its per-item memo skips the JSX of every unchanged row: the same 2,000 rows cost about 0.1 ms per pass through `each()` against about 1.6 ms through `.map()`.
- **Give an independently updating region its own `mount()`.** A status line, a progress readout, or a chat transcript that ticks while the rest of the page is idle then re-renders alone.

## 4.6 Server-rendering

`SafeHtml.toString()` is server-safe. You can build the same JSX server-side, write the resulting string into your HTML response, and then call `mount()` on the same element on the client. The first-render path bulk-renders into the existing DOM via `innerHTML`; if the server output and client output match (which they should, given the same store state), the resulting tree is identical — and signal subscriptions are now wired up for future updates.

This isn't a full SSR story (no streaming, no hydration mismatch detection), but it's enough for "render once on the server, hydrate interactivity on the client" workflows.

## 4.7 Disposing

The disposer returned by `mount()` tears down the effect:

```ts
const dispose = mount(rootEl, render);
// later, when rootEl leaves the DOM:
dispose();
```

After dispose, signal mutations no longer trigger re-renders for this mount. The DOM tree itself is left as-is — kerf doesn't clear it; you do.

### A throwing first render is rolled back

`mount()` runs the first render synchronously, so an error thrown during it — by `render()` itself, by an `each()` row that breaks the one-element row contract, or by a fine-grained binding whose first value throws — propagates out of `mount()` as the original error object, and no disposer is returned. Before rethrowing, `mount()` releases everything it had acquired: the render effect, every binding effect already wired (global holes and `each()` row holes), the list bookkeeping, the opt-in `kerfjs/dev` listener-rebuild observer, and the one-mount-per-tree marker. The element is put back to the child nodes it held before the call — the same node objects, so server-rendered markup survives and an empty element stays empty — rather than left holding a half-rendered tree. Calling `mount()` again on the same element then works normally.

This applies to the first render only. A later re-render that throws propagates to the signal write that triggered it, and the mount stays live: the next signal change re-runs the render.

## 4.8 What `mount` does NOT do

- It doesn't manage component lifecycle. There's no `onMount` / `onUnmount` / `onUpdate` hook. Use `effect()` directly if you need a side effect tied to a signal.
- It doesn't batch updates across animation frames. If a signal mutates 100 times in 16ms, the render fn runs 100 times. Use `batch()` if you have a multi-write action that should fire once.
- It doesn't diff what didn't change shape. A re-render whose static-surrounds HTML is byte-for-byte identical to the previous render skips the template build, parse, and morph walk entirely (the §4.4.2 fast path) — only list segments still dispatch to their reconcilers. When the surrounds DO change, the diff walks the tree with per-element `isEqualNode` short-circuits — and, whenever it can prove the result identical, it parses and walks only the elements whose markup changed (§4.4.2), with or without `each()` lists.
- It doesn't start View Transitions for list changes. The [consumer recipe](view-transitions.md) wraps the app's state mutation with `document.startViewTransition()`; the [design decision](view-transitions-design.md) explains the timing boundary.
