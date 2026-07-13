import {
  normalizeTask,
  normalizeTasks,
  normalizeStatus,
  normalizeType,
  normalizeTimestamp,
  normalizeAnnotationCount,
  normalizeAssignee,
} from "./normalize";
import { TaskStatus, TaskType } from "@/types/task";
import type { RawTask } from "@/types/api";

// ---------------------------------------------------------------------------
// normalizeStatus
// ---------------------------------------------------------------------------

describe("normalizeStatus", () => {
  it("maps lowercase variants correctly", () => {
    expect(normalizeStatus("todo")).toBe(TaskStatus.Todo);
    expect(normalizeStatus("in_progress")).toBe(TaskStatus.InProgress);
    expect(normalizeStatus("done")).toBe(TaskStatus.Done);
    expect(normalizeStatus("qa")).toBe(TaskStatus.QA);
    expect(normalizeStatus("blocked")).toBe(TaskStatus.Blocked);
  });

  it("handles inconsistent casing from the mock server", () => {
    expect(normalizeStatus("InProgress")).toBe(TaskStatus.InProgress);
    expect(normalizeStatus("BLOCKED")).toBe(TaskStatus.Blocked);
    expect(normalizeStatus("QA")).toBe(TaskStatus.QA);
    expect(normalizeStatus("Done")).toBe(TaskStatus.Done);
    expect(normalizeStatus("TODO")).toBe(TaskStatus.Todo);
  });

  it("handles alternate spellings", () => {
    expect(normalizeStatus("inprogress")).toBe(TaskStatus.InProgress);
    expect(normalizeStatus("complete")).toBe(TaskStatus.Done);
    expect(normalizeStatus("completed")).toBe(TaskStatus.Done);
    expect(normalizeStatus("to_do")).toBe(TaskStatus.Todo);
  });

  it("returns Unknown for garbage values", () => {
    expect(normalizeStatus("xyz")).toBe(TaskStatus.Unknown);
    expect(normalizeStatus("")).toBe(TaskStatus.Unknown);
  });

  it("returns Unknown for non-string input", () => {
    expect(normalizeStatus(42 as unknown as string)).toBe(TaskStatus.Unknown);
    expect(normalizeStatus(null as unknown as string)).toBe(TaskStatus.Unknown);
  });
});

// ---------------------------------------------------------------------------
// normalizeType
// ---------------------------------------------------------------------------

describe("normalizeType", () => {
  it("maps known types", () => {
    expect(normalizeType("image")).toBe(TaskType.Image);
    expect(normalizeType("audio")).toBe(TaskType.Audio);
    expect(normalizeType("text")).toBe(TaskType.Text);
  });

  it("maps unknown types like 'video' to Unknown", () => {
    expect(normalizeType("video")).toBe(TaskType.Unknown);
    expect(normalizeType("pdf")).toBe(TaskType.Unknown);
  });

  it("handles casing", () => {
    expect(normalizeType("Image")).toBe(TaskType.Image);
    expect(normalizeType("AUDIO")).toBe(TaskType.Audio);
  });

  it("returns Unknown for non-string input", () => {
    expect(normalizeType(123 as unknown as string)).toBe(TaskType.Unknown);
  });
});

// ---------------------------------------------------------------------------
// normalizeTimestamp
// ---------------------------------------------------------------------------

describe("normalizeTimestamp", () => {
  it("passes through valid epoch-ms numbers", () => {
    const ts = 1719600037000;
    expect(normalizeTimestamp(ts)).toBe(ts);
  });

  it("parses ISO-8601 strings to epoch-ms", () => {
    const iso = "2024-06-28T22:40:37.000Z";
    const expected = new Date(iso).getTime();
    expect(normalizeTimestamp(iso)).toBe(expected);
  });

  it("falls back to Date.now() for garbage strings", () => {
    const before = Date.now();
    const result = normalizeTimestamp("not-a-date");
    const after = Date.now();
    expect(result).toBeGreaterThanOrEqual(before);
    expect(result).toBeLessThanOrEqual(after);
  });

  it("falls back to Date.now() for undefined", () => {
    const before = Date.now();
    const result = normalizeTimestamp(undefined);
    const after = Date.now();
    expect(result).toBeGreaterThanOrEqual(before);
    expect(result).toBeLessThanOrEqual(after);
  });
});

// ---------------------------------------------------------------------------
// normalizeAnnotationCount
// ---------------------------------------------------------------------------

