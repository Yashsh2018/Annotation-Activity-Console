import {
  createSlice,
  createAsyncThunk,
  createEntityAdapter,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { Task } from "@/types/task";
import { TaskType, TaskStatus } from "@/types/task";
import type { TasksResponse, RawTask } from "@/types/api";
import { normalizeTask, normalizeTasks, normalizeStatus, normalizeAssignee } from "@/lib/normalize";
import { cacheTasks, getCachedTasks } from "@/lib/indexedDbCache";

const tasksAdapter = createEntityAdapter<Task>();

export type DataSource = "fresh" | "cached" | "revalidating";
export type SortField = "updatedAt" | "title";
export type SortDirection = "asc" | "desc";

export interface TasksExtraState {
  currentPage: number;
  pageSize: number;
  total: number;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  filterType: TaskType | "all";
  filterStatus: TaskStatus | "all";
  searchQuery: string;
  sortField: SortField;
  sortDirection: SortDirection;
  dataSource: DataSource;
  cachedAt: number | null;
  wsConnected: boolean;
  selectedTaskId: string | null;
}

const initialExtraState: TasksExtraState = {
  currentPage: 1,
  pageSize: 20,
  total: 0,
  status: "idle",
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
};

const API_BASE = "http://localhost:4000";

export const fetchTasks = createAsyncThunk(
  "tasks/fetchTasks",
  async (
    { page, pageSize }: { page: number; pageSize: number },
    { rejectWithValue }
  ) => {
    try {
      const url = `${API_BASE}/api/tasks?page=${page}&pageSize=${pageSize}`;
      const res = await fetch(url);
      if (!res.ok) {
        return rejectWithValue(`Server error: ${res.status} ${res.statusText}`);
      }
      const data: TasksResponse = await res.json();
      const normalized = normalizeTasks(data.items);

      cacheTasks(normalized, {
        page: data.page,
        pageSize: data.pageSize,
        total: data.total,
      });

      return {
        tasks: normalized,
        page: data.page,
        pageSize: data.pageSize,
        total: data.total,
      };
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : "Failed to fetch tasks"
      );
    }
  }
);

export const loadCachedTasks = createAsyncThunk(
  "tasks/loadCachedTasks",
  async () => {
    const cached = await getCachedTasks();
    return cached;
  }
);

export const fetchSingleTask = createAsyncThunk(
  "tasks/fetchSingleTask",
  async (taskId: string, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${taskId}`);
      if (!res.ok) {
        return rejectWithValue(`Task ${taskId} not found (${res.status})`);
      }
      const raw: RawTask = await res.json();
      return normalizeTask(raw);
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : `Failed to fetch task ${taskId}`
      );
    }
  }
);

const tasksSlice = createSlice({
  name: "tasks",
  initialState: tasksAdapter.getInitialState(initialExtraState),
  reducers: {
    setFilterType(state, action: PayloadAction<TaskType | "all">) {
      state.filterType = action.payload;
    },
    setFilterStatus(state, action: PayloadAction<TaskStatus | "all">) {
      state.filterStatus = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setSortField(state, action: PayloadAction<SortField>) {
      if (state.sortField === action.payload) {
        state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
      } else {
        state.sortField = action.payload;
        state.sortDirection = action.payload === "title" ? "asc" : "desc";
      }
    },
    setPage(state, action: PayloadAction<number>) {
      state.currentPage = action.payload;
    },
    setSelectedTaskId(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
    setWsConnected(state, action: PayloadAction<boolean>) {
      state.wsConnected = action.payload;
    },
    taskUpdated(
      state,
      action: PayloadAction<{ id: string; status: string; updatedAt: number }>
    ) {
      const { id, status, updatedAt } = action.payload;
      const existing = state.entities[id];
      if (existing) {
        existing.status = normalizeStatus(status);
        existing.updatedAt = updatedAt;
      }
    },
    taskAssigned(
      state,
      action: PayloadAction<{
        id: string;
        assignee: { id: string; name: string } | null;
      }>
    ) {
      const { id, assignee } = action.payload;
      const existing = state.entities[id];
      if (existing) {
        existing.assignee = normalizeAssignee(assignee);
      }
    },
    annotationCreated(
      state,
      action: PayloadAction<{ taskId: string }>
    ) {
      const existing = state.entities[action.payload.taskId];
      if (existing) {
        existing.annotationCount += 1;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = "loading";
        state.error = null;
        if (state.dataSource === "cached") {
          state.dataSource = "revalidating";
        }
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.error = null;
        state.dataSource = "fresh";
        state.cachedAt = null;
        state.currentPage = action.payload.page;
        state.pageSize = action.payload.pageSize;
        state.total = action.payload.total;
        tasksAdapter.setAll(state, action.payload.tasks);
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) ?? "Unknown error";
        if (state.dataSource === "revalidating") {
          state.dataSource = "cached";
        }
      })
      .addCase(loadCachedTasks.fulfilled, (state, action) => {
        if (action.payload) {
          state.dataSource = "cached";
          state.cachedAt = action.payload.cachedAt;
          state.total = action.payload.meta.total;
          state.currentPage = action.payload.meta.page;
          state.pageSize = action.payload.meta.pageSize;
          tasksAdapter.upsertMany(state, action.payload.tasks);
        }
      })
      .addCase(fetchSingleTask.fulfilled, (state, action) => {
        tasksAdapter.upsertOne(state, action.payload);
      });
  },
});

export const {
  setFilterType,
  setFilterStatus,
  setSearchQuery,
  setSortField,
  setPage,
  setSelectedTaskId,
  setWsConnected,
  taskUpdated,
  taskAssigned,
  annotationCreated,
} = tasksSlice.actions;

export default tasksSlice.reducer;

export const { selectAll, selectById, selectIds, selectEntities } =
  tasksAdapter.getSelectors();
