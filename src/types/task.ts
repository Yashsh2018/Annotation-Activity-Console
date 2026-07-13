/**
 * Clean domain types for the annotation activity console.
 *
 * These are the types used throughout the app after normalization.
 * Raw API data is transformed into these via normalize.ts.
 */

/** Normalized task status — lowercased, canonical values. */
export enum TaskStatus {
  Todo = "todo",
  InProgress = "in_progress",
  QA = "qa",
  Done = "done",
  Blocked = "blocked",
  Unknown = "unknown",
}

/**
 * Known task types. "video" and other unrecognized types map to Unknown.
 * We preserve the original string in `originalType` so the UI can still
 * display the raw value (e.g. "video") for debugging / user context.
 */
export enum TaskType {
  Image = "image",
  Audio = "audio",
  Text = "text",
  Unknown = "unknown",
}

export interface Assignee {
  id: string;
  name: string;
}

/**
 * Normalized task — the single source-of-truth shape used in Redux state
 * and all UI components. Built from raw API data via normalizeTask().
 *
 * We use a discriminated union on `type` so consumers can narrow with
 * a simple `if (task.type === TaskType.Image)` check and get full
 * type safety on type-specific fields (none currently, but extensible).
 */
interface TaskBase {
  id: string;
  title: string;
  status: TaskStatus;
  assignee: Assignee | null;
  annotationCount: number;
  updatedAt: number; // always epoch-ms internally
  meta: Record<string, unknown>;
  /** The raw type string from the API, preserved for display/debugging. */
  originalType: string;
}

// Discriminated union on `type`.
// Currently all variants share the same fields, but this structure allows
// adding type-specific fields later (e.g., `dimensions` for Image tasks).
export type Task =
  | (TaskBase & { type: TaskType.Image })
  | (TaskBase & { type: TaskType.Audio })
  | (TaskBase & { type: TaskType.Text })
  | (TaskBase & { type: TaskType.Unknown });

/** Labels for display in the UI. */
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.Todo]: "To Do",
  [TaskStatus.InProgress]: "In Progress",
  [TaskStatus.QA]: "QA",
  [TaskStatus.Done]: "Done",
  [TaskStatus.Blocked]: "Blocked",
  [TaskStatus.Unknown]: "Unknown",
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  [TaskType.Image]: "Image",
  [TaskType.Audio]: "Audio",
  [TaskType.Text]: "Text",
  [TaskType.Unknown]: "Unknown",
};
