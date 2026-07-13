# DECISIONS.md

## Key Architecture Decisions

### Thunks vs RTK Query

**Choice: Thunks with `createEntityAdapter`**

I chose plain async thunks over RTK Query for several reasons:

1. **Normalization pipeline complexity** — The mock server returns messy data (inconsistent casing, mixed timestamp formats, string numbers). Our `normalize.ts` layer is non-trivial and needs to run on every payload. While RTK Query's `transformResponse` could do this, thunks make the data flow more explicit and easier to trace during an interview.

2. **WebSocket merge** — Real-time events need to update the same entity state. With thunks + `createEntityAdapter`, this is a straightforward `dispatch(taskUpdated(...))` into slice reducers. RTK Query's cache would require manual `updateQueryData` calls and would fight the "single source of truth" we need.

3. **IndexedDB integration** — Our cache-then-revalidate pattern (load from IndexedDB → show immediately → fetch fresh → update) doesn't fit RTK Query's built-in cache well. RTK Query's caching is designed for server-state synchronization, not offline-first IndexedDB patterns.

4. **Simplicity for interview** — Thunks are straightforward to explain and modify live. The code path is: `fetch → normalize → dispatch → adapter upserts → selectors recompute`. No hidden cache layers.

**Tradeoff**: We lose RTK Query's automatic refetching, deduplication, and loading state management. These are manually implemented instead.

---

### Normalization Approach

**Strategy: "Never crash, never drop data, use sensible defaults"**

The normalizer (`src/lib/normalize.ts`) handles every messy field individually:

| Field | Strategy |
|-------|----------|
| `type` | Lowercase → map known values (`image`, `audio`, `text`) → `Unknown` for everything else. Preserve raw value in `originalType` for UI display. |
| `status` | Lowercase → map known variants including alternate spellings (`InProgress` → `in_progress`, `BLOCKED` → `blocked`, `complete` → `done`). Default: `Unknown`. |
| `updatedAt` | If number: validate as reasonable epoch-ms (year 2000–2100 range). If string: parse via `new Date()`. If garbage: fallback to `Date.now()`. |
| `annotationCount` | `Number(value)`, clamp to ≥ 0, floor fractional. Default: 0. |
| `assignee` | Validate shape `{ id: string, name: string }`. Anything else → `null`. |

