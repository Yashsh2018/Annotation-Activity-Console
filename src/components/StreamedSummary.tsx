"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { useStreamedSummary } from "@/hooks/useStreamedSummary";

interface StreamedSummaryProps {
  taskId: string | null;
}

export function StreamedSummary({ taskId }: StreamedSummaryProps) {
  const { markdown, status, error } = useStreamedSummary(taskId);

  if (!taskId) return null;

  if (status === "idle") {
    return (
      <div className="text-sm" style={{ color: "var(--muted)" }}>
        Loading summary...
      </div>
    );
  }

  if (status === "error") {
    return (
      <div
        className="text-sm px-3 py-2 rounded-lg"
        style={{
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          color: "var(--danger)",
          border: "1px solid rgba(239, 68, 68, 0.2)",
        }}
      >
        Failed to load summary: {error}
      </div>
    );
  }

  return (
    <div className="relative">
      {status === "streaming" && (
        <div
          className="flex items-center gap-2 text-xs mb-2"
          style={{ color: "var(--accent)" }}
        >
          <span
            className="pulse-dot inline-block w-2 h-2 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
          Streaming...
        </div>
      )}

      <div
        className={`markdown-content ${status === "streaming" ? "streaming-cursor" : ""}`}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSanitize]}
        >
          {markdown}
        </ReactMarkdown>
      </div>

      {status === "done" && markdown && (
        <div
          className="text-xs mt-2 pt-2"
          style={{
            color: "var(--muted)",
            borderTop: "1px solid var(--border)",
          }}
        >
          ✓ Summary complete
        </div>
      )}
    </div>
  );
}
