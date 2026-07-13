"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const API_BASE = "http://localhost:4000";

export interface StreamedSummaryState {
  markdown: string;
  status: "idle" | "streaming" | "done" | "error";
  error: string | null;
}

export function useStreamedSummary(taskId: string | null): StreamedSummaryState {
  const [markdown, setMarkdown] = useState("");
  const [status, setStatus] = useState<StreamedSummaryState["status"]>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(async (id: string, signal: AbortSignal) => {
    Promise.resolve().then(() => {
      setMarkdown("");
      setStatus("streaming");
      setError(null);
    });

    try {
      const res = await fetch(`${API_BASE}/api/tasks/${id}/summary`, { signal });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      if (!res.body) {
        throw new Error("No response body");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done || signal.aborted) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = "";

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];

          if (line.startsWith("event: done")) {
            setStatus("done");
            return;
          }

          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6);
            try {
              const chunk = JSON.parse(jsonStr) as string;
              setMarkdown((prev) => prev + chunk);
            } catch {
              if (jsonStr.trim() !== "end") {
                buffer = lines.slice(i).join("\n");
                break;
              }
            }
          } else if (line === "") {
            // End of SSE frame
          } else {
            // Partial line
            buffer = lines.slice(i).join("\n");
            break;
          }
        }
      }

      setStatus("done");
    } catch (err) {
      if (signal.aborted) return;
      setStatus("error");
      setError(err instanceof Error ? err.message : "Stream failed");
    }
  }, []);

  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!taskId) {
      Promise.resolve().then(() => {
        setMarkdown("");
        setStatus("idle");
        setError(null);
      });
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    Promise.resolve().then(() => {
      startStream(taskId, controller.signal);
    });

    return () => {
      controller.abort();
    };
  }, [taskId, startStream]);

  return { markdown, status, error };
}
