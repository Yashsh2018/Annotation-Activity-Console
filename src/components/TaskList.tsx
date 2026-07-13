"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSortField, setSelectedTaskId } from "@/store/tasksSlice";
import {
  selectSortedTasks,
  selectSortField,
  selectSortDirection,
  selectLoadingStatus,
  selectError,
  selectSelectedTaskId,
  selectFilteredCount,
} from "@/store/selectors";
import { TASK_TYPE_LABELS, TASK_STATUS_LABELS } from "@/types/task";
import type { SortField } from "@/store/tasksSlice";

export function TaskList() {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector(selectSortedTasks);
  const sortField = useAppSelector(selectSortField);
  const sortDirection = useAppSelector(selectSortDirection);
  const loading = useAppSelector(selectLoadingStatus);
  const error = useAppSelector(selectError);
  const selectedId = useAppSelector(selectSelectedTaskId);
  const filteredCount = useAppSelector(selectFilteredCount);

  const isLoading = loading === "loading";

  const handleSort = (field: SortField) => {
    dispatch(setSortField(field));
  };

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return "";
    return sortDirection === "asc" ? " ↑" : " ↓";
  };

  // --- Error state ---
  if (error && tasks.length === 0) {
    return (
      <div
        className="p-4 rounded-lg text-sm"
        style={{
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          color: "var(--danger)",
          border: "1px solid rgba(239, 68, 68, 0.2)",
        }}
      >
        <strong>Error loading tasks:</strong> {error}
      </div>
    );
  }

  // --- Loading state (no tasks yet) ---
  if (isLoading && tasks.length === 0) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-12 rounded-lg animate-pulse"
            style={{ backgroundColor: "var(--border)" }}
          />
        ))}
      </div>
    );
  }

  // --- Empty state ---
  if (tasks.length === 0) {
    return (
      <div
        className="text-center py-12 text-sm"
        style={{ color: "var(--muted)" }}
      >
        No tasks match your filters.
      </div>
    );
  }

  return (
    <div>
      {/* Error banner (when we have tasks but also an error, e.g. failed refresh) */}
      {error && (
        <div
          className="px-3 py-2 mb-3 rounded-lg text-xs"
          style={{
            backgroundColor: "rgba(245, 158, 11, 0.1)",
            color: "#b45309",
            border: "1px solid rgba(245, 158, 11, 0.2)",
          }}
        >
          ⚠ Refresh failed: {error} — showing last loaded data.
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div
          className="text-xs mb-2"
          style={{ color: "var(--accent)" }}
        >
          Loading…
        </div>
      )}

      {/* Results count */}
      <div className="text-xs mb-2" style={{ color: "var(--muted)" }}>
        {filteredCount} task{filteredCount !== 1 ? "s" : ""}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: "#f1f5f9", borderBottom: "1px solid var(--border)" }}>
              <th className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                ID
              </th>
              <th
                className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide cursor-pointer select-none hover:opacity-80"
                style={{ color: "var(--muted)" }}
                onClick={() => handleSort("title")}
              >
                Title{sortIndicator("title")}
              </th>
              <th className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Type
              </th>
              <th className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Status
              </th>
              <th className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Assignee
              </th>
              <th className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Annotations
              </th>
              <th
                className="text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide cursor-pointer select-none hover:opacity-80"
                style={{ color: "var(--muted)" }}
                onClick={() => handleSort("updatedAt")}
              >
                Updated{sortIndicator("updatedAt")}
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr
                key={task.id}
                id={`task-row-${task.id}`}
                onClick={() => dispatch(setSelectedTaskId(task.id))}
                className="cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    selectedId === task.id
                      ? "rgba(59, 130, 246, 0.08)"
                      : "var(--card)",
                  borderBottom: "1px solid var(--border)",
                }}
                onMouseEnter={(e) => {
                  if (selectedId !== task.id) {
                    e.currentTarget.style.backgroundColor = "rgba(0,0,0,0.02)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor =
                    selectedId === task.id
                      ? "rgba(59, 130, 246, 0.08)"
                      : "var(--card)";
                }}
              >
                <td className="px-3 py-2.5 font-mono text-xs" style={{ color: "var(--muted)" }}>
                  {task.id}
                </td>
                <td className="px-3 py-2.5 font-medium">{task.title}</td>
                <td className="px-3 py-2.5">
                  <span className="text-xs">
                    {task.type === "unknown"
                      ? `${TASK_TYPE_LABELS[task.type]} (${task.originalType})`
                      : TASK_TYPE_LABELS[task.type]}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`badge-${task.status} inline-block px-2 py-0.5 text-xs font-medium text-white rounded-full`}
                  >
                    {TASK_STATUS_LABELS[task.status]}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-sm">
                  {task.assignee ? task.assignee.name : (
                    <span style={{ color: "var(--muted)" }}>Unassigned</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-sm text-center">
                  {task.annotationCount}
                </td>
                <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted)" }}>
                  {formatTimestamp(task.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatTimestamp(epochMs: number): string {
  const date = new Date(epochMs);
  const now = new Date();
  const diffMs = now.getTime() - epochMs;
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
