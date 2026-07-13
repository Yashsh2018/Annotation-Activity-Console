/**
 * TaskTicker — FIXED version of the buggy component from Part 2.
 *
 * Original bugs and fixes documented in DECISIONS.md.
 * See the bug-by-bug analysis there for root cause explanations.
 */

import React, { useEffect, useState, useCallback } from "react";

type Task = { id: string; title: string; updatedAt: number };

export function TaskTicker({ apiBase }: { apiBase: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // (A) FIXED: Use functional updater to avoid stale closure.
  //
  // BUG: `setTick(tick + 1)` captures `tick = 0` from the initial render
  // because the effect has `[]` deps and never re-runs. The interval
  // callback closes over the initial `tick` value, so it sets tick to 1
  // every second instead of incrementing.
  //
  // FIX: `setTick(t => t + 1)` uses the functional form which receives
  // the current state value, avoiding the stale closure entirely.
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // (B) FIXED: Multiple bugs in this effect.
  //
  // BUG 1 (null fetch): `selectedId` starts as null, so on mount this
  // fires `fetch('/api/tasks/null')` which is a 404 at best.
  // FIX: Guard with `if (!selectedId) return;`
  //
  // BUG 2 (state mutation): `prev.push(t)` mutates the array in place
  // and returns the same array reference. React uses reference equality
  // to detect state changes, so it sees the same object → no re-render.
  // FIX: Return a new array with spread: `[...prev, t]`
  //
  // BUG 3 (duplicates): Clicking the same task twice adds it again.
  // FIX: Check if the task already exists before adding.
  //
  // BUG 4 (missing dep): `apiBase` is used in the effect but not listed
  // in the dependency array. If `apiBase` changes, the effect won't
  // re-run with the new URL.
  // FIX: Add `apiBase` to the dependency array.
  //
  // BUG 5 (no error handling): No `.catch()` means network errors or
  // 404 responses produce unhandled promise rejections.
  // FIX: Add `.catch()` and handle errors gracefully.
  const fetchTask = useCallback(
    (id: string) => {
      fetch(`${apiBase}/api/tasks/${id}`)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((t: Task) => {
          setTasks((prev) => {
            // Deduplicate: if the task already exists, update it in place
            const exists = prev.some((p) => p.id === t.id);
            if (exists) {
              return prev.map((p) => (p.id === t.id ? t : p));
            }
            // Return a new array (not mutation via push)
            return [...prev, t];
          });
        })
        .catch((err) => {
          console.error(`[TaskTicker] Failed to fetch task ${id}:`, err);
        });
    },
    [apiBase]
  );

  useEffect(() => {
    if (!selectedId) return; // Guard against null
    fetchTask(selectedId);
  }, [selectedId, fetchTask]);

  // (C) FIXED: Sort without mutating state.
  //
  // BUG: `tasks.sort()` mutates the state array in place during render.
  // This is a side effect during render, which React may call multiple
  // times (Strict Mode, concurrent features). It also means the `tasks`
  // state reference is modified outside of setState.
  // FIX: Copy first with spread, then sort the copy.
  //
  // ALSO FIXED: Using `key={i}` (array index) as the React key.
  // BUG: In a sorted, dynamic list, index keys cause React to re-use DOM
  // nodes for the wrong items when order changes, leading to visual bugs
  // and stale local state in list items.
  // FIX: Use `key={t.id}` — the stable, unique identifier.
  const sorted = [...tasks].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <ul>
      {sorted.map((t) => (
        <li key={t.id} onClick={() => setSelectedId(t.id)}>
          {t.title} (updated {Math.floor((now - t.updatedAt) / 1000)}s ago)
        </li>
      ))}
    </ul>
  );
}
