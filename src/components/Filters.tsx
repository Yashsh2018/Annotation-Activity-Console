"use client";

import { useCallback, useRef, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setFilterType,
  setFilterStatus,
  setSearchQuery,
} from "@/store/tasksSlice";
import {
  selectFilterType,
  selectFilterStatus,
  selectSearchQuery,
} from "@/store/selectors";
import { TaskType, TaskStatus, TASK_TYPE_LABELS, TASK_STATUS_LABELS } from "@/types/task";

export function Filters() {
  const dispatch = useAppDispatch();
  const filterType = useAppSelector(selectFilterType);
  const filterStatus = useAppSelector(selectFilterStatus);
  const searchQuery = useAppSelector(selectSearchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced search input
  const handleSearch = useCallback(
    (value: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        dispatch(setSearchQuery(value));
      }, 300);
    },
    [dispatch]
  );

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <div className="flex-1 min-w-[200px]">
        <input
          id="search-input"
          type="text"
          placeholder="Search tasks..."
          defaultValue={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg outline-none transition-colors"
          style={{
            border: "1px solid var(--border)",
            backgroundColor: "var(--card)",
          }}
        />
      </div>

      {/* Type filter */}
      <select
        id="filter-type"
        value={filterType}
        onChange={(e) =>
          dispatch(setFilterType(e.target.value as TaskType | "all"))
        }
        className="px-3 py-2 text-sm rounded-lg outline-none cursor-pointer"
        style={{
          border: "1px solid var(--border)",
          backgroundColor: "var(--card)",
        }}
      >
        <option value="all">All Types</option>
        {Object.values(TaskType).map((t) => (
          <option key={t} value={t}>
            {TASK_TYPE_LABELS[t]}
          </option>
        ))}
      </select>

      {/* Status filter */}
      <select
        id="filter-status"
        value={filterStatus}
        onChange={(e) =>
          dispatch(setFilterStatus(e.target.value as TaskStatus | "all"))
        }
        className="px-3 py-2 text-sm rounded-lg outline-none cursor-pointer"
        style={{
          border: "1px solid var(--border)",
          backgroundColor: "var(--card)",
        }}
      >
        <option value="all">All Statuses</option>
        {Object.values(TaskStatus).map((s) => (
          <option key={s} value={s}>
            {TASK_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
    </div>
  );
}
