import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { selectAll, selectById } from "./tasksSlice";
import { TaskStatus } from "@/types/task";
import type { Task } from "@/types/task";

// ---------------------------------------------------------------------------
// Base selectors
// ---------------------------------------------------------------------------

const selectTasksState = (state: RootState) => state.tasks;

/** All tasks from the entity adapter, as an array. */
export const selectAllTasks = createSelector(
  [selectTasksState],
  (tasksState) => selectAll(tasksState)
);

/** Look up a single task by ID. */
export const selectTaskById = (state: RootState, id: string) =>
  selectById(state.tasks, id);

// ---------------------------------------------------------------------------
// Filter / UI state selectors
// ---------------------------------------------------------------------------

export const selectFilterType = (state: RootState) => state.tasks.filterType;
export const selectFilterStatus = (state: RootState) => state.tasks.filterStatus;
export const selectSearchQuery = (state: RootState) => state.tasks.searchQuery;
export const selectSortField = (state: RootState) => state.tasks.sortField;
export const selectSortDirection = (state: RootState) => state.tasks.sortDirection;
export const selectCurrentPage = (state: RootState) => state.tasks.currentPage;
export const selectPageSize = (state: RootState) => state.tasks.pageSize;
export const selectTotal = (state: RootState) => state.tasks.total;
export const selectLoadingStatus = (state: RootState) => state.tasks.status;
export const selectError = (state: RootState) => state.tasks.error;
export const selectDataSource = (state: RootState) => state.tasks.dataSource;
export const selectCachedAt = (state: RootState) => state.tasks.cachedAt;
export const selectWsConnected = (state: RootState) => state.tasks.wsConnected;
export const selectSelectedTaskId = (state: RootState) => state.tasks.selectedTaskId;

// ---------------------------------------------------------------------------
// Derived / memoized selectors
// ---------------------------------------------------------------------------

/**
 * Filters tasks by type and status filters + search query.
 * This is client-side filtering over whatever entities are loaded.
 */
export const selectFilteredTasks = createSelector(
  [selectAllTasks, selectFilterType, selectFilterStatus, selectSearchQuery],
  (tasks, filterType, filterStatus, searchQuery): Task[] => {
    let filtered = tasks;

    if (filterType !== "all") {
      filtered = filtered.filter((t) => t.type === filterType);
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((t) => t.status === filterStatus);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          (t.assignee?.name.toLowerCase().includes(q) ?? false)
      );
    }

    return filtered;
  }
);

/**
 * Sorts the filtered tasks by the selected sort field and direction.
 */
export const selectSortedTasks = createSelector(
  [selectFilteredTasks, selectSortField, selectSortDirection],
  (tasks, sortField, sortDirection): Task[] => {
    const sorted = [...tasks].sort((a, b) => {
      let cmp: number;
      if (sortField === "updatedAt") {
        cmp = a.updatedAt - b.updatedAt;
      } else {
        // title — locale-aware string comparison
        cmp = a.title.localeCompare(b.title, undefined, { numeric: true });
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }
);

/**
 * Returns the currently selected task entity (or undefined).
 */
export const selectSelectedTask = createSelector(
  [selectTasksState, selectSelectedTaskId],
  (tasksState, selectedId): Task | undefined => {
    if (!selectedId) return undefined;
    return selectById(tasksState, selectedId);
  }
);

/**
 * Task counts by status — for metrics display.
 */
export const selectStatusCounts = createSelector(
  [selectAllTasks],
  (tasks): Record<TaskStatus, number> => {
    const counts = Object.values(TaskStatus).reduce(
      (acc, status) => ({ ...acc, [status]: 0 }),
      {} as Record<TaskStatus, number>
    );
    for (const task of tasks) {
      counts[task.status] = (counts[task.status] ?? 0) + 1;
    }
    return counts;
  }
);

/**
 * Total count of filtered tasks (for pagination display).
 */
export const selectFilteredCount = createSelector(
  [selectFilteredTasks],
  (tasks) => tasks.length
);