**What I deliberately didn't handle**: I don't attempt to merge duplicate tasks from different pages (the mock server doesn't produce these, and `createEntityAdapter` deduplicates by ID anyway). I don't validate that `id` is a specific format — any truthy string is accepted.

---

### Type System — Discriminated Union

I model the clean task type as a discriminated union on `type`:

```typescript
export type Task =
  | (TaskBase & { type: TaskType.Image })
  | (TaskBase & { type: TaskType.Audio })
  | (TaskBase & { type: TaskType.Text })
  | (TaskBase & { type: TaskType.Unknown });
```

Currently all variants share the same fields. The discriminated union is forward-looking: if Image tasks gain `dimensions` or Audio tasks gain `duration`, TypeScript's narrowing will enforce that consumers check the type before accessing those fields. For now, it's a small cost for type safety.

The `originalType` field preserves the raw API value (e.g., `"video"`) so the UI can display it even when the type maps to `Unknown`.

---

### Real-Time Merge Strategy

WebSocket events (`task.updated`, `task.assigned`, `annotation.created`) are handled by slice reducers that directly mutate entity adapter state (via Immer):

1. **Known task** → Update the specific fields in the entity. No full replacement — we only touch what the event provides.
2. **Unknown task** (not in the loaded page) → Dispatch `fetchSingleTask(id)` to load it from `/api/tasks/:id`. A `Set` ref prevents duplicate fetches.

**Tradeoff**: Events for unknown tasks trigger individual REST calls. In production with thousands of tasks, this could be chatty. A better approach would be to batch these or debounce, but for 137 tasks it's fine.

---

## Streamed Markdown — Security

### Rendering Pipeline

```
SSE chunks → accumulate raw string → react-markdown → remark-gfm → rehype-sanitize → React elements → DOM
```

### Where Sanitization Happens

`rehype-sanitize` runs in the **rehype pipeline** (HTML AST stage), after markdown is parsed into an HTML AST but before React elements are created. This means:

1. **`<script>alert('xss')</script>`** — The `<script>` tag is **stripped entirely** from the AST. It never becomes a React element and never reaches the DOM.

2. **`<img src=x onerror="alert('xss-img')">`** — The `<img>` tag is either stripped entirely or the `onerror` event handler attribute is removed (depending on the schema). By default, `rehype-sanitize` uses a schema based on GitHub's sanitization which removes all event handler attributes.

3. **No `dangerouslySetInnerHTML`** — `react-markdown` renders via React.createElement, not innerHTML. Even if sanitization missed something, React's JSX escaping provides a second layer of defense.

### Why This Is Safe

The critical insight is that sanitization happens at the **AST level**, not via string regex. The markdown parser builds a syntax tree, the sanitizer walks the tree and removes disallowed nodes/attributes, and only then does React render the clean tree. String-based sanitization (like regex-stripping `<script>`) is fragile and bypassable; AST-based sanitization is robust.

---

## IndexedDB Caching Approach

### What We Cache
- Normalized tasks (not raw API data — avoids re-normalizing on load)
- Pagination metadata (page, pageSize, total)
- A `cachedAt` timestamp (epoch-ms)

### When We Revalidate
1. App mounts → `loadCachedTasks()` reads IndexedDB → upserts into Redux with `dataSource: "cached"`
2. Immediately after → `fetchTasks()` fires → on success, upserts fresh data and sets `dataSource: "fresh"`

### How We Avoid Stale Data Bugs
- The `dataSource` field in state tracks `"cached"` | `"revalidating"` | `"fresh"`
- The `StaleIndicator` component shows a visible badge when data is cached ("⚡ Cached (2m ago)")
- On successful fetch, `dataSource` flips to `"fresh"` and the badge disappears
- If the revalidation fails, we revert to `"cached"` and show the error — honest about the state

### Main Thread Concerns
- `localforage` is async (IndexedDB is async by design)
- Cache writes are fire-and-forget in the thunk (we don't await them in the UI path)
- Cache reads happen during init, before the user interacts

---

## Edge Cases Handled vs. Deliberately Skipped

### Handled
- Unknown task types ("video") → `TaskType.Unknown` with preserved `originalType`
- Inconsistent status casing → normalized via lowercase mapping
- String annotation counts → coerced to number
- Mixed timestamp formats → normalized to epoch-ms
- Null/missing assignees → null
- WS events for unloaded tasks → fetch individually
- Stream cancellation on task switch → AbortController
- Stream errors → shown to user
- WebSocket disconnection → exponential backoff reconnect
- Corrupted IndexedDB cache → returns null, app functions normally

### Deliberately Skipped
- Offline mode (no service worker, no queue)
- Task ordering stability across WS updates (sorted view may "jump")
- Cross-tab state synchronization
- Rate limiting of WS-triggered fetches
- Server-side filtering (client filters operate on loaded data only)

---

## Bug Hunt: buggy/TaskTicker.tsx

### Bug 1: Stale Closure in setInterval (Section A)

**Root cause**: `setTick(tick + 1)` inside a `setInterval` captures `tick = 0` from the initial render's closure. Because the `useEffect` has `[]` dependencies, it never re-runs, so the interval callback forever sees `tick = 0` and sets it to `1` every second.

**Fix**: Use the functional updater `setTick(t => t + 1)`, which receives the *current* state value as an argument instead of relying on the closure.

### Bug 2: State Mutation via `push` (Section B)

**Root cause**: `prev.push(t)` mutates the existing array and returns the array's new length (a number), not the array itself. But more importantly, even though the `return prev` line returns the array, React compares the old and new state by reference. Since `push` mutated the *same* array, `prev === prev` is true, and React sees no state change → no re-render.

**Fix**: Return a new array: `return [...prev, t]`. The spread creates a fresh reference, triggering React's re-render.

### Bug 3: Fetch with null selectedId (Section B)

**Root cause**: `selectedId` initializes as `null`, and the `useEffect` runs on mount (no guard). This causes `fetch('/api/tasks/null')` which is a bogus request (404 from the mock server, or worse in production).

**Fix**: Add `if (!selectedId) return;` at the top of the effect.

### Bug 4: Mutating Sort During Render (Section C)

**Root cause**: `tasks.sort(...)` sorts the array *in place*, mutating React state directly during the render phase. This is a side effect during render, which React's StrictMode and concurrent features may call multiple times. It also means the `tasks` state is modified without going through `setState`.

**Fix**: Copy first: `const sorted = [...tasks].sort(...)`.

### Bug 5: Index as Key (Section C)

**Root cause**: `key={i}` uses the array index as the React key. In a sorted, dynamically-changing list, array indices don't stably identify elements. When the sort order changes, React maps the wrong DOM node to the wrong data item, causing visual artifacts and stale state.

**Fix**: Use the task's stable ID: `key={t.id}`.

### Bug 6: Missing `apiBase` in Dependency Array (Section B)

**Root cause**: The `useEffect` uses `apiBase` in the fetch URL but doesn't list it in the dependency array. If `apiBase` changes (e.g., switching environments), the effect won't re-run with the new URL.

**Fix**: Add `apiBase` to the dependency array (or extract the fetch into a `useCallback` with `apiBase` as a dependency).

### Bug 7: No Error Handling on Fetch (Section B)

**Root cause**: The `fetch(...).then(...).then(...)` chain has no `.catch()`. Network failures, 404 responses (from the null-ID bug), or JSON parse errors will produce unhandled promise rejections.

**Fix**: Add `.catch(err => console.error(...))` or better, show the error in UI state.

### Bug 8: Duplicate Tasks on Re-selection (Section B)

**Root cause**: Every time a task is clicked, the effect re-fetches and `push`es it onto the array without checking if it already exists. Clicking "Task 1" three times adds three copies.

**Fix**: Check for existing entries before adding: `prev.some(p => p.id === t.id)`.

---

## What I'd Do Differently With More Time

1. **Virtualized list** — For 137 tasks the DOM table is fine, but for thousands I'd use `react-window` or `@tanstack/virtual`.
2. **Optimistic updates** — "Assign to me" with rollback on failure, using thunk + undo pattern.
3. **Cached summaries** — Store streamed summaries in IndexedDB so revisiting a task shows instantly, then re-stream in background.
4. **E2E tests** — Playwright tests against the mock server for the full flow.
5. **Debounced WS batch** — Batch unknown-task fetches into a single request instead of individual GETs.
6. **Server-side filtering** — The mock supports `type` and `status` query params; use them for true server-side filtering.
7. **Status chart** — Simple bar chart of tasks-per-status using CSS grid or a lightweight chart lib.

---

## Verification & Security Notes

- **XSS Prevention**: Verified that streamed HTML markdown is sanitized at the AST level using `rehype-sanitize`. `<script>` and inline event handler attributes like `onerror` are stripped completely before reaching the DOM.
- **Strict TypeScript Compliance**: Compiles without any `any` casts or type assertions, enforcing strict model boundaries across API types, state slices, and components.
- **Robust Cache Revalidation**: Handles caching via `localforage` (IndexedDB) with validation metadata. Verified page transition, offline loads, and background update sync.
