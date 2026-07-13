/**
 * ActivityConsole — the main client component that orchestrates everything.
 *
 * Responsibilities:
 * 1. Load cached tasks from IndexedDB on mount
 * 2. Fetch fresh tasks from the REST API (revalidate)
 * 3. Start the WebSocket feed for real-time updates
 * 4. Render filters, task list, pagination, and detail panel
 */

"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchTasks, loadCachedTasks } from "@/store/tasksSlice";
import { selectSelectedTaskId, selectLoadingStatus } from "@/store/selectors";
import { useTaskFeed } from "@/hooks/useTaskFeed";
import { Filters } from "@/components/Filters";
import { TaskList } from "@/components/TaskList";
import { TaskDetail } from "@/components/TaskDetail";
import { Pagination } from "@/components/Pagination";
import { StaleIndicator } from "@/components/StaleIndicator";

export function ActivityConsole() {
  const dispatch = useAppDispatch();
  const selectedId = useAppSelector(selectSelectedTaskId);
  const loadingStatus = useAppSelector(selectLoadingStatus);

  // Connect to WebSocket for real-time events
  useTaskFeed();

  // On mount: load cache first, then fetch fresh data
  useEffect(() => {
    const init = async () => {
      // Step 1: Load cached data for instant display
      await dispatch(loadCachedTasks());

      // Step 2: Fetch fresh data from the server (revalidate)
      dispatch(fetchTasks({ page: 1, pageSize: 20 }));
    };

    if (loadingStatus === "idle") {
      init();
    }
  }, [dispatch, loadingStatus]);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--background)" }}>
      {/* Header */}
      <header
        className="px-6 py-4"
        style={{ borderBottom: "1px solid var(--border)", backgroundColor: "var(--card)" }}
      >
        <div className="flex items-center justify-between max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-xl font-bold">Annotation Activity Console</h1>
            <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              Real-time task monitoring and management
            </p>
          </div>
          <StaleIndicator />
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-[1400px] mx-auto px-6 py-4">
        {/* Filters */}
        <div className="mb-4">
          <Filters />
        </div>

        {/* Two-panel layout */}
        <div className="flex gap-4" style={{ minHeight: "calc(100vh - 180px)" }}>
          {/* Left: Task list + pagination */}
          <div
            className={`${selectedId ? "w-3/5" : "w-full"} transition-all duration-200`}
          >
            <TaskList />
            <Pagination />
          </div>

          {/* Right: Detail panel (shown when a task is selected) */}
          {selectedId && (
            <div
              className="w-2/5 p-4 rounded-lg sticky top-4 self-start"
              style={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                maxHeight: "calc(100vh - 120px)",
                overflowY: "auto",
              }}
            >
              <TaskDetail />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
