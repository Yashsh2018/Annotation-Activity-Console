import { selectFilteredTasks, selectSortedTasks, selectStatusCounts } from "./selectors";
import { TaskStatus, TaskType } from "@/types/task";
import type { Task } from "@/types/task";
import type { RootState } from "./store";

// Helper to create a minimal RootState for testing
function makeState(
  tasks: Task[],
  overrides: Partial<RootState["tasks"]> = {}
): RootState {
  const entities: Record<string, Task> = {};
  const ids: string[] = [];
  for (const t of tasks) {
    entities[t.id] = t;
    ids.push(t.id);
  }

  return {
    tasks: {
      ids,
      entities,
      currentPage: 1,
      pageSize: 20,
      total: tasks.length,
      status: "succeeded",
      error: null,
      filterType: "all",
      filterStatus: "all",
      searchQuery: "",
      sortField: "updatedAt",
      sortDirection: "desc",
      dataSource: "fresh",
      cachedAt: null,
      wsConnected: false,
      selectedTaskId: null,
      ...overrides,
    },
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Test Task",
    type: TaskType.Image,
    status: TaskStatus.InProgress,
    assignee: { id: "u1", name: "Asha" },
    annotationCount: 5,
    updatedAt: 1719600037000,
    meta: {},
    originalType: "image",
    ...overrides,
  } as Task;
}

// ---------------------------------------------------------------------------
// selectFilteredTasks
// ---------------------------------------------------------------------------

describe("selectFilteredTasks", () => {
  const tasks: Task[] = [
    makeTask({ id: "t1", type: TaskType.Image, status: TaskStatus.InProgress, title: "Image Task" }),
    makeTask({ id: "t2", type: TaskType.Audio, status: TaskStatus.Done, title: "Audio Task" }),
    makeTask({ id: "t3", type: TaskType.Text, status: TaskStatus.InProgress, title: "Text Review" }),
    makeTask({ id: "t4", type: TaskType.Unknown, status: TaskStatus.Blocked, title: "Video Task", originalType: "video" }),
  ];

  it("returns all tasks when no filters are active", () => {
    const state = makeState(tasks);
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(4);
  });

  it("filters by type", () => {
    const state = makeState(tasks, { filterType: TaskType.Image });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t1");
  });

  it("filters by status", () => {
    const state = makeState(tasks, { filterStatus: TaskStatus.InProgress });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(2);
    expect(result.map((t) => t.id)).toEqual(["t1", "t3"]);
  });

  it("filters by search query (title)", () => {
    const state = makeState(tasks, { searchQuery: "audio" });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t2");
  });

  it("filters by search query (assignee name)", () => {
    const state = makeState(tasks, { searchQuery: "asha" });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(4); // all have Asha as assignee
  });

  it("combines type and status filters", () => {
    const state = makeState(tasks, {
      filterType: TaskType.Image,
      filterStatus: TaskStatus.InProgress,
    });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t1");
  });

  it("returns empty when no tasks match", () => {
    const state = makeState(tasks, { filterType: TaskType.Audio, filterStatus: TaskStatus.Blocked });
    const result = selectFilteredTasks(state);
    expect(result).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// selectSortedTasks
// ---------------------------------------------------------------------------

describe("selectSortedTasks", () => {
  const tasks: Task[] = [
    makeTask({ id: "t1", title: "Beta Task", updatedAt: 1000 }),
    makeTask({ id: "t2", title: "Alpha Task", updatedAt: 3000 }),
    makeTask({ id: "t3", title: "Gamma Task", updatedAt: 2000 }),
  ];

  it("sorts by updatedAt descending by default", () => {
    const state = makeState(tasks, { sortField: "updatedAt", sortDirection: "desc" });
    const result = selectSortedTasks(state);
    expect(result.map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
  });

  it("sorts by updatedAt ascending", () => {
    const state = makeState(tasks, { sortField: "updatedAt", sortDirection: "asc" });
    const result = selectSortedTasks(state);
    expect(result.map((t) => t.id)).toEqual(["t1", "t3", "t2"]);
  });

  it("sorts by title ascending", () => {
    const state = makeState(tasks, { sortField: "title", sortDirection: "asc" });
    const result = selectSortedTasks(state);
    expect(result.map((t) => t.title)).toEqual(["Alpha Task", "Beta Task", "Gamma Task"]);
  });
});

// ---------------------------------------------------------------------------
// selectStatusCounts
// ---------------------------------------------------------------------------

describe("selectStatusCounts", () => {
  it("counts tasks by status", () => {
    const tasks: Task[] = [
      makeTask({ id: "t1", status: TaskStatus.InProgress }),
      makeTask({ id: "t2", status: TaskStatus.Done }),
      makeTask({ id: "t3", status: TaskStatus.InProgress }),
      makeTask({ id: "t4", status: TaskStatus.Blocked }),
    ];
    const state = makeState(tasks);
    const counts = selectStatusCounts(state);
    expect(counts[TaskStatus.InProgress]).toBe(2);
    expect(counts[TaskStatus.Done]).toBe(1);
    expect(counts[TaskStatus.Blocked]).toBe(1);
    expect(counts[TaskStatus.Todo]).toBe(0);
  });
});
