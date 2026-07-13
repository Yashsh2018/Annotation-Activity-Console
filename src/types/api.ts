/**
 * Raw API response types — what the mock server actually sends.
 * These are deliberately loose to match the messy backend data.
 * Never use these directly in UI components; always normalize first.
 */

/** Raw task as returned by GET /api/tasks and GET /api/tasks/:id */
export interface RawTask {
  id: string;
  title: string;
  type: string; // "image" | "audio" | "text" | "video" | anything else
  status: string; // inconsistent casing: "in_progress", "InProgress", "BLOCKED", "done", "QA", "todo"
  assignee: { id: string; name: string } | null;
  annotationCount: number | string; // sometimes stringified
  updatedAt: number | string; // epoch-ms number OR ISO-8601 string
  meta: Record<string, unknown>; // free-form object
}

/** Paginated response from GET /api/tasks */
export interface TasksResponse {
  page: number;
  pageSize: number;
  total: number;
  items: RawTask[];
}

// ---------------------------------------------------------------------------
// WebSocket event shapes (from ws://localhost:4000/ws)
// ---------------------------------------------------------------------------

export interface WsTaskUpdated {
  kind: "task.updated";
  payload: {
    id: string;
    status: string;
    updatedAt: number;
  };
}

export interface WsTaskAssigned {
  kind: "task.assigned";
  payload: {
    id: string;
    assignee: { id: string; name: string } | null;
  };
}

export interface WsAnnotationCreated {
  kind: "annotation.created";
  payload: {
    taskId: string;
    by: string;
    at: number;
  };
}

export type WsEvent = WsTaskUpdated | WsTaskAssigned | WsAnnotationCreated;
