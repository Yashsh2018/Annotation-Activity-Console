import type { RawTask } from "@/types/api";
import { Task, TaskStatus, TaskType } from "@/types/task";

const STATUS_MAP: Record<string, TaskStatus> = {
  todo: TaskStatus.Todo,
  to_do: TaskStatus.Todo,
  "to do": TaskStatus.Todo,
  in_progress: TaskStatus.InProgress,
  inprogress: TaskStatus.InProgress,
  "in progress": TaskStatus.InProgress,
  qa: TaskStatus.QA,
  review: TaskStatus.QA,
  done: TaskStatus.Done,
  complete: TaskStatus.Done,
  completed: TaskStatus.Done,
  blocked: TaskStatus.Blocked,
};

export function normalizeStatus(raw: string): TaskStatus {
  if (typeof raw !== "string") return TaskStatus.Unknown;
  const key = raw.toLowerCase().trim();
  return STATUS_MAP[key] ?? TaskStatus.Unknown;
}

const TYPE_MAP: Record<string, TaskType> = {
  image: TaskType.Image,
  audio: TaskType.Audio,
  text: TaskType.Text,
};

export function normalizeType(raw: string): TaskType {
  if (typeof raw !== "string") return TaskType.Unknown;
  const key = raw.toLowerCase().trim();
  return TYPE_MAP[key] ?? TaskType.Unknown;
}

export function normalizeTimestamp(raw: unknown): number {
  if (typeof raw === "number") {
    if (Number.isFinite(raw) && raw > 946684800000 && raw < 4102444800000) {
      return raw;
    }
    // seconds instead of milliseconds
    if (Number.isFinite(raw) && raw > 946684800 && raw < 4102444800) {
      return raw * 1000;
    }
    return Date.now();
  }

  if (typeof raw === "string") {
    const parsed = new Date(raw).getTime();
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

export function normalizeAnnotationCount(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.floor(raw));
  }
  if (typeof raw === "string") {
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      return Math.max(0, Math.floor(parsed));
    }
  }
  return 0;
}

export function normalizeAssignee(
  raw: unknown
): { id: string; name: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id === "string" && typeof obj.name === "string") {
    return { id: obj.id, name: obj.name };
  }
  return null;
}

export function normalizeTask(raw: RawTask): Task {
  const type = normalizeType(raw.type);

  const base = {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? "Untitled"),
    status: normalizeStatus(raw.status),
    assignee: normalizeAssignee(raw.assignee),
    annotationCount: normalizeAnnotationCount(raw.annotationCount),
    updatedAt: normalizeTimestamp(raw.updatedAt),
    meta: (raw.meta && typeof raw.meta === "object" ? raw.meta : {}) as Record<string, unknown>,
    originalType: String(raw.type ?? "unknown"),
  };

  return { ...base, type } as Task;
}

export function normalizeTasks(rawItems: RawTask[]): Task[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item): item is RawTask => !!item && typeof item === "object" && typeof item.id !== "undefined")
    .map(normalizeTask);
}