describe("normalizeAnnotationCount", () => {
  it("passes through numbers", () => {
    expect(normalizeAnnotationCount(5)).toBe(5);
  });

  it("coerces string numbers", () => {
    expect(normalizeAnnotationCount("12")).toBe(12);
    expect(normalizeAnnotationCount("0")).toBe(0);
  });

  it("defaults to 0 for garbage", () => {
    expect(normalizeAnnotationCount("abc")).toBe(0);
    expect(normalizeAnnotationCount(null)).toBe(0);
    expect(normalizeAnnotationCount(undefined)).toBe(0);
  });

  it("floors fractional numbers and clamps negative to 0", () => {
    expect(normalizeAnnotationCount(3.7)).toBe(3);
    expect(normalizeAnnotationCount(-5)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// normalizeAssignee
// ---------------------------------------------------------------------------

describe("normalizeAssignee", () => {
  it("returns valid assignee objects", () => {
    const result = normalizeAssignee({ id: "u1", name: "Asha" });
    expect(result).toEqual({ id: "u1", name: "Asha" });
  });

  it("returns null for null input", () => {
    expect(normalizeAssignee(null)).toBeNull();
  });

  it("returns null for undefined input", () => {
    expect(normalizeAssignee(undefined)).toBeNull();
  });

  it("returns null for objects missing required fields", () => {
    expect(normalizeAssignee({ id: "u1" })).toBeNull();
    expect(normalizeAssignee({ name: "Asha" })).toBeNull();
    expect(normalizeAssignee({})).toBeNull();
  });

  it("returns null for non-object input", () => {
    expect(normalizeAssignee("string")).toBeNull();
    expect(normalizeAssignee(42)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// normalizeTask (full integration)
// ---------------------------------------------------------------------------

describe("normalizeTask", () => {
  const makeRawTask = (overrides: Partial<RawTask> = {}): RawTask => ({
    id: "t1",
    title: "Test Task",
    type: "image",
    status: "in_progress",
    assignee: { id: "u1", name: "Asha" },
    annotationCount: 5,
    updatedAt: 1719600037000,
    meta: {},
    ...overrides,
  });

  it("normalizes a well-formed task correctly", () => {
    const result = normalizeTask(makeRawTask());
    expect(result).toEqual({
      id: "t1",
      title: "Test Task",
      type: TaskType.Image,
      status: TaskStatus.InProgress,
      assignee: { id: "u1", name: "Asha" },
      annotationCount: 5,
      updatedAt: 1719600037000,
      meta: {},
      originalType: "image",
    });
  });

  it("handles unknown type (video) with preserved originalType", () => {
    const result = normalizeTask(makeRawTask({ type: "video" }));
    expect(result.type).toBe(TaskType.Unknown);
    expect(result.originalType).toBe("video");
  });

  it("handles InProgress casing", () => {
    const result = normalizeTask(makeRawTask({ status: "InProgress" }));
    expect(result.status).toBe(TaskStatus.InProgress);
  });

  it("handles BLOCKED casing", () => {
    const result = normalizeTask(makeRawTask({ status: "BLOCKED" }));
    expect(result.status).toBe(TaskStatus.Blocked);
  });

  it("coerces string annotationCount", () => {
    const result = normalizeTask(makeRawTask({ annotationCount: "42" }));
    expect(result.annotationCount).toBe(42);
  });

  it("handles ISO timestamp", () => {
    const iso = "2024-06-28T22:40:37.000Z";
    const result = normalizeTask(makeRawTask({ updatedAt: iso }));
    expect(result.updatedAt).toBe(new Date(iso).getTime());
  });

  it("handles null assignee", () => {
    const result = normalizeTask(makeRawTask({ assignee: null }));
    expect(result.assignee).toBeNull();
  });

  it("handles missing meta gracefully", () => {
    const result = normalizeTask(makeRawTask({ meta: null as unknown as Record<string, unknown> }));
    expect(result.meta).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// normalizeTasks (batch)
// ---------------------------------------------------------------------------

describe("normalizeTasks", () => {
  it("normalizes an array of raw tasks", () => {
    const raw: RawTask[] = [
      { id: "t1", title: "Task 1", type: "image", status: "done", assignee: null, annotationCount: 3, updatedAt: 1719600037000, meta: {} },
      { id: "t2", title: "Task 2", type: "audio", status: "QA", assignee: { id: "u2", name: "Ben" }, annotationCount: "7", updatedAt: "2024-06-28T22:40:37.000Z", meta: {} },
    ];
    const result = normalizeTasks(raw);
    expect(result).toHaveLength(2);
    expect(result[0].type).toBe(TaskType.Image);
    expect(result[1].annotationCount).toBe(7);
  });

  it("filters out items without valid id", () => {
    const raw = [
      { id: "t1", title: "Good", type: "image", status: "done", assignee: null, annotationCount: 0, updatedAt: 1719600037000, meta: {} },
      null,
      { title: "No ID" },
    ] as unknown as RawTask[];
    const result = normalizeTasks(raw);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t1");
  });

  it("returns empty array for non-array input", () => {
    expect(normalizeTasks("oops" as unknown as RawTask[])).toEqual([]);
  });
});
