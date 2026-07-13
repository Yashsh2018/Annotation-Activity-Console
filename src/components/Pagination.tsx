"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setPage, fetchTasks } from "@/store/tasksSlice";
import {
  selectCurrentPage,
  selectPageSize,
  selectTotal,
  selectLoadingStatus,
} from "@/store/selectors";

export function Pagination() {
  const dispatch = useAppDispatch();
  const currentPage = useAppSelector(selectCurrentPage);
  const pageSize = useAppSelector(selectPageSize);
  const total = useAppSelector(selectTotal);
  const loading = useAppSelector(selectLoadingStatus);

  const totalPages = Math.ceil(total / pageSize);
  const isLoading = loading === "loading";

  if (totalPages <= 1) return null;

  const handlePageChange = (page: number) => {
    dispatch(setPage(page));
    dispatch(fetchTasks({ page, pageSize }));
  };

  // Generate page numbers to display (max 7 visible)
  const getPageNumbers = (): (number | "ellipsis")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | "ellipsis")[] = [1];

    if (currentPage > 3) pages.push("ellipsis");

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) pages.push(i);

    if (currentPage < totalPages - 2) pages.push("ellipsis");

    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="flex items-center justify-between mt-4">
      <div className="text-sm" style={{ color: "var(--muted)" }}>
        Page {currentPage} of {totalPages} ({total} tasks)
      </div>
      <div className="flex items-center gap-1">
        <button
          id="pagination-prev"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1 || isLoading}
          className="px-3 py-1.5 text-sm rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            border: "1px solid var(--border)",
            backgroundColor: "var(--card)",
          }}
        >
          ←
        </button>
        {getPageNumbers().map((page, idx) =>
          page === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-2 text-sm" style={{ color: "var(--muted)" }}>
              …
            </span>
          ) : (
            <button
              key={page}
              onClick={() => handlePageChange(page)}
              disabled={isLoading}
              className="px-3 py-1.5 text-sm rounded-md transition-colors disabled:cursor-wait"
              style={{
                border: "1px solid var(--border)",
                backgroundColor:
                  page === currentPage ? "var(--accent)" : "var(--card)",
                color: page === currentPage ? "white" : "inherit",
              }}
            >
              {page}
            </button>
          )
        )}
        <button
          id="pagination-next"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isLoading}
          className="px-3 py-1.5 text-sm rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            border: "1px solid var(--border)",
            backgroundColor: "var(--card)",
          }}
        >
          →
        </button>
      </div>
    </div>
  );
}
