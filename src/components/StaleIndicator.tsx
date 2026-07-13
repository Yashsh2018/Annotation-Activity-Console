"use client";

import { useAppSelector } from "@/store/hooks";
import { selectDataSource, selectCachedAt, selectWsConnected } from "@/store/selectors";

export function StaleIndicator() {
  const dataSource = useAppSelector(selectDataSource);
  const cachedAt = useAppSelector(selectCachedAt);
  const wsConnected = useAppSelector(selectWsConnected);

  return (
    <div className="flex items-center gap-3">
      {/* Cache status */}
      {dataSource === "cached" && cachedAt && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
          style={{
            backgroundColor: "rgba(245, 158, 11, 0.15)",
            color: "#b45309",
            border: "1px solid rgba(245, 158, 11, 0.3)",
          }}
        >
          ⚡ Cached ({formatAge(cachedAt)})
        </span>
      )}

      {dataSource === "revalidating" && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
          style={{
            backgroundColor: "rgba(59, 130, 246, 0.15)",
            color: "#1d4ed8",
            border: "1px solid rgba(59, 130, 246, 0.3)",
          }}
        >
          🔄 Refreshing…
        </span>
      )}

      {/* WebSocket status */}
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
        style={{
          backgroundColor: wsConnected
            ? "rgba(34, 197, 94, 0.15)"
            : "rgba(239, 68, 68, 0.15)",
          color: wsConnected ? "#15803d" : "#b91c1c",
          border: `1px solid ${wsConnected ? "rgba(34, 197, 94, 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
        }}
      >
        <span
          className={`inline-block w-1.5 h-1.5 rounded-full ${wsConnected ? "pulse-dot" : ""}`}
          style={{
            backgroundColor: wsConnected ? "#22c55e" : "#ef4444",
          }}
        />
        {wsConnected ? "Live" : "Disconnected"}
      </span>
    </div>
  );
}

function formatAge(epochMs: number): string {
  const seconds = Math.floor((Date.now() - epochMs) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}
