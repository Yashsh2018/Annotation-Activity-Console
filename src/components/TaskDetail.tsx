"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSelectedTaskId } from "@/store/tasksSlice";
import { selectSelectedTask, selectSelectedTaskId } from "@/store/selectors";
import { TASK_TYPE_LABELS, TASK_STATUS_LABELS } from "@/types/task";
import { StreamedSummary } from "./StreamedSummary";

export function TaskDetail() {
  const dispatch = useAppDispatch();
  const task = useAppSelector(selectSelectedTask);
  const selectedId = useAppSelector(selectSelectedTaskId);

  if (!task) {
    return (
      <div
        className="h-full flex items-center justify-center text-sm"
        style={{ color: "var(--muted)" }}
      >
        <div className="text-center">
          <div className="text-3xl mb-2">📋</div>
          <div>Select a task to view details</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">{task.title}</h2>
          <span className="text-xs font-mono" style={{ color: "var(--muted)" }}>
            {task.id}
          </span>
        </div>
        <button
          id="close-detail"
          onClick={() => dispatch(setSelectedTaskId(null))}
          className="p-1 rounded-md hover:opacity-70 transition-opacity text-lg leading-none"
          style={{ color: "var(--muted)" }}
          aria-label="Close detail panel"
        >
          ✕
        </button>
      </div>

      {/* Metadata grid */}
      <div
        className="grid grid-cols-2 gap-3 mb-4 p-3 rounded-lg"
        style={{ backgroundColor: "#f8fafc", border: "1px solid var(--border)" }}
      >
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
            Type
          </div>
          <div className="text-sm">
            {task.type === "unknown"
              ? `${TASK_TYPE_LABELS[task.type]} (${task.originalType})`
              : TASK_TYPE_LABELS[task.type]}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
            Status
          </div>
          <span
            className={`badge-${task.status} inline-block px-2 py-0.5 text-xs font-medium text-white rounded-full`}
          >
            {TASK_STATUS_LABELS[task.status]}
          </span>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
            Assignee
          </div>
          <div className="text-sm">
            {task.assignee ? (
              <span>
                {task.assignee.name}{" "}
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  ({task.assignee.id})
                </span>
              </span>
            ) : (
              <span style={{ color: "var(--muted)" }}>Unassigned</span>
            )}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
            Annotations
          </div>
          <div className="text-sm font-medium">{task.annotationCount}</div>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
            Updated
          </div>
          <div className="text-sm">{new Date(task.updatedAt).toLocaleString()}</div>
        </div>

        {/* Meta info if present */}
        {Object.keys(task.meta).length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--muted)" }}>
              Meta
            </div>
            <div className="text-xs font-mono" style={{ color: "var(--muted)" }}>
              {JSON.stringify(task.meta)}
            </div>
          </div>
        )}
      </div>

      {/* AI Summary */}
      <div>
        <h3 className="text-sm font-semibold mb-2">AI Summary</h3>
        <div
          className="p-3 rounded-lg"
          style={{ backgroundColor: "#f8fafc", border: "1px solid var(--border)" }}
        >
          <StreamedSummary taskId={selectedId} />
        </div>
      </div>
    </div>
  );
}
